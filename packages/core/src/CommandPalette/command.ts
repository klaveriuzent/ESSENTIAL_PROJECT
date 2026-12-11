/*
 * CommandPalette logic shared by every framework layer: ranking commands against what was typed,
 * grouping them, and keyboard shortcuts ("mod+k" = Ctrl+K, or Cmd+K on a Mac).
 */

/** What the ranking reads from a command. */
export interface CommandLike {
  key: string;
  /** Text shown (and matched first). */
  label?: unknown;
  /** Text used for matching when the label is not plain text. */
  text?: string;
  description?: unknown;
  keywords?: readonly string[];
  group?: string;
  disabled?: boolean;
}

/** A ranked command with the part of its text that matched (start, end), for highlighting. */
export interface CommandMatch<T> {
  item: T;
  score: number;
  /** [start, end) in labelText that matched, or null. */
  range: [number, number] | null;
  labelText: string;
}

const norm = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** The plain text of a label: strings and numbers as is, anything else ''. */
export const plainText = (v: unknown): string => (typeof v === 'string' || typeof v === 'number' ? String(v) : '');

/** True when every character of `q` appears in `text` in order ("pr bru" finds "PR baru"). */
export function subsequence(text: string, q: string): boolean {
  let i = 0;
  for (const ch of text) if (ch === q[i]) i++;
  return i === q.length;
}

/**
 * Ranks the commands for a query. Empty query: every enabled-or-not command in its given order.
 * Scores: label starts with the query 100, a word of the label starts with it 80, the label holds it 60,
 * a keyword holds it 50, the description holds it 30, the label holds its letters in order 10.
 * Every word of a multi-word query must match somewhere (label, keywords or description).
 */
export function rankCommands<T extends CommandLike>(items: readonly T[], query: string, limit = 50): CommandMatch<T>[] {
  const q = norm(query.trim());
  const out: CommandMatch<T>[] = [];
  for (const item of items) {
    const labelText = item.text ?? plainText(item.label);
    if (!q) {
      out.push({ item, score: 0, range: null, labelText });
      continue;
    }
    const label = norm(labelText);
    const keywords = (item.keywords ?? []).map(norm);
    const description = norm(plainText(item.description));
    const words = q.split(/\s+/);
    const all = `${label} ${keywords.join(' ')} ${description}`;
    if (words.length > 1 && !words.every((w) => all.includes(w))) {
      if (!subsequence(label, q.replace(/\s+/g, ''))) continue;
    }
    let score = 0;
    let range: [number, number] | null = null;
    const at = label.indexOf(q);
    if (at === 0) score = 100;
    else if (at > 0 && /[\s\-_/.(]/.test(label[at - 1])) score = 80;
    else if (at > 0) score = 60;
    if (at >= 0) range = [at, at + q.length];
    else if (keywords.some((k) => k.includes(q))) score = 50;
    else if (description.includes(q)) score = 30;
    else if (words.length > 1 && words.every((w) => all.includes(w))) score = 40;
    else if (subsequence(label, q.replace(/\s+/g, ''))) score = 10;
    if (score) out.push({ item, score, range, labelText });
  }
  if (q) out.sort((a, b) => b.score - a.score || Number(!!a.item.disabled) - Number(!!b.item.disabled));
  return out.slice(0, Math.max(1, limit));
}

/** Groups matches by `group`, keeping the order in which groups first appear. Ungrouped ones form one group with name ''. */
export function groupCommands<T extends CommandLike>(matches: readonly CommandMatch<T>[]): { group: string; matches: CommandMatch<T>[] }[] {
  const order: string[] = [];
  const by = new Map<string, CommandMatch<T>[]>();
  for (const m of matches) {
    const g = m.item.group ?? '';
    if (!by.has(g)) {
      by.set(g, []);
      order.push(g);
    }
    by.get(g)!.push(m);
  }
  return order.map((group) => ({ group, matches: by.get(group)! }));
}

/** The next enabled index from `from` going `step` (+1 / -1), wrapping; -1 when none is enabled. */
export function nextEnabled(list: readonly { disabled?: boolean }[], from: number, step: 1 | -1): number {
  const n = list.length;
  for (let i = 1; i <= n; i++) {
    const at = (((from + step * i) % n) + n) % n;
    if (!list[at].disabled) return at;
  }
  return -1;
}

/** A parsed shortcut. `mod` is Ctrl, or Cmd on a Mac. */
export interface Hotkey {
  key: string;
  mod: boolean;
  ctrl: boolean;
  meta: boolean;
  shift: boolean;
  alt: boolean;
}

/** Parses "mod+k", "ctrl+shift+p", "/" (case and spaces ignored). */
export function parseHotkey(text: string): Hotkey | null {
  const parts = String(text ?? '')
    .toLowerCase()
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);
  if (!parts.length) return null;
  const key = parts[parts.length - 1];
  const mods = new Set(parts.slice(0, -1));
  return { key, mod: mods.has('mod'), ctrl: mods.has('ctrl') || mods.has('control'), meta: mods.has('meta') || mods.has('cmd'), shift: mods.has('shift'), alt: mods.has('alt') || mods.has('option') };
}

/** Whether a keydown matches a shortcut. */
export function matchHotkey(e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>, hotkey: Hotkey | null, mac = false): boolean {
  if (!hotkey || !e.key) return false;
  const wantCtrl = hotkey.ctrl || (hotkey.mod && !mac);
  const wantMeta = hotkey.meta || (hotkey.mod && mac);
  return e.key.toLowerCase() === hotkey.key && e.ctrlKey === wantCtrl && e.metaKey === wantMeta && e.shiftKey === hotkey.shift && e.altKey === hotkey.alt;
}

/** The keys of a shortcut for display: "mod+shift+p" -> ["Ctrl", "Shift", "P"] (["⌘", "⇧", "P"] on a Mac). */
export function shortcutKeys(text: string, mac = false): string[] {
  const names: Record<string, [string, string]> = {
    mod: ['Ctrl', '⌘'],
    ctrl: ['Ctrl', '⌃'],
    control: ['Ctrl', '⌃'],
    meta: ['Win', '⌘'],
    cmd: ['Win', '⌘'],
    shift: ['Shift', '⇧'],
    alt: ['Alt', '⌥'],
    option: ['Alt', '⌥'],
    enter: ['Enter', '↵'],
    escape: ['Esc', 'Esc'],
    esc: ['Esc', 'Esc'],
    arrowup: ['↑', '↑'],
    arrowdown: ['↓', '↓'],
  };
  return String(text ?? '')
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const n = names[p.toLowerCase()];
      return n ? n[mac ? 1 : 0] : p.length === 1 ? p.toUpperCase() : p;
    });
}

/** Whether this looks like a Mac (for "mod"). */
export function isMacPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform ?? nav.platform ?? '';
  return /mac|iphone|ipad|ipod/i.test(platform);
}
