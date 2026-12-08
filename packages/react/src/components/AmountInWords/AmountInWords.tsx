import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { terbilang } from '@klaveriuzent/essential-ui-core/AmountInWords/terbilang.js';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, ReactNode } from 'react';
import type { TerbilangCase } from '@klaveriuzent/essential-ui-core/AmountInWords/terbilang.js';

export type { TerbilangCase };

/** Parts of an AmountInWords (classNames / styles keys; data-slot="amount-in-words-<part>"). */
export type AmountInWordsPart = 'root' | 'label' | 'text';

export interface AmountInWordsProps extends Omit<HTMLAttributes<HTMLParagraphElement>, 'className' | 'style' | 'children'>, PartProps<AmountInWordsPart> {
  /** The amount; strings keep very large values exact */
  value?: number | bigint | string | null;
  /** Language of the words; default ConfigProvider global.lang, otherwise en */
  lang?: 'id' | 'en';
  /** Word after the amount; '' for none. @default 'rupiah' */
  currency?: string;
  /** Decimals as "point two five" or as cents ("twenty-five sen"). @default 'point' */
  fraction?: 'point' | 'cents';
  /** Word for cents. @default 'sen' */
  centWord?: string;
  /** Decimals kept (rounded half up). @default 2 */
  precision?: number;
  /** Capitalization. @default 'sentence' */
  capitalize?: TerbilangCase;
  /** Text appended at the end, e.g. "only" */
  suffix?: string;
  /** Text before the words; false hides it. @default locale.label */
  label?: ReactNode | false;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'AmountInWords'>;
}

const DEFAULT_LOCALE = {
  label: 'In words',
};

/**
 * An amount written out in words, as on printed invoices and payment vouchers:
 * "Satu juta dua ratus lima puluh ribu rupiah" / "One million two hundred fifty thousand rupiah".
 *
 * @param {number|bigint|string} value     the amount; strings keep very large values exact
 * @param {'id'|'en'} lang                 language of the words; default the ConfigProvider `global.lang`, else 'en'
 * @param {string} currency                word after the amount, default 'rupiah'; '' for none
 * @param {'point'|'cents'} fraction       decimals as "koma dua lima" (default) or as cents ("dua puluh lima sen")
 * @param {string} centWord                word for cents, default 'sen'
 * @param {number} precision               decimals kept, default 2
 * @param {'sentence'|'title'|'upper'|'lower'} capitalize   default 'sentence'
 * @param {string} suffix                  appended text, e.g. 'saja' / 'only'
 * @param {ReactNode|false} label          text before the words, default locale.label; false hides it
 * @param {object} locale                  override texts ({ label })
 * @param {object} classNames / styles     class / style per part: root, label, text
 *                                         (parts carry data-slot="amount-in-words-<part>")
 * Defaults for every AmountInWords can come from <ConfigProvider components={{ AmountInWords: {...} }}>.
 */
export default function AmountInWords(props: AmountInWordsProps) {
  const {
    value,
    lang: langProp,
    currency = 'rupiah',
    fraction = 'point',
    centWord = 'sen',
    precision = 2,
    capitalize = 'sentence',
    suffix,
    label,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest
  } = useComponentProps('AmountInWords', props);
  const slot = slots('amount-in-words', { className, style, classNames, styles });
  const locale = useComponentLocale('AmountInWords', DEFAULT_LOCALE, localeProp);
  const fmt = useFormatLocale();
  const lang = langProp ?? (fmt.lang === 'id' ? 'id' : 'en');
  let text = '';
  try {
    text = value == null || value === '' ? '' : terbilang(value, { lang, currency, fraction, centWord, precision, capitalize, suffix });
  } catch {
    text = '';
  }
  const shownLabel = label === undefined ? locale.label : label;
  return (
    <p {...slot('root', 'text-sm leading-relaxed text-ink dark:text-ink-dark')} {...rest}>
      {shownLabel !== false && shownLabel != null && <span {...slot('label', 'mr-1 text-ink/65 dark:text-ink-dark/65')}>{shownLabel}:</span>}
      <span {...slot('text', 'italic')}>{text}</span>
    </p>
  );
}
