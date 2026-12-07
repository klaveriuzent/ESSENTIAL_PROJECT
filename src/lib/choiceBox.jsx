import { forwardRef } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { CHOICE_PARTS, choiceInputClass } from '@klaveriuzent/essential-ui-core/recipes/choice.js';
import { Check, Minus } from './icons.jsx';

// Shared look of the kit's checkbox and radio (recipes/choice.js in the core package): a styled native
// input (keyboard, forms and screen readers keep working) with the mark drawn on top.

/**
 * The input plus its mark. Extra props go to the <input>; className to the wrapper.
 * `slot` (optional, from slots() of the component using it) marks the input as part 'control' and the
 * mark as part 'indicator', so their classNames / styles reach them.
 */
const ChoiceBox = forwardRef(function ChoiceBox({ type = 'checkbox', className, slot, ...props }, ref) {
  const part = (name, base) => (slot ? slot(name, base) : { className: base });
  return (
    <span className={cx(CHOICE_PARTS.wrapper, className)}>
      <input ref={ref} type={type} {...part('control', choiceInputClass(type))} {...props} />
      {type === 'radio' ? (
        <span aria-hidden="true" {...part('indicator', CHOICE_PARTS.dot)} />
      ) : (
        <>
          <Check aria-hidden="true" strokeWidth={3.5} {...part('indicator', CHOICE_PARTS.check)} />
          <Minus aria-hidden="true" strokeWidth={3.5} {...part('indicator', CHOICE_PARTS.dash)} />
        </>
      )}
    </span>
  );
});

export default ChoiceBox;
