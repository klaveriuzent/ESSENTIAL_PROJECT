/** Page numbers with ellipses: 1 … 4 5 6 … 20 */
export function pageItems(current, count) {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const items = [1];
  const start = Math.max(2, Math.min(current - 2, count - 5));
  const end = Math.min(count - 1, Math.max(current + 2, 6));
  if (start > 2) items.push('prev-more');
  for (let p = start; p <= end; p++) items.push(p);
  if (end < count - 1) items.push('next-more');
  items.push(count);
  return items;
}
