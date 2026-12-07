import { useRef } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { Printer } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import Button from '../Button/Button.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { printCss, sheetSize } from '@klaveriuzent/essential-ui-core/PrintLayout/printUtils.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Printer };

const DEFAULT_LOCALE = {
  print: 'Print',
  pageText: (page, pages) => ['Page ', page, ' of ', pages],
  hint: 'Prints this document only, on its own pages.',
  signedBy: 'Name',
  date: 'Date',
};

/**
 * Prints one sheet: copies it into a container directly under <body>, switches the page into print
 * mode (only that copy is printed), opens the print dialog, and cleans up afterwards.
 */
export function printSheet(sheet, { onBeforePrint, onAfterPrint } = {}) {
  if (!sheet || typeof window === 'undefined') return;
  const portal = document.createElement('div');
  portal.className = 'eui-print-portal';
  portal.appendChild(sheet.cloneNode(true));
  document.body.appendChild(portal);
  document.documentElement.classList.add('eui-print-mode');
  let done = false;
  const cleanup = () => {
    if (done) return;
    done = true;
    document.documentElement.classList.remove('eui-print-mode');
    portal.remove();
    window.removeEventListener('afterprint', cleanup);
    onAfterPrint?.();
  };
  window.addEventListener('afterprint', cleanup);
  onBeforePrint?.();
  window.print();
  // browsers whose print() returns before the dialog closes still fire afterprint; this is the fallback
  setTimeout(cleanup, 1000);
}

/** Signature boxes at the bottom of a document: role, space to sign, name, title, date. */
function Signatures({ items = [], locale, slot }) {
  if (!items.length) return null;
  const cols = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' }[Math.min(items.length, 4)];
  const one = slot('signature', 'flex flex-col items-center');
  return (
    <div {...slot('signatures', cx('eui-print-avoid-break mt-10 grid gap-6 text-center text-[11px]', cols))}>
      {items.map((s, i) => (
        <div key={s.key ?? i} {...one}>
          <div className="font-medium">{s.role}</div>
          <div className="flex h-20 items-center justify-center">{s.signature ?? null}</div>
          <div className="w-full border-t border-neutral-500 pt-1 font-semibold">{s.name ?? <span className="text-neutral-500">{locale.signedBy}</span>}</div>
          {s.title && <div className="text-neutral-600">{s.title}</div>}
          <div className="text-neutral-500">
            {locale.date}: {s.date ?? '__________'}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * A print-ready document sheet (A4 by default): company letterhead, document title / number / date,
 * your content, signature boxes, and page numbers on paper. On screen it shows as a white page with a
 * Print button; printing sends only this sheet to the printer.
 *
 * @param {{ name, logo?, address?, contact? }} company   letterhead; logo: an image URL or an element
 * @param {React.ReactNode} title        document title, e.g. "PURCHASE ORDER"
 * @param {React.ReactNode} number       document number
 * @param {{label, value}[]} meta        facts on the right of the letterhead (date, reference, ...)
 * @param {{ role, name?, title?, date?, signature? }[]} signatures
 * @param {React.ReactNode} footer       note at the bottom of the sheet (screen and paper)
 * @param {string} footerNote            short text in the bottom left margin of every printed page
 * @param {'A4'|'A5'|'Letter'|'Legal'} size
 * @param {'portrait'|'landscape'} orientation
 * @param {string} margin                printed page margin (default '14mm'); also the sheet padding on screen
 * @param {boolean} toolbar              show the Print button above the sheet (default true)
 * @param {React.ReactNode} toolbarExtra content next to the Print button
 * @param {() => void} onBeforePrint / onAfterPrint
 * @param {object} locale                print, pageText(page, pages) -> text parts, hint, signedBy, date
 * @param {object} classNames / styles   class / style per part: root, toolbar, page, header, company, meta, body,
 *                                       signatures, signature, footer (data-slot="print-layout-<part>"); the
 *                                       page's classes are printed too
 * Defaults for every PrintLayout can come from <ConfigProvider components={{ PrintLayout: {...} }}>.
 */
export default function PrintLayout(props) {
  const {
    company = {},
    title,
    number,
    meta = [],
    signatures = [],
    footer,
    footerNote,
    size = 'A4',
    orientation = 'portrait',
    margin = '14mm',
    toolbar = true,
    toolbarExtra,
    onBeforePrint,
    onAfterPrint,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('PrintLayout', props);
  const slot = slots('print-layout', { className, style, classNames, styles });
  const { Printer } = useIcons(ICONS);
  const locale = useComponentLocale('PrintLayout', DEFAULT_LOCALE, localeProp);
  const sheetRef = useRef(null);
  const [w, h] = sheetSize(size, orientation);
  const css = printCss({ size, orientation, margin, pageText: locale.pageText, footerNote });

  const logo =
    typeof company.logo === 'string' ? <img src={company.logo} alt="" className="h-12 w-auto object-contain" /> : company.logo ?? null;

  return (
    <div {...rest} {...slot('root', 'grid gap-3')}>
      <style>{css}</style>
      {toolbar && (
        <div {...slot('toolbar', 'eui-print-hide flex flex-wrap items-center gap-3')}>
          <Button type="primary" icon={<Printer />} onClick={() => printSheet(sheetRef.current, { onBeforePrint, onAfterPrint })}>
            {locale.print}
          </Button>
          {toolbarExtra}
          <span className="text-sm text-ink/65 dark:text-ink-dark/65">{locale.hint}</span>
        </div>
      )}
      <div className="overflow-x-auto pb-2">
        {/* paper stays white with dark text in both themes, like the printed page */}
        <article
          ref={sheetRef}
          {...slot('page', 'eui-print mx-auto rounded-sm bg-white text-[12px] leading-relaxed text-neutral-900 shadow-md ring-1 ring-black/5', {
            width: `${w}mm`,
            minHeight: `${h}mm`,
            padding: margin,
            colorScheme: 'light',
          })}
        >
          <header {...slot('header', 'flex items-start justify-between gap-6 border-b-2 border-neutral-800 pb-4')}>
            <div {...slot('company', 'flex min-w-0 items-start gap-3')}>
              {logo}
              <div className="min-w-0">
                {company.name && <div className="text-[15px] font-bold">{company.name}</div>}
                {company.address && <div className="whitespace-pre-line text-neutral-600">{company.address}</div>}
                {company.contact && <div className="text-neutral-600">{company.contact}</div>}
              </div>
            </div>
            <div {...slot('meta', 'shrink-0 text-right')}>
              {title && <div className="text-[17px] font-bold tracking-wide">{title}</div>}
              {number && <div className="font-semibold">{number}</div>}
              {meta.length > 0 && (
                <dl className="mt-1 grid grid-cols-[auto_auto] justify-end gap-x-3 text-[11px]">
                  {meta.map((m, i) => (
                    <div key={m.key ?? i} className="contents">
                      <dt className="text-neutral-500">{m.label}</dt>
                      <dd className="font-medium">{m.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </header>
          <div {...slot('body', 'pt-5')}>{children}</div>
          <Signatures items={signatures} locale={locale} slot={slot} />
          {footer && <footer {...slot('footer', 'mt-8 border-t border-neutral-300 pt-2 text-[10px] text-neutral-500')}>{footer}</footer>}
        </article>
      </div>
    </div>
  );
}

/**
 * A table styled for paper: thin borders, header repeated on every printed page, rows kept whole.
 * columns: [{ key, title, align?, width?, render?(value, row, index) }]; summary: rows for the foot.
 * classNames / styles: root, header-row, header-cell, row, cell, summary (data-slot="print-table-<part>");
 * presets: <ConfigProvider components={{ 'PrintLayout.Table': {...} }}>.
 */
function PrintTable(props) {
  const { columns = [], data = [], summary = [], className, style, classNames, styles, ...rest } = useComponentProps('PrintLayout.Table', props);
  const slot = slots('print-table', { className, style, classNames, styles });
  // part classes once per render, not per cell
  const cellBase = 'border border-neutral-300 px-2 py-1.5';
  const head = { left: slot.cls('header-cell', cx(cellBase, 'font-semibold text-left')), right: slot.cls('header-cell', cx(cellBase, 'font-semibold text-right')), center: slot.cls('header-cell', cx(cellBase, 'font-semibold text-center')) };
  const cell = {
    left: slot.cls('cell', cx(cellBase, 'align-top text-left')),
    right: slot.cls('cell', cx(cellBase, 'align-top text-right tabular-nums')),
    center: slot.cls('cell', cx(cellBase, 'align-top text-center')),
  };
  const key = (a) => (a === 'right' || a === 'center' ? a : 'left');
  const headStyle = styles?.['header-cell'];
  const cellStyle = styles?.cell;
  const rowProps = slot('row');
  return (
    <table {...rest} {...slot('root', 'w-full border-collapse text-[11px]')}>
      <thead>
        <tr {...slot('header-row', 'bg-neutral-100')}>
          {columns.map((c) => (
            <th key={c.key} data-slot="print-table-header-cell" className={head[key(c.align)]} style={c.width || headStyle ? { ...(c.width ? { width: c.width } : null), ...headStyle } : undefined}>
              {c.title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, i) => (
          <tr key={row.key ?? i} {...rowProps}>
            {columns.map((c) => (
              <td key={c.key} data-slot="print-table-cell" className={cell[key(c.align)]} style={cellStyle}>
                {c.render ? c.render(row[c.key], row, i) : row[c.key]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
      {summary.length > 0 && (
        <tfoot>
          {summary.map((s, i) => (
            <tr key={i} {...slot('summary', s.strong ? 'font-bold' : '')}>

              <td colSpan={columns.length - 1} className="border border-neutral-300 px-2 py-1.5 text-right">
                {s.label}
              </td>
              <td className="border border-neutral-300 px-2 py-1.5 text-right tabular-nums">{s.value}</td>
            </tr>
          ))}
        </tfoot>
      )}
    </table>
  );
}

PrintLayout.Table = PrintTable;
PrintLayout.print = printSheet;
