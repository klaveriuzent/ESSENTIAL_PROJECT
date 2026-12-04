/**
 * title: Booking ruang rapat & peralatan
 * title.en: Meeting room & equipment booking
 * description: Halaman booking General Affairs siap salin: jadwal satu minggu per ruang (atau per alat) dengan navigasi minggu, pemesanan milik sendiri diberi warna, dan klik sel kosong membuka form pemesanan di Drawer dengan ruang dan tanggal sudah terisi. Form memeriksa bentrok jadwal dan kapasitas saat diisi, menyarankan ruang lain yang kosong di jam itu, peserta lewat TagInput, dan kebutuhan (proyektor, konsumsi, video conference) lewat Checkbox.Group. Di bawahnya daftar booking saya dengan ubah dan batalkan (Popconfirm). Di HP jadwal berganti menjadi pilihan hari dan daftar ruang.
 * description.en: A ready-to-copy General Affairs booking page: a one-week schedule per room (or per item of equipment) with week navigation, your own bookings colored, and a click on an empty cell opens the booking form in a Drawer with the room and date filled in. The form checks for clashes and capacity while you type, suggests other rooms that are free at that time, takes attendees through TagInput and needs (projector, refreshments, video conference) through Checkbox.Group. Below sits the list of my bookings with edit and cancel (Popconfirm). On phones the schedule becomes a day picker and a room list.
 * iframe: 1000
 */
import { useMemo, useRef, useState } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight, Clock, MapPin, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { Alert, Button, Card, Checkbox, DatePicker, Drawer, Empty, Form, Input, Popconfirm, Popover, Radio, Select, Tag, TagInput, message } from '@/components';
import { ItgaShell } from '../templates-itga-shared/_menu.jsx';
import { BOOKINGS, ME, RESOURCES, TODAY, WEEK_START, addDays, conflictsOf, dayLabel, toMinutes } from '../templates-itga-shared/_data.js';

const SLOTS = Array.from({ length: 23 }, (_, i) => `${String(7 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`); // 07:00 … 18:00
const NEEDS = ['Proyektor', 'Konsumsi', 'Video conference', 'Papan tulis'];
const TYPES = [
  { label: 'Ruang rapat', value: 'room' },
  { label: 'Peralatan', value: 'equipment' },
];
const byKey = Object.fromEntries(RESOURCES.map((r) => [r.key, r]));
const isPast = (b) => b.date < TODAY;

/** A booking in the schedule: own bookings in the primary color; click for the details. */
function BookingChip({ b, onEdit }) {
  const mine = b.organizer === ME;
  return (
    <Popover
      trigger="click"
      title={b.title}
      content={
        <div className="grid gap-1.5">
          <span className="flex items-center gap-2">
            <Clock className="size-4 shrink-0" aria-hidden="true" />
            {dayLabel(b.date, { weekday: 'long', day: 'numeric', month: 'long' })}, {b.start}–{b.end}
          </span>
          <span className="flex items-center gap-2">
            <MapPin className="size-4 shrink-0" aria-hidden="true" />
            {byKey[b.resource].name}
          </span>
          <span className="flex items-center gap-2">
            <Users className="size-4 shrink-0" aria-hidden="true" />
            {b.organizer}
            {b.attendees > 0 && ` · ${b.attendees} orang`}
          </span>
          {mine && !isPast(b) && (
            <Button size="small" icon={<Pencil />} className="mt-1 justify-self-start" onClick={() => onEdit(b)}>
              Ubah
            </Button>
          )}
        </div>
      }
    >
      <button
        type="button"
        className={`block w-full cursor-pointer rounded px-1.5 py-1 text-left text-xs leading-tight outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
          mine
            ? 'bg-primary/10 text-primary-strong hover:bg-primary/15 dark:bg-primary/25 dark:text-ink-dark dark:hover:bg-primary/35'
            : 'bg-black/[0.05] text-ink hover:bg-black/[0.09] dark:bg-white/10 dark:text-ink-dark dark:hover:bg-white/15'
        }`}
      >
        <span className="block font-semibold tabular-nums">
          {b.start}–{b.end}
        </span>
        <span className="block truncate">{b.title}</span>
      </button>
    </Popover>
  );
}

export default function Demo() {
  const [bookings, setBookings] = useState(BOOKINGS);
  const [type, setType] = useState('room');
  const [week, setWeek] = useState(WEEK_START);
  const [mobileDay, setMobileDay] = useState(TODAY);
  const [editing, setEditing] = useState(null); // { key?, values }
  const [draft, setDraft] = useState({});
  const [form] = Form.useForm();

  const days = Array.from({ length: 5 }, (_, i) => addDays(week, i));
  const resources = RESOURCES.filter((r) => r.type === type);
  const inCell = (resource, date) => bookings.filter((b) => b.resource === resource && b.date === date).sort((a, b) => a.start.localeCompare(b.start));
  const mine = bookings.filter((b) => b.organizer === ME && !isPast(b)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));

  // a new id per opening, so the form inside remounts with fresh values
  const formSeq = useRef(0);
  const openForm = (values, key) => {
    const v = { attendees: [], needs: [], start: '09:00', end: '10:00', date: TODAY < days[0] ? days[0] : TODAY, resource: resources[0].key, ...values };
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

  const weekLabel = `${dayLabel(days[0], { day: 'numeric', month: 'short' })} – ${dayLabel(days[4], { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const resourceOptions = RESOURCES.filter((r) => r.type === (byKey[draft.resource]?.type ?? type)).map((r) => ({ label: r.capacity ? `${r.name} · ${r.capacity} orang` : r.name, value: r.key }));
  const isRoom = byKey[draft.resource]?.type !== 'equipment';

  return (
    <ItgaShell active="booking" title="Booking ruang & peralatan" breadcrumb={[{ title: 'General Affairs' }, { title: 'Booking ruang & peralatan' }]}>
      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            <Button
              type="text"
              icon={<ChevronLeft />}
              aria-label="Minggu sebelumnya"
              onClick={() => {
                setWeek((w) => addDays(w, -7));
                setMobileDay((d) => addDays(d, -7));
              }}
            />
            <h2 className="min-w-40 text-center text-base font-semibold" aria-live="polite">
              {weekLabel}
            </h2>
            <Button
              type="text"
              icon={<ChevronRight />}
              aria-label="Minggu berikutnya"
              onClick={() => {
                setWeek((w) => addDays(w, 7));
                setMobileDay((d) => addDays(d, 7));
              }}
            />
            <Button
              size="small"
              disabled={week === WEEK_START}
              onClick={() => {
                setWeek(WEEK_START);
                setMobileDay(TODAY);
              }}
            >
              Minggu ini
            </Button>
          </div>
          <Radio.Group optionType="button" options={TYPES} value={type} onChange={(e) => setType(e.target.value)} aria-label="Jenis yang dipesan" />
          <Button type="primary" icon={<CalendarPlus />} className="ml-auto" onClick={() => openForm({ resource: resources[0].key })}>
            Pesan {type === 'room' ? 'ruang' : 'alat'}
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/65 dark:text-ink-dark/65">
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm bg-primary/30 dark:bg-primary/50" aria-hidden="true" />
            Booking saya
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm bg-black/10 dark:bg-white/20" aria-hidden="true" />
            Booking orang lain
          </span>
          <span className="hidden md:inline">Klik sel kosong untuk memesan.</span>
        </div>

        {/* wide screens: resources × weekdays */}
        <div className="mt-4 hidden overflow-x-auto md:block">
          <table className="w-full min-w-[760px] table-fixed border-collapse text-sm">
            <caption className="sr-only">Jadwal {type === 'room' ? 'ruang rapat' : 'peralatan'} {weekLabel}</caption>
            <thead>
              <tr>
                <th scope="col" className="w-48 border-b border-line px-2 py-2 text-left font-medium dark:border-line-dark">
                  {type === 'room' ? 'Ruang' : 'Alat'}
                </th>
                {days.map((d) => (
                  <th
                    key={d}
                    scope="col"
                    className={`border-b border-line px-2 py-2 text-left font-medium dark:border-line-dark ${d === TODAY ? 'text-primary-strong dark:text-primary-light' : ''}`}
                  >
                    {dayLabel(d)}
                    {d === TODAY && <span className="ml-1 text-xs font-normal">(hari ini)</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {resources.map((r) => (
                <tr key={r.key}>
                  <th scope="row" className="border-b border-line px-2 py-2 text-left align-top font-normal dark:border-line-dark">
                    <span className="block font-medium">{r.name}</span>
                    <span className="block text-xs text-ink/65 dark:text-ink-dark/65">
                      {r.where}
                      {r.capacity && ` · ${r.capacity} orang`}
                    </span>
                  </th>
                  {days.map((d) => {
                    const list = inCell(r.key, d);
                    const past = d < TODAY;
                    return (
                      <td key={d} className={`h-px border-b border-l border-line p-1 align-top dark:border-line-dark ${past ? 'bg-black/[0.025] dark:bg-white/[0.03]' : ''} ${d === TODAY ? 'bg-primary/[0.04] dark:bg-primary/[0.08]' : ''}`}>
                        <div className="flex h-full min-h-16 flex-col gap-1">
                          {list.map((b) => (
                            <BookingChip key={b.key} b={b} onEdit={editBooking} />
                          ))}
                          {!past && (
                            <button
                              type="button"
                              aria-label={`Pesan ${r.name}, ${dayLabel(d, { weekday: 'long', day: 'numeric', month: 'long' })}`}
                              onClick={() => openForm({ resource: r.key, date: d })}
                              className="flex min-h-7 flex-1 cursor-pointer items-center justify-center rounded border border-dashed border-transparent text-ink/65 opacity-0 transition-opacity outline-none hover:border-primary/40 hover:bg-primary/[0.05] hover:text-primary-strong hover:opacity-100 focus-visible:border-primary/50 focus-visible:opacity-100 dark:text-ink-dark/65 dark:hover:text-primary-light"
                            >
                              <Plus className="size-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* phones: pick a day, then the rooms of that day */}
        <div className="mt-4 md:hidden">
          <div className="-mx-1 overflow-x-auto px-1 pb-1">
            <Radio.Group
              optionType="button"
              value={mobileDay}
              onChange={(e) => setMobileDay(e.target.value)}
              options={days.map((d) => ({ label: dayLabel(d, { weekday: 'short', day: 'numeric' }), value: d }))}
              aria-label="Pilih hari"
            />
          </div>
          <ul className="mt-3 grid gap-2">
            {resources.map((r) => {
              const list = inCell(r.key, mobileDay);
              return (
                <li key={r.key} className="rounded-lg border border-line p-3 dark:border-line-dark">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{r.name}</p>
                      <p className="text-xs text-ink/65 dark:text-ink-dark/65">
                        {r.where}
                        {r.capacity && ` · ${r.capacity} orang`}
                      </p>
                    </div>
                    {mobileDay >= TODAY && (
                      <Button size="small" icon={<Plus />} onClick={() => openForm({ resource: r.key, date: mobileDay })} aria-label={`Pesan ${r.name}`}>
                        Pesan
                      </Button>
                    )}
                  </div>
                  {list.length ? (
                    <div className="mt-2 grid gap-1">
                      {list.map((b) => (
                        <BookingChip key={b.key} b={b} onEdit={editBooking} />
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-success-strong dark:text-success-light">Kosong sepanjang hari</p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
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
                        {b.attendees > 0 && <Tag icon={<Users />}>{b.attendees} orang</Tag>}
                        {b.needs.map((n) => (
                          <Tag key={n}>{n}</Tag>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col gap-1">
                    <Button size="small" type="text" icon={<Pencil />} aria-label={`Ubah ${b.title}`} onClick={() => editBooking(b)} />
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
                      <Button size="small" type="text" danger icon={<Trash2 />} aria-label={`Batalkan ${b.title}`} />
                    </Popconfirm>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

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
                <Select options={SLOTS.slice(0, -1).map((s) => ({ label: s, value: s }))} />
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
                <Select options={SLOTS.slice(1).map((s) => ({ label: s, value: s }))} />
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
