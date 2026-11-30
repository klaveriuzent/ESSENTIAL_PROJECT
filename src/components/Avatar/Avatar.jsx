import { cx } from '../../lib/cx.js';

const SIZES = {
  small: 'size-6 text-xs [&_svg]:size-3.5',
  default: 'size-8 text-sm [&_svg]:size-4',
  large: 'size-10 text-base [&_svg]:size-5',
};

/**
 * User picture, icon, or text.
 * Priority: src (image) -> icon -> children (e.g. initials).
 *
 * @param {string} src
 * @param {React.ReactNode} icon       e.g. icon={<User />}
 * @param {'large'|'default'|'small'|number} size
 * @param {'circle'|'square'} shape
 */
export default function Avatar({ src, alt = '', icon, size = 'default', shape = 'circle', className, style, children }) {
  const sized = typeof size === 'number' ? { width: size, height: size, fontSize: size / 2.4, ...style } : style;
  const classes = cx(
    'inline-flex shrink-0 items-center justify-center overflow-hidden bg-secondary/70 font-semibold text-white select-none',
    typeof size === 'number' ? '[&_svg]:size-1/2' : (SIZES[size] ?? SIZES.default),
    shape === 'square' ? 'rounded-md' : 'rounded-full',
    className
  );
  return (
    <span className={classes} style={sized}>
      {src ? <img src={src} alt={alt} className="size-full object-cover" /> : (icon ?? children)}
    </span>
  );
}

/** Up to two initials from a name: "Admin Demo" -> "AD". */
export const initialsOf = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
