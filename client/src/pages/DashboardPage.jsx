import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bug,
  CheckSquare,
  FolderKanban,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { dashboardApi } from '../api/dashboard.api';
import { Button } from '../components/common/Button';
import { SkeletonCard, SkeletonList } from '../components/common/Skeleton';
import { StatCard } from '../components/dashboard/StatCard';
import { DistributionCard } from '../components/dashboard/DistributionCard';
import { IssueSummaryList } from '../components/dashboard/IssueSummaryList';
import { ProjectOverviewList } from '../components/dashboard/ProjectOverviewList';
import { ISSUE_PRIORITIES, ISSUE_STATUSES } from '../utils/constants';
import { getErrorMessage } from '../utils/formatters';

export const DashboardPage = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSummary = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await dashboardApi.getSummary();
      setSummary(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load dashboard summary'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const overview = summary?.overview || {
    totalProjects: 0,
    activeProjects: 0,
    totalIssues: 0,
    assignedIssues: 0,
    unassignedIssues: 0,
    overdueIssues: 0,
    myAssignedIssues: 0,
  };

  const statusItems = [
    {
      key: ISSUE_STATUSES.TODO,
      label: 'To Do',
      count: summary?.byStatus?.[ISSUE_STATUSES.TODO] || 0,
      barClass: 'bg-slate-400',
    },
    {
      key: ISSUE_STATUSES.IN_PROGRESS,
      label: 'In Progress',
      count: summary?.byStatus?.[ISSUE_STATUSES.IN_PROGRESS] || 0,
      barClass: 'bg-indigo-500',
    },
    {
      key: ISSUE_STATUSES.IN_REVIEW,
      label: 'In Review',
      count: summary?.byStatus?.[ISSUE_STATUSES.IN_REVIEW] || 0,
      barClass: 'bg-amber-500',
    },
    {
      key: ISSUE_STATUSES.DONE,
      label: 'Done',
      count: summary?.byStatus?.[ISSUE_STATUSES.DONE] || 0,
      barClass: 'bg-emerald-500',
    },
  ];

  const priorityItems = [
    {
      key: ISSUE_PRIORITIES.CRITICAL,
      label: 'Critical',
      count: summary?.byPriority?.[ISSUE_PRIORITIES.CRITICAL] || 0,
      barClass: 'bg-red-500',
    },
    {
      key: ISSUE_PRIORITIES.HIGH,
      label: 'High',
      count: summary?.byPriority?.[ISSUE_PRIORITIES.HIGH] || 0,
      barClass: 'bg-amber-500',
    },
    {
      key: ISSUE_PRIORITIES.MEDIUM,
      label: 'Medium',
      count: summary?.byPriority?.[ISSUE_PRIORITIES.MEDIUM] || 0,
      barClass: 'bg-indigo-500',
    },
    {
      key: ISSUE_PRIORITIES.LOW,
      label: 'Low',
      count: summary?.byPriority?.[ISSUE_PRIORITIES.LOW] || 0,
      barClass: 'bg-slate-400',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Welcome, {user?.name}</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Workspace overview across your projects, issue statuses, and priorities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/issues"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)]"
          >
            <CheckSquare className="h-4 w-4" />
            My Issues
          </Link>
          <Link
            to="/projects"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm shadow-violet-600/25 hover:from-violet-500 hover:to-purple-500"
          >
            <FolderKanban className="h-4 w-4" />
            Projects
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-6" role="status" aria-label="Loading workspace metrics">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <SkeletonList rows={4} />
            <SkeletonList rows={4} />
          </div>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-600 dark:text-rose-300 sm:flex-row sm:items-center"
        >
          <span>{error}</span>
          <Button variant="secondary" size="sm" onClick={loadSummary}>
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Total Projects"
              value={overview.totalProjects}
              subtitle={`${overview.activeProjects} active`}
              icon={FolderKanban}
              tone="indigo"
            />
            <StatCard
              title="Total Issues"
              value={overview.totalIssues}
              subtitle={`${overview.assignedIssues} assigned · ${overview.unassignedIssues} unassigned`}
              icon={Bug}
              tone="emerald"
            />
            <StatCard
              title="My Assigned"
              value={overview.myAssignedIssues}
              subtitle={`${summary?.myTasks?.length || 0} active open tasks`}
              icon={CheckSquare}
              tone="amber"
            />
            <StatCard
              title="Overdue Issues"
              value={overview.overdueIssues}
              subtitle={overview.overdueIssues > 0 ? 'Needs attention' : 'All on schedule'}
              icon={AlertTriangle}
              tone={overview.overdueIssues > 0 ? 'red' : 'emerald'}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <DistributionCard
              title="Issue Status Distribution"
              total={overview.totalIssues}
              items={statusItems}
            />
            <DistributionCard
              title="Issue Priority Distribution"
              total={overview.totalIssues}
              items={priorityItems}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <IssueSummaryList
              title="My Tasks"
              issues={summary?.myTasks || []}
              emptyText="You have no open tasks assigned right now."
              footerLink="/issues"
              footerLabel="View all my issues"
            />
            <IssueSummaryList
              title="Overdue Issues"
              issues={summary?.overdueIssues || []}
              emptyText="No overdue issues across your projects."
              highlightOverdue
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <IssueSummaryList
              title="Recently Created Issues"
              issues={summary?.recentIssues || []}
              emptyText="No issues created yet."
            />
            <ProjectOverviewList projects={summary?.projectStats || []} />
          </div>
        </>
      )}
    </div>
  );
};
