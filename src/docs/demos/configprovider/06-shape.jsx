/**
 * title: Lengkung sudut dan kerapatan
 * title.en: Corner radius and density
 * description: theme.borderRadius mengatur lengkung sudut semua komponen sekaligus (lengkung kecil dan besar ikut berubah), atau atur satu per satu dengan radiusSm / radiusMd / radiusLg / radiusXl. theme.spacing mengubah langkah jarak (bawaan 0.25rem): tinggi field, padding, dan jarak adalah kelipatannya, jadi nilai lebih kecil membuat tampilan lebih rapat. Angka berarti piksel.
 * description.en: theme.borderRadius sets the corner radius of every component at once (the small and large radii follow it), or set them one by one with radiusSm / radiusMd / radiusLg / radiusXl. theme.spacing changes the spacing step (default 0.25rem): field heights, paddings and gaps are multiples of it, so a smaller value makes everything denser. Numbers are pixels.
 * control: shape = sharp | default* | round
 * control: density = compact | default* | roomy
 */
import { Button, Card, ConfigProvider, Input, Select, Space, Tag } from '@/components';

const RADIUS = { sharp: 0, default: 6, round: 14 };
const SPACING = { compact: '0.2rem', default: '0.25rem', roomy: '0.3rem' };

export default function Demo({ shape = 'default', density = 'default' }) {
  return (
    <ConfigProvider theme={{ borderRadius: RADIUS[shape], spacing: SPACING[density] }}>
      <Card title="Vendor" className="max-w-md">
        <Space direction="vertical" className="w-full">
          <Input aria-label="Vendor name" placeholder="Vendor name" />
          <Select
            className="w-full"
            aria-label="Category"
            placeholder="Category"
            options={[
              { value: 'office', label: 'Office supplies' },
              { value: 'safety', label: 'Safety equipment' },
            ]}
          />
          <Space>
            <Button type="primary">Save</Button>
            <Button>Cancel</Button>
            <Tag color="processing">Draft</Tag>
          </Space>
        </Space>
      </Card>
    </ConfigProvider>
  );
}
