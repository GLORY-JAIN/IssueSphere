const { z } = require('zod');
const { objectIdSchema } = require('./project.validator');
const { ISSUE_TYPES, ISSUE_STATUSES, ISSUE_PRIORITIES } = require('../utils/constants');

const nullableDateSchema = z
  .union([z.string().datetime({ offset: true }), z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    return new Date(val);
  });

const issueIdParamSchema = z.object({
  params: z.object({
    issueId: objectIdSchema,
  }),
});

const createIssueSchema = z.object({
  params: z.object({
    projectId: objectIdSchema,
  }),
  body: z.object({
    title: z
      .string({ required_error: 'Issue title is required' })
      .trim()
      .min(3, 'Title must be at least 3 characters')
      .max(200, 'Title cannot exceed 200 characters'),
    description: z
      .string()
      .trim()
      .max(5000, 'Description cannot exceed 5000 characters')
      .optional()
      .default(''),
    type: z.enum(Object.values(ISSUE_TYPES)).optional().default(ISSUE_TYPES.TASK),
    status: z.enum(Object.values(ISSUE_STATUSES)).optional().default(ISSUE_STATUSES.TODO),
    priority: z.enum(Object.values(ISSUE_PRIORITIES)).optional().default(ISSUE_PRIORITIES.MEDIUM),
    assignee: objectIdSchema.nullable().optional().default(null),
    dueDate: nullableDateSchema,
  }),
});

const updateIssueSchema = z.object({
  params: z.object({
    issueId: objectIdSchema,
  }),
  body: z
    .object({
      title: z
        .string()
        .trim()
        .min(3, 'Title must be at least 3 characters')
        .max(200, 'Title cannot exceed 200 characters')
        .optional(),
      description: z
        .string()
        .trim()
        .max(5000, 'Description cannot exceed 5000 characters')
        .optional(),
      type: z.enum(Object.values(ISSUE_TYPES)).optional(),
      status: z.enum(Object.values(ISSUE_STATUSES)).optional(),
      priority: z.enum(Object.values(ISSUE_PRIORITIES)).optional(),
      assignee: objectIdSchema.nullable().optional(),
      dueDate: nullableDateSchema,
    })
    .refine((data) => Object.values(data).some((val) => val !== undefined), {
      message: 'At least one field must be provided for update',
    }),
});

const sharedIssueQueryFields = {
  status: z.enum(Object.values(ISSUE_STATUSES)).optional(),
  priority: z.enum(Object.values(ISSUE_PRIORITIES)).optional(),
  type: z.enum(Object.values(ISSUE_TYPES)).optional(),
  search: z.string().trim().max(100).optional(),
  sort: z
    .enum(['newest', 'oldest', 'updated', 'priority_desc', 'priority_asc'])
    .optional()
    .default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
};

const listProjectIssuesSchema = z.object({
  params: z.object({
    projectId: objectIdSchema,
  }),
  query: z.object({
    ...sharedIssueQueryFields,
    assignee: z.union([z.literal('unassigned'), objectIdSchema]).optional(),
  }),
});

const listMyIssuesSchema = z.object({
  query: z.object(sharedIssueQueryFields),
});

module.exports = {
  issueIdParamSchema,
  createIssueSchema,
  updateIssueSchema,
  listProjectIssuesSchema,
  listMyIssuesSchema,
};
