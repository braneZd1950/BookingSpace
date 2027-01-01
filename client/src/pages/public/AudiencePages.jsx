import { Link } from 'react-router-dom';
import { useParams } from 'react-router-dom';
import MarketingSeoPage from './MarketingSeoPage.jsx';
import {
  AUDIENCE_HUB,
  AUDIENCE_PAGES,
  breadcrumbJsonLd,
  organizationJsonLd,
} from '../../lib/seo.js';
import { NotFoundPage } from './StatusPage.jsx';

const LABELS = {
  fitness: 'Fitness',
  'pilates-yoga': 'Pilates i yoga',
  'kozmeticki-saloni': 'Kozmetički saloni',
  igraonice: 'Igraonice',
  wellness: 'Wellness',
  'sportski-tereni': 'Sportski tereni',
};

const HUB_CARD_COPY = {
  fitness: {
    title: 'Fitness i sportski studiji',
    text: 'Treninzi, članovi, raspored i rezervacije – sve na jednom mjestu. Članovi mogu jednostavno provjeriti termine i rezervirati trening, a vi se možete više posvetiti poslu, umjesto dogovaranju preko poruka.',
  },
  'pilates-yoga': {
    title: 'Pilates i yoga studiji',
    text: 'Organizirajte grupne satove, pratite slobodna mjesta i vodite evidenciju članarina. Vaši polaznici lakše pronalaze odgovarajući termin, a vi uvijek imate pregled nad rasporedom.',
  },
  'kozmeticki-saloni': {
    title: 'Kozmetički saloni',
    text: 'Manje telefonskih poziva i poruka oko dogovaranja termina. Predstavite svoje usluge na vlastitoj stranici, omogućite klijentima pregled dostupnih termina i vodite svoj kalendar jednostavnije.',
  },
  igraonice: {
    title: 'Igraonice i proslave',
    text: 'Organizirajte rođendane, proslave i druge događaje bez nepotrebnog preklapanja termina. Predstavite prostor, dostupne termine i informacije koje roditeljima trebaju prije rezervacije.',
  },
  wellness: {
    title: 'Wellness i masažni studiji',
    text: 'Bavite se masažama, tretmanima ili drugim wellness uslugama? Omogućite klijentima jednostavniji odabir termina, a sebi osigurajte pregledan raspored i evidenciju rezervacija.',
  },
  'sportski-tereni': {
    title: 'Sportski tereni',
    text: 'Iznajmljujete teren za nogomet, košarku, tenis ili neki drugi sport? Prikažite dostupne termine i omogućite igračima da rezerviraju vrijeme za igru. Vi na jednom mjestu pratite rezervacije i raspoloživost svojih terena.',
  },
};

export function AudienceHubPage() {
  const crumbs = [
    { name: 'Početna', path: '/' },
    { name: 'Za koga je Blizari', path: AUDIENCE_HUB.path },
  ];
  return (
    <MarketingSeoPage
      seo={AUDIENCE_HUB}
      kicker="Djelatnosti"
      h1={AUDIENCE_HUB.h1}
      lead={AUDIENCE_HUB.lead}
      leads={AUDIENCE_HUB.leads}
      ctaLabel="Isprobajte Blizari"
      secondaryLabel="Pogledajte što možete s Blizarijem"
      breadcrumbs={crumbs}
      jsonLd={[
        organizationJsonLd(),
        breadcrumbJsonLd(crumbs),
      ]}
    >
      <div className="seo-mkt__cards">
        {Object.entries(AUDIENCE_PAGES).map(([slug, page]) => {
          const card = HUB_CARD_COPY[slug];
          return (
            <Link key={slug} className="seo-mkt__card" to={page.path}>
              <strong>{card?.title || LABELS[slug] || slug}</strong>
              <span>{card?.text || page.lead}</span>
            </Link>
          );
        })}
      </div>
      <div className="seo-mkt__note">
        <h2 className="seo-mkt__h2">Vaš posao ostaje vaš.</h2>
        <p>
          Svako poslovanje dobiva vlastitu stranicu i upravlja svojim klijentima,
          uslugama i rezervacijama. Blizari vam daje alate za organizaciju poslovanja –
          ne pretvara vaš posao u javni katalog u kojem se natječete s drugim pružateljima usluga.
        </p>
        <p>
          Korisnici mogu pregledavati poslovne stranice i bez članstva.
          Mogućnost rezervacije ovisi o pravilima pojedinog poslovanja.
          Ako je za rezervaciju potrebna aktivna članarina, korisnik će je prvo morati aktivirati.
        </p>
        <p>Vi vodite svoj posao. Blizari vam pomaže da ga vodite jednostavnije.</p>
      </div>
    </MarketingSeoPage>
  );
}

export function AudienceDetailPage() {
  const { niche } = useParams();
  const page = AUDIENCE_PAGES[niche];
  if (!page) return <NotFoundPage />;

  const crumbs = [
    { name: 'Početna', path: '/' },
    { name: 'Za koga je Blizari', path: AUDIENCE_HUB.path },
    { name: LABELS[niche] || niche, path: page.path },
  ];

  return (
    <MarketingSeoPage
      seo={page}
      kicker={LABELS[niche]}
      h1={page.h1}
      lead={page.lead}
      bullets={page.bullets}
      ctaLabel={page.cta}
      breadcrumbs={crumbs}
      jsonLd={breadcrumbJsonLd(crumbs)}
    >
      <p className="seo-mkt__note">
        Opisujemo samo funkcionalnosti dostupne u trenutačnom pilotu.
        Blagajna i online kartično plaćanje nisu dio ovog dema.
      </p>
    </MarketingSeoPage>
  );
}
