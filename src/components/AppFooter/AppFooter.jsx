import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

/**
 * Page footer.
 * @param children left content (e.g. copyright)
 * @param extra    right content, hidden on very small screens (same name as Card `extra`)
 * @param {object} classNames / styles   class / style per part: root, content, extra
 *                                       (parts carry data-slot="app-footer-<part>")
 * Defaults can come from <ConfigProvider components={{ AppFooter: {...} }}>.
 */
export default function AppFooter(props) {
  const { children, extra, className, style, classNames, styles, ...rest } = useComponentProps('AppFooter', props);
  const slot = slots('app-footer', { className, style, classNames, styles });
  return (
    <footer
      {...rest}
      {...slot('root', 'flex items-center justify-between gap-4 border-t border-line bg-surface p-4 text-ink/75 dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark/75')}
    >
      <div {...slot('content')}>{children}</div>
      {extra && <div {...slot('extra', 'hidden sm:block')}>{extra}</div>}
    </footer>
  );
}
