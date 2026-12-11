export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-12 text-center">
    {Icon && (
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
        <Icon className="h-6 w-6" />
      </div>
    )}
    <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
    {description && (
      <p className="mt-1 max-w-sm text-sm text-[var(--text-secondary)]">{description}</p>
    )}
    {action && <div className="mt-5">{action}</div>}
  </div>
);
