/*
 * Print CSS for PrintLayout, kept free of React so tests/core/purchasing.test.js can run it.
 */

/** Text as a CSS string literal: quotes and backslashes escaped, line breaks removed. */
export const cssString = (text: unknown): string => `"${String(text ?? '').replace(/[\\"]/g, '\\$&').replace(/[\r\n]+/g, ' ')}"`;

/** Page size names to @page size values. */
export const PAGE_SIZES: Record<string, string> = { A3: 'A3', A4: 'A4', A5: 'A5', Letter: 'letter', Legal: 'legal' };

/** Sheet size on screen in mm: [width, height]. */
export function sheetSize(size = 'A4', orientation = 'portrait'): [number, number] {
  const sizes: Record<string, [number, number]> = { A3: [297, 420], A4: [210, 297], A5: [148, 210], Letter: [215.9, 279.4], Legal: [215.9, 355.6] };
  const mm = sizes[size] ?? [210, 297];
  return orientation === 'landscape' ? [mm[1], mm[0]] : mm;
}

/**
 * The print rules:
 * - @page size, orientation and margins, with "Page x of y" (and an optional left note) in the margin
 * - while printing (html.eui-print-mode) only the copy of the sheet in .eui-print-portal (a direct
 *   child of <body>) is shown, without its screen frame; everything else is display: none, so the
 *   sheet starts at the top of the first page whatever the page layout around it
 * - .eui-print-hide hides anything inside a sheet from paper (toolbars, hints)
 * - the portal stays hidden on screen
 */
export function printCss({
  size = 'A4',
  orientation = 'portrait',
  margin = '14mm',
  pageText = (p, n) => ['Page ', p, ' of ', n],
  footerNote,
}: {
  size?: string;
  orientation?: string;
  margin?: string;
  pageText?: (page: string, pages: string) => string[];
  footerNote?: string;
} = {}): string {
  const parts = pageText('counter(page)', 'counter(pages)')
    .map((p) => (p === 'counter(page)' || p === 'counter(pages)' ? p : cssString(p)))
    .join(' ');
  const left = footerNote ? `@bottom-left { content: ${cssString(footerNote)}; font-size: 8pt; color: #555; }` : '';
  return `.eui-print-portal { display: none; }
@media print {
  @page { size: ${PAGE_SIZES[size] ?? size} ${orientation}; margin: ${margin};
    @bottom-right { content: ${parts}; font-size: 8pt; color: #555; }
    ${left}
  }
  html.eui-print-mode, html.eui-print-mode body { background: #fff !important; height: auto !important; overflow: visible !important; }
  html.eui-print-mode body > *:not(.eui-print-portal) { display: none !important; }
  html.eui-print-mode .eui-print-portal { display: block !important; }
  .eui-print-portal .eui-print { width: auto !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important;
    box-shadow: none !important; border: 0 !important; border-radius: 0 !important; }
  .eui-print-hide { display: none !important; }
  .eui-print-avoid-break { break-inside: avoid; }
  .eui-print thead { display: table-header-group; }
  .eui-print tr { break-inside: avoid; }
  .eui-print { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}`;
}
