/**
 * title: Bahasa & format angka
 * title.en: Language & number format
 * description: locale mengganti teks semua komponen di dalamnya sekaligus: tombol, placeholder, pesan validasi Form, nama bulan, dan teks untuk pembaca layar. idID juga mengatur format angka lewat global (Rp, titik ribuan, koma desimal); enUS hanya mengganti teks, jadi uang tetap dalam rupiah. Coba kirim form kosong untuk melihat pesan validasinya.
 * description.en: locale changes the texts of every component inside at once: buttons, placeholders, Form validation messages, month names, and screen reader texts. idID also sets the number format through global (Rp, dot thousands, comma decimals); enUS only changes the texts, so money stays in rupiah. Submit the empty form to see its validation messages.
 * control: lang = id | en
 */
import { Button, ConfigProvider, CurrencyInput, DatePicker, Empty, Form, Input, Pagination, Select, Statistic, enUS, idID } from '@/components';

export default function Demo({ lang = 'id' }) {
  return (
    <ConfigProvider locale={lang === 'id' ? idID : enUS}>
      <div className="mx-auto grid max-w-2xl gap-6">
        <Form layout="vertical" onFinish={() => {}}>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item name="title" label={lang === 'id' ? 'Judul pengajuan' : 'Request title'} rules={[{ required: true }, { min: 5 }]}>
              <Input />
            </Form.Item>
            <Form.Item name="email" label="Email" rules={[{ required: true }, { type: 'email' }]}>
              <Input />
            </Form.Item>
            <Form.Item name="date" label={lang === 'id' ? 'Tanggal butuh' : 'Needed by'} rules={[{ required: true }]}>
              <DatePicker />
            </Form.Item>
            <Form.Item name="amount" label={lang === 'id' ? 'Nilai' : 'Amount'}>
              <CurrencyInput />
            </Form.Item>
          </div>
          <Button type="primary" htmlType="submit">
            {lang === 'id' ? 'Kirim' : 'Submit'}
          </Button>
        </Form>

        <div className="grid items-start gap-4 sm:grid-cols-2">
          <Statistic title={lang === 'id' ? 'Total PO' : 'PO total'} value={1250000.5} precision={2} prefix="Rp" />
          <Select placeholder={lang === 'id' ? 'Pilih vendor' : 'Choose a vendor'} options={[]} showSearch aria-label="Vendor" />
        </div>
        <Pagination total={240} showSizeChanger />
        <Empty />
      </div>
    </ConfigProvider>
  );
}
