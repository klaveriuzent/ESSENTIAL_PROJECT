/**
 * title: Di dalam tabel
 * title.en: Inside a table
 * description: Pola yang sering dipakai: tombol hapus di setiap baris dengan Popconfirm, dan Tooltip untuk tombol ikon. placement="left" supaya tidak menutupi baris lain.
 * description.en: A common pattern: a delete button on every row with a Popconfirm, and Tooltips for the icon buttons. placement="left" keeps it from covering other rows.
 */
import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Button, Popconfirm, Table, Tooltip } from '@/components';

const initial = [
  { key: 1, po: 'PO-2026-0001', vendor: 'CV Maju Bersama' },
  { key: 2, po: 'PO-2026-0002', vendor: 'PT Teknik Utama' },
  { key: 3, po: 'PO-2026-0003', vendor: 'PT Global Supply' },
];

export default function Demo() {
  const [rows, setRows] = useState(initial);

  const columns = [
    { title: 'PO Number', dataIndex: 'po' },
    { title: 'Vendor', dataIndex: 'vendor' },
    {
      title: 'Actions',
      key: 'actions',
      align: 'right',
      width: 120,
      render: (_, record) => (
        <div className="flex justify-end gap-1">
          <Tooltip title="Edit">
            <Button type="text" size="small" icon={<Pencil />} aria-label="Edit" />
          </Tooltip>
          <Popconfirm
            title={`Delete ${record.po}?`}
            okText="Delete"
            okButtonProps={{ danger: true }}
            placement="left"
            onConfirm={() => setRows((list) => list.filter((r) => r.key !== record.key))}
          >
            <Tooltip title="Delete">
              <Button type="text" size="small" danger icon={<Trash2 />} aria-label="Delete" />
            </Tooltip>
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <>
      <Table dataSource={rows} columns={columns} pagination={false} size="middle" />
      {rows.length < initial.length && (
        <Button type="link" size="small" className="mt-2" onClick={() => setRows(initial)}>
          Restore rows
        </Button>
      )}
    </>
  );
}
