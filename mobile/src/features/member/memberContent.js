/** Mobile FAQ and About copy, aligned with the web pages. */

const MEMBER_FAQ_ROWS = [
  [
    'Moram li imati tehničko znanje za korištenje Blizaria?',
    'Ne. Blizari je osmišljen tako da bude jednostavan, pregledan i razumljiv. Svoje poslovanje možete postaviti i koristiti bez posebnog tehničkog znanja.',
  ],
  [
    'Što dobivam registracijom?',
    'Dobivate vlastitu stranicu za svoje poslovanje i alate za organizaciju rasporeda, rezervacija, klijenata, članova i članarina, uz pregled poslovanja na jednom mjestu.',
  ],
  [
    'Što je moja online stranica?',
    'To je vaša vlastita stranica na kojoj klijenti mogu pronaći informacije o vašem poslovanju, pregledati usluge ili aktivnosti i rezervirati dostupne termine. Link na stranicu dijelite svojim klijentima gdje god želite. Vaša stranica nije dio javnog kataloga drugih poslovanja.',
  ],
  [
    'Je li Blizari samo aplikacija za rezervacije termina?',
    'Ne. Blizari je platforma za upravljanje uslužnim poslovanjem. Osim rezervacija, pomaže vam organizirati klijente, raspored, članove, članarine i druge dijelove svakodnevnog poslovanja. Rezervacije su jedan dio sustava.',
  ],
  [
    'Mogu li klijenti rezervirati termine dok nisam dostupan?',
    'Da. Vaša stranica za rezervacije dostupna je online, pa klijenti mogu samostalno pregledati i rezervirati dostupne termine bez potrebe da vam šalju poruku ili čekaju vaš odgovor. Rezervacije se odvijaju prema vašim postavljenim pravilima, dostupnosti i kapacitetu.',
  ],
  [
    'Je li Blizari namijenjen samo fitness studijima?',
    'Nije. Blizari razvijam za različite vrste uslužnih poslovanja koja rade s terminima, rezervacijama, klijentima ili članovima. To uključuje fitness i treninge, wellness, salone, igraonice, različite usluge i druge djelatnosti.',
  ],
  [
    'Vide li drugi vlasnici poslovanja moje klijente ili podatke?',
    'Ne. Svako poslovanje ima svoj zaseban prostor. Blizari nije javni imenik ni tržište na kojem se vaši klijenti prikazuju drugim pružateljima usluga. Vaši klijenti i poslovni podaci nisu dostupni drugim poslovanjima.',
  ],
  [
    'Mogu li klijenti platiti online?',
    'Trenutačno Blizari ne podržava online kartično plaćanje. Rezervacije, evidenciju članarina i podatke o klijentima možete voditi kroz platformu, dok naplatu obavljate na način koji već koristite u svom poslovanju.',
  ],
  [
    'Koliko košta korištenje Blizaria?',
    'Dok traje zatvoreni pilot, Blizari možete koristiti potpuno besplatno. Nema pretplate ni skrivenih troškova. Ako se cijene promijene nakon pilota, o tome ćemo vas obavijestiti unaprijed.',
  ],
  [
    'Moram li instalirati Blizari na računalo ili mobitel?',
    'Ne. Blizari koristite putem internetskog preglednika na računalu, tabletu ili mobitelu. Nije potrebna instalacija klasičnog programa.',
  ],
  [
    'Mogu li promijeniti izgled i informacije svoje stranice nakon registracije?',
    'Da. Informacije o poslovanju, izgled stranice i dostupne postavke možete prilagođavati i nakon početnog postavljanja, ovisno o mogućnostima koje su dostupne u platformi.',
  ],
];

export const MEMBER_FAQS = MEMBER_FAQ_ROWS.map(([question, answer]) => ({
  question,
  answer,
}));

export const ABOUT_LEAD =
  'Jedna ideja i želja da vođenje poslovanja bude jednostavnije.';

export const ABOUT_PROMISES = [
  {
    title: 'Jednostavnost na prvom mjestu',
    text: 'Želim da Blizari bude razumljiv i jednostavan za korištenje. Ako nešto nije jasno, to je znak da trebam pronaći bolje rješenje.',
  },
  {
    title: 'Vaše poslovanje ostaje vaše',
    text: 'Vaša stranica, vaši klijenti i odnosi koje gradite pripadaju vama. Blizari vam pruža alate za organizaciju i upravljanje, bez preuzimanja vašeg poslovanja.',
  },
  {
    title: 'Vaše mišljenje je važno',
    text: 'Slušam prijedloge, pitanja, kritike i ideje. Povratne informacije korisnika nisu samo komentari — one pomažu odrediti što ću razvijati sljedeće.',
  },
  {
    title: 'Iskrenost bez velikih obećanja',
    text: 'Ne želim obećavati ono što još ne postoji. Blizari se razvija korak po korak i želim otvoreno komunicirati što je dostupno, što se mijenja i što tek dolazi.',
  },
];

export const ABOUT_SECTIONS = [
  {
    kicker: 'Kako je sve počelo',
    title: 'Blizari je nastao iz jednog stvarnog problema.',
    paragraphs: [
      'Mnogi vlasnici poslovanja i dalje vode termine, rezervacije i podatke o klijentima kroz bilježnice, papire, poruke i različite alate. Sve to oduzima vrijeme, stvara nepotrebnu zbrku i otežava svakodnevni rad.',
      'Promatrajući to, shvatio sam da postoji bolji način.',
      'Poželio sam stvoriti alat koji će biti pregledan, jednostavan i praktičan za korištenje — tako da ne morate trošiti vrijeme na učenje kompliciranog sustava, već se možete posvetiti svom poslu.',
      'Tako je nastala ideja o Blizariju.',
    ],
  },
  {
    kicker: 'Tko stoji iza Blizaria',
    title: 'Za sada, Blizari gradim sam.',
    paragraphs: [
      'Iza Blizaria ne stoji veliki tim ni investitori. Stojim ja, s idejom, puno učenja, rada i željom da stvorim nešto što će ljudima zaista koristiti.',
      'To mi omogućuje da budem blizu korisnika, slušam njihove potrebe i razvijam Blizari bez nepotrebnih komplikacija. Svaki razgovor, prijedlog i iskustvo mogu pomoći da platforma postane bolja.',
      'Ne želim graditi proizvod samo zato što mislim da nešto treba postojati. Želim graditi ono što ljudima stvarno treba.',
    ],
  },
  {
    kicker: 'Zašto radim ovo',
    title: 'Vaše vrijeme vrijedi više od administracije.',
    paragraphs: [
      'Vjerujem da vlasnici poslovanja ne bi trebali provoditi sate organizirajući termine, odgovarajući na poruke i tražeći informacije koje bi trebali imati na jednom mjestu.',
      'Zato gradim Blizari — kako bih svakodnevno vođenje poslovanja učinio preglednijim, organiziranijim i jednostavnijim.',
      'Želim da imate više vremena za svoje klijente, svoj posao i sebe, a manje vremena za administraciju.',
    ],
  },
  {
    kicker: 'Kako gradim Blizari',
    title: 'Razvijam ga zajedno s ljudima koji ga koriste.',
    paragraphs: [
      'Blizari ne želim razvijati izolirano, prema vlastitim pretpostavkama. Želim razgovarati s vlasnicima poslovanja, upoznati njihov način rada i razumjeti što im zaista predstavlja problem.',
      'Nove mogućnosti uvodim s ciljem da riješe stvarne potrebe, a ne da aplikacija postane veća i kompliciranija bez razloga.',
      'Moji prvi korisnici imaju posebno važnu ulogu u tom procesu. Njihovo iskustvo, povratne informacije i prijedlozi izravno utječu na smjer u kojem će se Blizari dalje razvijati.',
    ],
  },
];

export const ABOUT_CLOSE = {
  kicker: 'Krenimo zajedno',
  title: 'Blizari je tek na početku.',
  paragraphs: [
    'Gradim Blizari s idejom da s vremenom postane koristan alat za što više različitih poslovanja. Svaki novi korisnik, razgovor i iskustvo prilika su da napravim nešto bolje.',
    'Ako vodite svoje poslovanje i želite jednostavnije organizirati termine, rezervacije i klijente, volio bih da isprobate Blizari.',
    'Ako imate pitanje, ideju ili prijedlog, slobodno mi se javite. Iza Blizaria stoji stvarna osoba koja će pročitati vašu poruku.',
  ],
};

export function hoursLine(label, row) {
  if (!row) return `${label}: zatvoreno`;
  return row.works ? `${label}: ${row.from}–${row.to}` : `${label}: zatvoreno`;
}
