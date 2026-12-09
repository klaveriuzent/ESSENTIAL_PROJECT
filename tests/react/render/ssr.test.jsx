// @vitest-environment node
// Server rendering: every docs demo through renderToString with no window or document. The React
// package is meant to work in server-rendered apps, so no component may touch browser APIs
// (window, document, localStorage, matchMedia ...) while rendering or when its module loads.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import {
  AISuggestion,
  BottomSheet,
  ColorPicker,
  Drawer,
  Dropdown,
  FloatButton,
  Image,
  Modal,
  NotificationCenter,
  Popconfirm,
  Popover,
  ReasonModal,
  Slider,
  Spin,
  Tooltip,
  Tour,
} from '@/components';
import { demos } from './_demos.js';

// React warnings printed while rendering (invalid nesting, missing keys ...) fail the test too.
let consoleError;
beforeEach(() => {
  consoleError = vi.spyOn(console, 'error');
});
afterEach(() => {
  expect(consoleError.mock.calls.map((args) => args.map(String).join(' '))).toEqual([]);
});

// Demos whose own example code (not a component) needs a browser; one line each on why.
const skip = {};

describe('server rendering of every demo', () => {
  it('runs without window / document', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  for (const { id, load, props } of demos) {
    it.skipIf(id in skip)(id, async () => {
      const { default: Demo } = await load();
      const html = renderToString(createElement(Demo, props));
      expect(html.length).toBeGreaterThan(0);
    });
  }
});

// The demos start with their popups closed; these render them open, as a server could (controlled open).
describe('server rendering of open overlays', () => {
  const button = <button type="button">Buka</button>;
  const cases = {
    Modal: <Modal open title="Judul">Isi</Modal>,
    Drawer: <Drawer open title="Judul">Isi</Drawer>,
    BottomSheet: <BottomSheet open title="Judul">Isi</BottomSheet>,
    Image: <Image src="a.png" alt="Foto" preview={{ open: true }} />,
    Tour: <Tour open steps={[{ title: 'Langkah 1', description: 'Isi' }]} />,
    Popover: <Popover open content="Isi">{button}</Popover>,
    Tooltip: <Tooltip open title="Isi">{button}</Tooltip>,
    Popconfirm: <Popconfirm open title="Yakin?">{button}</Popconfirm>,
    Dropdown: <Dropdown open menu={{ items: [{ key: 'a', label: 'A' }] }}>{button}</Dropdown>,
    ColorPicker: <ColorPicker open defaultValue="#1677ff" />,
    NotificationCenter: <NotificationCenter open items={[{ key: 1, title: 'Pesan' }]} />,
    ReasonModal: <ReasonModal open title="Alasan" />,
    FloatButton: <FloatButton.Group open trigger="click" />,
    AISuggestion: <AISuggestion open items={[{ key: 'a', label: 'Saran' }]} />,
    Slider: <Slider defaultValue={30} tooltip={{ open: true }} />,
    Spin: <Spin spinning fullscreen />,
  };
  for (const [name, element] of Object.entries(cases)) {
    it(name, () => {
      expect(() => renderToString(element)).not.toThrow();
    });
  }
});
