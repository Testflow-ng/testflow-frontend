#!/usr/bin/env node
/**
 * Bundle budget report. Run after `npm run build`:
 *   node scripts/bundle-budget.mjs [--check]
 * Prints the main chunk, the largest chunks and the PWA precache size.
 * --check exits 1 when a budget is exceeded (for CI / pre-merge).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const dist = path.resolve('dist');
const assetsDir = path.join(dist, 'assets');
if (!fs.existsSync(assetsDir)) {
  console.error('No dist/assets. Run npm run build first.');
  process.exit(2);
}

const gzip = (file) => zlib.gzipSync(fs.readFileSync(file)).length;
const kb = (n) => `${(n / 1024).toFixed(1)} kB`;

const files = fs.readdirSync(assetsDir)
  .filter((f) => f.endsWith('.js') || f.endsWith('.css'))
  .map((f) => {
    const full = path.join(assetsDir, f);
    return { name: f, bytes: fs.statSync(full).size, gzip: gzip(full) };
  })
  .sort((a, b) => b.bytes - a.bytes);

const main = files.find((f) => /^index-.*\.js$/.test(f.name));
const mainCss = files.find((f) => /^index-.*\.css$/.test(f.name));

// Precache = what vite.config.js globPatterns puts in the service worker:
// shell html + main js/css + icons. Read the generated sw.js manifest when
// present so the number is the real one, not an estimate.
let precache = null;
const swPath = path.join(dist, 'sw.js');
if (fs.existsSync(swPath)) {
  const sw = fs.readFileSync(swPath, 'utf8');
  const urls = [...new Set([...sw.matchAll(/\{url:"([^"]+)"/g)].map((m) => m[1]))];
  let bytes = 0;
  for (const url of urls) {
    const full = path.join(dist, url);
    if (fs.existsSync(full)) bytes += fs.statSync(full).size;
  }
  precache = { entries: urls.length, bytes };
}

// Budgets (batch 2, 2026-12-28). Main chunk was 1,862 kB / 525 kB gzip and
// precache 263 entries / 7.25 MB before code-splitting. Keep headroom small
// so regressions are caught, and raise only with a reason in the PR.
export const BUDGETS = {
  mainJsGzip: 260 * 1024,
  mainCssGzip: 80 * 1024,
  precacheBytes: 1.25 * 1024 * 1024,
  precacheEntries: 20,
};

console.log('Largest chunks:');
for (const f of files.slice(0, 12)) console.log(`  ${f.name.padEnd(48)} ${kb(f.bytes).padStart(10)}  gzip ${kb(f.gzip)}`);
if (main) console.log(`\nMain JS:  ${main.name} ${kb(main.bytes)} (gzip ${kb(main.gzip)}, budget gzip ${kb(BUDGETS.mainJsGzip)})`);
if (mainCss) console.log(`Main CSS: ${mainCss.name} ${kb(mainCss.bytes)} (gzip ${kb(mainCss.gzip)}, budget gzip ${kb(BUDGETS.mainCssGzip)})`);
if (precache) console.log(`Precache: ${precache.entries} entries, ${kb(precache.bytes)} (budget ${BUDGETS.precacheEntries} entries / ${kb(BUDGETS.precacheBytes)})`);
console.log(`Total JS+CSS assets: ${files.length} files, ${kb(files.reduce((a, f) => a + f.bytes, 0))}`);

if (process.argv.includes('--check')) {
  const failures = [];
  if (main && main.gzip > BUDGETS.mainJsGzip) failures.push(`main JS gzip ${kb(main.gzip)} > ${kb(BUDGETS.mainJsGzip)}`);
  if (mainCss && mainCss.gzip > BUDGETS.mainCssGzip) failures.push(`main CSS gzip ${kb(mainCss.gzip)} > ${kb(BUDGETS.mainCssGzip)}`);
  if (precache && precache.bytes > BUDGETS.precacheBytes) failures.push(`precache ${kb(precache.bytes)} > ${kb(BUDGETS.precacheBytes)}`);
  if (precache && precache.entries > BUDGETS.precacheEntries) failures.push(`precache entries ${precache.entries} > ${BUDGETS.precacheEntries}`);
  if (failures.length) {
    console.error(`\nBundle budget exceeded:\n- ${failures.join('\n- ')}`);
    process.exit(1);
  }
  console.log('\nBundle budget: OK');
}
