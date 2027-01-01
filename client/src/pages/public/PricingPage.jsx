import { Link } from 'react-router-dom';
import MarketingSeoPage from './MarketingSeoPage.jsx';
import { PRICING_SEO, breadcrumbJsonLd } from '../../lib/seo.js';

const PILOT_LEAD =
  'Dok traje zatvoreni pilot, Blizari možete koristiti potpuno besplatno. Nema pretplate ni skrivenih troškova. Ako se cijene promijene nakon pilota, o tome ćemo vas obavijestiti unaprijed.';

const PILOT_FEATURES = [
  'Vlastitu poslovnu stranicu za predstavljanje usluga.',
  'Online rezervacije i upravljanje terminima.',
  'Kalendar i pregled rezervacija.',
  'Evidenciju klijenata i članova.',
  'Upravljanje članarinama.',
  'Alate za jednostavniju organizaciju poslovanja.',
];

export default function PricingPage() {
  const crumbs = [
    { name: 'Početna', path: '/' },
    { name: 'Cijene', path: PRICING_SEO.path },
  ];

  return (
    <MarketingSeoPage
      seo={PRICING_SEO}
      kicker="Cijene"
      h1={PRICING_SEO.h1}
      lead={PILOT_LEAD}
      ctaLabel="Registrirajte svoje poslovanje"
      secondaryLabel="Pogledajte što Blizari nudi"
      breadcrumbs={crumbs}
      jsonLd={breadcrumbJsonLd(crumbs)}
    >
      <section className="seo-mkt__list" aria-label="Što možete koristiti tijekom pilota?">
        <h2 className="seo-mkt__h2">Što možete koristiti tijekom pilota?</h2>
        <p className="seo-mkt__price">0 EUR – tijekom zatvorenog pilota</p>
        <p>Sve dostupne funkcionalnosti Blizarija možete koristiti bez naknade:</p>
        <ul>
          {PILOT_FEATURES.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
      <div className="seo-mkt__note">
        <h2 className="seo-mkt__h2">Bez skrivenih troškova</h2>
        <p>Tijekom pilota ne naplaćujemo pretplatu ni naknade za navedene funkcionalnosti.</p>
        <h2 className="seo-mkt__h2">Što još nije dostupno?</h2>
        <p>Online kartična naplata i blagajna nisu dio trenutačne pilot-verzije Blizarija.</p>
        <h2 className="seo-mkt__h2">Što nakon pilota?</h2>
        <p>
          Budući cjenik objavit ćemo prije početka naplate. Imat ćete dovoljno vremena
          upoznati se s novim uvjetima i odlučiti želite li nastaviti koristiti Blizari.
        </p>
      </div>
      <div className="seo-mkt__note">
        <h2 className="seo-mkt__h2">Imate pitanje o cijenama?</h2>
        <p>
          Ako vas zanima kako funkcionira pilot, što je uključeno ili kako planiramo
          buduće cijene, slobodno nam se javite.
        </p>
        <Link className="seo-mkt__cta seo-mkt__cta--ghost" to="/kontakt">
          Kontaktirajte nas
        </Link>
      </div>
    </MarketingSeoPage>
  );
}
