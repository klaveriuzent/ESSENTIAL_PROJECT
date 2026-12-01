/**
 * title: Hasil sebuah proses
 * title.en: Result of an action
 * description: status success, info, warning, atau error dengan title, subTitle, dan tombol di extra. children menaruh rincian tambahan di kotak abu-abu, misalnya alasan penolakan.
 * description.en: status success, info, warning, or error with a title, subTitle, and buttons in extra. children puts extra details in a grey box, such as the reasons for a rejection.
 */
import { useState } from 'react';
import { CircleX } from 'lucide-react';
import { Button, Radio, Result } from '@/components';

const content = {
  success: {
    title: 'Purchase request submitted',
    subTitle: 'PR-2026-0153 was sent to the purchasing manager for approval. You will get an email when it is processed.',
  },
  info: { title: 'Your approval is being processed', subTitle: 'Approval runs every hour.' },
  warning: { title: 'Budget almost used up', subTitle: "92% of this month's budget is used. New requests may need extra approval." },
  error: { title: 'Submission failed', subTitle: 'Please check the items below before submitting again.' },
};

export default function Demo() {
  const [status, setStatus] = useState('success');
  const c = content[status];

  return (
    <div className="space-y-2">
      <Radio.Group options={Object.keys(content)} value={status} onChange={(e) => setStatus(e.target.value)} optionType="button" />
      <Result
        status={status}
        title={c.title}
        subTitle={c.subTitle}
        extra={
          <>
            <Button type="primary">Back to list</Button>
            <Button>{status === 'error' ? 'Edit request' : 'Create another'}</Button>
          </>
        }
      >
        {status === 'error' && (
          <div className="space-y-2">
            <p className="font-medium">The request has these problems:</p>
            <p className="flex items-center gap-2"><CircleX className="size-4 text-danger" /> Item 2 has no cost center.</p>
            <p className="flex items-center gap-2"><CircleX className="size-4 text-danger" /> The delivery date is in the past.</p>
          </div>
        )}
      </Result>
    </div>
  );
}
