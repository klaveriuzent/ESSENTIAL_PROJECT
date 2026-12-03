/**
 * title: Posisi dan tombol aksi
 * title.en: Placement and actions
 * description: placement memilih pojok layar (topLeft, top, topRight, bottomLeft, bottom, bottomRight). btn menaruh tombol di bawah isi; pakai key untuk menutup notifikasi itu dari tombolnya.
 * description.en: placement picks the screen corner (topLeft, top, topRight, bottomLeft, bottom, bottomRight). btn puts buttons below the content; use a key to close that notification from its button.
 */
import { Bell } from 'lucide-react';
import { Button, notification } from '@/components';

const placements = ['topLeft', 'top', 'topRight', 'bottomLeft', 'bottom', 'bottomRight'];

export default function Demo() {
  const openApproval = () => {
    const key = `approval-${Date.now()}`;
    notification.open({
      key,
      icon: <Bell className="text-primary dark:text-primary-light" />,
      message: 'Approval needed',
      description: 'PR-2026-0153 (Safety Helmet, 40 pcs) is waiting for your approval.',
      duration: 0,
      btn: (
        <>
          <Button size="small" onClick={() => notification.destroy(key)}>
            Later
          </Button>
          <Button
            size="small"
            type="primary"
            onClick={() => {
              notification.destroy(key);
              notification.success({ message: 'PR-2026-0153 approved' });
            }}
          >
            Approve
          </Button>
        </>
      ),
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {placements.map((placement) => (
          <Button key={placement} onClick={() => notification.info({ placement, message: placement, description: 'Notification position.' })}>
            {placement}
          </Button>
        ))}
      </div>
      <Button type="primary" onClick={openApproval}>
        With actions
      </Button>
    </div>
  );
}
