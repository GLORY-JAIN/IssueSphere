import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowUpRight, Info } from 'lucide-react';
import { Badge } from '../common/Badge';

const STATUS_META = {
  healthy: {
    label: 'Healthy',
    variant: 'emerald',
    stroke: 'stroke-emerald-500',
    text: 'text-emerald-600 dark:text-emerald-400',
  },
  at_risk: {
    label: 'At Risk',
    variant: 'amber',
    stroke: 'stroke-amber-500',
    text: 'text-amber-600 dark:text-amber-400',
  },
  critical: {
    label: 'Critical',
    variant: 'red',
    stroke: 'stroke-rose-500',
    text: 'text-rose-600 dark:text-rose-400',
  },
  insufficient_data: {
    label: 'No Data Yet',
    variant: 'slate',
    stroke: 'stroke-slate-400 dark:stroke-slate-600',
    text: 'text-[var(--text-muted)]',
  },
};

export const HealthScoreCard = ({ health }) => {
  const projects = health?.projects || [];
  const [selectedId, setSelectedId] = useState('portfolio');

  const activeProject = useMemo(() => {
    if (selectedId === 'portfolio') return null;
    return projects.find((p) => p.projectId === selectedId) || null;
  }, [projects, selectedId]);

  const displayScore = activeProject ? activeProject.score : health?.overallScore ?? null;
  const displayStatus = activeProject
    ? activeProject.status
    : health?.overallStatus || 'insufficient_data';
  const meta = STATUS_META[displayStatus] || STATUS_META.insufficient_data;

  // Compute aggregate or selected breakdown cleanly
  const breakdownItems = useMemo(() => {
    if (activeProject) {
      return Object.entries(activeProject.breakdown || {}).map(([key, item]) => ({
        key,
        ...item,
      }));
    }

    const scoredProjects = projects.filter((p) => p.score !== null);
    if (scoredProjects.length === 0) {
      return [];
    }

    const keys = ['completionRate', 'onTimeRate', 'criticalHealth', 'assignmentCoverage'];
    return keys.map((key) => {
      const valid = scoredProjects.filter(
        (p) => p.breakdown?.[key]?.score !== null && p.breakdown?.[key]?.score !== undefined
      );
      if (valid.length === 0) {
        const sample = scoredProjects[0]?.breakdown?.[key];
        return {
          key,
          label: sample?.label || key,
          score: null,
          weight: 0,
          baseWeight: sample?.baseWeight || 0,
          detail: 'No due dates configured across active projects',
        };
      }
      const totalIssues = valid.reduce((sum, p) => sum + p.totalIssues, 0) || valid.length;
      const weightedScore = Math.round(
        valid.reduce(
          (sum, p) => sum + p.breakdown[key].score * (p.totalIssues || 1),
          0
        ) / totalIssues
      );
      const baseWeight = valid[0].breakdown[key].baseWeight;
      return {
        key,
        label: valid[0].breakdown[key].label,
        score: weightedScore,
        weight: valid.length === scoredProjects.length ? valid[0].breakdown[key].weight : baseWeight,
        baseWeight,
        detail: `${valid.length} ${valid.length === 1 ? 'project' : 'projects'} measured`,
      };
    });
  }, [activeProject, projects]);

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const progress = displayScore !== null ? Math.max(0, Math.min(100, displayScore)) : 0;
  const dashOffset = circumference - (progress / 100) * circumference;

  return (
    <section
      aria-label="Project Health Score"
      className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-violet-500" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Project Health Score
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Weighted: 35% completion · 30% on-time · 20% critical · 15% assigned
          </p>
        </div>

        {projects.length > 0 && (
          <select
            aria-label="Select project for health score"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:border-violet-500 focus:outline-none"
          >
            <option value="portfolio">All projects ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.projectId} value={p.projectId}>
                {p.projectKey} — {p.projectName}
              </option>
            ))}
          </select>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 px-4 py-8 text-center">
          <Info className="h-6 w-6 text-[var(--text-muted)]" />
          <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
            No projects available yet
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Create a project and add issues to compute health metrics.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid gap-5 sm:grid-cols-[140px_1fr] sm:items-center">
          <div className="flex flex-col items-center justify-center">
            <div className="relative flex h-28 w-28 items-center justify-center">
              <svg className="h-28 w-28 -rotate-90" viewBox="0 0 108 108" role="img" aria-label={displayScore !== null ? `Health score ${displayScore} out of 100` : 'Insufficient data for health score'}>
                <circle
                  cx="54"
                  cy="54"
                  r={radius}
                  fill="none"
                  strokeWidth="9"
                  className="stroke-[var(--bg-subtle)]"
                />
                <circle
                  cx="54"
                  cy="54"
                  r={radius}
                  fill="none"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={displayScore !== null ? dashOffset : circumference}
                  className={`${meta.stroke} transition-all duration-500`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className={`text-2xl font-bold tabular-nums ${meta.text}`}>
                  {displayScore !== null ? displayScore : 'N/A'}
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  {displayScore !== null ? '/ 100' : 'Empty'}
                </span>
              </div>
            </div>
            <Badge variant={meta.variant} className="mt-2">
              {meta.label}
            </Badge>
            {activeProject && (
              <Link
                to={`/projects/${activeProject.projectId}`}
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-violet-500 hover:underline"
              >
                Open {activeProject.projectKey}
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            )}
          </div>

          {displayScore === null ? (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 p-4">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Insufficient data to score
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {activeProject?.summary ||
                  'None of your accessible projects have issues yet. IssueSphere does not fabricate scores for empty projects.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {breakdownItems.map((factor) => {
                const factorPercent = factor.score !== null ? factor.score : 0;
                const barTone =
                  factor.score === null
                    ? 'bg-slate-400/50'
                    : factor.score >= 80
                      ? 'bg-emerald-500'
                      : factor.score >= 55
                        ? 'bg-amber-500'
                        : 'bg-rose-500';
                return (
                  <div key={factor.key}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[var(--text-primary)]">
                        {factor.label}{' '}
                        <span className="text-[var(--text-muted)]">
                          ({factor.weight > 0 ? `${factor.weight}%` : 'redistributed'})
                        </span>
                      </span>
                      <span className="font-semibold tabular-nums text-[var(--text-secondary)]">
                        {factor.score !== null ? `${factor.score}%` : 'N/A'}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barTone}`}
                        style={{ width: `${factorPercent}%` }}
                      />
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{factor.detail}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
