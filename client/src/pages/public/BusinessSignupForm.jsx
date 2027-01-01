import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCreateTenantMutation, useRegisterMutation } from '../../api/authApi.js';
import { useRecordConsentMutation } from '../../api/consentApi.js';
import PasswordField from '../../components/PasswordField.jsx';
import { CONSENT_VERSION, acceptLocally, getAnonymousKey } from '../../lib/consent.js';
import { palettesForNiche } from '../../styles/studioPalette.js';
import { saveStudio } from '../../lib/studio.js';
import { studioHost, templateForNiche } from '../owner/siteTemplates.js';
import { generateAllStudioLegal } from '../owner/studioLegal.js';
import { previewSlug } from './businessSlug.js';
import './BusinessSignupForm.scss';
import { isEmail } from '../../lib/isEmail.js';
import { passwordPolicyError } from '../../lib/passwordPolicy.js';

const TOKEN_KEY = 'bookingspace.token';
const SESSION_KEY = 'bookingspace.session';
const START_NICHE = 'generic';

const empty = {
  email: '',
  businessName: '',
  password: '',
  passwordAgain: '',
  acceptTerms: false,
};

function basicsProblems(values) {
  const problems = {};
  if (!isEmail(values.email.trim())) {
    problems.email = 'Upišite ispravnu e-poštu.';
  }
  if (!values.businessName.trim()) {
    problems.businessName = 'Upišite naziv poslovanja.';
  } else if (!previewSlug(values.businessName)) {
    problems.businessName = 'Naziv treba sadržavati barem jedno slovo ili broj.';
  }
  const passwordError = passwordPolicyError(values.password);
  if (passwordError) problems.password = passwordError;
  if (!values.passwordAgain) {
    problems.passwordAgain = 'Potvrdite lozinku.';
  } else if (values.password !== values.passwordAgain) {
    problems.passwordAgain = 'Lozinke se ne podudaraju.';
  }
  if (!values.acceptTerms) {
    problems.acceptTerms = 'Prihvatite pravila privatnosti i uvjete korištenja.';
  }
  return problems;
}

function apiMessage(error) {
  if (error?.status === 'FETCH_ERROR') {
    if (import.meta.env.DEV) {
      return 'Poslužitelj nije dostupan. Provjerite da API radi (npm run dev) na portu 4001.';
    }
    return 'Poslužitelj nije dostupan. Provjerite da frontend ima VITE_API_URL (Render build) i da API dozvoljava vaš frontend origin (CLIENT_ORIGIN).';
  }
  const body = error?.data;
  if (body?.code === 'CSRF_REQUIRED') {
    if (import.meta.env.DEV) {
      return 'Zahtjev je otišao na krivi API. Restartajte npm run dev (BookingApp koristi port 4001).';
    }
    return 'Zahtjev je otišao na krivi API. Provjerite VITE_API_URL na frontend servisu.';
  }
  if (typeof body?.message === 'string' && body.message.trim()) {
    return body.message;
  }
  return '';
}

export default function BusinessSignupForm({ className = '' }) {
  const [values, setValues] = useState(empty);
  const [problems, setProblems] = useState({});
  const [formError, setFormError] = useState('');
  const [token, setToken] = useState('');
  const navigate = useNavigate();
  const [register, { isLoading: isRegistering }] = useRegisterMutation();
  const [createTenant, { isLoading: isCreating }] = useCreateTenantMutation();
  const [recordConsent] = useRecordConsentMutation();
  const isLoading = isRegistering || isCreating;
  const slug = previewSlug(values.businessName);

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setProblems((current) => ({ ...current, [field]: '' }));
    setFormError('');
  }

  async function finish(event) {
    event.preventDefault();
    setFormError('');
    const nextProblems = basicsProblems(values);
    setProblems(nextProblems);
    if (Object.keys(nextProblems).length > 0) return;

    const template = templateForNiche(START_NICHE);
    const palette = palettesForNiche(START_NICHE).recommendedIds[0] || template.palette;
    const legal = generateAllStudioLegal({
      name: values.businessName.trim(),
      email: values.email.trim(),
      phone: '',
      address: '',
      niche: START_NICHE,
      nicheCustom: '',
    });

    try {
      let accessToken = token;
      if (!accessToken) {
        const account = await register({
          name: values.businessName.trim(),
          email: values.email.trim(),
          password: values.password,
          role: 'BUSINESS_OWNER',
        }).unwrap();
        accessToken = account.token;
        localStorage.setItem(TOKEN_KEY, accessToken);
        localStorage.setItem(SESSION_KEY, JSON.stringify({
          name: values.businessName.trim(),
          email: values.email.trim().toLowerCase(),
          role: 'BUSINESS_OWNER',
          detail: values.businessName.trim(),
        }));
        setToken(accessToken);
        acceptLocally('register');
        try {
          await recordConsent({
            action: 'accept',
            version: CONSENT_VERSION,
            source: 'register',
            path: '/register',
            anonymousKey: getAnonymousKey(),
          }).unwrap();
        } catch {
          /* račun postoji; banner/postavke mogu ponoviti privolu */
        }
      }

      const created = await createTenant({
        name: values.businessName.trim(),
        niche: START_NICHE,
        nicheCustom: '',
        email: values.email.trim(),
        timezone: 'Europe/Zagreb',
        template: template.id,
        layout: template.layout,
        paletteId: palette,
        visibleSections: template.sections,
        legal,
      }).unwrap();

      localStorage.setItem(TOKEN_KEY, accessToken);
      saveStudio({
        ...created.tenant,
        niche: START_NICHE,
        nicheCustom: '',
        template: template.id,
        layout: template.layout,
        palette,
        sections: template.sections,
        siteSettings: {
          ...(created.tenant?.siteSettings || {}),
          legal: {
            ...legal,
            updatedAt: created.tenant?.siteSettings?.legal?.updatedAt || new Date().toISOString(),
          },
        },
        guideDone: false,
      });
      navigate('/postavljanje', { replace: true });
    } catch (error) {
      const body = error?.data;
      if (body?.code === 'EMAIL_TAKEN') {
        setProblems({ email: 'Ta e-pošta je već registrirana. Prijavite se.' });
        return;
      }
      if (body?.code === 'EMAIL_NOT_VERIFIED') {
        setFormError('Račun je otvoren. Potvrdite e-poštu iz poruke, zatim se prijavite i nastavite postavljanje.');
        return;
      }
      if (body?.code === 'INVALID_SLUG') {
        setProblems({ businessName: 'Iz ovog naziva ne nastaje valjana poveznica. Promijenite naziv.' });
        return;
      }
      const detail = apiMessage(error);
      if (detail) {
        setFormError(detail);
        return;
      }
      setFormError(token
        ? 'Račun je otvoren, poslovanje još nije. Pokušajte još jednom.'
        : 'Registracija nije prošla. Pokušajte ponovno.');
    }
  }

  return (
    <div className={`biz-form ${className}`.trim()} id="otvorite">
      <form className="biz-form__panel" onSubmit={finish} noValidate>
        <header className="biz-form__section-head">
          <h2 className="biz-form__section-title">Osnovni podaci</h2>
        </header>

        <label>
          E-pošta
          <input
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(event) => update('email', event.target.value)}
            aria-invalid={Boolean(problems.email)}
            placeholder="ime@posao.hr"
          />
          {problems.email ? <span className="biz-form__error">{problems.email}</span> : null}
        </label>

        <label>
          Naziv poslovanja
          <input
            name="organization"
            autoComplete="organization"
            value={values.businessName}
            onChange={(event) => update('businessName', event.target.value)}
            aria-invalid={Boolean(problems.businessName)}
            placeholder="npr. Studio Ravnoteža"
          />
          {slug ? (
            <span className="biz-form__slug">
              Poveznica za rezervacije
              <strong>{studioHost(slug)}</strong>
            </span>
          ) : (
            <span className="biz-form__hint">
              Naziv vašeg poslovanja koristit će se za izradu poveznice koju ćete
              dijeliti sa svojim klijentima.
            </span>
          )}
          {problems.businessName ? (
            <span className="biz-form__error">{problems.businessName}</span>
          ) : null}
        </label>

        <header className="biz-form__section-head">
          <h2 className="biz-form__section-title">Zaštitite svoj račun</h2>
        </header>

        <PasswordField
          label="Lozinka"
          className="biz-form__password"
          wrapClassName="biz-form__password-wrap"
          buttonClassName="biz-form__eye"
          name="password"
          value={values.password}
          onChange={(event) => update('password', event.target.value)}
          invalid={Boolean(problems.password)}
          error={problems.password}
        />

        <PasswordField
          label="Potvrdite lozinku"
          className="biz-form__password"
          wrapClassName="biz-form__password-wrap"
          buttonClassName="biz-form__eye"
          name="passwordAgain"
          value={values.passwordAgain}
          onChange={(event) => update('passwordAgain', event.target.value)}
          invalid={Boolean(problems.passwordAgain)}
          error={problems.passwordAgain}
        />

        <label className="biz-form__consent">
          <span className="biz-form__switch">
            <input
              type="checkbox"
              checked={values.acceptTerms}
              onChange={(event) => update('acceptTerms', event.target.checked)}
              aria-invalid={Boolean(problems.acceptTerms)}
            />
            <span aria-hidden="true" />
          </span>
          <span>
            Prihvaćam
            {' '}
            <Link to="/privatnost" target="_blank" rel="noreferrer">Obavijest o privatnosti</Link>
            {' '}
            i
            {' '}
            <Link to="/uvjeti" target="_blank" rel="noreferrer">Uvjete korištenja</Link>
            .
          </span>
        </label>
        {problems.acceptTerms ? (
          <span className="biz-form__error">{problems.acceptTerms}</span>
        ) : null}

        {formError ? <p className="biz-form__form-error">{formError}</p> : null}

        <button className="biz-form__submit" type="submit" disabled={isLoading}>
          {isLoading ? 'Otvaramo račun…' : 'Nastavite'}
        </button>

        <p className="biz-form__login">
          Već imate račun? <Link to="/login">Prijavite se</Link>
        </p>
      </form>
    </div>
  );
}
