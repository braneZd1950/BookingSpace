import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useGoogleAuthMutation } from '../../api/authApi.js';
import { useLazyMyTenantsQuery } from '../../api/tenantApi.js';
import BrandWordmark from '../../components/BrandWordmark.jsx';
import GoogleAuthButton from '../../components/GoogleAuthButton.jsx';
import ScrollReveal from '../../components/ScrollReveal.jsx';
import { SeoNoIndex } from '../../components/SeoHead.jsx';
import { customerBrowsePath } from '../../lib/customerBrowsePath.js';
import { loadStudio, saveStudio } from '../../lib/studio.js';
import { studioFromTenant } from '../owner/studioSync.js';
import BusinessSignupForm from './BusinessSignupForm.jsx';
import ClientSignupForm from './ClientSignupForm.jsx';
import './RegisterPage.scss';

const TOKEN_KEY = 'bookingspace.token';
const SESSION_KEY = 'bookingspace.session';

/**
 * /register — isti vizualni jezik kao /login; izbor klijent vs partner.
 */
export default function RegisterPage() {
  const navigate = useNavigate();
  const [path, setPath] = useState(null); // null | 'civilian' | 'partner'
  const [googleAuth, { isLoading }] = useGoogleAuthMutation();
  const [loadMine] = useLazyMyTenantsQuery();
  const [error, setError] = useState('');

  useEffect(() => {
    const browsePath = customerBrowsePath();
    if (browsePath) navigate(browsePath, { replace: true });
  }, [navigate]);

  async function onGoogleCredential(idToken, intent = 'register') {
    setError('');
    try {
      const result = await googleAuth({ idToken, intent }).unwrap();
      const nextSession = {
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
        detail: 'Račun pružatelja usluga je otvoren.',
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
      localStorage.setItem(TOKEN_KEY, result.token);

      if (result.user.role === 'BUSINESS_OWNER') {
        try {
          const mine = await loadMine().unwrap();
          const owned = mine.tenants?.find((item) => item.role === 'BUSINESS_OWNER');
          if (owned?.tenant) {
            const nextStudio = studioFromTenant(owned.tenant, loadStudio() || {});
            saveStudio(nextStudio);
            window.dispatchEvent(new Event('studio-changed'));
            navigate(nextStudio.guideDone ? '/stranica' : '/postavljanje', { replace: true });
            return;
          }
        } catch {
          /* continue to setup */
        }
        navigate('/postavljanje', { replace: true });
        return;
      }

      navigate('/otkrij', { replace: true });
    } catch (failure) {
      if (failure?.data?.code === 'GOOGLE_NOT_CONFIGURED') {
        setError('Google registracija nije uključena na poslužitelju.');
        return;
      }
      setError(failure?.data?.message || 'Google registracija nije uspjela.');
    }
  }

  const intro =
    path === 'civilian'
      ? {
          kicker: 'Korisnik usluga',
          title: 'Otvorite korisnički račun.',
          lead: 'Za pretraživanje i rezervacije kod pružatelja usluga — igraonice, wellness, ordinacije i ostalo.',
        }
      : path === 'partner'
        ? {
            kicker: 'Vaše poslovanje',
            title: 'Postavite svoje poslovanje.',
            lead:
              'Unesite osnovne podatke i otvorite račun. Djelatnost, izgled i objavu stranice dovršit ćete odmah nakon toga, korak po korak.',
          }
        : {
            kicker: 'Registracija',
            title: 'Kako se želite registrirati?',
            lead:
              'Odaberite što vam odgovara. Korisnici usluga rezerviraju termine kod pružatelja usluga, a pružatelji usluga postavljaju svoje poslovanje na Blizariju.',
          };

  const modeClass = path ? `register--${path}` : 'register--choose';

  return (
    <main className={`register register--atelier ${modeClass}`}>
      <SeoNoIndex title="Registracija — Blizari" />
      <div className="register__atmosphere" aria-hidden="true">
        <span className="register__shaft" />
        <span className="register__orb register__orb--a" />
        <span className="register__orb register__orb--b" />
        <span className="register__grain" />
        <span className="register__watermark">
          <BrandWordmark slot="watermark" tone="dark" decorative />
        </span>
      </div>

      <div className="register__layout">
        <aside className="register__spine" aria-hidden="true">
          <p className="register__spine-mark">
            <BrandWordmark slot="spine" tone="dark" decorative />
          </p>
        </aside>

        <div className="register__stage">
          <ScrollReveal as="header" className="register__intro">
            {path ? (
              <button
                type="button"
                className="register__back"
                onClick={() => {
                  setPath(null);
                  setError('');
                }}
              >
                ← Odabir uloge
              </button>
            ) : null}
            <p className="register__kicker">{intro.kicker}</p>
            <h1>{intro.title}</h1>
            <p className="register__lead">{intro.lead}</p>
          </ScrollReveal>

          {!path ? (
            <ScrollReveal
              as="div"
              className="register__paths"
              role="group"
              aria-label="Vrsta registracije"
            >
              <button
                type="button"
                className="register__path"
                onClick={() => setPath('civilian')}
              >
                <span className="register__path-kicker">Korisnik usluga</span>
                <span className="register__path-title">Želim rezervirati termine</span>
                <span className="register__path-note">
                  Račun za rezervacije kod pružatelja usluga, bez otvaranja vlastitog prostora.
                </span>
                <span className="register__path-cta">Nastavi kao korisnik usluga</span>
              </button>
              <button
                type="button"
                className="register__path"
                onClick={() => setPath('partner')}
              >
                <span className="register__path-kicker">Pružatelj usluga</span>
                <span className="register__path-title">Postavljam svoje poslovanje</span>
                <span className="register__path-note">
                  Otvorite svoju stranicu, odaberite djelatnost i vodite rezervacije
                  sa svojim klijentima.
                </span>
                <span className="register__path-cta">Nastavi kao pružatelj usluga</span>
              </button>
            </ScrollReveal>
          ) : null}

          {path === 'partner' ? (
            <ScrollReveal as="div" className="register__flow">
              <div className="register__google">
                <GoogleAuthButton
                  intent="register"
                  disabled={isLoading}
                  label=""
                  onCredential={onGoogleCredential}
                  onError={(message) => setError(message)}
                />
                {error ? <p className="register__google-error">{error}</p> : null}
                <p className="register__google-note">
                  Nakon registracije putem Googlea unijet ćete naziv poslovanja,
                  zatim djelatnost i izgled stranice. Možete se registrirati i
                  ispunjavanjem obrasca u nastavku.
                </p>
              </div>
              <BusinessSignupForm className="register__desk" />
            </ScrollReveal>
          ) : null}

          {path === 'civilian' ? (
            <ScrollReveal as="div" className="register__flow">
              <ClientSignupForm className="register__desk" />
            </ScrollReveal>
          ) : null}

          <ScrollReveal as="p" className="register__links">
            <Link to="/">Natrag na početnu</Link>
            <Link to="/login">Prijava</Link>
          </ScrollReveal>
        </div>
      </div>
    </main>
  );
}
