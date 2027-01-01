import { useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  useChangePasswordMutation,
  useGetMeQuery,
  useResendEmailChangeMutation,
  useUpdateMeMutation,
} from '../../api/authApi.js';
import {
  useCreateServiceMutation,
  useListServicesQuery,
  useUpdateServiceMutation,
} from '../../api/serviceApi.js';
import {
  useRemoveGalleryImageMutation,
  useUpdateSiteMutation,
  useUpdateTenantMutation,
  useUploadImageMutation,
} from '../../api/tenantApi.js';
import { clearSession } from '../../lib/clearSession.js';
import { mediaUrl, saveStudio } from '../../lib/studio.js';
import { studioHost } from './siteTemplates.js';
import { applyStudioFromTenant } from './studioSync.js';
import { generateAllStudioLegal } from './studioLegal.js';
import GalleryLightbox from '../../components/GalleryLightbox.jsx';
import PasswordField from '../../components/PasswordField.jsx';
import ScrollReveal from '../../components/ScrollReveal.jsx';
import {
  AddressCityFields,
  NotifyChannelHeader,
  PrefToggleList,
} from './SettingsFormParts.jsx';
import PrivacyConsentPanel from '../../components/PrivacyConsentPanel.jsx';
import UiThemePicker from '../../components/UiThemePicker.jsx';
import { disableWebPush, enableWebPush, getPushStatus, pushSupported } from '../../lib/push.js';
import { normalizeUiTheme, syncUiTheme } from '../../lib/uiTheme.js';
import CancelWindowSelect from './CancelWindowSelect.jsx';
import TimeSelect from './TimeSelect.jsx';
import {
  copyWeekdayHours,
  fallbackHours,
  formatCancellationWindow,
  hourRows,
  hoursPayload,
  studioHours,
} from './studioTime.js';
import './SetupPage.scss';
import './SettingsPage.scss';
import { isEmail } from '../../lib/isEmail.js';
import { isSafeHttpsUrl } from '../../../../shared/safeUrl.js';
import { passwordPolicyError } from '../../lib/passwordPolicy.js';

const REAL_ID = /^[a-f\d]{24}$/i;
const DESCRIPTION_MAX = 500;
const TOKEN_KEY = 'bookingspace.token';
const SESSION_KEY = 'bookingspace.session';
const PREFS_KEY = 'bookingspace.prefs';

const sections = [
  { id: 'business', label: 'Poslovanje' },
  { id: 'media', label: 'Slike' },
  { id: 'account', label: 'Račun' },
  { id: 'security', label: 'Sigurnost' },
  { id: 'privacy', label: 'Privatnost' },
  { id: 'billing', label: 'Pretplata' },
  { id: 'notifications', label: 'Obavijesti' },
];

const GALLERY_MAX = 24;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

const LEGAL_DOCS = [
  { id: 'privacy', index: '01', label: 'Privatnost', title: 'Politika privatnosti' },
  { id: 'terms', index: '02', label: 'Uvjeti', title: 'Uvjeti poslovanja i rezervacija' },
  { id: 'cookies', index: '03', label: 'Kolačići', title: 'Politika kolačića' },
];

function studioLegalSource(studio, form = {}) {
  return {
    name: form.name || studio.name || 'Pružatelj usluga',
    email: form.email || studio.email || '',
    phone: form.phone || studio.phone || '',
    address: form.address || studio.address || '',
    niche: form.niche || studio.niche || '',
    nicheCustom: form.nicheCustom || studio.nicheCustom || '',
  };
}

function trimmedLegalDocs(docs) {
  return {
    privacy: docs.privacy.trim(),
    terms: docs.terms.trim(),
    cookies: docs.cookies.trim(),
  };
}

function resolveLegalState(studio, form = {}) {
  const stored = studio.siteSettings?.legal || {};
  const generated = generateAllStudioLegal(studioLegalSource(studio, form));
  return {
    privacy: (stored.privacy || '').trim() || generated.privacy,
    terms: (stored.terms || '').trim() || generated.terms,
    cookies: (stored.cookies || '').trim() || generated.cookies,
  };
}

const defaultPrefs = {
  bookingEmail: true,
  cancelEmail: true,
  memberEmail: true,
  weeklyDigest: false,
  marketing: false,
  bookingPush: true,
  cancelPush: true,
  memberPush: true,
  reminderPush: false,
};

const PUSH_TYPE_KEYS = ['bookingPush', 'cancelPush', 'memberPush'];

function devicePushEnabled(status) {
  return Boolean(
    status?.supported
    && status?.permission === 'granted'
    && status?.subscribed,
  );
}

function devicePushCopy(status) {
  if (!status.supported) {
    return {
      title: 'Obavijesti nisu dostupne',
      text: 'Ovaj preglednik ne podržava push obavijesti. Na iPhoneu prvo dodajte Blizari na početni zaslon.',
    };
  }
  if (status.permission === 'denied') {
    return {
      title: 'Obavijesti su blokirane',
      text: 'Preglednik je blokirao obavijesti. Dopustite ih u postavkama preglednika, zatim ih uključite na ovom uređaju.',
    };
  }
  if (devicePushEnabled(status)) {
    return {
      title: 'Obavijesti su uključene',
      text: 'Ovaj uređaj može primati obavijesti. Dozvola vrijedi samo ovdje i ne uključuje druge uređaje.',
    };
  }
  return {
    title: 'Obavijesti nisu uključene',
    text: 'Uključite obavijesti na ovom uređaju kako biste na vrijeme saznali za nove rezervacije i važne promjene.',
  };
}

function filled(body) {
  return Object.fromEntries(Object.entries(body).filter(([, value]) => value !== ''));
}

function fromStudio(studio) {
  return {
    name: studio.name || '',
    description: studio.description || '',
    phone: studio.phone || '',
    email: studio.email || '',
    address: studio.address || '',
    city: studio.city || '',
    mapsUrl: studio.mapsUrl || '',
    oib: studio.oib || '',
    hours: studioHours(studio),
  };
}

function loadPrefs() {
  try {
    return { ...defaultPrefs, ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') };
  } catch {
    return { ...defaultPrefs };
  }
}

function saveSessionUser(user) {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    const current = raw ? JSON.parse(raw) : {};
    localStorage.setItem(SESSION_KEY, JSON.stringify({
      ...current,
      name: user.name,
      email: user.email,
      role: user.role || current.role,
    }));
  } catch {
    /* ignore */
  }
}

export default function SettingsPage() {
  const { studio } = useOutletContext();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const initialTab = sections.some((item) => item.id === searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'business';
  const [tab, setTab] = useState(initialTab);
  const [form, setForm] = useState(() => fromStudio(studio));
  const [account, setAccount] = useState({ name: '', email: '', phone: '' });
  const [emailPassword, setEmailPassword] = useState('');
  const [password, setPassword] = useState({
    currentPassword: '',
    newPassword: '',
    again: '',
  });
  const [prefs, setPrefs] = useState(loadPrefs);
  const [uiTheme, setUiTheme] = useState('system');
  const [savingTheme, setSavingTheme] = useState(false);
  const [pushState, setPushState] = useState({
    supported: pushSupported(),
    permission: 'default',
    subscribed: false,
  });
  const [pushBusy, setPushBusy] = useState(false);
  const [openClock, setOpenClock] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const pushClient = import.meta.env.VITE_APP_SHELL === 'mobile' ? 'mobile' : 'web';
  const [updateTenant, { isLoading: savingBusiness }] = useUpdateTenantMutation();
  const [updateSite, { isLoading: savingLegal }] = useUpdateSiteMutation();
  const [uploadImage, { isLoading: uploadingImage }] = useUploadImageMutation();
  const [removeGalleryImage, { isLoading: removingGallery }] = useRemoveGalleryImageMutation();
  const [updateMe, { isLoading: savingAccount }] = useUpdateMeMutation();
  const [resendEmail, { isLoading: resendingEmail }] = useResendEmailChangeMutation();
  const [changePassword, { isLoading: savingPassword }] = useChangePasswordMutation();
  const [mediaBusy, setMediaBusy] = useState('');
  const [galleryPreview, setGalleryPreview] = useState(-1);
  const galleryImages = Array.isArray(studio.siteSettings?.gallery)
    ? studio.siteSettings.gallery
    : [];
  const galleryFull = galleryImages.length >= GALLERY_MAX;
  const galleryShots = galleryImages
    .map((item) => ({
      key: item.publicId || item.url,
      src: mediaUrl(item.url),
      alt: item.alt || '',
    }))
    .filter((item) => item.src);
  const [legal, setLegal] = useState(() => resolveLegalState(studio));
  const [legalTab, setLegalTab] = useState('privacy');
  const [legalConfirmOpen, setLegalConfirmOpen] = useState(false);
  const [createService] = useCreateServiceMutation();
  const [updateService] = useUpdateServiceMutation();
  const { data: meData } = useGetMeQuery();
  const ready = REAL_ID.test(String(studio.id || ''));
  const { data: serviceData } = useListServicesQuery(String(studio.id || ''), {
    skip: !ready,
  });
  const [cancelWindow, setCancelWindow] = useState(60);
  const isCourt = studio.niche === 'courts';
  const host = studioHost(studio.slug);
  const user = meData?.user;
  const activeSection = sections.find((item) => item.id === tab) || sections[0];
  const activeLegalDoc = LEGAL_DOCS.find((item) => item.id === legalTab) || LEGAL_DOCS[0];
  const primaryService = (serviceData?.services || []).find((item) => item.active !== false)
    || serviceData?.services?.[0]
    || null;
  const legalUpdatedAt = studio.siteSettings?.legal?.updatedAt
    ? new Date(studio.siteSettings.legal.updatedAt).toLocaleString('hr-HR')
    : '';

  useEffect(() => {
    setForm(fromStudio(studio));
    setLegal(resolveLegalState(studio));
  }, [studio]);

  useEffect(() => {
    if (!legalConfirmOpen) return undefined;
    function onKey(event) {
      if (event.key === 'Escape') setLegalConfirmOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [legalConfirmOpen]);

  function requestSaveLegal(event) {
    event.preventDefault();
    if (!ready) {
      note('err', 'Poslovanje još nije spremno na poslužitelju.');
      return;
    }
    const nextLegal = trimmedLegalDocs(legal);
    if (!nextLegal.privacy || !nextLegal.terms || !nextLegal.cookies) {
      note('err', 'Sva tri dokumenta moraju imati tekst prije spremanja.');
      return;
    }
    setLegalConfirmOpen(true);
  }

  async function confirmSaveLegal() {
    const nextLegal = trimmedLegalDocs(legal);
    try {
      const result = await updateSite({
        id: studio.id,
        body: { legal: nextLegal },
      }).unwrap();
      saveStudio({
        ...studio,
        siteSettings: result.tenant?.siteSettings || {
          ...studio.siteSettings,
          legal: {
            ...nextLegal,
            updatedAt: new Date().toISOString(),
          },
        },
      });
      setLegalConfirmOpen(false);
      note('ok', 'Pravila pružatelja usluga su spremljena u bazu i na stranicu.');
    } catch {
      setLegalConfirmOpen(false);
      note('err', 'Pravila nisu spremljena. Pokušajte ponovno.');
    }
  }

  function fillLegalTemplate() {
    const generated = generateAllStudioLegal(studioLegalSource(studio, form));
    setLegal(generated);
    note('ok', 'Gotovi predložak je upisan — pregledajte i spremite ako vam odgovara.');
  }

  useEffect(() => {
    const next = searchParams.get('tab');
    if (next && sections.some((item) => item.id === next)) {
      setTab(next);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!user) return;
    setAccount({
      name: user.name || '',
      email: user.email || '',
      phone: user.phone || '',
    });
    if (user.notificationPrefs) {
      setPrefs({ ...defaultPrefs, ...user.notificationPrefs });
    }
    setUiTheme(normalizeUiTheme(user.uiTheme));
  }, [user]);

  useEffect(() => {
    if (primaryService?.cancellationWindowMinutes == null) return;
    setCancelWindow(Number(primaryService.cancellationWindowMinutes) || 60);
  }, [primaryService]);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const status = await getPushStatus();
        if (alive) setPushState(status);
      } catch {
        /* ignore unsupported / denied push probes */
      }
    })();
    return () => { alive = false; };
  }, [tab]);

  const flash = useMemo(() => message, [message]);

  function note(type, text) {
    setMessage({ type, text });
  }

  function selectTab(id) {
    setTab(id);
    setMessage({ type: '', text: '' });
    setOpenClock('');
    setMediaBusy('');
  }

  function mediaErrorMessage(error) {
    if (error?.status === 'FETCH_ERROR') return 'Poslužitelj nije dostupan.';
    if (error?.status === 401) return 'Prijavite se pa pokušajte ponovno.';
    if (error?.data?.code === 'PAYLOAD_TOO_LARGE') return 'Slika je veća od 5 MB.';
    if (error?.data?.code === 'UNSUPPORTED_MEDIA') return 'Slika treba biti JPG, PNG ili WebP.';
    if (error?.data?.code === 'GALLERY_LIMIT') return `Galerija može imati najviše ${GALLERY_MAX} slika.`;
    return 'Slika nije spremljena. Pokušajte ponovno.';
  }

  function assertImageFile(file) {
    if (!file) return 'Odaberite sliku.';
    if (!IMAGE_TYPES.includes(file.type)) return 'Slika treba biti JPG, PNG ili WebP.';
    if (file.size > IMAGE_MAX_BYTES) return 'Slika je veća od 5 MB.';
    return '';
  }

  async function uploadStudioImage(file, purpose, busyKey, okText) {
    const problem = assertImageFile(file);
    if (problem) {
      note('error', problem);
      return;
    }
    if (!ready) {
      note('error', 'Poslovanje još nije u bazi. Otvorite ga registracijom.');
      return;
    }
    setMediaBusy(busyKey);
    try {
      const result = await uploadImage({ id: studio.id, file, purpose }).unwrap();
      applyStudioFromTenant(result.tenant);
      note('ok', okText);
    } catch (error) {
      note('error', mediaErrorMessage(error));
    } finally {
      setMediaBusy('');
    }
  }

  async function onHeroPick(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    await uploadStudioImage(file, 'hero', 'hero', 'Naslovna fotografija je spremljena.');
  }

  async function onLogoPick(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    await uploadStudioImage(file, 'logo', 'logo', 'Logo je spremljen.');
  }

  async function onGalleryPick(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (galleryFull) {
      note('error', `Galerija može imati najviše ${GALLERY_MAX} slika.`);
      return;
    }
    await uploadStudioImage(
      file,
      'gallery',
      'gallery',
      'Slika je dodana u galeriju i spremljena.',
    );
  }

  async function onGalleryRemove(publicId) {
    const key = String(publicId || '').trim();
    if (!key || !ready) return;
    setMediaBusy(`remove:${key}`);
    try {
      const result = await removeGalleryImage({ id: studio.id, publicId: key }).unwrap();
      applyStudioFromTenant(result.tenant);
      note('ok', 'Slika je uklonjena iz galerije.');
    } catch (error) {
      note('error', mediaErrorMessage(error));
    } finally {
      setMediaBusy('');
    }
  }

  function changeBusiness(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setMessage({ type: '', text: '' });
  }

  function changeHours(key, patch) {
    setForm((current) => ({
      ...current,
      hours: {
        ...current.hours,
        [key]: { ...(current.hours[key] || fallbackHours[key]), ...patch },
      },
    }));
    setMessage({ type: '', text: '' });
  }

  function copyHoursAcrossWeekdays() {
    setForm((current) => ({
      ...current,
      hours: copyWeekdayHours(current.hours),
    }));
    setMessage({ type: '', text: '' });
  }

  async function saveBusiness(event) {
    event.preventDefault();
    if (!form.name.trim()) {
      note('error', 'Upišite naziv poslovanja.');
      return;
    }
    if (form.description.trim().length > DESCRIPTION_MAX) {
      note('error', `Opis može imati najviše ${DESCRIPTION_MAX} znakova.`);
      return;
    }
    if (form.email.trim() && !isEmail(form.email.trim())) {
      note('error', 'Upišite ispravnu e-poštu poslovanja.');
      return;
    }
    if (form.mapsUrl.trim() && !isSafeHttpsUrl(form.mapsUrl.trim())) {
      note('error', 'Upišite ispravnu Maps poveznicu (https://…).');
      return;
    }
    const hoursWrong = hourRows.some(([key]) => {
      const row = form.hours[key] || fallbackHours[key];
      return row.works && row.from >= row.to;
    });
    if (hoursWrong) {
      note('error', 'Zatvaranje treba biti nakon otvaranja.');
      return;
    }
    if (!ready) {
      note('error', 'Poslovanje još nije u bazi. Otvorite ga registracijom.');
      return;
    }

    try {
      await updateTenant({
        id: studio.id,
        body: {
          name: form.name.trim(),
          ...filled({
            description: form.description.trim().slice(0, DESCRIPTION_MAX),
            phone: form.phone.trim(),
            email: form.email.trim(),
            address: form.address.trim(),
            city: form.city.trim(),
          }),
          mapsUrl: form.mapsUrl.trim(),
          bookingSettings: {
            workingHours: hoursPayload(form.hours),
          },
        },
      }).unwrap();

      const windowMinutes = Number(cancelWindow) || 60;
      if (!isCourt && primaryService?.id) {
        await updateService({
          serviceId: primaryService.id,
          body: { cancellationWindowMinutes: windowMinutes },
        }).unwrap();
      } else if (!isCourt) {
        await createService({
          tenantId: studio.id,
          body: {
            name: 'Termin',
            durationMinutes: 60,
            slotIntervalMinutes: 60,
            capacity: 12,
            cancellationWindowMinutes: windowMinutes,
            price: 0,
            membershipRequired: true,
          },
        }).unwrap();
      }

      saveStudio({
        ...studio,
        name: form.name.trim(),
        description: form.description.trim().slice(0, DESCRIPTION_MAX),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        mapsUrl: form.mapsUrl.trim(),
        hours: form.hours,
      });
      window.dispatchEvent(new Event('studio-changed'));
      note('ok', 'Podaci poslovanja i rok otkaza su spremljeni.');
    } catch (failure) {
      note('error', failure?.status === 'FETCH_ERROR'
        ? 'Poslužitelj nije dostupan.'
        : 'Poslovanje nije spremljeno.');
    }
  }

  async function saveAccount(event) {
    event.preventDefault();
    if (!account.name.trim()) {
      note('error', 'Upišite ime.');
      return;
    }
    if (!isEmail(account.email.trim())) {
      note('error', 'Upišite ispravnu e-poštu računa.');
      return;
    }
    const oib = form.oib.trim();
    if (oib && !/^\d{11}$/.test(oib)) {
      note('error', 'OIB mora imati točno 11 znamenki.');
      return;
    }
    try {
      const nextEmail = account.email.trim().toLowerCase();
      const emailChanged = nextEmail !== String(user?.email || '').toLowerCase();
      if (emailChanged && !emailPassword) {
        note('error', 'Upišite trenutnu lozinku za promjenu e-pošte.');
        return;
      }
      const result = await updateMe({
        name: account.name.trim(),
        email: nextEmail,
        phone: account.phone.trim() || undefined,
        ...(emailChanged ? { currentPassword: emailPassword } : {}),
      }).unwrap();
      setEmailPassword('');
      saveSessionUser(result.user);

      if (ready) {
        await updateTenant({
          id: studio.id,
          body: {
            address: form.address.trim(),
            city: form.city.trim(),
            oib,
          },
        }).unwrap();
        saveStudio({
          ...studio,
          address: form.address.trim(),
          city: form.city.trim(),
          oib,
        });
        window.dispatchEvent(new Event('studio-changed'));
      }

      note('ok', 'Račun je ažuriran.');
    } catch (failure) {
      if (failure?.data?.code === 'EMAIL_TAKEN') {
        note('error', 'Ta e-pošta je već zauzeta.');
        return;
      }
      note('error', failure?.status === 'FETCH_ERROR'
        ? 'Poslužitelj nije dostupan.'
        : 'Račun nije spremljen.');
    }
  }

  async function savePassword(event) {
    event.preventDefault();
    const policyError = passwordPolicyError(password.newPassword);
    if (policyError) {
      note('error', policyError);
      return;
    }
    if (password.newPassword !== password.again) {
      note('error', 'Nove lozinke se ne podudaraju.');
      return;
    }
    try {
      const result = await changePassword({
        currentPassword: password.currentPassword,
        newPassword: password.newPassword,
      }).unwrap();
      // Server bumps tokenVersion — keep the fresh JWT or the session dies immediately.
      if (result?.token) {
        localStorage.setItem(TOKEN_KEY, result.token);
      } else {
        await clearSession({ dispatch });
        note('error', 'Lozinka je promijenjena — prijavite se ponovo.');
        navigate('/login', { replace: true });
        return;
      }
      setPassword({ currentPassword: '', newPassword: '', again: '' });
      note('ok', 'Lozinka je promijenjena.');
    } catch (failure) {
      if (failure?.data?.code === 'INVALID_CREDENTIALS') {
        note('error', 'Trenutna lozinka nije točna.');
        return;
      }
      note('error', failure?.status === 'FETCH_ERROR'
        ? 'Poslužitelj nije dostupan.'
        : 'Lozinka nije promijenjena.');
    }
  }

  async function savePrefs(event) {
    event.preventDefault();
    localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs, reminderPush: false }));
    if (!ready) {
      note('ok', 'Postavke su spremljene na ovom uređaju.');
      return;
    }
    try {
      await updateMe({
        notificationPrefs: { ...prefs, reminderPush: false },
      }).unwrap();
      note('ok', 'Postavke obavijesti su spremljene.');
    } catch (failure) {
      note('error', failure?.status === 'FETCH_ERROR'
        ? 'Poslužitelj nije dostupan.'
        : 'Postavke obavijesti nisu spremljene.');
    }
  }

  async function saveUiTheme(next) {
    const theme = normalizeUiTheme(next);
    setUiTheme(theme);
    /* Persist locally first so the choice survives logout even if the API call fails. */
    syncUiTheme(theme);
    setSavingTheme(true);
    try {
      await updateMe({ uiTheme: theme }).unwrap();
      note('ok', theme === 'dark'
        ? 'Tamna tema je spremljena za područje poslovanja i člana.'
        : theme === 'light'
          ? 'Svijetla tema je spremljena za područje poslovanja i člana.'
          : 'Tema prati uređaj u području poslovanja i člana. Javne stranice ostaju svijetle.');
    } catch (failure) {
      note('error', failure?.status === 'FETCH_ERROR'
        ? 'Poslužitelj nije dostupan — tema je spremljena samo na ovom uređaju.'
        : 'Tema nije spremljena na račun — ostaje lokalno na ovom uređaju.');
    } finally {
      setSavingTheme(false);
    }
  }

  async function refreshPushState() {
    const status = await getPushStatus();
    setPushState(status);
    return status;
  }

  async function toggleDevicePush() {
    setPushBusy(true);
    try {
      if (devicePushEnabled(pushState) || pushState.subscribed) {
        await disableWebPush();
        const status = await refreshPushState();
        if (!status.subscribed) {
          note('ok', 'Obavijesti su isključene na ovom uređaju.');
        } else {
          note('error', 'Isključivanje obavijesti na ovom uređaju nije uspjelo.');
        }
      } else {
        const result = await enableWebPush({ client: pushClient });
        const status = await refreshPushState();
        if (result.ok && devicePushEnabled(status)) {
          note('ok', 'Obavijesti su uključene na ovom uređaju.');
        } else if (result.reason === 'denied' || status.permission === 'denied') {
          note('error', 'Preglednik nije dopustio obavijesti. Dopustite ih u postavkama preglednika, zatim pokušajte ponovno.');
        } else if (result.reason === 'not_configured') {
          note('error', 'Obavijesti trenutačno nisu dostupne. Pokušajte ponovno kasnije.');
        } else if (result.reason === 'unsupported' || !status.supported) {
          note('error', 'Ovaj preglednik ne podržava push obavijesti.');
        } else {
          note('error', 'Uključivanje obavijesti nije uspjelo.');
        }
      }
    } catch {
      try {
        await refreshPushState();
      } catch {
        /* keep the last known device state */
      }
      note('error', pushState.subscribed || devicePushEnabled(pushState)
        ? 'Isključivanje obavijesti na ovom uređaju nije uspjelo.'
        : 'Uključivanje obavijesti nije uspjelo.');
    } finally {
      setPushBusy(false);
    }
  }

  async function logout() {
    await clearSession({ dispatch });
    navigate('/', { replace: true });
  }

  const emailPrefsOn = ['bookingEmail', 'cancelEmail', 'memberEmail', 'weeklyDigest', 'marketing']
    .filter((key) => prefs[key]).length;
  const pushPrefsOn = PUSH_TYPE_KEYS.filter((key) => prefs[key]).length;
  const deviceOn = devicePushEnabled(pushState);
  const deviceCopy = devicePushCopy(pushState);

  return (
    <section className={`settings${tab === 'notifications' ? ' settings--notify' : ''}`}>
      <div className="settings__atmosphere" aria-hidden="true">
        <span className="settings__wash" />
        <span className="settings__grain" />
      </div>
      <div className="settings__rail">
        <div className="settings__rail-inner">
          <p className="settings__rail-label">Postavke</p>
          <nav className="settings__tabs" aria-label="Grupe postavki">
            {sections.map((item) => (
              <button
                key={item.id}
                type="button"
                className={tab === item.id ? 'is-on' : undefined}
                aria-current={tab === item.id ? 'page' : undefined}
                onClick={() => selectTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      <div className="settings__stage">
        <ScrollReveal as="header" className="settings__intro" key={`intro-${tab}`}>
          <div>
            <p className="settings__eyebrow">{activeSection.label}</p>
            <h1>{studio.name || 'Postavke'}</h1>
            <p>
              {tab === 'business' && 'Naziv, kontakt, radno vrijeme — usluge i cijenik uređujete u Usluge.'}
              {tab === 'media' && 'Uredite vizualni izgled stranice — naslovnu fotografiju, logo i galeriju.'}
              {tab === 'account' && 'Podaci za prijavu, adresa poslovanja i OIB za buduću naplatu.'}
              {tab === 'security' && 'Lozinka i sesija na ovom uređaju.'}
              {tab === 'privacy' && 'Kako se koriste podaci pružatelja usluga i gdje su pravila.'}
              {tab === 'billing' && 'Ovo je testna verzija aplikacije. Online plaćanje trenutačno nije dostupno.'}
              {tab === 'notifications' && 'Odaberite koje obavijesti želite primati. Dozvola za uređaj uključuje se zasebno.'}
            </p>
          </div>
          {host ? (
            <p className="settings__host">
              <span>Javna adresa</span>
              <strong>{host}</strong>
            </p>
          ) : null}
        </ScrollReveal>

        {flash.text ? (
          <p className={flash.type === 'ok' ? 'settings__ok' : 'settings__error'}>{flash.text}</p>
        ) : null}

        {tab === 'business' ? (
          <form className="settings__business" onSubmit={saveBusiness}>
            <ScrollReveal as="div" className="settings__sheet">
              <h2>Usluge i cijenik</h2>
              <p className="settings__hint">
                Ponudu i cijene koje se vide na početnoj stranici uređujete u
                {' '}
                <Link to="/stranica/usluge">Usluge</Link>
                . Aktivne usluge s cijenom automatski se prikazuju klijentima.
              </p>
            </ScrollReveal>

            <ScrollReveal as="div" className="settings__sheet">
            <div className="settings__grid">
              <label className="settings__full">
                Naziv
                <input value={form.name} onChange={(event) => changeBusiness('name', event.target.value)} />
              </label>
              <label className="settings__full">
                Kratki opis
                <textarea
                  rows="4"
                  maxLength={DESCRIPTION_MAX}
                  value={form.description}
                  onChange={(event) => changeBusiness('description', event.target.value.slice(0, DESCRIPTION_MAX))}
                />
                <span className="settings__count">
                  {form.description.length}
                  /
                  {DESCRIPTION_MAX}
                </span>
              </label>
              <label>
                Telefon
                <input value={form.phone} onChange={(event) => changeBusiness('phone', event.target.value)} />
              </label>
              <label>
                E-pošta poslovanja
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => changeBusiness('email', event.target.value)}
                />
              </label>
              <AddressCityFields
                address={form.address}
                city={form.city}
                onAddress={(event) => changeBusiness('address', event.target.value)}
                onCity={(event) => changeBusiness('city', event.target.value)}
              />
              <label className="settings__full">
                Google Maps poveznica
                <input
                  type="url"
                  placeholder="https://maps.google.com/…"
                  value={form.mapsUrl}
                  onChange={(event) => changeBusiness('mapsUrl', event.target.value)}
                />
              </label>
            </div>
            </ScrollReveal>

            <ScrollReveal as="div" className="settings__sheet">
            <div className="settings__hours-block">
              <div className="settings__hours-head">
                <h2>Radno vrijeme</h2>
                <button className="settings__ghost" type="button" onClick={copyHoursAcrossWeekdays}>
                  Kopiraj radno vrijeme
                </button>
              </div>
              <p className="settings__hint">
                Redovno radno vrijeme za prikaz klijentima. Raspored termina i dostupnost
                rezervacija postavljate odvojeno.
              </p>
              <div className="settings__hours">
                {hourRows.map(([key, label]) => {
                  const row = form.hours[key] || fallbackHours[key];
                  return (
                    <div className="settings__hours-row" key={key}>
                      <label className="settings__check">
                        <span className="setup__switch">
                          <input
                            type="checkbox"
                            role="switch"
                            checked={row.works}
                            aria-checked={row.works}
                            onChange={(event) => changeHours(key, { works: event.target.checked })}
                          />
                          <span aria-hidden="true" />
                        </span>
                        {label}
                      </label>
                      {row.works ? (
                        <div className="settings__hours-span">
                          <TimeSelect
                            label={`${label}, od`}
                            value={row.from}
                            open={openClock === `${key}-from`}
                            onOpen={() => setOpenClock(`${key}-from`)}
                            onClose={() => setOpenClock('')}
                            onChange={(from) => changeHours(key, { from })}
                          />
                          <span aria-hidden="true">–</span>
                          <TimeSelect
                            label={`${label}, do`}
                            value={row.to}
                            open={openClock === `${key}-to`}
                            onOpen={() => setOpenClock(`${key}-to`)}
                            onClose={() => setOpenClock('')}
                            onChange={(to) => changeHours(key, { to })}
                          />
                        </div>
                      ) : <span className="settings__closed">Zatvoreno</span>}
                    </div>
                  );
                })}
              </div>
            </div>
            </ScrollReveal>

            <ScrollReveal as="div" className="settings__sheet">
            {isCourt ? (
              <p className="settings__hint">
                Rok otkazivanja određujete za svaki teren zasebno u odjeljku <Link to="/stranica/usluge">Tereni</Link>.
              </p>
            ) : (
            <div className="settings__hours-block settings__hours-block--cancel">
              <h2>Otkazivanje termina</h2>
              <p className="settings__hint">
                Članovi ovo vide na stranici Termini. Ako otkažu unutar roka,
                termin im se ne broji kao iskorišten.
              </p>
              <CancelWindowSelect
                value={cancelWindow}
                open={openClock === 'cancel-window'}
                onOpen={() => setOpenClock('cancel-window')}
                onClose={() => setOpenClock('')}
                onChange={(next) => {
                  setCancelWindow(Number(next));
                  setMessage({ type: '', text: '' });
                }}
              />
              <p className="settings__hint">
                Trenutačno:
                {' '}
                <strong>{formatCancellationWindow(cancelWindow)}</strong>
                {' '}
                · sprema se tipkom „Spremite postavke”
              </p>
            </div>
            )}

            <div className="settings__actions">
              <button className="settings__primary" type="submit" disabled={savingBusiness}>
                {savingBusiness ? 'Spremamo…' : 'Spremite postavke'}
              </button>
            </div>
            </ScrollReveal>
          </form>
        ) : null}

        {tab === 'media' ? (
          <div className="settings__stack settings__media">
            <ScrollReveal as="section" className="settings__sheet" aria-labelledby="settings-hero-title">
              <h2 id="settings-hero-title">Naslovna fotografija</h2>
              <p className="settings__hint">
                Prva slika koju klijenti vide na vrhu vaše stranice.
              </p>
              <div
                className={[
                  'settings__media-shot',
                  studio.heroImageUrl ? 'has-image' : '',
                ].filter(Boolean).join(' ')}
                style={studio.heroImageUrl
                  ? { backgroundImage: `url("${mediaUrl(studio.heroImageUrl)}")` }
                  : undefined}
                aria-hidden={Boolean(studio.heroImageUrl)}
              >
                {!studio.heroImageUrl ? <span>Još nema fotografije — prikazuje se zadani vizual</span> : null}
              </div>
              <label className={`settings__file${mediaBusy === 'hero' ? ' is-busy' : ''}`}>
                {mediaBusy === 'hero'
                  ? 'Spremamo…'
                  : (studio.heroImageUrl ? 'Promijenite fotografiju' : 'Dodajte fotografiju')}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={Boolean(mediaBusy) || uploadingImage}
                  onChange={onHeroPick}
                />
              </label>
            </ScrollReveal>

            <ScrollReveal as="section" className="settings__sheet" aria-labelledby="settings-logo-title">
              <h2 id="settings-logo-title">Logo</h2>
              <p className="settings__hint">
                Prikazuje se uz naziv vašeg poslovanja.
              </p>
              <div className="settings__media-logo-row">
                <div
                  className={[
                    'settings__media-mark',
                    studio.logoUrl ? 'has-image' : '',
                  ].filter(Boolean).join(' ')}
                  style={studio.logoUrl
                    ? { backgroundImage: `url("${mediaUrl(studio.logoUrl)}")` }
                    : undefined}
                  aria-hidden={Boolean(studio.logoUrl)}
                >
                  {!studio.logoUrl ? <span>Bez loga</span> : null}
                </div>
                <label className={`settings__file${mediaBusy === 'logo' ? ' is-busy' : ''}`}>
                  {mediaBusy === 'logo' ? 'Spremamo…' : (studio.logoUrl ? 'Promijenite logo' : 'Dodajte logo')}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={Boolean(mediaBusy) || uploadingImage}
                    onChange={onLogoPick}
                  />
                </label>
              </div>
            </ScrollReveal>

            <ScrollReveal
              as="section"
              className="settings__sheet settings__sheet--gallery"
              aria-labelledby="settings-gallery-title"
            >
              <div className="settings__media-gallery-head">
                <div>
                  <div className="settings__media-gallery-title">
                    <h2 id="settings-gallery-title">Galerija</h2>
                    <span className="settings__media-count" aria-label={`${galleryImages.length} od ${GALLERY_MAX} slika`}>
                      {galleryImages.length}
                      /
                      {GALLERY_MAX}
                    </span>
                  </div>
                  <p className="settings__hint">
                    Fotografije prostora na vašoj stranici. Kliknite sliku za pregled.
                  </p>
                </div>
              </div>

              <ul className="settings__media-grid">
                {galleryShots.map((item, index) => {
                  const removing = mediaBusy === `remove:${item.key}`;
                  return (
                    <li key={item.key} className="settings__media-tile">
                      <button
                        type="button"
                        className="settings__media-tile-shot"
                        style={{ backgroundImage: `url("${item.src}")` }}
                        aria-label={`Pregledajte fotografiju ${index + 1}`}
                        onClick={() => setGalleryPreview(index)}
                      />
                      <button
                        className="settings__media-tile-remove"
                        type="button"
                        disabled={Boolean(mediaBusy) || removingGallery || removing}
                        aria-label={`Uklonite fotografiju ${index + 1}`}
                        onClick={() => onGalleryRemove(item.key)}
                      >
                        {removing ? '…' : 'Uklonite'}
                      </button>
                    </li>
                  );
                })}

                {!galleryFull ? (
                  <li className="settings__media-tile settings__media-tile--add">
                    <label
                      className={[
                        'settings__media-add',
                        mediaBusy === 'gallery' ? 'is-busy' : '',
                      ].filter(Boolean).join(' ')}
                    >
                      <span className="settings__media-add-mark" aria-hidden="true">+</span>
                      <strong>{mediaBusy === 'gallery' ? 'Spremamo…' : 'Dodajte fotografiju'}</strong>
                      <em>Vidljiva odmah na stranici</em>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={Boolean(mediaBusy) || uploadingImage}
                        onChange={onGalleryPick}
                      />
                    </label>
                  </li>
                ) : null}
              </ul>

              {galleryPreview >= 0 ? (
                <GalleryLightbox
                  shots={galleryShots}
                  index={galleryPreview}
                  onClose={() => setGalleryPreview(-1)}
                  onIndex={setGalleryPreview}
                />
              ) : null}
            </ScrollReveal>
          </div>
        ) : null}

        {tab === 'account' ? (
          <div className="settings__stack">
            <ScrollReveal as="form" id="settings-account" className="settings__sheet" onSubmit={saveAccount}>
              <div className="settings__grid">
                <label>
                  Ime i prezime
                  <input
                    value={account.name}
                    onChange={(event) => setAccount((current) => ({ ...current, name: event.target.value }))}
                  />
                </label>
                <label>
                  Telefon
                  <input
                    value={account.phone}
                    onChange={(event) => setAccount((current) => ({ ...current, phone: event.target.value }))}
                  />
                </label>
                <label className="settings__full">
                  E-pošta za prijavu
                  <input
                    type="email"
                    value={account.email}
                    onChange={(event) => setAccount((current) => ({ ...current, email: event.target.value }))}
                  />
                </label>
                {user?.emailVerified === false ? (
                  <p className="settings__lead settings__full">
                    E-pošta nije potvrđena. Otvorite link iz poruke prije postavljanja poslovanja.
                    {' '}
                    <button
                      type="button"
                      className="settings__ghost"
                      disabled={resendingEmail}
                      onClick={() => {
                        void resendEmail().unwrap()
                          .then(() => setMessage({ type: 'ok', text: 'Link za potvrdu je ponovno poslan.' }))
                          .catch(() => setMessage({ type: 'error', text: 'Link nije poslan. Pokušajte ponovno.' }));
                      }}
                    >
                      {resendingEmail ? 'Šaljemo…' : 'Pošalji ponovno'}
                    </button>
                  </p>
                ) : null}
                <label className="settings__full">
                  Trenutna lozinka za promjenu e-pošte
                  <input
                    type="password"
                    value={emailPassword}
                    onChange={(event) => setEmailPassword(event.target.value)}
                    autoComplete="current-password"
                  />
                </label>
                <AddressCityFields
                  address={form.address}
                  city={form.city}
                  onAddress={(event) => changeBusiness('address', event.target.value)}
                  onCity={(event) => changeBusiness('city', event.target.value)}
                />
                <label className="settings__full">
                  OIB
                  <input
                    value={form.oib}
                    onChange={(event) => changeBusiness('oib', event.target.value.replace(/\D/g, '').slice(0, 11))}
                    inputMode="numeric"
                    maxLength={11}
                    placeholder="11 znamenki (opcionalno)"
                    autoComplete="off"
                  />
                </label>
              </div>
              <p className="settings__fine">
                OIB nije obavezan sada — trebat će ga kad uključimo plaćanje karticom i izdavanje računa.
              </p>
            </ScrollReveal>
            <ScrollReveal as="div" className="settings__sheet">
              <UiThemePicker
                value={uiTheme}
                onChange={saveUiTheme}
                disabled={savingTheme || savingAccount}
              />
            </ScrollReveal>
            <ScrollReveal as="div" className="settings__actions">
              <button
                className="settings__primary"
                type="submit"
                form="settings-account"
                disabled={savingAccount || savingBusiness}
              >
                {savingAccount || savingBusiness ? 'Spremamo…' : 'Spremite račun'}
              </button>
            </ScrollReveal>
          </div>
        ) : null}

        {tab === 'security' ? (
          <div className="settings__stack">
            <ScrollReveal as="form" className="settings__sheet" onSubmit={savePassword}>
              <h2>Lozinka</h2>
              <p className="settings__lead">Koristite jaku lozinku koju ne dijelite s osobljem.</p>
              <div className="settings__grid">
                <PasswordField
                  className="settings__password settings__full"
                  wrapClassName="settings__password-wrap"
                  buttonClassName="settings__eye"
                  label="Trenutna lozinka"
                  autoComplete="current-password"
                  value={password.currentPassword}
                  onChange={(event) => setPassword((current) => ({
                    ...current,
                    currentPassword: event.target.value,
                  }))}
                />
                <PasswordField
                  className="settings__password"
                  wrapClassName="settings__password-wrap"
                  buttonClassName="settings__eye"
                  label="Nova lozinka"
                  autoComplete="new-password"
                  value={password.newPassword}
                  onChange={(event) => setPassword((current) => ({
                    ...current,
                    newPassword: event.target.value,
                  }))}
                />
                <PasswordField
                  className="settings__password"
                  wrapClassName="settings__password-wrap"
                  buttonClassName="settings__eye"
                  label="Ponovite novu"
                  autoComplete="new-password"
                  value={password.again}
                  onChange={(event) => setPassword((current) => ({
                    ...current,
                    again: event.target.value,
                  }))}
                />
              </div>
              <div className="settings__actions">
                <button className="settings__primary" type="submit" disabled={savingPassword}>
                  {savingPassword ? 'Spremamo…' : 'Promijenite lozinku'}
                </button>
              </div>
            </ScrollReveal>

            <ScrollReveal as="div" className="settings__sheet settings__sheet--danger">
              <h2>Sesija</h2>
              <p className="settings__lead">Odjavom se briše lokalni pristup na ovom uređaju.</p>
              <button className="settings__danger-btn" type="button" onClick={logout}>
                Odjavite se
              </button>
            </ScrollReveal>
          </div>
        ) : null}

        {tab === 'privacy' ? (
          <div className="settings__stack">
            <ScrollReveal as="article" className="settings__sheet">
              <PrivacyConsentPanel />
            </ScrollReveal>
            <ScrollReveal as="article" className="settings__sheet">
              <h2>Podaci pružatelja usluga</h2>
              <p className="settings__lead">
                Podaci članova i rezervacija vezani su uz vaše poslovanje i koriste se
                isključivo za rad aplikacije — prijave, termine i komunikaciju s članovima.
                Bez privole članovi mogu samo pregledavati sadržaj, ne i rezervirati.
              </p>
              <ul className="settings__rules">
                <li>Članovi koje upišete vide samo svoju stranicu i termine.</li>
                <li>Kontakt i radno vrijeme prikazuju se na javnoj stranici pružatelja usluga.</li>
                <li>Lozinke se ne spremaju u čitljivom obliku.</li>
                <li>Povlačenjem privole banner se ponovno prikazuje dok se privola ne da.</li>
              </ul>
            </ScrollReveal>
            <ScrollReveal as="form" className="settings__sheet settings__legal" onSubmit={requestSaveLegal}>
              <h2>Pravila i privatnost poslovanja</h2>
              <p className="settings__lead">
                Ovdje uređujete dokumente vašeg poslovanja: privatnost, uvjete rezervacija i
                kolačiće na vašoj stranici. Predlošci su polazište — prilagodite ih stvarnom
                načinu rada i podacima subjekta. Za podatke svojih klijenata u pravilu ste
                voditelj obrade; Blizari je izvršitelj kada obrađuje te podatke prema vašim
                uputama. Nije formalni pravni savjet.
              </p>
              {legalUpdatedAt ? (
                <p className="settings__fine">
                  Zadnja izmjena u bazi:
                  {' '}
                  {legalUpdatedAt}
                </p>
              ) : null}

              <div className="settings__legal-tabs" role="tablist" aria-label="Dokumenti pružatelja usluga">
                {LEGAL_DOCS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={legalTab === item.id}
                    className={legalTab === item.id ? 'is-on' : undefined}
                    onClick={() => setLegalTab(item.id)}
                  >
                    <span>{item.index}</span>
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="settings__actions settings__legal-tools">
                <button className="settings__ghost" type="button" onClick={fillLegalTemplate}>
                  Vrati predložak
                </button>
                {studio.slug ? (
                  <Link
                    className="settings__ghost"
                    to={`/s/${studio.slug}/${legalTab === 'privacy' ? 'privatnost' : legalTab === 'terms' ? 'uvjeti' : 'kolacici'}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Pregled na stranici
                  </Link>
                ) : null}
              </div>

              <label>
                {activeLegalDoc.title}
                <textarea
                  rows={12}
                  value={legal[legalTab]}
                  onChange={(event) => setLegal((current) => ({
                    ...current,
                    [legalTab]: event.target.value,
                  }))}
                />
              </label>

              <div className="settings__actions">
                <button className="settings__primary" type="submit" disabled={savingLegal}>
                  {savingLegal ? 'Spremamo…' : 'Spremi pravila pružatelja usluga'}
                </button>
              </div>
            </ScrollReveal>

            {legalConfirmOpen ? (
              <div
                className="settings__modal"
                role="presentation"
                onClick={(event) => {
                  if (event.target === event.currentTarget && !savingLegal) {
                    setLegalConfirmOpen(false);
                  }
                }}
              >
                <div
                  className="settings__modal-panel"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="settings-legal-confirm-title"
                >
                  <h2 id="settings-legal-confirm-title">Spremiti izmjene pravila?</h2>
                  <p>
                    Jeste li sigurni da želite spremiti izmjene privatnosti, uvjeta i kolačića
                    u bazu? Tekst će odmah biti vidljiv na stranici pružatelja usluga.
                  </p>
                  <div className="settings__modal-actions">
                    <button
                      type="button"
                      className="settings__ghost"
                      disabled={savingLegal}
                      onClick={() => setLegalConfirmOpen(false)}
                    >
                      Odustani
                    </button>
                    <button
                      type="button"
                      className="settings__primary"
                      disabled={savingLegal}
                      onClick={confirmSaveLegal}
                    >
                      {savingLegal ? 'Spremamo…' : 'Da, spremi'}
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
            <ScrollReveal as="article" className="settings__sheet">
              <h2>Dokumenti Blizarija</h2>
              <p className="settings__lead">
                Odvojeno od dokumenata vašeg poslovanja. Blizari zasebno obrađuje podatke
                poslovnih korisnika radi računa, naplate i sigurnosti platforme. Vaši dokumenti
                uređuju odnos s klijentima; ovi uređuju odnos s platformom.
              </p>
              <ul className="settings__links">
                <li><Link to="/privatnost">Politika privatnosti Blizarija</Link></li>
                <li><Link to="/uvjeti">Uvjeti korištenja Blizarija</Link></li>
                <li><Link to="/kolacici">Politika kolačića Blizarija</Link></li>
              </ul>
            </ScrollReveal>
          </div>
        ) : null}

        {tab === 'billing' ? (
          <div className="settings__stack">
            <ScrollReveal as="article" className="settings__sheet">
              <div className="settings__plan">
                <div>
                  <em>Trenutni plan</em>
                  <strong>Testna verzija</strong>
                  <p>Članovi, termini i kalendar rade bez online naplate.</p>
                </div>
                <span className="settings__pill">Test</span>
              </div>
              <ul className="settings__rules">
                <li>Članovi i članarine</li>
                <li>Kalendar rezervacija</li>
                <li>Radno vrijeme i kontakt</li>
                <li className="is-muted">Online plaćanje — nije dostupno</li>
              </ul>
            </ScrollReveal>
            <ScrollReveal as="article" className="settings__sheet">
              <h2>Naplata</h2>
              <p className="settings__lead">
                Ovo je samo testna verzija aplikacije. Online plaćanje za poslovne
                partnere i za aplikaciju trenutačno nije dostupno. Kartice, računi
                i naplata u aplikaciji nisu uključeni.
              </p>
            </ScrollReveal>
          </div>
        ) : null}

        {tab === 'notifications' ? (
          <form className="settings__sheet settings__sheet--notify" onSubmit={savePrefs}>
            <ScrollReveal as="article" className="settings__notify-channel">
              <NotifyChannelHeader
                index="01"
                title="E-pošta"
                lead="Obavijesti na adresu vlasnika — rezervacije, otkazi i članovi."
                count={emailPrefsOn}
              />
              <PrefToggleList
                prefs={prefs}
                onToggle={(key, checked) => setPrefs((current) => ({
                  ...current,
                  [key]: checked,
                }))}
                options={[
                  ['bookingEmail', 'Nova rezervacija', 'E-pošta kad netko rezervira termin'],
                  ['cancelEmail', 'Otkaz termina', 'E-pošta kad član ili trener otkaže rezervaciju'],
                  ['memberEmail', 'Novi član', 'Obavijest kad dodate ili obnovite člana'],
                  ['weeklyDigest', 'Tjedni sažetak', 'Jednom tjedno pregled popunjenosti'],
                  ['marketing', 'Novosti proizvoda', 'Rijetke obavijesti o Blizariju'],
                ]}
              />
            </ScrollReveal>

            <ScrollReveal as="article" className="settings__notify-channel settings__notify-channel--push">
              <NotifyChannelHeader
                index="02"
                title="Push obavijesti na uređaju"
                lead="Primajte obavijesti u pregledniku ili na mobitelu ako imate instaliran Blizari kao aplikaciju."
                count={pushPrefsOn}
              />

              <div
                className={`settings__notify-device${deviceOn ? ' is-live' : ''}${!pushState.supported || pushState.permission === 'denied' ? ' is-blocked' : ''}`}
              >
                <div className="settings__notify-device-copy">
                  <p className="settings__notify-kicker">Ovaj uređaj</p>
                  <strong>{deviceCopy.title}</strong>
                  <p className="settings__fine">{deviceCopy.text}</p>
                </div>
                <button
                  className={deviceOn || pushState.subscribed ? 'settings__ghost' : 'settings__primary'}
                  type="button"
                  disabled={pushBusy || !pushState.supported}
                  onClick={toggleDevicePush}
                >
                  {pushBusy
                    ? (deviceOn || pushState.subscribed ? 'Isključujemo…' : 'Uključujemo…')
                    : deviceOn || pushState.subscribed
                      ? 'Isključite obavijesti na ovom uređaju'
                      : 'Uključite obavijesti na ovom uređaju'}
                </button>
              </div>

              <PrefToggleList
                prefs={{ ...prefs, reminderPush: false }}
                disabledKeys={['reminderPush']}
                onToggle={(key, checked) => setPrefs((current) => ({
                  ...current,
                  [key]: checked,
                }))}
                options={[
                  ['bookingPush', 'Nova rezervacija', 'Obavijest kada klijent rezervira termin.'],
                  ['cancelPush', 'Otkazana rezervacija', 'Obavijest kada klijent otkaže termin.'],
                  ['memberPush', 'Promjena članarine', 'Obavijest kada dodate novog člana ili obnovite članarinu.'],
                  ['reminderPush', 'Podsjetnik prije termina', 'Obavijest prije početka termina ili treninga (uskoro dostupno).'],
                ]}
              />
            </ScrollReveal>

            <ScrollReveal as="footer" className="settings__notify-foot">
              <p className="settings__fine">
                Vaše postavke spremaju se na račun, a uključivanje obavijesti vrijedi za ovaj uređaj.
              </p>
              <button className="settings__primary" type="submit" disabled={savingAccount}>
                {savingAccount ? 'Spremamo…' : 'Spremi postavke obavijesti'}
              </button>
            </ScrollReveal>
          </form>
        ) : null}
      </div>
    </section>
  );
}
