/**
 * Lightweight static server — serves .dev-dist/ and proxies /api + /ws to :8080
 * Does NOT use esbuild. Run: node serve.mjs
 */
import { createServer, request as httpRequest } from 'http';
import { createReadStream, existsSync, statSync } from 'fs';
import { resolve, dirname, extname } from 'path';
import { fileURLToPath } from 'url';
import httpProxy from 'http-proxy';

const __dirname = dirname(fileURLToPath(import.meta.url));
const STATIC_DIR = resolve(__dirname, '.dev-dist');
const PORT = 3000;
const API_PORT = 8080;

const MIME = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const proxy = httpProxy.createProxyServer({ changeOrigin: true });

const server = createServer((req, res) => {
  // Proxy API and WS requests
  if (req.url.startsWith('/api') || req.url.startsWith('/ws')) {
    proxy.web(req, res, { target: `http://localhost:${API_PORT}` }, (err) => {
      res.writeHead(502);
      res.end(`Backend not running: ${err.message}`);
    });
    return;
  }

  // Static file serving with SPA fallback
  let filePath = resolve(STATIC_DIR, req.url.replace(/^\//, '') || 'index.html');

  // SPA fallback — serve index.html for any non-file route
  if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
    filePath = resolve(STATIC_DIR, 'index.html');
  }

  const ext = extname(filePath);
  const contentType = MIME[ext] || 'application/octet-stream';

  res.writeHead(200, { 'Content-Type': contentType });
  createReadStream(filePath).pipe(res);
});

server.on('upgrade', (req, socket, head) => {
  proxy.ws(req, socket, head, { target: `ws://localhost:${API_PORT}` });
});

server.listen(PORT, () => {
  console.log(`\n✅ NoQ UI ready!\n`);
  console.log(`   👉  http://localhost:${PORT}`);
  console.log(`   API gateway: http://localhost:${API_PORT}`);
  console.log(`\n   Note: If you edit source files, rebuild with:`);
  console.log(`   node dev.mjs  (full dev server with hot reload)\n`);
});
