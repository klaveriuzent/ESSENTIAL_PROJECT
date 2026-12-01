import { MARGIN_Y, cx, unless } from '../../lib/cx.js';

/** Default picture: an open, empty box with a soft shadow. Colors follow the theme (currentColor tints). */
function DefaultImage() {
  return (
    <svg viewBox="0 0 120 90" className="h-full w-auto" aria-hidden="true">
      <ellipse cx="60" cy="78" rx="42" ry="7" className="fill-ink/5 dark:fill-ink-dark/10" />
      {/* box back + flaps */}
      <path d="M26 38 L42 24 H78 L94 38 Z" className="fill-line dark:fill-line-dark" />
      <path d="M26 38 L16 28 L34 18 L42 24 Z" className="fill-page stroke-line dark:fill-page-dark dark:stroke-line-dark" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M94 38 L104 28 L86 18 L78 24 Z" className="fill-page stroke-line dark:fill-page-dark dark:stroke-line-dark" strokeWidth="1.5" strokeLinejoin="round" />
      {/* box front */}
      <path d="M26 38 H94 V70 a4 4 0 0 1 -4 4 H30 a4 4 0 0 1 -4 -4 Z" className="fill-surface stroke-line dark:fill-surface-dark dark:stroke-line-dark" strokeWidth="1.5" />
      <path d="M48 52 H72" className="stroke-line dark:stroke-line-dark" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Small picture for tight places (tables, selects, cards). */
function SimpleImage() {
  return (
    <svg viewBox="0 0 64 40" className="h-full w-auto" aria-hidden="true">
      <ellipse cx="32" cy="34" rx="28" ry="5" className="fill-ink/5 dark:fill-ink-dark/10" />
      {/* inbox tray: back edges, then the front with a dip in the middle */}
      <path d="M12 16 L20 5 H44 L52 16" className="fill-none stroke-line dark:stroke-line-dark" strokeWidth="1.5" strokeLinejoin="round" />
      <path
        d="M12 16 H24 a8 5 0 0 0 16 0 H52 V29 a3 3 0 0 1 -3 3 H15 a3 3 0 0 1 -3 -3 Z"
        className="fill-page stroke-line dark:fill-page-dark dark:stroke-line-dark"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const PRESENTED_IMAGE_DEFAULT = <DefaultImage />;
const PRESENTED_IMAGE_SIMPLE = <SimpleImage />;

/**
 * Empty state: "no data yet", optionally with an action below.
 *
 * @param {React.ReactNode|string} image   picture element, image URL, Empty.PRESENTED_IMAGE_SIMPLE, or null
 * @param {object} imageStyle              style of the picture box (e.g. { height: 60 })
 * @param {React.ReactNode|false} description   default 'No data'; false hides it
 * @param {React.ReactNode} children       footer, e.g. a button
 */
export default function Empty({ image = PRESENTED_IMAGE_DEFAULT, imageStyle, description = 'No data', className, style, children }) {
  const simple = image === PRESENTED_IMAGE_SIMPLE;
  return (
    <div className={cx('flex flex-col items-center px-2 text-center text-sm', unless(className, simple ? 'my-2' : 'my-8', MARGIN_Y), className)} style={style}>
      {image && (
        <div className={cx('mb-2 flex justify-center', simple ? 'h-10' : 'h-24')} style={imageStyle}>
          {typeof image === 'string' ? <img src={image} alt="" className="h-full w-auto" /> : image}
        </div>
      )}
      {description !== false && <div className="text-ink/45 dark:text-ink-dark/45">{description}</div>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

Empty.PRESENTED_IMAGE_DEFAULT = PRESENTED_IMAGE_DEFAULT;
Empty.PRESENTED_IMAGE_SIMPLE = PRESENTED_IMAGE_SIMPLE;
