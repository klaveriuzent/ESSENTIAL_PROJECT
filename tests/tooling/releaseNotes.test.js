import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { sectionOf } from '../../scripts/release-notes.mjs';

const SAMPLE = `# Changelog

## [Unreleased]

## [0.2.0] - 2026-12-07

### Added
- New thing.

## [0.1.0] - 2026-12-04

### Added
- First thing.

[0.2.0]: https://example.com/v0.2.0
`;

describe('release notes', () => {
  it('takes one version section without its heading', () => {
    assert.equal(sectionOf(SAMPLE, '0.2.0'), '### Added\n- New thing.');
    assert.equal(sectionOf(SAMPLE, '0.1.0'), '### Added\n- First thing.');
  });

  it('null for a version without a section', () => {
    assert.equal(sectionOf(SAMPLE, '9.9.9'), null);
  });

  it('the current package version has its section in CHANGELOG.md, and all packages share the version', () => {
    const root = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
    const core = JSON.parse(readFileSync(new URL('../../packages/core/package.json', import.meta.url), 'utf8'));
    const wc = JSON.parse(readFileSync(new URL('../../packages/wc/package.json', import.meta.url), 'utf8'));
    assert.equal(core.version, root.version);
    assert.equal(wc.version, root.version);
    assert.equal(wc.dependencies['@klaveriuzent/essential-ui-core'], root.version);
    const vue = JSON.parse(readFileSync(new URL('../../packages/vue/package.json', import.meta.url), 'utf8'));
    assert.equal(vue.version, root.version);
    assert.equal(vue.dependencies['@klaveriuzent/essential-ui-wc'], root.version);
    const react = JSON.parse(readFileSync(new URL('../../packages/react/package.json', import.meta.url), 'utf8'));
    assert.equal(react.version, root.version);
    assert.equal(react.dependencies['@klaveriuzent/essential-ui-core'], root.version);
    const csproj = readFileSync(new URL('../../packages/blazor/src/EssentialUI.Blazor.csproj', import.meta.url), 'utf8');
    assert.equal(csproj.match(/<Version>([^<]+)<\/Version>/)?.[1], root.version, 'Blazor package version');
    const changelog = readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8');
    assert.ok(sectionOf(changelog, root.version), `CHANGELOG.md has no section for ${root.version}`);
  });
});

describe('package files copied into every package', () => {
  it('LICENSE and THIRD_PARTY_NOTICES.md are the same as the repository root', () => {
    for (const file of ['LICENSE', 'THIRD_PARTY_NOTICES.md']) {
      const rootText = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
      for (const pkg of ['core', 'wc', 'vue']) {
        assert.equal(readFileSync(new URL(`../../packages/${pkg}/${file}`, import.meta.url), 'utf8'), rootText, `packages/${pkg}/${file} differs from the root copy`);
      }
    }
  });
});
