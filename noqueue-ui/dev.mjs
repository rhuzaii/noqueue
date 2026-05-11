/**
 * NoQ UI Dev Server — esbuild serve + Tailwind CDN
 * Works on Node 25. No file-system scanning.
 * Usage: node dev.mjs
 */
import * as esbuild from 'esbuild';
import { mkdirSync, writeFileSync, readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createServer, request as httpRequest } from 'http';
import httpProxy from 'http-proxy';
const { createProxyServer } = httpProxy;

const __dirname = dirname(fileURLToPath(import.meta.url));
const outdir = resolve(__dirname, '.dev-dist');
const PORT = 3000;
const API_PORT = 8080;

mkdirSync(outdir, { recursive: true });

// Write dev index.html with Tailwind CDN
writeFileSync(
  resolve(outdir, 'index.html'),
  `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>NoQ — Digital Queue Management</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #f9fafb; }
      #root { min-height: 100vh; }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/bundle.js"></script>
  </body>
</html>`
);

console.log('⚡ Starting NoQ Dev Server...');

// esbuild context with watch
const ctx = await esbuild.context({
  entryPoints: [resolve(__dirname, 'src/main.jsx')],
  bundle: true,
  outfile: resolve(outdir, 'bundle.js'),
  platform: 'browser',
  format: 'esm',
  jsx: 'automatic',
  jsxImportSource: 'react',
  loader: {
    '.jsx': 'jsx',
    '.js': 'jsx',
    '.css': 'empty',
    '.svg': 'dataurl',
    '.png': 'dataurl',
  },
  define: {
    'process.env.NODE_ENV': '"development"',
    'import.meta.env': '{"VITE_API_URL":"","VITE_WS_URL":"","MODE":"development","DEV":true,"PROD":false}',
  },
  sourcemap: 'inline',
  logLevel: 'warning',
});

await ctx.watch();

const { host, port: esbuildPort } = await ctx.serve({
  servedir: outdir,
});

// Proxy: /api + /ws → backend 8080, everything else → esbuild (with SPA fallback)
const proxy = createProxyServer({ changeOrigin: true });
const indexHtml = resolve(outdir, 'index.html');

const server = createServer((req, res) => {
  if (req.url?.startsWith('/api') || req.url?.startsWith('/ws')) {
    proxy.web(req, res, { target: `http://localhost:${API_PORT}` }, (err) => {
      res.writeHead(502);
      res.end(`Backend not running: ${err.message}`);
    });
  } else {
    // Forward to esbuild; if 404, serve index.html for SPA routing
    const proxyReq = httpRequest(
      { host, port: esbuildPort, path: req.url, method: req.method, headers: req.headers },
      (proxyRes) => {
        if (proxyRes.statusCode === 404 && !req.url.includes('.')) {
          // SPA fallback: serve index.html for non-file routes
          const html = readFileSync(indexHtml);
          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end(html);
        } else {
          res.writeHead(proxyRes.statusCode, proxyRes.headers);
          proxyRes.pipe(res);
        }
      }
    );
    proxyReq.on('error', () => {
      res.writeHead(502);
      res.end('esbuild server not available');
    });
    req.pipe(proxyReq);
  }
});

server.on('upgrade', (req, socket, head) => {
  proxy.ws(req, socket, head, { target: `ws://localhost:${API_PORT}` });
});

server.listen(PORT, () => {
  console.log(`\n✅ NoQ UI ready!\n`);
  console.log(`   App:     http://localhost:${PORT}`);
  console.log(`   Backend: http://localhost:${API_PORT}`);
  console.log(`   Hot reload: edit any src/ file and refresh\n`);
  console.log('   Press Ctrl+C to stop\n');
});

process.on('SIGINT', () => {
  ctx.dispose();
  server.close();
  process.exit(0);
});
