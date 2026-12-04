/**
 * title: Seret dan lepas
 * title.en: Drag and drop
 * description: Upload.Dragger membuat area besar untuk menyeret file ke dalamnya (atau klik untuk memilih). accept membatasi jenis file, misalnya hanya PDF dan Excel.
 * description.en: Upload.Dragger makes a large area to drop files into (or click to pick). accept limits the file types, e.g. only PDF and Excel.
 */
import { CloudUpload } from 'lucide-react';
import { Upload } from '@/components';
import { fakeRequest } from './_fakeRequest.js';

export default function Demo() {
  return (
    <Upload.Dragger customRequest={fakeRequest} multiple accept=".pdf,.xlsx,.xls" className="max-w-xl">
      <span className="mb-3 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary-strong dark:text-primary-light">
        <CloudUpload className="size-6" />
      </span>
      <p className="font-medium">
        Drop files here or <span className="text-primary-strong dark:text-primary-light">browse</span>
      </p>
      <p className="mt-1 text-sm text-ink/65 dark:text-ink-dark/65">PDF or Excel only. You can upload several files at once.</p>
    </Upload.Dragger>
  );
}
