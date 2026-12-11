import { AlertCircle, Users } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { Badge } from '../common/Badge';

const LOAD_STYLES = {
  overloaded: {
    label: 'Overloaded',
    badge: 'red',
    bar: 'bg-rose-500',
  },
  balanced: {
    label: 'Balanced',
    badge: 'indigo',
    bar: 'bg-violet-500',
  },
  available: {
    label: 'Available',
    badge: 'emerald',
    bar: 'bg-emerald-500',
  },
};

export const WorkloadBalancerCard = ({ workload }) => {
  const members = workload?.members || [];
  const threshold = workload?.threshold || 5;
  const unassigned = workload?.unassigned || { openCount: 0, criticalCount: 0, highCount: 0 };
  const maxOpen = Math.max(threshold, ...members.map((m) => m.openCount || 0));

  return (
    <section
      aria-label="Team Workload Balancer"
      className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-violet-500" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Team Workload Balancer
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Open issues per member · Overload threshold: &ge; {threshold} open
          </p>
        </div>

        <Badge variant={workload?.overloadedCount > 0 ? 'red' : 'slate'}>
          Avg {workload?.averageOpen ?? 0} / member
        </Badge>
      </div>

      {unassigned.openCount > 0 && (
        <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs">
          <div className="flex items-center gap-2 font-medium text-amber-700 dark:text-amber-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              {unassigned.openCount} unassigned open{' '}
              {unassigned.openCount === 1 ? 'issue' : 'issues'}
            </span>
          </div>
          {(unassigned.criticalCount > 0 || unassigned.highCount > 0) && (
            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
              {unassigned.criticalCount} critical · {unassigned.highCount} high
            </span>
          )}
        </div>
      )}

      {members.length === 0 ? (
        <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 px-4 py-8 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">No team members yet</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Project members and open workload distribution will appear here.
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {members.slice(0, 6).map((member) => {
            const style = LOAD_STYLES[member.loadLevel] || LOAD_STYLES.balanced;
            const widthPercent =
              maxOpen > 0 ? Math.min(100, Math.round((member.openCount / maxOpen) * 100)) : 0;

            return (
              <li
                key={member.userId}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar name={member.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {member.name}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {member.criticalCount} critical · {member.highCount} high ·{' '}
                        {member.overdueCount} overdue
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                      {member.openCount}
                    </span>
                    <Badge variant={style.badge}>{style.label}</Badge>
                  </div>
                </div>

                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
                    style={{ width: `${widthPercent}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
