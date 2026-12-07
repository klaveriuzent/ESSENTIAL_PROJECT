/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian kotak konfirmasi (root, arrow, body, icon, title, description, buttons); className / style mengenai kotaknya. okButtonProps / cancelButtonProps meneruskan props ke tombol, icon={null} menyembunyikan ikon, showCancel={false} menyembunyikan tombol batal, dan arrow={false} menyembunyikan panah.
 * description.en: classNames and styles style the parts of the confirmation box (root, arrow, body, icon, title, description, buttons); className / style reach the box. okButtonProps / cancelButtonProps pass props to the buttons, icon={null} hides the icon, showCancel={false} hides the cancel button, and arrow={false} hides the arrow.
 */
import { Button, Popconfirm, Space } from '@/components';

export default function Demo() {
  return (
    <Space wrap>
      <Popconfirm
        title="Hapus baris kursi kantor?"
        description="Baris ini akan hilang dari PR."
        okText="Hapus"
        cancelText="Batal"
        okButtonProps={{ danger: true }}
        classNames={{ icon: 'rounded-full', buttons: 'justify-start border-t-0 pt-0' }}
      >
        <Button danger>Hapus baris</Button>
      </Popconfirm>
      <Popconfirm
        title="Kirim ulang email ke vendor?"
        icon={null}
        showCancel={false}
        arrow={false}
        okText="Kirim"
        classNames={{ title: 'text-primary' }}
        styles={{ body: { padding: 10 } }}
      >
        <Button>Tanpa ikon dan batal</Button>
      </Popconfirm>
    </Space>
  );
}
