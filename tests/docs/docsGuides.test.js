// Guide pages are drawn inside the docs page frame, which already shows the page's title (<h1>) and
// description from src/docs/pages.js. A guide must not show them again.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, it } from 'node:test';
import { pages } from '../../src/docs/pages.js';

const dir = new URL('../../src/docs/guides/', import.meta.url);
const tr = (t, lang) => (typeof t === 'string' ? t : t?.[lang]);
const norm = (s) => s.replace(/\s+/g, ' ').trim().toLowerCase();

describe('docs guide pages', () => {
  it('no guide renders its own page heading (<h1>): the page frame does', () => {
    const offenders = readdirSync(dir).filter((f) => f.endsWith('.jsx') && /<h1[\s>]/.test(readFileSync(new URL(f, dir), 'utf8')));
    assert.deepEqual(offenders, []);
  });

  it('no guide repeats its page title as a heading or its page description as text', () => {
    const problems = [];
    for (const page of pages.filter((p) => p.guide)) {
      for (const lang of ['id', 'en']) {
        const file = tr(page.guide, lang);
        const src = readFileSync(new URL(`${file}.jsx`, dir), 'utf8');
        const title = norm(tr(page.title, lang));
        // plain-text headings of the guide (<H2>Text</H2>, <H3>Text</H3>)
        const headings = [...src.matchAll(/<H[23]>([^<{]*)<\/H[23]>/g)].map((m) => norm(m[1]));
        if (headings.includes(title)) problems.push(`${file}: a heading repeats the page title "${title}"`);
        const description = tr(page.description, lang);
        if (description && norm(src).includes(norm(description))) problems.push(`${file}: repeats the page description`);
      }
    }
    assert.deepEqual(problems, []);
  });
});
