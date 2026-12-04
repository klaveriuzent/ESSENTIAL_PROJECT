#!/usr/bin/env node
/*
 * Accessibility check of every demo, in headless Chrome over the DevTools protocol (no packages).
 *
 *   node scripts/a11y.mjs                       all demos, light theme; exit code 1 on errors
 *   node scripts/a11y.mjs --filter table,form   only demos whose id contains one of these
 *   node scripts/a11y.mjs --theme dark          check the dark theme (contrast differs)
 *   node scripts/a11y.mjs --json report.json    also write the findings as JSON
 *   node scripts/a11y.mjs --url http://localhost:5173/   use a running docs server
 *   node scripts/a11y.mjs --warnings            print warnings too (they never fail the run)
 *
 * Errors:
 *   name       button, link, field, tab, option... with no accessible name (from the browser's
 *              accessibility tree, so labels, aria-label, aria-labelledby and content all count)
 *   img-alt    <img> without an alt attribute
 *   dup-id     the same id twice (label / aria references break)
 *   tabindex   tabindex above 0 (breaks the natural tab order)
 *   focusable  an element with an interactive role that the keyboard cannot reach
 *   hidden-focus  aria-hidden="true" on something focusable, or around it
 *   aria-ref   aria-labelledby / aria-describedby pointing at an id that does not exist
 *   role       an unknown role value
 *   contrast   text below WCAG AA (4.5:1, or 3:1 for large text) against its background
 * Warnings:
 *   aria-controls to a missing id (often a closed popup), text over images or gradients
 *   (contrast not measured), clickable-looking elements without a role.
 */
import { writeFileSync } from 'node:fs';
import process from 'node:process';
import { eachWithPages, launchBrowser, listDemos, openDemo, parseArgs, startServer } from './browser.mjs';

const args = parseArgs();
const theme = args.theme ?? 'light';
const demos = listDemos({ filter: args.filter });
const concurrency = Number(args.concurrency ?? 4);

const NAMED_ROLES = new Set([
  'button', 'link', 'checkbox', 'radio', 'switch', 'slider', 'spinbutton', 'textbox', 'searchbox', 'combobox',
  'listbox', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'tab', 'treeitem', 'option', 'img', 'progressbar',
  'meter', 'dialog', 'alertdialog', 'tree', 'grid', 'table', 'tabpanel', 'radiogroup', 'scrollbar', 'separator',
]);
// roles where a missing name is only a warning (a container usually named by its content / context)
const SOFT_NAME = new Set(['table', 'grid', 'tabpanel', 'separator', 'option', 'listbox', 'tree', 'radiogroup', 'progressbar', 'meter']);

/** Runs inside the page: DOM-level checks. Returns [{ rule, level, message, html }]. */
function domChecks() {
  const out = [];
  const snippet = (el) => el.outerHTML.replace(/\s+/g, ' ').slice(0, 160);
  const add = (rule, level, message, el) => out.push({ rule, level, message, html: el ? snippet(el) : '' });
  const visible = (el) => {
    if (!el.isConnected) return false;
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const ROLES = new Set(('alert alertdialog application article banner blockquote button caption cell checkbox code columnheader combobox complementary contentinfo definition deletion dialog directory document emphasis feed figure form generic grid gridcell group heading img insertion link list listbox listitem log main marquee math menu menubar menuitem menuitemcheckbox menuitemradio meter navigation none note option paragraph presentation progressbar radio radiogroup region row rowgroup rowheader scrollbar search searchbox separator slider spinbutton status strong subscript superscript switch tab table tablist tabpanel term textbox time timer toolbar tooltip tree treegrid treeitem').split(' '));
  const INTERACTIVE = new Set(['button', 'link', 'checkbox', 'radio', 'switch', 'slider', 'spinbutton', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'treeitem', 'textbox', 'searchbox', 'combobox']);
  const nativeFocusable = (el) =>
    (el.matches('a[href], button, input, select, textarea, summary, iframe, [contenteditable=""], [contenteditable="true"]') && !el.disabled) || el.hasAttribute('tabindex');
  const focusableSel = 'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';
  const root = document.getElementById('root') ?? document.body;
  const all = [...document.body.querySelectorAll('*')];

  // images
  for (const img of document.querySelectorAll('img')) {
    if (!img.hasAttribute('alt') && img.getAttribute('role') !== 'presentation' && img.getAttribute('aria-hidden') !== 'true') add('img-alt', 'error', '<img> without alt', img);
  }
  // duplicate ids
  const seen = new Map();
  for (const el of document.querySelectorAll('[id]')) {
    const id = el.id;
    if (!id) continue;
    if (seen.has(id)) add('dup-id', 'error', `id "${id}" used more than once`, el);
    else seen.set(id, el);
  }
  for (const el of all) {
    // tabindex
    const ti = el.getAttribute('tabindex');
    if (ti !== null && Number(ti) > 0) add('tabindex', 'error', `tabindex="${ti}" changes the tab order`, el);
    // roles
    const role = el.getAttribute('role');
    if (role) {
      const first = role.trim().split(/\s+/)[0];
      if (!ROLES.has(first)) add('role', 'error', `unknown role "${role}"`, el);
      else if (INTERACTIVE.has(first) && !nativeFocusable(el) && visible(el) && el.getAttribute('aria-disabled') !== 'true' && !el.matches(':disabled')) {
        // composite widgets may move focus with aria-activedescendant instead of tabindex
        const owner = el.closest('[aria-activedescendant]');
        if (!owner && !(first === 'option' || first === 'treeitem' && el.closest('[role=tree][tabindex]'))) add('focusable', 'error', `role="${first}" cannot be reached with the keyboard (no tabindex)`, el);
      }
    }
    // aria-hidden around focusable things
    if (el.getAttribute('aria-hidden') === 'true') {
      const focusables = [el, ...el.querySelectorAll(focusableSel)].filter((f) => f.matches(focusableSel) && visible(f) && !f.closest('[inert]'));
      if (focusables.length) add('hidden-focus', 'error', 'aria-hidden="true" hides something that can still be focused', focusables[0]);
    }
    // references
    for (const attr of ['aria-labelledby', 'aria-describedby']) {
      const v = el.getAttribute(attr);
      if (v) for (const ref of v.split(/\s+/).filter(Boolean)) if (!document.getElementById(ref)) add('aria-ref', 'error', `${attr} points at missing id "${ref}"`, el);
    }
    const ctl = el.getAttribute('aria-controls');
    if (ctl) for (const ref of ctl.split(/\s+/).filter(Boolean)) if (!document.getElementById(ref)) add('aria-controls', 'warning', `aria-controls points at missing id "${ref}" (fine if it is a closed popup)`, el);
  }
  // clickable-looking without a role (React handlers are invisible, so this is a hint only)
  for (const el of root.querySelectorAll('div, span, li, td, svg')) {
    if (!visible(el) || getComputedStyle(el).cursor !== 'pointer') continue;
    if (el.closest('a, button, label, summary, [role], input, select, textarea, [tabindex]')) continue;
    if (el.parentElement && getComputedStyle(el.parentElement).cursor === 'pointer') continue;
    add('clickable', 'warning', 'looks clickable (cursor: pointer) but has no role or tabindex', el);
  }

  // contrast
  const ctx = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  const rgba = (color) => {
    if (cache.has(color)) return cache.get(color);
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    const v = [r, g, b, a / 255];
    cache.set(color, v);
    return v;
  };
  const over = (top, under) => {
    const a = top[3];
    return [top[0] * a + under[0] * (1 - a), top[1] * a + under[1] * (1 - a), top[2] * a + under[2] * (1 - a), 1];
  };
  const lum = ([r, g, b]) => {
    const f = (c) => {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => {
    const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
  };
  const page = rgba(getComputedStyle(document.body).backgroundColor);
  const pageBg = page[3] ? over(page, [255, 255, 255, 1]) : rgba(getComputedStyle(document.documentElement).backgroundColor)[3] ? over(rgba(getComputedStyle(document.documentElement).backgroundColor), [255, 255, 255, 1]) : [255, 255, 255, 1];
  /** Background behind el: layers of background colors up the tree; null when an image / gradient is in the way. */
  const backgroundOf = (el) => {
    const layers = [];
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage && s.backgroundImage !== 'none') return null;
      const c = rgba(s.backgroundColor);
      if (c[3] > 0) layers.push(c);
      if (c[3] >= 1) break;
    }
    let bg = pageBg;
    for (const c of layers.reverse()) bg = over(c, bg);
    return bg;
  };
  const opacityOf = (el) => {
    let o = 1;
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
    return o;
  };
  const checked = new Set();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let unmeasured = 0;
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (!t.textContent.trim()) continue;
    const el = t.parentElement;
    if (!el || checked.has(el)) continue;
    checked.add(el);
    if (!visible(el)) continue;
    const s = getComputedStyle(el);
    // screen-reader-only text, disabled controls and decorative hidden text are exempt
    if (s.clip === 'rect(0px, 0px, 0px, 0px)' || (parseFloat(s.width) <= 1 && parseFloat(s.height) <= 1)) continue;
    if (el.closest('[disabled], [aria-disabled="true"], [aria-hidden="true"], [inert], del, svg, option')) continue;
    if (el.closest('input:disabled, button:disabled')) continue;
    // the text of a label whose control is disabled (checkbox / radio), and content under a loading overlay
    if (el.closest('label')?.querySelector('input:disabled') || el.closest('[aria-busy="true"]')) continue;
    const bg = backgroundOf(el);
    if (!bg) {
      unmeasured++;
      continue;
    }
    const fgRaw = rgba(s.color);
    const op = opacityOf(el);
    if (op < 0.05) continue; // fully transparent: shown only on hover / when expanded
    const fg = over([fgRaw[0], fgRaw[1], fgRaw[2], fgRaw[3] * op], bg);
    const size = parseFloat(s.fontSize);
    const bold = Number(s.fontWeight) >= 700;
    const large = size >= 24 || (bold && size >= 18.66);
    const need = large ? 3 : 4.5;
    const r = ratio(fg, bg);
    if (r < need) {
      const hex = (c) => `#${c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
      add('contrast', 'error', `contrast ${r.toFixed(2)}:1 (needs ${need}:1) — text ${hex(fg)} on ${hex(bg)}, ${size}px: "${t.textContent.trim().slice(0, 40)}"`, el);
    }
  }
  if (unmeasured) out.push({ rule: 'contrast-unmeasured', level: 'warning', message: `${unmeasured} text element(s) over an image or gradient: contrast not measured`, html: '' });
  return out;
}

/** Accessibility-tree check: interactive and landmark-ish roles without a name. */
async function axChecks(page) {
  const out = [];
  const { nodes } = await page.send('Accessibility.getFullAXTree');
  for (const n of nodes) {
    if (n.ignored) continue;
    const role = n.role?.value;
    if (!NAMED_ROLES.has(role)) continue;
    const name = (n.name?.value ?? '').trim();
    if (name) continue;
    // nodes inside a closed / hidden subtree are ignored by the tree already; skip ones without DOM node
    if (!n.backendDOMNodeId) continue;
    let html = '';
    try {
      const { outerHTML } = await page.send('DOM.getOuterHTML', { backendNodeId: n.backendDOMNodeId });
      html = outerHTML.replace(/\s+/g, ' ').slice(0, 160);
    } catch {
      // node gone
    }
    if (role === 'img' && /^<(svg|span|i)\b/.test(html) && !/role="img"/.test(html)) continue; // decorative icon reported as image by the tree
    out.push({ rule: 'name', level: SOFT_NAME.has(role) ? 'warning' : 'error', message: `${role} has no accessible name`, html });
  }
  return out;
}

const server = await startServer({ url: args.url, port: Number(args.port ?? 5217) });
const browser = await launchBrowser({ port: Number(args['cdp-port'] ?? 9357), width: Number(args.width ?? 1024), height: Number(args.height ?? 768) });
const report = []; // { id, status, findings }
let done = 0;
try {
  await eachWithPages(browser, demos, concurrency, async (id, page) => {
    const opened = await openDemo(page, server.url, id, { theme });
    done++;
    if (!opened.ok) {
      report.push({ id, status: 'skipped', reason: String(opened.reason).split('\n')[0], findings: [] });
      process.stdout.write(`[${done}/${demos.length}] ${id}: skipped\n`);
      return;
    }
    let findings = [];
    try {
      findings = [...(await axChecks(page)), ...(await page.evaluate(domChecks))];
    } catch (e) {
      report.push({ id, status: 'skipped', reason: e.message.split('\n')[0], findings: [] });
      return;
    }
    // one line per (rule, message, html)
    const uniq = new Map(findings.map((f) => [`${f.rule}|${f.message}|${f.html}`, f]));
    findings = [...uniq.values()];
    report.push({ id, status: 'checked', findings });
    const errors = findings.filter((f) => f.level === 'error').length;
    process.stdout.write(`[${done}/${demos.length}] ${id}: ${errors ? `${errors} error(s)` : 'ok'}\n`);
  });
} finally {
  await browser.close();
  server.close();
}

report.sort((a, b) => a.id.localeCompare(b.id));
const showWarnings = !!args.warnings;
let errors = 0;
let warnings = 0;
console.log('');
for (const r of report) {
  const list = r.findings.filter((f) => f.level === 'error' || showWarnings);
  errors += r.findings.filter((f) => f.level === 'error').length;
  warnings += r.findings.filter((f) => f.level === 'warning').length;
  if (!list.length) continue;
  console.log(`\n${r.id}`);
  for (const f of list) console.log(`  ${f.level === 'error' ? '✖' : '!'} [${f.rule}] ${f.message}${f.html ? `\n      ${f.html}` : ''}`);
}
const skipped = report.filter((r) => r.status === 'skipped');
if (skipped.length) {
  console.log(`\nSkipped (did not load):`);
  for (const r of skipped) console.log(`  ${r.id}: ${r.reason}`);
}
console.log(`\n${report.length - skipped.length} demos checked (${theme}), ${errors} error(s), ${warnings} warning(s)${showWarnings ? '' : ' (use --warnings to list them)'}, ${skipped.length} skipped.`);
if (args.json) writeFileSync(args.json, JSON.stringify({ theme, report }, null, 2));
process.exit(errors ? 1 : 0);
