import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const pwaDir = path.join(rootDir, 'src', 'pwa');

// Multi-page input: every existing HTML page in src/pwa keeps its exact filename.
const htmlInputs = Object.fromEntries(
  fs.readdirSync(pwaDir)
    .filter((f) => f.endsWith('.html'))
    .map((f) => [f.replace(/\.html$/, ''), path.join(pwaDir, f)])
);

// Static-first: GitHub Pages still serves src/pwa/ directly (no URL changes).
// Vite is used for local dev server + optional dist/ preview/verification.
export default defineConfig({
  root: pwaDir,
  publicDir: false,
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: false,
  },
  build: {
    outDir: path.join(rootDir, 'dist'),
    emptyOutDir: true,
    assetsDir: 'assets',
    copyPublicDir: false,
    rollupOptions: {
      input: htmlInputs,
    },
  },
});
