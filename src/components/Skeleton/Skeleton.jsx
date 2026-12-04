import { ImageIcon } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '../../lib/cx.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Image: ImageIcon };

const block = (active, extra) => cx('bg-black/[0.06] dark:bg-white/10', active && 'skeleton-active', extra);
const px = (v) => (typeof v === 'number' ? `${v}px` : v);

const SIZES = { small: 24, default: 32, large: 40 };
const sizePx = (size) => (typeof size === 'number' ? size : (SIZES[size] ?? SIZES.default));

/**
 * Placeholder shapes shown while content loads.
 *
 * @param {boolean} loading     when false, renders children instead
 * @param {boolean} active      shimmer animation
 * @param {boolean|{size?, shape?}} avatar
 * @param {boolean|{width?}} title
 * @param {boolean|{rows?, width?}} paragraph   width may be one value or one per row
 * @param {boolean} round       rounded bars
 */
export default function Skeleton({ loading = true, active = false, avatar = false, title = true, paragraph = true, round = false, className, children }) {
  if (!loading) return children ?? null;

  const avatarOpts = typeof avatar === 'object' ? avatar : {};
  const titleOpts = typeof title === 'object' ? title : {};
  const paraOpts = typeof paragraph === 'object' ? paragraph : {};
  // defaults: 3 rows, or 2 when there is an avatar and a title
  const rows = paraOpts.rows ?? (avatar && title ? 2 : 3);
  const rowWidth = (i) => {
    if (Array.isArray(paraOpts.width)) return px(paraOpts.width[i]);
    if (paraOpts.width !== undefined) return i === rows - 1 ? px(paraOpts.width) : undefined;
    return i === rows - 1 && rows > 1 ? '61%' : undefined;
  };
  const bar = cx(round ? 'rounded-full' : 'rounded');

  return (
    <div aria-busy="true" aria-live="polite" className={cx('flex gap-4', className)}>
      {avatar && (
        <SkeletonAvatar active={active} size={avatarOpts.size ?? 'large'} shape={avatarOpts.shape ?? (paragraph && title ? 'circle' : 'square')} />
      )}
      <div className="min-w-0 flex-1">
        {title && <div className={block(active, cx('h-4', bar))} style={{ width: px(titleOpts.width) ?? (avatar ? '50%' : '38%') }} />}
        {paragraph && (
          <div className={cx('space-y-4', title && 'mt-6')}>
            {Array.from({ length: rows }, (_, i) => (
              <div key={i} className={block(active, cx('h-4', bar))} style={{ width: rowWidth(i) ?? '100%' }} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Round or square placeholder for an Avatar. */
function SkeletonAvatar({ active, size = 'default', shape = 'circle', className }) {
  const s = sizePx(size);
  return <span className={block(active, cx('inline-block shrink-0', shape === 'square' ? 'rounded-md' : 'rounded-full', className))} style={{ width: s, height: s }} />;
}

/** Placeholder for a Button. */
function SkeletonButton({ active, size = 'default', shape = 'default', block: full = false, className }) {
  const h = sizePx(size);
  return (
    <span
      className={block(active, cx('inline-block', shape === 'circle' ? 'rounded-full' : shape === 'round' ? 'rounded-full' : 'rounded-md', className))}
      style={{ height: h, width: full ? '100%' : shape === 'circle' ? h : h * 2 }}
    />
  );
}

/** Placeholder for an Input. */
function SkeletonInput({ active, size = 'default', block: full = false, className }) {
  const h = sizePx(size);
  return <span className={block(active, cx('inline-block rounded-md', className))} style={{ height: h, width: full ? '100%' : h * 5 }} />;
}

/** Placeholder for an image. */
function SkeletonImage({ active, className }) {
  const { Image: ImageIcon } = useIcons(ICONS);
  return (
    <span className={block(active, cx('inline-flex size-24 items-center justify-center rounded-md text-ink/20 dark:text-ink-dark/20', className))}>
      <ImageIcon className="size-8" />
    </span>
  );
}

/** Placeholder with any content inside (e.g. an icon). */
function SkeletonNode({ active, className, children }) {
  return <span className={block(active, cx('inline-flex size-24 items-center justify-center rounded-md text-ink/25 dark:text-ink-dark/25', className))}>{children}</span>;
}

Skeleton.Avatar = SkeletonAvatar;
Skeleton.Button = SkeletonButton;
Skeleton.Input = SkeletonInput;
Skeleton.Image = SkeletonImage;
Skeleton.Node = SkeletonNode;
