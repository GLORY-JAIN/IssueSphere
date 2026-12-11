const { z } = require('zod');
const { PROJECT_ROLES, PROJECT_STATUSES } = require('../utils/constants');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const objectIdSchema = z
  .string({ required_error: 'ID is required' })
  .regex(objectIdRegex, 'Invalid identifier format');

const projectIdParamSchema = z.object({
  params: z.object({
    projectId: objectIdSchema,
  }),
});

const listProjectsQuerySchema = z.object({
  query: z.object({
    status: z.enum(Object.values(PROJECT_STATUSES)).optional(),
    search: z.string().trim().max(100).optional(),
    sort: z.enum(['updated', 'newest', 'name_asc']).optional().default('updated'),
  }),
});

const createProjectSchema = z.object({
  body: z.object({
    name: z
      .string({ required_error: 'Project name is required' })
      .trim()
      .min(2, 'Project name must be at least 2 characters')
      .max(100, 'Project name cannot exceed 100 characters'),
    key: z
      .string({ required_error: 'Project key is required' })
      .trim()
      .toUpperCase()
      .regex(
        /^[A-Z][A-Z0-9]{1,5}$/,
        'Key must be 2-6 uppercase alphanumeric characters starting with a letter'
      ),
    description: z
      .string()
      .trim()
      .max(1000, 'Description cannot exceed 1000 characters')
      .optional()
      .default(''),
  }),
});

const updateProjectSchema = z.object({
  params: z.object({
    projectId: objectIdSchema,
  }),
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(2, 'Project name must be at least 2 characters')
        .max(100, 'Project name cannot exceed 100 characters')
        .optional(),
      description: z
        .string()
        .trim()
        .max(1000, 'Description cannot exceed 1000 characters')
        .optional(),
      status: z.enum(Object.values(PROJECT_STATUSES)).optional(),
    })
    .refine(
      (data) =>
        data.name !== undefined ||
        data.description !== undefined ||
        data.status !== undefined,
      { message: 'At least one field must be provided for update' }
    ),
});

const addMemberSchema = z.object({
  params: z.object({
    projectId: objectIdSchema,
  }),
  body: z
    .object({
      userId: objectIdSchema.optional(),
      email: z.string().trim().email('Please provide a valid email address').toLowerCase().optional(),
      role: z
        .enum([PROJECT_ROLES.LEAD, PROJECT_ROLES.MEMBER], {
          errorMap: () => ({ message: 'Member role must be either lead or member' }),
        })
        .optional()
        .default(PROJECT_ROLES.MEMBER),
    })
    .refine((data) => Boolean(data.userId || data.email), {
      message: 'Either userId or email is required',
    }),
});

const removeMemberSchema = z.object({
  params: z.object({
    projectId: objectIdSchema,
    userId: objectIdSchema,
  }),
});

module.exports = {
  objectIdSchema,
  projectIdParamSchema,
  listProjectsQuerySchema,
  createProjectSchema,
  updateProjectSchema,
  addMemberSchema,
  removeMemberSchema,
};
