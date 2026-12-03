/**
 * title: Gaya kolom dan kartu
 * title.en: Column and card styles
 * description: Gaya kolom dan gaya kartu dipilih terpisah. variant (kolom): filled = jalur abu, outlined = kolom putih bergaris tepi, colored = warna kolom (columns[].color) sebagai strip di atas + latar lembut, minimal = tanpa kotak, garis warna di bawah judul. cardVariant (kartu): elevated = putih dengan bayangan, outlined = garis tipis tanpa bayangan, filled = abu lembut, accent = strip tebal berwarna (warna item, atau warna kolomnya). Tanpa itemRender kartu langsung menampilkan field bawaan: tags, title, description, assignees, due (merah bila lewat), progress, dan cover. size="small" merapatkan papan; collapsible menambah tombol untuk melipat kolom.
 * description.en: The column style and the card style are chosen apart. variant (columns): filled = grey track, outlined = white column with a border, colored = the column color (columns[].color) as a top strip + soft tint, minimal = no box, a colored line under the title. cardVariant (cards): elevated = white with a shadow, outlined = a thin line, no shadow, filled = soft grey, accent = a thick colored stripe (the item's color, or its column's). Without itemRender a card shows the built-in fields straight away: tags, title, description, assignees, due (red when past), progress, and cover. size="small" tightens the board; collapsible adds a button that folds a column.
 * control: variant = filled | outlined | colored* | minimal
 * control: cardVariant = elevated* | outlined | filled | accent
 * control: size = default* | small
 * control: collapsible = boolean
 */
import { KanbanBoard } from '@/components';

const columns = [
  { key: 'todo', title: 'To quote', color: 'secondary' },
  { key: 'waiting', title: 'Waiting vendor', color: 'warning' },
  { key: 'compare', title: 'Comparing', color: 'info' },
  { key: 'done', title: 'Vendor chosen', color: 'success' },
];

const items = [
  {
    key: 'RFQ-31',
    column: 'todo',
    title: 'Safety helmets, 40 pcs',
    description: 'Line 2 needs them before the audit.',
    tags: [{ label: 'Urgent', color: 'error' }, 'Safety'],
    assignees: ['Rina Wati'],
    due: '2026-12-01',
  },
  { key: 'RFQ-32', column: 'todo', title: 'Office chairs, 12 pcs', tags: ['Office'], assignees: ['Budi Santoso'], due: '2026-12-20' },
  {
    key: 'RFQ-28',
    column: 'waiting',
    title: 'Hydraulic oil 68, 4 drums',
    tags: [{ label: 'Maintenance', color: 'processing' }],
    assignees: ['Andi Pratama', 'Sari Dewi'],
    progress: 50,
    cover: 'warning',
  },
  { key: 'RFQ-29', column: 'waiting', title: 'Cable tray 2 m, 25 pcs', assignees: ['Sari Dewi'], due: '2026-12-10', progress: 20 },
  {
    key: 'RFQ-25',
    column: 'compare',
    title: 'Steel pipe 3/4", 60 m',
    description: '3 quotations in, cheapest is PT Global Supply.',
    tags: ['Project X'],
    assignees: ['Andi Pratama', 'Rina Wati', 'Budi Santoso', 'Sari Dewi'],
    progress: 80,
  },
  { key: 'RFQ-21', column: 'done', title: 'Work gloves, 80 pairs', tags: [{ label: 'Done', color: 'success' }], progress: 100, color: 'success' },
];

export default function Demo({ variant = 'colored', cardVariant = 'elevated', size = 'default', collapsible = false }) {
  return <KanbanBoard columns={columns} defaultItems={items} variant={variant} cardVariant={cardVariant} size={size} collapsible={collapsible} />;
}
