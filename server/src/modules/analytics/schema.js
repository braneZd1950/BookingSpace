import { z } from 'zod';
import { BILLING_PLANS, BILLING_STATUSES } from '../../models/Tenant.js';
import { USAGE_EVENT_TYPES } from '../../models/UsageEvent.js';
import { calendarDate, objectId } from '../fields.js';

export const trackEventSchema = z.object({
  body: z.object({
    type: z.enum(['page_view']),
    path: z.string().trim().min(1).max(200),
    tenantId: objectId.optional(),
  }),
});

export const platformSummarySchema = z.object({
  query: z.object({
    days: z.coerce.number().int().min(1).max(90).default(30),
  }),
});

export const platformListSchema = z.object({
  query: z.object({
    days: z.coerce.number().int().min(1).max(90).default(30),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    q: z.string().trim().max(80).optional().default(''),
  }),
});

export const platformActivitySchema = z.object({
  query: z.object({
    days: z.coerce.number().int().min(1).max(90).default(7),
    type: z.enum([
      'all',
      'actions',
      'page_view',
      'login_success',
      'register_success',
      'tenant_created',
      'member_created',
      'booking_created',
      'booking_cancelled',
      'booking_completed',
      'booking_no_show',
      'password_reset_requested',
      'admin_tenant_access',
      'admin_step_up',
    ]).default('actions'),
    limit: z.coerce.number().int().min(1).max(200).default(100),
  }),
});

export const studioSummarySchema = z.object({
  params: z.object({ tenantId: objectId }),
  query: z.object({
    days: z.coerce.number().int().min(1).max(90).default(30),
  }),
});

export const allowedClientTypes = USAGE_EVENT_TYPES.filter((type) => type === 'page_view');

export const billingTenantParamsSchema = z.object({
  params: z.object({ tenantId: objectId }),
});

export const updateBillingSchema = z.object({
  params: z.object({ tenantId: objectId }),
  body: z.object({
    status: z.enum(BILLING_STATUSES).optional(),
    plan: z.enum(BILLING_PLANS).optional(),
    validUntil: calendarDate.nullable().optional(),
    amount: z.number().min(0).optional(),
    currency: z.string().trim().min(3).max(3).optional(),
    note: z.string().trim().max(500).optional(),
    markPaid: z.boolean().optional(),
  }).refine((body) => Object.keys(body).length > 0, 'No changes'),
});

export const exportSealSchema = z.object({
  body: z.object({
    documentId: z.string().trim().min(8).max(80),
    contentHash: z.string().trim().regex(/^[a-f0-9]{64}$/i),
    title: z.string().trim().max(200).optional(),
    fileStem: z.string().trim().max(80).optional(),
    confirmPassword: z.string().min(1).max(100),
  }),
});

export const exportVerifySchema = z.object({
  body: z.object({
    documentId: z.string().trim().min(8).max(80),
    contentHash: z.string().trim().regex(/^[a-f0-9]{64}$/i),
    signedAt: z.string().trim().min(10).max(40),
    signature: z.string().trim().regex(/^[a-f0-9]{64}$/i),
    signerEmail: z.string().trim().email().max(200),
  }),
});
