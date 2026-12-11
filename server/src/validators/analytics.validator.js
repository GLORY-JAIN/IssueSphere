const { z } = require('zod');
const { objectIdSchema } = require('./project.validator');

const analyticsOverviewQuerySchema = z.object({
  query: z.object({
    tzOffsetMinutes: z.coerce
      .number()
      .int()
      .min(-840, 'Timezone offset cannot be less than -840 minutes')
      .max(840, 'Timezone offset cannot exceed 840 minutes')
      .optional()
      .default(0),
    overloadThreshold: z.coerce
      .number()
      .int()
      .min(1, 'Overload threshold must be at least 1')
      .max(100, 'Overload threshold cannot exceed 100')
      .optional(),
  }),
});

const projectHealthParamSchema = z.object({
  params: z.object({
    projectId: objectIdSchema,
  }),
});

const activityListQuerySchema = z.object({
  query: z.object({
    projectId: objectIdSchema.optional(),
    limit: z.coerce
      .number()
      .int()
      .min(1, 'Limit must be at least 1')
      .max(50, 'Limit cannot exceed 50')
      .optional()
      .default(15),
  }),
});

module.exports = {
  analyticsOverviewQuerySchema,
  projectHealthParamSchema,
  activityListQuerySchema,
};
