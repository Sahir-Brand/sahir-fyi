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
// On the test site, Vercel previews and a local server, load the map review tool (never on sahir.fyi itself).
const review = String.raw`<script>if (/^test\.sahir\.fyi$|\.vercel\.app$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)) { var s = document.createElement("script"); s.src = "/assets/js/campus-review.js"; s.defer = true; document.head.appendChild(s); }</script>`;
if (!html.includes('campus-review.js')) html = html.replace('</body>', `  ${review}\n  </body>`);
// The Street View button's Google Maps key comes from apps/site/api/maps-key.mjs, never from the repo.
const key = `<script>window.campusMapsKey = fetch("/api/maps-key").then(function (r) { return r.ok ? r.json() : {}; }).then(function (d) { return d.key || null; }).catch(function () { return null; });</script>`;
if (!html.includes('campusMapsKey')) html = html.replace('</head>', `  ${key}\n  </head>`);
writeFileSync(page, html);
console.log('Built the campus map into apps/site/campus');
