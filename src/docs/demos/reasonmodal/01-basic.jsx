/**
 * title: Tolak dan minta revisi
 * title.en: Reject and request revision
 * description: reasons tampil sebagai pilihan cepat (bisa lebih dari satu), ditambah catatan bebas. Tanpa alasan atau catatan, OK menampilkan pesan wajib isi. onOk menerima gabungan alasan dan catatan; bila mengembalikan Promise (mis. menyimpan ke server), tombol OK loading sampai selesai. danger membuat tombol OK merah untuk penolakan.
 * description.en: reasons show as quick picks (several allowed), plus a free note. Without a reason or a note, OK shows a required message. onOk receives the reasons and note joined; when it returns a Promise (e.g. saving to the server), the OK button keeps loading until it is done. danger makes the OK button red for a rejection.
 */
import { useState } from 'react';
import { Button, ReasonModal, message } from '@/components';

const save = () => new Promise((resolve) => setTimeout(resolve, 900)); // stands in for an API call

export default function Demo() {
  const [mode, setMode] = useState(null); // 'reject' | 'revise' | null
  const [last, setLast] = useState('-');

  const done = async (reason) => {
    await save();
    setLast(`${mode}: ${reason}`);
    message.success(mode === 'reject' ? 'Request rejected' : 'Sent back for revision');
    setMode(null);
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant="filled" color="warning" onClick={() => setMode('revise')}>
          Request revision
        </Button>
        <Button danger onClick={() => setMode('reject')}>
          Reject
        </Button>
      </div>
      <p className="mt-3 text-sm text-ink/65 dark:text-ink-dark/60">last: {last}</p>

      <ReasonModal
        open={mode === 'reject'}
        title="Reject PR-2026-0042?"
        description="The requester gets your reason by email. A rejected request cannot be reopened."
        reasons={['Price too high', 'Not in this year’s budget', 'Item already in stock', 'Wrong vendor']}
        okText="Reject"
        danger
        onOk={done}
        onCancel={() => setMode(null)}
      />
      <ReasonModal
        open={mode === 'revise'}
        title="Send PR-2026-0042 back for revision"
        reasons={['Ask for a second quotation', 'Specification incomplete', 'Quantity looks wrong', 'Attach the vendor offer']}
        okText="Send back"
        onOk={done}
        onCancel={() => setMode(null)}
      />
    </>
  );
}
