import { ImageIcon } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Image: ImageIcon };

const block = (active, extra) => cx('bg-skeleton dark:bg-skeleton-dark', active && 'skeleton-active', extra);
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
 * @param {object} classNames / styles   class / style per part: root, avatar, content, title, paragraph, line
 *                                       (parts carry data-slot="skeleton-<part>")
 * Defaults for every Skeleton can come from <ConfigProvider components={{ Skeleton: {...} }}>; the shapes
 * below use 'Skeleton.Avatar', 'Skeleton.Button', ... keys.
 */
export default function Skeleton(props) {
  const {
    loading = true,
    active = false,
    avatar = false,
    title = true,
    paragraph = true,
    round = false,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Skeleton', props);
  if (!loading) return children ?? null;
  const slot = slots('skeleton', { className, style, classNames, styles });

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
  // one class string for every line, not one merge per line
  const lineCls = slot.cls('line', block(active, cx('h-4', bar)));
  const lineSty = styles?.line;

  return (
    <div aria-busy="true" aria-live="polite" {...rest} {...slot('root', 'flex gap-4')}>
      {avatar && (
        <SkeletonAvatar
          active={active}
          size={avatarOpts.size ?? 'large'}
          shape={avatarOpts.shape ?? (paragraph && title ? 'circle' : 'square')}
          className={classNames?.avatar}
          style={styles?.avatar}
        />
      )}
      <div {...slot('content', 'min-w-0 flex-1')}>
        {title && <div {...slot('title', block(active, cx('h-4', bar)), { width: px(titleOpts.width) ?? (avatar ? '50%' : '38%') })} />}
        {paragraph && (
          <div {...slot('paragraph', cx('space-y-4', title && 'mt-6'))}>
            {Array.from({ length: rows }, (_, i) => (
              <div key={i} data-slot="skeleton-line" className={lineCls} style={{ width: rowWidth(i) ?? '100%', ...lineSty }} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Round or square placeholder for an Avatar. */
function SkeletonAvatar(props) {
  const { active, size = 'default', shape = 'circle', className, style, classNames, styles, ...rest } = useComponentProps('Skeleton.Avatar', props);
  const slot = slots('skeleton-avatar', { className, style, classNames, styles });
  const s = sizePx(size);
  return <span {...rest} {...slot('root', block(active, cx('inline-block shrink-0', shape === 'square' ? 'rounded-md' : 'rounded-full')), { width: s, height: s })} />;
}

/** Placeholder for a Button. */
function SkeletonButton(props) {
  const { active, size = 'default', shape = 'default', block: full = false, className, style, classNames, styles, ...rest } = useComponentProps('Skeleton.Button', props);
  const slot = slots('skeleton-button', { className, style, classNames, styles });
  const h = sizePx(size);
  return (
    <span
      {...rest}
      {...slot('root', block(active, cx('inline-block', shape === 'circle' || shape === 'round' ? 'rounded-full' : 'rounded-md')), {
        height: h,
        width: full ? '100%' : shape === 'circle' ? h : h * 2,
      })}
    />
  );
}

/** Placeholder for an Input. */
function SkeletonInput(props) {
  const { active, size = 'default', block: full = false, className, style, classNames, styles, ...rest } = useComponentProps('Skeleton.Input', props);
  const slot = slots('skeleton-input', { className, style, classNames, styles });
  const h = sizePx(size);
  return <span {...rest} {...slot('root', block(active, 'inline-block rounded-md'), { height: h, width: full ? '100%' : h * 5 })} />;
}

/** Placeholder for an image. Parts: root, icon. */
function SkeletonImage(props) {
  const { active, className, style, classNames, styles, ...rest } = useComponentProps('Skeleton.Image', props);
  const slot = slots('skeleton-image', { className, style, classNames, styles });
  const { Image: ImageIcon } = useIcons(ICONS);
  return (
    <span {...rest} {...slot('root', block(active, 'inline-flex size-24 items-center justify-center rounded-md text-ink/20 dark:text-ink-dark/20'))}>
      <ImageIcon className={slot.cls('icon', 'size-8')} style={slot.sty('icon')} data-slot="skeleton-image-icon" />
    </span>
  );
}

/** Placeholder with any content inside (e.g. an icon). */
function SkeletonNode(props) {
  const { active, className, style, classNames, styles, children, ...rest } = useComponentProps('Skeleton.Node', props);
  const slot = slots('skeleton-node', { className, style, classNames, styles });
  return (
    <span {...rest} {...slot('root', block(active, 'inline-flex size-24 items-center justify-center rounded-md text-ink/25 dark:text-ink-dark/25'))}>
      {children}
    </span>
  );
}

Skeleton.Avatar = SkeletonAvatar;
Skeleton.Button = SkeletonButton;
Skeleton.Input = SkeletonInput;
Skeleton.Image = SkeletonImage;
Skeleton.Node = SkeletonNode;
