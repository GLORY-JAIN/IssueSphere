import { BarChart3 } from 'lucide-react';

export const WeeklyProductivityChart = ({ weeklyProductivity }) => {
  const days = weeklyProductivity?.days || [];
  const totalCreated = weeklyProductivity?.totalCreated || 0;
  const totalResolved = weeklyProductivity?.totalResolved || 0;
  const netChange = weeklyProductivity?.netChange || 0;
  const hasActivity = Boolean(weeklyProductivity?.hasActivity);

  const maxValue = Math.max(
    1,
    ...days.map((d) => Math.max(d.created || 0, d.resolved || 0))
  );

  // Pure SVG chart dimensions
  const chartWidth = 420;
  const chartHeight = 172;
  const padLeft = 28;
  const padRight = 10;
  const padTop = 14;
  const padBottom = 26;
  const innerWidth = chartWidth - padLeft - padRight;
  const innerHeight = chartHeight - padTop - padBottom;
  const groupWidth = days.length > 0 ? innerWidth / days.length : innerWidth;
  const barWidth = Math.min(16, Math.max(8, groupWidth * 0.26));

  return (
    <section
      aria-label="Weekly Productivity Analytics"
      className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-cyan-500" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Weekly Productivity
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Issues created vs. resolved over the last 7 days
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span className="h-2.5 w-2.5 rounded-sm bg-violet-500" />
            Created <strong className="tabular-nums text-[var(--text-primary)]">{totalCreated}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            Resolved <strong className="tabular-nums text-[var(--text-primary)]">{totalResolved}</strong>
          </span>
        </div>
      </div>

      {!hasActivity ? (
        <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 px-4 py-8 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            No activity recorded in the last 7 days
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Issue creation and resolution counts will chart here automatically.
          </p>
        </div>
      ) : (
        <div className="mt-4">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="h-48 w-full overflow-visible"
            role="img"
            aria-label={`Weekly productivity bar chart showing ${totalCreated} created and ${totalResolved} resolved issues`}
          >
            {[0, 0.5, 1].map((ratio) => {
              const y = padTop + innerHeight * (1 - ratio);
              const tickVal = Math.round(maxValue * ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={chartWidth - padRight}
                    y2={y}
                    stroke="currentColor"
                    strokeDasharray={ratio === 0 ? undefined : '3 3'}
                    className="text-[var(--border-subtle)]"
                  />
                  <text
                    x={padLeft - 6}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-[var(--text-muted)] text-[10px]"
                  >
                    {tickVal}
                  </text>
                </g>
              );
            })}

            {days.map((day, idx) => {
              const centerX = padLeft + groupWidth * idx + groupWidth / 2;
              const createdHeight = Math.max(
                day.created > 0 ? 4 : 0,
                (day.created / maxValue) * innerHeight
              );
              const resolvedHeight = Math.max(
                day.resolved > 0 ? 4 : 0,
                (day.resolved / maxValue) * innerHeight
              );
              const baselineY = padTop + innerHeight;

              return (
                <g key={day.date}>
                  <rect
                    x={centerX - barWidth - 2}
                    y={baselineY - createdHeight}
                    width={barWidth}
                    height={createdHeight}
                    rx="3"
                    className="fill-violet-500 transition-opacity hover:opacity-80"
                  >
                    <title>{`${day.date}: ${day.created} created`}</title>
                  </rect>
                  <rect
                    x={centerX + 2}
                    y={baselineY - resolvedHeight}
                    width={barWidth}
                    height={resolvedHeight}
                    rx="3"
                    className="fill-emerald-500 transition-opacity hover:opacity-80"
                  >
                    <title>{`${day.date}: ${day.resolved} resolved`}</title>
                  </rect>
                  <text
                    x={centerX}
                    y={chartHeight - 6}
                    textAnchor="middle"
                    className="fill-[var(--text-muted)] text-[10px] font-medium"
                  >
                    {day.label}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="mt-2 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
            <span>
              Window: {weeklyProductivity.windowStart} to {weeklyProductivity.windowEnd}
            </span>
            <span
              className={`font-medium ${
                netChange <= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              Net backlog: {netChange > 0 ? `+${netChange}` : netChange}
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
