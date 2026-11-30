/**
 * title: Dasar, ukuran, dan status
 * title.en: Basic, sizes, and status
 * description: size tersedia large, middle (default), dan small. status="error" atau "warning" memberi warna garis; di dalam Form.Item status diatur otomatis oleh validasi. allowClear menambah tombol hapus.
 * description.en: size can be large, middle (default), or small. status="error" or "warning" colors the border; inside a Form.Item validation sets it automatically. allowClear adds a clear button.
 */
import { Input } from '@/components';

export default function Demo() {
  return (
    <div className="grid max-w-md gap-3">
      <Input size="large" placeholder="Large" />
      <Input placeholder="Middle (default)" allowClear defaultValue="Clear me" />
      <Input size="small" placeholder="Small" />
      <Input status="error" placeholder="Error" />
      <Input status="warning" placeholder="Warning" />
      <Input disabled placeholder="Disabled" />
    </div>
  );
}
