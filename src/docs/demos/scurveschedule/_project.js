// The warehouse project shared by the SCurveSchedule demos: work items with weekly progress up to week 14.
// week n of the project, which starts on Saturday 9 January 2027
export const day = (n, plus = 0) => new Date(Date.UTC(2027, 0, 9 + (n - 1) * 7 + plus)).toISOString().slice(0, 10);
const weeks = (weight, from, to, progress) => ({ weight, start: day(from), end: day(to, 6), progress });
// progress: % of the item done at the end of each week, from the weekly reports (up to week 14)
const zeros = (n) => Array(n).fill(0);

export const items = [
  {
    name: 'Pekerjaan persiapan',
    children: [
      { name: 'Mobilisasi & demobilisasi', ...weeks(1.5, 1, 2, [50, 100]) },
      { name: 'Pembersihan lahan', ...weeks(1, 1, 3, [30, 70, 100]) },
      { name: 'Direksi keet & gudang material', ...weeks(0.5, 2, 3, [0, 40, 100]) },
    ],
  },
  {
    name: 'Pekerjaan tanah',
    children: [
      { name: 'Galian tanah', ...weeks(4, 3, 6, [0, 0, 20, 45, 70, 95, 100]) },
      { name: 'Urugan & pemadatan', ...weeks(6, 4, 11, [0, 0, 0, 10, 25, 40, 55, 65, 65, 65, 80, 90, 100]) },
    ],
  },
  {
    name: 'Pekerjaan struktur',
    children: [
      {
        name: 'Struktur bawah',
        children: [
          { name: 'Tiang pancang', ...weeks(12, 5, 12, [...zeros(4), 10, 22, 35, 45, 45, 45, 58, 70, 82, 92]) },
          { name: 'Pile cap & sloof', ...weeks(6, 10, 14, [...zeros(10), 10, 25, 40, 55]) },
        ],
      },
      {
        name: 'Struktur atas',
        children: [
          { name: 'Kolom & balok', ...weeks(14, 13, 19, [...zeros(12), 8, 18]) },
          { name: 'Pelat lantai', ...weeks(8, 16, 21) },
          { name: 'Rangka atap baja', ...weeks(10, 18, 24) },
        ],
      },
    ],
  },
  {
    name: 'Pekerjaan arsitektur',
    children: [
      { name: 'Pasangan dinding bata', ...weeks(7, 20, 25) },
      { name: 'Plester & acian', ...weeks(5, 22, 27) },
      { name: 'Kusen, pintu & jendela', ...weeks(3, 24, 27) },
      { name: 'Lantai keramik', ...weeks(4, 25, 29) },
      { name: 'Pengecatan', ...weeks(3, 26, 29) },
    ],
  },
  {
    name: 'Pekerjaan MEP',
    children: [
      { name: 'Instalasi listrik', ...weeks(6, 21, 28) },
      { name: 'Instalasi air bersih & kotor', ...weeks(4, 22, 28) },
      { name: 'Proteksi kebakaran', ...weeks(3, 26, 30) },
    ],
  },
  { name: 'Testing & commissioning', ...weeks(2, 30, 31) },
];
export const options = { holidays: [{ start: '2027-03-06', end: '2027-03-19', label: 'Libur Lebaran' }] };

// the contract plan before the addendum: the work from week 5 on was one week earlier
const shift = (date) => new Date(Date.parse(date) - 7 * 864e5).toISOString().slice(0, 10);
const original = (list) =>
  list.map(({ progress: _progress, ...x }) =>
    x.children ? { ...x, children: original(x.children) } : x.start >= day(5) ? { ...x, start: shift(x.start), end: shift(x.end) } : x
  );
export const baseline = original(items);
// payment stages on the curve scale, and a day to watch
export const milestones = [
  { label: 'Termin 1', value: 25 },
  { label: 'Termin 2', value: 50 },
  { label: 'Termin 3', value: 75 },
  { label: 'Tutup atap', date: day(24, 6) },
];
// the report date: the last day of week 14
export const today = day(14, 6);
