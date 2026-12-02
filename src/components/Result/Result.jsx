import { CircleAlert, CircleCheck, CircleX, Info, Lock, SearchX, ServerCrash } from '../../lib/icons.jsx';
import { PADDING, cx, unless } from '../../lib/cx.js';

const ICONS = {
  success: <CircleCheck className="text-success" />,
  error: <CircleX className="text-danger" />,
  info: <Info className="text-primary" />,
  warning: <CircleAlert className="text-warning" />,
};

/**
 * Picture for the HTTP-style statuses: the code in large faint type, with an icon badge taking the
 * place of the middle digit. Opaque colors, so the digit behind never shows through.
 */
const PICTURES = {
  403: { icon: <Lock />, tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-warning' },
  404: { icon: <SearchX />, tone: 'bg-blue-50 text-primary dark:bg-blue-950' },
  500: { icon: <ServerCrash />, tone: 'bg-red-50 text-danger dark:bg-red-950' },
};

function CodePicture({ code }) {
  const p = PICTURES[code];
  return (
    <div className="relative mx-auto flex w-fit items-center justify-center" aria-hidden="true">
      <span className="text-[96px] leading-none font-bold tracking-tight text-ink/10 select-none dark:text-ink-dark/10">{code}</span>
      <span className={cx('absolute flex size-20 items-center justify-center rounded-full [&_svg]:size-10', p.tone)}>{p.icon}</span>
    </div>
  );
}

/**
 * Result of an action or a page-level state: success page, 403 / 404 / 500 pages, ...
 *
 * @param {'success'|'error'|'info'|'warning'|'403'|'404'|'500'} status   default 'info'
 * @param {React.ReactNode} title
 * @param {React.ReactNode} subTitle
 * @param {React.ReactNode} extra      actions, e.g. buttons
 * @param {React.ReactNode} icon       custom icon (statuses without a picture)
 * @param {React.ReactNode} children   extra content in a grey box, e.g. error details
 */
export default function Result({ status = 'info', title, subTitle, extra, icon, className, style, children }) {
  const code = String(status);
  const hasPicture = PICTURES[code] !== undefined;
  return (
    <div className={cx(unless(className, 'px-4 py-12 sm:px-8', PADDING), 'text-center text-ink dark:text-ink-dark', className)} style={style}>
      <div className="mb-6">
        {hasPicture ? <CodePicture code={code} /> : <span className="inline-flex [&_svg]:size-[72px]">{icon ?? ICONS[code] ?? ICONS.info}</span>}
      </div>
      {title && <div className="text-2xl leading-snug">{title}</div>}
      {subTitle && <div className="mt-2 text-sm text-ink/45 dark:text-ink-dark/45">{subTitle}</div>}
      {extra && <div className="mt-6 flex flex-wrap items-center justify-center gap-2">{extra}</div>}
      {children && (
        // rounded wrapper clips the scrollbar of the inner scroller (see Select for the reason)
        <div className="mt-6 overflow-hidden rounded-md bg-page text-left text-sm dark:bg-page-dark">
          <div className="overflow-auto px-4 py-6 break-words [scrollbar-width:thin] sm:px-10">{children}</div>
        </div>
      )}
    </div>
  );
}
