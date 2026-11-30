/**
 * title: Bar
 * title.en: Bar
 * description: percent mengisi bar; 100% otomatis berstatus success (ikon ✓). status="active" memberi efek kilau (proses berjalan), status="exception" untuk gagal. size="small" lebih tipis, steps memecah bar menjadi beberapa blok.
 * description.en: percent fills the bar; 100% becomes success automatically (✓ icon). status="active" adds a sweep effect (in progress), status="exception" means failed. size="small" is thinner, steps splits the bar into blocks.
 */
import { Progress } from '@/components';

export default function Demo() {
  return (
    <div className="max-w-md space-y-3">
      <Progress percent={30} />
      <Progress percent={50} status="active" />
      <Progress percent={70} status="exception" />
      <Progress percent={100} />
      <Progress percent={50} showInfo={false} />
      <Progress percent={45} size="small" />
      <Progress percent={60} steps={5} />
      <Progress percent={80} steps={10} size="small" strokeColor="var(--color-success)" />
    </div>
  );
}
