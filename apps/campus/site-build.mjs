// sahir.fyi only, not part of the upstream project.
// Builds the campus map into apps/site/campus so it is served at sahir.fyi/campus.
// Run from the repo root: npm run build:campus
import { build } from 'vite';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, '../site/campus');

await build({
  root: here,
  base: '/campus/',
  logLevel: 'warn',
  build: { outDir, emptyOutDir: true, chunkSizeWarningLimit: 1200 },
});

// Keep the page out of search results until Sahir decides to list it.
const page = resolve(outDir, 'index.html');
let html = readFileSync(page, 'utf8');
if (!html.includes('name="robots"')) {
  html = html.replace('<meta charset="utf-8" />', '<meta charset="utf-8" />\n    <meta name="robots" content="noindex" />');
}
writeFileSync(page, html);
console.log('Built the campus map into apps/site/campus');
