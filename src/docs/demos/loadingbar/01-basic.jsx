/**
 * title: Dengan Skeleton
 * title.en: With Skeleton
 * description: Selama loading, garis di atas maju perlahan dan isi halaman memakai Skeleton; saat data datang garis penuh lalu menghilang. Tekan Muat ulang atau Refresh untuk mengulang, dan pilih duration untuk melihat garis pada loading yang lama. Di contoh ini fixed={false} menaruh garis di atas kotak (induknya relative); di aplikasi, biarkan fixed agar garis ada di atas jendela, atau cukup pakai AdminLayout loading.
 * description.en: While loading, the line at the top creeps forward and the content uses Skeleton; when the data arrives the line fills up and fades out. Press Reload or Refresh to run it again, and pick a duration to watch the line during a long load. Here fixed={false} puts the line on top of the box (its parent is relative); in an app, keep it fixed so it sits on top of the window, or just use AdminLayout's loading.
 * control: duration = 0.5s | 1.5s* | 4s
 */
import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button, LoadingBar, Skeleton, Table, Tag } from '@/components';

const rows = [
  { key: 1, poNumber: 'PO-2026-0012', vendor: 'PT Sinar Jaya', status: 'Approved' },
  { key: 2, poNumber: 'PO-2026-0013', vendor: 'CV Maju Bersama', status: 'Pending' },
  { key: 3, poNumber: 'PO-2026-0014', vendor: 'PT Teknik Utama', status: 'Pending' },
];
const STATUS_COLORS = { Approved: 'success', Pending: 'warning' };

export default function Demo({ duration = '1.5s' }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState([]);

  // stands in for a real request, e.g. fetch('/api/purchase-orders')
  const load = useCallback(() => {
    setLoading(true);
    const t = setTimeout(() => {
      setData(rows);
      setLoading(false);
    }, parseFloat(duration) * 1000);
    return () => clearTimeout(t);
  }, [duration]);

  useEffect(() => load(), [load]);

  return (
    <div className="relative overflow-hidden rounded-md border border-line dark:border-line-dark">
      <LoadingBar loading={loading} fixed={false} />
      <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-2.5 dark:border-line-dark dark:bg-surface-dark">
        <span className="font-medium">Purchase Orders</span>
        <Button size="small" icon={<RefreshCw />} onClick={load} disabled={loading}>
          Refresh
        </Button>
      </div>
      <div className="p-4">
        <Skeleton active loading={loading} title={false} paragraph={{ rows: 4 }}>
          <Table
            size="small"
            pagination={false}
            dataSource={data}
            columns={[
              { title: 'PO Number', dataIndex: 'poNumber' },
              { title: 'Vendor', dataIndex: 'vendor' },
              { title: 'Status', dataIndex: 'status', render: (s) => <Tag color={STATUS_COLORS[s]}>{s}</Tag> },
            ]}
          />
        </Skeleton>
      </div>
    </div>
  );
}
