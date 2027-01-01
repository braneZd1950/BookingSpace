import Booking from '../../models/Booking.js';
import Membership from '../../models/Membership.js';
import MembershipPlan from '../../models/MembershipPlan.js';
import Service, { serviceCapacity } from '../../models/Service.js';
import Tenant from '../../models/Tenant.js';
import TenantUser from '../../models/TenantUser.js';
import User from '../../models/User.js';
import { trackUsage } from '../../utils/analytics.js';
import { HttpError } from '../../utils/httpError.js';
import {
  sendMemberBookingCancelledEmail,
  sendMemberBookingConfirmedEmail,
  sendStaffBookingCancelledEmail,
  sendStaffBookingCreatedEmail,
} from '../../utils/mail.js';
import { notifyTenantStaff } from '../../utils/notify.js';
import { findActiveTenant } from '../../utils/activeTenant.js';
import { overlaps, withinCancellationWindow, zonedNow } from '../../utils/time.js';
import { createDoc, sessionOptions, withTransaction } from '../../utils/transaction.js';
import { MANAGE_ROLES, assertTenantLinkedUser, requireMember } from '../access.js';
import { assertEmailVerified } from '../auth/service.js';
import { assertPrivacyConsent } from '../consent/service.js';
import { assertBookableStaff, listPublicTrainers } from '../staff/service.js';
import { buildDaySlots, capacityModelFor } from '../sessions/slots.js';

function notFound(error) {
  if (error?.status === 403) {
    throw new HttpError(404, 'Not found', { code: 'NOT_FOUND' });
  }
  throw error;
}

function allowsService(plan, serviceId) {
  if (!plan?.allowedServiceIds?.length) return true;
  return plan.allowedServiceIds.some((id) => String(id) === String(serviceId));
}

function hasSessions(membership) {
  return membership.sessionsIncluded == null || membership.sessionsUsed < membership.sessionsIncluded;
}

/**
 * After insert, keep only the first `capacity` confirmed occupants for the slot.
 * Works without Mongo transactions (memory server / standalone).
 */
async function assertCapacityAfterCreate({
  tenantId,
  serviceId,
  date,
  startTime,
  endTime,
  capacity,
  capacityModel,
  durationMinutes,
  intervalMinutes,
  bookingId,
  session,
}) {
  const confirmed = await bind(
    Booking.find({
      tenantId,
      serviceId,
      date,
      status: 'CONFIRMED',
    }).select('_id startTime endTime').sort({ _id: 1 }),
    session,
  );

  const useOverlap = capacityModel === 'CONCURRENT'
    || (Number(intervalMinutes) > 0
      && Number(durationMinutes) > 0
      && Number(intervalMinutes) < Number(durationMinutes));

  const occupying = confirmed.filter((booking) => {
    if (useOverlap) {
      return overlaps(startTime, endTime, booking.startTime, booking.endTime);
    }
    return booking.startTime === startTime;
  });

  const keep = new Set(occupying.slice(0, Math.max(0, capacity)).map((row) => String(row._id)));
  if (keep.has(String(bookingId))) return;

  throw new HttpError(409, 'Slot is not available', { code: 'SLOT_UNAVAILABLE' });
}

/**
 * Reject a second CONFIRMED booking for the same trainer that overlaps in time.
 * Same service + same startTime is a group-class seat (capacity handles it).
 */
async function assertStaffFreeAfterCreate({
  tenantId,
  serviceId,
  staffId,
  date,
  startTime,
  endTime,
  bookingId,
  session,
}) {
  if (!staffId) return;
  const confirmed = await bind(
    Booking.find({
      tenantId,
      staffId,
      date,
      status: 'CONFIRMED',
    }).select('_id serviceId startTime endTime').sort({ _id: 1 }),
    session,
  );
  const clash = confirmed.find((row) => {
    if (String(row._id) === String(bookingId)) return false;
    if (!overlaps(startTime, endTime, row.startTime, row.endTime)) return false;
    const sameGroupSeat = String(row.serviceId) === String(serviceId)
      && row.startTime === startTime;
    return !sameGroupSeat;
  });
  if (clash) {
    throw new HttpError(409, 'Trainer is not available', { code: 'STAFF_UNAVAILABLE' });
  }
}

async function rollbackCreatedBooking(booking, sessionsDebited, membershipId, session) {
  await Booking.deleteOne({ _id: booking._id }, sessionOptions(session));
  if (sessionsDebited && membershipId) {
    await Membership.updateOne(
      { _id: membershipId, sessionsUsed: { $gt: 0 } },
      { $inc: { sessionsUsed: -1 } },
      sessionOptions(session),
    );
  }
}

function bind(query, session) {
  return session ? query.session(session) : query;
}

export function toBooking(booking) {
  const userDoc = booking.userId?.email || booking.userId?.name ? booking.userId : null;
  const serviceDoc = booking.serviceId?.name ? booking.serviceId : null;
  const staffDoc = booking.staffId?.name ? booking.staffId : null;

  return {
    id: booking._id,
    tenantId: booking.tenantId,
    serviceId: serviceDoc?._id || booking.serviceId,
    serviceName: serviceDoc?.name || undefined,
    serviceCapacity: serviceDoc?.capacity ?? undefined,
    userId: userDoc?._id || booking.userId,
    user: userDoc ? {
      id: userDoc._id,
      name: userDoc.name,
      email: userDoc.email || null,
    } : undefined,
    membershipId: booking.membershipId || null,
    staffId: staffDoc?._id || booking.staffId || null,
    staff: staffDoc ? {
      id: staffDoc._id,
      name: staffDoc.name,
    } : undefined,
    date: booking.date,
    startTime: booking.startTime,
    endTime: booking.endTime,
    status: booking.status,
    source: booking.source,
    cancelledAt: booking.cancelledAt || null,
    completedAt: booking.completedAt || null,
  };
}

async function staffAccess(user, tenantId) {
  try {
    await requireMember(user, tenantId, MANAGE_ROLES);
    return true;
  } catch (error) {
    return notFound(error);
  }
}

export async function createBooking(actor, input) {
  await assertEmailVerified(actor);
  assertPrivacyConsent(actor);
  const service = await Service.findOne({ _id: input.serviceId, active: true });
  const tenant = service ? await findActiveTenant(service.tenantId) : null;
  if (!service || !tenant) throw new HttpError(404, 'Not found', { code: 'NOT_FOUND' });
  if (tenant.discoverVisibility === 'public_contact' && String(input.userId || actor._id) === String(actor._id)) {
    throw new HttpError(403, 'Online booking is not available for this studio', {
      code: 'BOOKING_CONTACT_ONLY',
    });
  }

  let customerId = actor._id;
  if (input.userId && String(input.userId) !== String(actor._id)) {
    await requireMember(actor, tenant._id, MANAGE_ROLES);
    await assertTenantLinkedUser(tenant._id, input.userId);
    const customer = await User.findById(input.userId).select('_id');
    if (!customer) throw new HttpError(404, 'Customer not found', { code: 'NOT_FOUND' });
    customerId = customer._id;
  }

  const capacity = serviceCapacity(tenant, service);
  const capacityModel = capacityModelFor(tenant);
  let staffId = null;
  if (input.staffId) {
    staffId = await assertBookableStaff(tenant._id, input.staffId);
  } else if (tenant.niche !== 'courts' && (await listPublicTrainers(tenant._id)).length > 0) {
    throw new HttpError(400, 'Trainer is required', { code: 'STAFF_REQUIRED' });
  }

  const booking = await withTransaction(async (session) => {
    const confirmed = await bind(Booking.find({
      tenantId: tenant._id,
      serviceId: service._id,
      date: input.date,
      status: 'CONFIRMED',
    }).select('startTime endTime status'), session);

    const slots = buildDaySlots({
      workingHours: tenant.bookingSettings?.workingHours || [],
      blockedPeriods: tenant.bookingSettings?.blockedPeriods || [],
      durationMinutes: service.durationMinutes,
      intervalMinutes: service.slotIntervalMinutes,
      capacity,
      capacityModel,
      date: input.date,
      now: zonedNow(tenant.timezone || 'Europe/Zagreb'),
      bookings: confirmed,
    });
    const slot = slots.find((item) => item.startTime === input.startTime);
    if (!slot || slot.status !== 'AVAILABLE') {
      throw new HttpError(409, 'Slot is not available', { code: 'SLOT_UNAVAILABLE' });
    }

    const ownBookings = await bind(Booking.find({
      tenantId: tenant._id,
      userId: customerId,
      date: input.date,
      status: 'CONFIRMED',
    }).select('startTime endTime'), session);

    const conflict = ownBookings.some((item) => overlaps(
      slot.startTime,
      slot.endTime,
      item.startTime,
      item.endTime,
    ));
    if (conflict) throw new HttpError(409, 'Conflicting booking', { code: 'BOOKING_CONFLICT' });

    let membershipId;
    let sessionsDebited = false;
    if (service.membershipRequired) {
      const memberships = await bind(Membership.find({
        tenantId: tenant._id,
        userId: customerId,
        status: 'ACTIVE',
        validFrom: { $lte: input.date },
        validUntil: { $gte: input.date },
      }), session);
      const plans = await bind(MembershipPlan.find({
        _id: { $in: memberships.map((item) => item.membershipPlanId) },
      }), session);
      const plansById = new Map(plans.map((plan) => [String(plan._id), plan]));
      const chosen = memberships
        .filter((item) => hasSessions(item) && allowsService(plansById.get(String(item.membershipPlanId)), service._id))
        .sort((a, b) => a.validUntil.localeCompare(b.validUntil))[0];

      if (!chosen) {
        throw new HttpError(403, 'Membership required', { code: 'MEMBERSHIP_REQUIRED' });
      }

      if (chosen.sessionsIncluded != null) {
        const updated = await Membership.findOneAndUpdate(
          {
            _id: chosen._id,
            status: 'ACTIVE',
            sessionsIncluded: { $ne: null },
            $expr: { $lt: ['$sessionsUsed', '$sessionsIncluded'] },
          },
          { $inc: { sessionsUsed: 1 } },
          { returnDocument: 'after', ...sessionOptions(session) },
        );
        if (!updated) throw new HttpError(409, 'No sessions remaining', { code: 'NO_SESSIONS' });
        sessionsDebited = true;
      } else {
        const stillActive = await Membership.findOneAndUpdate(
          {
            _id: chosen._id,
            status: 'ACTIVE',
            validFrom: { $lte: input.date },
            validUntil: { $gte: input.date },
          },
          { $set: { updatedAt: new Date() } },
          { returnDocument: 'after', ...sessionOptions(session) },
        );
        if (!stillActive) {
          throw new HttpError(403, 'Membership required', { code: 'MEMBERSHIP_REQUIRED' });
        }
      }
      membershipId = chosen._id;
    }

    const existingLink = await bind(TenantUser.findOne({
      tenantId: tenant._id,
      userId: customerId,
    }), session);
    if (!existingLink) {
      await createDoc(TenantUser, {
        tenantId: tenant._id,
        userId: customerId,
        role: 'CUSTOMER',
        status: 'ACTIVE',
      }, session);
    }

    let created;
    try {
      created = await createDoc(Booking, {
        tenantId: tenant._id,
        serviceId: service._id,
        userId: customerId,
        membershipId,
        staffId: staffId || undefined,
        date: input.date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        status: 'CONFIRMED',
        source: String(customerId) === String(actor._id) ? 'CUSTOMER' : 'STAFF',
      }, session);
    } catch (error) {
      if (error?.code === 11000) {
        throw new HttpError(409, 'Conflicting booking', { code: 'BOOKING_CONFLICT' });
      }
      throw error;
    }

    try {
      await assertCapacityAfterCreate({
        tenantId: tenant._id,
        serviceId: service._id,
        date: input.date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        capacity,
        capacityModel,
        durationMinutes: service.durationMinutes,
        intervalMinutes: service.slotIntervalMinutes,
        bookingId: created._id,
        session,
      });
      await assertStaffFreeAfterCreate({
        tenantId: tenant._id,
        serviceId: service._id,
        staffId: staffId || undefined,
        date: input.date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        bookingId: created._id,
        session,
      });
    } catch (error) {
      await rollbackCreatedBooking(created, sessionsDebited, membershipId, session);
      throw error;
    }

    return created;
  });

  // Replica-set transactions use snapshot isolation: concurrent inserts are
  // invisible to each other, so the in-tx capacity check can miss overbook.
  // Re-check after commit (visible counts) and roll back the loser.
  try {
    await assertCapacityAfterCreate({
      tenantId: tenant._id,
      serviceId: service._id,
      date: booking.date,
      startTime: booking.startTime,
      endTime: booking.endTime,
      capacity,
      capacityModel,
      durationMinutes: service.durationMinutes,
      intervalMinutes: service.slotIntervalMinutes,
      bookingId: booking._id,
      session: null,
    });
    await assertStaffFreeAfterCreate({
      tenantId: tenant._id,
      serviceId: service._id,
      staffId: booking.staffId,
      date: booking.date,
      startTime: booking.startTime,
      endTime: booking.endTime,
      bookingId: booking._id,
      session: null,
    });
  } catch (error) {
    const removed = await Booking.findOneAndDelete({
      _id: booking._id,
      status: 'CONFIRMED',
    });
    if (removed?.membershipId) {
      await Membership.updateOne(
        {
          _id: removed.membershipId,
          sessionsIncluded: { $ne: null },
          sessionsUsed: { $gt: 0 },
        },
        { $inc: { sessionsUsed: -1 } },
      );
    }
    throw error;
  }

  trackUsage({
    type: 'booking_created',
    tenantId: tenant._id,
    userId: actor._id,
    role: actor.role,
    path: '/bookings',
  });

  const customer = await User.findById(booking.userId).select('name email');
  const memberName = customer?.name || customer?.email || 'Član';
  void notifyTenantStaff({
    tenantId: tenant._id,
    excludeUserId: actor._id,
    emailPrefKey: 'bookingEmail',
    pushPrefKey: 'bookingPush',
    type: 'booking_created',
    title: `Nova rezervacija · ${tenant.name}`,
    body: `${memberName} · ${service.name} · ${booking.date} ${booking.startTime}`,
    data: {
      bookingId: String(booking._id),
      date: booking.date,
      startTime: booking.startTime,
    },
    sendEmail: ({ to, contactName, studioName }) => sendStaffBookingCreatedEmail({
      to,
      contactName,
      studioName,
      memberName,
      serviceName: service.name,
      date: booking.date,
      startTime: booking.startTime,
      endTime: booking.endTime,
    }),
  });

  if (customer?.email) {
    try {
      await sendMemberBookingConfirmedEmail({
        to: customer.email,
        memberName,
        studioName: tenant.name,
        studioSlug: tenant.slug,
        serviceName: service.name,
        date: booking.date,
        startTime: booking.startTime,
        endTime: booking.endTime,
        cancelWindowMinutes: service.cancellationWindowMinutes,
      });
    } catch (error) {
      console.error('[mail] Potvrda članu nije poslana:', error?.message || error);
    }
  }

  return toBooking(booking);
}

export async function listMyBookings(user, limit) {
  const bookings = await Booking.find({ userId: user._id })
    .sort({ date: -1, startTime: -1 })
    .limit(limit)
    .populate('serviceId', 'name capacity')
    .populate('staffId', 'name');
  return bookings.map(toBooking);
}

export async function listTenantBookings(user, tenantId, query) {
  await requireMember(user, tenantId, MANAGE_ROLES);
  const filter = { tenantId };
  if (query.date) {
    filter.date = query.date;
  } else if (query.dateFrom || query.dateTo) {
    filter.date = {};
    if (query.dateFrom) filter.date.$gte = query.dateFrom;
    if (query.dateTo) filter.date.$lte = query.dateTo;
  }
  const bookings = await Booking.find(filter)
    .populate('userId', 'name email')
    .populate('serviceId', 'name capacity')
    .populate('staffId', 'name')
    .sort({ date: 1, startTime: 1 })
    .limit(query.limit);
  return bookings.map(toBooking);
}

async function loadManageable(actor, bookingId) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new HttpError(404, 'Not found', { code: 'NOT_FOUND' });
  const owns = String(booking.userId) === String(actor._id);
  if (!owns) await staffAccess(actor, booking.tenantId);
  return booking;
}

export async function cancelBooking(actor, bookingId) {
  const existing = await loadManageable(actor, bookingId);
  const [tenant, service] = await Promise.all([
    Tenant.findById(existing.tenantId),
    Service.findById(existing.serviceId),
  ]);
  if (!tenant || !service) throw new HttpError(404, 'Not found', { code: 'NOT_FOUND' });
  if (existing.status !== 'CONFIRMED') {
    throw new HttpError(409, 'Booking cannot be cancelled', { code: 'INVALID_STATE' });
  }

  const owns = String(existing.userId) === String(actor._id);
  let staff = false;
  if (!owns) {
    await staffAccess(actor, existing.tenantId);
    staff = true;
  }
  // Consent is required to create bookings, not to free a seat the member already holds.
  if (!owns) assertPrivacyConsent(actor);
  const now = zonedNow(tenant.timezone || 'Europe/Zagreb');
  const inWindow = withinCancellationWindow(
    now,
    existing.date,
    existing.startTime,
    service.cancellationWindowMinutes,
  );
  if (!inWindow && !staff) {
    throw new HttpError(403, 'Cancellation window has passed', { code: 'CANCELLATION_WINDOW' });
  }

  const booking = await withTransaction(async (session) => {
    const current = await Booking.findOneAndUpdate(
      { _id: bookingId, status: 'CONFIRMED' },
      { $set: { status: 'CANCELLED', cancelledAt: new Date() } },
      { returnDocument: 'after', ...sessionOptions(session) },
    );
    if (!current) throw new HttpError(409, 'Booking cannot be cancelled', { code: 'INVALID_STATE' });

    // Staff/studio cancel should restore the credit; member late-cancel does not.
    const shouldRefund = inWindow || staff;
    if (shouldRefund && current.membershipId) {
      await Membership.updateOne(
        {
          _id: current.membershipId,
          sessionsIncluded: { $ne: null },
          sessionsUsed: { $gt: 0 },
        },
        { $inc: { sessionsUsed: -1 } },
        sessionOptions(session),
      );
    }
    return current;
  });

  trackUsage({
    type: 'booking_cancelled',
    tenantId: existing.tenantId,
    userId: actor._id,
    role: actor.role,
    path: '/bookings',
  });

  const customer = await User.findById(existing.userId).select('name email');
  const memberName = customer?.name || customer?.email || 'Član';
  const cancelledByMember = owns;
  void notifyTenantStaff({
    tenantId: existing.tenantId,
    // Always alert trainers when a member cancels; if staff cancels, skip the actor.
    excludeUserId: cancelledByMember ? undefined : actor._id,
    emailPrefKey: 'cancelEmail',
    pushPrefKey: 'cancelPush',
    type: 'booking_cancelled',
    title: `Otkaz termina · ${tenant.name}`,
    body: `${memberName} · ${service.name} · ${existing.date} ${existing.startTime}`,
    data: {
      bookingId: String(existing._id),
      date: existing.date,
      startTime: existing.startTime,
      cancelledBy: actor.name || actor.email,
    },
    sendEmail: ({ to, contactName, studioName }) => sendStaffBookingCancelledEmail({
      to,
      contactName,
      studioName,
      memberName,
      serviceName: service.name,
      date: existing.date,
      startTime: existing.startTime,
      endTime: existing.endTime,
      cancelledBy: actor.name || actor.email,
    }),
  });

  if (customer?.email) {
    try {
      await sendMemberBookingCancelledEmail({
        to: customer.email,
        memberName,
        studioName: tenant.name,
        studioSlug: tenant.slug,
        serviceName: service.name,
        date: existing.date,
        startTime: existing.startTime,
        endTime: existing.endTime,
      });
    } catch (error) {
      console.error('[mail] Otkaz članu nije poslan:', error?.message || error);
    }
  }

  return toBooking(booking);
}

async function mark(actor, bookingId, status, stamp, usageType) {
  const existing = await loadManageable(actor, bookingId);
  await staffAccess(actor, existing.tenantId);
  const $set = { status };
  if (stamp) $set[stamp] = new Date();
  const booking = await Booking.findOneAndUpdate(
    { _id: bookingId, status: 'CONFIRMED' },
    { $set },
    { returnDocument: 'after' },
  );
  if (!booking) {
    throw new HttpError(409, 'Booking cannot be updated', { code: 'INVALID_STATE' });
  }
  if (usageType) {
    trackUsage({
      type: usageType,
      tenantId: booking.tenantId,
      userId: actor._id,
      role: actor.role,
      path: '/bookings',
    });
  }
  return toBooking(booking);
}

export function completeBooking(actor, bookingId) {
  return mark(actor, bookingId, 'COMPLETED', 'completedAt', 'booking_completed');
}

export function markNoShow(actor, bookingId) {
  return mark(actor, bookingId, 'NO_SHOW', null, 'booking_no_show');
}
