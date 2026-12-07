/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian garis (root, bar, glow). Contoh ini membuat garis lebih tebal dengan ujung bulat dan tanpa cahaya di ujungnya.
 * description.en: classNames and styles style the parts of the line (root, bar, glow). This example makes the line thicker with a rounded end and no glow at the tip.
 */
import { useState } from 'react';
import { Button, LoadingBar } from '@/components';

export default function Demo() {
  const [loading, setLoading] = useState(false);
  const start = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 1500);
  };
  return (
    <div className="relative rounded-md border border-line p-6 pt-8 dark:border-line-dark">
      <LoadingBar loading={loading} fixed={false} height={5} color="var(--color-success)" classNames={{ bar: 'rounded-r-full' }} styles={{ glow: { display: 'none' } }} />
      <Button onClick={start} loading={loading}>
        Reload stock list
      </Button>
    </div>
  );
}
