/**
 * title: Booking ruang rapat & peralatan
 * title.en: Meeting room & equipment booking
 * description: Halaman booking General Affairs siap salin: Scheduler menampilkan jadwal satu minggu per ruang (atau per alat), atau per jam dalam tampilan hari, dengan navigasi, garis "sekarang", dan pemesanan milik sendiri diberi warna. Klik sel atau slot kosong (atau seret beberapa slot) membuka form pemesanan di Drawer dengan ruang, tanggal, dan jam sudah terisi; klik booking membuka detailnya. Form memeriksa bentrok jadwal dan kapasitas saat diisi, menyarankan ruang lain yang kosong di jam itu, peserta lewat TagInput, dan kebutuhan (proyektor, konsumsi, video conference) lewat Checkbox.Group. Di bawahnya daftar booking saya dengan ubah dan batalkan (Popconfirm). Di HP jadwal berganti ke tampilan hari: ruang tetap di kiri dan jam bergeser ke samping.
 * description.en: A ready-to-copy General Affairs booking page: Scheduler shows a one-week schedule per room (or per item of equipment), or hour by hour in the day view, with navigation, a "now" line, and your own bookings colored. A click on an empty cell or slot (or a drag across slots) opens the booking form in a Drawer with the room, date, and time filled in; a click on a booking opens its details. The form checks for clashes and capacity while you type, suggests other rooms that are free at that time, takes attendees through TagInput and needs (projector, refreshments, video conference) through Checkbox.Group. Below sits the list of my bookings with edit and cancel (Popconfirm). On phones the schedule switches to the day view: rooms stay on the left and the hours scroll sideways.
 * iframe: 1000
 */
import { useMemo, useRef, useState } from 'react';
import { Alert, Button, CalendarPlusIcon, Card, Checkbox, ClockIcon, DatePicker, Drawer, Empty, Form, Grid, Input, MapPinIcon, Modal, PencilIcon, Popconfirm, Radio, Scheduler, Select, Tag, TagInput, TimePicker, Trash2Icon, UsersIcon, message } from '@/components';
import { ItgaShell } from '../templates-itga-shared/_menu.jsx';
import { BOOKINGS, ME, RESOURCES, TODAY, conflictsOf, dayLabel, toMinutes } from '../templates-itga-shared/_data.js';

const NEEDS = ['Proyektor', 'Konsumsi', 'Video conference', 'Papan tulis'];
const TYPES = [
  { label: 'Ruang rapat', value: 'room' },
  { label: 'Peralatan', value: 'equipment' },
];
const byKey = Object.fromEntries(RESOURCES.map((r) => [r.key, r]));
const isPast = (b) => b.date < TODAY;
const NOW = `${TODAY}T09:00`; // the fixed "now" of the sample data
const SCHEDULER_LOCALE = {
  lang: 'id',
  today: 'Hari ini',
  day: 'Hari',
  week: 'Minggu',
  view: 'Tampilan',
  prevDay: 'Hari sebelumnya',
  nextDay: 'Hari berikutnya',
  prevWeek: 'Minggu sebelumnya',
  nextWeek: 'Minggu berikutnya',
  resource: 'Ruang / alat',
  free: 'kosong',
  busy: 'terisi',
  events: (n) => `${n} booking`,
};

export default function Demo() {
  const [bookings, setBookings] = useState(BOOKINGS);
  const [type, setType] = useState('room');
  const [date, setDate] = useState(TODAY);
  const [view, setView] = useState('week');
  const [detail, setDetail] = useState(null); // the booking whose details are open
  const [editing, setEditing] = useState(null); // { key?, values }
  const [draft, setDraft] = useState({});
  const [form] = Form.useForm();
  const phone = !Grid.useBreakpoint().md;

  const resources = RESOURCES.filter((r) => r.type === type);
  const schedulerResources = resources.map((r) => ({ key: r.key, title: r.name, description: r.capacity ? `${r.where} · ${r.capacity} orang` : r.where }));
  const events = bookings.map((b) => ({ ...b, start: `${b.date}T${b.start}`, end: `${b.date}T${b.end}`, color: b.organizer === ME ? 'primary' : 'default', booking: b }));
  const mine = bookings.filter((b) => b.organizer === ME && !isPast(b)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));

  // a new id per opening, so the form inside remounts with fresh values
  const formSeq = useRef(0);
  const openForm = (values, key) => {
    const v = { attendees: [], needs: [], start: '09:00', end: '10:00', date: date < TODAY ? TODAY : date, resource: resources[0].key, ...values };
    setDraft(v);
    formSeq.current += 1;
    setEditing({ key, values: v, id: formSeq.current });
  };
  const editBooking = (b) => openForm({ resource: b.resource, date: b.date, start: b.start, end: b.end, title: b.title, needs: b.needs, attendees: b.attendeeList ?? [] }, b.key);

  // live checks while the form is filled in
  const check = useMemo(() => {
    const { resource, date, start, end, attendees = [] } = draft;
    if (!resource || !date || !start || !end || toMinutes(end) <= toMinutes(start)) return null;
    const clash = conflictsOf(bookings, { resource, date, start, end, key: editing?.key });
    const room = byKey[resource];
    const people = attendees.length + 1;
    const free = clash.length
      ? RESOURCES.filter((r) => r.type === room.type && r.key !== resource && !conflictsOf(bookings, { resource: r.key, date, start, end }).length && (!r.capacity || r.capacity >= people))
      : [];
    return { clash, free, tooSmall: room.capacity && people > room.capacity, people, room };
  }, [draft, bookings, editing]);

  const save = (values) => {
    const entry = { ...values, organizer: ME, attendees: values.attendees?.length ? values.attendees.length + 1 : 0, attendeeList: values.attendees ?? [], needs: values.needs ?? [] };
    setBookings((list) => (editing.key ? list.map((b) => (b.key === editing.key ? { ...b, ...entry } : b)) : [...list, { key: `BK-${400 + list.length}`, ...entry }]));
    message.success(editing.key ? 'Booking diperbarui' : `${byKey[values.resource].name} dipesan, undangan dikirim ke peserta`);
    setEditing(null);
  };

  const resourceOptions = RESOURCES.filter((r) => r.type === (byKey[draft.resource]?.type ?? type)).map((r) => ({ label: r.capacity ? `${r.name} · ${r.capacity} orang` : r.name, value: r.key }));
  const isRoom = byKey[draft.resource]?.type !== 'equipment';

  return (
    <ItgaShell active="booking" title="Booking ruang & peralatan" breadcrumb={[{ title: 'General Affairs' }, { title: 'Booking ruang & peralatan' }]}>
      <Card className="mb-4">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <Radio.Group optionType="button" options={TYPES} value={type} onChange={(e) => setType(e.target.value)} aria-label="Jenis yang dipesan" />
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/65 dark:text-ink-dark/65">
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm bg-primary/30 dark:bg-primary/50" aria-hidden="true" />
              Booking saya
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm bg-black/10 dark:bg-white/20" aria-hidden="true" />
              Booking orang lain
            </span>
            <span className="hidden md:inline">Klik slot kosong untuk memesan.</span>
          </div>
          <Button type="primary" icon={<CalendarPlusIcon />} className="ml-auto" onClick={() => openForm({ resource: resources[0].key })}>
            Pesan {type === 'room' ? 'ruang' : 'alat'}
          </Button>
        </div>

        {/* wide screens: week (resources x weekdays) or day (resources x hours); phones: the day view, scrolling sideways */}
        <Scheduler
          resources={schedulerResources}
          events={events}
          view={phone ? 'day' : view}
          views={phone ? ['day'] : ['week', 'day']}
          onViewChange={setView}
          date={date}
          onDateChange={setDate}
          weekDays={5}
          startHour={7}
          endHour={18}
          now={NOW}
          slotDisabled={({ end }) => end <= NOW}
          onSlotClick={({ resource, date: d, start, end }) => openForm({ resource, date: d, start: start.slice(11), end: end.slice(11) })}
          onEventClick={(e) => setDetail(e.booking)}
          locale={SCHEDULER_LOCALE}
          aria-label={`Jadwal ${type === 'room' ? 'ruang rapat' : 'peralatan'}`}
        />
      </Card>

      <Card title="Booking saya" extra={<span className="text-sm text-ink/65 dark:text-ink-dark/65">{mine.length} akan datang</span>}>
        {mine.length === 0 ? (
          <Empty description="Belum ada booking" />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {mine.map((b) => {
              const r = byKey[b.resource];
              return (
                <li key={b.key} className="flex gap-3 rounded-lg border border-line p-3 dark:border-line-dark">
                  <div className="grid w-14 shrink-0 place-content-center rounded-md bg-primary/10 text-center text-primary-strong dark:bg-primary/20 dark:text-primary-light">
                    <span className="text-xs uppercase">{dayLabel(b.date, { weekday: 'short' })}</span>
                    <span className="text-xl leading-tight font-semibold">{dayLabel(b.date, { day: 'numeric' })}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{b.title}</p>
                    <p className="text-sm text-ink/65 dark:text-ink-dark/65">
                      {b.start}–{b.end} · {r.name}
                    </p>
                    {(b.needs.length > 0 || b.attendees > 0) && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {b.attendees > 0 && <Tag icon={<UsersIcon />}>{b.attendees} orang</Tag>}
                        {b.needs.map((n) => (
                          <Tag key={n}>{n}</Tag>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col gap-1">
                    <Button size="small" type="text" icon={<PencilIcon />} aria-label={`Ubah ${b.title}`} onClick={() => editBooking(b)} />
                    <Popconfirm
                      title="Batalkan booking ini?"
                      description={`${r.name}, ${dayLabel(b.date)} ${b.start}`}
                      okText="Batalkan booking"
                      cancelText="Tidak"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => {
                        setBookings((list) => list.filter((x) => x.key !== b.key));
                        message.success('Booking dibatalkan');
                      }}
                    >
                      <Button size="small" type="text" danger icon={<Trash2Icon />} aria-label={`Batalkan ${b.title}`} />
                    </Popconfirm>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Modal
        open={!!detail}
        title={detail?.title}
        onCancel={() => setDetail(null)}
        footer={
          <div className="flex justify-end gap-2">
            {detail && detail.organizer === ME && !isPast(detail) && (
              <Button
                icon={<PencilIcon />}
                onClick={() => {
                  editBooking(detail);
                  setDetail(null);
                }}
              >
                Ubah
              </Button>
            )}
            <Button type="primary" onClick={() => setDetail(null)}>
              Tutup
            </Button>
          </div>
        }
      >
        {detail && (
          <div className="grid gap-2">
            <span className="flex items-center gap-2">
              <ClockIcon className="size-4 shrink-0" aria-hidden="true" />
              {dayLabel(detail.date, { weekday: 'long', day: 'numeric', month: 'long' })}, {detail.start}–{detail.end}
            </span>
            <span className="flex items-center gap-2">
              <MapPinIcon className="size-4 shrink-0" aria-hidden="true" />
              {byKey[detail.resource].name} · {byKey[detail.resource].where}
            </span>
            <span className="flex items-center gap-2">
              <UsersIcon className="size-4 shrink-0" aria-hidden="true" />
              {detail.organizer}
              {detail.attendees > 0 && ` · ${detail.attendees} orang`}
            </span>
            {detail.needs?.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {detail.needs.map((n) => (
                  <Tag key={n}>{n}</Tag>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Drawer
        open={!!editing}
        title={editing?.key ? 'Ubah booking' : 'Booking baru'}
        width={480}
        onClose={() => setEditing(null)}
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setEditing(null)}>Batal</Button>
            <Button type="primary" disabled={!!check?.clash.length} onClick={() => form.submit()}>
              {editing?.key ? 'Simpan' : 'Pesan'}
            </Button>
          </div>
        }
      >
        {editing && (
          <Form key={editing.id} form={form} layout="vertical" requiredMark initialValues={editing.values} onValuesChange={(_, all) => setDraft(all)} onFinish={save}>
            <Form.Item name="title" label="Keperluan" rules={[{ required: true, message: 'Isi keperluan booking' }]}>
              <Input placeholder="mis. Rapat evaluasi bulanan" maxLength={60} />
            </Form.Item>
            <Form.Item name="resource" label={isRoom ? 'Ruang' : 'Alat'} rules={[{ required: true, message: 'Pilih ruang atau alat' }]}>
              <Select options={resourceOptions} />
            </Form.Item>
            <Form.Item name="date" label="Tanggal" rules={[{ required: true, message: 'Pilih tanggal' }]}>
              <DatePicker min={TODAY} className="w-full" placeholder="Pilih tanggal" />
            </Form.Item>
            <div className="grid grid-cols-2 gap-3">
              <Form.Item name="start" label="Mulai" rules={[{ required: true, message: 'Pilih jam mulai' }]}>
                <TimePicker minuteStep={30} min="07:00" max="17:30" placeholder="Jam mulai" />
              </Form.Item>
              <Form.Item
                name="end"
                label="Selesai"
                rules={[
                  { required: true, message: 'Pilih jam selesai' },
                  ({ getFieldValue }) => ({
                    validator: (_, v) => (!v || !getFieldValue('start') || toMinutes(v) > toMinutes(getFieldValue('start')) ? Promise.resolve() : Promise.reject(new Error('Harus setelah jam mulai'))),
                  }),
                ]}
              >
                <TimePicker minuteStep={30} min="07:30" max="18:00" placeholder="Jam selesai" />
              </Form.Item>
            </div>

            {check && (
              <div className="mb-4" aria-live="polite">
                {check.clash.length > 0 ? (
                  <Alert
                    type="error"
                    showIcon
                    message={`Bentrok dengan ${check.clash.length} booking`}
                    description={
                      <div className="grid gap-2">
                        <ul className="list-disc pl-5">
                          {check.clash.map((b) => (
                            <li key={b.key}>
                              {b.start}–{b.end} · {b.title} ({b.organizer})
                            </li>
                          ))}
                        </ul>
                        {check.free.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span>Kosong di jam itu:</span>
                            {check.free.map((r) => (
                              <Button
                                key={r.key}
                                size="small"
                                onClick={() => {
                                  form.setFieldsValue({ resource: r.key });
                                  setDraft((d) => ({ ...d, resource: r.key }));
                                }}
                              >
                                {r.name}
                              </Button>
                            ))}
                          </div>
                        ) : (
                          <span>Tidak ada {isRoom ? 'ruang' : 'alat'} lain yang kosong; coba jam lain.</span>
                        )}
                      </div>
                    }
                  />
                ) : check.tooSmall ? (
                  <Alert type="warning" showIcon message={`${check.room.name} hanya untuk ${check.room.capacity} orang`} description={`Peserta termasuk Anda: ${check.people} orang. Pilih ruang yang lebih besar.`} />
                ) : (
                  <Alert type="success" showIcon message={`${check.room.name} tersedia ${draft.start}–${draft.end}`} />
                )}
              </div>
            )}

            {isRoom && (
              <>
                <Form.Item name="attendees" label="Peserta" extra="Ketik nama atau email lalu Enter; undangan dikirim ke semua peserta.">
                  <TagInput tokenSeparators={[',', ';']} maxCount={40} placeholder="nama@contoh.co.id" locale={{ duplicate: (t) => `${t} sudah ada`, max: (n) => `Maksimal ${n} peserta`, remove: (t) => `Hapus ${t}` }} />
                </Form.Item>
                <Form.Item name="needs" label="Kebutuhan">
                  <Checkbox.Group options={NEEDS} className="grid grid-cols-2 gap-2" />
                </Form.Item>
              </>
            )}
            <Form.Item name="note" label="Catatan untuk GA">
              <Input.TextArea rows={2} maxLength={200} placeholder={isRoom ? 'mis. jumlah konsumsi, tata letak meja' : 'mis. diambil di meja GA pukul 08.30'} />
            </Form.Item>
          </Form>
        )}
      </Drawer>
    </ItgaShell>
  );
}
