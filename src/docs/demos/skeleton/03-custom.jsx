/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian kerangka (root, avatar, content, title, paragraph, line). Bentuk kecil seperti Skeleton.Button dan Skeleton.Image juga menerima className, style, dan classNames.
 * description.en: classNames and styles style the parts of the placeholder (root, avatar, content, title, paragraph, line). The small shapes such as Skeleton.Button and Skeleton.Image also take className, style and classNames.
 */
import { Skeleton, Space } from '@/components';

export default function Demo() {
  return (
    <Space direction="vertical" size="large" className="w-full">
      <Skeleton
        active
        avatar
        paragraph={{ rows: 3 }}
        classNames={{ avatar: 'rounded-lg', title: 'h-5', paragraph: 'space-y-2', line: 'h-3' }}
        styles={{ title: { width: '30%' } }}
      />
      <Space>
        <Skeleton.Button active className="rounded-full" style={{ width: 120 }} />
        <Skeleton.Image classNames={{ icon: 'size-5' }} className="size-16" />
      </Space>
    </Space>
  );
}
