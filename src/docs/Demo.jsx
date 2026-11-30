import { useEffect, useRef, useState } from 'react';
import { Check, Code, Copy, ExternalLink, Monitor, Smartphone } from 'lucide-react';
import { cx } from '@/lib/cx.js';
import { useLang } from './i18n.jsx';

const UI = {
  newTab: { id: 'Buka di tab baru', en: 'Open in new tab' },
  copy: { id: 'Salin kode', en: 'Copy code' },
  copied: { id: 'Tersalin', en: 'Copied' },
  showCode: { id: 'Lihat kode', en: 'Show code' },
  hideCode: { id: 'Sembunyikan kode', en: 'Hide code' },
};

const toolClass = (active) =>
  cx(
    'inline-flex cursor-pointer items-center gap-1.5 rounded px-2 py-1 text-xs transition-colors hover:bg-gray-100 hover:text-gray-900',
    active ? 'bg-blue-50 text-blue-600' : 'text-gray-500'
  );

/** Demo action button: icon + text label. */
function ToolButton({ icon: Icon, label, active, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={toolClass(active)}>
      <Icon className="size-4" />
      {label}
    </button>
  );
}

// "Desktop" screen width for iframe demos. The docs area is narrower than this,
// so the iframe is rendered 1280px wide and scaled down to fit.
const DESKTOP_WIDTH = 1280;
const MOBILE_WIDTH = 390;

/** Demo iframe with desktop (scaled to fit) and mobile modes. */
function DemoFrame({ src, title, height, mobile }) {
  const boxRef = useRef(null);
  const [boxWidth, setBoxWidth] = useState(0);

  useEffect(() => {
    const ro = new ResizeObserver(([entry]) => setBoxWidth(entry.contentRect.width));
    ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, []);

  const scale = !mobile && boxWidth > 0 && boxWidth < DESKTOP_WIDTH ? boxWidth / DESKTOP_WIDTH : 1;
  const style = mobile
    ? { width: MOBILE_WIDTH, height }
    : { width: scale < 1 ? DESKTOP_WIDTH : '100%', height: height / scale, transform: `scale(${scale})`, transformOrigin: 'top left' };

  return (
    <div ref={boxRef} style={{ height }} className="overflow-hidden">
      <iframe
        src={src}
        title={title}
        style={style}
        className={cx('block rounded border border-gray-200 bg-white', mobile && 'mx-auto max-w-full')}
      />
    </div>
  );
}

/** One example box: preview, title + description, action buttons, and source code. */
export default function Demo({ demo }) {
  const { t } = useLang();
  const [showCode, setShowCode] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [copied, setCopied] = useState(false);
  const src = `./preview.html?demo=${demo.id}`;

  const copy = async () => {
    await navigator.clipboard?.writeText(demo.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section id={demo.id} className="mb-6 overflow-hidden rounded-lg border border-gray-200 bg-white">
      <div className={cx(demo.iframe ? 'bg-gray-100 p-3' : 'p-6')}>
        {demo.iframe ? (
          <DemoFrame src={src} title={t(demo.title)} height={demo.iframe} mobile={mobile} />
        ) : (
          <demo.Component />
        )}
      </div>

      <div className="border-t border-dashed border-gray-200 px-6 pt-4 pb-2">
        <h4 className="font-semibold text-gray-900">{t(demo.title)}</h4>
        {demo.description && <p className="mt-1 text-sm text-gray-600">{t(demo.description)}</p>}
      </div>

      <div className="flex flex-wrap justify-center gap-1 px-6 pb-3">
        {demo.iframe && (
          <>
            <ToolButton icon={Monitor} label="Desktop" active={!mobile} onClick={() => setMobile(false)} />
            <ToolButton icon={Smartphone} label="Mobile" active={mobile} onClick={() => setMobile(true)} />
            <a href={src} target="_blank" rel="noreferrer" className={toolClass(false)}>
              <ExternalLink className="size-4" />
              {t(UI.newTab)}
            </a>
            <span className="mx-1 w-px bg-gray-200" />
          </>
        )}
        <ToolButton icon={copied ? Check : Copy} label={t(copied ? UI.copied : UI.copy)} onClick={copy} />
        <ToolButton
          icon={Code}
          label={t(showCode ? UI.hideCode : UI.showCode)}
          active={showCode}
          onClick={() => setShowCode((s) => !s)}
        />
      </div>

      {showCode && (
        <pre className="overflow-x-auto border-t border-gray-200 bg-gray-50 p-4 font-mono text-[13px] leading-relaxed text-gray-800">
          <code>{demo.code}</code>
        </pre>
      )}
    </section>
  );
}
