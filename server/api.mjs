import { picture } from './picture.mjs'

const noStore = { 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff' }
const json = (value, status=200) => Response.json(value, {status, headers:noStore})
const fail = (message,status=400) => { throw json({error:message},status) }
const invalid = () => fail('Check the details and try again.')
const forbidden = () => fail('You don’t have permission to do that.',403)
const conflict = () => fail('This ornament changed elsewhere. Reopen the editor to see the latest version.',409)
const uuid = () => crypto.randomUUID()
const hex = bytes => Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
export const digest = async value => hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))))

function tidy(value, max) {
  if (typeof value!=='string' || /[\p{Cc}\p{Cs}\p{Bidi_Control}\p{Zl}\p{Zp}]/u.test(value)) invalid()
  const s = value.normalize('NFC').trim()
  if (!s || !s.replace(/[\p{Cf}\p{M}\p{Z}]/gu,'') || [...s].length>max) invalid()
  return s
}

async function bodyOf(request) {
  if (!request.headers.get('content-type')?.startsWith('application/json') ||
    request.headers.get('x-collective')!=='1' ||
    request.headers.get('sec-fetch-site')==='cross-site') forbidden()
  const limit = 460000
  const tooLarge = () => fail('Choose a smaller image.',413)
  if (Number(request.headers.get('content-length'))>limit) tooLarge()
  const stream=request.body?.getReader()
  if (!stream) invalid()
  const parts=[]
  let size=0
  for (;;) {
    const {value,done}=await stream.read()
    if (done) break
    if ((size+=value.byteLength)>limit) { void stream.cancel(); tooLarge() }
    parts.push(value)
  }
  let body
  try { body=JSON.parse(await new Blob(parts).text()) } catch { invalid() }
  if (!body || typeof body!=='object' || Array.isArray(body)) invalid()
  return body
}

// Only Sites supplies the identity headers. The local adapter injects its own
// loopback test identity before entering this handler.
export async function api(request, env) {
  try { return await handle(request,env) }
  catch (error) {
    if (error instanceof Response) return error
    return json({error:'The room couldn’t sync. Please try again.'},503)
  }
}

async function handle(request, env) {
  const path = new URL(request.url).pathname
  const id = request.headers.get('oai-authenticated-user-id')
  // The room itself is public. A visit without an identity never reads
  // the membership database, the shared tree or the artwork bucket.
  if (!id && path==='/api/room' && request.method==='GET') {
    return json({role:'visitor',members:[],letters:[],mine:null})
  }
  if (!id) fail('Sign in with ChatGPT to join the tree.',401)
  const email = request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()
  const owner = email && await digest('collective-owner:'+email)===env.HOST_DIGEST
  const uid = await digest('visitor:'+id)
  const { DB, BUCKET }=env
  const sql=(s,...values)=>values.length?DB.prepare(s).bind(...values):DB.prepare(s)
  const role=owner?'owner':(await sql('SELECT role FROM grants WHERE visitor=?',uid).first())?.role ?? 'guest'
  const staff=role==='owner'||role==='coordinator'
  const canManage = target => role==='owner' || role==='coordinator' && target==='co-lead'
  const get=request.method==='GET'
  if (!get && request.method!=='POST') fail('Unsupported action.',405)
  const body=get?null:await bodyOf(request)
  const erase = async key=>{
    if (key) await BUCKET.delete([key+'.png', key+'-small.png']).catch(()=>{})
  }

  if (path==='/api/join' && !get) {
    if (role!=='guest') return json({ok:true})
    if (!/^[a-f0-9]{48}$/.test(body.token)) invalid()
    const joined=await sql('UPDATE grants SET visitor=? WHERE token=? AND visitor IS NULL AND expires>? RETURNING id',
      uid,await digest(body.token),Date.now()).first()
    if (!joined) fail('That invitation has expired or was already used. Ask for a new link.',410)
    return json({ok:true})
  }

  if (path==='/api/room' && get) {
    if (role==='guest') return json({role,members:[],letters:[],mine:null})
    const [tree,gifts]=await DB.batch([
      sql('SELECT slot,name,color,motif,artwork,revision,visitor=? AS mine FROM ornaments ORDER BY slot',uid),
      sql('SELECT box,message FROM letters ORDER BY box'),
    ])
    const members=tree.results.map(({slot,name,color,motif,artwork,revision})=>({
      slot,name,color,motif,revision,
      ...(artwork?{art:'/api/art/'+artwork+'.png',thumb:'/api/art/'+artwork+'-small.png'}:{})
    }))
    const mine=tree.results.find(item=>item.mine)?.slot ?? null
    const state={role,members,mine,letters:gifts.results}
    const etag='"'+await digest(JSON.stringify(state))+'"'
    const headers={...noStore,ETag:etag}
    return request.headers.get('If-None-Match')===etag ?
      new Response(null,{status:304,headers}) : Response.json(state,{headers})
  }
  if (role==='guest') forbidden()

  const file=/^\/api\/art\/([0-9a-f-]{36})(-small)?\.png$/.exec(path)
  if (file && get) {
    if (!(await sql('SELECT slot FROM ornaments WHERE artwork=?',file[1]).first())) fail('Artwork unavailable.',404)
    const object=await BUCKET.get(file[1]+(file[2]||'')+'.png')
    if (!object) fail('Artwork unavailable.',404)
    return new Response(object.body,{headers:{...noStore,'Content-Type':'image/png','Cross-Origin-Resource-Policy':'same-origin'}})
  }

  if (path==='/api/ornament' && !get) {
    const current=await sql('SELECT slot,revision,artwork FROM ornaments WHERE visitor=?',uid).first()
    if (body.remove===true) {
      if (!current) return json({ok:true})
      if (current.revision!==body.previous) conflict()
      if (!await sql('DELETE FROM ornaments WHERE visitor=? AND revision=? RETURNING slot',uid,current.revision).first()) conflict()
      await erase(current.artwork)
      return json({ok:true})
    }
    if (typeof body.requestId!=='string'|| !/^[0-9a-f-]{36}$/.test(body.requestId)) invalid()
    if (current?.revision===body.requestId) return json({slot:current.slot})
    if ((current?.revision??null)!==body.previous) conflict()
    const name=tidy(body.name,24)
    const {color,motif,art,thumb,requestId}=body
    if (typeof color!=='string'|| !/^#[0-9a-f]{6}$/i.test(color) || !Number.isInteger(motif) || motif<0 || motif>4) invalid()
    let key=null
    if (art!==null) {
      if (current?.artwork && art==='/api/art/'+current.artwork+'.png') key=current.artwork
      else {
        let full,small
        try { full=await picture(art,256); small=await picture(thumb,64) }
        catch { fail('The artwork could not be read. Choose the image again.') }
        key=uuid()
        try {
          await BUCKET.put(key+'.png',full)
          await BUCKET.put(key+'-small.png',small)
        } catch(error) { await erase(key); throw error }
      }
    }
    // Allocate and reserve the first free branch in a single write. A visitor
    // has one row. A concurrent save must also match its previous revision.
    const permitted=owner?'1':'EXISTS (SELECT 1 FROM grants WHERE visitor=?1)'
    let saved
    try {
      saved=current ?
        await sql(`UPDATE ornaments SET name=?2,color=?3,motif=?4,artwork=?5,revision=?6
          WHERE visitor=?1 AND revision=?7 AND ${permitted} RETURNING slot`,
          uid,name,color,motif,key,requestId,current.revision).first() :
        await sql(`WITH RECURSIVE slots(n) AS (VALUES(0) UNION ALL SELECT n+1 FROM slots WHERE n<99)
          INSERT OR IGNORE INTO ornaments(visitor,name,color,motif,artwork,revision,slot)
          SELECT ?1,?2,?3,?4,?5,?6,n FROM slots WHERE ${permitted}
          AND NOT EXISTS (SELECT 1 FROM ornaments WHERE slot=n) ORDER BY n LIMIT 1 RETURNING slot`,
          uid,name,color,motif,key,requestId).first()
    } catch(error) {
      // A transport error can occur after a successful write. Only discard
      // a new upload if we can establish that no ornament references it.
      if (key && current?.artwork!==key && !await sql('SELECT slot FROM ornaments WHERE artwork=?',key).first()) {
        await erase(key)
      }
      if (current?.artwork && current.artwork!==key && !await sql('SELECT slot FROM ornaments WHERE artwork=?',current.artwork).first()) {
        await erase(current.artwork)
      }
      throw error
    }
    if (!saved) {
      if (key!==current?.artwork) await erase(key)
      const other=await sql('SELECT revision,slot FROM ornaments WHERE visitor=?',uid).first()
      if (other?.revision===requestId) return json({slot:other.slot})
      if (current||other) conflict()
      fail('All 100 branches are taken. Your design is still here.',409)
    }
    if (current?.artwork!==key) await erase(current?.artwork)
    return json(saved)
  }
  if (!staff) forbidden()
  if (path==='/api/letter' && !get) {
    const {box,message}=body
    if (!Number.isInteger(box)||box<0||box>4) invalid()
    if (message===null) await sql('DELETE FROM letters WHERE box=?',box).run()
    else await sql('INSERT OR REPLACE INTO letters(box,visitor,message) VALUES(?,?,?)',box,uid,tidy(message,140)).run()
    return json({ok:true})
  }
  if (path==='/api/invite' && !get) {
    if (!['co-lead','coordinator'].includes(body.role)||!canManage(body.role)) forbidden()
    const token=hex(crypto.getRandomValues(new Uint8Array(24)))
    const expires=Date.now()+7*86400000
    await sql('INSERT INTO grants(id,token,role,expires,issued_by) VALUES(?,?,?,?,?)',uuid(),await digest(token),body.role,expires,uid).run()
    return json({token,expires})
  }
  if (path==='/api/guests' && get) {
    const {results}=await sql(`SELECT g.id,g.role,g.expires,g.visitor IS NOT NULL AS joined,o.name
      FROM grants g LEFT JOIN ornaments o ON o.visitor=g.visitor
      WHERE g.visitor IS NOT NULL OR g.expires>? ORDER BY g.expires DESC`,Date.now()).all()
    return json(results.filter(g=>canManage(g.role)))
  }
  if (path==='/api/revoke' && !get) {
    const grant=await sql('SELECT role,visitor FROM grants WHERE id=?',tidy(body.id,36)).first()
    if (!grant || !canManage(grant.role)) forbidden()
    const [removed]=await DB.batch([
      sql('DELETE FROM ornaments WHERE visitor IN (SELECT visitor FROM grants WHERE id=?) RETURNING artwork',body.id),
      sql('DELETE FROM letters WHERE visitor IN (SELECT visitor FROM grants WHERE id=?)',body.id),
      sql('DELETE FROM grants WHERE id=?',body.id)
    ])
    await erase(removed.results[0]?.artwork)
    return json({ok:true})
  }
  fail('Unknown room action.',404)
}
