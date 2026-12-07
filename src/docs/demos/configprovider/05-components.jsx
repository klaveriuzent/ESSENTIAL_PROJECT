/**
 * title: Bawaan per komponen
 * title.en: Defaults per component
 * description: components memberi props bawaan per nama komponen untuk semua komponen di dalamnya, sehingga gaya aplikasi cukup diatur di satu tempat. Props yang diberi saat komponen dipakai tetap menang; className, style, classNames, dan styles digabung. Provider bersarang digabung per komponen.
 * description.en: components gives default props per component name to every component inside, so the app's look is set in one place. The props given where a component is used still win; className, style, classNames and styles merge. Nested providers merge per component.
 * control: preset = boolean on
 */
import { Button, Card, ConfigProvider, Space } from '@/components';

// defined once, outside the component, so it stays the same between renders
const PRESET = {
  Card: { variant: 'outlined', size: 'small', classNames: { header: 'bg-page dark:bg-white/5' } },
  Button: { shape: 'round' },
};

export default function Demo({ preset = true }) {
  return (
    <ConfigProvider components={preset ? PRESET : undefined}>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Purchase requests">
          <Space>
            <Button type="primary">New request</Button>
            <Button>Export</Button>
          </Space>
        </Card>
        <Card title="Own props win" size="default" classNames={{ header: 'bg-primary/10' }}>
          <Button shape="default">Square button</Button>
        </Card>
      </div>
    </ConfigProvider>
  );
}
