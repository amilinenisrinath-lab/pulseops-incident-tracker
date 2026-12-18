const { z } = require('zod');

const CreateIncidentSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(150),
  description: z.string().trim().optional().default(''),
  serviceId: z.string().trim().min(1, 'Service is required'),
  severity: z.enum(['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4']),
  assignee: z.string().trim().optional().default(''),
});

const UpdateStatusSchema = z.object({
  status: z.enum(['Open', 'Investigating', 'Mitigated', 'Resolved']),
  rootCause: z.string().trim().optional(),
  message: z.string().trim().optional(),
  actor: z.string().trim().optional().default('On-Call Engineer'),
});

const AddTimelineSchema = z.object({
  message: z.string().trim().min(1, 'Timeline message is required'),
  actor: z.string().trim().optional().default('On-Call Engineer'),
});

module.exports = {
  CreateIncidentSchema,
  UpdateStatusSchema,
  AddTimelineSchema,
};