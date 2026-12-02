// Server production tối giản cho web (dùng với PM2, không cần nginx, không cần thư viện ngoài):
//  - phục vụ file tĩnh trong dist/ (SPA: đường dẫn lạ → index.html)
//  - chuyển tiếp /api/* và /ping sang Spring Boot API
// Biến môi trường: PORT (mặc định 8080), HOST (0.0.0.0), API_UPSTREAM (http://127.0.0.1:8081), WEB_DIST (dist)
import http from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
const API = new URL(process.env.API_UPSTREAM || 'http://127.0.0.1:8081');
const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), process.env.WEB_DIST || 'dist');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function proxy(req, res) {
  const headers = { ...req.headers, host: API.host, 'x-forwarded-for': req.socket.remoteAddress || '' };
  // Web và API cùng domain qua proxy → bỏ Origin để Spring không áp CORS
  delete headers.origin;
  const upstream = http.request(
    { hostname: API.hostname, port: API.port || 80, path: req.url, method: req.method, headers },
    (r) => {
      res.writeHead(r.statusCode || 502, r.headers);
      r.pipe(res);
    },
  );
  upstream.on('error', () => {
    if (!res.headersSent) res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('API chưa sẵn sàng');
  });
  req.pipe(upstream);
}

function send(res, file, immutable) {
  res.writeHead(200, {
    'content-type': TYPES[extname(file)] || 'application/octet-stream',
    // File trong /assets có hash trong tên → cache lâu; index.html luôn lấy bản mới
    'cache-control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  createReadStream(file).pipe(res);
}

http
  .createServer((req, res) => {
    const url = req.url || '/';
    if (url.startsWith('/api/') || url === '/ping') return proxy(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405);
      return res.end();
    }
    let path;
    try {
      path = decodeURIComponent(url.split('?')[0]);
    } catch {
      res.writeHead(400);
      return res.end();
    }
    const file = normalize(join(ROOT, path));
    // Chặn truy cập ra ngoài thư mục dist (../)
    if (file !== ROOT && !file.startsWith(ROOT + sep)) {
      res.writeHead(403);
      return res.end();
    }
    let isFile = false;
    try {
      isFile = statSync(file).isFile();
    } catch {
      /* không tồn tại → SPA fallback */
    }
    if (isFile) return send(res, file, path.startsWith('/assets/'));
    send(res, join(ROOT, 'index.html'), false);
  })
  .listen(PORT, HOST, () => console.log(`Web: http://${HOST}:${PORT} → API ${API.origin}`));
