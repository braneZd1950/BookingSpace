/**
 * Predlošci pravila za pružatelja usluga (voditelj obrade).
 * Generiraju se spremni za objavu s podacima poslovanja iz registracije / postavki.
 * Nisu formalni pravni savjet — pružatelj usluga ih može kasnije dopuniti (adresa, OIB, posebna pravila).
 */

import { findSignupNiche } from './siteTemplates.js';

function clean(value) {
  return String(value || '').trim();
}

/** Djelatnost iz niše / custom / activity polja — za gotove predloške. */
export function resolveStudioActivity(studio = {}) {
  const custom = clean(studio.nicheCustom) || clean(studio.activity);
  if (custom) return custom;
  const nicheId = clean(studio.niche);
  if (!nicheId || nicheId === 'generic') return '';
  return findSignupNiche(nicheId)?.name || '';
}

function studioIdentity(studio = {}) {
  const name = clean(studio.name) || 'Pružatelj usluga';
  const email = clean(studio.email);
  const phone = clean(studio.phone);
  const address = clean(studio.address);
  const activity = resolveStudioActivity(studio);
  const contact = [email, phone, address].filter(Boolean);
  const who = contact.length ? `${name} (${contact.join(' · ')})` : name;
  return { name, email, phone, address, activity, contact, who };
}

function activityClause(activity) {
  if (!activity) return '';
  return ` Djelatnost / vrsta usluge: ${activity}.`;
}

function laterIdentityNote(hasAddress) {
  if (hasAddress) return '';
  return ' Dodatne identifikacijske podatke (puna adresa sjedišta, OIB ako je primjenjivo) možete dopuniti kasnije u postavkama poslovanja — predložak je već spreman za korištenje s podacima koje ste unijeli pri registraciji.';
}

export function generateStudioPrivacy(studio) {
  const { name, email, address, activity, contact, who } = studioIdentity(studio);
  const contactLine = contact.length
    ? `Za zahtjeve vezane uz zaštitu podataka obratite se: ${contact.join(' · ')}.`
    : `Za zahtjeve vezane uz zaštitu podataka obratite se pružatelju usluga ${name} putem kontaktnih podataka na stranici.`;

  return [
    `Politika privatnosti — ${name}`,
    '',
    `Ova politika odnosi se na pružatelja usluga ${name} koji koristi platformu Blizari.${activityClause(activity)} ${name} u pravilu određuje svrhe i načine obrade podataka svojih korisnika usluga (voditelj obrade). Blizari, kada obrađuje te podatke prema uputama pružatelja usluga radi rada aplikacije, djeluje kao izvršitelj obrade. Blizari zasebno obrađuje podatke pružatelja usluga radi računa, naplate i sigurnosti platforme, prema vlastitoj Politici privatnosti. Korisnik usluga koji samo rezervira nije zbog toga voditelj obrade. Ovaj dokument nije zamjena za pravni savjet.`,
    '',
    '1. Voditelj obrade',
    `${who} određuje svrhe i načine obrade podataka korisnika usluga i članova te je voditelj obrade u smislu Opće uredbe o zaštiti podataka (GDPR) i hrvatskih propisa o zaštiti osobnih podataka.${laterIdentityNote(Boolean(address))}`,
    '',
    '2. Uloga platforme Blizari',
    'Platforma Blizari omogućuje hosting stranice, prijave, evidenciju termina, članarina i povezane tehničke funkcije. Za podatke korisnika usluga koje obrađuje u ime pružatelja usluga, Blizari je izvršitelj obrade. Za podatke pružatelja usluga (račun, pretplata, sigurnost) Blizari je samostalni voditelj obrade. Opća pravila platforme dostupna su na Blizariju (Privatnost, Uvjeti, Kolačići, DPA, Podizvršitelji) i odvojena su od ove politike pružatelja usluga.',
    '',
    '3. Koje podatke obrađujemo',
    'Ovisno o korištenju usluge: identifikacijski i kontaktni podaci (ime, e-pošta, telefon), podaci o rezervacijama i članarinama, komunikacija s pružateljem usluga te tehnički podaci potrebni za prijavu, sigurnost i stabilan rad (npr. sesija, zapis prijave).',
    '',
    '4. Svrhe i pravne osnove',
    'Podatke obrađujemo radi: (a) ugovaranja i izvršenja rezervacije ili članarine (izvršenje ugovora); (b) obavijesti o terminima i odgovora na upite; (c) privole kad je to potrebno za određene radnje u aplikaciji; (d) legitimnog interesa za sigurnost, sprječavanje zlouporabe i osnovno poboljšanje usluge; (e) ispunjavanja zakonskih obveza kad postoje.',
    '',
    '5. Kome dijelimo podatke',
    'Podatke ne prodajemo. Dijelimo ih samo s tehničkim pružateljima nužnim za rad (npr. hosting, e-pošta, platforma Blizari) i s nadležnim tijelima kad to zakon nalaže. Svaki tehnički pružatelj smije obrađivati podatke samo u skladu s ugovorom i zakonom.',
    '',
    '6. Prijenos izvan EGP-a',
    'Ako se podaci tehnički obrađuju izvan Europskog gospodarskog prostora (npr. kod određenih tehničkih pružatelja oblaka), primjenjuju se odgovarajuća jamstva predviđena GDPR-om.',
    '',
    '7. Rokovi čuvanja',
    'Podatke čuvamo dok je račun ili članarina aktivna i onoliko koliko je potrebno za evidenciju rezervacija, rješavanje sporova i zakonske rokove. Nakon toga brišemo ili anonimiziramo podatke kad više nisu potrebni.',
    '',
    '8. Vaša prava',
    'Imate pravo na uvid, ispravak, brisanje, ograničenje obrade, prenosivost podataka, prigovor te povlačenje privole (ako se obrada temelji na privoli), u skladu s GDPR-om. Povlačenje privole ne utječe na zakonitost obrade do povlačenja, ali može ograničiti rezervacije i članstvo u aplikaciji.',
    '',
    '9. Prigovor nadzornom tijelu',
    'Ako smatrate da se vaši podaci obrađuju protivno propisima, možete podnijeti prigovor Agenciji za zaštitu osobnih podataka (AZOP), Selska cesta 136, 10000 Zagreb, https://azop.hr.',
    '',
    '10. Automatizirano odlučivanje',
    `${name} ne donosi odluke koje proizvode pravne ili slično značajne učinke isključivo automatiziranom obradom, osim ako vas o tome posebno obavijesti.`,
    '',
    '11. Kontakt',
    contactLine,
    '',
    '12. Izmjene',
    `${name} može ažurirati ovu politiku. Važeća verzija objavljuje se na ovoj stranici.`,
  ].join('\n');
}

export function generateStudioTerms(studio) {
  const { name, address, activity, contact, who } = studioIdentity(studio);

  return [
    `Uvjeti poslovanja i rezervacija — ${name}`,
    '',
    'Uvod — tko je tko',
    `${who} (dalje: „pružatelj usluga”) samostalno pruža usluge${activity ? ` u području: ${activity}` : ''}, određuje cijene, termine, otkazivanja i članarine te je ugovorna strana prema vama za te usluge. Tehničku aplikaciju i hosting stranice pruža platforma Blizari (dalje: „platforma”). Vi ste korisnik usluga. Ovi uvjeti uređuju odnos između vas i pružatelja usluga. Odnos prema platformi uređen je odvojenim Uvjetima korištenja Blizarija. Ovaj dokument nije zamjena za pravni savjet.`,
    '',
    '1. Opseg',
    `Ovi uvjeti stupaju na snagu kada: (a) rezervirate termin, (b) aktivirate ili koristite članarinu / paket, (c) otvorite račun radi rezervacija ili (d) na drugi način izričito prihvatite uvjete. Odnose se na korištenje rezervacijske stranice pružatelja usluga ${name}, online rezervacije, članarine i komunikaciju o terminima. Ne uređuju opće poslovanje platforme Blizari ni usluge trećih strana izvan pružatelja usluga. Ako ne pristajete, nemojte rezervirati ni koristiti račun za rezervacije.`,
    '',
    '2. Rezervacije, otkazivanje i nedolazak',
    'Termini se rezerviraju online prema dostupnosti, radnom vremenu i kapacitetu koje određuje pružatelj usluga. Rok za otkazivanje (npr. broj sati prije početka) objavljuje se na stranici rezervacije i/ili uz uslugu; otkaz unutar toga roka u pravilu briše rezervaciju i ne troši termin iz paketa, osim ako pružatelj usluga drugačije i jasno navede. Otkaz izvan roka, nedolazak ili znatno kasni dolazak pružatelj usluga može tretirati kao iskorišten termin iz članarine / paketa, u skladu s pravilima objavljenima pri rezervaciji. Pružatelj usluga može odbiti ili pomaknuti termin zbog kapaciteta, zatvaranja ili više sile te će vas o tome razumno obavijestiti kad je to moguće.',
    '',
    '3. Članarine i plaćanja',
    'Cijene, broj uključenih termina, trajanje paketa, način plaćanja (npr. kod pružatelja usluga, uplatnica, kartica ako je uključena) i uvjeti povrata navode se pri kupnji ili aktivaciji konkretnog paketa / članarine. Vrijede uvjeti toga paketa; opći opis na stranici nije zamjena za cijenu i rokove potvrđene pri aktivaciji. Povrati i zamjene odvijaju se prema politici pružatelja usluga i obveznim propisima (uključujući prava potrošača kad se primjenjuju). Online naplata putem platforme dostupna je samo ako je pružatelj usluga uključi; inače se uplata dogovara izravno s pružateljem usluga.',
    '',
    '4. Račun i obrada podataka',
    'Za rezervacije i članstvo može biti potrebna prijava (račun). Obrada osobnih podataka ne temelji se isključivo na privoli: ovisno o svrsi, pružatelj usluga se može osloniti na izvršenje ugovora (rezervacija / članarina), zakonske obveze, legitimni interes (npr. sigurnost) ili privolu — detalji su u Politici privatnosti pružatelja usluga. Privola se traži samo tamo gdje je to pravna osnova; njezino povlačenje ne utječe na zakonitost obrade do povlačenja, ali može ograničiti funkcije koje ovise o privoli. Pregled javnog sadržaja stranice u pravilu nije uvjetovan privolom za rezervacije.',
    '',
    '5. Odgovornost',
    `${name} odgovara za sadržaj svoje ponude, točnost termina koje objavi, izvršenje usluge, članarine i komunikaciju s korisnicima usluga, u skladu s ugovorom i primjenjivim zakonom. Platforma Blizari odgovara za tehnički rad aplikacije (dostupnost sustava rezervacija, sigurnost računa na razini platforme) u skladu sa svojim uvjetima — ne za kvalitetu usluge, cijene, otkaznu politiku pružatelja usluga ni sporove između vas i pružatelja usluga. Ni pružatelj usluga ni platforma ne isključuju odgovornost koju zakon ne dopušta isključiti (npr. za namjeru, grubu nepažnju ili odgovornost prema potrošaču u mjeri u kojoj je obvezna). Za prekide uzrokovane trećim stranama ili okolnostima izvan razumne kontrole odgovornost je ograničena samo u mjeri dopuštenoj zakonom.`,
    '',
    '6. Prihvatljiva uporaba',
    'Zabranjeno je zloupotrebljavati rezervacije (npr. lažne rezervacije, masovno blokiranje termina), dijeliti pristupne podatke, ometati rad stranice, unositi namjerno netočne podatke ili pokušavati neovlašteni pristup. Pružatelj usluga i/ili platforma mogu privremeno ograničiti račun, poništiti zloupotrebljene rezervacije ili zatražiti potvrdu identiteta / kontakta ako postoji osnovana sumnja na zloupotrebu, uz razuman postupak i bez uskraćivanja zakonskih prava. Korisnik usluga odgovara za točnost podataka koje unese te za čuvanje lozinke i aktivnosti na svom računu, osim ako dokaže neovlašteni pristup koji nije mogao spriječiti.',
    '',
    '7. Zaštita podataka',
    `Obavijest o privatnosti pružatelja usluga (Politika privatnosti — ${name}) opisuje kako pružatelj usluga kao voditelj obrade obrađuje podatke svojih korisnika usluga i članova. Odvojeno, politika privatnosti Blizarija opisuje obradu podataka u vezi s radom same platforme. Te dvije obavijesti nisu zamjena jedna za drugu; za pitanja o podacima koje prikuplja pružatelj usluga obratite se pružatelju usluga, a za pitanja o platformi — Blizariju.`,
    '',
    '8. Mjerodavno pravo',
    'Na ove uvjete i ugovor s pružateljem usluga primjenjuje se pravo Republike Hrvatske, uz poštivanje obveznih propisa Europske unije. Ništa u ovim uvjetima ne ograničava obvezna prava potrošača ni druga prava koja se ne mogu valjano isključiti. Nadležnost sudova određuje se prema zakonu; potrošač može imati pravo na sud prema mjestu prebivališta kad to propis dopušta.',
    '',
    '9. Izmjene',
    `${name} može ažurirati ove uvjete. Važeća verzija uvijek je objavljena na ovoj stranici. O bitnim izmjenama koje utječu na već sklopljene rezervacije ili aktivne članarine pružatelj usluga će vas razumno obavijestiti (npr. e-poštom na adresu računa i/ili obavijesti u aplikaciji) prije početka primjene, osim kad je izmjena nužna zbog zakona ili sigurnosti. Nastavak rezervacija nakon obavijesti i objave može značiti prihvat novih uvjeta za buduće rezervacije; za već potvrđene termine vrijede uvjeti u trenutku rezervacije, osim ako zakon ili dogovor drugačije nalažu.`,
    '',
    '10. Kontakt',
    contact.length
      ? `Pružatelj usluga i kontakt za ova pravila: ${contact.join(' · ')}.${laterIdentityNote(Boolean(address))} Za tehnička pitanja o aplikaciji koristite kontakt Blizarija na platformi.`
      : `Kontakt za ova pravila: ${name}.${laterIdentityNote(false)} Za tehnička pitanja o aplikaciji koristite kontakt Blizarija na platformi.`,
  ].join('\n');
}

export function generateStudioCookies(studio) {
  const { name, activity } = studioIdentity(studio);
  return [
    `Politika kolačića — ${name}`,
    '',
    `Ova obavijest odnosi se na kolačiće i slične tehnologije na stranici pružatelja usluga ${name}.${activityClause(activity)} Opisuje tehnologije koje su potrebne za rad rezervacija i računa. Ovaj dokument nije zamjena za pravni savjet.`,
    '',
    '1. Nužni kolačići i lokalna pohrana',
    'Za prijavu, sigurnost, pamćenje osnovnih postavki i privole mogu se koristiti nužni kolačići i lokalna pohrana. Bez njih rezervacija i račun ne rade pouzdano. Takva obrada temelji se na izvršenju usluge i/ili legitimnom interesu za siguran rad stranice.',
    '',
    '2. Neobavezni alati',
    `Trenutačno ${name} ne koristi marketinške ni analitičke alate trećih strana (npr. Google Analytics, Meta Pixel) na ovoj stranici. Ako ih kasnije uključi, o tome će biti jasna obavijest prije aktivacije, uz mogućnost jednako jednostavnog prihvaćanja i odbijanja, u skladu s AZOP-om i propisima o elektroničkoj komunikaciji.`,
    '',
    '3. Upravljanje',
    'Kolačiće možete brisati ili ograničiti u postavkama preglednika. Brisanje sesije odjavljuje vas s računa. Privolu možete povući u postavkama računa ili putem banner-a, što može ograničiti funkcije koje ovise o privoli.',
    '',
    '4. Više informacija',
    `Za podatke koje ${name} prikuplja o vama vrijedi Politika privatnosti — ${name}. Opća pravila platforme Blizari (uključujući kolačiće glavne platforme) dostupna su na Blizariju.`,
  ].join('\n');
}

export function generateAllStudioLegal(studio) {
  return {
    privacy: generateStudioPrivacy(studio),
    terms: generateStudioTerms(studio),
    cookies: generateStudioCookies(studio),
  };
}
