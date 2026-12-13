import { z } from 'zod';
import { email, objectId } from '../fields.js';

const confirmPassword = z.string().min(1).max(100);

export const createPlatformStaffSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(80),
    email,
    phone: z.string().trim().max(30).optional(),
    password: z.string().min(8).max(100).optional(),
    confirmPassword,
  }),
});

export const updatePlatformStaffSchema = z.object({
  params: z.object({ staffId: objectId }),
  body: z.object({
    name: z.string().trim().min(1).max(80).optional(),
    phone: z.string().trim().max(30).optional(),
    password: z.string().min(8).max(100).optional(),
    confirmPassword,
  }).refine(
    (body) => Object.keys(body).some((key) => key !== 'confirmPassword'),
    'No changes',
  ),
});

export const platformStaffParamsSchema = z.object({
  params: z.object({ staffId: objectId }),
  body: z.object({
    confirmPassword,
  }),
});
