// Local stand-in for Vercel: serves the site and runs api/ with an in-memory Blob store.
// node game/tests/cloud/server.mjs   (PORT=3000, STORE=private|public)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import url from 'node:url';
const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '../../..'), MODE = process.env.STORE || 'private';
const store = globalThis.__store = new Map();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ss-api-'));
fs.writeFileSync(path.join(tmp, 'mock-blob.js'), `
const S = globalThis.__store, MODE = ${JSON.stringify(MODE)};
export async function put(p, body, o) { if (o.access !== MODE) throw new Error('Cannot use ' + o.access + ' access on a ' + MODE + ' store'); if (!o.allowOverwrite && S.has(p)) throw new Error('exists'); S.set(p, body); return { pathname: p }; }
export async function get(p, o) { if (o.access !== MODE) throw new Error('Cannot use ' + o.access + ' access on a ' + MODE + ' store'); if (!S.has(p)) return null; return { statusCode: 200, stream: new Response(S.get(p)).body }; }`);
for (const f of fs.readdirSync(path.join(ROOT, 'api'))) fs.writeFileSync(path.join(tmp, f), fs.readFileSync(path.join(ROOT, 'api', f), 'utf8').replace("'@vercel/blob'", "'./mock-blob.js'"));
process.env.BLOB_READ_WRITE_TOKEN ||= 'local-test';
const routes = {};
for (const f of fs.readdirSync(tmp)) if (!f.startsWith('_') && f !== 'mock-blob.js') routes['/api/' + f.replace('.js', '')] = await import(path.join(tmp, f));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname === '/__store') { res.end(JSON.stringify([...store.entries()].map(([k, v]) => [k, JSON.parse(v).last]))); return; }
  if (u.pathname.startsWith('/api/')) {
    const body = await new Promise(r => { let d = ''; req.on('data', c => d += c); req.on('end', () => r(d)); });
    const h = routes[u.pathname] && routes[u.pathname][req.method];
    const r = h ? await h(new Request('http://localhost' + req.url, { method: req.method, headers: req.headers, body: req.method === 'POST' ? body : undefined })) : new Response('no', { status: 405 });
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(await r.text()); return;
  }
  const f = path.join(ROOT, u.pathname === '/' ? 'index.html' : u.pathname);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(process.env.PORT || 3000, () => console.log('local site on', process.env.PORT || 3000, MODE));
