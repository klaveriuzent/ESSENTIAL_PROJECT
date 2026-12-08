/**
 * title: Master barang
 * title.en: Item master
 * description: Halaman master data siap salin (contoh: barang): pencarian, filter kategori, dan pilihan status Aktif / Nonaktif / Semua dengan jumlahnya, lalu Table dengan status aktif, tanggal dan pengubah terakhir, ekspor Excel, dan menu aksi per baris. Tambah dan ubah memakai Form di Drawer dengan validasi (kode wajib berformat BRG-1234 dan belum dipakai, nama tidak boleh dobel, harga lewat CurrencyInput); kode terkunci saat mengubah. Nonaktifkan dan aktifkan lagi meminta konfirmasi Modal.confirm; barang nonaktif tetap tersimpan untuk dokumen lama. Impor dari Excel membuka ImportWizard di Modal: petakan kolom, perbaiki baris bermasalah (kode dobel atau sudah ada di master, kategori salah), lalu impor baris yang benar. Bingkai aplikasi memakai templates-shared/_shell.jsx dengan menu dari templates-common-shared/_menu.jsx.
 * description.en: A ready-to-copy master data page (example: items): search, a category filter, and an Active / Inactive / All choice with counts, then a Table with the active status, the last change date and who made it, Excel export, and an action menu per row. Add and edit use a Form in a Drawer with validation (the code is required, shaped BRG-1234 and not taken yet, names cannot repeat, the price goes through CurrencyInput); the code is locked when editing. Deactivating and activating again ask for a Modal.confirm; inactive items stay stored for old documents. Import from Excel opens ImportWizard in a Modal: map the columns, fix rows with problems (a repeated code or one already in the master, a wrong category), then import the correct rows. The app frame uses templates-shared/_shell.jsx with the menu from templates-common-shared/_menu.jsx.
 * iframe: 860
 */
import { useMemo, useState } from 'react';
import {
  Avatar,
  Button,
  Card,
  ConfigProvider,
  CopyIcon,
  CurrencyInput,
  DownloadIcon,
  Drawer,
  Dropdown,
  EllipsisIcon,
  FileSpreadsheetIcon,
  Form,
  ImportWizard,
  Input,
  InputNumber,
  Modal,
  PencilIcon,
  PlusIcon,
  PowerIcon,
  Radio,
  SearchIcon,
  Select,
  Switch,
  Table,
  Tag,
  downloadBytes,
  idID,
  initialsOf,
  message,
  writeXlsx,
} from '@/components';
import { CommonShell, COMMON_USER } from '../templates-common-shared/_menu.jsx';
import { CATEGORIES, ITEMS, NOW, UNITS, formatDate, qty, rupiah } from '../templates-common-shared/_data.js';

const option = (v) => ({ label: v, value: v });
const CODE_PATTERN = /^BRG-\d{4}$/;
const nextCode = (rows) => `BRG-${Math.max(1000, ...rows.map((r) => Number(r.code.slice(4)) || 0)) + 1}`;

/** A sample file to try the import with: a title row, other header names, and a few rows with problems. */
function sampleRows() {
  return [
    ['Daftar barang baru — tim pengadaan, Desember 2026'],
    [],
    ['Kode Barang', 'Nama', 'Kategori', 'Satuan', 'Harga (Rp)', 'Min. stok'],
    ['BRG-1101', 'Amplop cokelat folio', 'ATK', 'Box', 45000, 10],
    ['BRG-1102', 'Gunting kertas', 'ATK', 'Pcs', 15500, 20],
    ['BRG-1103', 'Masker kain', 'Alat keselamatan', 'Box', 60000, 15],
    ['BRG-1101', 'Amplop putih', 'ATK', 'Box', 38000, 10],
    ['BRG-1001', 'Kertas HVS A4 70 g', 'ATK', 'Rim', 48000, 50],
    ['BRG-1104', 'Obeng set', 'Perkakas', 'Set', 120000, 5],
    ['BRG-1105', 'Kabel data USB-C', 'Elektronik', 'Pcs', 'tiga puluh ribu', 10],
  ];
}

/** Add / edit form in a Drawer. The code stays locked when editing. */
function ItemDrawer({ editing, rows, onClose, onSave }) {
  const [form] = Form.useForm();
  const isNew = editing?.mode === 'add';
  const item = editing?.item;
  const others = rows.filter((r) => r.code !== item?.code);

  return (
    <Drawer
      open={!!editing}
      onClose={onClose}
      title={isNew ? 'Tambah barang' : `Ubah ${item?.code ?? ''}`}
      width={460}
      destroyOnHidden
      footer={
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Batal</Button>
          <Button type="primary" onClick={() => form.submit()}>
            {isNew ? 'Simpan barang' : 'Simpan perubahan'}
          </Button>
        </div>
      }
    >
      {editing && (
        <Form
          form={form}
          layout="vertical"
          initialValues={item ?? { code: nextCode(rows), unit: 'Pcs', minStock: 0, active: true }}
          onFinish={(values) => onSave({ ...item, ...values, name: values.name.trim() }, isNew)}
        >
          <Form.Item
            name="code"
            label="Kode barang"
            extra={isNew ? 'Format BRG-1234. Kode tidak bisa diubah setelah disimpan.' : 'Kode tidak bisa diubah karena sudah dipakai di dokumen.'}
            rules={[
              { required: true, message: 'Kode wajib diisi' },
              { pattern: CODE_PATTERN, message: 'Gunakan format BRG-1234' },
              { validator: (_, v) => (isNew && rows.some((r) => r.code === v) ? Promise.reject(new Error('Kode ini sudah dipakai')) : Promise.resolve()) },
            ]}
          >
            <Input disabled={!isNew} maxLength={8} />
          </Form.Item>
          <Form.Item
            name="name"
            label="Nama barang"
            rules={[
              { required: true, whitespace: true, message: 'Nama wajib diisi' },
              { min: 3, message: 'Minimal 3 huruf' },
              { validator: (_, v) => (v && others.some((r) => r.name.toLowerCase() === v.trim().toLowerCase()) ? Promise.reject(new Error('Nama ini sudah ada di master')) : Promise.resolve()) },
            ]}
          >
            <Input maxLength={80} placeholder="mis. Kertas HVS A4 80 g" />
          </Form.Item>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item name="category" label="Kategori" rules={[{ required: true, message: 'Pilih kategori' }]}>
              <Select options={CATEGORIES.map(option)} placeholder="Pilih kategori" />
            </Form.Item>
            <Form.Item name="unit" label="Satuan" rules={[{ required: true, message: 'Pilih satuan' }]}>
              <Select options={UNITS.map(option)} />
            </Form.Item>
            <Form.Item name="price" label="Harga standar" rules={[{ required: true, message: 'Isi harga standar' }, { type: 'number', min: 1, message: 'Harga harus lebih dari 0' }]}>
              <CurrencyInput min={0} placeholder="0" />
            </Form.Item>
            <Form.Item name="minStock" label="Stok minimum" rules={[{ required: true, message: 'Isi stok minimum' }]}>
              <InputNumber min={0} max={100000} className="w-full" />
            </Form.Item>
          </div>
          <Form.Item name="description" label="Keterangan">
            <Input.TextArea rows={3} maxLength={200} showCount placeholder="Spesifikasi singkat, merek tidak perlu" />
          </Form.Item>
          <Form.Item name="active" label="Status" valuePropName="checked" extra="Barang nonaktif tidak bisa dipilih di PR baru, tetapi tetap ada di dokumen lama.">
            <Switch checkedChildren="Aktif" unCheckedChildren="Nonaktif" />
          </Form.Item>
        </Form>
      )}
    </Drawer>
  );
}

export default function Demo() {
  const [rows, setRows] = useState(ITEMS);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState();
  const [status, setStatus] = useState('active');
  const [editing, setEditing] = useState(null); // { mode: 'add' | 'edit', item? }
  const [importing, setImporting] = useState(false);

  const matching = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => (!category || r.category === category) && (!q || r.code.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)));
  }, [rows, search, category]);
  const shown = status === 'all' ? matching : matching.filter((r) => r.active === (status === 'active'));
  const count = (s) => (s === 'all' ? matching.length : matching.filter((r) => r.active === (s === 'active')).length);

  const save = (item, isNew) => {
    const stamped = { ...item, key: item.code, updatedAt: NOW, updatedBy: COMMON_USER.name };
    setRows((list) => (isNew ? [stamped, ...list] : list.map((r) => (r.code === item.code ? stamped : r))));
    setEditing(null);
    message.success(isNew ? `${item.code} ditambahkan` : `${item.code} disimpan`);
  };

  const toggleActive = (r) => {
    const deactivate = r.active;
    Modal.confirm({
      title: deactivate ? `Nonaktifkan ${r.name}?` : `Aktifkan lagi ${r.name}?`,
      content: deactivate
        ? 'Barang ini tidak bisa dipilih lagi di PR dan PO baru. Dokumen lama yang memakainya tidak berubah, dan Anda bisa mengaktifkannya lagi kapan saja.'
        : 'Barang ini bisa dipilih lagi di PR dan PO baru.',
      okText: deactivate ? 'Nonaktifkan' : 'Aktifkan',
      cancelText: 'Batal',
      okButtonDanger: deactivate,
      onOk: () => {
        setRows((list) => list.map((x) => (x.code === r.code ? { ...x, active: !deactivate, updatedAt: NOW, updatedBy: COMMON_USER.name } : x)));
        message.success(deactivate ? `${r.code} dinonaktifkan` : `${r.code} aktif lagi`);
      },
    });
  };

  const importFields = [
    {
      key: 'code',
      title: 'Kode barang',
      required: true,
      unique: true,
      width: 110,
      synonyms: ['kode', 'kode barang', 'item code', 'sku'],
      validate: (v) => (!CODE_PATTERN.test(v) ? 'Format BRG-1234' : rows.some((r) => r.code === v) ? 'Kode sudah ada di master' : null),
    },
    { key: 'name', title: 'Nama barang', required: true, width: 200, synonyms: ['nama', 'item name', 'deskripsi'] },
    { key: 'category', title: 'Kategori', type: 'select', required: true, width: 150, options: CATEGORIES, synonyms: ['category', 'jenis'] },
    { key: 'unit', title: 'Satuan', type: 'select', required: true, width: 90, options: UNITS, synonyms: ['unit', 'uom'] },
    { key: 'price', title: 'Harga standar', type: 'currency', required: true, min: 1, width: 140, synonyms: ['harga', 'harga (rp)', 'price'] },
    { key: 'minStock', title: 'Stok minimum', type: 'number', min: 0, width: 110, synonyms: ['min. stok', 'min stok', 'minimum'] },
  ];

  const columns = [
    {
      title: 'Kode',
      dataIndex: 'code',
      width: 110,
      sorter: (a, b) => a.code.localeCompare(b.code),
      render: (v, r) => (
        <button type="button" onClick={() => setEditing({ mode: 'edit', item: r })} className="cursor-pointer font-medium text-primary hover:underline focus-visible:underline dark:text-primary-light" aria-label={`Ubah ${v} ${r.name}`}>
          {v}
        </button>
      ),
    },
    {
      title: 'Nama barang',
      dataIndex: 'name',
      width: 230,
      sorter: (a, b) => a.name.localeCompare(b.name),
      render: (v, r) => (
        <span className="block min-w-0">
          <span className="block truncate">{v}</span>
          <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{r.category}</span>
        </span>
      ),
    },
    { title: 'Kategori', dataIndex: 'category', hidden: true },
    { title: 'Satuan', dataIndex: 'unit', width: 80 },
    { title: 'Harga standar', dataIndex: 'price', align: 'right', width: 140, sorter: (a, b) => a.price - b.price, render: (v) => <span className="tabular-nums">{rupiah(v)}</span>, exportNumFmt: '#,##0' },
    { title: 'Stok min.', dataIndex: 'minStock', align: 'right', width: 90, render: qty, exportNumFmt: '#,##0' },
    {
      title: 'Status',
      dataIndex: 'active',
      width: 100,
      exportValue: (v) => (v ? 'Aktif' : 'Nonaktif'),
      render: (v) => (
        <Tag variant="dot" color={v ? 'success' : 'default'}>
          {v ? 'Aktif' : 'Nonaktif'}
        </Tag>
      ),
    },
    {
      title: 'Diubah',
      dataIndex: 'updatedAt',
      width: 170,
      sorter: (a, b) => a.updatedAt - b.updatedAt,
      exportValue: (v) => new Date(v),
      render: (v, r) => (
        <span className="flex items-center gap-2">
          <Avatar size={24} variant="gradient">
            {initialsOf(r.updatedBy)}
          </Avatar>
          <span className="min-w-0">
            <span className="block tabular-nums">{formatDate(v)}</span>
            <span className="block truncate text-xs text-ink/65 dark:text-ink-dark/65">{r.updatedBy}</span>
          </span>
        </span>
      ),
    },
    {
      title: <span className="sr-only">Aksi</span>,
      key: 'actions',
      width: 56,
      align: 'center',
      exportable: false,
      render: (_, r) => (
        <Dropdown
          trigger={['click']}
          placement="bottomRight"
          menu={{
            items: [
              { key: 'edit', label: 'Ubah', icon: <PencilIcon /> },
              { key: 'copy', label: 'Duplikat jadi barang baru', icon: <CopyIcon /> },
              { type: 'divider' },
              r.active ? { key: 'toggle', label: 'Nonaktifkan', icon: <PowerIcon />, danger: true } : { key: 'toggle', label: 'Aktifkan lagi', icon: <PowerIcon /> },
            ],
            onClick: ({ key }) => {
              if (key === 'edit') setEditing({ mode: 'edit', item: r });
              if (key === 'copy') setEditing({ mode: 'add', item: { ...r, code: nextCode(rows), name: `${r.name} (salinan)`, active: true } });
              if (key === 'toggle') toggleActive(r);
            },
          }}
        >
          <Button type="text" size="small" icon={<EllipsisIcon />} aria-label={`Aksi untuk ${r.code}`} />
        </Dropdown>
      ),
    },
  ];

  return (
    <ConfigProvider locale={idID}>
      <CommonShell active="master-items" title="Master barang" breadcrumb={[{ title: 'Master data', href: '#' }, { title: 'Barang' }]}>
        <Card>
          <div className="flex flex-wrap items-center gap-3">
            <Input value={search} onChange={(e) => setSearch(e.target.value)} prefix={<SearchIcon />} allowClear placeholder="Cari kode atau nama barang" aria-label="Cari kode atau nama barang" className="w-full sm:w-64" />
            <Select value={category} onChange={setCategory} allowClear placeholder="Semua kategori" aria-label="Kategori" options={CATEGORIES.map(option)} className="w-full sm:w-52" />
            <Radio.Group
              optionType="button"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Status barang"
              options={[
                { label: `Aktif (${count('active')})`, value: 'active' },
                { label: `Nonaktif (${count('inactive')})`, value: 'inactive' },
                { label: `Semua (${count('all')})`, value: 'all' },
              ]}
            />
            <span className="flex w-full flex-wrap gap-2 sm:ml-auto sm:w-auto">
              <Button icon={<FileSpreadsheetIcon />} onClick={() => setImporting(true)}>
                Impor Excel
              </Button>
              <Button type="primary" icon={<PlusIcon />} onClick={() => setEditing({ mode: 'add' })}>
                Tambah barang
              </Button>
            </span>
          </div>

          <Table
            className="mt-4"
            rowKey="code"
            dataSource={shown}
            columns={columns}
            pagination={{ pageSize: 10, showTotal: (t) => `${t} barang` }}
            scroll={{ x: 'max-content' }}
            size="middle"
            exportable={{ filename: 'master-barang', formats: ['xlsx', 'csv'], sheetName: 'Barang', separator: ';' }}
            locale={{ emptyText: 'Tidak ada barang yang cocok' }}
            aria-label="Daftar barang"
          />
        </Card>

        <ItemDrawer editing={editing} rows={rows} onClose={() => setEditing(null)} onSave={save} />

        <Modal open={importing} title="Impor barang dari Excel" width={960} footer={null} onCancel={() => setImporting(false)} destroyOnHidden>
          <ImportWizard
            fields={importFields}
            templateRows={[{ code: 'BRG-2001', name: 'Contoh nama barang', category: 'ATK', unit: 'Pcs', price: 25000, minStock: 10 }]}
            templateName="template-master-barang"
            gridHeight={300}
            onImport={async (list) => {
              // e.g. POST to the server; a short wait stands in for it
              await new Promise((r) => setTimeout(r, 600));
              const added = list.map((r) => ({ ...r, key: r.code, minStock: r.minStock ?? 0, description: '', active: true, updatedAt: NOW, updatedBy: COMMON_USER.name }));
              setRows((current) => [...added, ...current]);
              message.success(`${added.length} barang diimpor`);
            }}
          />
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65">
            Belum punya file? Coba dengan contoh berisi beberapa baris bermasalah:
            <Button size="small" icon={<DownloadIcon />} onClick={async () => downloadBytes(await writeXlsx([{ name: 'Barang', rows: sampleRows() }]), 'contoh-barang.xlsx')}>
              contoh-barang.xlsx
            </Button>
          </div>
        </Modal>
      </CommonShell>
    </ConfigProvider>
  );
}
