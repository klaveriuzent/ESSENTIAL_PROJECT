/**
 * title: Belang dan header bersih
 * title.en: Striped rows and clean header
 * description: striped memberi warna selang-seling pada baris agar tabel panjang mudah diikuti dengan mata. variant="clean" (bawaan) membuat header tanpa latar, dengan judul kolom kecil kapital yang redup dan garis bawah yang lebih tegas; variant="filled" memberi header berlatar abu dengan judul biasa. Keduanya bisa digabung dengan size, bordered, atau kolom fixed.
 * description.en: striped shades every other row so long tables are easier to follow. variant="clean" (the default) gives the header no fill, small muted uppercase titles, and a firmer line under them; variant="filled" gives a grey header with regular titles. Both combine with size, bordered, or fixed columns.
 * control: striped = boolean on
 * control: variant = clean* | filled
 * control: size = large | middle* | small
 */
import { Table, Tag } from '@/components';
import { formatDate, formatRupiah, orders } from './_data.js';

const STATUS_COLORS = { Approved: 'success', Pending: 'warning', Rejected: 'error', Draft: 'default' };

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber' },
  { title: 'Vendor', dataIndex: 'vendor' },
  { title: 'Date', dataIndex: 'date', render: formatDate },
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah },
  { title: 'Status', dataIndex: 'status', render: (s) => <Tag variant="dot" color={STATUS_COLORS[s]}>{s}</Tag> },
];

export default function Demo({ striped = true, variant = 'clean', size = 'middle' }) {
  return <Table dataSource={orders} columns={columns} striped={striped} variant={variant} size={size} pagination={{ pageSize: 6 }} scroll={{ x: 'max-content' }} />;
}
