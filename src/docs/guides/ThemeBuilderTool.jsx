// Interactive theme builder for the "Theme Builder" guide (docs only, not part of the library).
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  ColorPicker,
  ConfigProvider,
  DatePicker,
  Input,
  Pagination,
  Progress,
  Radio,
  Select,
  Slider,
  Statistic,
  Steps,
  Switch,
  Tabs,
  Tag,
} from '@/components';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';
import { useLang } from '../i18n.jsx';
import { CodeBlock } from './ui.jsx';
import { DEFAULT_THEME, contrastChecks, providerCode, themeCss } from './themeBuilderUtils.js';

const PRESETS = [
  { key: 'default', label: { id: 'Bawaan', en: 'Built-in' }, theme: DEFAULT_THEME },
  { key: 'violet', label: { id: 'Ungu', en: 'Violet' }, theme: { ...DEFAULT_THEME, primary: '#6d28d9' } },
  { key: 'emerald', label: { id: 'Hijau zamrud', en: 'Emerald' }, theme: { ...DEFAULT_THEME, primary: '#047857', success: '#15803d' } },
  { key: 'maroon', label: { id: 'Merah marun', en: 'Maroon' }, theme: { ...DEFAULT_THEME, primary: '#9f1239', danger: '#b91c1c' } },
  { key: 'teal', label: { id: 'Teal', en: 'Teal' }, theme: { ...DEFAULT_THEME, primary: '#0f766e', info: '#0891b2' } },
  { key: 'slate', label: { id: 'Abu korporat', en: 'Corporate slate' }, theme: { ...DEFAULT_THEME, primary: '#334155', secondary: '#64748b' } },
];

const COLORS = [
  { key: 'primary', label: { id: 'Utama', en: 'Primary' }, hint: { id: 'Tombol, link, fokus', en: 'Buttons, links, focus' } },
  { key: 'success', label: { id: 'Sukses', en: 'Success' }, hint: { id: 'Disetujui, berhasil', en: 'Approved, done' } },
  { key: 'warning', label: { id: 'Peringatan', en: 'Warning' }, hint: { id: 'Menunggu, mendekati batas', en: 'Pending, near a limit' } },
  { key: 'danger', label: { id: 'Bahaya', en: 'Danger' }, hint: { id: 'Ditolak, hapus, error', en: 'Rejected, delete, errors' } },
  { key: 'info', label: { id: 'Info', en: 'Info' }, hint: { id: 'Catatan, informasi', en: 'Notes, information' } },
  { key: 'secondary', label: { id: 'Sekunder', en: 'Secondary' }, hint: { id: 'Status netral', en: 'Neutral states' } },
];

const FONTS = [
  { value: '', label: 'Source Sans 3 (bawaan / built-in)' },
  { value: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', label: 'System UI' },
  { value: 'Georgia, "Times New Roman", serif', label: 'Serif (Georgia)' },
  { value: 'ui-monospace, "Cascadia Code", Consolas, monospace', label: 'Monospace' },
];

const CHECK_TEXT = {
  onPrimary: { id: 'Teks putih di atas warna utama (tombol)', en: 'White text on the primary color (buttons)' },
  primaryOnWhite: { id: 'Warna utama sebagai teks di atas putih (link)', en: 'Primary color as text on white (links)' },
  lightOnDark: { id: 'Warna utama versi terang di mode gelap', en: 'Light primary shade in dark mode' },
};

/** Sample screen with many components, to judge a theme at a glance. */
function Preview({ dark, lang }) {
  const [tab, setTab] = useState('1');
  const id = lang === 'id';
  return (
    <div className={dark ? 'dark' : ''}>
      <div className="grid gap-4 rounded-lg bg-page p-4 font-sans text-ink dark:bg-page-dark dark:text-ink-dark">
        <div className="flex items-center gap-3 rounded-md bg-primary px-4 py-2.5 text-white">
          <span className="font-semibold">{id ? 'Aplikasi Pengadaan' : 'Procurement App'}</span>
          <span className="ml-auto text-sm text-white/80">PR-2026-0142</span>
          <Badge count={5} size="small">
            <span className="inline-block size-6 rounded-full bg-white/25" />
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="primary">{id ? 'Simpan' : 'Save'}</Button>
          <Button>{id ? 'Batal' : 'Cancel'}</Button>
          <Button type="dashed">{id ? 'Tambah barang' : 'Add item'}</Button>
          <Button danger>{id ? 'Tolak' : 'Reject'}</Button>
          <Button type="link">{id ? 'Lihat detail' : 'View details'}</Button>
          <Tag color="success">{id ? 'Disetujui' : 'Approved'}</Tag>
          <Tag color="warning">{id ? 'Menunggu' : 'Pending'}</Tag>
          <Tag color="error">{id ? 'Ditolak' : 'Rejected'}</Tag>
          <Tag color="processing">{id ? 'Diproses' : 'In progress'}</Tag>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <Alert type="info" showIcon message={id ? 'Periode tutup buku tanggal 25.' : 'Books close on the 25th.'} />
          <Alert type="success" showIcon message={id ? 'PO-2026-0012 disetujui.' : 'PO-2026-0012 approved.'} />
          <Alert type="warning" showIcon message={id ? 'Budget tersisa 12%.' : '12% of the budget left.'} />
          <Alert type="error" showIcon message={id ? 'Vendor belum terverifikasi.' : 'Vendor not verified yet.'} />
        </div>

        <Card title={id ? 'Pengajuan pembelian' : 'Purchase request'} size="small">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input placeholder={id ? 'Judul pengajuan' : 'Request title'} defaultValue={id ? 'Laptop tim keuangan' : 'Laptops for finance'} />
            <Select
              defaultValue="cc-101"
              options={[
                { value: 'cc-101', label: 'CC-101 · Finance' },
                { value: 'cc-102', label: 'CC-102 · Procurement' },
                { value: 'cc-201', label: 'CC-201 · Maintenance' },
              ]}
            />
            <DatePicker defaultValue="2026-12-18" />
            <div className="flex items-center gap-4">
              <Switch defaultChecked />
              <Checkbox defaultChecked>{id ? 'Mendesak' : 'Urgent'}</Checkbox>
              <Radio.Group defaultValue="a" options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} />
            </div>
            <div className="sm:col-span-2">
              <Slider defaultValue={40} />
            </div>
          </div>
        </Card>

        <div className="grid gap-3 sm:grid-cols-3">
          <Card size="small">
            <Statistic title={id ? 'PR bulan ini' : 'PRs this month'} value={128} />
          </Card>
          <Card size="small">
            <Statistic title={id ? 'Nilai PO (juta)' : 'PO value (million)'} value={2450} />
          </Card>
          <Card size="small">
            <div className="mb-1 text-sm text-ink/65 dark:text-ink-dark/65">{id ? 'Realisasi budget' : 'Budget used'}</div>
            <Progress percent={72} />
          </Card>
        </div>

        <Steps
          current={1}
          size="small"
          items={[{ title: id ? 'Diajukan' : 'Submitted' }, { title: id ? 'Atasan' : 'Supervisor' }, { title: id ? 'Keuangan' : 'Finance' }, { title: id ? 'Selesai' : 'Done' }]}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            activeKey={tab}
            onChange={setTab}
            items={[
              { key: '1', label: id ? 'Rincian' : 'Details' },
              { key: '2', label: id ? 'Lampiran' : 'Attachments' },
              { key: '3', label: id ? 'Riwayat' : 'History' },
            ]}
          />
          <Pagination total={120} defaultCurrent={2} size="small" />
        </div>
      </div>
    </div>
  );
}

/** True while the docs page itself is dark (a class on <html>, which every dark: style follows). */
function usePageDark() {
  const read = () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  const [dark, setDark] = useState(read);
  useEffect(() => {
    const obs = new MutationObserver(() => setDark(read()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);
  return dark;
}

export default function ThemeBuilderTool() {
  const { t, lang } = useLang();
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [font, setFont] = useState('');
  const pageDark = usePageDark();
  const [darkChoice, setDark] = useState(false);
  // a dark page makes everything below it dark, so the preview follows the page then
  const dark = pageDark || darkChoice;
  const [preset, setPreset] = useState('default');
  const [code, setCode] = useState('css');

  const full = useMemo(() => (font ? { ...theme, fontFamily: font } : theme), [theme, font]);
  const checks = contrastChecks(theme);
  const set = (key, hex) => {
    setPreset(null);
    setTheme((prev) => ({ ...prev, [key]: hex ?? DEFAULT_THEME[key] }));
  };

  return (
    <div className="not-prose my-6 grid gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm text-gray-600 dark:text-gray-400">{t({ id: 'Mulai dari:', en: 'Start from:' })}</span>
        {PRESETS.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => {
              setPreset(p.key);
              setTheme(p.theme);
            }}
            aria-pressed={preset === p.key}
            className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1 text-sm transition-colors ${
              preset === p.key
                ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-500/15 dark:text-blue-300'
                : 'border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50 dark:border-white/15 dark:text-gray-300 dark:hover:bg-white/5'
            }`}
          >
            <span className="size-3 rounded-full" style={{ background: p.theme.primary }} />
            {t(p.label)}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="grid content-start gap-4">
          <div className="grid gap-3 rounded-lg border border-gray-200 p-4 dark:border-white/10">
            {COLORS.map((c) => (
              <div key={c.key} className="flex items-center gap-3">
                <ColorPicker value={theme[c.key]} onChange={(_, hex) => set(c.key, hex)} disabledAlpha showText aria-label={t(c.label)} />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{t(c.label)}</div>
                  <div className="truncate text-xs text-gray-500 dark:text-gray-400">{t(c.hint)}</div>
                </div>
              </div>
            ))}
            <label className="mt-1 grid gap-1 text-sm font-medium text-gray-900 dark:text-gray-100">
              {t({ id: 'Huruf', en: 'Font' })}
              <Select value={font} onChange={setFont} options={FONTS} />
            </label>
          </div>

          <div className="grid gap-2 rounded-lg border border-gray-200 p-4 dark:border-white/10">
            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{t({ id: 'Kontras (WCAG, minimal 4,5 : 1)', en: 'Contrast (WCAG, at least 4.5 : 1)' })}</div>
            {checks.map((c) => (
              <div key={c.key} className="flex items-start gap-2 text-sm">
                <Tag color={c.ok ? 'success' : 'warning'} className="shrink-0 tabular-nums">
                  {c.ratio ? c.ratio.toFixed(1) : '?'} : 1
                </Tag>
                <span className="text-gray-700 dark:text-gray-300">{t(CHECK_TEXT[c.key])}</span>
              </div>
            ))}
            {checks.some((c) => !c.ok) && (
              <Alert
                type="warning"
                showIcon
                message={t({
                  id: 'Kontras kurang: teks bisa sulit dibaca. Pilih warna yang lebih gelap untuk warna utama.',
                  en: 'Low contrast: text may be hard to read. Pick a darker primary color.',
                })}
              />
            )}
          </div>
        </div>

        <div className="grid content-start gap-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{t({ id: 'Pratinjau', en: 'Preview' })}</span>
            {pageDark && <span className="ml-auto text-xs text-gray-500 dark:text-gray-400">{t({ id: 'Mengikuti mode gelap halaman', en: 'Follows the dark page' })}</span>}
            <Radio.Group
              optionType="button"
              size="small"
              disabled={pageDark}
              value={dark ? 'dark' : 'light'}
              onChange={(e) => setDark(e.target.value === 'dark')}
              options={[
                { value: 'light', label: t({ id: 'Terang', en: 'Light' }) },
                { value: 'dark', label: t({ id: 'Gelap', en: 'Dark' }) },
              ]}
            />
          </div>
          <ConfigProvider theme={full} locale={lang === 'id' ? idID : undefined}>
            <Preview dark={dark} lang={lang} />
          </ConfigProvider>
        </div>
      </div>

      <div>
        <Radio.Group
          optionType="button"
          size="small"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          options={[
            { value: 'css', label: 'CSS' },
            { value: 'provider', label: 'ConfigProvider' },
          ]}
          className="mb-3"
        />
        <CodeBlock>{code === 'css' ? themeCss(full) : providerCode(full)}</CodeBlock>
      </div>
    </div>
  );
}
