/**
 * title: Saat memuat data
 * title.en: While loading data
 * description: loading menentukan tampil kerangka atau isi aslinya; saat loading={false}, children yang tampil. Skeleton.Avatar, Skeleton.Button, Skeleton.Input, dan Skeleton.Image dipakai untuk menyusun kerangka sesuai bentuk halaman.
 * description.en: loading decides between the placeholder and the real content; with loading={false}, children are shown. Skeleton.Avatar, Skeleton.Button, Skeleton.Input, and Skeleton.Image build a placeholder that matches the page layout.
 * control: loading = boolean on
 */
import { Avatar, Card, Skeleton } from '@/components';

export default function Demo({ loading = true }) {
  return (
    <div className="space-y-6">
      <Card className="max-w-md">
        <Skeleton loading={loading} active avatar>
          <div className="flex gap-4">
            <Avatar size="large">PS</Avatar>
            <div>
              <div className="font-semibold">PT Alfa Jaya</div>
              <p className="mt-1 text-sm text-ink/70 dark:text-ink-dark/70">Office supplies and safety equipment. Partner since 2019, 128 purchase orders, average delivery 4 days.</p>
            </div>
          </div>
        </Skeleton>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Skeleton.Avatar active />
        <Skeleton.Avatar active shape="square" size="large" />
        <Skeleton.Button active />
        <Skeleton.Button active shape="round" size="small" />
        <Skeleton.Input active />
        <Skeleton.Image active />
      </div>
    </div>
  );
}
