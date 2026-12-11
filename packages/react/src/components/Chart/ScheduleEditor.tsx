import { useId, useState } from 'react';
import { setProgressAt } from '@klaveriuzent/essential-ui-core/Chart/sCurveSchedule.js';
import type { ScheduleItem, SchedulePeriod } from '@klaveriuzent/essential-ui-core/Chart/sCurveSchedule.js';
import Modal from '../Modal/Modal.tsx';
import InputNumber from '../InputNumber/InputNumber.tsx';
import Select from '../Select/Select.tsx';

/** Texts of the editor (part of the SCurveSchedule locale). */
export interface ScheduleEditorTexts {
  edit: (name: string) => string;
  weight: string;
  value: string;
  startPeriod: string;
  endPeriod: string;
  progressAt: string;
  save: string;
  cancel: string;
}

/** The progress (%) an item has at the end of a period: its own number there, else the last one before it. */
export function progressAt(item: ScheduleItem, index: number): number | null {
  let last: number | null = null;
  for (let i = 0; i <= index && i < (item.progress?.length ?? 0); i++) {
    const v = item.progress![i];
    if (v !== null && v !== undefined && Number.isFinite(Number(v))) last = Number(v);
  }
  return last;
}

/**
 * The dialog that edits one work item: its weight (or value), the periods it starts and ends in, and its
 * progress at the end of a chosen period. Mounted while open, so it starts from the item every time.
 */
export default function ScheduleEditor({
  item,
  periods,
  period,
  withValue,
  periodLabel,
  texts,
  onSave,
  onCancel,
}: {
  item: ScheduleItem;
  periods: readonly SchedulePeriod[];
  /** The period picked first for the progress. */
  period: number;
  withValue: boolean;
  periodLabel: (p: SchedulePeriod) => string;
  texts: ScheduleEditorTexts;
  onSave: (next: ScheduleItem) => void;
  onCancel: () => void;
}) {
  const id = useId();
  const own = !!item.plan?.length; // its own split per period: the dates do not apply
  const indexOf = (d: Date | string | undefined, end: boolean) => {
    if (d === undefined) return -1;
    const iso = typeof d === 'string' ? d.slice(0, 10) : d.toISOString().slice(0, 10);
    const i = periods.findIndex((p) => p.start <= iso && p.end >= iso);
    if (i >= 0) return i;
    // outside the table: the nearest end
    return iso < (periods[0]?.start ?? '') ? 0 : end ? periods.length - 1 : 0;
  };
  const [amount, setAmount] = useState<number | null>(withValue ? (item.value ?? null) : (item.weight ?? null));
  const [from, setFrom] = useState(() => Math.max(0, indexOf(item.start, false)));
  const [to, setTo] = useState(() => Math.max(0, indexOf(item.end ?? item.start, true)));
  const [at, setAt] = useState(period);
  const [percent, setPercent] = useState<number | null>(() => progressAt(item, period));
  const [touched, setTouched] = useState(false);
  const options = periods.map((p) => ({ value: p.index, label: periodLabel(p) }));

  const save = () => {
    let next: ScheduleItem = { ...item };
    if (withValue) next.value = amount ?? undefined;
    else next.weight = amount ?? undefined;
    if (!own && periods.length) {
      const a = Math.min(from, to);
      const b = Math.max(from, to);
      next = { ...next, start: periods[a].start, end: periods[b].end };
    }
    if (touched) next.progress = setProgressAt(item.progress, at, percent);
    onSave(next);
  };

  const field = 'grid gap-1 text-sm';
  return (
    <Modal open title={texts.edit(item.name)} okText={texts.save} cancelText={texts.cancel} onOk={save} onCancel={onCancel} width={420}>
      <div className="grid gap-4">
        <label className={field} htmlFor={`${id}-amount`}>
          {withValue ? texts.value : texts.weight}
          <InputNumber id={`${id}-amount`} value={amount} min={0} onChange={setAmount} className="w-full" />
        </label>
        {!own && (
          <div className="grid grid-cols-2 gap-3">
            <div className={field}>
              <span id={`${id}-from`}>{texts.startPeriod}</span>
              <Select aria-labelledby={`${id}-from`} options={options} value={from} onChange={(v) => setFrom(Number(v))} />
            </div>
            <div className={field}>
              <span id={`${id}-to`}>{texts.endPeriod}</span>
              <Select aria-labelledby={`${id}-to`} options={options} value={to} onChange={(v) => setTo(Number(v))} />
            </div>
          </div>
        )}
        <div className={field}>
          <span id={`${id}-at`}>{texts.progressAt}</span>
          <div className="grid grid-cols-[1fr_8rem] gap-3">
            <Select
              aria-labelledby={`${id}-at`}
              options={options}
              value={at}
              onChange={(v) => {
                setAt(Number(v));
                if (!touched) setPercent(progressAt(item, Number(v)));
              }}
            />
            <InputNumber
              aria-labelledby={`${id}-at`}
              value={percent}
              min={0}
              max={100}
              controls={false}
              addonAfter="%"
              onChange={(v) => {
                setPercent(v);
                setTouched(true);
              }}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}
