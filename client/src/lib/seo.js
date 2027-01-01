import { BRAND } from './brand.js';
import { contactEmail } from './contact.js';
import {
  AUDIENCE_BASE,
  AUDIENCE_HUB_COPY,
  AUDIENCE_ROWS,
  FEATURE_BASE,
  FEATURE_ROWS,
  FEATURES_HUB_COPY,
  HOME_SEO as HOME_SEO_COPY,
  LEGAL_ROWS,
  PRICING_SEO as PRICING_SEO_COPY,
  STATIC_PRERENDER_ROWS,
} from './seoCopy.js';

function readViteEnv(key) {
  try {
    const env = import.meta.env;
    if (env && env[key]) return String(env[key]);
  } catch {
    // Node prerender script — no Vite env object.
  }
  if (typeof process !== 'undefined' && process.env?.[key]) {
    return String(process.env[key]);
  }
  return '';
}

/** Canonical public origin (Render / custom domain). */
export function siteOrigin() {
  const fromEnv = String(
    readViteEnv('VITE_SITE_URL')
      || readViteEnv('VITE_APP_ORIGIN')
      || (typeof process !== 'undefined' ? process.env?.SITE_URL || '' : ''),
  ).trim().replace(/\/$/, '');
  if (fromEnv) return fromEnv;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'https://bookingspaceapp.onrender.com';
}

export function absoluteUrl(path = '/') {
  const origin = siteOrigin();
  if (!path || path === '/') return `${origin}/`;
  return `${origin}${path.startsWith('/') ? path : `/${path}`}`;
}

export function defaultOgImage() {
  return absoluteUrl('/icons/icon-512.png');
}

/** @deprecated Prefer defaultOgImage() so origin stays current. */
export const DEFAULT_OG_IMAGE = defaultOgImage();

export const HOME_SEO = HOME_SEO_COPY;
export const PRICING_SEO = PRICING_SEO_COPY;

const CTA_TRY = 'Isprobajte Blizari';
const LINK_HOME = { name: 'Početna', path: '/' };

function expandLandingRows(basePath, rows) {
  return Object.fromEntries(rows.map((row) => {
    const [slug, title, description, h1, lead, bullets, cta] = row;
    return [slug, {
      path: `${basePath}/${slug}`,
      title,
      description,
      h1,
      lead,
      bullets,
      ...(cta ? { cta } : {}),
    }];
  }));
}

export const AUDIENCE_PAGES = expandLandingRows(AUDIENCE_BASE, AUDIENCE_ROWS);
export const FEATURE_PAGES = expandLandingRows(FEATURE_BASE, FEATURE_ROWS);

export const AUDIENCE_HUB = { path: AUDIENCE_BASE, ...AUDIENCE_HUB_COPY };
export const FEATURES_HUB = { path: FEATURE_BASE, ...FEATURES_HUB_COPY };

function schemaNode(type, fields) {
  return {
    '@context': 'https://schema.org',
    '@type': type,
    ...fields,
  };
}

export function organizationJsonLd() {
  return schemaNode('Organization', {
    name: BRAND.name,
    url: siteOrigin(),
    email: contactEmail,
    slogan: BRAND.sloganHr,
    logo: absoluteUrl('/icons/icon-512.png'),
  });
}

export function softwareApplicationJsonLd() {
  return schemaNode('SoftwareApplication', {
    name: BRAND.name,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web, Android (preview)',
    url: siteOrigin(),
    description: HOME_SEO.description,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'EUR',
      description: 'Besplatno tijekom zatvorenog pilota',
    },
  });
}

export function websiteJsonLd() {
  return schemaNode('WebSite', {
    name: BRAND.name,
    url: siteOrigin(),
    inLanguage: 'hr',
  });
}

export function breadcrumbJsonLd(items) {
  return schemaNode('BreadcrumbList', {
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  });
}

function crumbs(...items) {
  return breadcrumbJsonLd([LINK_HOME, ...items]);
}

function resolveLinks(kind) {
  const register = { href: '/register', label: CTA_TRY };
  const contact = { href: '/kontakt', label: 'Kontakt' };
  const features = { href: '/#mogucnosti', label: 'Što možete danas' };
  if (kind === 'home-links') {
    return [
      register,
      { href: AUDIENCE_HUB.path, label: 'Za koga je Blizari' },
      features,
      { href: PRICING_SEO.path, label: 'Cijene' },
    ];
  }
  if (kind === 'pricing-links') {
    return [
      { href: '/register', label: 'Registrirajte svoje poslovanje' },
      { href: '/#mogucnosti', label: 'Pogledajte što Blizari nudi' },
      contact,
    ];
  }
  if (kind === 'about-links') return [register, contact];
  if (kind === 'contact-links') {
    return [{ href: `mailto:${contactEmail}`, label: contactEmail }];
  }
  if (kind === 'discover-links') {
    return [
      { href: AUDIENCE_HUB.path, label: 'Za vlasnike poslovanja' },
      { href: '/register', label: 'Otvorite poslovanje' },
    ];
  }
  return undefined;
}

function jsonLdForPath(path) {
  if (path === '/') {
    return [organizationJsonLd(), websiteJsonLd(), softwareApplicationJsonLd()];
  }
  if (path === PRICING_SEO.path) {
    return crumbs({ name: 'Cijene', path: PRICING_SEO.path });
  }
  if (path === '/o-nama') return organizationJsonLd();
  return undefined;
}

function expandStaticRow(row) {
  const [path, title, description, h1, lead, bullets, linkKind, changefreq, priority] = row;
  const fromHome = path === '/' ? HOME_SEO : null;
  const fromPricing = path === PRICING_SEO.path ? PRICING_SEO : null;
  const seo = fromHome || fromPricing;
  const resolvedLead = path === '/kontakt'
    ? `Za platformu pišite na ${contactEmail}. Za termine javite se svom pružatelju usluga.`
    : lead;
  const jsonLd = jsonLdForPath(path);
  return {
    path,
    title: title || seo?.title,
    description: description || seo?.description,
    h1: h1 || seo?.h1,
    ...(resolvedLead ? { lead: resolvedLead } : {}),
    ...(bullets ? { bullets } : {}),
    ...(linkKind ? { links: resolveLinks(linkKind) } : {}),
    ...(jsonLd !== undefined ? { jsonLd } : {}),
    changefreq: changefreq || 'monthly',
    priority: priority || '0.6',
  };
}

/**
 * Public marketing pages to prerender as static HTML (crawlable without JS).
 * Keep copy aligned with live React pages — only shipped capabilities.
 */
export function getPrerenderCatalog() {
  const audienceCrumb = { name: 'Za koga je Blizari', path: AUDIENCE_HUB.path };
  const featuresLink = { href: '/#mogucnosti', label: 'Što možete danas' };
  const staticPages = STATIC_PRERENDER_ROWS.map(expandStaticRow);

  return [
    staticPages[0],
    {
      ...AUDIENCE_HUB,
      links: Object.values(AUDIENCE_PAGES).map((entry) => ({
        href: entry.path,
        label: entry.h1,
      })),
      jsonLd: [organizationJsonLd(), crumbs(audienceCrumb)],
      changefreq: 'monthly',
      priority: '0.9',
    },
    ...Object.values(AUDIENCE_PAGES).map((entry) => ({
      ...entry,
      links: [
        { href: '/register', label: entry.cta || CTA_TRY },
        { href: AUDIENCE_HUB.path, label: 'Sve djelatnosti' },
        featuresLink,
      ],
      jsonLd: crumbs(audienceCrumb, { name: entry.h1, path: entry.path }),
      changefreq: 'monthly',
      priority: '0.8',
    })),
    ...staticPages.slice(1),
    ...LEGAL_ROWS.map(([slug, heading, description, lead]) => ({
      path: `/${slug}`,
      title: `${heading} — Blizari`,
      description,
      h1: heading,
      lead,
      changefreq: 'yearly',
      priority: '0.3',
    })),
  ];
}
