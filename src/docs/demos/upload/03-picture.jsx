/**
 * title: Gambar
 * title.en: Pictures
 * description: listType="picture-card" menampilkan kotak foto dengan tombol pratinjau dan hapus saat kursor diarahkan; maxCount membatasi jumlah file (tombol tambah hilang saat penuh). listType="picture" menampilkan daftar dengan thumbnail.
 * description.en: listType="picture-card" shows photo tiles with preview and remove buttons on hover; maxCount limits the number of files (the add tile disappears when full). listType="picture" shows a list with thumbnails.
 */
import { Plus, Upload as UploadIcon } from 'lucide-react';
import { Button, Upload } from '@/components';
import { fakeRequest } from './_fakeRequest.js';

const sample =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#cfe2ff"/><path d="M10 62l18-22 14 16 10-12 18 18z" fill="#0d6efd"/><circle cx="56" cy="24" r="8" fill="#ffc107"/></svg>');

export default function Demo() {
  return (
    <div className="space-y-6">
      <Upload
        listType="picture-card"
        accept="image/*"
        maxCount={4}
        customRequest={fakeRequest}
        defaultFileList={[{ uid: 'p1', name: 'warehouse.png', status: 'done', url: sample, type: 'image/png' }]}
        onPreview={(file) => window.open(file.url ?? file.thumbUrl, '_blank')}
      >
        <Plus className="size-5 text-ink/65 dark:text-ink-dark/65" />
        <span className="text-ink/70 dark:text-ink-dark/70">Upload</span>
      </Upload>
      <Upload listType="picture" accept="image/*" customRequest={fakeRequest} className="max-w-md">
        <Button icon={<UploadIcon />}>Upload photo</Button>
      </Upload>
    </div>
  );
}
