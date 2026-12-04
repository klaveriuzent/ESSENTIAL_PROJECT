import { useEffect, useId, useState } from 'react';
import Input from '../Input/Input.jsx';
import Modal from '../Modal/Modal.jsx';
import Button from '../Button/Button.jsx';
import { useComponentLocale } from '../ConfigProvider/context.js';

const DEFAULT_LOCALE = {
  quickReasons: 'Common reasons',
  note: 'Note',
  placeholder: 'Explain what needs to change',
  required: 'Please give a reason',
  cancel: 'Cancel',
};

/**
 * Confirmation dialog that asks why, e.g. when rejecting or sending a request back for revision.
 * Quick reasons are chips the user can pick (several allowed), plus a free note. (Built on
 * Modal.)
 *
 * @param {boolean} open
 * @param {ReactNode} title
 * @param {ReactNode} description       text above the reasons, e.g. which document this is about
 * @param {string[]} reasons            quick reasons shown as chips
 * @param {boolean} required            a chip or a note is needed before OK (default true)
 * @param {(reason: string, detail: {reasons: string[], note: string}) => void|Promise} onOk
 *        reason joins the chips and the note ("Price too high. Ask for a second quotation"); a returned
 *        Promise keeps the OK button spinning until it settles
 * @param {() => void} onCancel
 * @param {ReactNode} okText            default 'OK'
 * @param {boolean} danger              red OK button (reject); default false (revision)
 * @param {number} maxLength            note length limit, shown as a counter
 * @param {object} locale               override texts
 */
export default function ReasonModal({
  open = false,
  title,
  description,
  reasons = [],
  required = true,
  onOk,
  onCancel,
  okText = 'OK',
  danger = false,
  maxLength = 500,
  locale: localeProp,
}) {
  const locale = useComponentLocale('ReasonModal', DEFAULT_LOCALE, localeProp);
  const [picked, setPicked] = useState([]);
  const [note, setNote] = useState('');
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const noteId = useId();

  // every opening starts empty
  useEffect(() => {
    if (open) {
      setPicked([]);
      setNote('');
      setError(false);
      setLoading(false);
    }
  }, [open]);

  const reasonText = [...picked, note.trim()].filter(Boolean).join('. ');
  const toggle = (r) => {
    setPicked((p) => (p.includes(r) ? p.filter((x) => x !== r) : [...p, r]));
    setError(false);
  };

  const ok = async () => {
    if (required && !reasonText) {
      setError(true);
      return;
    }
    const result = onOk?.(reasonText, { reasons: picked, note: note.trim() });
    if (result && typeof result.then === 'function') {
      setLoading(true);
      try {
        await result;
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <Modal
      open={open}
      title={title}
      onOk={ok}
      onCancel={onCancel}
      okText={okText}
      cancelText={locale.cancel}
      confirmLoading={loading}
      okButtonProps={{ danger }}
      destroyOnHidden
    >
      {description && <div className="mb-4 text-sm text-ink/70 dark:text-ink-dark/70">{description}</div>}
      {reasons.length > 0 && (
        <div className="mb-4">
          <div className="mb-2 text-sm text-ink/70 dark:text-ink-dark/70">{locale.quickReasons}</div>
          <div className="flex flex-wrap gap-2">
            {reasons.map((r) => (
              <Button
                key={r}
                size="small"
                shape="round"
                variant={picked.includes(r) ? 'filled' : 'outlined'}
                color={picked.includes(r) ? (danger ? 'danger' : 'primary') : 'default'}
                aria-pressed={picked.includes(r)}
                onClick={() => toggle(r)}
              >
                {r}
              </Button>
            ))}
          </div>
        </div>
      )}
      <label htmlFor={noteId} className="mb-2 block text-sm text-ink/70 dark:text-ink-dark/70">
        {required && reasons.length === 0 && <span className="mr-1 text-danger dark:text-danger-light">*</span>}
        {locale.note}
      </label>
      <Input.TextArea
        id={noteId}
        rows={3}
        value={note}
        onChange={(e) => {
          setNote(e.target.value);
          setError(false);
        }}
        placeholder={locale.placeholder}
        maxLength={maxLength}
        showCount
        status={error ? 'error' : undefined}
        aria-invalid={error || undefined}
      />
      {error && (
        <div role="alert" className="mt-1 text-sm text-danger dark:text-danger-light">
          {locale.required}
        </div>
      )}
    </Modal>
  );
}
