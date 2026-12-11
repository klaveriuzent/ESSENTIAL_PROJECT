/**
 * title: Draft otomatis
 * title.en: Automatic draft
 * description: draft="pr-baru" menyimpan isian ke browser sebentar setelah pengguna berhenti mengetik. Bila halaman ditutup lalu dibuka lagi (coba isi, lalu tekan Reload di atas), pemberitahuan menawarkan untuk melanjutkan atau membuang draft. Draft terhapus setelah submit berhasil atau Reset. Form.DraftStatus menampilkan kapan draft terakhir disimpan. exclude untuk field yang tidak boleh disimpan.
 * description.en: draft="pr-baru" keeps the values in the browser a short while after typing stops. When the page is closed and opened again (fill something in, then press Reload above), a notice offers to continue or discard the draft. The draft is cleared after a successful submit or Reset. Form.DraftStatus shows when the draft was last saved. exclude lists fields that must never be saved.
 */
import { Button, DatePicker, Flex, Form, Input, InputNumber, message } from '@/components';

export default function Demo() {
  return (
    <Form
      layout="vertical"
      className="max-w-lg"
      draft={{ key: 'docs-demo-pr-baru', exclude: ['pin'] }}
      onFinish={(values) => message.success(`PR untuk ${values.item} diajukan`)}
    >
      <Form.Item label="Nama barang" name="item" rules={[{ required: true }]}>
        <Input placeholder="mis. Pompa air 5 HP" />
      </Form.Item>
      <Form.Item label="Jumlah" name="qty" rules={[{ required: true }]}>
        <InputNumber min={1} className="w-40" />
      </Form.Item>
      <Form.Item label="Dibutuhkan tanggal" name="needed">
        <DatePicker />
      </Form.Item>
      <Form.Item label="Alasan" name="reason">
        <Input.TextArea rows={3} />
      </Form.Item>
      <Form.Item label="PIN persetujuan (tidak disimpan)" name="pin">
        <Input.Password />
      </Form.Item>
      <Flex align="center" gap="small" wrap>
        <Button type="primary" htmlType="submit">
          Ajukan
        </Button>
        <Button htmlType="reset">Reset</Button>
        <Form.DraftStatus className="ms-auto" />
      </Flex>
    </Form>
  );
}
