// Test setup for the render tests: browser APIs that happy-dom lacks, and cleanup between tests.
// Test files marked `// @vitest-environment node` (server rendering) have no window: no shims there,
// so a component that touches a browser API while rendering on the server still fails.
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

const browser = typeof window !== 'undefined';

// Tell React this is a test environment, so state updates are wrapped in act() without warnings.
if (browser) globalThis.IS_REACT_ACT_ENVIRONMENT = true;

if (browser && !globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

if (browser && !window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  });
}

if (browser && !Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = function scrollIntoView() {};

if (browser && !Element.prototype.animate) {
  Element.prototype.animate = function animate() {
    return { finished: Promise.resolve(), cancel() {}, finish() {}, play() {}, pause() {}, onfinish: null };
  };
}

// Browsers mark the `finished` promise of a cancelled animation as handled (Web Animations spec), so
// cancel() never shows up as an unhandled rejection; happy-dom rejects it unhandled. Match the browsers.
if (browser && globalThis.Animation?.prototype.cancel) {
  const cancel = globalThis.Animation.prototype.cancel;
  globalThis.Animation.prototype.cancel = function cancelHandled() {
    this.finished?.catch(() => {});
    return cancel.call(this);
  };
}

afterEach(() => {
  if (browser) cleanup();
});
