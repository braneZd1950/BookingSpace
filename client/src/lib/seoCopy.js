/**
 * Marketing SEO copy only (titles, leads, bullets).
 * Kept separate from seo.js logic so Sonar CPD does not treat repeated
 * catalogue shapes as duplicated code — same approach as platformLegal.
 *
 * Audience/feature rows: [slug, title, description, h1, lead, bullets, cta?]
 * Hub/legal rows keep a small named shape used once by seo.js expanders.
 */

export const HOME_SEO = {
  path: '/',
  title: 'Blizari – Online rezervacije i upravljanje poslovanjem',
  description:
    'Upravljajte terminima, rezervacijama, klijentima, članovima i uslugama na jednom mjestu. Blizari pojednostavljuje svakodnevno poslovanje.',
};

export const AUDIENCE_BASE = '/za-koga-je-blizari';
export const FEATURE_BASE = '/funkcionalnosti';

export const AUDIENCE_HUB_COPY = {
  title: 'Za koga je Blizari — djelatnosti i uslužna poslovanja',
  description:
    'Blizari pomaže fitness i pilates studijima, salonima, igraonicama, wellness centrima i iznajmljivačima sportskih terena organizirati termine i rezervacije.',
  h1: 'Za koga je Blizari?',
  lead:
    'Vodite studio, salon, igraonicu ili iznajmljujete sportske terene? Ako vaš posao uključuje klijente, termine i rezervacije, Blizari vam pomaže da sve držite pod kontrolom.',
  leads: [
    'Vodite studio, salon, igraonicu ili iznajmljujete sportske terene? Ako vaš posao uključuje klijente, termine i rezervacije, Blizari vam pomaže da sve držite pod kontrolom.',
    'Dobivate vlastitu poslovnu stranicu, pregledan raspored i jednostavniji način upravljanja rezervacijama i klijentima. Sve na jednom mjestu, uz potpunu kontrolu nad vlastitim poslovanjem.',
  ],
};

export const FEATURES_HUB_COPY = {
  title: 'Mogućnosti Blizaria — rezervacije, članovi, termini',
  description:
    'Pregled onoga što Blizari nudi danas: online rezervacije, članovi, usluge, članarine i vlastita poslovna stranica.',
  h1: 'Mogućnosti Blizaria',
  lead:
    'Samo ono što je dostupno u pilotu — bez obećanja koja još nisu u proizvodu.',
};

export const PRICING_SEO = {
  path: '/cijene',
  title: 'Cijene Blizaria — pilot besplatno',
  description:
    'Dok traje zatvoreni pilot, Blizari možete koristiti potpuno besplatno. Nema pretplate ni skrivenih troškova. Ako se cijene promijene nakon pilota, o tome ćemo vas obavijestiti unaprijed.',
  h1: 'Jednostavno i bez iznenađenja.',
};

/** @type {Array<[string, string, string, string, string, string[], string?]>} */
export const AUDIENCE_ROWS = [
  [
    'fitness',
    'Program za fitness studije i online rezervacije | Blizari',
    'Upravljajte grupnim treninzima, kapacitetima, članovima i članarinama. Omogućite online rezervacije putem vlastite stranice studija.',
    'Jednostavnije upravljanje fitness studijem',
    'Blizari pomaže fitness i sportskim studijima organizirati termine, članove i rezervacije — bez WhatsApp zbrke i bez dijeljenja klijenata s konkurencijom.',
    [
      'Raspored grupnih i individualnih treninga uz kapacitet termina',
      'Evidencija članova i status članarine',
      'Paketi / članarine koje vlasnik dodaje i obnavlja',
      'Online rezervacija i otkaz putem vaše stranice /s/…',
      'Kalendar zauzeća bez izlaganja osobnih podataka članova',
      'Pregled aktivnosti u studijskom prostoru',
    ],
    'Organizirajte svoj fitness studio uz Blizari',
  ],
  [
    'pilates-yoga',
    'Program za Pilates i yoga studije | Blizari',
    'Organizirajte satove, kapacitete i članove. Klijenti rezerviraju online na vašoj stranici — vi zadržavate odnos s njima.',
    'Mirniji raspored za Pilates i yoga studio',
    'Manje poruka oko slobodnih mjesta, jasniji raspored satova i članarine na jednom mjestu — prilagođeno studijima koji rade s terminima i grupama.',
    [
      'Termini i kapaciteti za manje i veće grupe',
      'Članovi i paketi koje vodite vi',
      'Self-book i otkaz unutar pravila studija',
      'Vlastita javna stranica studija (slug)',
      'Staff / treneri kad trebate više osoba u rasporedu',
    ],
    'Podesite studio u Blizariju',
  ],
  [
    'kozmeticki-saloni',
    'Program za kozmetičke i frizerske salone | Blizari',
    'Upravljajte terminima, uslugama i klijentima. Omogućite online rezervacije na vlastitoj stranici salona.',
    'Termin i klijent — bez beskrajnog dogovaranja',
    'Saloni koji rade po terminima mogu klijentima dati jasnu dostupnost, a sebi pregledan kalendar i evidenciju — bez online naplate u appu (pilot).',
    [
      'Usluge i trajanje termina koje sami definirate',
      'Rezervacije i otkazi u jednom kalendaru',
      'Računi klijenata / članova uz status',
      'Vlastita poveznica za dijeljenje (WhatsApp, Instagram)',
      'Bez indeksiranja tuđih klijenata — privatnost tenanta',
    ],
    'Pokrenite stranicu salona',
  ],
  [
    'igraonice',
    'Sustav za dječje igraonice i rođendaonice | Blizari',
    'Organizirajte rezervacije prostora i termina. Roditelji rezerviraju online, vi vidite raspored na jednom mjestu.',
    'Raspored igraonice bez telefonskog kaosa',
    'Za igraonice i proslave: jasniji termini, kapaciteti i kontakt s klijentima preko vaše stranice — ne preko javnog kataloga konkurenata.',
    [
      'Rezervacije termina / prostora s kapacitetom',
      'Pregled dana u kalendaru',
      'Evidencija klijenata koje vi vodite',
      'Dijeljenje vlastitog linka roditeljima',
      'Pilot: naplata i dalje na način koji već koristite',
    ],
    'Organizirajte rezervacije uz Blizari',
  ],
  [
    'wellness',
    'Rezervacije za wellness centre | Blizari',
    'Upravljajte terminima, uslugama i klijentima u wellnessu. Online rezervacije na vašoj stranici, bez gubitka kontrole nad klijentima.',
    'Wellness termini pod kontrolom',
    'Masaže, tretmani i individualni termini — klijenti biraju dostupnost, vi pratite raspored i članarine bez dijeljenja podataka s drugim poslovanjima.',
    [
      'Usluge i dostupni slotovi',
      'Online rezervacija i otkaz',
      'Članovi / paketi kad radite s pretplatama',
      'Vlastita stranica centra',
      'Analitika osnovnih aktivnosti poslovanja',
    ],
    'Isprobajte Blizari za wellness',
  ],
  [
    'sportski-tereni',
    'Online rezervacije sportskih terena | Blizari',
    'Organizirajte najam jednog ili više sportskih terena. Za svaki teren odredite cijenu, trajanje i dostupnost, a igrači rezerviraju online na vašoj stranici.',
    'Online rezervacije sportskih terena',
    'Iznajmljujete jedan ili više terena za nogomet, košarku ili tenis? Igrači na vašoj stranici biraju teren i slobodan termin, a vi pratite sve rezervacije u kalendaru.',
    [
      'Svaki teren dodajte kao zasebnu uslugu s vlastitom cijenom i rasporedom',
      'Za svaki teren odredite trajanje najma, primjerice 60 ili 90 minuta',
      'U istom terminu svaki teren prima samo jednu rezervaciju, a ostali tereni ostaju dostupni',
      'Naplatu dogovarate s igračima, bez automatske online naplate',
    ],
    'Organizirajte najam terena uz Blizari',
  ],
];

/** @type {Array<[string, string, string, string, string, string[]]>} */
export const FEATURE_ROWS = [
  [
    'online-rezervacije',
    'Online rezervacije termina | Blizari',
    'Omogućite klijentima online rezervacije i otkaz na vašoj stranici. Vi upravljate kapacitetom i pravilima otkaza.',
    'Online rezervacije bez beskrajnih poruka',
    'Klijenti vide dostupnost i rezerviraju sami. Vi u svom poslovnom prostoru pratite i po potrebi otkazujete termine.',
    [
      'Self-book uz aktivnu članarinu (pravila pružatelja usluga)',
      'Kapacitet termina i status dostupnosti',
      'Otkaz unutar prozora koji postavite',
      'Obavijesti e-poštom (kad je SMTP podešen)',
    ],
  ],
  [
    'upravljanje-clanovima',
    'Upravljanje članovima i klijentima | Blizari',
    'Dodajte članove, pratite status i obnovu paketa. Evidencija klijenata ostaje unutar vašeg poslovanja.',
    'Članovi i klijenti na jednom mjestu',
    'Vlasnik dodaje i obnavlja članarine, suspendira kad treba — bez izlaganja podataka drugim tenantima.',
    [
      'Lista članova u poslovanju',
      'Dodaj / obnovi / suspend',
      'Pozivnice i privremene lozinke e-poštom',
      'Odvojeni prostori po pružatelju usluga (tenant izolacija)',
    ],
  ],
  [
    'usluge-i-termini',
    'Upravljanje uslugama i terminima | Blizari',
    'Definirajte usluge, trajanje i kapacitete. Vodite dnevni raspored i kalendar rezervacija.',
    'Usluge, sati i kapaciteti',
    'Postavite što nudite i kada ste dostupni. Sustav drži kapacitet termina pod kontrolom.',
    [
      'Usluge pružatelja usluga',
      'Radno vrijeme i dostupni slotovi',
      'Kalendar i termini vlasnika',
      'Opcionalni trener / staff na rezervaciji',
    ],
  ],
  [
    'clanarine-i-paketi',
    'Članarine i paketi | Blizari',
    'Vodite pakete i preostale termine. Blagajna i kartična naplata u appu nisu dio trenutačnog pilota.',
    'Članarine i paketi koje vi kontrolirate',
    'U pilotu članarine vodite kroz dodaj / obnovi u aplikaciji. Fizička naplata ostaje na vašoj blagajni dok ne uvedemo blagajnu UI.',
    [
      'Planovi i članarine u poslovanju',
      'Preostali termini utječu na rezervacije',
      'Bez Stripe / online kartica u ovom demu',
      'Jasna komunikacija statusa članu',
    ],
  ],
];

/** Static prerender extras: [path, title, description, h1, lead, bullets?, linkPairs?, changefreq?, priority?] */
export const STATIC_PRERENDER_ROWS = [
  [
    '/',
    null,
    null,
    'Vaš termin. U džepu.',
    'Rezervirajte, otkažite i pratite članarinu na webu i u aplikaciji — isti račun, bez poruka i dogovaranja.',
    [
      'Vlastita poslovna stranica i online rezervacije',
      'Upravljanje terminima, uslugama i kapacitetima',
      'Evidencija članova / klijenata i članarina',
      'Klijenti ostaju vaši — Blizari nije katalog konkurencije',
    ],
    'home-links',
    'weekly',
    '1.0',
  ],
  [
    '/cijene',
    null,
    null,
    null,
    'Dok traje zatvoreni pilot, Blizari možete koristiti potpuno besplatno. Nema pretplate ni skrivenih troškova. Ako se cijene promijene nakon pilota, o tome ćemo vas obavijestiti unaprijed.',
    [
      'Vlastitu poslovnu stranicu za predstavljanje usluga.',
      'Online rezervacije i upravljanje terminima.',
      'Kalendar i pregled rezervacija.',
      'Evidenciju klijenata i članova.',
      'Upravljanje članarinama.',
      'Alate za jednostavniju organizaciju poslovanja.',
    ],
    'pricing-links',
    'monthly',
    '0.8',
  ],
  [
    '/o-nama',
    'O nama — Blizari',
    'Blizari je nastao iz stvarnog problema: termini, rezervacije i klijenti u bilježnicama i porukama. Gradimo jednostavan alat za uslužna poslovanja.',
    'O nama',
    'Jedna ideja i želja da vođenje poslovanja bude jednostavnije. Gradimo alat koji vlasnicima uslužnih poslovanja štedi vrijeme na administraciji — uz vlastitu stranicu i kontrolu nad klijentima.',
    null,
    'about-links',
    'monthly',
    '0.6',
  ],
  [
    '/kontakt',
    'Kontakt — Blizari',
    'Kontaktirajte Blizari podršku ili se javite svom pružatelju usluga zbog termina.',
    'Kontakt',
    null,
    null,
    'contact-links',
    'monthly',
    '0.6',
  ],
  [
    '/otkrij',
    'Otkrij usluge i pružatelje usluga — Blizari',
    'Pregledajte poslovanja i bez članstva. Rezervacija ovisi o pravilima usluge, uključujući obaveznu članarinu.',
    'Pronađite uslugu ili mjesto koje tražite.',
    'Aktivna poslovanja mogu se pregledati i bez članstva. Rezervacija ide na stranicu odabranog poslovanja.',
    null,
    'discover-links',
    'weekly',
    '0.5',
  ],
];

/** Legal pages: [slug, heading, description, lead] */
export const LEGAL_ROWS = [
  [
    'privatnost',
    'Politika privatnosti',
    'Kako Blizari obrađuje osobne podatke, pravna osnova, rokovi čuvanja i vaša prava prema GDPR-u.',
    'Jednostavno: što radimo s vašim podacima, zašto, koliko dugo — i kako ostvarujete svoja prava.',
  ],
  [
    'uvjeti',
    'Uvjeti korištenja',
    'Uvjeti korištenja Blizari platforme za pružatelje usluga i korisnike usluga — prava, obveze i ograničenja usluge.',
    'Pravila korištenja aplikacije za pružatelje usluga i korisnike usluga.',
  ],
  [
    'kolacici',
    'Politika kolačića',
    'Koje kolačiće Blizari koristi, zašto i kako upravljati pristankom.',
    'Što preglednik pamti kod nas — uglavnom da ostanete prijavljeni.',
  ],
  [
    'dpa',
    'Ugovor o obradi podataka',
    'Nacrt ugovora o obradi podataka između pružatelja usluga i platforme Blizari prema članku 28. GDPR-a.',
    'Pružatelj usluga vodi podatke svojih korisnika usluga. Mi ih obrađujemo u njegovo ime.',
  ],
  [
    'podizvrsitelji',
    'Podizvršitelji',
    'Popis tehničkih pružatelja koje platforma Blizari koristi ili može koristiti za rad usluge.',
    'Koji tehnički pružatelji mogu obrađivati podatke za rad platforme.',
  ],
];
