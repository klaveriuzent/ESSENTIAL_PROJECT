import { Children, cloneElement, isValidElement, useState } from 'react';
import Popover from '../Popover/Popover.tsx';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { SOLID_COLORS } from '@klaveriuzent/essential-ui-core/colors.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { PopoverProps } from '../Popover/Popover.tsx';
import type { CSSProperties, HTMLAttributes, ReactElement, ReactNode } from 'react';

/** Parts of an Avatar (classNames / styles keys; data-slot="avatar-<part>"). */
export type AvatarPart = 'root' | 'image' | 'text';

/** Parts of an Avatar.Group (data-slot="avatar-group-<part>"). */
export type AvatarGroupPart = 'root' | 'item' | 'more';

/** Avatar size: a preset or pixels. */
export type AvatarSize = 'large' | 'default' | 'small' | number;

/** Avatar shape. */
export type AvatarShape = 'circle' | 'square';

/** Name of a built-in gradient (AVATAR_GRADIENTS). */
export type AvatarGradientName = 'ocean' | 'sunset' | 'forest' | 'grape' | 'fire' | 'lagoon' | 'berry' | 'slate';

export interface AvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'className' | 'style' | 'children' | 'color' | 'onError'>, PartProps<AvatarPart> {
  /** Image URL */
  src?: string;
  /** Icon when there is no image */
  icon?: ReactNode;
  /** Text when there is no image or icon, e.g. initials */
  children?: ReactNode;
  /** Size. @default 'default' */
  size?: AvatarSize;
  /** Shape. @default 'circle' */
  shape?: AvatarShape;
  /** gradient (extra): a diagonal two-color background picked from the text, so the same person always gets the same colors. @default 'solid' */
  variant?: 'solid' | 'gradient';
  /** Force one gradient: a preset name or two CSS colors */
  gradient?: AvatarGradientName | [string, string];
  /** Text that picks the gradient when children is not plain text */
  seed?: string;
  /** Image alt text. @default '' */
  alt?: string;
  /** When the image fails to load; icon / children show instead unless this returns false */
  onError?: () => boolean | void;
  /** Background color: a theme color or any CSS color. @default 'secondary' */
  color?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | (string & {});
}

/** The "+N" avatar of an Avatar.Group. */
export interface AvatarGroupMax {
  /** How many avatars show; the rest become "+N" */
  count?: number;
  /** Style of the "+N" avatar */
  style?: CSSProperties;
  /** false turns the list off, or Popover props */
  popover?: Omit<PopoverProps, 'content' | 'children'> | false;
  /** Own content for the "+N" avatar */
  render?: (count: number, hidden: ReactElement<AvatarProps>[]) => ReactNode;
}

export interface AvatarGroupProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'className' | 'style' | 'children'>, PartProps<AvatarGroupPart> {
  /** count = how many show, the rest become "+N"; style for the "+N" avatar; popover: false turns the list off, or Popover props; render(count, hidden) = own content for the "+N" avatar */
  max?: AvatarGroupMax;
  /** Size for avatars that don't set their own. @default 'default' */
  size?: AvatarSize;
  /** Shape for avatars that don't set their own. @default 'circle' */
  shape?: AvatarShape;
  /** The avatars */
  children?: ReactNode;
}

const SIZES: Partial<Record<string, string>> = {
  small: 'size-6 text-xs [&_svg]:size-3.5',
  default: 'size-8 text-sm [&_svg]:size-4',
  large: 'size-10 text-base [&_svg]:size-5',
};

/** Gradient pairs for variant="gradient" (light enough that white initials stay readable). */
export const AVATAR_GRADIENTS: Record<AvatarGradientName, [string, string]> = {
  ocean: ['#0ea5e9', '#4f46e5'],
  sunset: ['#f97316', '#db2777'],
  forest: ['#10b981', '#0f766e'],
  grape: ['#8b5cf6', '#c026d3'],
  fire: ['#f59e0b', '#dc2626'],
  lagoon: ['#06b6d4', '#2563eb'],
  berry: ['#ec4899', '#7c3aed'],
  slate: ['#64748b', '#1e293b'],
};
const GRADIENT_NAMES = Object.keys(AVATAR_GRADIENTS) as AvatarGradientName[];
// the tables looked up by any name (an unknown one gives undefined)
const GRADIENT_BY_NAME: Partial<Record<string, [string, string]>> = AVATAR_GRADIENTS;
const SOLID_BY_NAME: Partial<Record<string, string>> = SOLID_COLORS;

/** The same text always gets the same gradient, so a person keeps their color everywhere. */
function pickGradient(seed: unknown): [string, string] {
  const text = String(seed ?? '');
  let h = 0;
  for (const ch of text) h = (h * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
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
 * @param {string} color                 background: a theme color ('primary' | 'success' | ...) or any CSS color
 * @param {object} classNames / styles   class / style per part: root, image, text (data-slot="avatar-<part>")
 * Defaults for every Avatar can come from <ConfigProvider components={{ Avatar: {...} }}>.
 */
export default function Avatar(props: AvatarProps) {
  const {
    src,
    alt = '',
    icon,
    size = 'default',
    shape = 'circle',
    variant = 'solid',
    gradient,
    seed,
    color,
    onError,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-*, title reach the root element
  } = useComponentProps('Avatar', props);
  const slot = slots('avatar', { className, style, classNames, styles });
  // remembers which src failed, so a new src is tried again
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = src && failedSrc !== src;
  const pair =
    variant === 'gradient'
      ? Array.isArray(gradient)
        ? gradient
        : ((gradient === undefined ? undefined : GRADIENT_BY_NAME[gradient]) ?? pickGradient(seed ?? (typeof children === 'string' ? children : alt)))
      : null;
  const themed = color && !pair ? SOLID_BY_NAME[color] : undefined;
  // any other color is a CSS color, e.g. '#7c3aed'
  const look = pair ? { backgroundImage: `linear-gradient(135deg, ${pair[0]}, ${pair[1]})` } : color && !themed ? { background: color } : undefined;
  const sized = typeof size === 'number' ? { width: size, height: size, fontSize: size / 2.4, ...look } : look;
  const classes = cx(
    'inline-flex shrink-0 items-center justify-center overflow-hidden font-semibold select-none',
    themed || 'bg-secondary text-white',
    typeof size === 'number' ? '[&_svg]:size-1/2' : (SIZES[size] ?? SIZES.default),
    shape === 'square' ? 'rounded-md' : 'rounded-full'
  );
  const content = icon ?? children;
  return (
    <span {...slot('root', classes, sized)} {...rest}>
      {showImage ? (
        <img src={src} alt={alt} onError={() => onError?.() !== false && setFailedSrc(src)} {...slot('image', 'size-full object-cover')} />
      ) : (
        content !== undefined && content !== null && content !== false && <span {...slot('text', 'inline-flex items-center justify-center')}>{content}</span>
      )}
    </span>
  );
}

/**
 * Overlapping row of avatars. Beyond max.count the rest fold into a "+N" avatar
 * whose popover lists them.
 *
 * @param {{count?: number, style?: object, popover?: object | false, render?: Function}} max   how many to show;
 *        style for the "+N" avatar; popover: false turns the list off, or Popover props such as { trigger: 'click' };
 *        render(count, hidden) gives own content for the "+N" avatar
 * @param {'large'|'default'|'small'|number} size     for avatars that don't set their own
 * @param {'circle'|'square'} shape
 * @param {object} classNames / styles   class / style per part: root, item, more (data-slot="avatar-group-<part>")
 * Defaults can come from <ConfigProvider components={{ 'Avatar.Group': {...} }}>.
 */
function AvatarGroup(props: AvatarGroupProps) {
  const { max, size = 'default', shape = 'circle', className, style, classNames, styles, children, ...restProps } = useComponentProps('Avatar.Group', props);
  const slot = slots('avatar-group', { className, style, classNames, styles });
  const all = Children.toArray(children).filter((c): c is ReactElement<AvatarProps> => isValidElement(c));
  const limit = max?.count ?? all.length;
  const shown = all.slice(0, limit);
  const rest = all.slice(limit);
  const corner = shape === 'square' ? 'rounded-md' : 'rounded-full';
  // each avatar gets a ring in the surface color, so overlapping ones stay apart
  const ring = (node: ReactElement, i: number) => (
    <span key={node.key ?? i} {...slot('item', cx('relative inline-flex ring-2 ring-surface dark:ring-surface-dark', corner, i > 0 && '-ms-2'))}>
      {node}
    </span>
  );
  const sized = (el: ReactElement<AvatarProps>) => cloneElement(el, { size: el.props.size ?? size, shape: el.props.shape ?? shape });
  const more = rest.length > 0 && (
    <Avatar
      size={size}
      shape={shape}
      data-slot="avatar-group-more"
      className={slot.cls('more')}
      style={slot.sty('more', { background: 'var(--color-secondary)', ...max?.style })}
    >
      {max?.render ? max.render(rest.length, rest) : `+${rest.length}`}
    </Avatar>
  );
  return (
    <span {...restProps} {...slot('root', 'inline-flex items-center')}>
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
export const initialsOf = (name = ''): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
