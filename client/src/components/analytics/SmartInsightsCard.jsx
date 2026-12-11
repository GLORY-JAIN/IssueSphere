import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldAlert, SlidersHorizontal } from 'lucide-react';
import { Badge } from '../common/Badge';

const SEVERITY_META = {
  critical: {
    label: 'Critical',
    variant: 'red',
    border: 'border-rose-500/30 bg-rose-500/5',
  },
  warning: {
    label: 'Attention',
    variant: 'amber',
    border: 'border-amber-500/30 bg-amber-500/5',
  },
  info: {
    label: 'Info',
    variant: 'cyan',
    border: 'border-cyan-500/30 bg-cyan-500/5',
  },
};

export const SmartInsightsCard = ({ insightsData }) => {
  const items = insightsData?.items || [];
  const label = insightsData?.label || 'Rule-based Insights';

  return (
    <section
      aria-label="Rule-based Insights"
      className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-violet-500" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">{label}</h2>
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Deterministic workflow rules scanning deadlines, priorities, review age, and team load
          </p>
        </div>

        <Badge variant={items.length > 0 ? 'amber' : 'emerald'}>
          {items.length > 0 ? `${items.length} flagged` : 'All clear'}
        </Badge>
      </div>

      {items.length === 0 ? (
        <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 px-4 py-8 text-center">
          <CheckCircle2 className="h-7 w-7 text-emerald-500" />
          <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
            No workflow risks detected
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            No overdue critical issues, stale reviews, unassigned urgent tasks, or team overloads.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((insight) => {
            const meta = SEVERITY_META[insight.severity] || SEVERITY_META.info;
            return (
              <div
                key={insight.id}
                className={`rounded-xl border p-3.5 transition hover:border-[var(--border-strong)] ${meta.border}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--text-primary)]" />
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      {insight.title}
                    </h3>
                  </div>
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {insight.reason}
                </p>
                {insight.link && (
                  <div className="mt-2.5">
                    <Link
                      to={insight.link}
                      className="inline-flex items-center gap-1 text-xs font-medium text-violet-500 hover:underline"
                    >
                      {insight.actionLabel || 'Open'}
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
