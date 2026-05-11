/**
 * NoQ UI Build Script — esbuild + Tailwind CDN
 * Works on Node 25. No file-system scanning required.
 * Usage: node build.mjs [--dev]
 */
import * as esbuild from 'esbuild';
import { mkdirSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const isDev = process.argv.includes('--dev');
const outdir = resolve(__dirname, 'dist');

mkdirSync(outdir, { recursive: true });

console.log('⚡ Building NoQ UI with esbuild...\n');

const result = await esbuild.build({
  entryPoints: ['src/main.jsx'],
  bundle: true,
  outfile: 'dist/bundle.js',
  platform: 'browser',
  format: 'esm',
  jsx: 'automatic',
  jsxImportSource: 'react',
  loader: {
    '.jsx': 'jsx',
    '.js': 'jsx',
    '.css': 'empty',   // CSS handled via CDN
    '.svg': 'dataurl',
    '.png': 'dataurl',
    '.gif': 'dataurl',
  },
  resolveExtensions: ['.jsx', '.js', '.ts', '.tsx', '.json'],
  define: {
    'process.env.NODE_ENV': isDev ? '"development"' : '"production"',
    'import.meta.env': `{"VITE_API_URL":"","VITE_WS_URL":"","MODE":"${isDev ? 'development' : 'production'}","DEV":${isDev},"PROD":${!isDev}}`,
  },
  minify: !isDev,
  sourcemap: isDev ? 'inline' : false,
  treeShaking: !isDev,
  logLevel: 'info',
  metafile: true,
});

if (result.errors.length > 0) {
  console.error('❌ Build errors:', result.errors);
  process.exit(1);
}

// Print bundle sizes
const outputs = Object.entries(result.metafile.outputs);
for (const [file, info] of outputs) {
  const kb = (info.bytes / 1024).toFixed(1);
  console.log(`  ${file}: ${kb} KB`);
}

// index.html with Tailwind CDN
writeFileSync(
  resolve(outdir, 'index.html'),
  `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>NoQ — Digital Queue Management</title>
    <!-- Tailwind CSS via CDN (auto-applies utility classes) -->
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
      tailwind.config = {
        theme: {
          extend: {}
        }
      }
    </script>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #f9fafb; }
      #root { min-height: 100vh; }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./bundle.js"></script>
  </body>
</html>`
);

console.log('\n✅ Build complete! dist/ is ready.\n');
console.log('   Serve: cd dist && python3 -m http.server 3000');
console.log('   Or:    npx serve dist -p 3000\n');
