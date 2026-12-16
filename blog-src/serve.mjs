// Local preview of ../Orca with Cloudflare Pages-style clean URLs + /api/* via _worker.js:
//   node blog-src/serve.mjs [port]
//   GOOGLE_SA_KEY_FILE=/path/to/key.json node blog-src/serve.mjs [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'Orca');
const PORT = +process.argv[2] || 8788;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8' };

let workerEnv = {};
if (process.env.GOOGLE_SA_KEY_FILE && fs.existsSync(process.env.GOOGLE_SA_KEY_FILE)) {
  const sa = JSON.parse(fs.readFileSync(process.env.GOOGLE_SA_KEY_FILE, 'utf8'));
  workerEnv = { GOOGLE_CLIENT_EMAIL: sa.client_email, GOOGLE_PRIVATE_KEY: sa.private_key };
}
let workerMod = null;
const workerFile = path.resolve(ROOT, '..', 'worker', 'index.js');
if (fs.existsSync(workerFile)) {
  workerMod = (await import(pathToFileURL(workerFile).href)).default;
}

http.createServer(async (req, res) => {
  const fullUrl = new URL(req.url, `http://localhost:${PORT}`);
  if (workerMod && fullUrl.pathname.startsWith('/api/')) {
    const r = await workerMod.fetch(new Request(fullUrl, { method: req.method }), workerEnv);
    res.writeHead(r.status, Object.fromEntries(r.headers.entries()));
    return res.end(await r.text());
  }
  let p = decodeURIComponent(fullUrl.pathname);
  const candidates = p.endsWith('/') ? [p + 'index.html'] : [p, p + '.html', p + '/index.html'];
  for (const c of candidates) {
    const f = path.join(ROOT, c);
    if (f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isFile()) {
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' });
      return fs.createReadStream(f).pipe(res);
    }
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' }).end('404 ' + p);
}).listen(PORT, () => console.log(`Serving ${ROOT} on http://localhost:${PORT}`));
