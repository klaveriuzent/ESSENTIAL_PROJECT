/**
 * title: Grid kartu
 * title.en: Grid of cards
 * description: grid menyusun item sebagai kartu: column untuk semua lebar layar, atau xs, sm, md, lg, xl, xxl per lebar; gutter adalah jarak antar kartu. Isi tiap item bebas, mis. Card.
 * description.en: grid lays the items out as cards: column for every screen width, or xs, sm, md, lg, xl, xxl per width; gutter is the gap between cards. Each item can hold anything, e.g. a Card.
 */
import { Card, List, Progress } from '@/components';

const budgets = [
  { key: 'it', name: 'Teknologi Informasi', used: 72 },
  { key: 'ops', name: 'Operasional', used: 45 },
  { key: 'hr', name: 'SDM', used: 91 },
  { key: 'ga', name: 'General Affairs', used: 30 },
  { key: 'fin', name: 'Keuangan', used: 58 },
  { key: 'mkt', name: 'Pemasaran', used: 84 },
];

export default function Demo() {
  return (
    <List
      grid={{ gutter: 16, xs: 1, sm: 2, lg: 3 }}
      dataSource={budgets}
      renderItem={(b) => (
        <List.Item>
          <Card size="small" title={b.name}>
            <Progress percent={b.used} status={b.used > 90 ? 'exception' : 'normal'} />
          </Card>
        </List.Item>
      )}
    />
  );
}
