/**
 * title: Responsif, offset, dan perataan
 * title.en: Responsive, offset, and alignment
 * description: xs, sm, md, lg, xl, xxl mengatur span per lebar layar, cocok untuk kartu dashboard (ubah lebar browser untuk melihatnya). offset menggeser kolom; justify dan align mengatur posisi kolom dalam baris; flex membuat kolom mengisi sisa ruang.
 * description.en: xs, sm, md, lg, xl, xxl set the span per screen width, handy for dashboard cards (resize the browser to see it). offset shifts a column; justify and align position the columns in the row; flex lets a column fill the remaining space.
 */
import { ClipboardList, FileCheck, Package, Truck } from 'lucide-react';
import { Card, Col, Grid, Row, Statistic } from '@/components';

const stats = [
  { title: 'Purchase Request', value: 150, icon: <ClipboardList /> },
  { title: 'PO Approved', value: 82, icon: <FileCheck /> },
  { title: 'In Delivery', value: 24, icon: <Truck /> },
  { title: 'Received', value: 61, icon: <Package /> },
];

const Box = ({ children, className = '' }) => (
  <div className={`rounded bg-primary/70 px-3 py-2 text-center text-sm text-white ${className}`}>{children}</div>
);

export default function Demo() {
  const screens = Grid.useBreakpoint();
  const active = Object.entries(screens).filter(([, on]) => on).map(([name]) => name);

  return (
    <div className="space-y-5">
      <Row gutter={[16, 16]}>
        {stats.map((s) => (
          <Col key={s.title} xs={24} sm={12} lg={6}>
            <Card>
              <Statistic title={s.title} value={s.value} prefix={s.icon} />
            </Card>
          </Col>
        ))}
      </Row>
      <p className="text-sm text-ink/60 dark:text-ink-dark/60">Grid.useBreakpoint(): {active.join(', ')}</p>

      <Row gutter={16}>
        <Col span={8}><Box>col-8</Box></Col>
        <Col span={8} offset={8}><Box>col-8 offset-8</Box></Col>
      </Row>
      <Row gutter={16} justify="space-between" align="middle" className="rounded bg-page py-2 dark:bg-page-dark">
        <Col span={4}><Box className="py-6">col-4</Box></Col>
        <Col span={4}><Box>col-4</Box></Col>
        <Col span={4}><Box className="py-4">col-4</Box></Col>
      </Row>
      <Row gutter={16}>
        <Col flex="120px"><Box>120px</Box></Col>
        <Col flex="auto"><Box>auto (fills the rest)</Box></Col>
      </Row>
    </div>
  );
}
