import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { Inbox } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';

/** Parts of an Empty (classNames / styles keys; data-slot="empty-<part>"). */
export type EmptyPart = 'root' | 'image' | 'description' | 'footer';

export interface EmptyProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<EmptyPart> {
  /** Picture: an element, a URL, a preset name 'default' / 'simple' (small, for tight places), Empty.PRESENTED_IMAGE_SIMPLE, or null. @default Empty.PRESENTED_IMAGE_DEFAULT */
  image?: ReactNode | 'default' | 'simple';
  /** Style of the picture box, e.g. { marginBottom: 4 } */
  imageStyle?: CSSProperties;
  /** Text; false hides it. @default 'No data' */
  description?: ReactNode | false;
  /** Action below the text */
  children?: ReactNode;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Empty'>;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Inbox };

/** Default picture: an empty tray in a soft grey square (the library's icon-tile look). */
function DefaultImage() {
  const { Inbox } = useIcons(ICONS);
  return (
    <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-2xl bg-black/5 text-ink/65 dark:bg-white/10 dark:text-ink-dark/65">
      <Inbox className="size-7" strokeWidth={1.75} />
    </span>
  );
}

/** Small picture for tight places (tables, selects, cards). */
function SimpleImage() {
  const { Inbox } = useIcons(ICONS);
  return (
    <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-xl bg-black/5 text-ink/65 dark:bg-white/10 dark:text-ink-dark/65">
      <Inbox className="size-[18px]" />
    </span>
  );
}

const PRESENTED_IMAGE_DEFAULT = <DefaultImage />;
const PRESENTED_IMAGE_SIMPLE = <SimpleImage />;

const DEFAULT_LOCALE = { description: 'No data' };

/**
 * Empty state: "no data yet", optionally with an action below.
 *
 * @param {React.ReactNode|string} image   picture element, image URL, a preset name ('default' | 'simple'),
 *                                         Empty.PRESENTED_IMAGE_SIMPLE, or null
 * @param {object} imageStyle              style of the picture box (e.g. { height: 60 })
 * @param {React.ReactNode|false} description   default 'No data'; false hides it
 * @param {React.ReactNode} children       footer, e.g. a button
 * @param {object} classNames / styles     class / style per part: root, image, description, footer
 *                                         (data-slot="empty-<part>")
 * Defaults for every Empty can come from <ConfigProvider components={{ Empty: {...} }}>.
 */
export default function Empty(props: EmptyProps) {
  const {
    locale: localeProp,
    image: imageProp = PRESENTED_IMAGE_DEFAULT,
    imageStyle,
    description: descriptionProp,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Empty', props);
  const slot = slots('empty', { className, style, classNames, styles });
  const locale = useComponentLocale('Empty', DEFAULT_LOCALE, localeProp);
  const description = descriptionProp === undefined ? locale.description : descriptionProp;
  const image = imageProp === 'simple' ? PRESENTED_IMAGE_SIMPLE : imageProp === 'default' ? PRESENTED_IMAGE_DEFAULT : imageProp;
  const simple = image === PRESENTED_IMAGE_SIMPLE;
  return (
    <div {...rest} {...slot('root', cx('flex flex-col items-center px-2 text-center text-sm', simple ? 'my-2' : 'my-8'))}>
      {image && (
        <div {...slot('image', cx('flex justify-center', simple ? 'mb-2' : 'mb-3'), imageStyle)}>
          {typeof image === 'string' ? <img src={image} alt="" className={cx('w-auto', simple ? 'h-10' : 'h-24')} /> : image}
        </div>
      )}
      {description !== false && <div {...slot('description', cx('text-ink/65 dark:text-ink-dark/65', !simple && 'font-medium'))}>{description}</div>}
      {children && <div {...slot('footer', 'mt-4')}>{children}</div>}
    </div>
  );
}

Empty.PRESENTED_IMAGE_DEFAULT = PRESENTED_IMAGE_DEFAULT;
Empty.PRESENTED_IMAGE_SIMPLE = PRESENTED_IMAGE_SIMPLE;
