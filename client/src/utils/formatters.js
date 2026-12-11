/**
 * Extracts a user-friendly error message from an Axios/API error.
 */
export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  return error?.response?.data?.message || error?.message || fallback;
};

/**
 * Maps backend field validation errors array into a { fieldName: message } dictionary.
 */
export const getFieldErrors = (error) => {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) {
    return {};
  }

  return list.reduce((acc, item) => {
    if (item?.field && item?.message && !acc[item.field]) {
      acc[item.field] = item.message;
    }
    return acc;
  }, {});
};

export const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const isIssueOverdue = (issue) => {
  if (!issue?.dueDate || issue.status === 'done') return false;
  const due = new Date(issue.dueDate);
  return !Number.isNaN(due.getTime()) && due.getTime() < Date.now();
};
