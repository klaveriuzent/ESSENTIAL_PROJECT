/**
 * title: Logo & unduh
 * title.en: Logo & download
 * description: icon menaruh gambar di tengah kode; errorLevel otomatis naik ke H agar kode tetap terbaca walau tertutup logo. Karena hasilnya SVG biasa, kode bisa diunduh sebagai SVG (untuk percetakan) atau PNG (untuk dokumen) dengan beberapa baris kode.
 * description.en: icon puts an image in the middle of the code; errorLevel goes up to H by itself so the code still reads with the logo over it. As the result is plain SVG, it can be downloaded as SVG (for printing) or PNG (for documents) with a few lines of code.
 */
import { useRef } from 'react';
import { Button, DownloadIcon, QRCode } from '@/components';

const LOGO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="9" fill="#0d6efd"/><path d="M12 10h16v4.5H17.5v3.3h9.5v4.4h-9.5v3.3H28V30H12z" fill="#fff"/></svg>');

function save(href, name) {
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  a.click();
}

export default function Demo() {
  const box = useRef(null);
  const svgText = () => new XMLSerializer().serializeToString(box.current.querySelector('svg'));

  const downloadSvg = () => {
    const url = URL.createObjectURL(new Blob([svgText()], { type: 'image/svg+xml' }));
    save(url, 'AST-000781.svg');
    URL.revokeObjectURL(url);
  };

  const downloadPng = () => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 640; // 4x for a crisp print
      canvas.getContext('2d').drawImage(img, 0, 0, 640, 640);
      save(canvas.toDataURL('image/png'), 'AST-000781.png');
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText())}`;
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div ref={box}>
        <QRCode value="https://aset.example.com/AST-000781" icon={LOGO} size={160} />
      </div>
      <div className="flex gap-2">
        <Button icon={<DownloadIcon />} onClick={downloadPng}>
          PNG
        </Button>
        <Button icon={<DownloadIcon />} onClick={downloadSvg}>
          SVG
        </Button>
      </div>
    </div>
  );
}
