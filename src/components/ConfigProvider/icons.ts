import { useContext } from 'react';
import { ConfigContext } from './context.ts';
import type { IconsConfig } from './context.ts';
import type { IconComponent } from '../../lib/icons.tsx';

/** A component's icon map (built-in name -> icon), as useIcons returns it: each entry may be a replacement. */
export type IconSet<T> = { [K in keyof T]: IconComponent };

/**
 * The icons a component draws, with replacements from the nearest ConfigProvider `icons` map.
 * Each component passes the built-in icons it uses (keyed by their built-in names), so a bundle only
 * holds the icons it really uses:
 *   const ICONS = { ChevronDown, X };                       // module level, from lib/icons.jsx
 *   const { ChevronDown, X } = useIcons(ICONS);             // top of the component
 * Without replacements it returns `defaults` itself (no new object, no extra work).
 */
export function useIcons<T extends Record<string, IconComponent>>(defaults: T): IconSet<T> {
  const custom = useContext(ConfigContext).icons;
  return pickIcons(defaults, custom);
}

/** `defaults` with the entries replaced by `custom` (same names); for code outside the React tree. */
export function pickIcons<T extends Record<string, IconComponent>>(defaults: T, custom: IconsConfig | null | undefined): IconSet<T> {
  if (!custom) return defaults;
  const byName: Partial<Record<string, IconComponent>> = custom;
  let out: IconSet<T> = defaults;
  for (const name in defaults) {
    const next = byName[name];
    if (next && next !== defaults[name]) {
      if (out === defaults) out = { ...defaults };
      out[name] = next;
    }
  }
  return out;
}

// Icons for parts that render in their own React root, outside any provider (message, notification,
// Modal.confirm): set by the ConfigProvider that has an `icons` map, the outermost one winning.
let detached: IconsConfig | null = null;

export function setDetachedIcons(map: IconsConfig | null): void {
  detached = map;
}

export function getDetachedIcons(): IconsConfig | null {
  return detached;
}
