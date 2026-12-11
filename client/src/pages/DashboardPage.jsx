import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bug,
  CheckSquare,
  FolderKanban,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { dashboardApi } from '../api/dashboard.api';
import { analyticsApi } from '../api/analytics.api';
import { activityApi } from '../api/activity.api';
import { Button } from '../components/common/Button';
import { SkeletonCard, SkeletonList } from '../components/common/Skeleton';
import { StatCard } from '../components/dashboard/StatCard';
import { DistributionCard } from '../components/dashboard/DistributionCard';
import { IssueSummaryList } from '../components/dashboard/IssueSummaryList';
import { ProjectOverviewList } from '../components/dashboard/ProjectOverviewList';
import { HealthScoreCard } from '../components/analytics/HealthScoreCard';
import { WeeklyProductivityChart } from '../components/analytics/WeeklyProductivityChart';
import { WorkloadBalancerCard } from '../components/analytics/WorkloadBalancerCard';
import { SmartInsightsCard } from '../components/analytics/SmartInsightsCard';
import { ActivityTimeline } from '../components/analytics/ActivityTimeline';
import { ISSUE_PRIORITIES, ISSUE_STATUSES } from '../utils/constants';
import { getErrorMessage } from '../utils/formatters';

export const DashboardPage = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [summaryData, analyticsData, activityData] = await Promise.all([
        dashboardApi.getSummary(),
        analyticsApi.getOverview(),
        activityApi.getRecentActivity({ limit: 12 }),
      ]);
      setSummary(summaryData);
      setAnalytics(analyticsData);
      setActivities(Array.isArray(activityData) ? activityData : []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load dashboard analytics'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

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
      barClass: 'bg-violet-500',
    },
    {
      key: ISSUE_STATUSES.IN_REVIEW,
      label: 'In Review',
      count: summary?.byStatus?.[ISSUE_STATUSES.IN_REVIEW] || 0,
      barClass: 'bg-cyan-500',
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
      barClass: 'bg-rose-500',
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
      barClass: 'bg-violet-500',
    },
    {
      key: ISSUE_PRIORITIES.LOW,
      label: 'Low',
      count: summary?.byPriority?.[ISSUE_PRIORITIES.LOW] || 0,
      barClass: 'bg-slate-400',
    },
  ];

  const formattedToday = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Actions */}
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-violet-500/10 blur-3xl"
        />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/25 bg-violet-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-violet-600 dark:text-violet-300">
              <Sparkles className="h-3 w-3" />
              <span>Workspace Intelligence · {formattedToday}</span>
            </div>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Welcome, {user?.name}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Live project health, delivery velocity, team workload balance, and rule-based workflow insights.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={loadDashboard}
              disabled={isLoading}
              aria-label="Refresh dashboard"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Link
              to="/issues"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
            >
              <CheckSquare className="h-4 w-4 text-cyan-500" />
              My Issues
            </Link>
            <Link
              to="/projects"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm shadow-violet-600/25 transition hover:from-violet-500 hover:to-purple-500"
            >
              <FolderKanban className="h-4 w-4" />
              Projects
            </Link>
          </div>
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
          <Button variant="secondary" size="sm" onClick={loadDashboard}>
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
        </div>
      ) : (
        <>
          {/* Row 1: Core KPI Stat Cards */}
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

          {/* Row 2: Project Health Score + Weekly Productivity Chart */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <HealthScoreCard health={analytics?.health} />
            </div>
            <div className="lg:col-span-6">
              <WeeklyProductivityChart weeklyProductivity={analytics?.weeklyProductivity} />
            </div>
          </div>

          {/* Row 3: Rule-based Insights + Team Workload Balancer */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <SmartInsightsCard insightsData={analytics?.insights} />
            </div>
            <div className="lg:col-span-6">
              <WorkloadBalancerCard workload={analytics?.workload} />
            </div>
          </div>

          {/* Row 4: Recent Activity Timeline + Project Overview */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <ActivityTimeline activities={activities} />
            </div>
            <div className="lg:col-span-5">
              <ProjectOverviewList projects={summary?.projectStats || []} />
            </div>
          </div>

          {/* Row 5: Status & Priority Distributions */}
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

          {/* Row 6: Actionable Issue Feeds */}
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

          {summary?.recentIssues?.length > 0 && (
            <IssueSummaryList
              title="Recently Created Issues"
              issues={summary.recentIssues}
              emptyText="No issues created yet."
            />
          )}
        </>
      )}
    </div>
  );
};
