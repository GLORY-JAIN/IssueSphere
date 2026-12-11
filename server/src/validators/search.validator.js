const { z } = require('zod');

const globalSearchSchema = z.object({
  query: z.object({
    q: z
      .string({ required_error: 'Search query is required' })
      .trim()
      .min(1, 'Search query cannot be empty')
      .max(100, 'Search query cannot exceed 100 characters'),
    limit: z.coerce.number().int().min(1).max(15).optional().default(6),
  }),
});

module.exports = {
  globalSearchSchema,
};
