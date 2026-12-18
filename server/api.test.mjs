import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdirSync, mkdtempSync, readdirSync, rmdirSync, unlinkSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import { crc32, deflateSync } from 'node:zlib'
import { api, digest } from './api.mjs'
import { localDatabase } from './local.mjs'

// Run from the project root with node --test server/api.test.mjs.
// The real handler, migrations, SQLite adapter and filesystem bucket run in
// a separate temporary directory per test, independent of the preview room.
const owner = 'host'
const draft = (changes = {}) => ({
  requestId: randomUUID(), previous: null, name: 'Winter', color: '#b41837', motif: 0, art: null, ...changes,
})

async function setup(t) {
  const root = resolve('.private')
  mkdirSync(root, {recursive: true})
  const dir = mkdtempSync(join(root, 'test-api-'))
  let store = localDatabase(dir)
  const HOST_DIGEST = await digest('collective-owner:host@example.invalid')
  t.after(() => {
    store.close()
    assert.equal(dirname(dir), root)
    assert.ok(basename(dir).startsWith('test-api-'))
    for (const filename of readdirSync(dir)) unlinkSync(join(dir, filename))
    rmdirSync(dir)
  })

  function send(visitor, path, body, headers = {}, method = body === undefined ? 'GET' : 'POST') {
    const auth = visitor ? {
      'oai-authenticated-user-id': visitor,
      'oai-authenticated-user-email': visitor === owner ? 'Host@EXAMPLE.invalid' : 'guest@example.invalid',
    } : {}
    return api(new Request('https://room.invalid' + path, {
      method, headers: {...auth, 'content-type': 'application/json', 'x-collective': '1', ...headers},
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }), {...store, HOST_DIGEST})
  }
  async function call(visitor, path, body, status = 200) {
    const response = await send(visitor, '/api/' + path, body)
    const data = await response.json()
    assert.equal(response.status, status, path + ' ' + (data.error ?? ''))
    if (status >= 400) assert.equal(typeof data.error, 'string')
    return data
  }
  const invite = (role = 'co-lead', issuer = owner) => call(issuer, 'invite', {role})
  const admit = async (visitor, role, issuer) => {
    const {token} = await invite(role, issuer)
    await call(visitor, 'join', {token})
  }
  return {
    send, call, invite, admit, room: visitor => call(visitor, 'room'),
    get store() { return store },
    files: () => readdirSync(dir).filter(file => file.endsWith('.png')).sort(),
    restart() { store.close(); store = localDatabase(dir) },
  }
}

test('Public visits show the cabin without revealing membership, artwork or gift notes', async t => {
  const {call, room, send} = await setup(t)
  await call(owner, 'ornament', draft())
  await call(owner, 'letter', {box:0,message:'Private note'})
  const empty = {members:[], letters:[], mine:null}
  assert.deepEqual(await room(null), {role:'visitor', ...empty})
  assert.deepEqual(await room('outsider'), {role:'guest', ...empty})
  assert.equal((await room(owner)).members.length, 1)
  assert.equal((await room(owner)).letters.length, 1)
  for (const who of [null, 'outsider']) {
    const denied = who ? 403 : 401
    await call(who, 'guests', undefined, denied)
    for (const action of ['ornament','invite','revoke','letter']) {
      await call(who, action, {}, denied)
    }
    assert.equal((await send(who, '/api/art/'+randomUUID()+'.png')).status, denied)
  }
  await call(null, 'join', {token:'a'.repeat(48)}, 401)
})

test('Requests require a signed identity and valid same-site JSON for mutations', async t => {
  const {call, send, room} = await setup(t)
  await call(null, 'ornament', draft(), 401)
  assert.equal((await room(owner)).role, 'owner')
  await call(owner, 'ornament', 'bad JSON', 400)
  await call(owner, 'ornament', [], 400)
  await call(owner, 'unknown', undefined, 404)
  assert.equal((await send(owner, '/api/room', undefined, {}, 'DELETE')).status, 405)
  for (const headers of [{'content-type': 'text/plain'}, {'sec-fetch-site': 'cross-site'}, {'x-collective': ''}]) {
    assert.equal((await send(owner, '/api/ornament', draft(), headers)).status, 403)
  }
  assert.equal((await send(owner, '/api/ornament', draft(), {'content-length': '460001'})).status, 413)
  await call(owner, 'ornament', draft({art: 'x'.repeat(460001)}), 413)
  assert.deepEqual((await room(owner)).members, [])
})

test('Invites are hashed, expire in seven days, are revocable and admit exactly one visitor', async t => {
  const {call, send, invite, room, store} = await setup(t)
  const before = Date.now()
  const {token, expires} = await invite()
  const week = 7 * 86400000
  assert.ok(expires >= before + week && expires <= Date.now() + week)
  assert.match(token, /^[0-9a-f]{48}$/)
  const stored = store.DB.prepare('SELECT token FROM grants').first()
  assert.ok(stored.token === await digest(token))
  const [pending] = await call(owner, 'guests')
  assert.equal(pending.joined, 0)
  assert.ok(!('token' in pending) && !('visitor' in pending))
  await call(owner, 'revoke', {id: pending.id})
  await call('late', 'join', {token}, 410)
  await call('late', 'join', {token: 'incomplete'}, 400)

  const expired = await invite()
  store.DB.prepare('UPDATE grants SET expires=?').bind(Date.now() - 1).run()
  await call('late', 'join', {token: expired.token}, 410)
  assert.deepEqual(await call(owner, 'guests'), [])

  const next = await invite()
  const attempts = await Promise.all(['one','two'].map(id => send(id, '/api/join', {token: next.token})))
  assert.deepEqual(attempts.map(r => r.status).sort(), [200,410])
  const winner = attempts[0].ok ? 'one' : 'two'
  await call(winner, 'join', {token: next.token})
  store.DB.prepare('UPDATE grants SET expires=?').bind(Date.now() - 1).run()
  assert.equal((await room(winner)).role, 'co-lead')
  assert.equal((await call(owner, 'guests'))[0].joined, 1)
})

test('A coordinator manages only co-leads. Guests see neither the tree nor the letters', async t => {
  const {call, room, admit} = await setup(t)
  await admit('staff', 'coordinator')
  await admit('member', 'co-lead', 'staff')
  await call(owner, 'invite', {role: 'owner'}, 403)
  await call('staff', 'invite', {role: 'coordinator'}, 403)
  await call('member', 'invite', {role: 'co-lead'}, 403)
  await call('member', 'guests', undefined, 403)
  await call('member', 'letter', {box: 0, message: 'Winter'}, 403)
  await call('guest', 'ornament', draft(), 403)
  await call('guest', 'letter', {box: 1, message: 'Snow'}, 403)
  await call('staff', 'ornament', draft({name: 'Pine'}))
  await call('member', 'ornament', draft({name: 'Spruce'}))
  await call('staff', 'letter', {box: 1, message: ' Snow '})
  await call(owner, 'letter', {box: 2, message: 'Fire'})
  assert.deepEqual(await room('guest'), {role:'guest', members:[], letters:[], mine:null})
  assert.deepEqual((await room('member')).letters, [{box:1, message:'Snow'}, {box:2, message:'Fire'}])
  const hostList = await call(owner, 'guests')
  const staffList = await call('staff', 'guests')
  assert.equal(hostList.length, 2)
  assert.deepEqual(staffList.map(g => g.name), ['Spruce'])
  const staff = {id:hostList.find(g => g.role === 'coordinator').id}
  const member = {id:staffList[0].id}
  await call('member', 'revoke', member, 403)
  await call('staff', 'revoke', staff, 403)
  await call('staff', 'revoke', member)
  assert.equal((await room('member')).role, 'guest')
  assert.deepEqual((await room(owner)).members.map(m => m.name), ['Pine'])
  await call(owner, 'revoke', staff)
  await call('staff', 'ornament', draft(), 403)
  assert.deepEqual((await room(owner)).members, [])
  assert.deepEqual((await room(owner)).letters, [{box:2, message:'Fire'}])
})

test('Gift messages validate, replace and clear a single parcel at a time', async t => {
  const {call, room} = await setup(t)
  for (const box of [-1, 1.5, '4', 5]) await call(owner, 'letter', {box, message:'Snow'}, 400)
  for (const message of ['', '   ', 'x'.repeat(141), false]) await call(owner, 'letter', {box:0, message}, 400)
  for (let box = 0; box < 5; ++box) await call(owner, 'letter', {box, message:'Winter'})
  await call(owner, 'letter', {box:0, message:'x'.repeat(140)})
  await call(owner, 'letter', {box:4, message:null})
  const letters = (await room(owner)).letters
  assert.equal(letters.length, 4)
  assert.deepEqual(letters[0], {box:0, message:'x'.repeat(140)})
})

test('Names use NFC, trim spaces and reject empty, control and oversized values', async t => {
  const {call, room} = await setup(t)
  for (const name of [null, '  ', '\u200b', 'A\nB', 'A\u202eB', 'A'.repeat(25)]) {
    await call(owner, 'ornament', draft({name}), 400)
  }
  for (const changes of [{requestId:'bad'}, {color:'red'}, {motif:5}, {motif:-1}, {motif:1.5}]) {
    await call(owner, 'ornament', draft(changes), 400)
  }
  await call(owner, 'ornament', draft({name:' E\u0301toile ', motif:4, slot:22}))
  assert.equal((await room(owner)).members[0].name, 'Étoile')
  assert.equal((await room(owner)).mine, 0)
  const [member] = (await room(owner)).members
  const fullName = 'A'.repeat(23) + '𐐀'
  await call(owner, 'ornament', draft({previous:member.revision, name:fullName}))
  assert.equal((await room(owner)).members[0].name, fullName)
})

test('Retries, conflicting edits, conditional reads, and reloads preserve the correct ornament', async t => {
  const {call, send, admit, room, restart} = await setup(t)
  await admit('pine')
  await admit('fir')
  const contribution = draft()
  const attempts = await Promise.all(Array.from({length:4}, () => call('pine', 'ornament', contribution)))
  assert.ok(attempts.every(result => result.slot === 0))
  await call('fir', 'ornament', draft({slot:0, visitor:'pine'}))
  const snapshot = await send('pine', '/api/room')
  const {members, mine} = await snapshot.json()
  assert.equal(mine, 0)
  assert.equal(members.length, 2)
  assert.ok(members.every(m => !('visitor' in m)))
  const etag = snapshot.headers.get('etag')
  assert.ok(etag)
  const poll = visitor => send(visitor, '/api/room', undefined, {'If-None-Match':etag})
  assert.equal((await poll('pine')).status, 304)
  assert.equal((await poll('fir')).status, 200)
  assert.equal((await room('fir')).mine, 1)
  const previous = contribution.requestId
  const changes = ['Snow', 'Ice'].map(name => draft({previous, name}))
  const results = await Promise.all(changes.map(change => send('pine', '/api/ornament', change)))
  assert.deepEqual(results.map(result => result.status).sort(), [200,409])
  const saved = changes[results[0].ok ? 0 : 1]
  assert.equal((await poll('pine')).status, 200)
  await call('pine', 'ornament', saved)
  await call('pine', 'ornament', {remove:true, previous}, 409)
  await call('fir', 'ornament', {remove:true, previous:saved.requestId, slot:0}, 409)
  const latest = await room('pine')
  assert.equal(latest.members[0].name, saved.name)
  restart()
  assert.deepEqual(await room('pine'), latest)
  const remove = {remove:true, previous:saved.requestId}
  await call('pine', 'ornament', remove)
  await call('pine', 'ornament', remove)
  assert.equal((await room('fir')).mine, 1)
})

test('A race for the last branch cannot overfill the tree. A free slot is reused in place', async t => {
  const {call, send, admit, room} = await setup(t)
  const people = Array.from({length:101}, (_, i) => 'winter-' + i)
  await Promise.all(people.map(id => admit(id)))
  const save = id => call(id, 'ornament', draft({name:id}))
  await Promise.all(people.slice(0,99).map(save))
  const last = people.slice(99)
  const attempts = await Promise.all(last.map(name => send(name, '/api/ornament', draft({name}))))
  assert.deepEqual(attempts.map(r => r.status).sort(), [200,409])
  const loser = last[attempts[0].ok ? 1 : 0]
  const {members} = await room(owner)
  assert.deepEqual(members.map(m => m.slot), Array.from({length:100}, (_,i) => i))
  const {name, revision} = members[37]
  await call(name, 'ornament', {remove:true, previous:revision})
  assert.deepEqual(await save(loser), {slot:37})
  const updated = (await room(owner)).members
  assert.equal(updated[37].name, loser)
  assert.deepEqual(updated.filter(m => m.slot !== 37), members.filter(m => m.slot !== 37))
})

// Construct tiny, deterministic PNGs entirely in memory. No artwork or
// filesystem fixtures are needed to exercise the server's image validator.
function png(n, {metadata = false, filter = 0, rows = n} = {}) {
  function chunk(type, content = Buffer.alloc(0)) {
    const bytes = Buffer.alloc(12 + content.length)
    bytes.writeUInt32BE(content.length)
    bytes.write(type, 4)
    content.copy(bytes, 8)
    bytes.writeUInt32BE(crc32(bytes.subarray(4,-4)), bytes.length - 4)
    return bytes
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(n, 0)
  header.writeUInt32BE(n, 4)
  header[8] = 8
  header[9] = 6
  const stride = 1 + n*4
  const pixels = Buffer.alloc(rows * stride, 255)
  for (let row = 0; row < rows; row++) pixels[row * stride] = filter
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
    ...(metadata ? [chunk('tEXt', Buffer.from('Description\0synthetic'))] : []),
    chunk('IDAT', deflateSync(pixels)), chunk('IEND'),
  ])
}
const encode = bytes => 'data:image/png;base64,' + bytes.toString('base64')
const upload = () => draft({art: encode(png(256, {metadata:true})), thumb: encode(png(64))})

test('Invalid PNGs, incomplete pairs and unsupported images leave no stored data', async t => {
  const {call, files, room} = await setup(t)
  const corrupt = png(256)
  corrupt[25] ^= 1
  const invalid = [
    'data:image/jpeg;base64,invalid', 'https://example.invalid/image.jpg', 'data:image/png;base64,!',
    encode(png(64)), encode(corrupt), encode(png(256, {filter:5})),
    encode(png(256, {rows:255})), encode(png(256, {rows:257})),
    encode(Buffer.concat([png(256), Buffer.from('extra')])),
  ]
  for (const art of invalid) await call(owner, 'ornament', {...upload(), art}, 400)
  await call(owner, 'ornament', {...upload(), thumb:undefined}, 400)
  assert.deepEqual((await room(owner)).members, [])
  assert.deepEqual(files(), [])
})

test('Uploaded PNGs are private, stripped of metadata, durable and cleaned up on revoke', async t => {
  const {admit, call, send, room, files, restart} = await setup(t)
  await admit('pine')
  const submission = upload()
  await Promise.all([call('pine', 'ornament', submission), call('pine', 'ornament', submission)])
  assert.equal(files().length, 2)
  const [member] = (await room(owner)).members
  assert.ok(member.art && member.thumb)
  restart()
  for (const [url, size] of [[member.art,256], [member.thumb,64]]) {
    assert.equal((await send(null, url)).status, 401)
    assert.equal((await send('guest', url)).status, 403)
    const response = await send(owner, url)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('Content-Type'), 'image/png')
    assert.match(response.headers.get('Cache-Control'), /no-store/)
    assert.equal(response.headers.get('Cross-Origin-Resource-Policy'), 'same-origin')
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), png(size))
  }
  await call(owner, 'ornament', draft({art:member.art}), 400)
  await call('pine', 'ornament', draft({art:member.art, previous:member.revision, name:'Cloud'}))
  assert.equal((await room('pine')).members[0].art, member.art)
  const [grant] = await call(owner, 'guests')
  await call(owner, 'revoke', {id:grant.id})
  assert.equal((await send(owner, member.art)).status, 404)
  assert.equal((await send('pine', member.thumb)).status, 403)
  assert.deepEqual(files(), [])
})

test('A failed thumbnail upload preserves the prior design and removes the partial replacement', async t => {
  const {call, store, files, room} = await setup(t)
  const first = upload()
  await call(owner, 'ornament', first)
  const before = files()
  const put = store.BUCKET.put
  store.BUCKET.put = async (name, data) => {
    if (name.endsWith('-small.png')) throw Error('Test storage unavailable')
    await put(name,data)
  }
  await call(owner, 'ornament', {...upload(), previous:first.requestId}, 503)
  assert.deepEqual(files(), before)
  assert.equal((await room(owner)).members[0].revision, first.requestId)
  store.BUCKET.put = put
  const replacement = {...upload(), previous:first.requestId}
  await call(owner, 'ornament', replacement)
  assert.equal(files().length, 2)
  assert.ok(files().every(file => !before.includes(file)))
  await call(owner, 'ornament', {remove:true, previous:replacement.requestId})
  assert.deepEqual(files(), [])
})

test('If saving a new ornament fails after the upload, no orphaned art remains', async t => {
  const {call, store, files, room} = await setup(t)
  store.DB.prepare("CREATE TRIGGER fail_save BEFORE INSERT ON ornaments BEGIN SELECT RAISE(ABORT, 'Test write failure'); END").run()
  await call(owner, 'ornament', upload(), 503)
  assert.deepEqual((await room(owner)).members, [])
  assert.deepEqual(files(), [])
})

test('A failed update cleans up only the new files and preserves the last usable pair', async t => {
  const {call, store, files, room} = await setup(t)
  const first = upload()
  await call(owner, 'ornament', first)
  const original = files()
  store.DB.prepare("CREATE TRIGGER fail_update BEFORE UPDATE ON ornaments BEGIN SELECT RAISE(ABORT, 'Test write failure'); END").run()
  await call(owner, 'ornament', {...upload(), previous:first.requestId}, 503)
  assert.deepEqual(files(), original)
  const [member] = (await room(owner)).members
  assert.equal(member.revision, first.requestId)
})

test('A retry after a lost database response keeps the image pair already committed', async t => {
  const {call, send, store, files, room} = await setup(t)
  const prepare = store.DB.prepare
  let committed = false
  store.DB.prepare = query => {
    const statement = prepare(query)
    if (!/INSERT OR IGNORE INTO ornaments/.test(query)) return statement
    return {
      bind(...args) {
        const bound = statement.bind(...args)
        return {
          first() {
            committed = !!bound.first()
            throw Error('Test lost response')
          },
        }
      },
    }
  }
  const contribution = upload()
  const attempted = await send(owner, '/api/ornament', contribution)
  assert.ok(committed)
  assert.ok([200,503].includes(attempted.status))
  store.DB.prepare = prepare
  await call(owner, 'ornament', contribution)
  const {members} = await room(owner)
  assert.equal(members.length, 1)
  assert.equal(files().length, 2)
  assert.equal((await send(owner, members[0].art)).status, 200)
})
