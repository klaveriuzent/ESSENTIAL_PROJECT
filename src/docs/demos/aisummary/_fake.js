// A stand-in for your own AI endpoint: streams a prepared text word by word and honours Stop.
export async function* fakeStream(text, signal, delay = 35) {
  const words = text.split(/(\s+)/);
  for (const w of words) {
    if (signal?.aborted) throw Object.assign(new Error('aborted'), { name: 'AbortError' });
    await new Promise((r) => setTimeout(r, w.trim() ? delay : 0));
    yield w;
  }
}

export const PO_SUMMARY = `## Inti
PO **PO-2026-000123** ke **PT Alfa Komputer** untuk 3 jenis perangkat kantor, total **Rp 166.000.000** (termasuk PPN 11%).

## Yang perlu diperhatikan
- Harga Perangkat A **Rp 12.450.000/unit**, 4% di atas harga kontrak terakhir.
- Pengiriman **15 Januari 2027**, melewati batas tutup buku Desember.
- Termin pembayaran 30 hari, sesuai kebijakan.

## Saran
1. Minta vendor menyamakan harga Perangkat A dengan kontrak.
2. Pastikan budget Januari cost center CC-101-20 cukup.`;
