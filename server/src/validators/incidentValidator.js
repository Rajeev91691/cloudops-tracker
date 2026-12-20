import { z } from 'zod';
import {
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
} from '../models/Incident.js';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const createIncidentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(4, 'Incident title must be at least 4 characters')
    .max(120, 'Incident title must be at most 120 characters'),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(2000, 'Description must be at most 2000 characters'),
  service: z.string().regex(objectIdRegex, 'Select a valid service'),
  severity: z.enum(INCIDENT_SEVERITIES).optional().default('P3'),
  status: z.enum(INCIDENT_STATUSES).optional().default('Investigating'),
  assignee: z.string().trim().max(60).optional().default('Unassigned'),
  impactSummary: z.string().trim().max(500).optional().default(''),
  rootCause: z.string().trim().max(1000).optional().default(''),
  startedAt: z.string().datetime({ offset: true }).or(z.string().datetime()).optional(),
  author: z.string().trim().max(60).optional().default('On-Call Engineer'),
});

export const updateIncidentSchema = z
  .object({
    title: z.string().trim().min(4).max(120).optional(),
    description: z.string().trim().min(10).max(2000).optional(),
    service: z.string().regex(objectIdRegex, 'Select a valid service').optional(),
    severity: z.enum(INCIDENT_SEVERITIES).optional(),
    status: z.enum(INCIDENT_STATUSES).optional(),
    assignee: z.string().trim().max(60).optional(),
    impactSummary: z.string().trim().max(500).optional(),
    rootCause: z.string().trim().max(1000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const addTimelineEntrySchema = z.object({
  message: z
    .string()
    .trim()
    .min(3, 'Update message must be at least 3 characters')
    .max(1000, 'Update message must be at most 1000 characters'),
  status: z.enum(INCIDENT_STATUSES),
  author: z.string().trim().max(60).optional().default('On-Call Engineer'),
  rootCause: z.string().trim().max(1000).optional(),
});

export const listIncidentsQuerySchema = z.object({
  status: z.enum(INCIDENT_STATUSES).optional(),
  severity: z.enum(INCIDENT_SEVERITIES).optional(),
  service: z.string().regex(objectIdRegex, 'Invalid service filter').optional(),
  search: z.string().trim().max(80).optional(),
  sort: z
    .enum(['createdAt', '-createdAt', 'severity', 'updatedAt', '-updatedAt'])
    .optional()
    .default('-createdAt'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});
