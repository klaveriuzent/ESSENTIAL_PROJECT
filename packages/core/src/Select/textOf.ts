/**
 * Plain text of a label, so search also works when an option label is JSX
 * (e.g. <span><Icon /> Jakarta</span> -> "Jakarta"). 
 */
export function textOf(node: unknown): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (typeof node === 'object' && 'props' in node && node.props) return textOf((node.props as { children?: unknown }).children);
  return '';
}
