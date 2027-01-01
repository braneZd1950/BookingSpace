/** Platform legal page section data (single copy for SPA). */

function controllerBits({ legalName, legalForm, address, email }) {
  const who = legalName || 'Branimir Ban';
  const form = legalForm || 'fizička osoba';
  const seat = address || 'Obala kneza Branimira 14, Zadar, Republika Hrvatska';
  return { who, form, seat, email };
}

const DEFINITIONS = [
  'Korisnik platforme — svaka fizička ili pravna osoba koja pristupa platformi Blizari ili koristi njezine funkcionalnosti.',
  'Pružatelj usluga — fizička ili pravna osoba koja putem platforme Blizari predstavlja svoje poslovanje i nudi usluge, termine, rezervacije, članstva ili druge oblike usluga.',
  'Korisnik usluga — fizička osoba koja putem platforme pregledava ponudu, rezervira termin ili članstvo odnosno koristi uslugu pružatelja usluga.',
  'Blizari — digitalna platforma i pripadajuće web i mobilne funkcionalnosti koje omogućuju predstavljanje ponude, upravljanje terminima i rezervacijama te komunikaciju između pružatelja usluga i korisnika usluga.',
];

export function privacySections({
  productName,
  tradeName,
  email,
  legalName,
  legalForm,
  address,
  website,
  azopAddress,
  azopMail,
  azopUrl,
}) {
  const { who, form, seat } = controllerBits({ legalName, legalForm, address, email });
  return [
        {
          id: 'pojmovi',
          title: 'Pojmovi',
          summary: 'Tri uloge: tko koristi platformu, tko nudi uslugu i tko je rezervira.',
          paragraphs: [
            'U ovom dokumentu vrijede sljedeći pojmovi. Nisu svi korisnici platforme voditelji obrade.',
          ],
          bullets: DEFINITIONS,
        },
        {
          id: 'tko',
          title: 'Tko obrađuje vaše podatke',
          summary: 'Pružatelj usluga vodi svoj odnos s korisnikom usluga. Platformu drži fizička osoba. Svatko odgovara u svom dijelu.',
          paragraphs: [
            `${productName} (${tradeName}) je platforma za rezervacije. Pružatelj platforme je ${who}, ${form}, ${seat}. Kontakt: ${email}. Web: ${website || 'https://blizari.com'}.`,
            'Kad se registrirate ili rezervirate termin, obrađujemo podatke potrebne da to radi.',
            `Za pitanja o podacima i svojim pravima pišite na ${email}.`,
            'Pružatelj usluga kod kojeg rezervirate sam odlučuje o članstvu, cijenama, terminima i pravilima otkaza. Za podatke korisnika usluga pružatelj usluga u pravilu je voditelj obrade. Mi smo tada izvršitelj obrade: radimo tehniku u ime pružatelja usluga, ne prodajemo vaše podatke i ne dijelimo ih s drugim pružateljima usluga.',
            'Za vaš račun na platformi, sigurnost prijave, podršku i pretplatu pružatelja usluga prema nama djelujemo kao samostalni voditelj obrade. Korisnik usluga koji samo rezervira nije zbog toga voditelj obrade.',
          ],
          law: 'Čl. 4., 13., 14. i 28. GDPR-a · Zakon o provedbi Opće uredbe o zaštiti podataka (NN 42/2018)',
        },
        {
          id: 'sto',
          title: 'Koje podatke koristimo',
          summary: 'Samo ono što treba za račun, termin i (ako postoji) članstvo — bez nepotrebnih osjetljivih podataka.',
          paragraphs: [
            'Ovisno jeste li korisnik usluga, pružatelj usluga ili osoblje pružatelja usluga, možemo imati:',
          ],
          bullets: [
            'ime, e-poštu i telefon (ako ga upišete)',
            'podatke o računu (uloga, postavke obavijesti)',
            'podatke o rezervaciji (dan, sat, usluga, otkaz)',
            'podatke o članstvu ili paketu (koliko termina preostaje), ako pružatelj usluga to koristi',
            'tehničke podatke za prijavu i sigurnost (npr. da ste prijavljeni u pregledniku)',
            'ako uključite obavijesti: podatke potrebne za push pretplatu preglednika',
            'ako se prijavite Googleom: Google identifikator i e-poštu s Google računa',
            'kod pružatelja usluga: status pretplate prema platformi (bez čuvanja punih podataka kartice u aplikaciji)',
            'slike koje pružatelj usluga učita za svoju stranicu (logo, naslovnica, galerija)',
          ],
          note: 'Ne tražimo zdravstvene ni druge posebno osjetljive podatke. Ako ih pružatelj usluga sam unese izvan predviđenog opsega, za to odgovara pružatelj usluga.',
          law: 'Čl. 5. i 9. GDPR-a (načelo smanjenja količine podataka; posebne kategorije)',
        },
        {
          id: 'zasto',
          title: 'Zašto ih obrađujemo (pravna osnova)',
          summary: 'Za rezervaciju i račun — jer ste to zatražili. Za sigurnost — jer moramo štititi sustav. Za marketing — samo ako pristanete.',
          paragraphs: [
            'Svaku svrhu vežemo uz zakonitu osnovu:',
          ],
          bullets: [
            'Ugovor (ili koraci prije ugovora): registracija, prijava, rezervacija, članstvo u sustavu, e-poruke o potvrdi, otkazu ili novoj lozinci.',
            'Legitimni interes: sigurnost, sprječavanje zlouporabe, praćenje grešaka, osnovna interna statistika korištenja da usluga bude pouzdana, obavijesti o pretplati pružatelja usluga. Radimo samo ono što je nužno i razumno.',
            'Zakonska obveza: kada hrvatski ili EU propis nalaže čuvanje ili dostavu podataka (npr. računovodstvo, ako se primjenjuje).',
            'Privola: za neobavezne stvari (npr. marketing) i za radnje rezervacije koje u aplikaciji traže prihvat pravila. Privolu možete povući u svakom trenutku. Povlačenje ne dira obradu koja je do tada bila zakonita.',
          ],
          note: 'Upoznavanje s ovom politikom nije marketinški pristanak. Marketing se ne uključuje unaprijed.',
          law: 'Čl. 6. st. 1. toč. (a), (b), (c) i (f) GDPR-a',
        },
        {
          id: 'kome',
          title: 'Kome podaci mogu ići',
          summary: 'Vašem pružatelju usluga, tehničkim pružateljima potrebnim za rad platforme i — samo ako zakon nalaže — nadležnim tijelima.',
          paragraphs: [
            'Ne prodajemo popise ljudi. Podatke jednog pružatelja usluga ne pokazujemo drugom.',
            'Popis tehničkih pružatelja i podizvršitelja te što je o njima trenutačno potvrđeno nalazi se na stranici Podizvršitelji. Taj popis nije popis pružatelja usluga koji koriste Blizari.',
          ],
          bullets: [
            'pružatelju usluga kod kojeg ste upisani i njegovu osoblju',
            'Renderu — hosting weba i API-ja',
            'MongoDB Atlasu — baza podataka',
            'Cloudflareu — DNS i usmjeravanje e-pošte za domenu blizari.com; na adresi aplikacije može obrađivati i mrežne podatke posjeta',
            'pružatelju transakcijske e-pošte preko SMTP-a, kad je slanje uključeno (točan naziv ovisi o postavci poslužitelja)',
            'Zoho Mailu — poslovni sandučić za podršku, ne kao program za slanje obavijesti o terminima',
            'Sentryju — praćenje grešaka, ako je uključeno na poslužitelju',
            'Cloudinaryju — pohrana slika pružatelja usluga, ako je pohrana slika uključena',
            'Googleu — fontovi na webu; prijava Googleom ako je odaberete; Google Analytics samo ako je mjerenje uključeno i ako ste dali privolu u aplikaciji',
            'servisima za web push, ako uključite obavijesti u pregledniku',
            'tijelima RH ili EU kad to zakon nalaže',
          ],
          note: 'Lokacija obrade kod pojedinog pružatelja potvrđuje se u njegovoj konzoli. Dok to nije potvrđeno, ne tvrdimo da su svi podaci isključivo u Europskom gospodarskom prostoru. Ako prijenos izvan EGP-a postoji, primjenjuju se zaštite koje GDPR nalaže, nakon pravnog pregleda ugovora s tim pružateljem.',
          law: 'Čl. 28. i poglavlje V. GDPR-a',
        },
        {
          id: 'koliko',
          title: 'Koliko dugo čuvamo podatke',
          summary: 'Dok su potrebni za uslugu ili dok zakon traži dulje čuvanje — onda brisanje ili anonimizacija.',
          paragraphs: [
            'Rokovi u praksi:',
          ],
          bullets: [
            'račun — dok je aktivan; brisanjem računa uklanjamo ili zamjenjujemo izravne identifikatore na korisničkom zapisu i onemogućujemo prijavu',
            'rezervacije, članstva i uplate — ostaju u evidenciji pružatelja usluga dok su potrebni za dokaz termina i poslovanje pružatelja usluga, zatim se brišu ili anonimiziraju kad više nisu potrebni',
            'sigurnosni zapisi i zapisi grešaka — kraće, samo radi zaštite i stabilnosti sustava',
            'pretplata pružatelja usluga — u skladu s računovodstvenim i poreznim rokovima koji se primjenjuju na nas',
            'sigurnosne kopije — ako postoje, čuvaju se prema politici kopija; brisanje iz kopije može kasniti u odnosu na brisanje u živoj bazi',
          ],
          note: 'Brisanje računa trenutačno ne briše automatski svaki povezani zapis rezervacije. Za zahtjev o tim zapisima pišite na kontakt ispod. Pružatelj usluga ostaje odgovoran za evidenciju svojih korisnika usluga.',
          law: 'Čl. 5. st. 1. toč. (e) GDPR-a (ograničenje pohrane)',
        },
        {
          id: 'prava',
          title: 'Vaša prava',
          summary: 'Možete pitati što imamo, ispraviti, u određenim slučajevima obrisati, ograničiti, prenijeti ili uložiti prigovor.',
          paragraphs: [
            'Po GDPR-u možete zatražiti:',
          ],
          bullets: [
            'uvid u svoje podatke',
            'ispravak ako nešto nije točno',
            'brisanje, kad su ispunjeni uvjeti',
            'ograničenje obrade',
            'prijenos podataka (kad se obrada temelji na ugovoru ili privoli i ide automatski)',
            'prigovor na obradu utemeljenu na legitimnom interesu',
            'povlačenje privole, ako ste je dali',
          ],
          note: `Pošaljite zahtjev na ${email}. Odgovaramo najkasnije u roku od mjesec dana (uz mogućnost produženja u složenim slučajevima). Neka prava nisu apsolutna — zakon ili prava drugih ih mogu ograničiti. Za podatke koje pružatelj usluga vodi o vama kao korisniku usluga prvo se javite pružatelju usluga; mi pomažemo pružatelju usluga kao izvršitelj.`,
          law: 'Čl. 12.–22. GDPR-a',
        },
        {
          id: 'azop',
          title: 'Pritužba AZOP-u',
          summary: 'Ako smatrate da vaša prava nisu poštovana, možete se obratiti hrvatskom nadzornom tijelu.',
          paragraphs: [
            'Agencija za zaštitu osobnih podataka (AZOP):',
          ],
          bullets: [
            azopAddress,
            azopMail,
            azopUrl,
          ],
          law: 'Čl. 77. GDPR-a · Zakon o provedbi Opće uredbe o zaštiti podataka',
        },
        {
          id: 'sigurnost',
          title: 'Kako štitimo podatke',
          summary: 'Lozinke ne držimo kao običan tekst, pristup je ograničen, podaci pružatelja usluga su odvojeni.',
          paragraphs: [
            'Koristimo razumne tehničke i organizacijske mjere: kontrola pristupa na poslužitelju, zaštita lozinki, odvajanje podataka po pružatelju usluga, HTTPS.',
            'Nijedan sustav nije 100 % siguran. Ako dođe do ozbiljne povrede, postupamo kako GDPR nalaže (obavijest AZOP-u i, kad treba, vama).',
          ],
          law: 'Čl. 32.–34. GDPR-a',
        },
        {
          id: 'djeca',
          title: 'Djeca',
          summary: 'Usluga nije namijenjena djeci mlađoj od 16 godina bez odgovarajuće suglasnosti roditelja / skrbnika.',
          paragraphs: [
            'Ako saznamo da smo prikupili podatke djeteta protivno tome, obrisat ćemo ih.',
          ],
          law: 'Čl. 8. GDPR-a · Zakon o provedbi Opće uredbe o zaštiti podataka',
        },
        {
          id: 'izmjene',
          title: 'Kad se ova politika mijenja',
          summary: 'Nova verzija ide na ovu stranicu s datumom. Bitne izmjene možemo javiti i pružateljima usluga.',
          paragraphs: [
            'Ažuriramo tekst kad se promijene propisi ili način rada usluge. Ovaj tekst nije izjava da je usluga certificirana. Namijenjen je jasnoj obavijesti i završnom pravnom pregledu.',
          ],
        },
      ];
}

export function termsSections({ productName, email, legalName, legalForm, address }) {
  const { who, form, seat } = controllerBits({ legalName, legalForm, address, email });
  return [
        {
          id: 'pojmovi',
          title: 'Pojmovi',
          summary: 'Razlikujemo korisnika platforme, pružatelja usluga i korisnika usluga.',
          paragraphs: [
            'U ovim uvjetima vrijede sljedeći pojmovi. Korisnik platforme nije isto što i korisnik usluga.',
          ],
          bullets: DEFINITIONS,
        },
        {
          id: 'prihvacanje',
          title: 'Prihvaćanje uvjeta',
          summary: 'Kad se registrirate ili koristite uslugu, prihvaćate ova pravila. Politiku privatnosti trebate pročitati.',
          paragraphs: [
            `${productName} je softver za raspored i rezervacije. Pružatelj platforme je ${who}, ${form}, ${seat}. Ako se ne slažete s ovim uvjetima, nemojte koristiti uslugu.`,
            'Prihvat ovih uvjeta nije marketinški pristanak. Politika privatnosti objašnjava obradu podataka; nije zamjena za ove uvjete.',
          ],
          law: 'Zakon o obveznim odnosima · Zakon o elektroničkoj trgovini',
        },
        {
          id: 'uloge',
          title: 'Tko je tko',
          summary: 'Pružatelj usluga nudi ponudu. Korisnik usluga rezervira. Blizari osigurava tehničku platformu.',
          paragraphs: [
            'Pružatelj usluga putem Blizarija predstavlja svoju ponudu, upravlja svojim uslugama, terminima, rezervacijama i članstvima. Korisnik usluga može pregledavati ponudu i rezervirati usluge. Blizari osigurava tehničku platformu za navedene funkcionalnosti.',
            'Da ne bude zabune:',
          ],
          bullets: [
            `${productName} — pružatelj tehničke platforme: održava aplikaciju i tehnički omogućuje rezervacije.`,
            'Pružatelj usluga — postavlja radno vrijeme, kapacitet, cijene, rok otkaza, svoju obavijest o privatnosti i daje stvarnu uslugu.',
            'Korisnik usluga — pregledava ponudu, bira termin, dolazi ili otkazuje prema pravilima pružatelja usluga.',
            'Korisnik platforme — svaka osoba koja pristupa Blizariju, uključujući korisnike usluga, pružatelje usluga, njihovo osoblje i ovlaštene administratore.',
          ],
          note: 'Spor o kvaliteti usluge, cijeni ili „jesam li dobio što sam platio pružatelju usluga” rješavate s pružateljem usluga. Tehničke smetnje aplikacije — s nama. Pružatelj usluga nije odgovoran za sigurnost platforme, naše račune ni našu podršku. Mi nismo odgovorni za uslugu koju pružatelj usluga pruža.',
        },
        {
          id: 'racun',
          title: 'Račun i sigurnost',
          summary: 'Račun je vaš. Čuvate lozinku. Javite nam ako sumnjate da vam je netko ušao u račun.',
          paragraphs: [
            'Korisnik platforme odgovara za točnost podataka koje unese. Odgovarate za radnje učinjene s vašeg računa.',
            'Možemo privremeno ili trajno zatvoriti račun ako kršite ova pravila, ugrožavate sigurnost ili to zatraži nadležno tijelo.',
          ],
        },
        {
          id: 'pruzatelj-usluga',
          title: 'Što pružatelj usluga mora poštovati',
          summary: 'Pružatelj usluga jamči da smije nuditi svoju uslugu i da poštuje zakon prema korisnicima usluga.',
          paragraphs: [
            'Pružatelj usluga odgovara za svoje usluge, cijene i uvjete, sadržaj svoje stranice, izvršenje termina, članarine, rok otkaza, vlastitu obavijest o privatnosti, pravnu osnovu za podatke korisnika usluga, marketinški pristanak ako ga traži, komunikaciju s korisnicima usluga i reklamacije vezane uz svoju uslugu.',
            'Pružatelj usluga mora poštivati zaštitu osobnih podataka u dijelu u kojem je voditelj obrade. Za podatke korisnika usluga koje obrađujemo u ime pružatelja usluga vrijedi ugovor o obradi (DPA) na stranici DPA.',
          ],
          law: 'GDPR čl. 28. · propisi o potrošačima i ugovorima u RH',
        },
        {
          id: 'termini',
          title: 'Rezervacije i otkaz',
          summary: 'Pravila otkaza postavlja pružatelj usluga — vidite ih na stranici Termini. Aplikacija ih samo primjenjuje.',
          paragraphs: [
            'Ako otkažete unutar roka pružatelja usluga, termin vam se u sustavu ne broji kao iskorišten. Ako otkažete kasnije ili ne dođete, pružatelj usluga može zadržati termin kao iskorišten — to je pravilo pružatelja usluga, ne „kazna” aplikacije.',
          ],
        },
        {
          id: 'naplata',
          title: 'Pretplata pružatelja usluga',
          summary: 'Pružatelj usluga plaća platformu (ako je tako dogovoreno). Kašnjenje može ograničiti rad pružatelja usluga u aplikaciji.',
          paragraphs: [
            'Cijene i dospijeća prikazujemo pružatelju usluga u sučelju i/ili e-poštom.',
            'Plaćanje termina ili članarine može ići izravno pružatelju usluga. Ako kasnije uvedemo plaćanje u aplikaciji, posebno ćemo to opisati.',
          ],
        },
        {
          id: 'zabranjeno',
          title: 'Što nije dopušteno',
          summary: 'Ne dirajte tuđe račune ni tuđe termine. Ne ometajte sustav. Ne koristite uslugu za nezakonito.',
          bullets: [
            'ulazak u prostor tuđeg pružatelja usluga ili rezervaciju bez ovlasti',
            'napad na rad aplikacije ili zlonamjerni kod',
            'lažan, uvredljiv ili protuzakonit sadržaj',
            'sve što krši propise RH ili prava drugih ljudi',
          ],
        },
        {
          id: 'vlasnistvo',
          title: 'Što je čije',
          summary: 'Aplikacija i dizajn su naši. Sadržaj pružatelja usluga (tekst, logo, fotografije) ostaje pružatelju usluga.',
          paragraphs: [
            'Dajemo vam pravo koristiti uslugu prema ovim uvjetima — ne prenosimo vlasništvo nad softverom.',
            'Pružatelj usluga nam daje dopuštenje prikazati i pohraniti svoj sadržaj samo koliko treba za rad usluge.',
          ],
        },
        {
          id: 'dostupnost',
          title: 'Dostupnost usluge',
          summary: 'Trudimo se da sve radi, ali ne možemo jamčiti nula prekida (održavanje, internet, više sile).',
          paragraphs: [
            'Bitne promjene funkcija nastojimo najaviti pružateljima usluga kad je to razumno.',
          ],
        },
        {
          id: 'odgovornost',
          title: 'Odgovornost — tko štiti koga',
          summary: 'Pružatelj usluga, korisnik usluga i Blizari odgovaraju svatko za svoj dio. Zakonska prava potrošača ostaju netaknuta.',
          paragraphs: [
            'Pružatelj usluga odgovara za svoje usluge, cijene i uvjete. Korisnik usluga odgovara za točnost podataka koje unosi. Blizari odgovara za svoje obveze kao pružatelj platforme u skladu s primjenjivim pravom.',
            'U mjeri koju hrvatski zakon dopušta, platforma nije odgovorna za:',
          ],
          bullets: [
            'izvršenje ili kvalitetu usluge pružatelja usluga',
            'štetu zbog pogrešnih podataka koje unese korisnik usluga ili pružatelj usluga',
            'posrednu štetu ili izmaklu dobit, osim u slučaju namjere ili krajnje nepažnje kad zakon ne dopušta isključenje',
          ],
          note: 'Ako ste potrošač, prava iz Zakona o zaštiti potrošača ne možemo vam ugovorom oduzeti. Pružatelj usluga i platforma odgovaraju svatko u svom djelokrugu — to štiti i vas i nas.',
          law: 'Zakon o obveznim odnosima · Zakon o zaštiti potrošača',
        },
        {
          id: 'potrosac',
          title: 'Ako ste potrošač',
          summary: 'Imate zaštitu koju zakon daje. Za termin se prvo javite pružatelju usluga; za tehnički kvar — nama.',
          paragraphs: [
            `Reklamacije o aplikaciji: ${email}. Reklamacije o usluzi pružatelja usluga: kontakt pružatelja usluga.`,
          ],
          law: 'Zakon o zaštiti potrošača',
        },
        {
          id: 'pravo',
          title: 'Koji zakon vrijedi',
          summary: 'Hrvatsko pravo i EU pravo. Sporove rješavaju sudovi u RH; potrošači zadržavaju svoju zakonsku zaštitu.',
          paragraphs: [
            'Prvo ćemo pokušati dogovor. Tek ako to ne uspije — sud.',
          ],
          law: 'Pravo Republike Hrvatske · neposredno primjenjivo pravo EU',
        },
        {
          id: 'izmjene-uv',
          title: 'Izmjene uvjeta',
          summary: 'Nova verzija ide na ovu stranicu s datumom. Nastavak korištenja = prihvaćanje, osim ako za nešto treba izričit pristanak.',
          paragraphs: [
            `Pitanja: ${email}.`,
          ],
        },
      ];
}

export function cookiesSections({ email }) {
  return [
        {
          id: 'sto',
          title: 'Što su kolačići i slična pohrana',
          summary: 'Male datoteke ili slična pohrana u pregledniku. Kod nas služe da usluga radi. Ne koristimo marketinške kolačiće trećih strana.',
          paragraphs: [
            'Ova politika odnosi se na korisnika platforme koji pristupa web stranici ili aplikaciji Blizari.',
            'Ista svrha može imati lokalna pohrana preglednika (localStorage i sessionStorage), ne samo klasični kolačić.',
          ],
        },
        {
          id: 'koje',
          title: 'Što stvarno koristimo',
          summary: 'Nužno za prijavu i osnovni rad. Uz to postoje tehnička učitavanja koja treba znati.',
          bullets: [
            'prijava — token i podaci sesije u lokalnoj pohrani preglednika, da korisnik platforme ostane ulogiran',
            'odabrani pružatelj usluga u dijelu za pružatelje usluga i osnovne postavke sučelja (npr. tema)',
            'zapis privole i anonimni ključ privole u lokalnoj pohrani',
            'privremeno zatvaranje trake privole u sessionStorage',
            'interna statistika posjeta stranica na našem poslužitelju (nije Google Analytics)',
          ],
          note: 'Na webu se učitavaju i Google Fonts. Ako je praćenje grešaka uključeno, preglednik može slati tehničke podatke o grešci Sentryju. Google Analytics učitava se samo ako je mjerenje uključeno na poslužitelju i tek nakon privole u aplikaciji. Marketinških piksela nema.',
          law: 'Iznimka za strogo nužne kolačiće · čl. 6. GDPR-a · Zakon o elektroničkim komunikacijama',
        },
        {
          id: 'nuzno',
          title: 'Što je nužno, a što nije',
          summary: 'Prijava i sigurnost trebaju pohranu. Analitika treće strane nije nužna za rezervaciju.',
          paragraphs: [
            'Nužno za uslugu koju zatražite: prijava, sesija, odabrani pružatelj usluga, osnovne postavke.',
            'Privola u aplikaciji trenutačno služi za rezervacije, članstvo i radnje koje obrađuju vaše podatke. Sadržaj možete pregledavati i bez nje.',
            'Ako je Google Analytics uključen, veže se uz tu privolu. To nije marketinški pristanak.',
          ],
        },
        {
          id: 'osnova',
          title: 'Zašto je to zakonito',
          summary: 'Nužno za uslugu koju ste zatražili (prijava, rezervacija) — ne za reklame.',
          paragraphs: [
            'Pravna osnova za nužnu pohranu: izvršavanje ugovora / pružanje tražene usluge. Za marketing bi trebala posebna privola. Za fontove, greške i internu statistiku pravnu osnovu treba potvrditi završni pravni pregled; do tada ih ovdje navodimo jer se stvarno koriste.',
          ],
        },
        {
          id: 'upravljanje',
          title: 'Kako ih ugasiti',
          summary: 'U postavkama preglednika možete obrisati pohranu. Ako ugasite nužno, prijava možda neće raditi.',
          paragraphs: [
            'Odjava u aplikaciji gasi aktivnu sjednicu. Privolu možete povući u postavkama. Potpuno brisanje ovisi o vašem pregledniku.',
            'Na mobilnoj aplikaciji token prijave na uređaju ide u zaštićenu pohranu sustava, ne u običnu lokalnu pohranu preglednika.',
          ],
        },
        {
          id: 'vise',
          title: 'Više o podacima',
          summary: 'Opća pravila su u Politici privatnosti. Popis tehničkih pružatelja je na stranici Podizvršitelji.',
          paragraphs: [
            `Kontakt: ${email}.`,
          ],
        },
      ];
}

export function dpaSections({ productName, email, legalName, legalForm, address }) {
  const { who, form, seat } = controllerBits({ legalName, legalForm, address, email });
  return [
    {
      id: 'strane',
      title: 'Strane i uloge',
      summary: 'Pružatelj usluga je voditelj za podatke svojih korisnika usluga. Mi te podatke obrađujemo u njegovo ime.',
      paragraphs: [
        `Ovaj nacrt ugovora o obradi podataka odnosi se na platformu ${productName}.`,
        `Voditelj obrade: pružatelj usluga, za podatke korisnika usluga, članova i osoblja koje unese u aplikaciju.`,
        `Izvršitelj obrade: ${who}, ${form}, ${seat}, ${email}, kao pružatelj platforme Blizari, u opsegu u kojem obrađuje podatke u ime pružatelja usluga.`,
        'Ispitanici: korisnici usluga i druge osobe čiji se podaci obrađuju u okviru usluge, uključujući osoblje pružatelja usluga i osobe koje pružatelj usluga pozove.',
        'Za račune platforme, sigurnost, podršku i pretplatu pružatelja usluga prema nama izvršitelj djeluje kao samostalni voditelj, prema Politici privatnosti. Taj dio nije predmet ovog ugovora.',
        'Ovaj tekst je nacrt za završni pravni pregled. Nije izjava da je usluga certificirana.',
      ],
      law: 'Čl. 28. GDPR-a',
    },
    {
      id: 'predmet',
      title: 'Predmet, trajanje, priroda i svrha',
      summary: 'Obrađujemo podatke dok pružatelj usluga koristi platformu, samo radi rada rezervacija i povezanih funkcija.',
      paragraphs: [
        'Predmet: hosting i rad aplikacije za raspored, rezervacije, članstva, obavijesti i stranicu pružatelja usluga.',
        'Trajanje: dok je račun pružatelja usluga aktivan i dok traju zakonski ili ugovorni rokovi čuvanja.',
        'Priroda: prikupljanje, pohrana, uvid, izmjena, brisanje ili anonimizacija, slanje obavijesti, izrada sigurnosnih kopija ako su uključene.',
        'Svrha: izvršavanje usluge koju je pružatelj usluga zatražio. Ne koristimo podatke korisnika usluga pružatelja usluga za vlastiti marketing.',
      ],
    },
    {
      id: 'podaci',
      title: 'Kategorije podataka i ispitanika',
      summary: 'Kontakt i evidencija termina. Nema namjernog prikupljanja posebnih kategorija.',
      bullets: [
        'Ispitanici: korisnici usluga pružatelja usluga, osoblje pružatelja usluga, osobe koje pružatelj usluga pozove.',
        'Podaci: ime, e-pošta, telefon ako je upisan, rezervacije, članstva, evidencija uplata bez punih podataka kartice, poruke i obavijesti vezane uz termin, tehnički podaci prijave.',
        'Pružatelj usluga ne smije unositi zdravstvene ni druge posebno osjetljive podatke izvan onoga što usluga predviđa.',
      ],
    },
    {
      id: 'upute',
      title: 'Upute voditelja',
      summary: 'Radimo po dokumentiranim uputama pružatelja usluga, uključujući postavke u aplikaciji.',
      paragraphs: [
        'Upute su: ovi uvjeti, DPA, postavke pružatelja usluga u aplikaciji i pisani nalozi na kontakt e-poštu, ako nisu protivni zakonu.',
        'Ako smatramo da je uputa protivna GDPR-u, o tome ćemo obavijestiti pružatelja usluga.',
      ],
    },
    {
      id: 'povjerljivost',
      title: 'Povjerljivost',
      summary: 'Osobe koje imaju pristup podacima dužne su čuvati tajnost.',
      paragraphs: [
        'Pristup imaju samo osobe kojima je potreban za rad platforme ili podršku. Obvezujemo ih na povjerljivost.',
      ],
    },
    {
      id: 'sigurnost-dpa',
      title: 'Sigurnost obrade',
      summary: 'Primjenjujemo mjere razmjerne riziku. Ne obećavamo apsolutnu sigurnost.',
      bullets: [
        'lozinke se čuvaju kao hash, ne kao običan tekst',
        'pristup API-ju traži prijavu i provjeru članstva kod pružatelja usluga na poslužitelju',
        'HTTPS na javnoj adresi aplikacije',
        'odvajanje podataka po pružatelju usluga u upitima baze',
        'ograničenje pokušaja prijave',
      ],
      note: 'Točna regija hostinga i baze, popis IP pravila i ugovori s tehničkim pružateljima potvrđuju se u konzolama tih pružatelja. Dok to nije potvrđeno, ovaj nacrt ne tvrdi konkretnu lokaciju.',
      law: 'Čl. 32. GDPR-a',
    },
    {
      id: 'podizvrsitelji',
      title: 'Podizvršitelji',
      summary: 'Pružatelj usluga daje opće odobrenje za tehničke pružatelje i podizvršitelje s javnog popisa. O bitnoj promjeni obavještavamo.',
      paragraphs: [
        'Aktualni popis je na stranici Podizvršitelji. Tamo je navedeno što je potvrđeno u kodu i javnoj konfiguraciji, a što još treba ručnu potvrdu. Taj popis nije popis pružatelja usluga koji koriste Blizari.',
        'Na nove podizvršitelje pružatelj usluga može uložiti prigovor u razumnom roku na kontakt e-poštu. Ako prigovor nije moguće riješiti, pružatelj usluga može prestati koristiti uslugu.',
        'Podizvršitelju namećemo obveze zaštite podataka u mjeri u kojoj to ugovor s njim dopušta. Pregled tih ugovora ostaje za pravni pregled.',
      ],
      law: 'Čl. 28. st. 2. i 4. GDPR-a',
    },
    {
      id: 'prava-dpa',
      title: 'Pomoć kod prava ispitanika',
      summary: 'Pružatelj usluga odgovara korisniku usluga. Mi pomažemo koliko aplikacija to omogućuje.',
      paragraphs: [
        'Ako nam se javi korisnik usluga pružatelja usluga, uputit ćemo ga na pružatelja usluga, osim ako se zahtjev tiče obrade za koju smo mi voditelj.',
        'Pružatelj usluga može izvesti ili ispraviti podatke u aplikaciji u mjeri u kojoj su te funkcije dostupne. Potpuno brisanje svih povezanih zapisa i kopija nije automatsko u svakom slučaju — vidi Politiku privatnosti.',
      ],
    },
    {
      id: 'povreda',
      title: 'Povreda osobnih podataka',
      summary: 'Ako saznamo za povredu podataka pružatelja usluga, javit ćemo pružatelju usluga bez nepotrebnog odgađanja.',
      paragraphs: [
        'Obavijest sadrži ono što tada znamo: što se dogodilo, koje kategorije, što smo poduzeli. Pružatelj usluga kao voditelj odlučuje o obavijesti AZOP-u i ispitanicima, osim ako zakon nalaže drugačije.',
      ],
      law: 'Čl. 33. i 34. GDPR-a',
    },
    {
      id: 'kraj',
      title: 'Brisanje ili povrat na kraju',
      summary: 'Na kraju usluge pružatelj usluga može zatražiti izvoz. Brisanje kopija može potrajati.',
      paragraphs: [
        'Po prestanku korištenja, na zahtjev pružatelja usluga, vraćamo ili brišemo podatke korisnika usluga koje držimo u njegovo ime, osim ako zakon traži čuvanje.',
        'Sigurnosne kopije, ako postoje, brišu se prema roku čuvanja kopija. Točan rok produkcijskih kopija treba potvrditi u konzoli baze.',
      ],
    },
    {
      id: 'revizija',
      title: 'Informacije i revizija',
      summary: 'Na razuman zahtjev dajemo informacije potrebne da pružatelj usluga pokaže usklađenost.',
      paragraphs: [
        'Za mali pilot to u pravilu znači pisani odgovor i ovaj javni opis. Terenska revizija moguća je uz najavu, bez ugrožavanja podataka drugih pružatelja usluga i bez otkrivanja tajni.',
      ],
    },
    {
      id: 'prijenos',
      title: 'Prijenos izvan EGP-a',
      summary: 'Ne tvrdimo lokaciju dok nije potvrđena. Ako prijenos postoji, vrijede GDPR zaštite.',
      paragraphs: [
        'Ako tehnički pružatelj obrađuje podatke izvan Europskog gospodarskog prostora, prijenos se smije temeljiti samo na mehanizmu koji GDPR dopušta, nakon pravnog pregleda.',
        `Pitanja: ${email}.`,
      ],
      law: 'Poglavlje V. GDPR-a',
    },
  ];
}

export function subprocessorsSections({ email }) {
  return [
    {
      id: 'tko-popis',
      title: 'Tko vodi ovaj popis',
      summary: 'Ovo je popis tehničkih pružatelja i podizvršitelja platforme Blizari, ne popis pružatelja usluga koji koriste Blizari.',
      paragraphs: [
        'Branimir Ban, fizička osoba, Obala kneza Branimira 14, Zadar, Republika Hrvatska.',
        `Kontakt: ${email}.`,
        'Pružatelj usluga je osoba ili organizacija koja putem Blizarija nudi svoje usluge. Tehnički pružatelj je vanjski subjekt kojeg Blizari angažira za rad platforme. Podizvršitelj je tehnički pružatelj koji obrađuje osobne podatke u ime Blizarija, u opsegu u kojem Blizari djeluje kao izvršitelj.',
        'MERN, TypeScript i slične razvojne tehnologije nisu vanjski pružatelji i nisu na ovom popisu.',
        'Lokacija obrade navodi se samo ako je potvrđena. Inače piše da treba potvrdu u konzoli pružatelja.',
      ],
    },
    {
      id: 'aktivni',
      title: 'Tehnički pružatelji i podizvršitelji koji su aktivni ili nužni za rad',
      summary: 'Ovo su tehnički pružatelji za koje postoji dokaz u kodu, na živoj adresi aplikacije ili u javnom DNS-u.',
      bullets: [
        'Render — hosting weba i API-ja. Obrađuje zahtjeve, račune i sadržaj aplikacije. Ugovorna uloga: pružatelj infrastrukture. Blueprint navodi Frankfurt; stvarna regija živog servisa treba potvrdu u Render konzoli. Međunarodni prijenos: moguć dok se regija ne potvrdi.',
        'MongoDB Atlas — baza podataka. Obrađuje račune, pružatelje usluga, rezervacije, članstva i povezane zapise. Regija, cloud i backup: treba potvrdu u Atlas konzoli.',
        'Cloudflare — DNS za blizari.com i usmjeravanje dolazne e-pošte (MX). Na adresi aplikacije na Renderu odgovor ide preko Cloudflare mreže, pa Cloudflare može vidjeti IP i tehničke podatke posjeta. Proxy za samu domenu blizari.com: treba potvrdu, jer se domena trenutačno javno ne razrješava na web adresu.',
        'Sentry — praćenje grešaka. Živi API javlja da je praćenje uključeno. U produkciji kod ne šalje zadane osobne podatke. Regija Sentry projekta: treba potvrdu.',
        'Google Fonts — učitavanje fonta na webu. Preglednik se spaja na Google. To može uključivati IP adresu.',
        'Google Sign-In — samo ako korisnik platforme odabere prijavu Googleom. Tada Google obrađuje podatke prijave prema svojim pravilima.',
      ],
    },
    {
      id: 'uvjetni',
      title: 'Tehnički pružatelji koji ovise o postavci poslužitelja',
      summary: 'Kod ih podržava. Jesu li uključeni na produkciji treba potvrditi u konzoli, bez iznošenja tajni.',
      bullets: [
        'SMTP pružatelj transakcijske e-pošte — aplikacija šalje potvrde termina, pozivnice i reset lozinke preko SMTP-a. Primjeri u dokumentaciji navode Brevo, ali to nije dokaz da je Brevo uključen na živom poslužitelju. Dok se host ne potvrdi, ne navodimo ga kao aktivnog imenovanog pružatelja.',
        'Cloudinary — pohrana slika i videa pružatelja usluga, ako su ključevi postavljeni. Inače slike mogu ostati na disku hostinga. Javna stranica aplikacije dopušta učitavanje s Cloudinaryja. Ključevi i regija: treba potvrdu.',
        'Web push servisi preglednika (npr. Google, Mozilla ili Apple, ovisno o pregledniku) — samo ako korisnik platforme uključi obavijesti.',
        'Google Analytics 4 — samo ako je mjerni ID uključen u izdanju weba. Tada se skripta učitava tek nakon privole u aplikaciji. Je li ID uključen na produkciji: treba potvrdu.',
        'Zoho Mail — poslovni sandučić. Javni DNS ima Zoho EU verifikaciju. Aplikacija ne šalje transakcijske poruke preko Zoho API-ja. Lanac Cloudflare → Zoho i podatkovni centar: treba potvrdu u Zoho i Cloudflare konzoli.',
      ],
    },
    {
      id: 'nije',
      title: 'Što nije aktivni tehnički pružatelj aplikacije',
      summary: 'Ove usluge nisu potvrđene kao aktivna obrada osobnih podataka u aplikaciji.',
      bullets: [
        'Stripe — nije u pilotu.',
        'Expo Push, Firebase Cloud Messaging kao ugrađeni SDK, Apple Push kao ugrađeni SDK — nisu pronađeni u mobilnoj aplikaciji.',
        'Google Tag Manager kao zaseban spremnik — nije pronađen.',
        'Marketinški pikseli — nisu pronađeni.',
      ],
    },
    {
      id: 'izmjene-popisa',
      title: 'Izmjene popisa',
      summary: 'Pružatelj usluga može prigovoriti novom podizvršitelju.',
      paragraphs: [
        'Ako se popis bitno promijeni, ažurirat ćemo ovu stranicu. Pružatelj usluga može uložiti prigovor na ' + email + '.',
        'Ovaj popis mora ostati usklađen s DPA-om. Završni pravni pregled treba potvrditi ugovore i lokacije.',
      ],
    },
  ];
}
