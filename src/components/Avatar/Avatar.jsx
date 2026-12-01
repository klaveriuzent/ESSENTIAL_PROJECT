import { useState } from 'react';
import { cx } from '../../lib/cx.js';

const SIZES = {
  small: 'size-6 text-xs [&_svg]:size-3.5',
  default: 'size-8 text-sm [&_svg]:size-4',
  large: 'size-10 text-base [&_svg]:size-5',
};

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
 */
export default function Avatar({ src, alt = '', icon, size = 'default', shape = 'circle', onError, className, style, children }) {
  // remembers which src failed, so a new src is tried again
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = src && failedSrc !== src;
  const sized = typeof size === 'number' ? { width: size, height: size, fontSize: size / 2.4, ...style } : style;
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

/** Up to two initials from a name: "Admin Demo" -> "AD". */
export const initialsOf = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
