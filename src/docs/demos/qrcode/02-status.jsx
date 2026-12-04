/**
 * title: Status
 * title.en: Status
 * description: status menampilkan lapisan di atas kode, mis. untuk QR persetujuan yang berlaku sebentar. loading saat kode sedang dibuat, expired dengan tombol Refresh (onRefresh), dan scanned setelah dipindai. Teksnya bisa diganti lewat locale.
 * description.en: status shows a layer over the code, e.g. for an approval QR that is valid for a short time. loading while the code is being made, expired with a Refresh button (onRefresh), and scanned once it has been read. Its texts change through locale.
 */
import { useState } from 'react';
import { QRCode } from '@/components';

const locale = { expired: 'Kode kedaluwarsa', refresh: 'Muat ulang', scanned: 'Sudah dipindai', loading: 'Memuat' };

export default function Demo() {
  const [token, setToken] = useState(1);
  const [expired, setExpired] = useState('expired');

  const refresh = () => {
    setExpired('loading');
    setTimeout(() => {
      setToken((t) => t + 1);
      setExpired('active');
    }, 900);
  };

  return (
    <div className="flex flex-wrap items-start justify-center gap-8">
      {[
        ['active', 'Aktif'],
        ['loading', 'Memuat'],
        ['scanned', 'Dipindai'],
      ].map(([status, label]) => (
        <figure key={status} className="flex flex-col items-center gap-2">
          <QRCode value="APPROVE:PR-2026-000457" status={status} size={128} locale={locale} />
          <figcaption className="text-sm text-ink/65 dark:text-ink-dark/65">{label}</figcaption>
        </figure>
      ))}
      <figure className="flex flex-col items-center gap-2">
        <QRCode value={`APPROVE:PR-2026-000457:${token}`} status={expired} onRefresh={refresh} size={128} locale={locale} />
        <figcaption className="text-sm text-ink/65 dark:text-ink-dark/65">Kedaluwarsa (klik Muat ulang)</figcaption>
      </figure>
    </div>
  );
}
