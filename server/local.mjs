// Dev / preview only. The hosted entry never imports Node or accepts a local
// session. Bind exclusively to loopback. Browser profiles visiting an invite
// get distinct local identities, while direct preview opens as the host.
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { readFile, writeFile, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { api, digest } from './api.mjs'

export function localDatabase(dir) {
  const {DatabaseSync} = createRequire(import.meta.url)('node:sqlite')
  mkdirSync(dir, {recursive:true})
  const db = new DatabaseSync(resolve(dir,'tree.sqlite'))
  db.exec('PRAGMA busy_timeout=5000')
  db.exec('CREATE TABLE IF NOT EXISTS migrations (filename TEXT PRIMARY KEY)')
  for (const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()) {
    if (db.prepare('SELECT 1 FROM migrations WHERE filename=?').get(file)) continue
    db.exec('BEGIN IMMEDIATE')
    try {
      db.exec(readFileSync(resolve('drizzle',file),'utf8'))
      db.prepare('INSERT INTO migrations VALUES (?)').run(file)
      db.exec('COMMIT')
    } catch(error) { db.exec('ROLLBACK'); throw error }
  }
  function prepare(statement) {
    const order=[]
    const compiled=db.prepare(statement.replace(/\?(\d+)/g,(_,i)=>{order.push(Number(i)-1);return '?'}))
    function bind(...values) {
      const args=order.length ? order.map(i=>values[i]) : values
      return {
        first:()=>compiled.get(...args)??null,
        all:()=>({results:compiled.all(...args)}),
        run:()=>compiled.run(...args),
      }
    }
    return {bind,...bind()}
  }
  const DB = {
    prepare,
    batch(queries) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const results=queries.map(q=>q.all())
        db.exec('COMMIT')
        return results
      } catch (error) { db.exec('ROLLBACK'); throw error }
    }
  }
  const BUCKET = {
    async get(file) { try { return {body:await readFile(resolve(dir,file))} } catch { return null } },
    async put(file,data) { await writeFile(resolve(dir,file),new Uint8Array(data)) },
    async delete(files) { await Promise.all(files.map(f=>rm(resolve(dir,f),{force:true}))) },
  }
  return {DB, BUCKET, close:()=>db.close()}
}

function serve(server) {
  const testing = process.env.COLLECTIVE_TEST==='1'
  const store=localDatabase(resolve('.private',testing?'test-room':'local-room'))
  server.httpServer?.once('close',store.close)
  server.middlewares.use(async(req,res,next)=>{
    if (!req.url?.startsWith('/api/')) return next()
    try {
      const host=req.headers.host
      if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
          !['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress) ||
          (req.headers.origin && req.headers.origin!=='http://'+host)) {
        res.writeHead(403).end()
        return
      }
      const headers=new Headers(req.headers)
      const cookie=testing?'winter_test':'winter_local'
      const existing=req.headers.cookie?.split('; ').find(v=>v.startsWith(cookie+'='))?.split('=')[1]
      const joining=req.url==='/api/join'
      const visitor=existing || (joining?'local-'+crypto.randomUUID():'local-host')
      headers.set('oai-authenticated-user-id',visitor)
      headers.set('oai-authenticated-user-email',visitor==='local-host'?'host@localhost':'guest@localhost')
      const request = new Request('http://'+host+req.url,{
        headers,method:req.method,body:req.method==='POST'?req:undefined,duplex:'half'
      })
      const response=await api(request,{...store,HOST_DIGEST:await digest('collective-owner:host@localhost')})
      if (joining && response.ok && !existing) res.setHeader('Set-Cookie',cookie+'='+visitor+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000')
      res.writeHead(response.status,Object.fromEntries(response.headers))
      res.end(Buffer.from(await response.arrayBuffer()))
    } catch { res.writeHead(500).end() }
  })
}

export const localRoom={
  name:'local-collective',configureServer:serve,configurePreviewServer:serve,
  config() {
    if (existsSync('.openai/hosting.json')) return {build:{outDir:'.client-build'}}
  },
}
