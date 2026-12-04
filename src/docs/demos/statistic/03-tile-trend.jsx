/**
 * title: Tile dan tren
 * title.en: Tile and trend
 * description: variant="tile" menaruh icon di kotak berwarna (color) di kiri angka, untuk kotak KPI dashboard. trend menampilkan perubahan dibanding periode lalu: hijau bila bergerak ke arah yang baik, merah bila tidak. Untuk angka yang lebih baik bila turun (biaya, keterlambatan), pakai good: 'down'.
 * description.en: variant="tile" puts the icon in a colored square (color) left of the number, for dashboard KPI cards. trend shows the change against an earlier period: green when it moves the good way, red when not. For numbers that are better when they go down (costs, late deliveries), use good: 'down'.
 * control: variant = tile* | default
 */
import { Card, CircleCheckIcon, ClipboardListIcon, Statistic, TruckIcon, WalletIcon } from '@/components';

export default function Demo({ variant = 'tile' }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card>
        <Statistic variant={variant} icon={<ClipboardListIcon />} color="primary" title="Purchase Requests" value={72} trend={{ value: 12, label: 'vs last month' }} />
      </Card>
      <Card>
        <Statistic variant={variant} icon={<CircleCheckIcon />} color="success" title="Approved" value={52.8} precision={1} suffix="%" trend={{ value: 3.4, label: 'vs last month' }} />
      </Card>
      <Card>
        <Statistic variant={variant} icon={<WalletIcon />} color="warning" title="Spend (Rp jt)" value={715} groupSeparator="." trend={{ value: 8, good: 'down', label: 'vs last month' }} />
      </Card>
      <Card>
        <Statistic variant={variant} icon={<TruckIcon />} color="danger" title="Late deliveries" value={3} trend={{ value: -40, good: 'down', label: 'vs last month' }} />
      </Card>
    </div>
  );
}
