import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BLOCKED_URL, isUnsafeUrl, safeUrl } from '@klaveriuzent/essential-ui-core/url.js';

describe('safeUrl', () => {
  it('blocks script URLs, also when hidden behind control characters, spaces, tabs or newlines', () => {
    for (const u of ['javascript:alert(1)', 'JavaScript:alert(1)', ' \u0001javascript:alert(1)', 'java\tscript:alert(1)', 'java\nscript:x', 'vbscript:msgbox(1)']) {
      assert.equal(safeUrl(u), BLOCKED_URL, JSON.stringify(u));
      assert.equal(isUnsafeUrl(u, 'resource'), true, JSON.stringify(u));
    }
  });

  it('blocks data: for links, allows it for resources such as images', () => {
    assert.equal(safeUrl('data:text/html,<script>alert(1)</script>'), BLOCKED_URL);
    assert.equal(safeUrl('data:image/png;base64,AAAA', 'resource'), 'data:image/png;base64,AAAA');
  });

  it('keeps ordinary URLs as they are', () => {
    for (const u of ['https://example.com/a?b=1', 'http://x', '/orders/12', 'orders', '#top', 'mailto:a@b.c', 'tel:+62211234', '?page=2', '']) assert.equal(safeUrl(u), u);
    assert.equal(safeUrl(null), null);
    assert.equal(safeUrl(undefined), undefined);
  });
});
