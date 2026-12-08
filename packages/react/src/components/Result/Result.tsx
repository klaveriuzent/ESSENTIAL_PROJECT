import { CircleAlert, CircleCheck, CircleX, Info, Lock, SearchX, ServerCrash } from '../../lib/icons.tsx';
import { createElement } from 'react';
import { PADDING, cx, unless } from '@klaveriuzent/essential-ui-core/cx.js';
import { useIcons } from '../ConfigProvider/icons.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { HTMLAttributes, ReactNode } from 'react';

/** Parts of a Result (classNames / styles keys; data-slot="result-<part>"). */
export type ResultPart = 'root' | 'image' | 'icon' | 'code' | 'title' | 'subtitle' | 'extra' | 'content';

/** Result type: a message status or an HTTP-style page. */
export type ResultStatus = 'success' | 'error' | 'info' | 'warning' | '403' | '404' | '500' | 403 | 404 | 500;

export interface ResultProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'title'>, PartProps<ResultPart> {
  /** Result type. @default 'info' */
  status?: ResultStatus;
  /** Title */
  title?: ReactNode;
  /** Explanation below the title */
  subTitle?: ReactNode;
  /** Actions, e.g. buttons */
  extra?: ReactNode;
  /** Custom icon; on 403/404/500 it replaces the badge on the number */
  icon?: ReactNode;
  /** Extra details in a grey box */
  children?: ReactNode;
}


// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleCheck, CircleX, Info, Lock, SearchX, ServerCrash };
/** Built-in icon name per status. */
const STATUS_ICONS: Partial<Record<string, keyof typeof ICONS>> = { success: 'CircleCheck', error: 'CircleX', info: 'Info', warning: 'CircleAlert' };
/** The tinted square behind the icon, per status (a custom icon uses the info tone unless status says otherwise). */
const TILES: Partial<Record<string, string>> = {
  success: 'bg-success/10 text-success-strong dark:text-success-light',
  error: 'bg-danger/10 text-danger-strong dark:text-danger-light',
  info: 'bg-primary/10 text-primary-strong dark:text-primary-light',
  warning: 'bg-warning/15 text-warning',
};

/**
 * Picture for the HTTP-style statuses: the code in large faint type, with an icon badge taking the
 * place of the middle digit. Opaque colors, so the digit behind never shows through.
 */
const PICTURES: Partial<Record<string, { icon: keyof typeof ICONS; tone: string }>> = {
  403: { icon: 'Lock', tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-warning' },
  404: { icon: 'SearchX', tone: 'bg-blue-50 text-primary dark:text-primary-light dark:bg-blue-950' },
  500: { icon: 'ServerCrash', tone: 'bg-red-50 text-danger dark:text-danger-light dark:bg-red-950' },
};

function CodePicture({ code, icon, slot }: { code: string; icon: ReactNode; slot: Slot<ResultPart> }) {
  const icons = useIcons(ICONS);
  const p = PICTURES[code];
  if (!p) return null;
  return (
    <div className="relative mx-auto flex w-fit items-center justify-center" aria-hidden="true">
      <span {...slot('code', 'text-[96px] leading-none font-bold tracking-tight text-ink/10 select-none dark:text-ink-dark/10')}>{code}</span>
      <span {...slot('icon', cx('absolute flex size-20 items-center justify-center rounded-3xl [&_svg]:size-10', p.tone))}>{icon ?? createElement(icons[p.icon])}</span>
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
 * @param {React.ReactNode} icon       custom icon; for 403 / 404 / 500 it replaces the badge on the code
 * @param {React.ReactNode} children   extra content in a grey box, e.g. error details
 * @param {object} classNames / styles  class / style per part: root, image, icon, code, title, subtitle, extra,
 *                                      content (parts carry data-slot="result-<part>")
 * Defaults for every Result can come from <ConfigProvider components={{ Result: {...} }}>.
 */
export default function Result(props: ResultProps) {
  const { status = 'info', title, subTitle, extra, icon, className, style, classNames, styles, children, ...rest } = useComponentProps('Result', props);
  const slot = slots('result', { className, style, classNames, styles });
  // any padding class of the user drops the whole default padding, the sm: one included
  const pad = unless(cx(classNames?.root, className), 'px-4 py-12 sm:px-8', PADDING);
  const icons = useIcons(ICONS);
  const code = String(status);
  const hasPicture = PICTURES[code] !== undefined;
  return (
    <div {...rest} {...slot('root', cx(pad, 'text-center text-ink dark:text-ink-dark'))}>
      <div {...slot('image', 'mb-6')}>
        {hasPicture ? (
          <CodePicture code={code} icon={icon} slot={slot} />
        ) : (
          <span aria-hidden="true" {...slot('icon', cx('inline-flex size-16 items-center justify-center rounded-2xl [&_svg]:size-8', TILES[code] ?? TILES.info))}>
            {icon ?? createElement(icons[STATUS_ICONS[code] ?? 'Info'])}
          </span>
        )}
      </div>
      {title && <div {...slot('title', 'text-xl leading-snug font-semibold')}>{title}</div>}
      {subTitle && <div {...slot('subtitle', 'mx-auto mt-2 max-w-lg text-sm text-ink/65 dark:text-ink-dark/65')}>{subTitle}</div>}
      {extra && <div {...slot('extra', 'mt-6 flex flex-wrap items-center justify-center gap-2')}>{extra}</div>}
      {children && (
        // rounded wrapper clips the scrollbar of the inner scroller (see Select for the reason)
        <div {...slot('content', 'mt-6 overflow-hidden rounded-md bg-page text-left text-sm dark:bg-page-dark')}>
          <div className="overflow-auto px-4 py-6 break-words [scrollbar-width:thin] sm:px-10">{children}</div>
        </div>
      )}
    </div>
  );
}
