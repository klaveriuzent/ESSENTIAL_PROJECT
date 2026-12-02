import { Children, cloneElement, isValidElement, useState } from 'react';
import Popover from '../Popover/Popover.jsx';
import { cx } from '../../lib/cx.js';

const SIZES = {
  small: 'size-6 text-xs [&_svg]:size-3.5',
  default: 'size-8 text-sm [&_svg]:size-4',
  large: 'size-10 text-base [&_svg]:size-5',
};

/** Gradient pairs for variant="gradient" (light enough that white initials stay readable). */
export const AVATAR_GRADIENTS = {
  ocean: ['#0ea5e9', '#4f46e5'],
  sunset: ['#f97316', '#db2777'],
  forest: ['#10b981', '#0f766e'],
  grape: ['#8b5cf6', '#c026d3'],
  fire: ['#f59e0b', '#dc2626'],
  lagoon: ['#06b6d4', '#2563eb'],
  berry: ['#ec4899', '#7c3aed'],
  slate: ['#64748b', '#1e293b'],
};
const GRADIENT_NAMES = Object.keys(AVATAR_GRADIENTS);

/** The same text always gets the same gradient, so a person keeps their color everywhere. */
function pickGradient(seed) {
  const text = String(seed ?? '');
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return AVATAR_GRADIENTS[GRADIENT_NAMES[h % GRADIENT_NAMES.length]];
}

/**
 * User picture, icon, or text.
 * Priority: src (image) -> icon -> children (e.g. initials). When the image fails to load, the
 * icon / children show instead (return false from onError to keep the broken image).
 *
 * @param {string} src
 * @param {React.ReactNode} icon       e.g. icon={<User />}
 * @param {'large'|'default'|'small'|number} size
 * @param {'circle'|'square'} shape
 * @param {() => boolean|void} onError
 * @param {'solid'|'gradient'} variant   gradient: a diagonal two-color background picked
 *                                       from the text (or `seed`), so the same person keeps the same colors
 * @param {string|[string, string]} gradient   force one: a preset name (ocean, sunset, forest, grape, fire,
 *                                       lagoon, berry, slate) or two CSS colors
 * @param {string} seed                  text that picks the gradient when children is not plain text
 */
export default function Avatar({ src, alt = '', icon, size = 'default', shape = 'circle', variant = 'solid', gradient, seed, onError, className, style, children }) {
  // remembers which src failed, so a new src is tried again
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = src && failedSrc !== src;
  const pair =
    variant === 'gradient'
      ? Array.isArray(gradient)
        ? gradient
        : (AVATAR_GRADIENTS[gradient] ?? pickGradient(seed ?? (typeof children === 'string' ? children : alt)))
      : null;
  const look = pair ? { backgroundImage: `linear-gradient(135deg, ${pair[0]}, ${pair[1]})` } : null;
  const sized = typeof size === 'number' ? { width: size, height: size, fontSize: size / 2.4, ...look, ...style } : { ...look, ...style };
  const classes = cx(
    'inline-flex shrink-0 items-center justify-center overflow-hidden bg-secondary/70 font-semibold text-white select-none',
    typeof size === 'number' ? '[&_svg]:size-1/2' : (SIZES[size] ?? SIZES.default),
    shape === 'square' ? 'rounded-md' : 'rounded-full',
    className
  );
  return (
    <span className={classes} style={sized}>
      {showImage ? (
        <img src={src} alt={alt} onError={() => onError?.() !== false && setFailedSrc(src)} className="size-full object-cover" />
      ) : (
        (icon ?? children)
      )}
    </span>
  );
}

/**
 * Overlapping row of avatars. Beyond max.count the rest fold into a "+N" avatar
 * whose popover lists them.
 *
 * @param {{count?: number, style?: object, popover?: object | false}} max   how many to show; style for the
 *        "+N" avatar; popover: false turns the list off, or Popover props such as { trigger: 'click' }
 * @param {'large'|'default'|'small'|number} size     for avatars that don't set their own
 * @param {'circle'|'square'} shape
 */
function AvatarGroup({ max, size = 'default', shape = 'circle', className, children }) {
  const all = Children.toArray(children).filter(isValidElement);
  const limit = max?.count ?? all.length;
  const shown = all.slice(0, limit);
  const rest = all.slice(limit);
  const corner = shape === 'square' ? 'rounded-md' : 'rounded-full';
  // each avatar gets a ring in the surface color, so overlapping ones stay apart
  const ring = (node, i) => (
    <span key={node.key ?? i} className={cx('relative inline-flex ring-2 ring-surface dark:ring-surface-dark', corner, i > 0 && '-ms-2')}>
      {node}
    </span>
  );
  const sized = (el) => cloneElement(el, { size: el.props.size ?? size, shape: el.props.shape ?? shape });
  const more = rest.length > 0 && (
    <Avatar size={size} shape={shape} style={{ background: 'var(--color-secondary)', ...max?.style }}>
      +{rest.length}
    </Avatar>
  );
  return (
    <span className={cx('inline-flex items-center', className)}>
      {shown.map((el, i) => ring(sized(el), i))}
      {more &&
        ring(
          max?.popover === false ? (
            more
          ) : (
            <Popover {...max?.popover} content={<span className="flex max-w-56 flex-wrap gap-1.5">{rest.map((el, i) => <span key={el.key ?? i}>{sized(el)}</span>)}</span>}>
              <span className="inline-flex cursor-default">{more}</span>
            </Popover>
          ),
          shown.length
        )}
    </span>
  );
}

Avatar.Group = AvatarGroup;

/** Up to two initials from a name: "Admin Demo" -> "AD". */
export const initialsOf = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
