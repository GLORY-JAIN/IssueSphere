const {
  computeProjectHealth,
  analyzeSmartInsights,
} = require('../../src/services/analytics.service');
const { ISSUE_PRIORITIES, ISSUE_STATUSES } = require('../../src/utils/constants');

describe('Analytics Service Unit Tests', () => {
  const sampleProject = {
    _id: '507f1f77bcf86cd799439011',
    key: 'CORE',
    name: 'Core Platform',
    status: 'active',
  };

  test('computeProjectHealth returns null score and insufficient_data for empty project', () => {
    const result = computeProjectHealth(sampleProject, undefined);

    expect(result.score).toBeNull();
    expect(result.status).toBe('insufficient_data');
    expect(result.totalIssues).toBe(0);
    expect(result.hasDueDateData).toBe(false);
    expect(result.breakdown.completionRate.score).toBeNull();
    expect(result.summary).toMatch(/no issues/i);
  });

  test('computeProjectHealth redistributes on-time weight transparently when no due dates exist', () => {
    const result = computeProjectHealth(sampleProject, {
      totalIssues: 4,
      doneIssues: 2,
      openIssues: 2,
      dueDatedIssues: 0,
      onTimeIssues: 0,
      openCriticalIssues: 0,
      overdueCriticalIssues: 0,
      assignedOpenIssues: 2,
    });

    expect(result.hasDueDateData).toBe(false);
    expect(result.breakdown.onTimeRate.score).toBeNull();
    expect(result.breakdown.onTimeRate.weight).toBe(0);
    expect(result.breakdown.completionRate.weight).toBe(50);
    // completion 50% * 50 + critical 100% * 28.6 + assigned 100% * 21.4 = 75
    expect(result.score).toBe(75);
    expect(result.status).toBe('at_risk');
  });

  test('computeProjectHealth computes exact 4-factor weighted score when due dates exist', () => {
    const result = computeProjectHealth(sampleProject, {
      totalIssues: 10,
      doneIssues: 8,
      openIssues: 2,
      dueDatedIssues: 5,
      onTimeIssues: 4,
      openCriticalIssues: 0,
      overdueCriticalIssues: 0,
      assignedOpenIssues: 2,
    });

    // completion 80*0.35 (28) + onTime 80*0.30 (24) + critical 100*0.20 (20) + assigned 100*0.15 (15) = 87
    expect(result.score).toBe(87);
    expect(result.status).toBe('healthy');
    expect(result.hasDueDateData).toBe(true);
    expect(result.breakdown.completionRate.score).toBe(80);
    expect(result.breakdown.onTimeRate.score).toBe(80);
    expect(result.breakdown.criticalHealth.score).toBe(100);
    expect(result.breakdown.assignmentCoverage.score).toBe(100);
  });

  test('analyzeSmartInsights detects overdue critical, unassigned urgent, stale review, overload, and low health', () => {
    const now = new Date('2026-12-11T12:00:00.000Z');
    const pastDue = new Date('2026-12-08T00:00:00.000Z');
    const staleUpdated = new Date('2026-12-01T00:00:00.000Z');

    const insights = analyzeSmartInsights({
      now,
      projectHealths: [
        {
          projectId: 'p1',
          projectKey: 'CORE',
          projectName: 'Core Platform',
          score: 42,
          summary: '1/3 dated issues on time · 1 overdue critical',
        },
      ],
      workload: {
        threshold: 5,
        members: [
          { userId: 'u1', name: 'Alice', openCount: 6, isOverloaded: true },
          { userId: 'u2', name: 'Bob', openCount: 0, isOverloaded: false },
        ],
      },
      openIssuesList: [
        {
          _id: 'i1',
          issueKey: 'CORE-1',
          project: 'p1',
          status: ISSUE_STATUSES.IN_PROGRESS,
          priority: ISSUE_PRIORITIES.CRITICAL,
          assignee: 'u1',
          dueDate: pastDue,
          updatedAt: now,
        },
        {
          _id: 'i2',
          issueKey: 'CORE-2',
          project: 'p1',
          status: ISSUE_STATUSES.TODO,
          priority: ISSUE_PRIORITIES.HIGH,
          assignee: null,
          dueDate: null,
          updatedAt: now,
        },
        {
          _id: 'i3',
          issueKey: 'CORE-3',
          project: 'p1',
          status: ISSUE_STATUSES.IN_REVIEW,
          priority: ISSUE_PRIORITIES.MEDIUM,
          assignee: 'u1',
          dueDate: null,
          updatedAt: staleUpdated,
        },
      ],
    });

    const rules = insights.map((i) => i.rule);
    expect(rules).toContain('overdue_critical_issues');
    expect(rules).toContain('unassigned_high_priority');
    expect(rules).toContain('stale_in_review');
    expect(rules).toContain('workload_imbalance');
    expect(rules).toContain('low_project_health');
    expect(insights.every((i) => i.severity && i.reason && i.link)).toBe(true);
  });

  test('analyzeSmartInsights returns empty list when no risk rules trigger', () => {
    const now = new Date('2026-12-11T12:00:00.000Z');
    const insights = analyzeSmartInsights({
      now,
      projectHealths: [{ projectId: 'p1', projectKey: 'CORE', score: 92 }],
      workload: {
        threshold: 5,
        members: [{ userId: 'u1', name: 'Alice', openCount: 2, isOverloaded: false }],
      },
      openIssuesList: [
        {
          _id: 'i1',
          issueKey: 'CORE-1',
          project: 'p1',
          status: ISSUE_STATUSES.IN_PROGRESS,
          priority: ISSUE_PRIORITIES.MEDIUM,
          assignee: 'u1',
          dueDate: new Date('2026-12-20T00:00:00.000Z'),
          updatedAt: now,
        },
      ],
    });

    expect(insights).toEqual([]);
  });
});
