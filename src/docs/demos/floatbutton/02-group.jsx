/**
 * title: Grup
 * title.en: Group
 * description: FloatButton.Group mengumpulkan beberapa tombol. Dengan trigger="click" atau "hover", tombol utama membuka daftar ke arah placement (top, bottom, left, right) dan ikonnya berganti jadi ×; klik di luar atau Esc menutupnya. Tanpa trigger, tombolnya selalu tampil; shape="square" menyatukannya dalam satu strip.
 * description.en: FloatButton.Group gathers several buttons. With trigger="click" or "hover", the main button opens the list toward placement (top, bottom, left, right) and its icon turns into ×; clicking outside or Esc closes it. Without a trigger the buttons are always shown; shape="square" joins them into one strip.
 * control: trigger = click | hover
 */
import { FileTextIcon, FloatButton, MessageSquareIcon, PrinterIcon, DownloadIcon, PlusIcon, SearchIcon, InfoIcon } from '@/components';
import { FakePage } from './_page.jsx';

export default function Demo({ trigger = 'click' }) {
  return (
    <FakePage className="h-80">
      <FloatButton.Group key={trigger} position="absolute" style={{ right: 24, bottom: 24 }} trigger={trigger} type="primary" icon={<PlusIcon />} tooltip="Aksi cepat">
        <FloatButton icon={<FileTextIcon />} tooltip="PR baru" />
        <FloatButton icon={<SearchIcon />} tooltip="Cari dokumen" />
        <FloatButton icon={<MessageSquareIcon />} tooltip="Tanya purchasing" />
      </FloatButton.Group>

      <FloatButton.Group key={`${trigger}-left`} position="absolute" style={{ right: 84, bottom: 24 }} trigger={trigger} placement="left" icon={<DownloadIcon />} tooltip="Ekspor">
        <FloatButton icon={<PrinterIcon />} tooltip="Cetak" />
        <FloatButton icon={<FileTextIcon />} tooltip="PDF" />
      </FloatButton.Group>

      <FloatButton.Group position="absolute" style={{ left: 24, bottom: 24 }} shape="square" placement="right">
        <FloatButton icon={<InfoIcon />} description="Info" />
        <FloatButton icon={<MessageSquareIcon />} description="Chat" badge={{ count: 2 }} />
        <FloatButton icon={<PrinterIcon />} description="Cetak" />
      </FloatButton.Group>
    </FakePage>
  );
}
