/**
 * title: Mengatur matriks PR
 * title.en: Editing a PR matrix
 * description: Setiap baris adalah rentang nilai (lebih dari … sampai dengan …; batas atas kosong berarti tanpa batas), dan di kanannya langkah approval yang berjalan berurutan. Isi jabatan dan nama approver per langkah; dengan dua approver atau lebih, centang "Cukup salah satu" bila tidak semuanya harus menyetujui. Tambah, hapus, dan urutkan rentang atau langkah dengan tombolnya. Celah, tumpang tindih, dan batas yang terbalik langsung tampil di bawah rentangnya (aktifkan "problems" untuk melihat contohnya). onChange mengirim nilai JSON yang bisa langsung disimpan.
 * description.en: Each row is an amount band (over … up to …; an empty upper limit means no limit), with the approval steps that run one after another on its right. Fill in the role and the approver names per step; with two or more approvers, tick "Any one of them" when not all of them have to approve. Add, remove and reorder bands or steps with their buttons. Gaps, overlaps and reversed limits show right under the band (turn on "problems" for an example). onChange sends a JSON value that can be saved as is.
 * control: problems = boolean
 * control: readOnly = boolean
 */
import { useState } from 'react';
import { ApprovalMatrix } from '@/components';
import { LOCALE } from './_data.js';

const JT = 1_000_000;

const good = {
  rules: [
    {
      key: 'pr',
      match: { type: 'PR' },
      bands: [
        { key: 'b1', from: 0, to: 50 * JT, steps: [{ key: 's1', title: 'Supervisor' }] },
        {
          key: 'b2',
          from: 50 * JT,
          to: 500 * JT,
          steps: [
            { key: 's1', title: 'Supervisor' },
            { key: 's2', title: 'Manager', approvers: ['Sari Dewi'] },
          ],
        },
        {
          key: 'b3',
          from: 500 * JT,
          to: null,
          steps: [
            { key: 's1', title: 'Supervisor' },
            { key: 's2', title: 'Manager', approvers: ['Sari Dewi'] },
            { key: 's3', title: 'Direktur', approvers: ['Rina Wijaya', 'Yoga Saputra'], mode: 'any' },
          ],
        },
      ],
    },
  ],
};

// a gap after 50 jt, an overlap, and a band without approvers
const bad = {
  rules: [
    {
      key: 'pr',
      match: { type: 'PR' },
      bands: [
        { key: 'b1', from: 0, to: 50 * JT, steps: [{ key: 's1', title: 'Supervisor' }] },
        {
          key: 'b2',
          from: 75 * JT,
          to: 500 * JT,
          steps: [
            { key: 's1', title: 'Supervisor' },
            { key: 's2', title: 'Manager' },
          ],
        },
        { key: 'b3', from: 400 * JT, to: null, steps: [] },
      ],
    },
  ],
};

export default function Demo({ problems = false, readOnly = false }) {
  const [value, setValue] = useState(problems ? bad : good);
  const [shown, setShown] = useState(problems);
  if (shown !== problems) {
    // the control switches between the two samples
    setShown(problems);
    setValue(problems ? bad : good);
  }

  return (
    <>
      <ApprovalMatrix value={value} onChange={setValue} readOnly={readOnly} locale={LOCALE} />
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-ink/65 dark:text-ink-dark/65">onChange (JSON)</summary>
        <pre className="mt-2 max-h-64 overflow-auto rounded-md bg-page p-3 text-xs dark:bg-page-dark">{JSON.stringify(value, null, 2)}</pre>
      </details>
    </>
  );
}
