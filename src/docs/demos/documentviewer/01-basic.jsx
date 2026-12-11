/**
 * title: Dasar
 * title.en: Basic
 * description: Berikan files berisi { name, url }. PDF dibuka dengan penampil bawaan browser, gambar bisa diperbesar (klik angka persen untuk kembali pas layar) dan diputar, berkas lain menampilkan tombol unduh. Beberapa berkas mendapat deretan tab; panah kiri/kanan pindah antar tab.
 * description.en: Give files as { name, url }. PDFs open in the browser's own viewer, pictures can be zoomed (click the percentage to fit again) and rotated, other files show a download button. Several files get a strip of tabs; left/right arrows move between them.
 * control: bordered = boolean on
 */
import { useEffect, useState } from 'react';
import { DocumentViewer } from '@/components';
import { sampleFiles } from './_files.js';

export default function Demo({ bordered = true }) {
  const [files, setFiles] = useState([]);
  useEffect(() => {
    sampleFiles().then(setFiles);
  }, []);
  return <DocumentViewer files={files} defaultActiveKey="sj" height={420} bordered={bordered} />;
}
