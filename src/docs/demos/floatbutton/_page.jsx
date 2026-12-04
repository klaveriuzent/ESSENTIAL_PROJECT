/** A small fake page the FloatButton demos float over. */
export function FakePage({ children, title = 'Daftar Purchase Request', className = 'h-72' }) {
  return (
    <div className={`relative mx-auto max-w-2xl overflow-hidden rounded-lg border border-line bg-page dark:border-line-dark dark:bg-page-dark ${className}`}>
      <div className="border-b border-line bg-surface px-4 py-2.5 text-sm font-semibold dark:border-line-dark dark:bg-surface-dark">{title}</div>
      <div className="grid gap-2 p-4">
        {['PR-2026-0311', 'PR-2026-0312', 'PR-2026-0313', 'PR-2026-0314'].map((no, i) => (
          <div key={no} className="flex items-center gap-3 rounded-md bg-surface px-3 py-2 text-sm shadow-sm dark:bg-surface-dark">
            <span className="font-medium">{no}</span>
            <span className="text-ink/60 dark:text-ink-dark/60">{['Laptop kerja', 'Helm safety', 'Printer laser', 'Paket ATK'][i]}</span>
            <span className="ml-auto h-2 w-16 rounded-full bg-black/[0.06] dark:bg-white/10" />
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}
