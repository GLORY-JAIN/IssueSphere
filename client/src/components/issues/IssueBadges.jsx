import { Badge } from '../common/Badge';
import {
  ISSUE_PRIORITY_LABELS,
  ISSUE_STATUS_LABELS,
  ISSUE_TYPE_LABELS,
} from '../../utils/constants';

const TYPE_TONES = {
  bug: 'red',
  task: 'slate',
  feature: 'indigo',
  improvement: 'emerald',
};

const STATUS_TONES = {
  todo: 'slate',
  in_progress: 'indigo',
  in_review: 'amber',
  done: 'emerald',
};

const PRIORITY_TONES = {
  low: 'slate',
  medium: 'indigo',
  high: 'amber',
  critical: 'red',
};

export const IssueTypeBadge = ({ type }) => (
  <Badge tone={TYPE_TONES[type] || 'slate'}>{ISSUE_TYPE_LABELS[type] || type}</Badge>
);

export const IssueStatusBadge = ({ status }) => (
  <Badge tone={STATUS_TONES[status] || 'slate'}>{ISSUE_STATUS_LABELS[status] || status}</Badge>
);

export const IssuePriorityBadge = ({ priority }) => (
  <Badge tone={PRIORITY_TONES[priority] || 'slate'}>
    {ISSUE_PRIORITY_LABELS[priority] || priority}
  </Badge>
);
