import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const args = process.argv.slice(2);
const value = (flag, fallback) => {
  const index = args.indexOf(flag);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};
const host = value('--host', '127.0.0.1');
const port = Number(value('--port', process.env.PORT || '8080'));
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json', '.webp':'image/webp', '.wasm':'application/wasm', '.task':'application/octet-stream', '.txt':'text/plain; charset=utf-8' };

createServer((request, response) => {
  const raw = decodeURIComponent(new URL(request.url, `http://${request.headers.host || 'localhost'}`).pathname);
  const safe = normalize(raw).replace(/^(\.\.(\/|\\|$))+/, '');
  let path = join(process.cwd(), safe === '/' ? 'index.html' : safe);
  if (!existsSync(path) || statSync(path).isDirectory()) path = join(process.cwd(), 'index.html');
  response.setHeader('Content-Type', mime[extname(path)] || 'application/octet-stream');
  response.setHeader('Cache-Control', 'no-store');
  createReadStream(path).on('error', () => { response.statusCode = 404; response.end('Not found'); }).pipe(response);
}).listen(port, host, () => console.log(`Preview ready at http://${host}:${port}`));
