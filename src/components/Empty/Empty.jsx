import { MARGIN_Y, cx, unless } from '../../lib/cx.js';
import { Inbox } from '../../lib/icons.jsx';
import { useComponentLocale } from '../ConfigProvider/context.js';

/** Default picture: an empty tray in a soft grey square (the kit's icon-tile look). */
function DefaultImage() {
  return (
    <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-2xl bg-black/5 text-ink/35 dark:bg-white/10 dark:text-ink-dark/40">
      <Inbox className="size-7" strokeWidth={1.75} />
    </span>
  );
}

/** Small picture for tight places (tables, selects, cards). */
function SimpleImage() {
  return (
    <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-xl bg-black/5 text-ink/35 dark:bg-white/10 dark:text-ink-dark/40">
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
 * @param {React.ReactNode|string} image   picture element, image URL, Empty.PRESENTED_IMAGE_SIMPLE, or null
 * @param {object} imageStyle              style of the picture box (e.g. { height: 60 })
 * @param {React.ReactNode|false} description   default 'No data'; false hides it
 * @param {React.ReactNode} children       footer, e.g. a button
 */
export default function Empty({ locale: localeProp, image = PRESENTED_IMAGE_DEFAULT, imageStyle, description: descriptionProp, className, style, children }) {
  const locale = useComponentLocale('Empty', DEFAULT_LOCALE, localeProp);
  const description = descriptionProp === undefined ? locale.description : descriptionProp;
  const simple = image === PRESENTED_IMAGE_SIMPLE;
  return (
    <div className={cx('flex flex-col items-center px-2 text-center text-sm', unless(className, simple ? 'my-2' : 'my-8', MARGIN_Y), className)} style={style}>
      {image && (
        <div className={cx('flex justify-center', simple ? 'mb-2' : 'mb-3')} style={imageStyle}>
          {typeof image === 'string' ? <img src={image} alt="" className={cx('w-auto', simple ? 'h-10' : 'h-24')} /> : image}
        </div>
      )}
      {description !== false && <div className={cx('text-ink/55 dark:text-ink-dark/55', !simple && 'font-medium')}>{description}</div>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

Empty.PRESENTED_IMAGE_DEFAULT = PRESENTED_IMAGE_DEFAULT;
Empty.PRESENTED_IMAGE_SIMPLE = PRESENTED_IMAGE_SIMPLE;
