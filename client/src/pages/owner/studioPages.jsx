import { Link, useOutletContext } from 'react-router-dom';
import { useListServicesQuery } from '../../api/serviceApi.js';
import { GALLERY_ENABLED } from '../../lib/studioFeatures.js';
import { findLayout } from './layouts.js';
import SiteFrame, { frameSources } from './SiteFrame.jsx';
import { studioHost } from './siteTemplates.js';

const REAL_ID = /^[a-f\d]{24}$/i;

export function StudioHome() {
  const { studio, palette } = useOutletContext();
  const tenantId = String(studio.id || '');
  const ready = REAL_ID.test(tenantId);
  const { data: serviceData } = useListServicesQuery(tenantId, { skip: !ready });
  const draft = {
    description: studio.description || '',
    phone: studio.phone || '',
    email: studio.email || '',
    address: studio.address || '',
    mapsUrl: studio.mapsUrl || '',
    heroImageUrl: studio.heroImageUrl || '',
    logoUrl: studio.logoUrl || '',
  };
  const sources = frameSources(draft, '', '');
  const host = studioHost(studio.slug);
  const services = (serviceData?.services || []).filter((item) => item.active !== false);
  const addressParts = String(studio.address || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  const city = String(studio.city || '').trim()
    || addressParts[addressParts.length - 1]
    || '';

  if (!studio.guideDone) {
    return (
      <section className="studio-panel">
        <h1>Početna</h1>
        <p>Dovršite postavljanje da klijenti vide {host}.</p>
        <p>
          <Link to="/postavljanje">Nastavite vodič</Link>
        </p>
      </section>
    );
  }

  return (
    <SiteFrame
      name={studio.name}
      description={draft.description}
      phone={draft.phone}
      email={draft.email}
      address={draft.address}
      mapsUrl={draft.mapsUrl || studio.mapsUrl || ''}
      heroSrc={sources.heroSrc}
      logoSrc={sources.logoSrc}
      palette={palette}
      sections={{
        hero: true,
        about: true,
        services: true,
        schedule: true,
        contact: true,
        location: true,
        openingHours: true,
        ...studio.sections,
        gallery: GALLERY_ENABLED ? Boolean(studio.sections?.gallery) : false,
      }}
      galleryImages={GALLERY_ENABLED ? (studio.siteSettings?.gallery || []) : []}
      hours={studio.hours}
      services={services}
      niche={studio.niche || ''}
      nicheCustom={studio.nicheCustom || ''}
      city={city}
      layout={findLayout(studio.layout).id}
      bookTo="/stranica/termini"
      manageServicesTo="/stranica/usluge"
      slug={studio.slug}
      legalBase={studio.slug ? `/s/${studio.slug}` : ''}
      withBar={false}
    />
  );
}
