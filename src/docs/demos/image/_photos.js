/*
 * Sample "photos" drawn as SVG data URLs, so the demos need no image files or outside links.
 * Each one: a colored backdrop, a large line drawing of the item, and a caption strip.
 */

// line drawings on a 24 x 24 grid
const SHAPES = {
  box: ['M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z', 'M12 22V12', 'm3.3 7 7.7 4.7a2 2 0 0 0 2 0L20.7 7', 'm7.5 4.27 9 5.15'],
  laptop: ['M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16'],
  helmet: ['M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5', 'M14 6a6 6 0 0 1 6 6v3', 'M4 15v-3a6 6 0 0 1 6-6', 'M3 15h18a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1z'],
  receipt: ['M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z', 'M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8', 'M12 17.5v-11'],
  truck: ['M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2', 'M15 18H9', 'M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14', 'M7 18a2 2 0 1 0 0-.01', 'M17 18a2 2 0 1 0 0-.01'],
  team: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
};

const escape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** An SVG "photo" as a data URL. */
export function photo({ shape = 'box', caption = '', from = '#2563eb', to = '#0ea5e9', width = 1200, height = 800 }) {
  const size = Math.min(width, height) * 0.42;
  const k = size / 24;
  const x = (width - size) / 2;
  const y = (height - size) / 2 - height * 0.04;
  const paths = SHAPES[shape].map((d) => `<path d="${d}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>
<rect width="100%" height="100%" fill="url(#g)"/>
<circle cx="${width * 0.86}" cy="${height * 0.12}" r="${height * 0.34}" fill="#fff" fill-opacity="0.08"/>
<circle cx="${width * 0.1}" cy="${height * 0.95}" r="${height * 0.3}" fill="#fff" fill-opacity="0.06"/>
<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="#fff" stroke-width="${1.2}" stroke-linecap="round" stroke-linejoin="round">${paths}</g>
<rect y="${height - height * 0.12}" width="100%" height="${height * 0.12}" fill="#000" fill-opacity="0.28"/>
<text x="${width * 0.04}" y="${height - height * 0.045}" font-family="system-ui, sans-serif" font-size="${height * 0.045}" fill="#fff">${escape(caption)}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Photos attached to goods receipt GR-2026-0412. */
export const RECEIPT_PHOTOS = [
  { src: photo({ shape: 'truck', caption: 'GR-2026-0412 · Truk tiba di gudang Bekasi', from: '#1d4ed8', to: '#0ea5e9' }), alt: 'Truk pengiriman tiba di gudang' },
  { src: photo({ shape: 'box', caption: 'GR-2026-0412 · 12 karton laptop, segel utuh', from: '#047857', to: '#14b8a6' }), alt: 'Karton laptop dengan segel utuh' },
  { src: photo({ shape: 'laptop', caption: 'GR-2026-0412 · Cek fisik unit sampel', from: '#6d28d9', to: '#a855f7' }), alt: 'Pemeriksaan fisik laptop sampel' },
  { src: photo({ shape: 'receipt', caption: 'GR-2026-0412 · Surat jalan ditandatangani', from: '#b45309', to: '#f59e0b', width: 800, height: 1100 }), alt: 'Surat jalan yang sudah ditandatangani' },
];

export const HELMET_PHOTO = photo({ shape: 'helmet', caption: 'MAT-204115 · Helm safety kelas E', from: '#c2410c', to: '#f59e0b' });
export const FALLBACK_PHOTO = photo({ shape: 'box', caption: 'Foto belum tersedia', from: '#64748b', to: '#94a3b8' });
export const TEAM_PHOTO = photo({ shape: 'team', caption: 'Selamat datang di modul Purchase Request', from: '#1d4ed8', to: '#6366f1', width: 720, height: 320 });
