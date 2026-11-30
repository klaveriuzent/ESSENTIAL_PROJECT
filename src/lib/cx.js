/** Join class names, skipping empty/false values. cx('a', ok && 'b') */
export const cx = (...classes) => classes.filter(Boolean).join(' ');
