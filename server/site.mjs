import { api } from './api.mjs'

const files = __ASSETS__
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname
    if (path.startsWith('/api/')) return api(request, env)
    const file = files[path==='/'?'/index.html':path]
    if (!file || !['GET','HEAD'].includes(request.method)) return new Response(null,{status:404})
    const [type,encoded]=file
    const headers={
      'Content-Type':type,
      'Cache-Control':path.startsWith('/assets/')?'private, max-age=31536000, immutable':'private, no-cache',
      'X-Content-Type-Options':'nosniff',
      'Referrer-Policy':'no-referrer',
      'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; base-uri 'none'; object-src 'none'; form-action 'self'",
    }
    return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),{headers})
  }
}
