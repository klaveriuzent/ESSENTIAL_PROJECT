import { useId, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, Download, FileText, RotateCcw } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { colName, downloadBytes, readCsv, readXlsx, writeXlsx } from '@klaveriuzent/essential-ui-core/xlsx/xlsx.js';
import Button from '../Button/Button.tsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import EditableGrid from '../EditableGrid/EditableGrid.tsx';
import { displayCell, isoDate } from '@klaveriuzent/essential-ui-core/EditableGrid/editableGridUtils.js';
import Select from '../Select/Select.tsx';
import Steps from '../Steps/Steps.tsx';
import Switch from '../Switch/Switch.tsx';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { autoMap, buildRows, decodeText, findHeaderRow, gridColumns, rowProblems, templateSheet } from '@klaveriuzent/essential-ui-core/ImportWizard/importUtils.js';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { EditableGridColumn } from '../EditableGrid/EditableGrid.tsx';
import type { GridRow } from '@klaveriuzent/essential-ui-core/EditableGrid/editableGridUtils.js';
import type { ImportMapping, ImportRow } from '@klaveriuzent/essential-ui-core/ImportWizard/importUtils.js';
import type { ReadCellValue } from '@klaveriuzent/essential-ui-core/xlsx/xlsx.js';
import type { HTMLAttributes } from 'react';

/** Parts of an ImportWizard (classNames / styles keys; data-slot="import-wizard-<part>"). */
export type ImportWizardPart = 'root' | 'steps' | 'body' | 'header' | 'dropzone' | 'table' | 'field' | 'grid' | 'footer' | 'error' | 'result';

/**
 * A target field: like an EditableGrid column (type, options, required, min, max, validate), plus synonyms
 * (other header names to match) and unique (duplicates in the file are marked).
 */
export interface ImportWizardField extends EditableGridColumn {
  /** Other header texts that mean this field */
  synonyms?: string[];
  /** Values must not repeat within the file */
  unique?: boolean;
}

/** What onImport receives besides the rows. */
export interface ImportWizardInfo {
  /** Rows in the file */
  total: number;
  /** Rows left out because of problems */
  skipped: number;
  /** Name of the file */
  fileName: string;
}

export interface ImportWizardProps<R extends object = GridRow>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>,
    PartProps<ImportWizardPart> {
  /** Target fields. @default [] */
  fields?: ImportWizardField[];
  /** Receives the rows without problems ({ [key]: value }); a rejected promise shows its message */
  onImport?(rows: R[], info: ImportWizardInfo): void | Promise<unknown>;
  /** Sample rows written under the headers of the .xlsx template */
  templateRows?: GridRow[];
  /** File name of the .xlsx template. @default 'import-template' */
  templateName?: string;
  /** Accepted file types. @default '.xlsx,.csv' */
  accept?: string;
  /** Height of the grid in the Review step. @default 340 */
  gridHeight?: number;
  /** Step, button and message texts; locale.grid goes to the EditableGrid. Also from ConfigProvider locale.ImportWizard */
  locale?: ComponentLocaleProp<'ImportWizard'>;
}

/** The file being imported. */
interface LoadedFile {
  fileName: string;
  bytes: Uint8Array<ArrayBuffer> | null;
  isCsv: boolean;
  sheetNames: string[];
  sheet: string | undefined;
  table: ReadCellValue[][];
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleCheck, Download, FileText, RotateCcw };

const DEFAULT_LOCALE = {
  steps: ['Upload', 'Map columns', 'Review', 'Import'],
  stepLabel: (n) => `Step ${n}`,
  drop: 'Drop an Excel (.xlsx) or CSV file here',
  choose: 'or click to choose a file',
  dragging: 'Release to read the file',
  template: 'Download template',
  templateHint: 'Start from the template so the columns match.',
  reading: 'Reading the file…',
  unreadable: 'This file could not be read. Use an .xlsx or .csv file.',
  empty: 'No rows found in this file.',
  sheet: 'Sheet',
  rowsFound: (n) => `${n} data ${n === 1 ? 'row' : 'rows'}`,
  headerRow: (n) => `headers in row ${n}`,
  field: 'Field',
  column: 'Column in the file',
  sample: 'Sample values',
  notImported: '— not imported —',
  required: 'Required',
  requiredMissing: (n) => `${n} required ${n === 1 ? 'field is' : 'fields are'} not mapped yet`,
  allMapped: 'Every required field is mapped',
  back: 'Back',
  next: 'Next',
  changeFile: 'Choose another file',
  onlyProblems: 'Only rows with problems',
  total: 'Rows',
  withProblems: 'With problems',
  ready: 'Ready',
  fileRow: 'Row',
  duplicate: (v) => `Appears more than once in the file: ${v}`,
  fixHint: 'Fix cells right here: type over them or paste from a spreadsheet.',
  importN: (n) => `Import ${n} ${n === 1 ? 'row' : 'rows'}`,
  skipNote: (n) => `${n} ${n === 1 ? 'row has' : 'rows have'} problems and will be skipped.`,
  allValid: 'Every row is ready.',
  nothing: 'There is no row without problems to import.',
  importing: 'Importing…',
  done: (n) => `${n} ${n === 1 ? 'row' : 'rows'} imported`,
  doneSkipped: (n) => `${n} skipped because of problems.`,
  again: 'Import another file',
  failed: 'The import failed',
  grid: {},
} satisfies ComponentLocale<'ImportWizard'>;

const EMPTY: LoadedFile = { fileName: '', bytes: null, isCsv: false, sheetNames: [], sheet: undefined, table: [] };

/**
 * Importing master data from a spreadsheet in four steps: upload an .xlsx / .csv file, map its columns
 * to the fields (matched automatically by header name and synonyms), review and fix rows with problems
 * in place, then import the rows without problems.
 *
 * @param {object[]} fields   [{ key, title, required, unique, type: 'text'|'number'|'currency'|'date'|'select',
 *                            options, synonyms: string[], validate(value, row) => message, min, max, width }]
 * @param {(rows, info) => void|Promise} onImport   the rows without problems ({ [key]: value }), with
 *                            { total, skipped, fileName }; a rejected promise shows its message
 * @param {object[]} templateRows   sample rows written under the headers of the downloadable template
 * @param {string} templateName     template file name (default 'import-template')
 * @param {string} accept           file types (default '.xlsx,.csv')
 * @param {number} gridHeight       height of the review grid (default 340)
 * @param {object} locale
 * @param {object} classNames / styles   class / style per part: root, steps, body, header, dropzone, table, field,
 *                            grid, footer, error, result (parts carry data-slot="import-wizard-<part>")
 * Defaults for every ImportWizard can come from <ConfigProvider components={{ ImportWizard: {...} }}>.
 */
export default function ImportWizard<R extends object = GridRow>(props: ImportWizardProps<R>) {
  const {
    fields = [],
    onImport,
    templateRows,
    templateName = 'import-template',
    accept = '.xlsx,.csv',
    gridHeight = 340,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('ImportWizard', props);
  const slot = slots('import-wizard', { className, style, classNames, styles });
  const { CircleAlert, CircleCheck, Download, FileText, RotateCcw } = useIcons(ICONS);
  const locale = useComponentLocale('ImportWizard', DEFAULT_LOCALE, localeProp);
  const fmt = useFormatLocale();
  const numbers = { group: fmt.groupSeparator ?? '.', decimal: fmt.decimalSeparator ?? ',' };
  const [step, setStep] = useState(0);
  const [file, setFile] = useState<LoadedFile>(EMPTY);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  const [mapping, setMapping] = useState<ImportMapping>({});
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ imported: number; skipped: number } | null>(null); // { imported, skipped }
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  // ---- reading the file ----
  const headerAt = useMemo(() => findHeaderRow(file.table), [file.table]);
  const headers = useMemo(() => (file.table[headerAt] ?? []).map((h, i) => (h === null || h === undefined || h === '' ? `${locale.column} ${colName(i)}` : String(h))), [file.table, headerAt, locale.column]);
  const dataRows = useMemo(() => file.table.slice(headerAt + 1), [file.table, headerAt]);

  const load = async (picked: File | LoadedFile, sheet?: string) => {
    setError('');
    setReading(true);
    try {
      const bytes = picked instanceof File ? new Uint8Array(await picked.arrayBuffer()) : picked.bytes;
      if (!bytes) throw new Error('No file'); // shows the "could not be read" message
      const name = picked instanceof File ? picked.name : picked.fileName;
      const isCsv = /\.(csv|txt)$/i.test(name) || (picked instanceof File && /csv|text\/plain/.test(picked.type));
      let next: LoadedFile;
      if (isCsv) next = { fileName: name, bytes, isCsv, sheetNames: [], sheet: undefined, table: readCsv(decodeText(bytes)) };
      else {
        const book = await readXlsx(bytes, { sheet });
        next = { fileName: name, bytes, isCsv, sheetNames: book.sheetNames, sheet: book.sheet, table: book.rows };
      }
      const filled = next.table.filter((r) => r.some((v) => v !== null && v !== undefined && String(v).trim() !== ''));
      if (filled.length < 2) {
        setError(locale.empty);
        if (sheet === undefined) return;
      }
      setFile(next);
      const at = findHeaderRow(next.table);
      setMapping(autoMap(next.table[at] ?? [], fields));
      setStep(1);
    } catch {
      setError(locale.unreadable);
    } finally {
      setReading(false);
    }
  };

  const downloadTemplate = async () => {
    const bytes = await writeXlsx([templateSheet(fields, templateRows)]);
    downloadBytes(bytes, `${templateName}.xlsx`);
  };

  // ---- mapping ----
  const missing = fields.filter((f) => f.required && (mapping[f.key] === null || mapping[f.key] === undefined));
  const columnOptions = [{ value: -1, label: locale.notImported }, ...headers.map((h, i) => ({ value: i, label: `${colName(i)} · ${h}` }))];
  const samples = (idx: number | null | undefined) =>
    idx === null || idx === undefined
      ? []
      : dataRows
          .map((r) => r?.[idx])
          .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
          .slice(0, 3)
          .map((v) => (v instanceof Date ? displayCell({ type: 'date' }, isoDate(v)) : String(v)));

  const toReview = () => {
    setRows(buildRows(dataRows, mapping, fields, { firstRowNumber: headerAt + 2, numbers }));
    setOnlyProblems(false);
    setStep(2);
  };

  // ---- review ----
  const columns = useMemo(
    (): EditableGridColumn<ImportRow>[] => [
      { key: '__row', title: locale.fileRow, type: 'number', width: 64, readOnly: true },
      // a duplicate is a cell value from the file: text or a number
      ...gridColumns(fields, rows, locale.duplicate as (value: unknown) => string),
    ],
    [fields, rows, locale]
  );
  const problems = useMemo(() => rowProblems(rows, columns), [rows, columns]);
  const problemKeys = useMemo(() => new Set([...problems.keys()].map((i) => rows[i].__row)), [problems, rows]);
  const shown = useMemo(() => (onlyProblems ? rows.filter((r) => problemKeys.has(r.__row)) : rows), [onlyProblems, rows, problemKeys]);
  const validRows = rows.filter((r) => !problemKeys.has(r.__row));

  // edits in a filtered view go back into the full list by file row number
  const onGridChange = (next: ImportRow[]) => {
    if (!onlyProblems) return setRows(next);
    const byKey = new Map(next.map((r) => [r.__row, r]));
    const shownKeys = new Set(shown.map((r) => r.__row));
    setRows(rows.filter((r) => !shownKeys.has(r.__row) || byKey.has(r.__row)).map((r) => byKey.get(r.__row) ?? r));
  };

  // ---- import ----
  const runImport = async () => {
    setImporting(true);
    setError('');
    try {
      const clean = validRows.map(({ __row: _drop, ...r }) => r);
      // rows keep the fields' keys; R only types what the app reads
      await onImport?.(clean as R[], { total: rows.length, skipped: rows.length - clean.length, fileName: file.fileName });
      setResult({ imported: clean.length, skipped: rows.length - clean.length });
    } catch (e) {
      const message = typeof e === 'object' && e !== null && 'message' in e ? e.message : undefined;
      setError(message ? `${locale.failed}: ${message}` : locale.failed);
    } finally {
      setImporting(false);
    }
  };

  const reset = () => {
    setFile(EMPTY);
    setRows([]);
    setMapping({});
    setResult(null);
    setError('');
    setStep(0);
  };

  const bodyProps = (base: string) => slot('body', base);
  const footerProps = slot('footer', 'flex flex-wrap items-center gap-2');
  const fieldProps = slot('field', 'border-t border-line dark:border-line-dark');
  const errorLine = error && (

    <p role="alert" {...slot('error', 'flex items-center gap-2 text-sm text-danger dark:text-danger-light')}>
      <CircleAlert className="size-4 shrink-0" />
      {error}
    </p>
  );
  const fileInfo = file.fileName && (
    <div {...slot('header', 'flex flex-wrap items-center gap-x-3 gap-y-2 text-sm')}>
      <span className="flex min-w-0 items-center gap-2 font-medium">
        <FileText className="size-4 shrink-0 text-ink/65 dark:text-ink-dark/65" />
        <span className="truncate">{file.fileName}</span>
      </span>
      {file.sheetNames.length > 1 && (
        <span className="flex items-center gap-2">
          <span className="text-ink/65 dark:text-ink-dark/65">{locale.sheet}</span>
          <Select size="small" className="w-44" value={file.sheet} options={file.sheetNames.map((s) => ({ value: s, label: s }))} onChange={(s) => load(file, s as string | undefined)} />
        </span>
      )}
      <span className="text-ink/65 dark:text-ink-dark/65">
        {locale.rowsFound(dataRows.filter((r) => r?.some((v) => v !== null && v !== undefined && String(v).trim() !== '')).length)} · {locale.headerRow(headerAt + 1)}
      </span>
    </div>
  );

  return (
    <div {...rest} {...slot('root', 'grid gap-5 text-sm text-ink dark:text-ink-dark')}>
      <Steps
        current={result ? 4 : step}
        items={locale.steps.map((title) => ({ title }))}
        stepLabel={locale.stepLabel}
        size="small"
        className={slot.cls('steps')}
        style={slot.sty('steps')}
      />

      {step === 0 && (
        <div {...bodyProps('grid gap-3')}>
          <label
            htmlFor={inputId}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              const f = e.dataTransfer.files?.[0];
              if (f) load(f);
            }}
            {...slot(
              'dropzone',
              cx(
                // the whole box is the click and drop target
                'flex min-h-44 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors focus-within:ring-2 focus-within:ring-primary/30',
                over ? 'border-primary bg-primary/[0.06]' : 'border-line hover:border-primary/60 hover:bg-black/[0.02] dark:border-line-dark dark:hover:bg-white/[0.03]'
              )
            )}
          >
            <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary-strong dark:text-primary-light">
              <Download className="size-5 rotate-180" />
            </span>
            <span className="font-medium">{reading ? locale.reading : over ? locale.dragging : locale.drop}</span>
            {!reading && <span className="text-ink/65 dark:text-ink-dark/65">{locale.choose}</span>}
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              accept={accept}
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) load(f);
              }}
            />
          </label>
          {errorLine}
          <div {...slot('footer', 'flex flex-wrap items-center gap-3')}>
            <Button size="small" icon={<Download />} onClick={downloadTemplate}>
              {locale.template}
            </Button>
            <span className="text-xs text-ink/65 dark:text-ink-dark/65">{locale.templateHint}</span>
          </div>
        </div>
      )}

      {step === 1 && (
        <div {...bodyProps('grid gap-4')}>
          {fileInfo}
          {errorLine}
          <div {...slot('table', 'overflow-x-auto rounded-md border border-line dark:border-line-dark')}>
            <table className="w-full min-w-[560px] border-collapse">
              <thead>
                <tr className="bg-page text-left text-xs font-semibold tracking-wide text-ink/65 uppercase dark:bg-page-dark dark:text-ink-dark/65">
                  <th className="w-[28%] px-3 py-2">{locale.field}</th>
                  <th className="w-[34%] px-3 py-2">{locale.column}</th>
                  <th className="px-3 py-2">{locale.sample}</th>
                </tr>
              </thead>
              <tbody>
                {fields.map((f) => {
                  const idx = mapping[f.key];
                  const unmapped = idx === null || idx === undefined;
                  return (
                    <tr key={f.key} {...fieldProps}>
                      <td className="px-3 py-2 align-middle">
                        <span className="flex items-center gap-2">
                          {unmapped ? (
                            <CircleAlert className={cx('size-4 shrink-0', f.required ? 'text-danger' : 'text-ink/65 dark:text-ink-dark/65')} aria-hidden="true" />
                          ) : (
                            <CircleCheck className="size-4 shrink-0 text-success dark:text-success-light" aria-hidden="true" />
                          )}
                          <span className="font-medium">{f.title ?? f.key}</span>
                          {f.required && (
                            <span className="text-danger" title={locale.required} aria-label={locale.required}>
                              *
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <Select
                          size="small"
                          className="w-full"
                          showSearch
                          status={unmapped && f.required ? 'error' : undefined}
                          value={unmapped ? -1 : idx}
                          options={columnOptions}
                          onChange={(v) => setMapping((m) => ({ ...m, [f.key]: v === -1 ? null : (v as number) }))}
                          aria-label={`${locale.column}: ${f.title ?? f.key}`}
                        />
                      </td>
                      <td className="max-w-0 truncate px-3 py-2 text-ink/65 dark:text-ink-dark/65" title={samples(idx).join(' · ')}>
                        {samples(idx).join(' · ')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div {...footerProps}>
            <Button onClick={reset} icon={<RotateCcw />}>
              {locale.changeFile}
            </Button>
            <span className={cx('ml-auto text-sm', missing.length ? 'text-danger dark:text-danger-light' : 'text-success dark:text-success-light')} role="status">
              {missing.length ? locale.requiredMissing(missing.length) : locale.allMapped}
            </span>
            <Button type="primary" disabled={missing.length > 0} onClick={toReview}>
              {locale.next}
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div {...bodyProps('grid gap-3')}>
          {fileInfo}
          <div className="flex flex-wrap items-center gap-2">
            <Stat label={locale.total} value={rows.length} />
            <Stat label={locale.withProblems} value={problemKeys.size} tone={problemKeys.size ? 'danger' : 'neutral'} />
            <Stat label={locale.ready} value={validRows.length} tone="success" />
            <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm">
              <Switch size="small" checked={onlyProblems} onChange={setOnlyProblems} disabled={!problemKeys.size && !onlyProblems} />
              {locale.onlyProblems}
            </label>
          </div>
          <EditableGrid
            columns={columns}
            value={shown}
            onChange={onGridChange}
            rowKey="__row"
            originalRows={rows}
            showRowNumbers={false}
            allowAddRow={false}
            height={gridHeight}
            locale={locale.grid}
            aria-label={locale.steps[2]}
            className={slot.cls('grid')}
            style={slot.sty('grid')}
          />
          <p className="text-xs text-ink/65 dark:text-ink-dark/65">{locale.fixHint}</p>
          <div {...footerProps}>
            <Button onClick={() => setStep(1)}>{locale.back}</Button>
            <Button type="primary" className="ml-auto" onClick={() => setStep(3)}>
              {locale.next}
            </Button>
          </div>
        </div>
      )}

      {step === 3 && !result && (
        <div {...bodyProps('grid gap-4')}>
          {fileInfo}
          <div className="grid gap-2 rounded-lg border border-line bg-page px-4 py-4 dark:border-line-dark dark:bg-page-dark">
            <div className="flex flex-wrap gap-2">
              <Stat label={locale.ready} value={validRows.length} tone="success" />
              <Stat label={locale.withProblems} value={problemKeys.size} tone={problemKeys.size ? 'danger' : 'neutral'} />
            </div>
            <p className="text-sm">{!validRows.length ? locale.nothing : problemKeys.size ? locale.skipNote(problemKeys.size) : locale.allValid}</p>
          </div>
          {errorLine}
          <div {...footerProps}>
            <Button onClick={() => setStep(2)} disabled={importing}>
              {locale.back}
            </Button>
            <Button type="primary" className="ml-auto" loading={importing} disabled={!validRows.length} onClick={runImport}>
              {importing ? locale.importing : locale.importN(validRows.length)}
            </Button>
          </div>
        </div>
      )}

      {result && (
        <div {...slot('result', 'flex flex-col items-center gap-3 rounded-lg border border-line px-6 py-8 text-center dark:border-line-dark')} role="status">
          <CircleCheck className="size-10 text-success dark:text-success-light" />
          <p className="text-base font-semibold">{locale.done(result.imported)}</p>
          {result.skipped > 0 && <p className="text-ink/65 dark:text-ink-dark/65">{locale.doneSkipped(result.skipped)}</p>}
          <Button icon={<RotateCcw />} onClick={reset}>
            {locale.again}
          </Button>
        </div>
      )}
    </div>
  );
}

/** A small count chip. */
function Stat({ label, value, tone = 'neutral' }: { label: string; value: number; tone?: 'neutral' | 'danger' | 'success' }) {
  return (
    <span
      className={cx(
        'inline-flex items-baseline gap-1.5 rounded-md px-2.5 py-1 text-sm',
        tone === 'danger' && 'bg-danger/10 text-danger-strong dark:text-danger-light',
        tone === 'success' && 'bg-success/10 text-success-strong dark:text-success-light',
        tone === 'neutral' && 'bg-black/[0.05] dark:bg-white/10'
      )}
    >
      <span className="font-semibold tabular-nums">{value.toLocaleString()}</span>
      <span className="text-xs opacity-80">{label}</span>
    </span>
  );
}
