#!/usr/bin/env node
/*
 * Visual regression test: screenshots every demo (light and dark) and compares them with the
 * baseline images in tests/visual/baseline/. No packages: headless Chrome over the DevTools
 * protocol and a small PNG codec (scripts/png.mjs).
 *
 *   node scripts/visual.mjs --update            take new baseline images (after an intended change)
 *   node scripts/visual.mjs                     compare; exit code 1 when a demo looks different
 *
 * Options:
 *   --url http://localhost:5173/   use a running docs server instead of starting one
 *   --port 5217                    port for the Vite server this script starts
 *   --filter button,table          only demos whose id contains one of these
 *   --theme light|dark             only one theme (default: both)
 *   --width 1024 --height 768      viewport (screenshots grow to the full page height)
 *   --threshold 24                 per-channel difference (0-255) that counts as a changed pixel
 *   --tolerance 0.001              share of changed pixels allowed before a demo fails (0.1%)
 *   --concurrency 4                tabs at once
 *   --cdp-port 9357                Chrome remote debugging port
 *   --mask "<css selector>"        hide elements that move on their own (repeatable or comma list);
 *                                  default: busy loading bars ([role=progressbar][aria-busy=true])
 *
 * Output: tests/visual/report/index.html with baseline / current / diff for every changed demo.
 * The clock, Math.random, animations and transitions are frozen so screenshots repeat.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import process from 'node:process';
import { ROOT, eachWithPages, launchBrowser, listDemos, openDemo, parseArgs, startServer } from './browser.mjs';
import { comparePNG, decodePNG, encodePNG } from './png.mjs';

const args = parseArgs();
const update = !!args.update;
const themes = args.theme ? [args.theme] : ['light', 'dark'];
const width = Number(args.width ?? 1024);
const height = Number(args.height ?? 768);
const threshold = Number(args.threshold ?? 24);
const tolerance = Number(args.tolerance ?? 0.001);
const concurrency = Number(args.concurrency ?? 4);
// parts driven by JS timers cannot be frozen by the stable clock; they are hidden before the shot
const mask = ['[role="progressbar"][aria-busy="true"]', ...[].concat(args.mask ?? []).filter((m) => typeof m === 'string')].join(', ');

const BASE_DIR = join(ROOT, 'tests/visual/baseline');
const REPORT_DIR = join(ROOT, 'tests/visual/report');
const fileOf = (id, theme) => `${id.replace('/', '__')}.${theme}.png`;

const demos = listDemos({ filter: args.filter });
if (!demos.length) {
  console.error('No demos match.');
  process.exit(2);
}

const server = await startServer({ url: args.url, port: Number(args.port ?? 5217) });
const browser = await launchBrowser({ port: Number(args['cdp-port'] ?? 9357), width, height });
if (!update) {
  rmSync(REPORT_DIR, { recursive: true, force: true });
  mkdirSync(join(REPORT_DIR, 'img'), { recursive: true });
}
mkdirSync(BASE_DIR, { recursive: true });

const results = []; // { id, theme, status: 'same' | 'changed' | 'new' | 'skipped' | 'updated', ratio?, note? }
const jobs = demos.flatMap((id) => themes.map((theme) => ({ id, theme })));
let done = 0;
const started = Date.now();

try {
  await eachWithPages(browser, jobs, concurrency, async ({ id, theme }, page) => {
    const opened = await openDemo(page, server.url, id, { theme }).catch((e) => ({ ok: false, reason: e.message }));
    done++;
    const tag = `[${String(done).padStart(String(jobs.length).length)}/${jobs.length}] ${id} (${theme})`;
    if (!opened.ok) {
      results.push({ id, theme, status: 'skipped', note: String(opened.reason).split('\n')[0] });
      console.log(`${tag}  skipped: ${String(opened.reason).split('\n')[0]}`);
      return;
    }
    await page.evaluate((selector) => {
      const style = document.createElement('style');
      style.textContent = `${selector} { visibility: hidden !important; }`;
      document.head.appendChild(style);
    }, mask);
    const png = await page.screenshot();
    const file = fileOf(id, theme);
    const basePath = join(BASE_DIR, file);
    if (update) {
      writeFileSync(basePath, png);
      results.push({ id, theme, status: 'updated' });
      console.log(`${tag}  saved`);
      return;
    }
    const current = join(REPORT_DIR, 'img', file.replace(/\.png$/, '.current.png'));
    if (!existsSync(basePath)) {
      writeFileSync(current, png);
      results.push({ id, theme, status: 'new', current });
      console.log(`${tag}  no baseline (run with --update)`);
      return;
    }
    const cmp = comparePNG(decodePNG(readFileSync(basePath)), decodePNG(png), { threshold });
    if (cmp.sameSize && cmp.ratio <= tolerance) {
      results.push({ id, theme, status: 'same', ratio: cmp.ratio });
      return;
    }
    writeFileSync(current, png);
    const baseCopy = join(REPORT_DIR, 'img', file.replace(/\.png$/, '.baseline.png'));
    copyFileSync(basePath, baseCopy);
    const diffPath = join(REPORT_DIR, 'img', file.replace(/\.png$/, '.diff.png'));
    writeFileSync(diffPath, encodePNG(cmp.diff));
    const note = cmp.sameSize ? `${(cmp.ratio * 100).toFixed(2)}% of pixels changed` : 'size changed';
    results.push({ id, theme, status: 'changed', ratio: cmp.ratio, note, current, baseline: baseCopy, diff: diffPath });
    console.log(`${tag}  CHANGED: ${note}`);
  });
} finally {
  await browser.close();
  server.close();
}

const count = (s) => results.filter((r) => r.status === s).length;
const secs = ((Date.now() - started) / 1000).toFixed(0);
if (update) {
  console.log(`\nSaved ${count('updated')} baseline images to ${relative(ROOT, BASE_DIR)} (${count('skipped')} skipped) in ${secs}s.`);
  process.exit(0);
}

writeReport();
console.log(
  `\n${count('same')} same, ${count('changed')} changed, ${count('new')} without baseline, ${count('skipped')} skipped (${secs}s).` +
    (count('changed') || count('new') ? `\nReport: ${relative(ROOT, join(REPORT_DIR, 'index.html'))}` : '')
);
process.exit(count('changed') ? 1 : 0);

function writeReport() {
  const rel = (p) => relative(REPORT_DIR, p).split('\\').join('/');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const changed = results.filter((r) => r.status === 'changed').sort((a, b) => a.id.localeCompare(b.id));
  const added = results.filter((r) => r.status === 'new');
  const skipped = results.filter((r) => r.status === 'skipped');
  const card = (r) => `
    <section>
      <h2>${esc(r.id)} <small>${r.theme} · ${esc(r.note ?? '')}</small></h2>
      <div class="row">
        <figure><figcaption>Baseline</figcaption><img src="${rel(r.baseline)}" alt="Baseline of ${esc(r.id)}"></figure>
        <figure><figcaption>Current</figcaption><img src="${rel(r.current)}" alt="Current ${esc(r.id)}"></figure>
        <figure><figcaption>Diff</figcaption><img src="${rel(r.diff)}" alt="Changed pixels of ${esc(r.id)}"></figure>
      </div>
    </section>`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Visual test report</title>
<style>
  :root { color-scheme: light dark; font-family: system-ui, sans-serif; }
  body { margin: 0 auto; max-width: 1600px; padding: 24px 16px; }
  h1 { font-size: 20px; } h2 { font-size: 15px; margin: 0 0 8px; } small { font-weight: 400; opacity: .7; }
  section { border: 1px solid #8884; border-radius: 8px; padding: 12px; margin: 16px 0; }
  .row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  figure { margin: 0; } figcaption { font-size: 12px; opacity: .7; margin-bottom: 4px; }
  img { max-width: 100%; border: 1px solid #8884; background: repeating-conic-gradient(#8882 0 25%, transparent 0 50%) 0 0 / 16px 16px; }
  ul { font-size: 14px; }
</style></head><body>
<h1>Visual test report</h1>
<p>${count('same')} same · ${changed.length} changed · ${added.length} without baseline · ${skipped.length} skipped · threshold ${threshold}, tolerance ${(tolerance * 100).toFixed(2)}%</p>
${changed.map(card).join('')}
${added.length ? `<h2>Without baseline</h2><ul>${added.map((r) => `<li>${esc(r.id)} (${r.theme}) — <a href="${rel(r.current)}">current</a></li>`).join('')}</ul>` : ''}
${skipped.length ? `<h2>Skipped</h2><ul>${skipped.map((r) => `<li>${esc(r.id)} (${r.theme}): ${esc(r.note)}</li>`).join('')}</ul>` : ''}
</body></html>`;
  mkdirSync(dirname(join(REPORT_DIR, 'index.html')), { recursive: true });
  writeFileSync(join(REPORT_DIR, 'index.html'), html);
}
