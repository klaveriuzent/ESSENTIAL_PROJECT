/*
 * Built-in icons by name, for icon="plus" style attributes. Importing this module brings every icon
 * shape (about 30 kB before compression); components that draw only a fixed icon import that shape
 * from the core package directly instead.
 */
import * as shapes from '@klaveriuzent/essential-ui-core/icons.js';
import { svgIcon } from './dom.ts';
import type { IconShapes, SvgIconOptions } from './dom.ts';

/** 'chevron-down', 'chevronDown' or 'ChevronDown' -> 'ChevronDown' */
const pascal = (name: string) => name.replace(/(^|[-_\s]+)(\w)/g, (_: string, __: string, c: string) => c.toUpperCase());

/**
 * The shapes of a built-in icon, or null when there is none with that name.
 */
export function iconShapes(name: string): IconShapes | null {
  const found = (shapes as Record<string, IconShapes | undefined>)[pascal(String(name))];
  return found ?? null;
}

/**
 * A built-in icon as an <svg>, or null for an unknown name.
 */
export function icon(name: string, options?: SvgIconOptions): SVGSVGElement | null {
  const found = iconShapes(name);
  return found ? svgIcon(found, options) : null;
}

/** Names of every built-in icon. */
export const iconNames: string[] = Object.keys(shapes);
