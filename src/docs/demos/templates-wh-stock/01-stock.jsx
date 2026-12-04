/**
 * title: Daftar stok barang
 * title.en: Stock list
 * description: Halaman stok gudang siap salin: kotak ringkasan (jumlah SKU, nilai persediaan, barang di bawah minimum, barang habis), filter lokasi bertingkat gudang → rak lewat TreeSelect, pencarian dan pilihan tingkat stok, lalu Table dengan stok fisik, dipesan, tersedia, dan stok minimum. Baris di bawah minimum diwarnai lewat rowClassName (kuning untuk stok rendah, merah muda untuk habis) dan angka tersedianya disorot. Tabel bisa diekspor ke CSV atau Excel dan kolomnya bisa dipilih. Klik kode barang untuk membuka Drawer berisi label QRCode dan Barcode, rincian lokasi, dan riwayat mutasi. Bingkai aplikasi memakai templates-shared/_shell.jsx dengan menu gudang dari templates-wh-shared/_menu.jsx.
 * description.en: A ready-to-copy warehouse stock page: summary tiles (SKU count, stock value, items below minimum, items out of stock), a warehouse → rack location filter in a TreeSelect, search and a stock level choice, then a Table with on-hand, reserved, available and minimum stock. Rows below the minimum are tinted through rowClassName (yellow for low stock, pink for out of stock) and their available numbers highlighted. The table exports to CSV or Excel and its columns can be chosen. Click an item code to open a Drawer with a QRCode and Barcode label, location details and movement history. The app frame uses templates-shared/_shell.jsx with the warehouse menu from templates-wh-shared/_menu.jsx.
 * iframe: 900
 */
import { useMemo, useState } from 'react';
import { ArrowLeftRightIcon, Barcode, BoxesIcon, Button, Card, CircleSlashIcon, Col, ConfigProvider, Descriptions, Drawer, Input, PackageSearchIcon, PrinterIcon, QRCode, Radio, Row, SearchIcon, Statistic, Table, Tag, Timeline, TreeSelect, TriangleAlertIcon, WalletIcon, idID, message } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { WH_APP, WH_MENU, WH_NOTIFICATIONS, WH_USER } from '../templates-wh-shared/_menu.jsx';
import { DAY_MS, ITEMS, LEVELS, LOCATION_TREE, formatDate, qty, rupiah, stockLevel, warehouseName } from '../templates-wh-shared/_data.js';

/** Row tint per stock level: the whole row stands out, also on the fixed columns when the table scrolls. */
const ROW_TINT = { low: 'bg-warning/[0.07] dark:bg-warning/[0.08]', out: 'bg-danger/[0.06] dark:bg-danger/10' };

const LEVEL_FILTERS = [
  { label: 'Semua', value: 'all' },
  { label: 'Stok rendah', value: 'low' },
  { label: 'Habis', value: 'out' },
];

/** Recent movements of one item, made up from its numbers so every item has a short history. */
const movementsOf = (item) => [
  { color: 'green', children: `Masuk ${qty(item.min + 40)} ${item.unit} · penerimaan GR-2026-${String(300 + (item.onHand % 90)).padStart(4, '0')} · ${formatDate(item.lastMove - 9 * DAY_MS)}` },
  { color: 'red', children: `Keluar ${qty(Math.max(5, item.reserved))} ${item.unit} · permintaan barang · ${formatDate(item.lastMove - 3 * DAY_MS)}` },
  { color: 'blue', children: `Pindah rak ke ${item.bin} · ${formatDate(item.lastMove)}` },
];

export default function Demo() {
  const [location, setLocation] = useState();
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('all');
  const [open, setOpen] = useState(null);

  const inLocation = useMemo(() => (location ? ITEMS.filter((i) => i.warehouse === location || i.rack === location) : ITEMS), [location]);
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inLocation.filter((i) => (level === 'all' ? true : level === 'low' ? stockLevel(i) !== 'ok' : stockLevel(i) === 'out') && (!q || i.code.toLowerCase().includes(q) || i.name.toLowerCase().includes(q)));
  }, [inLocation, search, level]);

  const value = inLocation.reduce((s, i) => s + i.onHand * i.cost, 0);
  const lowCount = inLocation.filter((i) => stockLevel(i) === 'low').length;
  const outCount = inLocation.filter((i) => stockLevel(i) === 'out').length;

  const columns = [
    {
      title: 'Kode',
      dataIndex: 'code',
      width: 120,
      sorter: (a, b) => a.code.localeCompare(b.code),
      render: (v, r) => (
        <button type="button" onClick={() => setOpen(r)} className="font-medium text-primary-strong hover:underline focus-visible:underline dark:text-primary-light" aria-label={`Lihat detail ${v} ${r.name}`}>
          {v}
        </button>
      ),
    },
    {
      title: 'Nama barang',
      dataIndex: 'name',
      width: 200,
      render: (v, r) => (
        <span className="block min-w-0">
          <span className="block truncate">{v}</span>
          <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{r.category} · {r.unit}</span>
        </span>
      ),
    },
    {
      title: 'Lokasi',
      key: 'location',
      width: 180,
      exportValue: (r) => `${warehouseName(r.warehouse)} ${r.bin}`,
      render: (_, r) => (
        <span className="block">
          <span className="block truncate">{warehouseName(r.warehouse)}</span>
          <span className="block text-xs text-ink/65 dark:text-ink-dark/65">Bin {r.bin}</span>
        </span>
      ),
    },
    { title: 'Stok fisik', dataIndex: 'onHand', align: 'right', width: 100, render: qty, sorter: (a, b) => a.onHand - b.onHand, exportNumFmt: '#,##0' },
    { title: 'Dipesan', dataIndex: 'reserved', align: 'right', width: 90, render: qty, exportNumFmt: '#,##0' },
    {
      title: 'Tersedia',
      dataIndex: 'available',
      align: 'right',
      width: 100,
      sorter: (a, b) => a.available - b.available,
      exportNumFmt: '#,##0',
      render: (v, r) => {
        const l = stockLevel(r);
        if (l === 'ok') return <span className="font-medium tabular-nums">{qty(v)}</span>;
        return <span className={`inline-block rounded px-1.5 font-semibold tabular-nums ${l === 'out' ? 'bg-danger/10 text-danger-strong dark:text-danger-light' : 'bg-warning/20 text-ink dark:text-ink-dark'}`}>{qty(v)}</span>;
      },
    },
    { title: 'Min.', dataIndex: 'min', align: 'right', width: 70, render: qty, exportNumFmt: '#,##0' },
    {
      title: 'Status',
      key: 'level',
      width: 150,
      exportValue: (r) => LEVELS[stockLevel(r)].label,
      render: (_, r) => <Tag color={LEVELS[stockLevel(r)].color}>{LEVELS[stockLevel(r)].label}</Tag>,
    },
    { title: 'Mutasi terakhir', dataIndex: 'lastMove', width: 130, render: formatDate, hidden: true, exportValue: (r) => formatDate(r.lastMove) },
  ];

  return (
    <ConfigProvider locale={idID}>
      <Shell app={WH_APP} menu={WH_MENU} user={WH_USER} notifications={WH_NOTIFICATIONS} active="wh-stock" title="Stok barang" breadcrumb={[{ title: 'Gudang', href: '#' }, { title: 'Stok barang' }]}>
        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<BoxesIcon />} color="primary" title="Jumlah SKU" value={inLocation.length} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<WalletIcon />} color="info" title="Nilai persediaan" value={(value / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} prefix="Rp" suffix="jt" />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<TriangleAlertIcon />} color="warning" title="Di bawah minimum" value={lowCount} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<CircleSlashIcon />} color="danger" title="Habis" value={outCount} />
            </Card>
          </Col>
        </Row>

        <Card>
          <div className="flex flex-wrap items-center gap-3">
            <TreeSelect
              treeData={LOCATION_TREE}
              value={location}
              onChange={setLocation}
              treeDefaultExpandAll
              allowClear
              showSearch
              placeholder="Semua gudang & rak"
              aria-label="Lokasi: gudang atau rak"
              className="w-full sm:w-64"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              prefix={<SearchIcon />}
              allowClear
              placeholder="Cari kode atau nama barang"
              aria-label="Cari kode atau nama barang"
              className="w-full sm:w-64"
            />
            <Radio.Group optionType="button" value={level} onChange={(e) => setLevel(e.target.value)} options={LEVEL_FILTERS} aria-label="Tingkat stok" />
            <Button className="sm:ml-auto" icon={<ArrowLeftRightIcon />} onClick={() => message.info('Buka form transfer gudang')}>
              Transfer
            </Button>
          </div>

          <Table
            className="mt-4"
            rowKey="key"
            dataSource={shown}
            columns={columns}
            rowClassName={(r) => ROW_TINT[stockLevel(r)]}
            pagination={{ pageSize: 10, showTotal: (t) => `${t} barang` }}
            scroll={{ x: 'max-content' }}
            size="middle"
            columnChooser
            exportable={{ filename: 'stok-barang', formats: ['csv', 'xlsx'] }}
            locale={{ emptyText: 'Tidak ada barang yang cocok' }}
          />
        </Card>

        <Drawer
          open={!!open}
          onClose={() => setOpen(null)}
          title={open ? `${open.code} · ${open.name}` : ''}
          width={420}
          footer={
            <div className="flex flex-wrap justify-end gap-2">
              <Button icon={<ArrowLeftRightIcon />} onClick={() => message.info(`Transfer ${open?.code}`)}>
                Buat transfer
              </Button>
              <Button type="primary" icon={<PrinterIcon />} onClick={() => message.success(`Label ${open?.code} dikirim ke printer`)}>
                Cetak label
              </Button>
            </div>
          }
        >
          {open && (
            <div className="grid gap-5">
              {/* the label is always black on white, also in dark mode, so scanners can read it */}
              <div className="overflow-hidden rounded-xl border border-black/15 bg-white text-neutral-900">
                <div className="flex items-center gap-4 p-4">
                  <QRCode value={`https://gudang.example.com/barang/${open.code}`} size={96} bordered={false} margin={0} />
                  <dl className="grid min-w-0 flex-1 grid-cols-[auto_1fr] content-start gap-x-3 gap-y-1 text-xs">
                    <dt className="text-neutral-600">Barang</dt>
                    <dd className="truncate font-medium">{open.name}</dd>
                    <dt className="text-neutral-600">Gudang</dt>
                    <dd className="truncate">{warehouseName(open.warehouse)}</dd>
                    <dt className="text-neutral-600">Bin</dt>
                    <dd>{open.bin}</dd>
                    <dt className="text-neutral-600">Satuan</dt>
                    <dd>{open.unit}</dd>
                  </dl>
                </div>
                <div className="flex justify-center border-t border-dashed border-black/15 px-4 py-3">
                  <Barcode value={open.code} height={40} barWidth={1.6} fontSize={12} margin={6} />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  ['Stok fisik', open.onHand],
                  ['Dipesan', open.reserved],
                  ['Tersedia', open.available],
                ].map(([label, v]) => (
                  <div key={label} className="rounded-lg border border-line px-2 py-3 dark:border-line-dark">
                    <div className="text-xs text-ink/65 dark:text-ink-dark/65">{label}</div>
                    <div className="mt-1 text-lg font-semibold tabular-nums">{qty(v)}</div>
                  </div>
                ))}
              </div>

              <Descriptions
                column={1}
                size="small"
                items={[
                  { label: 'Kategori', children: open.category },
                  { label: 'Status', children: <Tag color={LEVELS[stockLevel(open)].color}>{LEVELS[stockLevel(open)].label}</Tag> },
                  { label: 'Stok minimum', children: `${qty(open.min)} ${open.unit}` },
                  { label: 'Harga pokok', children: `${rupiah(open.cost)} / ${open.unit}` },
                  { label: 'Nilai stok', children: rupiah(open.onHand * open.cost) },
                ]}
              />

              <div>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                  <PackageSearchIcon className="size-4" aria-hidden="true" />
                  Mutasi terakhir
                </h3>
                <Timeline items={movementsOf(open)} />
              </div>
            </div>
          )}
        </Drawer>
      </Shell>
    </ConfigProvider>
  );
}
