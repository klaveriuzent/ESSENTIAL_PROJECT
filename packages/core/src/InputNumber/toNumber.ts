/**
 * Values from an API or form initialValues are often strings ("5", "2,5"); InputNumber works with
 * numbers inside. Empty or unreadable values become null.
 */
export const toNumber = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'));
  return Number.isNaN(n) ? null : n;
};
