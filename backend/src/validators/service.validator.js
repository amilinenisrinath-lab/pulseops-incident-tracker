const { z } = require('zod');

const ServiceSchema = z.object({
  name: z.string().trim().min(2, 'Service name must be at least 2 characters'),
  slug: z.string().trim().min(1).optional(),
  tier: z.enum(['Tier-1', 'Tier-2', 'Tier-3']),
  ownerTeam: z.string().trim().min(1, 'Owner team is required'),
  runbookUrl: z.string().trim().url('Must be a valid URL').or(z.literal('')).optional(),
  runbookSteps: z.array(z.string().trim().min(1)).optional(),
});

const ServiceUpdateSchema = ServiceSchema.partial();

module.exports = {
  ServiceSchema,
  ServiceUpdateSchema,
};