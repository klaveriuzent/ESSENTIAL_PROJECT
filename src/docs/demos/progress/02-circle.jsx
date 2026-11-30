/**
 * title: Lingkaran dan dashboard
 * title.en: Circle and dashboard
 * description: type="circle" untuk lingkaran, type="dashboard" untuk lingkaran dengan celah di bawah (seperti speedometer). size mengatur diameter (angka atau "small"). format mengganti teks di tengah.
 * description.en: type="circle" for a ring, type="dashboard" for a ring with a gap at the bottom (like a speedometer). size sets the diameter (a number or "small"). format replaces the text in the middle.
 */
import { Progress } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <Progress type="circle" percent={75} />
      <Progress type="circle" percent={70} status="exception" />
      <Progress type="circle" percent={100} />
      <Progress type="dashboard" percent={68} />
      <Progress type="circle" percent={42} size="small" />
      <Progress type="circle" percent={92} size={100} format={(p) => <span className="text-sm leading-tight">{p}%<br />budget</span>} />
    </div>
  );
}
