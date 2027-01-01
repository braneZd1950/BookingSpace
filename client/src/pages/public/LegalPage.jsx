import { Link } from 'react-router-dom';
import BrandWordmark from '../../components/BrandWordmark.jsx';
import SeoHead from '../../components/SeoHead.jsx';
import { entityLine, legalEntity } from '../../lib/legal.js';
import './LegalPage.scss';

const docs = [
  { id: 'privatnost', label: 'Privatnost', to: '/privatnost' },
  { id: 'uvjeti', label: 'Uvjeti', to: '/uvjeti' },
  { id: 'kolacici', label: 'Kolačići', to: '/kolacici' },
  { id: 'dpa', label: 'DPA', to: '/dpa' },
  { id: 'podizvrsitelji', label: 'Podizvršitelji', to: '/podizvrsitelji' },
];

const SEO_BY_DOC = {
  privatnost: {
    title: 'Politika privatnosti — Blizari',
    description:
      'Kako Blizari obrađuje osobne podatke, pravna osnova, rokovi čuvanja i vaša prava prema GDPR-u.',
    path: '/privatnost',
  },
  uvjeti: {
    title: 'Uvjeti korištenja — Blizari',
    description:
      'Uvjeti korištenja Blizari platforme za pružatelje usluga i korisnike usluga — prava, obveze i ograničenja usluge.',
    path: '/uvjeti',
  },
  kolacici: {
    title: 'Politika kolačića — Blizari',
    description:
      'Koje kolačiće Blizari koristi, zašto i kako upravljati pristankom — bez marketinških tragova u pilotu.',
    path: '/kolacici',
  },
  dpa: {
    title: 'Ugovor o obradi podataka — Blizari',
    description:
      'Nacrt ugovora o obradi podataka između pružatelja usluga i platforme Blizari prema članku 28. GDPR-a.',
    path: '/dpa',
  },
  podizvrsitelji: {
    title: 'Podizvršitelji — Blizari',
    description:
      'Popis tehničkih pružatelja koje platforma Blizari koristi ili može koristiti za rad usluge.',
    path: '/podizvrsitelji',
  },
};

function ClauseBody({ section }) {
  return (
    <div className="legal__copy">
      <h2>{section.title}</h2>
      {section.summary ? (
        <p className="legal__summary">
          <span>Ukratko</span>
          {section.summary}
        </p>
      ) : null}
      {(section.paragraphs || []).map((text) => (
        <p key={text}>{text}</p>
      ))}
      {section.bullets?.length ? (
        <ul className="legal__bullets">
          {section.bullets.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
      {section.note ? <p className="legal__note">{section.note}</p> : null}
      {section.law ? <p className="legal__law">{section.law}</p> : null}
    </div>
  );
}

export default function LegalPage({
  docId,
  title,
  lead,
  basis,
  updated = '29. 12. 2026.',
  updatedIso = '2026-12-29',
  sections,
}) {
  const seo = SEO_BY_DOC[docId] || {
    title: `${title} — Blizari`,
    description: lead,
    path: `/${docId}`,
  };

  return (
    <main className="legal">
      <SeoHead title={seo.title} description={seo.description} path={seo.path} />
      <div className="legal__wash" aria-hidden="true" />

      <header className="legal__hero">
        <p className="legal__brand">
          <BrandWordmark slot="page" tone="dark" />
        </p>
        <p className="legal__kicker">Jasna pravila · RH i EU</p>
        <h1>{title}</h1>
        <p className="legal__lead">{lead}</p>
        {basis ? <p className="legal__basis">{basis}</p> : null}
        <p className="legal__meta">
          Na snazi od
          {' '}
          <time dateTime={updatedIso}>{updated}</time>
        </p>
      </header>

      <nav className="legal__tabs" aria-label="Pravni dokumenti">
        {docs.map((item) => (
          <Link
            key={item.id}
            to={item.to}
            className={item.id === docId ? 'is-on' : undefined}
            aria-current={item.id === docId ? 'page' : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="legal__sheet">
        <aside className="legal__id" aria-label="Tko stoji iza usluge">
          <p className="legal__aside-label">Tko stoji iza usluge</p>
          <p>{entityLine()}</p>
          <p className="legal__id-note">
            {legalEntity.productName}
            {' '}
            je alat za rezervacije. Pružatelji usluga putem Blizarija nude svoje usluge,
            termine i članstva, a korisnici mogu pregledavati ponudu i obavljati rezervacije.
            Blizari osigurava tehničku platformu koja ih povezuje. Svi imamo svoja prava i
            obveze po hrvatskom i europskom pravu.
          </p>
        </aside>

        <ol className="legal__list">
          {sections.map((section, index) => (
            <li key={section.title} className="legal__clause" id={section.id || undefined}>
              <span className="legal__index" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <ClauseBody section={section} />
            </li>
          ))}
        </ol>

        <aside className="legal__aside" aria-label="Tko je za što odgovoran">
          <p className="legal__aside-label">Tko je za što odgovoran</p>
          <div className="legal__roles">
            <div>
              <strong>Korisnik usluga</strong>
              <span>
                Čuvate svoj račun, dolazite na termin ili ga otkažete na vrijeme,
                prema pravilima pružatelja usluga. Odgovarate za točnost podataka koje unesete.
              </span>
            </div>
            <div>
              <strong>Pružatelj usluga</strong>
              <span>
                Odgovara za uslugu, cijene, članstvo, rok otkaza i odnos s vama.
                U pravilu je voditelj obrade podataka svojih korisnika usluga.
              </span>
            </div>
            <div>
              <strong>
                {legalEntity.productName}
                {' '}
                (platforma)
              </strong>
              <span>
                Pruža tehničku platformu. Za podatke korisnika usluga pružatelja usluga u pravilu
                djeluje kao izvršitelj obrade; za račune, naplatu i sigurnost
                platforme kao samostalni voditelj. Ne izvršava uslugu umjesto
                pružatelja usluga.
              </span>
            </div>
          </div>
        </aside>

        <footer className="legal__closing">
          <p>
            Primjenjuje se pravo Republike Hrvatske i neposredno pravo EU
            (uključujući GDPR). Sporove rješavaju sudovi u RH, uz zaštitu koja
            potrošačima pripada po zakonu.
          </p>
          <p>
            Pitanja o ovim pravilima:
            {' '}
            <a href={`mailto:${legalEntity.email}`}>{legalEntity.email}</a>
          </p>
        </footer>
      </div>
    </main>
  );
}
