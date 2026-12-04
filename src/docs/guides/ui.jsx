// Simple text components for the guide pages (not part of the ESSENTIAL UI library).
import { useState } from 'react';
import { CheckIcon, CopyIcon } from '@/components';
import { useLang } from '../i18n.jsx';

export const H2 = ({ children }) => <h2 className="mt-10 mb-3 text-2xl font-semibold text-gray-900 dark:text-gray-100">{children}</h2>;
export const H3 = ({ children }) => <h3 className="mt-6 mb-2 text-lg font-semibold text-gray-900 dark:text-gray-100">{children}</h3>;
export const P = ({ children }) => <p className="mb-3 leading-relaxed text-gray-700 dark:text-gray-300">{children}</p>;
export const UL = ({ children }) => <ul className="mb-4 list-disc space-y-1.5 pl-6 text-gray-700 dark:text-gray-300">{children}</ul>;
export const OL = ({ children }) => <ol className="mb-4 list-decimal space-y-1.5 pl-6 text-gray-700 dark:text-gray-300">{children}</ol>;
export const C = ({ children }) => (
  <code className="rounded bg-gray-100 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[13px] text-pink-700 dark:text-pink-300">{children}</code>
);
export const A = ({ href, children }) => (
  <a href={href} target={href.startsWith('#') ? undefined : '_blank'} rel="noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">
    {children}
  </a>
);

/** Note box; type: info | warning */
export function Note({ type = 'info', title, children }) {
  const color = type === 'warning' ? 'border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10' : 'border-blue-200 dark:border-blue-500/40 bg-blue-50 dark:bg-blue-500/15';
  return (
    <div className={`mb-4 rounded-lg border px-4 py-3 text-gray-700 dark:text-gray-300 ${color}`}>
      {title && <div className="mb-1 font-semibold text-gray-900 dark:text-gray-100">{title}</div>}
      {children}
    </div>
  );
}

/** Code block with a copy button. */
export function CodeBlock({ children }) {
  const { t } = useLang();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard?.writeText(children).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="group relative mb-4">
      <pre className="overflow-x-auto rounded-lg bg-gray-900 p-4 font-mono text-[13px] leading-relaxed text-gray-100">
        <code>{children}</code>
      </pre>
      <button
        type="button"
        onClick={copy}
        aria-label={t({ id: 'Salin', en: 'Copy' })}
        className="absolute top-2 right-2 cursor-pointer rounded p-1.5 text-gray-400 dark:text-gray-500 opacity-0 transition group-hover:opacity-100 hover:bg-white/10 hover:text-white"
      >
        {copied ? <CheckIcon className="size-4 text-green-400" /> : <CopyIcon className="size-4" />}
      </button>
    </div>
  );
}

/** Simple table: head = ['Column', ...], rows = [[...], ...] */
export function Table({ head, rows }) {
  return (
    <div className="mb-4 overflow-x-auto rounded-lg border border-gray-200 dark:border-white/10">
      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50 dark:bg-white/5 text-gray-900 dark:text-gray-100">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-4 py-2.5 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 dark:divide-white/10 text-gray-700 dark:text-gray-300">
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((cell, j) => (
                <td key={j} className="px-4 py-2.5 align-top">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
