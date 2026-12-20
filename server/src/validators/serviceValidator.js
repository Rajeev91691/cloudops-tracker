import { z } from 'zod';
import {
  SERVICE_CATEGORIES,
  SERVICE_ENVIRONMENTS,
  SERVICE_STATUSES,
} from '../models/Service.js';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const idParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid identifier format'),
});

export const createServiceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Service name must be at least 2 characters')
    .max(80, 'Service name must be at most 80 characters'),
  description: z.string().trim().max(300).optional().default(''),
  category: z.enum(SERVICE_CATEGORIES).optional().default('API'),
  environment: z.enum(SERVICE_ENVIRONMENTS).optional().default('Production'),
  ownerTeam: z
    .string()
    .trim()
    .min(2, 'Owner team must be at least 2 characters')
    .max(60, 'Owner team must be at most 60 characters'),
  status: z.enum(SERVICE_STATUSES).optional().default('Operational'),
  uptimeTarget: z.coerce.number().min(90).max(100).optional().default(99.9),
  region: z.string().trim().max(40).optional().default('ap-south-1'),
});

export const updateServiceSchema = createServiceSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'Provide at least one field to update' }
);

export const listServicesQuerySchema = z.object({
  status: z.enum(SERVICE_STATUSES).optional(),
  environment: z.enum(SERVICE_ENVIRONMENTS).optional(),
  category: z.enum(SERVICE_CATEGORIES).optional(),
  search: z.string().trim().max(80).optional(),
});
