import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { ChevronLeft, ChevronRight, Download, Eye, Image as ImageIcon, RotateCcw, X, createIcon } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useOverlay, usePresence } from '../../lib/overlay.ts';
import { clampOffset, rotatedSize, stepIndex, stepScale, transformOf, zoomAt } from '@klaveriuzent/essential-ui-core/Image/imageUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';

const ZoomIn = createIcon('ZoomIn', [['circle', { cx: 11, cy: 11, r: 8 }], ['path', { d: 'm21 21-4.35-4.35' }], ['path', { d: 'M11 8v6' }], ['path', { d: 'M8 11h6' }]]);
const ZoomOut = createIcon('ZoomOut', [['circle', { cx: 11, cy: 11, r: 8 }], ['path', { d: 'm21 21-4.35-4.35' }], ['path', { d: 'M8 11h6' }]]);
const RotateCw = createIcon('RotateCw', [['path', { d: 'M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8' }], ['path', { d: 'M21 3v5h-5' }]]);
const FlipHorizontal = createIcon('FlipHorizontal', [
  ['path', { d: 'm3 7 5 5-5 5V7' }],
  ['path', { d: 'm21 7-5 5 5 5V7' }],
  ['path', { d: 'M12 20v2' }],
  ['path', { d: 'M12 14v2' }],
  ['path', { d: 'M12 8v2' }],
  ['path', { d: 'M12 2v2' }],
]);
const FlipVertical = createIcon('FlipVertical', [
  ['path', { d: 'm17 3-5 5-5-5h10' }],
  ['path', { d: 'm17 21-5-5-5 5h10' }],
  ['path', { d: 'M4 12H2' }],
  ['path', { d: 'M10 12H8' }],
  ['path', { d: 'M16 12h-2' }],
  ['path', { d: 'M22 12h-2' }],
]);

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronLeft, ChevronRight, Download, Eye, FlipHorizontal, FlipVertical, Image: ImageIcon, RotateCcw, RotateCw, X, ZoomIn, ZoomOut };

const DEFAULT_LOCALE = {
  preview: 'Preview',
  dialog: 'Image preview',
  close: 'Close',
  previous: 'Previous image',
  next: 'Next image',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  rotateLeft: 'Rotate left',
  rotateRight: 'Rotate right',
  flipHorizontal: 'Flip horizontally',
  flipVertical: 'Flip vertically',
  reset: 'Reset',
  download: 'Download',
  error: 'Image not available',
  counter: (i, n) => `${i} / ${n}`,
};

const START = { scale: 1, x: 0, y: 0, rotate: 0, flipX: false, flipY: false };
const NO_PARTS = slots('image');

/** Set by Image.PreviewGroup: its images open one shared preview. */
const GroupContext = createContext(null);

/** Full-screen viewer: zoom (buttons, wheel, double-click), pan, rotate, flip, and prev / next for groups. */
function ImagePreview({ open, onClose, items, index, onIndexChange, loop = false, download = false, locale, zIndex = 1080, slot = NO_PARTS }) {
  const { ChevronLeft, ChevronRight, Download, FlipHorizontal, FlipVertical, RotateCcw, RotateCw, X, ZoomIn, ZoomOut } = useIcons(ICONS);
  const { mounted, visible } = usePresence(open);
  const panelRef = useRef(null);
  const stageRef = useRef(null);
  const imgRef = useRef(null);
  const [view, setView] = useState(START);
  const viewRef = useRef(view);
  viewRef.current = view;
  const [loaded, setLoaded] = useState(false);
  const [drag, setDrag] = useState(null); // { x, y, ox, oy, moved }
  useOverlay(open, { onEscape: onClose, panelRef });

  const item = items[index] ?? items[0];
  const count = items.length;

  // a new image (or reopening) starts from the plain view
  useEffect(() => {
    setView(START);
    setLoaded(false);
  }, [index, open]);

  /** View with the offset kept on screen for its scale and rotation. */
  const clamp = useCallback((next) => {
    const img = imgRef.current;
    const stage = stageRef.current;
    if (!img || !stage) return next;
    const box = rotatedSize(img.offsetWidth, img.offsetHeight, next.rotate);
    return { ...next, ...clampOffset(next, box, next.scale, { width: stage.clientWidth, height: stage.clientHeight }) };
  }, []);

  const pointOf = (e) => {
    const r = stageRef.current.getBoundingClientRect();
    return { x: e.clientX - (r.left + r.width / 2), y: e.clientY - (r.top + r.height / 2) };
  };

  const zoom = (direction, point) => setView((v) => clamp({ ...v, ...zoomAt(v, stepScale(v.scale, direction), point) }));
  const rotate = (deg) => setView((v) => clamp({ ...v, rotate: v.rotate + deg }));
  const go = (step) => onIndexChange?.(stepIndex(index, step, count, loop));

  // the wheel listener must not be passive, so it can stop the page from scrolling
  useEffect(() => {
    const stage = stageRef.current;
    if (!mounted || !stage) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      const v = viewRef.current;
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      setView(clamp({ ...v, ...zoomAt(v, v.scale * factor, pointOf(e)) }));
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [mounted, clamp]);

  const onKeyDown = (e) => {
    if (e.target.closest?.('input, textarea')) return;
    const keys = {
      ArrowLeft: () => go(-1),
      ArrowRight: () => go(1),
      '+': () => zoom(1),
      '=': () => zoom(1),
      '-': () => zoom(-1),
      0: () => setView(START),
    };
    if (count < 2 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
    if (!keys[e.key]) return;
    e.preventDefault();
    keys[e.key]();
  };

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    setDrag({ x: e.clientX, y: e.clientY, ox: view.x, oy: view.y, moved: false, onImage: e.target === imgRef.current });
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    if (!drag.moved) setDrag({ ...drag, moved: true });
    setView((v) => clamp({ ...v, x: drag.ox + dx, y: drag.oy + dy }));
  };
  const onPointerUp = (e) => {
    const d = drag;
    setDrag(null);
    // a plain click on the dark area around the image closes the preview
    if (d && !d.moved && !d.onImage && e.type === 'pointerup') onClose?.();
  };

  if (!mounted || !item || typeof document === 'undefined') return null; // server render: portal needs document.body

  const toolButton =
    'flex size-9 cursor-pointer items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent [&_svg]:size-[18px]';
  const sideButton =
    'absolute top-1/2 z-10 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-0 [&_svg]:size-6';
  const zoomed = view.scale > 1;

  const tools = [
    { label: locale.flipVertical, icon: <FlipVertical />, run: () => setView((v) => ({ ...v, flipY: !v.flipY })) },
    { label: locale.flipHorizontal, icon: <FlipHorizontal />, run: () => setView((v) => ({ ...v, flipX: !v.flipX })) },
    { label: locale.rotateLeft, icon: <RotateCcw />, run: () => rotate(-90) },
    { label: locale.rotateRight, icon: <RotateCw />, run: () => rotate(90) },
    { label: locale.zoomOut, icon: <ZoomOut />, run: () => zoom(-1), disabled: view.scale <= 0.25 },
    { label: locale.zoomIn, icon: <ZoomIn />, run: () => zoom(1), disabled: view.scale >= 8 },
  ];

  return createPortal(
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label={locale.dialog}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      {...slot('preview', cx('fixed inset-0 text-white outline-none transition-opacity duration-200 motion-reduce:transition-none', visible ? 'opacity-100 starting:opacity-0' : 'opacity-0'), { zIndex })}
    >
      <div aria-hidden="true" className="absolute inset-0 bg-black/85" />

      <div
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={(e) => setView((v) => (v.scale > 1 ? clamp({ ...v, scale: 1, x: 0, y: 0 }) : clamp({ ...v, ...zoomAt(v, 2, pointOf(e)) })))}
        className={cx('absolute inset-x-0 top-14 bottom-20 flex touch-none items-center justify-center overflow-hidden select-none', zoomed ? (drag?.moved ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default')}
      >
        {!loaded && <span className="absolute size-8 animate-spin rounded-full border-2 border-white/25 border-t-white motion-reduce:animate-none" aria-hidden="true" />}
        <img
          ref={imgRef}
          key={item.src}
          src={item.src}
          alt={item.alt ?? ''}
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          style={{ transform: transformOf(view) }}
          className={cx(
            'max-h-full max-w-[calc(100vw-120px)] object-contain shadow-2xl motion-reduce:transition-none',
            drag?.moved ? 'transition-none' : 'transition-transform duration-200',
            loaded ? 'opacity-100' : 'opacity-0'
          )}
        />
      </div>

      {/* top bar: caption, counter, close */}
      <div className="absolute inset-x-0 top-0 flex h-14 items-center gap-3 px-4">
        <span className="min-w-0 flex-1 truncate text-sm text-white/80">{item.alt}</span>
        {count > 1 && (
          <span className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-sm tabular-nums" aria-live="polite">
            {locale.counter(index + 1, count)}
          </span>
        )}
        <span className="flex flex-1 justify-end">
          <button type="button" aria-label={locale.close} title={locale.close} onClick={onClose} className={toolButton}>
            <X />
          </button>
        </span>
      </div>

      {count > 1 && (
        <>
          <button type="button" aria-label={locale.previous} title={locale.previous} disabled={!loop && index === 0} onClick={() => go(-1)} className={cx(sideButton, 'left-4')}>
            <ChevronLeft />
          </button>
          <button type="button" aria-label={locale.next} title={locale.next} disabled={!loop && index === count - 1} onClick={() => go(1)} className={cx(sideButton, 'right-4')}>
            <ChevronRight />
          </button>
        </>
      )}

      {/* toolbar */}
      <div className="absolute inset-x-0 bottom-5 flex justify-center px-4">
        <div role="toolbar" aria-label={locale.dialog} {...slot('toolbar', 'flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full bg-white/10 px-2 py-1 backdrop-blur-md')}>
          {tools.map((t) => (
            <button key={t.label} type="button" aria-label={t.label} title={t.label} disabled={t.disabled} onClick={t.run} className={toolButton}>
              {t.icon}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setView(START)}
            title={locale.reset}
            aria-label={`${locale.reset} (${Math.round(view.scale * 100)}%)`}
            className="h-9 min-w-14 cursor-pointer rounded-full px-2 text-xs font-medium text-white/85 tabular-nums transition-colors hover:bg-white/15 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
          >
            {Math.round(view.scale * 100)}%
          </button>
          {download && (
            <a href={item.src} download={item.download ?? true} aria-label={locale.download} title={locale.download} className={toolButton}>
              <Download />
            </a>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

/** Controlled when `value` is set. */
function useMaybeControlled(value, initial, onChange) {
  const [inner, setInner] = useState(initial);
  const controlled = value !== undefined;
  return [controlled ? value : inner, (v) => {
    if (!controlled) setInner(v);
    onChange?.(v);
  }];
}

/**
 * Picture with a loading placeholder, a fallback when it fails, and a full-screen preview on click.
 *
 * @param {string} src
 * @param {string} alt
 * @param {number|string} width / height
 * @param {string} fallback                 shown when src fails to load
 * @param {boolean|React.ReactNode} placeholder   true: grey pulse while loading (default); a node: your own
 * @param {boolean|{ src?, open?, onOpenChange?, download?, mask? }} preview   false turns the preview off; src
 *                                          shows a larger file in the preview than in the page; mask: own content
 *                                          of the hover layer (default an eye icon and "Preview")
 * @param {object} locale
 * @param {string} className / style        on the <img> itself (as before); rootClassName / rootStyle on the outer box
 * @param {object} classNames / styles      class / style per part: root, img, placeholder, error, mask (the hover
 *                                          layer), preview (the full-screen viewer), toolbar (data-slot="image-<part>")
 * Other props (loading, decoding, data-*, ...) go to the <img>.
 * Defaults for every Image can come from <ConfigProvider components={{ Image: {...} }}>.
 */
export default function Image(props) {
  const {
    src,
    alt = '',
    width,
    height,
    fallback,
    placeholder = true,
    preview = true,
    locale: localeProp,
    className,
    style,
    rootClassName,
    rootStyle,
    classNames,
    styles,
    onError,
    onLoad,
    ...imgProps
  } = useComponentProps('Image', props);
  // the outer box is the root part; className / style keep reaching the <img> as they always did
  const slot = slots('image', { className: rootClassName, style: rootStyle, classNames, styles });
  const { Eye, Image: ImageIcon } = useIcons(ICONS);
  const locale = useComponentLocale('Image', DEFAULT_LOCALE, localeProp);
  const group = useContext(GroupContext);
  const [current, setCurrent] = useState(src);
  const [status, setStatus] = useState('loading');
  const [prevSrc, setPrevSrc] = useState(src);
  const imgRef = useRef(null);
  const id = useId();
  const options = typeof preview === 'object' && preview !== null ? preview : {};
  const [open, setOpen] = useMaybeControlled(options.open, false, options.onOpenChange);

  // a new src starts loading again (reset while rendering, so a fast load is never overwritten)
  if (src !== prevSrc) {
    setPrevSrc(src);
    setCurrent(src);
    setStatus('loading');
  }

  // a cached image may have finished before React attached onLoad
  useLayoutEffect(() => {
    const img = imgRef.current;
    if (!img?.complete || !current) return;
    if (img.naturalWidth > 0) setStatus('loaded');
    else if (fallback && current !== fallback) setCurrent(fallback);
    else setStatus('error');
  }, [current]); // eslint-disable-line react-hooks/exhaustive-deps

  const fellBack = fallback && current === fallback && src !== fallback;
  const previewSrc = fellBack ? fallback : (options.src ?? src);
  const canPreview = preview !== false && status === 'loaded';

  // register with the group so its preview can step through every image, in page order
  const register = group?.register;
  useLayoutEffect(() => {
    if (!register || preview === false) return undefined;
    return register(id, { src: previewSrc, alt, download: options.download });
  }, [register, id, previewSrc, alt, preview, options.download]);

  const onImgError = (e) => {
    if (fallback && current !== fallback) {
      setCurrent(fallback);
      setStatus('loading');
    } else setStatus('error');
    onError?.(e);
  };

  return (
    <>
      <span {...slot('root', 'relative inline-block overflow-hidden align-middle', width !== undefined || height !== undefined ? { width, height } : undefined)}>
        <img
          ref={imgRef}
          src={current}
          alt={alt}
          width={width}
          height={height}
          onLoad={(e) => {
            setStatus('loaded');
            onLoad?.(e);
          }}
          onError={onImgError}
          {...imgProps}
          data-slot="image-img"
          className={tw(slot.cls('img', cx('block size-full object-cover transition-opacity duration-200', status === 'loaded' ? 'opacity-100' : 'opacity-0')), className)}
          style={style ? { ...slot.sty('img'), ...style } : slot.sty('img')}
        />
        {status === 'loading' &&
          placeholder !== false &&
          (placeholder === true ? (
            <span
              aria-hidden="true"
              {...slot('placeholder', 'absolute inset-0 flex animate-pulse items-center justify-center bg-skeleton text-ink/30 motion-reduce:animate-none dark:bg-skeleton-dark dark:text-ink-dark/65')}
            >
              <ImageIcon className="size-1/4 max-h-8 max-w-8" />
            </span>
          ) : (
            <span {...slot('placeholder', 'absolute inset-0')}>{placeholder}</span>
          ))}
        {status === 'error' && (
          <span {...slot('error', 'absolute inset-0 flex flex-col items-center justify-center gap-1 bg-page p-2 text-center text-xs text-ink/65 dark:bg-page-dark dark:text-ink-dark/65')}>
            <ImageIcon className="size-6" />
            <span className="line-clamp-2">{locale.error}</span>
          </span>
        )}
        {canPreview && (
          <button
            type="button"
            aria-label={alt ? `${locale.preview}: ${alt}` : locale.preview}
            onClick={() => (group ? group.open(id) : setOpen(true))}
            {...slot(
              'mask',
              'absolute inset-0 flex cursor-zoom-in items-center justify-center gap-1.5 bg-black/45 text-sm font-medium text-white opacity-0 transition-opacity outline-none hover:opacity-100 focus-visible:opacity-100 [&_svg]:size-4'
            )}
          >
            {options.mask ?? (
              <>
                <Eye />
                {locale.preview}
              </>
            )}
          </button>
        )}
      </span>
      {!group && preview !== false && (
        <ImagePreview open={open} onClose={() => setOpen(false)} items={[{ src: previewSrc, alt }]} index={0} download={!!options.download} locale={locale} slot={slot} />
      )}
    </>
  );
}

/**
 * Images that open one shared preview, with a counter and previous / next (arrow keys too).
 *
 * @param {{ src, alt? }[]} items   preview these instead of (or without) child Images
 * @param {{ open?, onOpenChange?, current?, onChange?, download?, loop? }} preview
 * @param {object} locale
 * @param {object} classNames / styles   class / style for the shared viewer: preview, toolbar
 */
function PreviewGroup(props) {
  const { items: itemsProp, preview = {}, locale: localeProp, classNames, styles, children } = useComponentProps('Image.PreviewGroup', props);
  const slot = slots('image', { classNames, styles });
  const locale = useComponentLocale('Image', DEFAULT_LOCALE, localeProp);
  const registry = useRef(new Map()); // id -> { src, alt }, in mount order
  const [, bump] = useState(0);
  const [open, setOpen] = useMaybeControlled(preview.open, false, preview.onOpenChange);
  const [current, setCurrent] = useMaybeControlled(preview.current, 0, preview.onChange);

  const register = useCallback((id, item) => {
    registry.current.set(id, item);
    bump((n) => n + 1);
    return () => {
      registry.current.delete(id);
      bump((n) => n + 1);
    };
  }, []);

  const openAt = useCallback(
    (id) => {
      setCurrent([...registry.current.keys()].indexOf(id));
      setOpen(true);
    },
    [setCurrent, setOpen]
  );

  const items = itemsProp ?? [...registry.current.values()];
  return (
    <GroupContext.Provider value={{ register, open: openAt }}>
      {children}
      <ImagePreview
        open={open}
        onClose={() => setOpen(false)}
        items={items}
        index={Math.min(current, Math.max(0, items.length - 1))}
        onIndexChange={setCurrent}
        loop={!!preview.loop}
        download={!!preview.download}
        locale={locale}
        slot={slot}
      />
    </GroupContext.Provider>
  );
}

Image.PreviewGroup = PreviewGroup;
