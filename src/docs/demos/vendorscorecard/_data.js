// Vendor evaluation data shared by the VendorScorecard demos.
export const CRITERIA = [
  { key: 'quality', label: 'Kualitas barang', weight: 35 },
  { key: 'delivery', label: 'Ketepatan kirim', weight: 30 },
  { key: 'price', label: 'Harga', weight: 20 },
  { key: 'service', label: 'Respons & layanan', weight: 15 },
];

export const VENDORS = [
  {
    key: 'stm',
    name: 'PT Lima Teknik Mandiri',
    description: 'Peralatan operasional · 38 PO tahun ini',
    scores: { quality: 4.6, delivery: 4.1, price: 3.6, service: 4.4 },
    history: [
      { period: 'Q1', score: 74 },
      { period: 'Q2', score: 78.5 },
      { period: 'Q3', score: 80 },
      { period: 'Q4', score: 84.4 },
    ],
  },
  {
    key: 'sk',
    name: 'PT Alfa Komputer',
    description: 'Perangkat IT · 12 PO tahun ini',
    scores: { quality: 4.2, delivery: 4.8, price: 3.9, service: 4.0 },
    history: [
      { period: 'Q1', score: 81 },
      { period: 'Q2', score: 83 },
      { period: 'Q3', score: 85.5 },
      { period: 'Q4', score: 86 },
    ],
  },
  {
    key: 'ajs',
    name: 'CV Foxtrot Safety',
    description: 'APD · 21 PO tahun ini',
    scores: { quality: 3.4, delivery: 2.9, price: 4.7, service: 3.2 },
    history: [
      { period: 'Q1', score: 72 },
      { period: 'Q2', score: 69 },
      { period: 'Q3', score: 66 },
      { period: 'Q4', score: 67.2 },
    ],
  },
  {
    key: 'ms',
    name: 'PT Charlie Stationery',
    description: 'ATK · 9 PO tahun ini',
    scores: { quality: 3.8, delivery: 3.5, price: 4.4, service: 3.9 },
    history: [
      { period: 'Q1', score: 75 },
      { period: 'Q2', score: 77 },
      { period: 'Q3', score: 76 },
      { period: 'Q4', score: 77.7 },
    ],
  },
];

export const LOCALE = {
  score: 'Skor',
  grade: 'Nilai',
  weight: 'Bobot',
  trend: 'Tren',
  vendor: 'Vendor',
  rank: 'Peringkat',
  overall: 'Total',
  notScored: 'Belum dinilai',
  best: 'Terbaik di kriteria ini',
  change: (d, text) => `${d > 0 ? '+' : ''}${text} dari kuartal lalu`,
};
