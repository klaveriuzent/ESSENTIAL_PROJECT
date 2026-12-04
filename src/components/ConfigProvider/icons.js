import { useContext } from 'react';
import { ConfigContext } from './context.js';

/**
 * The icons a component draws, with replacements from the nearest ConfigProvider `icons` map.
 * Each component passes the built-in icons it uses (keyed by their built-in names), so a bundle only
 * holds the icons it really uses:
 *   const ICONS = { ChevronDown, X };                       // module level, from lib/icons.jsx
 *   const { ChevronDown, X } = useIcons(ICONS);             // top of the component
 * Without replacements it returns `defaults` itself (no new object, no extra work).
 */
export function useIcons(defaults) {
  const custom = useContext(ConfigContext).icons;
  return pickIcons(defaults, custom);
}

/** `defaults` with the entries replaced by `custom` (same names); for code outside the React tree. */
export function pickIcons(defaults, custom) {
  if (!custom) return defaults;
  let out = defaults;
  for (const name in defaults) {
    const next = custom[name];
    if (next && next !== defaults[name]) {
      if (out === defaults) out = { ...defaults };
      out[name] = next;
    }
  }
  return out;
}

// Icons for parts that render in their own React root, outside any provider (message, notification,
// Modal.confirm): set by the ConfigProvider that has an `icons` map, the outermost one winning.
let detached = null;

export function setDetachedIcons(map) {
  detached = map;
}

export function getDetachedIcons() {
  return detached;
}
