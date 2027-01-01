import { contactEmail } from '../../lib/contact.js';
import { legalEntity } from '../../lib/legal.js';
import {
  cookiesSections,
  dpaSections,
  privacySections,
  subprocessorsSections,
  termsSections,
} from '../../../../shared/platformLegal/sections.js';
import InfoPage from './InfoPage.jsx';
import LegalPage from './LegalPage.jsx';

export function PrivacyPage() {
  return (
    <LegalPage
      docId="privatnost"
      title="Politika privatnosti"
      lead="Jednostavno: što radimo s vašim podacima, zašto, koliko dugo — i kako ostvarujete svoja prava."
      basis="GDPR (Uredba EU 2016/679) · Zakon o provedbi Opće uredbe o zaštiti podataka (RH) · propisi Republike Hrvatske"
      sections={privacySections(legalEntity)}
    />
  );
}

export function TermsPage() {
  return (
    <LegalPage
      docId="uvjeti"
      title="Uvjeti korištenja"
      lead="Pravila igre: što smijete očekivati od aplikacije, što od pružatelja usluga — i što očekujemo od vas."
      basis="Zakon o obveznim odnosima · Zakon o elektroničkoj trgovini · Zakon o zaštiti potrošača (kad se primjenjuje) · GDPR · pravo RH i EU"
      sections={termsSections(legalEntity)}
    />
  );
}

export function CookiesPage() {
  return (
    <LegalPage
      docId="kolacici"
      title="Politika kolačića"
      lead="Što preglednik pamti kod nas — uglavnom da ostanete prijavljeni, bez marketinških tragova."
      basis="Zakon o elektroničkim komunikacijama · GDPR · praksa ePrivacy"
      sections={cookiesSections(legalEntity)}
    />
  );
}

export function DpaPage() {
  return (
    <LegalPage
      docId="dpa"
      title="Ugovor o obradi podataka"
      lead="Pružatelj usluga vodi podatke svojih korisnika usluga. Mi ih obrađujemo u njegovo ime, samo radi rada aplikacije."
      basis="Članak 28. GDPR-a · Zakon o provedbi Opće uredbe o zaštiti podataka"
      sections={dpaSections(legalEntity)}
    />
  );
}

export function SubprocessorsPage() {
  return (
    <LegalPage
      docId="podizvrsitelji"
      title="Podizvršitelji"
      lead="Koji tehnički pružatelji mogu obrađivati podatke za rad platforme — i što još treba potvrditi."
      basis="Članak 28. GDPR-a · javni popis uz DPA"
      sections={subprocessorsSections(legalEntity)}
    />
  );
}

export function FeedbackPage() {
  return (
    <InfoPage title="Povratna informacija">
      <p>
        Ako nešto zapne, ili vam u danu fali nešto što biste stvarno koristili,
        dovoljna je jedna rečenica.
      </p>
      <p>
        Pošaljite je na <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
      </p>
    </InfoPage>
  );
}

export function ContactPage() {
  return (
    <InfoPage
      title="Kontakt"
      path="/kontakt"
      description="Kontaktirajte Blizari podršku ili se javite svom pružatelju usluga zbog termina. E-pošta za platformu je dostupna na ovoj stranici."
    >
      <p>Za svoj termin javite se pružatelju usluga kod kojeg ste upisani.</p>
      <p>
        Za sam Blizari pišite na{' '}
        <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
      </p>
    </InfoPage>
  );
}
