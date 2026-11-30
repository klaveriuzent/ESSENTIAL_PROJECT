/**
 * Page footer.
 * @param children left content (e.g. copyright)
 * @param extra    right content, hidden on very small screens (same name as Card `extra`)
 */
export default function AppFooter({ children, extra }) {
  return (
    <footer className="flex items-center justify-between gap-4 border-t border-line bg-surface p-4 text-ink/75 dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark/75">
      <div>{children}</div>
      {extra && <div className="hidden sm:block">{extra}</div>}
    </footer>
  );
}
