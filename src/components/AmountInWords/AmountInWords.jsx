import { cx } from '../../lib/cx.js';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.js';
import { terbilang } from './terbilang.js';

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
 */
export default function AmountInWords({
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
  ...rest
}) {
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
    <p className={cx('text-sm leading-relaxed text-ink dark:text-ink-dark', className)} {...rest}>
      {shownLabel !== false && shownLabel != null && <span className="mr-1 text-ink/65 dark:text-ink-dark/65">{shownLabel}:</span>}
      <span className="italic">{text}</span>
    </p>
  );
}
