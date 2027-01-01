import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Membership from '../models/Membership.js';
import Tenant from '../models/Tenant.js';
import TenantUser from '../models/TenantUser.js';
import UsageEvent from '../models/UsageEvent.js';
import User from '../models/User.js';
import env from '../config/env.js';
import { smtpConfigured, verifyMail } from './mail.js';
import { sanitizeAnalyticsPath } from './safeUrl.js';

const USAGE_COUNT_KEYS = [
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
];

function countsFromMap(counts = {}) {
  return Object.fromEntries(
    USAGE_COUNT_KEYS.map((key) => [key, counts[key] || 0]),
  );
}

function adminEmailBootstrapEnabled() {
  if (env.adminEmailBootstrap === true) return true;
  if (env.adminEmailBootstrap === false) return false;
  return env.nodeEnv !== 'production';
}

function emailOnAdminBootstrapList(user) {
  if (!adminEmailBootstrapEnabled()) return false;
  const allowed = env.adminEmails;
  if (!allowed.length) return false;
  return allowed.includes(String(user.email || '').toLowerCase());
}

/** Pristup platformi (/analitika, /admin): DB role, or temporary ADMIN_EMAILS bootstrap. */
export function isPlatformAdmin(user) {
  if (!user) return false;
  if (user.role === 'ADMIN' || user.role === 'PLATFORM_STAFF') return true;
  return emailOnAdminBootstrapList(user);
}

/** Upravljanje djelatnicima: ADMIN u bazi, ili bootstrap e-pošta izvan produkcije. */
export function isPlatformSuperAdmin(user) {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  return emailOnAdminBootstrapList(user);
}

function asObjectId(value) {
  if (value == null || value === '') return undefined;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value._id) return String(value._id);
  // Avoid ObjectId.id (Buffer) — prefer string form.
  return String(value);
}

export function trackUsage(input) {
  const doc = {
    type: input.type,
    path: input.path ? sanitizeAnalyticsPath(input.path) : undefined,
    tenantId: asObjectId(input.tenantId),
    userId: asObjectId(input.userId),
    role: input.role || undefined,
  };

  return UsageEvent.create(doc).catch((error) => {
    console.error('[analytics] track failed:', error?.message || error);
  });
}

function dayKey(date) {
  return date.toISOString().slice(0, 10);
}

export async function summarizeUsage({ tenantId = null, days = 30 } = {}) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const filter = { createdAt: { $gte: since } };
  if (tenantId) filter.tenantId = tenantId;

  const [byType, byDay, topPaths, total] = await Promise.all([
    UsageEvent.aggregate([
      { $match: filter },
      { $group: { _id: '$type', count: { $sum: 1 } } },
    ]),
    UsageEvent.aggregate([
      { $match: filter },
      {
        $group: {
          _id: {
            day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            type: '$type',
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.day': 1 } },
    ]),
    UsageEvent.aggregate([
      { $match: { ...filter, type: 'page_view', path: { $exists: true, $ne: '' } } },
      { $group: { _id: '$path', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 12 },
    ]),
    UsageEvent.countDocuments(filter),
  ]);

  const counts = Object.fromEntries(byType.map((row) => [row._id, row.count]));
  const daysMap = new Map();
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - i);
    daysMap.set(dayKey(d), {
      date: dayKey(d),
      page_view: 0,
      login_success: 0,
      booking_created: 0,
      booking_cancelled: 0,
      booking_completed: 0,
      booking_no_show: 0,
      member_created: 0,
      register_success: 0,
      tenant_created: 0,
    });
  }
  for (const row of byDay) {
    const bucket = daysMap.get(row._id.day);
    if (!bucket) continue;
    if (row._id.type in bucket) bucket[row._id.type] = row.count;
  }

  return {
    days,
    since: since.toISOString(),
    totalEvents: total,
    counts: countsFromMap(counts),
    series: [...daysMap.values()],
    topPaths: topPaths.map((row) => ({ path: row._id, count: row.count })),
  };
}

function calendarWindow(days) {
  const keys = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - i);
    keys.push(dayKey(d));
  }
  return {
    dateFrom: keys[0],
    dateTo: keys[keys.length - 1],
    keys,
  };
}

async function countUsageTypes({ tenantId, from, to }) {
  const match = {
    createdAt: { $gte: from, $lt: to },
  };
  if (tenantId) match.tenantId = tenantId;
  const rows = await UsageEvent.aggregate([
    { $match: match },
    { $group: { _id: '$type', count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((row) => [row._id, row.count]));
}

/**
 * Studio analytics: usage events + exclusive Booking status totals + daily booking series
 * + previous-period comparison. All scoped to one tenant.
 */
function emptyStatusCounts() {
  return {
    CONFIRMED: 0,
    CANCELLED: 0,
    COMPLETED: 0,
    NO_SHOW: 0,
  };
}

function statusCountsFromRows(rows) {
  const counts = emptyStatusCounts();
  for (const row of rows) {
    if (row._id in counts) counts[row._id] = row.count;
  }
  return counts;
}

function previousCalendarWindow(days) {
  const keys = [];
  for (let i = days * 2 - 1; i >= days; i -= 1) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - i);
    keys.push(dayKey(d));
  }
  return {
    dateFrom: keys[0],
    dateTo: keys[keys.length - 1],
    keys,
  };
}

export async function summarizeStudioAnalytics({ tenantId, days = 30 } = {}) {
  const usage = await summarizeUsage({ tenantId, days });
  const window = calendarWindow(days);
  const prevWindow = previousCalendarWindow(days);
  const since = new Date(usage.since);
  const previousFrom = new Date(since.getTime() - days * 24 * 60 * 60 * 1000);
  const oid = new mongoose.Types.ObjectId(String(tenantId));

  const bookingMatch = {
    tenantId: oid,
    date: { $gte: window.dateFrom, $lte: window.dateTo },
  };
  const previousBookingMatch = {
    tenantId: oid,
    date: { $gte: prevWindow.dateFrom, $lte: prevWindow.dateTo },
  };

  const [statusRows, dayStatusRows, previousStatusRows, previousCounts] = await Promise.all([
    Booking.aggregate([
      { $match: bookingMatch },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $match: bookingMatch },
      {
        $group: {
          _id: { date: '$date', status: '$status' },
          count: { $sum: 1 },
        },
      },
    ]),
    Booking.aggregate([
      { $match: previousBookingMatch },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    countUsageTypes({ tenantId, from: previousFrom, to: since }),
  ]);

  const bookingsByStatus = statusCountsFromRows(statusRows);
  const previousBookingsByStatus = statusCountsFromRows(previousStatusRows);
  const bookingsTotal = Object.values(bookingsByStatus).reduce((sum, n) => sum + n, 0);
  const previousBookingsTotal = Object.values(previousBookingsByStatus)
    .reduce((sum, n) => sum + n, 0);

  const bookingsSeriesMap = new Map(
    window.keys.map((date) => [date, {
      date,
      total: 0,
      ...emptyStatusCounts(),
    }]),
  );
  for (const row of dayStatusRows) {
    const bucket = bookingsSeriesMap.get(row._id.date);
    if (!bucket) continue;
    if (row._id.status in bucket) {
      bucket[row._id.status] = row.count;
      bucket.total += row.count;
    }
  }

  const compareKeys = [
    'page_view',
    'member_created',
    'booking_created',
    'booking_cancelled',
    'booking_completed',
    'booking_no_show',
  ];
  const comparison = Object.fromEntries(
    compareKeys.map((key) => [
      key,
      metric(usage.counts?.[key], previousCounts[key]),
    ]),
  );
  comparison.bookingsTotal = metric(bookingsTotal, previousBookingsTotal);
  for (const status of Object.keys(bookingsByStatus)) {
    comparison[status] = metric(
      bookingsByStatus[status],
      previousBookingsByStatus[status],
    );
  }

  return {
    ...usage,
    period: {
      days,
      dateFrom: window.dateFrom,
      dateTo: window.dateTo,
      previousFrom: prevWindow.dateFrom,
      previousTo: prevWindow.dateTo,
    },
    bookingsByStatus,
    bookingsTotal,
    bookingsSeries: [...bookingsSeriesMap.values()],
    comparison,
  };
}

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pageArgs({ limit = 50, page = 1 } = {}) {
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));
  const safePage = Math.min(1000, Math.max(1, Number(page) || 1));
  return { limit: safeLimit, page: safePage, skip: (safePage - 1) * safeLimit };
}

export async function listPlatformStudios({ days = 30, limit = 50, page = 1, q = '' } = {}) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const paging = pageArgs({ limit, page });
  const filter = {};
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { slug: rx }, { email: rx }];
  }
  const [total, tenants] = await Promise.all([
    Tenant.countDocuments(filter),
    Tenant.find(filter)
      .sort({ createdAt: -1 })
      .skip(paging.skip)
      .limit(paging.limit)
      .select('name slug niche nicheCustom email phone active createdAt'),
  ]);

  const ids = tenants.map((item) => item._id);
  const [members, bookings, views] = await Promise.all([
    Membership.aggregate([
      { $match: { tenantId: { $in: ids }, status: 'ACTIVE' } },
      { $group: { _id: '$tenantId', count: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      {
        $match: {
          tenantId: { $in: ids },
          createdAt: { $gte: since },
          status: { $in: ['CONFIRMED', 'COMPLETED', 'CANCELLED'] },
        },
      },
      {
        $group: {
          _id: { tenantId: '$tenantId', status: '$status' },
          count: { $sum: 1 },
        },
      },
    ]),
    UsageEvent.aggregate([
      {
        $match: {
          tenantId: { $in: ids },
          type: 'page_view',
          createdAt: { $gte: since },
        },
      },
      { $group: { _id: '$tenantId', count: { $sum: 1 } } },
    ]),
  ]);

  const memberMap = new Map(members.map((row) => [String(row._id), row.count]));
  const viewMap = new Map(views.map((row) => [String(row._id), row.count]));
  const bookingMap = new Map();
  for (const row of bookings) {
    const key = String(row._id.tenantId);
    const current = bookingMap.get(key) || { confirmed: 0, cancelled: 0, completed: 0 };
    if (row._id.status === 'CONFIRMED') current.confirmed = row.count;
    if (row._id.status === 'CANCELLED') current.cancelled = row.count;
    if (row._id.status === 'COMPLETED') current.completed = row.count;
    bookingMap.set(key, current);
  }

  const studios = tenants.map((tenant) => {
    const id = String(tenant._id);
    const book = bookingMap.get(id) || { confirmed: 0, cancelled: 0, completed: 0 };
    return {
      id,
      name: tenant.name,
      slug: tenant.slug,
      niche: tenant.niche,
      nicheCustom: tenant.nicheCustom || '',
      email: tenant.email || '',
      phone: tenant.phone || '',
      active: Boolean(tenant.active),
      createdAt: tenant.createdAt,
      activeMembers: memberMap.get(id) || 0,
      pageViews: viewMap.get(id) || 0,
      bookings: book.confirmed + book.completed,
      cancellations: book.cancelled,
    };
  });

  return {
    days,
    since: since.toISOString(),
    summary: {
      total,
      active: await Tenant.countDocuments({ ...filter, active: true }),
      inactive: await Tenant.countDocuments({ ...filter, active: false }),
      withMembers: studios.filter((item) => item.activeMembers > 0).length,
    },
    studios,
    page: paging.page,
    limit: paging.limit,
    total,
  };
}

export async function listPlatformUsers({ days = 30, limit = 50, page = 1, q = '' } = {}) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const paging = pageArgs({ limit, page });
  const filter = { deletedAt: null };
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip(paging.skip)
      .limit(paging.limit)
      .select('name email phone role createdAt'),
  ]);

  const ids = users.map((item) => item._id);
  const [links, logins] = await Promise.all([
    TenantUser.aggregate([
      { $match: { userId: { $in: ids }, status: 'ACTIVE' } },
      {
        $group: {
          _id: '$userId',
          studios: { $sum: 1 },
          asOwner: {
            $sum: { $cond: [{ $eq: ['$role', 'BUSINESS_OWNER'] }, 1, 0] },
          },
          asCustomer: {
            $sum: { $cond: [{ $eq: ['$role', 'CUSTOMER'] }, 1, 0] },
          },
        },
      },
    ]),
    UsageEvent.aggregate([
      {
        $match: {
          userId: { $in: ids },
          type: 'login_success',
          createdAt: { $gte: since },
        },
      },
      { $group: { _id: '$userId', count: { $sum: 1 } } },
    ]),
  ]);

  const linkMap = new Map(links.map((row) => [String(row._id), row]));
  const loginMap = new Map(logins.map((row) => [String(row._id), row.count]));

  const rows = users.map((user) => {
    const id = String(user._id);
    const link = linkMap.get(id) || { studios: 0, asOwner: 0, asCustomer: 0 };
    return {
      id,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      role: user.role,
      createdAt: user.createdAt,
      linkedStudios: link.studios || 0,
      ownsStudios: link.asOwner || 0,
      memberOfStudios: link.asCustomer || 0,
      logins: loginMap.get(id) || 0,
    };
  });

  return {
    days,
    since: since.toISOString(),
    summary: {
      total,
      owners: await User.countDocuments({ ...filter, role: 'BUSINESS_OWNER' }),
      customers: await User.countDocuments({ ...filter, role: 'CUSTOMER' }),
      admins: await User.countDocuments({ ...filter, role: 'ADMIN' }),
      staff: await User.countDocuments({ ...filter, role: 'STAFF' }),
      newInPeriod: await User.countDocuments({ ...filter, createdAt: { $gte: since } }),
    },
    users: rows,
    page: paging.page,
    limit: paging.limit,
    total,
  };
}

export async function listPlatformActivity({
  days = 7,
  type = 'actions',
  limit = 100,
} = {}) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const base = { createdAt: { $gte: since } };

  const feedFilter = { ...base };
  if (type === 'actions') {
    feedFilter.type = { $ne: 'page_view' };
  } else if (type && type !== 'all') {
    feedFilter.type = type;
  }

  const [byType, events] = await Promise.all([
    UsageEvent.aggregate([
      { $match: base },
      { $group: { _id: '$type', count: { $sum: 1 } } },
    ]),
    UsageEvent.find(feedFilter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('tenantId', 'name slug')
      .populate('userId', 'name email role')
      .lean(),
  ]);

  const counts = Object.fromEntries(byType.map((row) => [row._id, row.count]));
  const actionTotal = byType
    .filter((row) => row._id !== 'page_view')
    .reduce((sum, row) => sum + row.count, 0);

  return {
    days,
    since: since.toISOString(),
    filter: type,
    summary: {
      total: byType.reduce((sum, row) => sum + row.count, 0),
      actions: actionTotal,
      ...countsFromMap(counts),
    },
    events: events.map((item) => ({
      id: String(item._id),
      type: item.type,
      path: item.path || '',
      role: item.role || item.userId?.role || '',
      createdAt: item.createdAt,
      studio: item.tenantId ? {
        id: String(item.tenantId._id),
        name: item.tenantId.name,
        slug: item.tenantId.slug,
      } : null,
      user: item.userId ? {
        id: String(item.userId._id),
        name: item.userId.name,
        email: item.userId.email,
      } : null,
    })),
  };
}

async function countTypesBetween(from, to) {
  const rows = await UsageEvent.aggregate([
    { $match: { createdAt: { $gte: from, $lt: to } } },
    { $group: { _id: '$type', count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((row) => [row._id, row.count]));
}

function metric(current, previous) {
  const cur = current || 0;
  const prev = previous || 0;
  let deltaPct = null;
  if (prev > 0) deltaPct = Math.round(((cur - prev) / prev) * 100);
  else if (cur > 0) deltaPct = 100;
  return { current: cur, previous: prev, deltaPct };
}

export async function buildPlatformReports({ days = 30 } = {}) {
  const now = new Date();
  const currentFrom = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const previousFrom = new Date(currentFrom.getTime() - days * 24 * 60 * 60 * 1000);

  const [currentCounts, previousCounts, topStudios, newStudios, newUsers] = await Promise.all([
    countTypesBetween(currentFrom, now),
    countTypesBetween(previousFrom, currentFrom),
    Booking.aggregate([
      {
        $match: {
          createdAt: { $gte: currentFrom },
          status: { $in: ['CONFIRMED', 'COMPLETED'] },
        },
      },
      { $group: { _id: '$tenantId', bookings: { $sum: 1 } } },
      { $sort: { bookings: -1 } },
      { $limit: 8 },
      {
        $lookup: {
          from: 'tenants',
          localField: '_id',
          foreignField: '_id',
          as: 'tenant',
        },
      },
      { $unwind: { path: '$tenant', preserveNullAndEmptyArrays: true } },
    ]),
    Tenant.countDocuments({ createdAt: { $gte: currentFrom } }),
    User.countDocuments({ createdAt: { $gte: currentFrom } }),
  ]);

  const keys = [
    'page_view',
    'login_success',
    'register_success',
    'tenant_created',
    'member_created',
    'booking_created',
    'booking_cancelled',
    'booking_completed',
    'booking_no_show',
  ];

  const comparison = Object.fromEntries(
    keys.map((key) => [key, metric(currentCounts[key], previousCounts[key])]),
  );

  const bookings = comparison.booking_created.current;
  const cancels = comparison.booking_cancelled.current;
  const cancelRate = bookings + cancels > 0
    ? Math.round((cancels / (bookings + cancels)) * 100)
    : 0;

  return {
    days,
    currentFrom: currentFrom.toISOString(),
    previousFrom: previousFrom.toISOString(),
    comparison,
    highlights: {
      newStudios,
      newUsers,
      cancelRate,
      bookings,
      logins: comparison.login_success.current,
      pageViews: comparison.page_view.current,
    },
    topStudios: topStudios.map((row) => ({
      id: String(row._id),
      name: row.tenant?.name || 'Nepoznat pružatelj usluga',
      slug: row.tenant?.slug || '',
      bookings: row.bookings,
    })),
  };
}

export async function getPlatformSystem() {
  const mail = await verifyMail();
  const [tenants, users, events, memberships, bookings] = await Promise.all([
    Tenant.countDocuments(),
    User.countDocuments(),
    UsageEvent.countDocuments(),
    Membership.countDocuments({ status: 'ACTIVE' }),
    Booking.countDocuments({ status: 'CONFIRMED' }),
  ]);

  return {
    checkedAt: new Date().toISOString(),
    environment: {
      nodeEnv: env.nodeEnv,
      port: env.port,
      clientOrigin: env.clientOrigin,
      adminEmailsConfigured: env.adminEmails.length,
    },
    database: {
      ok: mongoose.connection.readyState === 1,
      name: mongoose.connection.name || '',
      host: mongoose.connection.host || '',
    },
    mail: {
      configured: smtpConfigured(),
      ok: Boolean(mail.ok),
      mode: mail.mode,
      message: mail.message,
      fromSet: Boolean(env.smtp.from),
      host: env.smtp.host || '',
    },
    cloudinary: {
      configured: Boolean(
        env.cloudinary.cloudName
        && env.cloudinary.apiKey
        && env.cloudinary.apiSecret,
      ),
    },
    inventory: {
      tenants,
      users,
      events,
      activeMemberships: memberships,
      confirmedBookings: bookings,
    },
  };
}
