import { forwardRef } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { Check, Minus } from './icons.jsx';

// Shared look of the kit's checkbox and radio: a styled native input (keyboard, forms and screen
// readers keep working) with the mark drawn on top. Checkbox: rounded square, white check on the
// primary fill (a dash when indeterminate). Radio: the whole circle fills, with a white dot.
const BASE = cx(
  'peer size-[18px] shrink-0 cursor-pointer appearance-none border-[1.5px] border-ink/30 bg-surface transition-colors',
  'enabled:hover:border-primary checked:border-primary checked:bg-primary aria-invalid:border-danger',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
  'disabled:cursor-not-allowed disabled:not-checked:bg-black/5',
  'dark:border-ink-dark/30 dark:bg-surface-dark dark:disabled:not-checked:bg-white/5'
);
const SHAPE = {
  checkbox: 'rounded-[5px] indeterminate:border-primary indeterminate:bg-primary',
  radio: 'rounded-full',
};
const MARK = 'pointer-events-none absolute inset-0 m-auto text-white opacity-0 transition-opacity';

/**
 * The input plus its mark. Extra props go to the <input>; className to the wrapper.
 * `slot` (optional, from slots() of the component using it) marks the input as part 'control' and the
 * mark as part 'indicator', so their classNames / styles reach them.
 */
const ChoiceBox = forwardRef(function ChoiceBox({ type = 'checkbox', className, slot, ...props }, ref) {
  const part = (name, base) => (slot ? slot(name, base) : { className: base });
  return (
    <span className={cx('relative inline-flex shrink-0', className)}>
      <input ref={ref} type={type} {...part('control', cx(BASE, SHAPE[type] ?? SHAPE.checkbox))} {...props} />
      {type === 'radio' ? (
        <span aria-hidden="true" {...part('indicator', cx(MARK, 'size-1.5 rounded-full bg-white peer-checked:opacity-100'))} />
      ) : (
        <>
          <Check aria-hidden="true" strokeWidth={3.5} {...part('indicator', cx(MARK, 'size-3 peer-[:checked:not(:indeterminate)]:opacity-100'))} />
          <Minus aria-hidden="true" strokeWidth={3.5} {...part('indicator', cx(MARK, 'size-3 peer-indeterminate:opacity-100'))} />
        </>
      )}
    </span>
  );
});

export default ChoiceBox;
