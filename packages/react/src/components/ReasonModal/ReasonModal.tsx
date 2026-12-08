import { useEffect, useId, useState } from 'react';
import Input from '../Input/Input.tsx';
import Modal from '../Modal/Modal.tsx';
import Button from '../Button/Button.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ModalCancelEvent, ModalPart, ModalProps } from '../Modal/Modal.tsx';
import type { ReactNode } from 'react';

/** Parts of a ReasonModal: the Modal's parts (data-slot="modal-<part>") plus its own (data-slot="reason-modal-<part>"). */
export type ReasonModalPart = ModalPart | 'description' | 'reasons' | 'reasons-label' | 'reason' | 'label' | 'note' | 'error';

/** The second argument of ReasonModal onOk. */
export interface ReasonModalDetail {
  /** The quick reasons picked */
  reasons: string[];
  /** The note, trimmed */
  note: string;
}

export interface ReasonModalProps
  extends Omit<ModalProps, 'onOk' | 'onCancel' | 'okText' | 'locale' | 'className' | 'style' | 'classNames' | 'styles' | 'children'>,
    PartProps<ReasonModalPart> {
  /** Whether it is shown. @default false */
  open?: boolean;
  /** Title */
  title?: ReactNode;
  /** Text above the reasons, e.g. which document this is about */
  description?: ReactNode;
  /** Quick reasons; several can be picked. @default [] */
  reasons?: string[];
  /** A reason or a note is needed. @default true */
  required?: boolean;
  /** Receives the reasons and note joined; returning a Promise keeps the OK button loading until it settles */
  onOk?: (reason: string, detail: ReasonModalDetail) => void | PromiseLike<unknown>;
  /** On cancel */
  onCancel?: (e: ModalCancelEvent) => void;
  /** OK button text. @default 'OK' */
  okText?: ReactNode;
  /** Red OK button (reject). @default false */
  danger?: boolean;
  /** Note length limit. @default 500 */
  maxLength?: number;
  /** Override built-in texts */
  locale?: ComponentLocaleProp<'ReasonModal'>;
}

const DEFAULT_LOCALE = {
  quickReasons: 'Common reasons',
  note: 'Note',
  placeholder: 'Explain what needs to change',
  required: 'Please give a reason',
  cancel: 'Cancel',
};

// parts that belong to the Modal underneath and are passed on to it
const MODAL_PARTS: ModalPart[] = ['root', 'mask', 'wrapper', 'header', 'title', 'close', 'body', 'footer'];
const pick = <V,>(map: Partial<Record<string, V>> | undefined, keys: readonly string[]): Partial<Record<string, V>> | undefined => {
  if (!map) return undefined;
  const out: Partial<Record<string, V>> = {};
  for (const k of keys) if (map[k] != null) out[k] = map[k];
  return out;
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
 * @param {object} classNames / styles  class / style per part. Dialog parts, passed on to the Modal: root (the panel),
 *        mask, wrapper, header, title, close, body, footer (data-slot="modal-<part>"). Own parts: description,
 *        reasons, reasons-label, reason, label, note, error (data-slot="reason-modal-<part>")
 * className / style / id / aria-* reach the dialog panel.
 * Defaults for every ReasonModal can come from <ConfigProvider components={{ ReasonModal: {...} }}>.
 */
export default function ReasonModal(props: ReasonModalProps) {
  const {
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
  className,
  style,
  classNames,
  styles,
  ...rest
  } = useComponentProps('ReasonModal', props);
  const slot = slots('reason-modal', { classNames, styles });
  const locale = useComponentLocale('ReasonModal', DEFAULT_LOCALE, localeProp);
  const [picked, setPicked] = useState<string[]>([]);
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
  const toggle = (r: string) => {
    setPicked((p) => (p.includes(r) ? p.filter((x) => x !== r) : [...p, r]));
    setError(false);
  };

  const ok = async () => {
    if (required && !reasonText) {
      setError(true);
      return;
    }
    const result = onOk?.(reasonText, { reasons: picked, note: note.trim() }) as PromiseLike<unknown> | undefined;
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
      {...rest}
      className={className}
      style={style}
      classNames={pick(classNames, MODAL_PARTS)}
      styles={pick(styles, MODAL_PARTS)}
    >
      {description && <div {...slot('description', 'mb-4 text-sm text-ink/70 dark:text-ink-dark/70')}>{description}</div>}
      {reasons.length > 0 && (
        <div {...slot('reasons', 'mb-4')}>
          <div {...slot('reasons-label', 'mb-2 text-sm text-ink/70 dark:text-ink-dark/70')}>{locale.quickReasons}</div>
          <div className="flex flex-wrap gap-2">
            {reasons.map((r) => (
              <Button
                key={r}
                size="small"
                shape="round"
                variant={picked.includes(r) ? 'filled' : 'outlined'}
                color={picked.includes(r) ? (danger ? 'danger' : 'primary') : 'default'}
                aria-pressed={picked.includes(r)}
                className={slot.cls('reason')}
                style={slot.sty('reason')}
                onClick={() => toggle(r)}
              >
                {r}
              </Button>
            ))}
          </div>
        </div>
      )}
      <label htmlFor={noteId} {...slot('label', 'mb-2 block text-sm text-ink/70 dark:text-ink-dark/70')}>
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
        className={slot.cls('note')}
        style={slot.sty('note')}
      />
      {error && (
        <div role="alert" {...slot('error', 'mt-1 text-sm text-danger dark:text-danger-light')}>
          {locale.required}
        </div>
      )}
    </Modal>
  );
}
