const { z } = require('zod');

const ServiceSchema = z.object({
  name: z.string().trim().min(1),
  slug: z.string().trim().min(1),
  tier: z.enum(['Tier-1', 'Tier-2', 'Tier-3']),
  ownerTeam: z.string().trim().min(1),
  runbookUrl: z.string().trim().optional(),
  runbookSteps: z.array(z.string().trim()).optional(),
});

const ServiceUpdateSchema = z.object({
  name: z.string().trim().min(1).optional(),
  slug: z.string().trim().min(1).optional(),
  tier: z.enum(['Tier-1', 'Tier-2', 'Tier-3']).optional(),
  ownerTeam: z.string().trim().min(1).optional(),
  runbookUrl: z.string().trim().optional(),
  runbookSteps: z.array(z.string().trim()).optional(),
});

module.exports = {
  ServiceSchema,
  ServiceUpdateSchema,
};