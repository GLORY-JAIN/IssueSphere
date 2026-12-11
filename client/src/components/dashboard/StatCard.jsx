const TONES = {
  indigo: 'bg-violet-500/15 text-violet-600 dark:text-violet-400',
  emerald: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  amber: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  red: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
};

export const StatCard = ({ title, value, subtitle, icon: Icon, tone = 'indigo' }) => (
  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm transition hover:border-[var(--border-strong)]">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-medium text-[var(--text-secondary)]">{title}</p>
        <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
          {value}
        </p>
        {subtitle && <p className="mt-1 text-xs text-[var(--text-muted)]">{subtitle}</p>}
      </div>
      {Icon && (
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${TONES[tone] || TONES.indigo}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  </div>
);
