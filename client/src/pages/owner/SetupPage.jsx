import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useCreateTenantMutation } from '../../api/authApi.js';
import {
  useLazyMyTenantsQuery,
  useUpdateSiteMutation,
  useUpdateTenantMutation,
  useUploadImageMutation,
} from '../../api/tenantApi.js';
import { loadStudio, mediaUrl, saveStudio } from '../../lib/studio.js';
import { findLayout, pageLayouts } from './layouts.js';
import { findPalette, palettesForNiche, themePayload } from '../../styles/studioPalette.js';
import SiteFrame, { frameSources } from './SiteFrame.jsx';
import { isSafeHttpsUrl } from '../../../../shared/safeUrl.js';
import {
  findTemplate,
  previewSlug,
  signupNiches,
  siteTemplates,
  studioHost,
  templateForNiche,
} from './siteTemplates.js';
import { alwaysVisibleSections, studioFromTenant } from './studioSync.js';
import TimeSelect from './TimeSelect.jsx';
import {
  copyWeekdayHours,
  fallbackHours,
  hourRows,
  hoursPayload,
  studioHours,
} from './studioTime.js';
import './SetupPage.scss';
import { isEmail } from '../../lib/isEmail.js';

const TOKEN_KEY = 'bookingspace.token';
const SESSION_KEY = 'bookingspace.session';
const START_NICHE = 'generic';

const REAL_ID = /^[a-f\d]{24}$/i;
const DESCRIPTION_MAX = 500;
const DESCRIPTION_EXAMPLE = 'Dobro došli! Nudimo usluge, stručne savjete i ugodnu atmosferu prilagođenu vašim ciljevima.';

const defaultSections = {
  hero: true,
  about: true,
  services: true,
  schedule: true,
  gallery: false,
  contact: true,
  location: true,
  openingHours: true,
};

function sessionEmail() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || '{}');
    return String(session.email || '').trim();
  } catch {
    return '';
  }
}

function draftFrom(studio) {
  const suggested = templateForNiche(studio.niche);
  const template = findTemplate(studio.template || suggested.id);
  return {
    description: studio.description || '',
    phone: studio.phone || '',
    email: studio.email || '',
    address: studio.address || '',
    city: studio.city || '',
    mapsUrl: studio.mapsUrl || '',
    hours: studioHours(studio),
    sections: alwaysVisibleSections({
      ...defaultSections,
      ...studio.sections,
    }),
    niche: studio.nicheCustom
      ? (studio.niche || START_NICHE)
      : (studio.niche && studio.niche !== START_NICHE ? studio.niche : ''),
    nicheCustom: studio.nicheCustom || '',
    template: template.id,
    palette: findPalette(studio.palette || template.palette).id,
    layout: findLayout(studio.layout || template.layout).id,
    heroImageUrl: studio.heroImageUrl || '',
    logoUrl: studio.logoUrl || '',
  };
}

function isMapsUrl(value) {
  return isSafeHttpsUrl(value);
}

function problemsFor(draft) {
  const problems = {};
  const description = String(draft.description || '').trim();
  const email = String(draft.email || '').trim();
  const mapsUrl = String(draft.mapsUrl || '').trim();
  if (!description) problems.description = 'Ukratko predstavite svoje poslovanje.';
  else if (description.length > DESCRIPTION_MAX) {
    problems.description = `Opis može imati najviše ${DESCRIPTION_MAX} znakova.`;
  }
  if (email && !isEmail(email)) {
    problems.email = 'Upišite ispravnu e-poštu.';
  }
  if (mapsUrl && !isMapsUrl(mapsUrl)) {
    problems.mapsUrl = 'Upišite ispravnu poveznicu (https://…).';
  }
  const hoursWrong = hourRows.some(([key]) => {
    const row = draft.hours?.[key] || fallbackHours[key];
    return row?.works && row.from >= row.to;
  });
  if (hoursWrong) problems.hours = 'Zatvaranje treba biti nakon otvaranja.';
  return problems;
}

function SetupSectionIcon({ type }) {
  const common = {
    className: 'setup__icon',
    viewBox: '0 0 24 24',
    'aria-hidden': 'true',
    focusable: 'false',
  };

  if (type === 'about') {
    return (
      <svg {...common}>
        <path fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" d="M7 7.2h10M7 12h10M7 16.8h6.4" />
      </svg>
    );
  }

  if (type === 'contact') {
    return (
      <svg {...common}>
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M8 5.5h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z"
        />
        <path fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" d="M9.2 9.2h5.6M9.2 12.2h5.6M9.2 15.2h3.2" />
      </svg>
    );
  }

  if (type === 'hours') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="7.2" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <path fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" d="M12 8.2v4.2l2.6 1.5" />
      </svg>
    );
  }

  if (type === 'hero') {
    return (
      <svg {...common}>
        <rect x="3.8" y="5.2" width="16.4" height="13.6" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <path fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" d="M3.8 14.2 8.4 10.8 12.2 14.1 15.1 11.8 20.2 16" />
        <circle cx="9" cy="9" r="1.2" fill="currentColor" />
      </svg>
    );
  }

  if (type === 'logo') {
    return (
      <svg {...common}>
        <rect x="5.2" y="5.2" width="13.6" height="13.6" rx="3.2" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <circle cx="12" cy="12" r="3.1" fill="none" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 4.8 4.8 8.2v3.6c0 4.2 2.9 7.3 7.2 8.6 4.3-1.3 7.2-4.4 7.2-8.6V8.2L12 4.8Z"
      />
    </svg>
  );
}

function present(body) {
  return Object.fromEntries(Object.entries(body).filter(([, value]) => value !== ''));
}

function SketchTop() {
  return (
    <span className="sketch__top">
      <span className="sketch__brand">Vaše poslovanje</span>
      <span className="sketch__cta">Termin</span>
    </span>
  );
}

function SketchPane({ title, lines }) {
  return (
    <span className="sketch__pane">
      <span className="sketch__label">{title}</span>
      <span className="sketch__lines">
        {lines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </span>
    </span>
  );
}

function PreviewFit({ children }) {
  const frameRef = useRef(null);
  const innerRef = useRef(null);
  const [fit, setFit] = useState({ scale: 1, height: 0 });

  useEffect(() => {
    const frame = frameRef.current;
    const inner = innerRef.current;
    if (!frame || !inner) return undefined;

    const update = () => {
      const width = frame.parentElement?.clientWidth || frame.clientWidth;
      if (!width) return;
      inner.style.width = `${width}px`;
      const naturalHeight = inner.scrollHeight;
      if (!naturalHeight) return;
      const reserved = window.innerWidth >= 1088 ? 344 : 220;
      const maxHeight = Math.max(240, window.innerHeight - reserved);
      let scale = Math.min(1, Math.max(0.42, maxHeight / naturalHeight));
      inner.style.width = `${width / scale}px`;
      const fittedHeight = inner.scrollHeight;
      scale = Math.min(1, Math.max(0.42, maxHeight / fittedHeight));
      setFit({
        scale,
        height: Math.ceil(fittedHeight * scale),
      });
    };

    update();
    const raf = window.requestAnimationFrame(update);
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    observer.observe(inner);
    window.addEventListener('resize', update);
    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div
      ref={frameRef}
      className="setup__look-fit"
      style={fit.height ? { height: `${fit.height}px` } : undefined}
    >
      <div
        ref={innerRef}
        className="setup__look-fit-inner"
        style={{
          transform: `scale(${fit.scale})`,
          width: `${100 / fit.scale}%`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

function paletteVars(theme) {
  return {
    '--swatch-primary': theme.primaryColor,
    '--swatch-soft': theme.secondaryColor,
    '--swatch-canvas': theme.canvas,
    '--swatch-ink': theme.ink,
    '--swatch-on': theme.onPrimary,
  };
}

function PaletteChoice({ item, selected, recommended, onPick }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={recommended ? `${item.name}, preporučeno` : item.name}
      className={[
        'setup__choice',
        selected ? 'is-selected' : '',
        recommended ? 'is-recommended' : '',
      ].filter(Boolean).join(' ')}
      style={paletteVars(item.theme)}
      onClick={onPick}
    >
      <span className="setup__chip" aria-hidden="true">
        <span className="setup__chip-head">
          {selected ? (
            <svg className="setup__chip-check" viewBox="0 0 24 24" focusable="false">
              <path
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6.6 12.2 10.3 16 17.4 8.5"
              />
            </svg>
          ) : (
            <span className="setup__chip-mark" />
          )}
        </span>
        <span className="setup__chip-body">
          <span className="setup__chip-soft" />
        </span>
      </span>
    </button>
  );
}

function LayoutSketch({ id }) {
  const appointments = ['10:00  Usluga', '11:00  Usluga'];
  const contact = ['Telefon', 'Adresa'];

  if (id === 'sidebar') {
    return (
      <span className="sketch sketch--side" aria-hidden="true">
        <SketchTop />
        <span className="sketch__side">
          <SketchPane title="Kontakt" lines={['Telefon', 'Adresa']} />
          <SketchPane title="Radno vrijeme" lines={['Pon–pet 9–17']} />
        </span>
        <span className="sketch__main">
          <SketchPane title="Termini" lines={appointments} />
        </span>
      </span>
    );
  }
  if (id === 'bar') {
    return (
      <span className="sketch sketch--bar" aria-hidden="true">
        <SketchTop />
        <span className="sketch__main">
          <SketchPane title="Termini" lines={appointments} />
        </span>
        <span className="sketch__block">
          <SketchPane title="Kontakt" lines={contact} />
        </span>
      </span>
    );
  }
  return (
    <span className="sketch sketch--banner" aria-hidden="true">
      <span className="sketch__hero">
        <span className="sketch__brand">Vaše poslovanje</span>
        <span className="sketch__welcome">Dobrodošli</span>
        <span className="sketch__cta">Odaberite termin</span>
      </span>
      <span className="sketch__main">
        <SketchPane title="Termini" lines={appointments} />
      </span>
      <span className="sketch__block">
        <SketchPane title="Kontakt" lines={contact} />
      </span>
    </span>
  );
}

export default function SetupPage() {
  const location = useLocation();
  const [studio, setStudio] = useState(() => loadStudio());
  const [step, setStep] = useState(() => {
    const requested = location.state?.step;
    if (Number.isInteger(requested)) return requested;
    return loadStudio()?.guideDone ? 4 : 0;
  });
  const [draft, setDraft] = useState(() => (loadStudio() ? draftFrom(loadStudio()) : null));
  const [problems, setProblems] = useState({});
  const [formError, setFormError] = useState('');
  const [openClock, setOpenClock] = useState('');
  const [heroFile, setHeroFile] = useState(null);
  const [heroPreview, setHeroPreview] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [booting, setBooting] = useState(() => !loadStudio() && Boolean(localStorage.getItem(TOKEN_KEY)));
  const [businessName, setBusinessName] = useState('');
  const navigate = useNavigate();
  const [createTenant, { isLoading: creatingTenant }] = useCreateTenantMutation();
  const [updateTenant, { isLoading: savingTenant }] = useUpdateTenantMutation();
  const [updateSite, { isLoading: savingSite }] = useUpdateSiteMutation();
  const [uploadImage, { isLoading: savingImage }] = useUploadImageMutation();
  const [loadMine] = useLazyMyTenantsQuery();
  const saving = savingTenant || savingSite || savingImage || creatingTenant;

  useEffect(() => {
    if (studio) {
      setBooting(false);
      return undefined;
    }
    if (!localStorage.getItem(TOKEN_KEY)) {
      setBooting(false);
      return undefined;
    }

    let cancelled = false;
    void (async () => {
      try {
        const mine = await loadMine().unwrap();
        const owned = mine.tenants?.find((item) => item.role === 'BUSINESS_OWNER');
        if (cancelled) return;
        if (owned?.tenant) {
          const next = studioFromTenant(owned.tenant, {});
          saveStudio({ ...next, guideDone: next.guideDone || false });
          setStudio(next);
          setDraft(draftFrom(next));
        }
      } catch {
        if (!cancelled) {
          setFormError('Poslovanje nije učitano. Pokušajte ponovno.');
        }
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loadMine, studio]);

  useEffect(() => () => {
    if (heroPreview) URL.revokeObjectURL(heroPreview);
    if (logoPreview) URL.revokeObjectURL(logoPreview);
  }, [heroPreview, logoPreview]);

  async function openBusiness(event) {
    event.preventDefault();
    const name = businessName.trim();
    if (!name) {
      setProblems({ businessName: 'Upišite naziv poslovanja.' });
      return;
    }
    if (!previewSlug(name)) {
      setProblems({ businessName: 'Naziv treba sadržavati barem jedno slovo ili broj.' });
      return;
    }

    const template = templateForNiche(START_NICHE);
    const palette = palettesForNiche(START_NICHE).recommendedIds[0] || template.palette;
    setFormError('');
    try {
      const created = await createTenant({
        name,
        niche: START_NICHE,
        nicheCustom: '',
        email: sessionEmail(),
        timezone: 'Europe/Zagreb',
        template: template.id,
        layout: template.layout,
        paletteId: palette,
        visibleSections: template.sections,
      }).unwrap();
      const next = {
        ...created.tenant,
        niche: START_NICHE,
        nicheCustom: '',
        template: template.id,
        layout: template.layout,
        palette,
        sections: template.sections,
        guideDone: false,
      };
      saveStudio(next);
      setStudio(next);
      setDraft(draftFrom(next));
      setStep(0);
    } catch (error) {
      if (error?.data?.code === 'INVALID_SLUG') {
        setProblems({ businessName: 'Iz ovog naziva ne nastaje valjana poveznica. Promijenite naziv.' });
        return;
      }
      setFormError(error?.data?.message || 'Poslovanje nije otvoreno. Pokušajte ponovno.');
    }
  }

  if (booting) {
    return (
      <main className="setup">
        <h1>Pripremamo vaše poslovanje.</h1>
        <p className="setup__lead">Učitavamo podatke računa.</p>
      </main>
    );
  }

  if (!studio || !draft) {
    if (localStorage.getItem(TOKEN_KEY)) {
      return (
        <main className="setup">
          <h1>Kako se zove vaše poslovanje?</h1>
          <p className="setup__lead">
            Unesite naziv. Zatim birate djelatnost, izgled i objavljujete stranicu.
          </p>
          <form className="setup__form" onSubmit={openBusiness} noValidate>
            <label>
              Naziv poslovanja
              <input
                name="organization"
                autoComplete="organization"
                value={businessName}
                onChange={(event) => {
                  setBusinessName(event.target.value);
                  setProblems((current) => ({ ...current, businessName: '' }));
                  setFormError('');
                }}
                aria-invalid={Boolean(problems.businessName)}
                placeholder="npr. Studio Ravnoteža"
              />
            </label>
            {problems.businessName ? <p className="setup__form-error">{problems.businessName}</p> : null}
            {formError ? <p className="setup__form-error">{formError}</p> : null}
            <button className="setup__submit" type="submit" disabled={saving}>
              {saving ? 'Otvaramo…' : 'Nastavite na izgled'}
            </button>
          </form>
        </main>
      );
    }

    return (
      <main className="setup">
        <h1>Prvo otvorite poslovanje.</h1>
        <p className="setup__lead">Registrirajte poslovanje, pa složite stranicu.</p>
        <Link className="setup__submit" to="/register">Otvorite poslovanje</Link>
      </main>
    );
  }

  const hostname = studioHost(studio.slug);
  const chosen = findPalette(draft.palette);
  const { recommendedIds, palettes } = palettesForNiche(draft.niche || START_NICHE);
  const recommendedSet = new Set(recommendedIds);
  const recommendedPalettes = palettes.filter((item) => recommendedSet.has(item.id));
  const otherPalettes = palettes.filter((item) => !recommendedSet.has(item.id));
  const previewDescription = draft.description || 'Ovdje stoji rečenica o poslovanju.';

  function change(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
    setProblems((current) => ({ ...current, [field]: '' }));
    setFormError('');
  }

  function pickNiche(nicheId) {
    const item = templateForNiche(nicheId);
    const { recommendedIds: nextRecommended } = palettesForNiche(nicheId);
    setDraft((current) => ({
      ...current,
      niche: nicheId,
      nicheCustom: nicheId === 'generic' ? current.nicheCustom : '',
      template: item.id,
      layout: item.layout,
      palette: nextRecommended[0] || item.palette,
      sections: { ...item.sections },
    }));
    setProblems((current) => ({ ...current, niche: '', nicheCustom: '' }));
    setFormError('');
  }

  function pickTemplate(templateId) {
    const item = findTemplate(templateId);
    setDraft((current) => ({
      ...current,
      template: item.id,
      layout: item.layout,
      palette: palettesForNiche(current.niche || START_NICHE).recommendedIds[0] || item.palette,
    }));
    setFormError('');
  }

  function changeHours(key, patch) {
    setDraft((current) => ({
      ...current,
      hours: {
        ...current.hours,
        [key]: { ...(current.hours[key] || fallbackHours[key]), ...patch },
      },
    }));
    setProblems((current) => ({ ...current, hours: '' }));
  }

  function copyHoursAcrossWeekdays() {
    setDraft((current) => ({
      ...current,
      hours: copyWeekdayHours(current.hours),
    }));
    setProblems((current) => ({ ...current, hours: '' }));
  }

  function changeDescription(value) {
    change('description', value.slice(0, DESCRIPTION_MAX));
  }

  function keep(nextStep) {
    const nextDraft = { ...draft, sections: alwaysVisibleSections(draft.sections) };
    saveStudio({ ...studio, ...nextDraft });
    setStudio((current) => ({ ...current, ...nextDraft }));
    setDraft(nextDraft);
    setStep(nextStep);
  }

  async function continueFromLook() {
    if (!draft.niche) {
      setProblems({ niche: 'Odaberite vrstu poslovanja.' });
      return;
    }
    if (draft.niche === 'generic' && !String(draft.nicheCustom || '').trim()) {
      setProblems({ nicheCustom: 'Upišite čime se bavite.' });
      return;
    }

    setFormError('');
    try {
      const id = await resolveId();
      if (REAL_ID.test(id)) {
        await updateTenant({
          id,
          body: {
            niche: draft.niche,
            nicheCustom: draft.niche === 'generic' ? draft.nicheCustom.trim() : '',
          },
        }).unwrap();
      }
      keep(1);
    } catch {
      setFormError('Djelatnost nije spremljena. Pokušajte ponovno.');
    }
  }

  function nextFromText(event) {
    event.preventDefault();
    const nextProblems = problemsFor(draft);
    setProblems(nextProblems);
    if (Object.keys(nextProblems).length > 0) return;
    keep(3);
  }

  function readImage(file, setFile, setPreview) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFormError('Slika treba biti JPG, PNG ili WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Slika je veća od 5 MB.');
      return;
    }
    setFormError('');
    setFile(file);
    setPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
  }

  function saveMessage(error) {
    if (error?.status === 'FETCH_ERROR') {
      return 'Poslužitelj nije dostupan. Stranica nije spremljena u bazu.';
    }
    if (error?.status === 401) return 'Prijavite se pa spremite stranicu.';
    if (error?.data?.code === 'PAYLOAD_TOO_LARGE') return 'Slika je veća od 5 MB.';
    if (error?.data?.code === 'UNSUPPORTED_MEDIA') return 'Slika treba biti JPG, PNG ili WebP.';
    return 'Stranica nije spremljena. Pokušajte ponovno.';
  }

  async function resolveId() {
    if (REAL_ID.test(String(studio.id || ''))) return String(studio.id);
    const mine = await loadMine().unwrap();
    const owned = mine.tenants?.find((item) => item.role === 'BUSINESS_OWNER') || mine.tenants?.[0];
    return owned?.tenant?.id ? String(owned.tenant.id) : '';
  }

  async function publish() {
    setFormError('');
    try {
      const id = await resolveId();
      if (!REAL_ID.test(id)) {
        setFormError('Poslovanje još nije u bazi. Otvorite ga registracijom, pa spremite stranicu.');
        return;
      }
      const chosenPalette = findPalette(draft.palette);
      await updateTenant({
        id,
        body: {
          ...present({
            description: draft.description.trim().slice(0, DESCRIPTION_MAX),
            phone: draft.phone.trim(),
            email: draft.email.trim(),
            address: draft.address.trim(),
            city: draft.city.trim(),
          }),
          niche: draft.niche || START_NICHE,
          nicheCustom: draft.niche === 'generic' ? String(draft.nicheCustom || '').trim() : '',
          mapsUrl: String(draft.mapsUrl || '').trim(),
          bookingSettings: { workingHours: hoursPayload(draft.hours) },
        },
      }).unwrap();
      await updateSite({
        id,
        body: {
          template: findTemplate(draft.template).id,
          layout: findLayout(draft.layout).id,
          paletteId: chosenPalette.id,
          theme: themePayload(chosenPalette.theme),
          visibleSections: alwaysVisibleSections(draft.sections),
          seo: {
            title: studio.name,
            description: draft.description.trim().slice(0, 300),
          },
        },
      }).unwrap();
      let heroImageUrl = draft.heroImageUrl;
      let logoUrl = draft.logoUrl;
      if (heroFile) {
        const uploaded = await uploadImage({ id, file: heroFile, purpose: 'hero' }).unwrap();
        heroImageUrl = uploaded.tenant.heroImageUrl;
      }
      if (logoFile) {
        const uploaded = await uploadImage({ id, file: logoFile, purpose: 'logo' }).unwrap();
        logoUrl = uploaded.tenant.logoUrl;
      }
      saveStudio({
        ...studio,
        ...draft,
        sections: alwaysVisibleSections(draft.sections),
        id,
        heroImageUrl,
        logoUrl,
        guideDone: true,
      });
      navigate('/stranica');
    } catch (error) {
      setFormError(saveMessage(error));
    }
  }

  return (
    <main className={step === 0 ? 'setup setup--guide' : step === 1 ? 'setup setup--colors' : step === 2 ? 'setup setup--info' : step === 3 ? 'setup setup--media' : step === 4 ? 'setup setup--wide' : 'setup'}>
      <p className="setup__step">
        Korak
        {' '}
        {step + 1}
        {' '}
        od 5
        {step === 2 ? ' · Informacije o poslovanju' : ''}
        {step === 3 ? ' · Slike' : ''}
      </p>

      {step === 0 ? (
        <>
          <p className="setup__host" aria-label="Adresa stranice">{hostname}</p>
          <h1>Dobrodošli, {studio.name}.</h1>
          <p className="setup__lead">
            Ovo je vaša poddomena na Blizariju. Prvo odaberite djelatnost, zatim
            predložak i raspored. Boja, tekst i slike dolaze u sljedećim koracima.
          </p>
          <ol className="guide__path">
            <li className="is-now">Djelatnost</li>
            <li>Predložak</li>
            <li>Boje</li>
            <li>Informacije</li>
            <li>Slike</li>
            <li>Pregled</li>
          </ol>
          <section className="guide__block">
            <h2>Vrsta poslovanja</h2>
            <p>
              Odaberite djelatnost koja najbolje opisuje vaš posao. Na temelju
              odabira predložit ćemo početni izgled stranice.
            </p>
            <div className="templates" role="radiogroup" aria-label="Vrsta poslovanja">
              {signupNiches.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={draft.niche === item.id}
                  className={draft.niche === item.id ? 'template is-selected' : 'template'}
                  onClick={() => pickNiche(item.id)}
                >
                  <span className="template__name">{item.name}</span>
                  <span className="template__note">{item.note}</span>
                </button>
              ))}
            </div>
            {problems.niche ? <p className="setup__form-error">{problems.niche}</p> : null}
            {draft.niche === 'generic' ? (
              <label>
                Opišite svoje poslovanje
                <input
                  name="nicheCustom"
                  autoComplete="off"
                  placeholder="npr. keramičarska radionica, tečaj engleskog…"
                  value={draft.nicheCustom}
                  onChange={(event) => change('nicheCustom', event.target.value)}
                  aria-invalid={Boolean(problems.nicheCustom)}
                />
                {problems.nicheCustom ? (
                  <p className="setup__form-error">{problems.nicheCustom}</p>
                ) : null}
              </label>
            ) : null}
          </section>
          <section className="guide__block">
            <h2>Predložak za vašu djelatnost</h2>
            <p>
              Predložak postavlja početni raspored i boje. Kasnije sve možete
              prilagoditi.
            </p>
            <div className="templates" role="radiogroup" aria-label="Predložak stranice">
              {siteTemplates.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={draft.template === item.id}
                  className={draft.template === item.id ? 'template is-selected' : 'template'}
                  onClick={() => pickTemplate(item.id)}
                >
                  <span className="template__name">{item.name}</span>
                  <span className="template__note">{item.note}</span>
                </button>
              ))}
            </div>
          </section>
          <section className="guide__block">
            <h2>Kako će stranica izgledati</h2>
            <p>
              Pogledajte primjer i odaberite gdje klijent vidi naziv, termine i kontakt.
              Izgled možete promijeniti i kasnije.
            </p>
            <div className="layouts" role="radiogroup" aria-label="Kako će stranica izgledati">
              {pageLayouts.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={draft.layout === item.id}
                  className={draft.layout === item.id ? 'layout is-selected' : 'layout'}
                  onClick={() => change('layout', item.id)}
                >
                  <LayoutSketch id={item.id} />
                  <span className="layout__name">{item.name}</span>
                  <span className="layout__note">{item.note}</span>
                </button>
              ))}
            </div>
          </section>
          <div className="setup__actions">
            <button className="setup__submit" type="button" onClick={() => { void continueFromLook(); }} disabled={saving}>
              Odaberite boje
            </button>
            {formError ? <p className="setup__form-error">{formError}</p> : null}
          </div>
        </>
      ) : null}

      {step === 1 ? (
        <>
          <h1>Odaberite boje.</h1>
          <p className="setup__lead">
            Odaberite boje koje će klijenti vidjeti na vašoj stranici. Pregled se mijenja odmah.
            Preporučene su prve, ostale možete odabrati ispod.
          </p>
          <div className="setup__look">
            <div className="setup__look-pick">
              <section className="setup__card setup__look-now" style={paletteVars(chosen.theme)}>
                <p>
                  Odabrano
                  <span
                    className="setup__look-swatch"
                    role="img"
                    aria-label={`Odabrana boja: ${chosen.name}`}
                  >
                    <span />
                    <span />
                    <span />
                  </span>
                </p>
              </section>
              <div role="radiogroup" aria-label="Paleta boja">
                <section className="setup__card setup__palette-block">
                  <h2>Preporučeno za vašu djelatnost</h2>
                  <div className="setup__palette setup__palette--featured">
                    {recommendedPalettes.map((item) => (
                      <PaletteChoice
                        key={item.id}
                        item={item}
                        selected={draft.palette === item.id}
                        recommended
                        onPick={() => change('palette', item.id)}
                      />
                    ))}
                  </div>
                </section>
                <section className="setup__card setup__palette-block">
                  <h2>Ostale boje</h2>
                  <div className="setup__palette">
                    {otherPalettes.map((item) => (
                      <PaletteChoice
                        key={item.id}
                        item={item}
                        selected={draft.palette === item.id}
                        recommended={false}
                        onPick={() => change('palette', item.id)}
                      />
                    ))}
                  </div>
                </section>
              </div>
            </div>
            <div className="setup__look-preview">
              <p className="setup__look-caption">Ovako stranica izgleda s odabranim bojama.</p>
              <div className="browser">
                <div className="browser__chrome">
                  <span className="browser__dots" aria-hidden="true"><span /><span /><span /></span>
                  <span className="browser__url">{hostname}</span>
                </div>
                <PreviewFit>
                  <SiteFrame
                    name={studio.name}
                    description={previewDescription}
                    phone={draft.phone}
                    email={draft.email}
                    address={draft.address}
                    mapsUrl={draft.mapsUrl || ''}
                    heroSrc={frameSources(draft, heroPreview, logoPreview).heroSrc}
                    logoSrc={frameSources(draft, heroPreview, logoPreview).logoSrc}
                    palette={chosen}
                    sections={alwaysVisibleSections(draft.sections)}
                    galleryImages={studio.siteSettings?.gallery || []}
                    hours={draft.hours}
                    layout={draft.layout}
                    niche={draft.niche || ''}
                    nicheCustom={draft.nicheCustom || ''}
                    city={draft.city || ''}
                    slug={studio.slug}
                    legalBase={studio.slug ? `/s/${studio.slug}` : ''}
                  />
                </PreviewFit>
              </div>
            </div>
          </div>
          <div className="setup__actions">
            <button className="setup__back" type="button" onClick={() => setStep(0)}>Natrag</button>
            <button className="setup__submit" type="button" onClick={() => keep(2)}>Dalje</button>
          </div>
        </>
      ) : null}

      {step === 2 ? (
        <>
          <h1>Predstavite svoje poslovanje.</h1>
          <p className="setup__lead">
            Ovdje unosite informacije koje će vaši klijenti vidjeti prije nego što
            rezerviraju termin. Pregled se mijenja odmah.
          </p>
          <div className="setup__info">
            <form className="setup__form setup__story" onSubmit={nextFromText} noValidate>
            <ol className="setup__info-path">
              <li><span>01</span> O vama</li>
              <li><span>02</span> Kontakt</li>
              <li><span>03</span> Radno vrijeme</li>
            </ol>
            <section className="setup__card setup__card--about" aria-labelledby="about-title">
              <div className="setup__card-head">
                <span className="setup__card-icon" aria-hidden="true">
                  <SetupSectionIcon type="about" />
                </span>
                <div>
                  <h2 id="about-title">O vašem poslovanju</h2>
                  <p className="setup__card-lead">
                    Ukratko predstavite svoje poslovanje, usluge i ono što vas čini posebnima.
                  </p>
                </div>
              </div>
              <label className="setup__field" htmlFor="studio-about">
                <span className="setup__field-top">
                  Opis poslovanja
                  <span
                    id="about-count"
                    className={(draft.description || '').length >= DESCRIPTION_MAX ? 'setup__count is-max' : 'setup__count'}
                  >
                    {(draft.description || '').length}
                    /
                    {DESCRIPTION_MAX}
                  </span>
                </span>
                <textarea
                  id="studio-about"
                  name="description"
                  rows="5"
                  maxLength={DESCRIPTION_MAX}
                  placeholder={DESCRIPTION_EXAMPLE}
                  value={draft.description || ''}
                  onChange={(event) => changeDescription(event.target.value)}
                  aria-invalid={Boolean(problems.description)}
                  aria-describedby="about-hint about-count"
                />
              </label>
              <p id="about-hint" className="setup__example">
                Primjer:
                {' '}
                {DESCRIPTION_EXAMPLE}
              </p>
              {problems.description ? <span className="setup__error">{problems.description}</span> : null}
            </section>

            <section className="setup__card" aria-labelledby="contact-title">
              <div className="setup__card-head">
                <span className="setup__card-icon" aria-hidden="true">
                  <SetupSectionIcon type="contact" />
                </span>
                <div>
                  <h2 id="contact-title">Kontakt i lokacija</h2>
                  <p className="setup__card-lead">
                    Unesite podatke putem kojih vas klijenti mogu kontaktirati i pronaći.
                  </p>
                </div>
              </div>
              <div className="setup__pair">
                <label>
                  Telefon
                  <input
                    name="tel"
                    autoComplete="tel"
                    value={draft.phone}
                    onChange={(event) => change('phone', event.target.value)}
                  />
                </label>
                <label>
                  E-pošta
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={draft.email}
                    onChange={(event) => change('email', event.target.value)}
                    aria-invalid={Boolean(problems.email)}
                  />
                  {problems.email ? <span className="setup__error">{problems.email}</span> : null}
                </label>
              </div>
              <div className="setup__pair">
                <label>
                  Ulica i kućni broj
                  <input
                    name="street-address"
                    autoComplete="street-address"
                    value={draft.address}
                    onChange={(event) => change('address', event.target.value)}
                    placeholder="Ulica i kućni broj"
                  />
                </label>
                <label>
                  Grad
                  <input
                    name="address-level2"
                    autoComplete="address-level2"
                    value={draft.city}
                    onChange={(event) => change('city', event.target.value)}
                    placeholder="npr. Zagreb"
                  />
                </label>
              </div>
              <label>
                Google Maps poveznica
                <span className="setup__optional">opcionalno</span>
                <input
                  name="maps-url"
                  type="url"
                  inputMode="url"
                  placeholder="https://maps.google.com/…"
                  value={draft.mapsUrl || ''}
                  onChange={(event) => change('mapsUrl', event.target.value)}
                  aria-invalid={Boolean(problems.mapsUrl)}
                />
              </label>
              {problems.mapsUrl ? <span className="setup__error">{problems.mapsUrl}</span> : null}
            </section>

            <section className="setup__card setup__card--hours" aria-labelledby="hours-title">
              <div className="setup__card-head">
                <span className="setup__card-icon" aria-hidden="true">
                  <SetupSectionIcon type="hours" />
                </span>
                <div>
                  <h2 id="hours-title">Radno vrijeme</h2>
                  <p className="setup__card-lead">
                    Kada ste otvoreni za klijente. Termine i stvarnu dostupnost
                    postavljate u sljedećim koracima.
                  </p>
                </div>
              </div>

              <div className="setup__hours-bar">
                <button
                  className="setup__ghost"
                  type="button"
                  onClick={copyHoursAcrossWeekdays}
                >
                  Kopiraj na otvorene dane
                </button>
                <p className="setup__hours-bar-hint">
                  Prenosi sate s prvog otvorenog dana na ostale otvorene dane.
                </p>
              </div>

              <div className="setup__week" aria-hidden="true">
                {hourRows.filter((entry) => {
                  const key = Array.isArray(entry) ? entry[0] : entry.key;
                  return key !== 'holidays';
                }).map((entry) => {
                  const key = Array.isArray(entry) ? entry[0] : entry.key;
                  const label = Array.isArray(entry) ? entry[1] : entry.label;
                  const open = Boolean((draft.hours?.[key] || fallbackHours[key])?.works);
                  return (
                    <span key={key} className={open ? 'is-open' : 'is-closed'}>
                      {label.slice(0, 3)}
                    </span>
                  );
                })}
              </div>

              <div className="setup__days" role="list">
                {hourRows.map((entry) => {
                  const key = Array.isArray(entry) ? entry[0] : entry.key;
                  const label = Array.isArray(entry) ? entry[1] : entry.label;
                  const row = draft.hours?.[key] || fallbackHours[key];
                  const isHoliday = key === 'holidays';
                  const open = Boolean(row?.works);
                  return (
                    <div
                      className={[
                        'setup__day',
                        open ? 'is-open' : 'is-closed',
                        isHoliday ? 'setup__day--holiday' : '',
                      ].filter(Boolean).join(' ')}
                      key={key}
                      role="listitem"
                    >
                      <div className="setup__check">
                        <span className="setup__switch">
                          <input
                            id={`setup-hours-${key}`}
                            type="checkbox"
                            role="switch"
                            checked={open}
                            aria-checked={open}
                            onChange={(event) => changeHours(key, { works: event.target.checked })}
                          />
                          <span aria-hidden="true" />
                        </span>
                        <label className="setup__day-label" htmlFor={`setup-hours-${key}`}>
                          <span className="visually-hidden">Radni dan </span>
                          <strong>{label}</strong>
                          <em>{open ? 'Otvoreno' : 'Zatvoreno'}</em>
                        </label>
                      </div>
                      {open ? (
                        <div className="setup__span">
                          <TimeSelect
                            label={`${label}, od`}
                            value={row.from}
                            open={openClock === `${key}-from`}
                            onOpen={() => setOpenClock(`${key}-from`)}
                            onClose={() => setOpenClock('')}
                            onChange={(from) => changeHours(key, { from })}
                          />
                          <span className="setup__dash" aria-hidden="true">–</span>
                          <TimeSelect
                            label={`${label}, do`}
                            value={row.to}
                            open={openClock === `${key}-to`}
                            onOpen={() => setOpenClock(`${key}-to`)}
                            onClose={() => setOpenClock('')}
                            onChange={(to) => changeHours(key, { to })}
                          />
                        </div>
                      ) : (
                        <span className="setup__closed">Zatvoreno</span>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="setup__note setup__note--soft">
                Blagdani mogu imati posebno vrijeme. Odmore i jednokratne iznimke
                kasnije blokirate u kalendaru.
              </p>
              {problems.hours ? <span className="setup__error">{problems.hours}</span> : null}
            </section>

            <div className="setup__actions">
              <button className="setup__back" type="button" onClick={() => setStep(1)}>Natrag</button>
              <button className="setup__submit" type="submit">Dalje</button>
            </div>
            </form>
            <aside className="setup__info-look setup__look-preview" aria-label="Ovako će vas klijent vidjeti">
              <p className="setup__look-caption">Ovako će vas klijent vidjeti prije rezervacije.</p>
              <div className="browser">
                <div className="browser__chrome">
                  <span className="browser__dots" aria-hidden="true"><span /><span /><span /></span>
                  <span className="browser__url">{hostname}</span>
                </div>
                <PreviewFit>
                  <SiteFrame
                    name={studio.name}
                    description={previewDescription}
                    phone={draft.phone}
                    email={draft.email}
                    address={draft.address}
                    mapsUrl={draft.mapsUrl || ''}
                    heroSrc={frameSources(draft, heroPreview, logoPreview).heroSrc}
                    logoSrc={frameSources(draft, heroPreview, logoPreview).logoSrc}
                    palette={chosen}
                    sections={alwaysVisibleSections(draft.sections)}
                    galleryImages={studio.siteSettings?.gallery || []}
                    hours={draft.hours}
                    layout={draft.layout}
                    niche={draft.niche || ''}
                    nicheCustom={draft.nicheCustom || ''}
                    city={draft.city || ''}
                    slug={studio.slug}
                    legalBase={studio.slug ? `/s/${studio.slug}` : ''}
                  />
                </PreviewFit>
              </div>
            </aside>
          </div>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <h1>Slike.</h1>
          <p className="setup__lead">
            Pozadina ide na vrh stranice. Logo stoji manji, uz naziv.
          </p>
          <div className="setup__media">
            <section className="setup__card setup__media-card" aria-labelledby="hero-title">
              <div className="setup__card-head">
                <span className="setup__card-icon" aria-hidden="true">
                  <SetupSectionIcon type="hero" />
                </span>
                <div>
                  <h2 id="hero-title">Pozadina</h2>
                  <p className="setup__card-lead">Velika slika na vrhu stranice, iza naziva poslovanja.</p>
                </div>
              </div>
              <label className={(heroPreview || draft.heroImageUrl) ? 'setup__dropzone setup__dropzone--hero has-image' : 'setup__dropzone setup__dropzone--hero'}>
                <span
                  className="setup__shot"
                  style={(heroPreview || draft.heroImageUrl)
                    ? { backgroundImage: `url("${heroPreview || mediaUrl(draft.heroImageUrl)}")` }
                    : undefined}
                >
                  {!(heroPreview || draft.heroImageUrl) ? (
                    <span className="setup__dropzone-empty">
                      <strong>Dodajte pozadinu</strong>
                      <em>JPG, PNG ili WebP, do 5 MB</em>
                    </span>
                  ) : null}
                </span>
                <span className="setup__file">
                  {(heroPreview || draft.heroImageUrl) ? 'Promijenite pozadinu' : 'Odaberite pozadinu'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label={(heroPreview || draft.heroImageUrl) ? 'Promijenite pozadinu' : 'Odaberite pozadinu'}
                  onChange={(event) => readImage(event.target.files?.[0], setHeroFile, setHeroPreview)}
                />
              </label>
            </section>
            <section className="setup__card setup__media-card" aria-labelledby="logo-title">
              <div className="setup__card-head">
                <span className="setup__card-icon" aria-hidden="true">
                  <SetupSectionIcon type="logo" />
                </span>
                <div>
                  <h2 id="logo-title">Logo</h2>
                  <p className="setup__card-lead">Mali logo uz naziv vašeg poslovanja.</p>
                </div>
              </div>
              <label className={(logoPreview || draft.logoUrl) ? 'setup__dropzone setup__dropzone--logo has-image' : 'setup__dropzone setup__dropzone--logo'}>
                <span className="setup__logo-stage">
                  <span
                    className="setup__mark"
                    style={(logoPreview || draft.logoUrl)
                      ? { backgroundImage: `url("${logoPreview || mediaUrl(draft.logoUrl)}")` }
                      : undefined}
                  >
                    {!(logoPreview || draft.logoUrl) ? (
                      <span className="setup__dropzone-empty">
                        <strong>Dodajte logo</strong>
                        <em>do 5 MB</em>
                      </span>
                    ) : null}
                  </span>
                </span>
                <span className="setup__file">
                  {(logoPreview || draft.logoUrl) ? 'Promijenite logo' : 'Odaberite logo'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label={(logoPreview || draft.logoUrl) ? 'Promijenite logo' : 'Odaberite logo'}
                  onChange={(event) => readImage(event.target.files?.[0], setLogoFile, setLogoPreview)}
                />
              </label>
            </section>
          </div>
          {formError ? <p className="setup__form-error">{formError}</p> : null}
          <div className="setup__actions">
            <button className="setup__back" type="button" onClick={() => setStep(2)}>Natrag</button>
            <button className="setup__submit" type="button" onClick={() => keep(4)}>Pogledajte</button>
          </div>
        </>
      ) : null}

      {step === 4 ? (
        <>
          <h1>Ovako izgleda.</h1>
          <p className="setup__lead">Isti prikaz koji klijent dobije u pregledniku.</p>
          <div className="browser">
            <div className="browser__chrome">
              <span className="browser__dots" aria-hidden="true"><span /><span /><span /></span>
              <span className="browser__url">{hostname}</span>
            </div>
            <SiteFrame
              name={studio.name}
              niche={draft.niche}
              nicheCustom={draft.nicheCustom}
              description={draft.description}
              phone={draft.phone}
              email={draft.email}
              address={draft.address}
              mapsUrl={draft.mapsUrl || ''}
              heroSrc={frameSources(draft, heroPreview, logoPreview).heroSrc}
              logoSrc={frameSources(draft, heroPreview, logoPreview).logoSrc}
              palette={chosen}
              sections={alwaysVisibleSections(draft.sections)}
              galleryImages={studio.siteSettings?.gallery || []}
              hours={draft.hours}
              layout={draft.layout}
              slug={studio.slug}
              legalBase={studio.slug ? `/s/${studio.slug}` : ''}
            />
          </div>
          {formError ? <p className="setup__form-error">{formError}</p> : null}
          <div className="setup__actions">
            <button className="setup__back" type="button" onClick={() => setStep(3)} disabled={saving}>
              Natrag
            </button>
            <button className="setup__submit" type="button" onClick={publish} disabled={saving}>
              {saving ? 'Spremamo…' : 'Spremite stranicu'}
            </button>
          </div>
        </>
      ) : null}
    </main>
  );
}
