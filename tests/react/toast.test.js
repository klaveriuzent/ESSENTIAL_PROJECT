import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { createToastStore } from '../../packages/react/src/lib/toast.ts';

// No DOM here: the store never mounts its React host, so only the state logic runs.
// The first toasts wait 100 ms for the live region (see toast.js), hence the timer ticks.
const Host = () => null;

describe('createToastStore', () => {
  beforeEach(() => mock.timers.enable({ apis: ['setTimeout'] }));
  afterEach(() => mock.timers.reset());

  it('adds toasts in call order with the default duration', () => {
    const store = createToastStore(Host, { duration: 3 });
    store.open({ content: 'first' });
    store.open({ content: 'second' });
    mock.timers.tick(100);
    assert.deepEqual(store.getItems().map((i) => i.content), ['first', 'second']);
    assert.equal(store.getItems()[0].duration, 3);
  });

  it('a toast with the same key is updated in place (and its timer restarted)', () => {
    const store = createToastStore(Host, { duration: 3 });
    store.open({ key: 'save', type: 'loading', content: 'Saving...' });
    mock.timers.tick(100);
    store.open({ key: 'save', type: 'success', content: 'Saved' });
    const items = store.getItems();
    assert.equal(items.length, 1);
    assert.equal(items[0].content, 'Saved');
    assert.equal(items[0].version, 2);
  });

  it('close() starts the exit, remove() drops it, calls onClose and resolves the promise', async () => {
    const store = createToastStore(Host, { duration: 3 });
    const onClose = mock.fn();
    const close = store.open({ key: 'a', content: 'x', onClose });
    mock.timers.tick(100);
    close();
    assert.equal(store.getItems()[0].closing, true);
    store.remove('a');
    assert.equal(store.getItems().length, 0);
    assert.equal(onClose.mock.callCount(), 1);
    assert.equal(await close, true);
  });

  it('maxCount closes the oldest toasts', () => {
    const store = createToastStore(Host, { duration: 3, maxCount: 2 });
    for (const content of ['1', '2', '3']) store.open({ content });
    mock.timers.tick(100);
    const open = store.getItems().filter((i) => !i.closing).map((i) => i.content);
    assert.deepEqual(open, ['2', '3']);
  });

  it('destroy() without a key closes all; config() changes the defaults', () => {
    const store = createToastStore(Host, { duration: 3 });
    store.config({ duration: 10 });
    store.open({ content: 'a' });
    store.open({ content: 'b' });
    mock.timers.tick(100);
    assert.equal(store.getItems()[0].duration, 10);
    store.destroy();
    assert.ok(store.getItems().every((i) => i.closing));
  });

  it('closing a toast that is still queued drops it and settles it', async () => {
    const store = createToastStore(Host, { duration: 0 });
    const onClose = mock.fn();
    const hide = store.open({ type: 'loading', content: 'Saving...', onClose });
    hide(); // the request finished before the first flush
    mock.timers.tick(100);
    assert.equal(store.getItems().length, 0);
    assert.equal(onClose.mock.callCount(), 1);
    assert.equal(await hide, true);
  });

  it('destroy() also clears queued toasts, and a later toast still shows', () => {
    const store = createToastStore(Host, { duration: 3 });
    store.open({ content: 'a' });
    store.destroy();
    store.open({ content: 'b' });
    mock.timers.tick(100);
    assert.deepEqual(store.getItems().map((i) => i.content), ['b']);
    mock.timers.tick(200); // no second flush
    assert.equal(store.getItems().length, 1);
  });
});
