/*
 * Built-in icons by name, for icon="plus" style attributes. Importing this module brings every icon
 * shape (about 30 kB before compression); components that draw only a fixed icon import that shape
 * from the core package directly instead.
 */
import * as shapes from '@klaveriuzent/essential-ui-core/icons.js';
import { svgIcon } from './dom.js';

/** 'chevron-down', 'chevronDown' or 'ChevronDown' -> 'ChevronDown' */
const pascal = (name) => name.replace(/(^|[-_\s]+)(\w)/g, (_, __, c) => c.toUpperCase());

/**
 * The shapes of a built-in icon, or null when there is none with that name.
 * @param {string} name
 * @returns {[string, Record<string, string>][] | null}
 */
export function iconShapes(name) {
  const found = /** @type {Record<string, any>} */ (shapes)[pascal(String(name))];
  return found ?? null;
}

/**
 * A built-in icon as an <svg>, or null for an unknown name.
 * @param {string} name
 * @param {{ size?: number | string, strokeWidth?: number | string, className?: string, label?: string }} [options]
 */
export function icon(name, options) {
  const found = iconShapes(name);
  return found ? svgIcon(found, options) : null;
}

/** Names of every built-in icon. */
export const iconNames = Object.keys(shapes);
