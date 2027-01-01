# Blizari — sigurnosna, performansna i stabilnosna revizija

Datum: 1. siječnja 2027.  
Grana: `chore/blizari-modernization`  
Opseg: monorepo (web klijent, Express API, MongoDB/Mongoose, Expo mobilna aplikacija, CI i deployment konfiguracija).  
Status popravaka: izvorna revizija nije popravljala nalaze. Sanacija je naknadno upisana uz svaki nalaz i u poglavlju 10. Izvorni tekst nalaza nije brisan.

Oznake dokaza:

- **IZVRŠENO** — test ili mjerenje stvarno pokrenuto u ovoj reviziji.
- **ANALIZA KODA** — zaključak iz čitanja koda, bez potvrdnog testa.
- **NIJE IZVRŠENO** — test nije bilo moguće ili nije bilo sigurno pokrenuti; razlog je naveden.

Produkcija nije opterećivana. Produkcijska baza nije mijenjana. Tajne, tokeni, lozinke i hostname Atlas klastera nisu uključeni.

---

## 1. Sažetak stanja projekta

Blizari je multi-tenant aplikacija za rezervacije: React/Vite web, Node/Express API, MongoDB, Expo klijent. Autentikacija je JWT u `Authorization` zaglavlju. Web sprema token u `localStorage` (`bookingspace.token`). Nema refresh tokena. Opoziv sesije ide preko `tokenVersion`.

Lokalni `npm run dev` tijekom revizije slušao je na 5173 i 4001 i koristi lokalni `.env` (Atlas). Zato opterećenje i mutirajući sigurnosni testovi nisu rađeni na tom procesu. Izolirani API-ji na memorijskom MongoDB-u pokrenuti su na 4012 i 4013. Playwright e2e koristio je 4011 i 4174.

Što je stvarno dostupno u repou:

| Područje | Stanje |
|---|---|
| Web | React, Vite, JSX (nije TypeScript projekt) |
| API | Express 5, Mongoose 9.13.4 |
| Mobilna | Expo, TypeScript |
| Testovi | Node test runner, Playwright, Maestro skripta |
| CI | `.github/workflows/ci.yml` samo za `main`/`master`/`develop` |
| ESLint / Prettier | konfiguracije nisu pronađene |
| Root lockfile | nema; root `npm audit` pada s `ENOLOCK` |

Automatizirani rezultati:

| Provjera | Rezultat | Dokaz |
|---|---|---|
| `npm run test:server` | 73/73 | IZVRŠENO |
| `npm run test:client` | 42/42 | IZVRŠENO |
| `npm run test:mobile` | 19/19 | IZVRŠENO |
| `npm run test:security` | 44/44 | IZVRŠENO |
| `npm run test:limits` | 27/27 | IZVRŠENO |
| `npm run test:mobile-load` | 10/10 | IZVRŠENO |
| Playwright e2e | 36 prošlo, 1 pao | IZVRŠENO |
| `npm run build:client` | uspješan; glavni JS 3 331,60 kB (gzip 877,97 kB) | IZVRŠENO |
| Mobilni `tsc --noEmit` | pao, više TS grešaka | IZVRŠENO |
| ESLint / Prettier | nije pokrenuto, nema konfiguracije | NIJE IZVRŠENO |
| Maestro mobilni e2e | nije pokrenut | NIJE IZVRŠENO |
| Semgrep lokalno | alat nije instaliran | NIJE IZVRŠENO |

Nema potvrđenog CRITICAL nalaza među-tenant curenja. Izolacijski testovi i dodatne unakrsne probe vratile su 403. To ne znači da je sustav siguran: postoje HIGH nalazi oko tokena u URL-u, nesigurnih `mapsUrl` shema i lokalnog pada pri 500 istodobnih korisnika.

---

## 2. Izvršeni testovi i što nije testirano

### Izvršeno

- Jedinični i API testovi navedeni gore.
- k6 na izoliranom API-ju `127.0.0.1:4012`, memorijski MongoDB, `NODE_ENV=development` (rate limit uključen). Javni scenarij: `/api/health`, javni tenant, discover. Članski scenarij: dostupnost, moje rezervacije, `/api/auth/me`. Prijava: 10 VU, 10 s.
- Ponovljeni javni soak 20 VU, 3×10 s, s p99.
- Memorija API procesa prije, tijekom i nakon opterećenja.
- Kontrolirane probe: CORS, NoSQL tijelo prijave, upload lažne slike, `mapsUrl` sheme, `public_contact` rezervacija, duple članarine, vezanje korisnika po ObjectId, zaključavanje prijave nakon forgot-password, neaktivan tenant, Mongo nedostupan.
- Produkcijski health i sigurnosna zaglavlja, jedan GET. Produkcijski discover, samo brojke.
- Pregled lokalnog weba na 5173: početna, prijava, registracija, Otkrij, mobilni viewport 390×844. Samo čitanje. Mutacije na Atlasu nisu rađene.
- Simulacija pada MongoDB-a na zasebnom memorijskom API-ju.

### Nije izvršeno

- Opterećenje produkcije ili lokalnog procesa na 4001 (Atlas).
- k6 scenariji za registraciju, kreiranje rezervacije, otkazivanje, članarine i analitiku. Te rute pokrivene su samo postojećim limits/mobile-load harnessom, ne k6 razinama 10–500.
- p99 za prvi k6 prolaz 10/50/100/250/500: zadani k6 sažetak nije izvezao p99. p99 postoji za kasniji soak i za mobile-load harness.
- CPU postotak, MongoDB opterećenje i broj aktivnih konekcija: nisu uzorkovani. Zabilježen je samo kumulativni CPU procesa i RSS.
- Heap snapshot frontenda i Expo aplikacije; curenje memorije na klijentu nije mjereno instrumentacijom.
- Klik na `javascript:` / `data:` `mapsUrl` u pregledniku.
- Čitanje spremljenog analytics retka nakon slanja tokena u pathu. API je prihvatio path (204); pohrana je potvrđena kodom `trackUsage`.
- Cloudflare DNS/WAF, Atlas backup restore drill, produkcijski indeksi, Render dashboard env vrijednosti.
- Namjerni pad SMTP-a, Cloudinaryja i push servisa.
- Restart produkcijskog procesa.
- Potpuni accessibility audit i dugotrajno korištenje weba/mobitela.

---

## 3. Nalazi

Svaki nalaz ima status **čeka popravak**.

Nakon sanacije, uz izvorni status stoji i **Remediation status**. Izvorni tekst nalaza nije mijenjan.

### H-01 — Tokeni za reset lozinke i potvrdu e-pošte ulaze u analitiku

- Ozbiljnost: **HIGH**
- Lokacija: `client/src/components/UsageTracker.jsx` (path + search), `client/src/components/GoogleAnalytics.jsx`, `client/src/lib/ga.js` (`page_location: window.location.href`), `server/src/modules/auth/service.js` (linkovi `/nova-lozinka?token=` i `/potvrda-emaila?token=`), `server/src/utils/analytics.js` (`trackUsage` sprema `path`)
- Kako nastaje: reset i potvrda e-pošte nose tajni token u query stringu. UsageTracker šalje `pathname + search` na `POST /api/analytics/events`. GA, ako je uključen i postoji privola, šalje puni `window.location.href`.
- Reprodukcija: otvoriti `/nova-lozinka?token=...`. U mreži se vidi analytics poziv s tim pathom. GA šalje isti URL ako je measurement ID postavljen i privola prihvaćena.
- Rezultat testiranja: **IZVRŠENO** — `POST /api/analytics/events` s pathom koji sadrži `token=` vratio je 204. Spremljeni red nije ponovno pročitan iz baze. Slanje prema Googleu nije presretano. **ANALIZA KODA** potvrđuje da klijent šalje query i da server sprema path do 200 znakova. Platformska analitika grupira `topPaths`.
- Preporuka: ne slati query string u analytics/GA; token držati izvan URL-a ili ga odmah ukloniti iz adresne trake; postojeće spremljene pathove s tokenom tretirati kao osjetljive.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: analytics i GA šalju sanitizirani path; tokeni se skidaju iz queryja; confirm/reset stranice odmah uklanjaju token iz adresne trake; server sanitizira spremljeni path; mail logovi redigiraju tijelo.
- Datoteke: `shared/safeUrl.js`, `client/src/components/UsageTracker.jsx`, `client/src/components/GoogleAnalytics.jsx`, `client/src/lib/ga.js`, `client/src/pages/public/ConfirmEmailPage.jsx`, `client/src/pages/public/ResetPasswordPage.jsx`, `server/src/utils/analytics.js`, `server/src/utils/mail.js`
- Test: `server/test/remediation-security.test.js`, `client/test/safe-url.test.js`, `client/test/frontend-remediation.test.js`
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: postojeći produkcijski analytics reci nisu očišćeni jer produkcijska baza nije dirana. Operator treba redigirati pathove s `token=`.


### H-02 — `mapsUrl` prihvaća `javascript:` i `data:` i vraća ih na javnoj stranici

- Ozbiljnost: **HIGH**
- Lokacija: `server/src/modules/tenants/schema.js` (`z.string().url()`), `client/src/pages/owner/SiteFrame.jsx` (`<a href={mapsUrl}>`), `client/src/pages/member/MemberHomePage.jsx`
- Kako nastaje: serverska shema prihvaća bilo koji URL koji Zod smatra URL-om. Javni profil vraća vrijednost. UI je stavlja u `href`. Klijentska validacija u postavkama i setupu traži `http`/`https`, ali API se može zvati izravno.
- Reprodukcija: kao vlasnik poslati `PATCH /api/tenants/:id` s `mapsUrl` vrijednostima `javascript:alert(1)` i `data:text/html,hello`, zatim `GET /api/tenants/:slug/public`.
- Rezultat testiranja: **IZVRŠENO** na memorijskom API-ju. PATCH 200; javni payload vratio je iste vrijednosti, uključujući `http://example.com/map` i ispravan HTTPS Maps URL. Tuđi vlasnik dobio je 403. Klik u pregledniku **nije** izvršen. Produkcijski CSP ima `script-src 'self'` i `script-src-attr 'none'`, što može blokirati `javascript:` navigaciju; to nije potvrđeno klikom.
- Preporuka: na serveru dopustiti samo `https:` (i eventualno poznate Maps hostove). Ne oslanjati se samo na UI.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: backend prima samo HTTPS `mapsUrl`; javni serializer skida nesigurne spremljene vrijednosti.
- Datoteke: `server/src/modules/tenants/schema.js`, `server/src/modules/tenants/service.js`, `shared/safeUrl.js`
- Test: `server/test/remediation-security.test.js` (javascript/data/vbscript/file/http/neispravan URL → 400; spremljeni javascript nestaje iz javnog payloada)
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: klik u pregledniku na stari produkcijski zapis nije ponovljen; javni read sada vraća prazan URL.


### H-03 — Lokalni API pri 500 istodobnih korisnika odbija veze

- Ozbiljnost: **HIGH** za kapacitet jednog Node procesa na ovom stroju; nije dokaz ponašanja Render instance.
- Lokacija: izolirani API na 4012; k6 javni scenarij
- Kako nastaje: pri 500 VU dio zahtjeva nije uspostavio TCP vezu (`connectex` / connection refused). Proces je preživio i health je kasnije ponovno vraćao 200.
- Reprodukcija: k6, 500 VU, 15 s, javni mix, izolirani memorijski API.
- Rezultat testiranja: **IZVRŠENO**. 10 998 zahtjeva, 22,84% nije uspjelo (2513/10998), p95 2,1 s, max 2,6 s, oko 659 req/s. Razine 10/50/100/250 imale su 0% neuspjelih. Ovo nije mjerenje produkcije.
- Preporuka: prije šireg puštanja izmjeriti isti scenarij na stagingu sličnom produkciji; ograničiti prihvat, skalirati procese, pratiti connection refused i p95.
- Status: čeka popravak
- Remediation status: **PARTIALLY FIXED**
- Što je promijenjeno: pool Mongo klijenta ograničen na 20; indeksi i paginacija smanjuju dio opterećenja. Kapacitet jednog procesa nije pretvoren u horizontalno skaliranje.
- Datoteke: `server/src/config/db.js`, indeksi modela, platform paginacija
- Test: k6 na izoliranom memorijskom API-ju 4012, 1. siječnja 2027.
- Rezultat: 10/50/100/250 VU javni mix 0% neuspjelih. 500 VU: 6543 zahtjeva, 39,48% neuspjelih, 2583 timeouta, p95 5220 ms. API se nakon toga vratio na ready 200. Ovo nije uspješan 500 VU test.
- Preostali rizik: jedan Node proces na ovom laptopu i dalje ne drži 500 VU. Staging/Render mjerenje nije rađeno.


### M-01 — Registracija odmah označava e-poštu kao potvrđenu

- Ozbiljnost: **MEDIUM**
- Lokacija: `server/src/modules/auth/service.js` (`emailVerifiedAt: new Date()` pri registraciji)
- Kako nastaje: račun se može otvoriti tuđom adresom bez dokaza vlasništva.
- Reprodukcija: `POST /api/auth/register`.
- Rezultat: **IZVRŠENO** na 4013. Status 201, `user.emailVerified === true`.
- Preporuka: potvrda e-pošte prije osjetljivih radnji, ili jasno dokumentirati da potvrda nije uvjet.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: registracija šalje potvrdu e-pošte; nove nepotvrđene račune blokira `EMAIL_NOT_VERIFIED` za otvaranje poslovanja i rezervaciju. Stari računi bez pending tokena ostaju uporabljivi.
- Datoteke: `server/src/modules/auth/service.js`, `server/src/models/User.js`, `server/src/modules/tenants/service.js`, `server/src/modules/bookings/service.js`
- Test: `server/test/remediation-security.test.js`
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: `NODE_ENV=test` automatski potvrđuje fixture korisnike osim uz `TEST_REQUIRE_EMAIL_VERIFY=1`. To nije produkcijsko ponašanje.


### M-02 — Promjena e-pošte ne traži trenutnu lozinku

- Ozbiljnost: **MEDIUM**
- Lokacija: `server/src/modules/auth/service.js` `updateMe` / `startEmailChange`; `PATCH /api/auth/me`
- Kako nastaje: ukradeni JWT može pokrenuti promjenu e-pošte. Potvrda i dalje ide na novu adresu, ali napadač može pokrenuti tok.
- Rezultat: **IZVRŠENO**. PATCH bez lozinke vratio je 200, `emailChangePending` i `pendingEmail`.
- Preporuka: tražiti trenutnu lozinku ili ponovnu autentikaciju.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: promjena e-pošte traži trenutnu lozinku; nova adresa vrijedi tek nakon potvrde; potvrda povećava `tokenVersion`.
- Datoteke: `server/src/modules/auth/service.js`, `server/src/modules/auth/schema.js`, web i mobilne postavke
- Test: `server/test/remediation-security.test.js`, Playwright `remediation-flows.spec.js`
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: Google-only račun bez lozinke i dalje ovisi o Google prijavi.


### M-03 — Zahtjev za reset lozinke može zaključati prijavu žrtve

- Ozbiljnost: **MEDIUM**
- Lokacija: `server/src/modules/auth/service.js` `requestPasswordReset`, `server/src/utils/authAttemptLimiter.js`
- Kako nastaje: forgot-password povećava isti brojač kao neuspjela prijava (8 pokušaja / 15 min). Komentar u kodu kaže da je to namjerno da se lockout ne zaobiđe. Posljedica je da neautenticirani pozivi mogu spriječiti ispravnu prijavu.
- Rezultat: **IZVRŠENO** na 4013 (`NODE_ENV=test`, IP limiter isključen). Osam forgot-password poziva vratilo je 200; zatim ispravna prijava vratila je 429 `TOO_MANY_REQUESTS`.
- Preporuka: odvojiti brojače ili zaključati samo neuspjela pogađanja lozinke, uz zaseban limit za reset.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: forgot-password koristi zaseban brojač od lockouta prijave, plus zaseban IP limiter.
- Datoteke: `server/src/utils/authAttemptLimiter.js`, `server/src/modules/auth/service.js`, `server/src/modules/auth/routes.js`
- Test: `server/test/remediation-security.test.js`
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: brojači su i dalje u memoriji procesa (M-15).


### M-04 — Vlasnik može vezati postojećeg korisnika po ObjectId i dobiti e-poštu

- Ozbiljnost: **MEDIUM**
- Lokacija: `server/src/modules/memberships/service.js` `resolveCustomer`, `server/src/modules/customers/service.js` `getCustomer`
- Kako nastaje: članarina se može aktivirati s `userId` bilo kojeg korisnika koji nije ADMIN/PLATFORM_STAFF. Nakon veze, detalj kupca vraća ime, e-poštu i telefon.
- Rezultat: **IZVRŠENO**. Aktivacija s tuđim `userId` vratila je 201; `GET .../customers/:userId` vratio je 200 i e-poštu. ADMIN uloge nisu ponovno testirane u ovoj probi; kod ih odbija.
- Preporuka: vezati samo uz pozivnicu ili potvrdu člana; ne vraćati PII dok član ne prihvati.
- Status: čeka popravak
- Remediation status: **PARTIALLY FIXED**
- Što je promijenjeno: vezanje po ObjectId dopušteno je samo ako već postoji TenantUser veza; inače 404 bez e-pošte.
- Datoteke: `server/src/modules/memberships/service.js`, `server/src/modules/customers/service.js`
- Test: `server/test/remediation-integrity.test.js`
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: poziv postojećeg računa putem e-pošte i dalje veže člana bez novog koraka privole. To je postojeći studijski tok; nova privola nije uvedena jer nije odlučeno poslovno pravilo.


### M-05 — Dvije aktivne članarine za istog korisnika i poslovanje

- Ozbiljnost: **MEDIUM**
- Lokacija: `server/src/models/Membership.js` (indeks `{ tenantId, userId, status }` nije unique), `activateMembership`
- Kako nastaje: nema unique uvjeta ni provjere postojeće ACTIVE članarine. Dvostruki submit može naplatiti/evidentirati dva paketa.
- Rezultat: **IZVRŠENO**. Dva uzastopna POST-a vratila su 201; lista je pokazala `activeForOutsider: 2`.
- Preporuka: unique partial indeks za ACTIVE i idempotentni API.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: druga ACTIVE članarina vraća 409; unique partial indeks `{tenantId,userId}` uz `status: ACTIVE`; concurrent create testiran.
- Datoteke: `server/src/models/Membership.js`, `server/src/modules/memberships/service.js`
- Test: `server/test/remediation-integrity.test.js`
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: produkcijski indeks treba sinkronizirati s `db:sync-indexes` (M-11).


### M-06 — `public_contact` i dalje dopušta online rezervaciju preko API-ja

- Ozbiljnost: **MEDIUM**
- Lokacija: `shared/discoverVisibility.js` (`public_contact` znači da rezervaciju dogovara vlasnik), `server/src/modules/bookings/service.js` (nema provjere `discoverVisibility`)
- Kako nastaje: UI na Otkrij može sakriti online rezervaciju, ali API je ne zabranjuje.
- Rezultat: **IZVRŠENO**. Nakon `discoverVisibility: public_contact`, član je dobio 201 za rezervaciju uz obavezni `staffId`. Prvi pokušaj bez trenera vratio je 400 `STAFF_REQUIRED`, što nije zabrana `public_contact`.
- Preporuka: ako je poslovno pravilo zabrana online rezervacije, provjeriti ga u `createBooking`.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: član ne može sam rezervirati kad je `discoverVisibility=public_contact` (`BOOKING_CONTACT_ONLY`). Osoblje i dalje može upisati termin za povezanog člana.
- Datoteke: `server/src/modules/bookings/service.js`, `client/src/lib/bookingErrors.js`, mobilni bookingErrors
- Test: `server/test/remediation-integrity.test.js`
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: vlasnik i dalje može ručno kreirati rezervaciju, što odgovara pravilu da termin dogovara vlasnik.


### M-07 — Online katalog neaktivnog poslovanja i dalje odgovara

- Ozbiljnost: **MEDIUM**
- Lokacija: `server/src/modules/online/service.js` `listForMember`, `playWorkout` i `streamWorkoutMedia` (`Tenant.findById` / dohvat workouta bez `active: true`)
- Rezultat: **IZVRŠENO** za katalog. Nakon `active: false`, javni profil vratio je 404, a `GET /api/tenants/:id/online/catalog` vratio je 200. Play i media nakon deaktivacije **nisu ponovno pozvani**; kod ih ne uvjetuje `tenant.active`. Katalog je dostupan i bez prijave (`optionalAuth`) i vraća naslove workouta.
- Preporuka: odbiti katalog, play i media kad tenant nije aktivan.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: javni profil, discover, availability, occupancy, online katalog/play/media i nove rezervacije traže aktivan tenant.
- Datoteke: `server/src/utils/activeTenant.js` i pozivi u tenant/online/booking/occupancy servisima
- Test: `server/test/remediation-integrity.test.js`, security isolation
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: otkaz postojeće rezervacije i dalje radi nakon deaktivacije kako član može osloboditi termin. Vlasnik može upravljati neaktivnim poslovanjem radi ponovnog aktiviranja.


### M-08 — Health ne provjerava MongoDB

- Ozbiljnost: **MEDIUM**
- Lokacija: `server/src/app.js` `/api/health`; `render.yaml` `healthCheckPath: /api/health`
- Rezultat: **IZVRŠENO**. Nakon gašenja memorijskog MongoDB-a health je ostao 200 za 7 ms. Discover i login vratili su 500 nakon ~10 s, bez stack tracea u odgovoru. Render može držati instancu “zdravom” dok baza ne radi.
- Preporuka: readiness provjera baze odvojeno od livenessa; health za promet treba pasti kad baza nije dostupna, ili load balancer treba koristiti readiness.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: `/api/health` ostaje liveness; `/api/ready` pinguje Mongo i vraća 503 bez detalja ako baza nije dostupna. `render.yaml` sada pokazuje na `/api/ready`, ali nije deployan.
- Datoteke: `server/src/app.js`, `render.yaml`
- Test: `server/test/remediation-security.test.js`
- Rezultat: prošlo, uključujući 503 nakon disconnecta, 1. siječnja 2027.
- Preostali rizik: lokalni korisnički proces na 4001 nije restartan; produkcija ostaje na starom healthu dok se ne deploya.


### M-09 — Mongoose 9.13.4 ima poznatu umjerenu ranjivost

- Ozbiljnost: **MEDIUM**
- Lokacija: `server/package.json`, `GHSA-5cx5-32j5-vrmm`
- Rezultat: **IZVRŠENO** `npm audit --omit=dev` na serveru: 7 moderate, uključujući mongoose `<9.13.5`. Fix je dostupan bez forsiranog major skoka za mongoose. Ostale moderate: glob/minimatch preko Sentryja; potpuni fix Sentryja audit označava kao breaking.
- Klijent production audit: 0. Mobilni: 6 (2 high: `node-forge`, `ws`), uglavnom Expo tooling. Ne nadograđivati automatski.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: Mongoose nadograđen na 9.13.5.
- Datoteke: `server/package.json`, `server/package-lock.json`
- Test: `npm --prefix server ls mongoose`, `npm audit --omit=dev --prefix server`, server testovi 95/95
- Rezultat: GHSA-5cx5-32j5-vrmm više nije na popisu. Ostaje 6 moderate nalaza u glob/minimatch/Sentry lancu.
- Preostali rizik: Sentry transitive moderate; nije rađen `audit fix --force`.


### M-10 — Rizik utrke pri kapacitetu ostaje u kodu iako lokalni test nije reproducirao oversell

- Ozbiljnost: **MEDIUM** (preostali rizik; nije potvrđen oversell)
- Lokacija: `server/src/modules/bookings/service.js` (`assertCapacityAfterCreate` zadržava prvih N po `_id`), `server/src/utils/transaction.js` (ako transakcije nisu podržane, radi se bez njih), `server/src/models/Booking.js` (unique indeks samo za istog korisnika + uslugu + datum + početak dok je CONFIRMED)
- Rezultat: **IZVRŠENO**. `test:limits` prošao je capacity=1 s 8 istodobnih članova i očekivao točno jedan 201. Mobile-load race: 20 pokušaja, 12 uspješnih uz kapacitet 12, 0 odgovora 5xx. Testovi su na memorijskom MongoDB-u, gdje transakcije padaju na fallback. Atlas utrka s transakcijama **nije** izvršena.
- Preporuka: atomski brojač mjesta ili unique constraint po sjedalu; ponoviti race na replica setu.
- Status: čeka popravak
- Remediation status: **PARTIALLY FIXED**
- Što je promijenjeno: kapacitet se i dalje čuva postojećim create pathom; dodan replica-set race test.
- Datoteke: `server/test/booking-capacity-replset.test.js`, `server/src/modules/bookings/service.js`
- Test: replica set last-seat, limits, mobile-load, k6 race 8 VU / 1 iteracija
- Rezultat: replica set nije oversellala; k6 1×201 i 7×409; slot FULL booked=1. Atlas race nije izvršen.
- Preostali rizik: memorijski replica set nije Atlas. Nema zasebnog atomskog brojača sjedala.


### M-11 — Produkcija ne gradi indekse pri startu

- Ozbiljnost: **MEDIUM**
- Lokacija: `server/src/config/db.js` (`autoIndex: false` u produkciji), skripta `db:sync-indexes`
- Rezultat: **ANALIZA KODA**. Jesu li produkcijski indeksi sinkronizirani **nije provjereno**.
- Preporuka: prije lansiranja potvrditi unique indekse na produkciji, bez ispisa tajni.
- Status: čeka popravak
- Remediation status: **NOT VERIFIED**
- Što je promijenjeno: dodani indeksi u shemama; produkcija i dalje `autoIndex: false`.
- Datoteke: `server/src/models/*.js`, `server/src/config/db.js`
- Test: lokalni memory Mongo gradi indekse; produkcija nije čitana
- Rezultat: nije verificirano na produkciji, 1. siječnja 2027.
- Preostali rizik: operator mora pokrenuti `npm --prefix server run db:sync-indexes` na stagingu/produkciji bez ispisa tajni.


### M-12 — Web šalje jedan veliki JS paket

- Ozbiljnost: **MEDIUM**
- Lokacija: `client/src/app/App.jsx` (nema `React.lazy`), Vite build
- Rezultat: **IZVRŠENO**. `index-Blnk1Yf9.js` 3 331,60 kB, gzip 877,97 kB. Vite upozorio na chunk > 500 kB.
- Preporuka: code splitting po rutama.
- Status: čeka popravak
- Remediation status: **PARTIALLY FIXED**
- Što je promijenjeno: rute su `React.lazy` + `Suspense`.
- Datoteke: `client/src/app/App.jsx`
- Test: `client/test/frontend-remediation.test.js`, `npm run build:client`
- Rezultat: build prošao. Glavni `index-*.js` nakon e2e builda 750,22 kB, ranije 3 331,60 kB. I dalje > 500 kB; `ArchiveExportButton` ostaje velik zbog html2canvas/jspdf.
- Preostali rizik: početni paket nije mali; dodatni manualChunks nisu rađeni.


### M-13 — CI ne pokriva ovu granu; e2e registracije je zastario

- Ozbiljnost: **MEDIUM**
- Lokacija: `.github/workflows/ci.yml`, `client/e2e/auth.spec.js`
- Rezultat: **IZVRŠENO**. Playwright: 36 prošlo, 1 pao. Test traži gumb `Nastavi kao partner`; lokalna stranica `/register` prikazuje `Nastavi kao pružatelj usluga`. Korisnički tok registracije na localhostu radi; CI test je zastario. CI se ne pokreće na `chore/blizari-modernization`.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: CI uključuje `chore/blizari-modernization`; Playwright traži stvarni tekst „Nastavi kao pružatelj usluga”; Maestro usklađen s istim UI tekstom.
- Datoteke: `.github/workflows/ci.yml`, `client/e2e/auth.spec.js`, `mobile/.maestro/04-register-chooser.yaml`
- Test: Playwright 41/41 na 4011/4174
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: CI na GitHubu nije pokrenut iz ove sesije.


### M-14 — Mobilni TypeScript ne prolazi

- Ozbiljnost: **MEDIUM**
- Lokacija: `mobile/src/features/member/*`, `StudioCalendarScreen.tsx`, `StudioSettingsScreen.tsx`, `StudioTopCurtain.tsx`, `LiveClockMark.tsx`
- Rezultat: **IZVRŠENO**. `tsc --noEmit` izlaz 2. Primjeri: `tenantId` nije u tipu, `absoluteFillObject` ne postoji, implicitni `any`.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: mobilni TypeScript errori sanirani.
- Datoteke: mobilni ekrani navedeni u izvornom nalazu
- Test: `npx tsc --noEmit` u `mobile`
- Rezultat: exit 0, 1. siječnja 2027.
- Preostali rizik: Maestro e2e nije pokrenut.


### M-15 — Rate limit i lockout žive u memoriji procesa

- Ozbiljnost: **MEDIUM** za više instanci
- Lokacija: `express-rate-limit` zadani memory store, `authAttemptLimiter.js` `Map`
- Rezultat: **ANALIZA KODA**. Jedna Render instanca dijeli limit unutar procesa; više instanci ne dijeli. Restart briše brojače.
- Status: čeka popravak
- Remediation status: **NOT FIXED**
- Što je promijenjeno: ništa u storeu limitera; ostaje memory store.
- Datoteke: `server/src/middleware/rateLimit.js`, `server/src/utils/authAttemptLimiter.js`
- Test: postojeći limiter testovi i dalje prolaze na jednom procesu
- Rezultat: nije uveden Redis/shared store, 1. siječnja 2027.
- Preostali rizik: više instanci ne dijeli brojače. Zahtijeva infrastrukturnu odluku.


### M-17 — Otkazivanje bez transakcije može dvaput vratiti termin članarine

- Ozbiljnost: **MEDIUM** (nije reproducirano)
- Lokacija: `server/src/modules/bookings/service.js` (`cancelBooking` čita CONFIRMED, zatim `save`, zatim `$inc: -1`); `server/src/utils/transaction.js`
- Kako nastaje: na replica setu transakcija štiti isti dokument. Ako transakcije nisu dostupne, dva istodobna otkazivanja mogu oba vidjeti CONFIRMED i oba smanjiti `sessionsUsed`. Complete/no-show koriste `findOneAndUpdate({ status: 'CONFIRMED' })`; cancel to ne radi, pa `save()` može pregaziti kasniji status.
- Rezultat: **ANALIZA KODA**. Istodobno dvostruko otkazivanje **nije izvršeno**. Atlas produkcija bi trebala imati transakcije; memorijski testovi idu fallbackom.
- Preporuka: otkazati s `findOneAndUpdate({ _id, status: 'CONFIRMED' })` i vratiti termin samo ako je taj poziv promijenio status.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: cancel koristi `findOneAndUpdate({ status: CONFIRMED })`; refund samo ako je taj poziv promijenio status.
- Datoteke: `server/src/modules/bookings/service.js`
- Test: replica-set double-cancel; Playwright cancel 200
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: Atlas produkcijski race nije posebno ponovljen izvan memorijskog replica seta.


### M-18 — Neograničena članarina može proći nakon suspenda ili isteka

- Ozbiljnost: **MEDIUM** (nije reproducirano)
- Lokacija: `server/src/modules/bookings/service.js` (debit samo ako `sessionsIncluded != null`); `server/src/modules/memberships/service.js` `suspendMembership` (read pa `save`)
- Kako nastaje: ograničeni paket pri bookingu ponovno traži `status: 'ACTIVE'`. Neograničeni paket preskače taj uvjetni update. Suspend nije compare-and-set.
- Rezultat: **ANALIZA KODA**. Utrka suspend/istek protiv rezervacije **nije izvršena**.
- Preporuka: i za neograničene pakete uvjetno potvrditi ACTIVE u istom koraku kao insert; suspend raditi s `findOneAndUpdate`.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: neograničena članarina ponovno potvrđuje ACTIVE prije inserta; suspend je compare-and-set.
- Datoteke: `server/src/modules/bookings/service.js`, `server/src/modules/memberships/service.js`
- Test: integrity/lifecycle suite u `npm run test:server` 95/95
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: namjerni suspend-vs-book race na Atlasu nije posebno mjeren.


### M-19 — Nedostaju indeksi i postoje neograničeni upiti

- Ozbiljnost: **MEDIUM** za rast podataka
- Lokacija: `Booking` nema vodeći indeks za `userId` ni `staffId`; `Membership.find({ userId })`; `TenantUser.find({ userId })`; `customers/service.js` učitava sve CUSTOMER linkove bez limita prije `$in`
- Rezultat: **ANALIZA KODA**. Spori upiti na produkcijskom volumenu **nisu izmjereni**. `connectDb` ne postavlja `maxPoolSize`; Mongoose zadano dopušta do 100 konekcija po procesu.
- Preporuka: dodati indekse koji odgovaraju čestim filterima; ograničiti sken linkova kupaca; postaviti pool prema Atlas limitu.
- Status: čeka popravak
- Remediation status: **PARTIALLY FIXED**
- Što je promijenjeno: indeksi za Booking userId/staffId, Membership userId, TenantUser userId; `maxPoolSize` 20; platform liste paginirane.
- Datoteke: modeli, `server/src/config/db.js`, customers service
- Test: limits/security/server suite
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: `listCustomers` i dalje učitava do 2000 CUSTOMER linkova prije limita odgovora.


### M-20 — Potvrda promjene e-pošte izdaje novi JWT

- Ozbiljnost: **MEDIUM**
- Lokacija: `server/src/modules/auth/service.js` `confirmEmailChange` vraća `signAccessToken(user)`
- Kako nastaje: token iz maila je dovoljan za novu sesiju. Ako token procuri preko analitike (H-01) ili ukradenog JWT-a koji pokrene promjenu (M-02), potvrda može dati pristup računu.
- Rezultat: **ANALIZA KODA**. Živi tok potvrde s procurjelim tokenom **nije izvršen**.
- Preporuka: potvrda ne smije sama izdavati sesiju, ili token ne smije završiti u analytics/GA.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: potvrda e-pošte više ne izdaje JWT.
- Datoteke: `server/src/modules/auth/service.js`
- Test: `server/test/remediation-security.test.js`
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: token u mailu i dalje mijenja adresu; zaštita ovisi o tajnosti maila i H-01 sanitizaciji.


### M-21 — Upload videa učitava cijeli file u memoriju

- Ozbiljnost: **MEDIUM**
- Lokacija: `server/src/modules/online/service.js` `readUploadBuffer` radi `readFile` nakon disk uploada do 100 MB
- Rezultat: **ANALIZA KODA**. Istodobni veliki uploadi i RAM **nisu mjereni**. Klijentski `ONLINE_ENABLED` je `false`, ali API ruta postoji.
- Preporuka: streamati file umjesto učitavanja cijelog buffera.
- Status: čeka popravak
- Remediation status: **PARTIALLY FIXED**
- Što je promijenjeno: Cloudinary upload s diska ide preko `uploadFileToCloudinary(file.path)` umjesto obaveznog cijelog buffera.
- Datoteke: `server/src/modules/online/service.js`
- Test: postojeći upload/security testovi; veliki concurrent upload RAM nije mjeren
- Rezultat: kod više ne mora učitati cijeli file kad postoji path. Fallback `readUploadBuffer` ostaje.
- Preostali rizik: RAM pri istodobnim 100 MB uploadima nije izmjeren; online UI je i dalje iza zastavice.


### M-22 — Vanjski video URL nakon otključavanja nije vezan uz članstvo

- Ozbiljnost: **MEDIUM**
- Lokacija: `server/src/modules/online/service.js` `memberFacingVideoUrl` prepisuje samo lokalne `/uploads/.../video/` putanje; ostali URL-ovi, uključujući Cloudinary, vraćaju se kako jesu
- Rezultat: **ANALIZA KODA**. Dohvat Cloudinary URL-a bez članstva **nije izvršen**. Online UI je trenutno isključen zastavicom.
- Preporuka: i vanjske video URL-ove servirati samo kroz kratkotrajni, provjereni pristup.
- Status: čeka popravak
- Remediation status: **PARTIALLY FIXED**
- Što je promijenjeno: članski playable URL je potpisani `/media?m=`; katalog ne vraća Cloudinary URL.
- Datoteke: `server/src/modules/online/service.js`
- Test: isolation play/media; code review stream redirect
- Rezultat: neautorizirani tenant B play/media odbijen. Stream nakon autorizacije i dalje može 302 na HTTPS Cloudinary URL.
- Preostali rizik: član koji je već dobio pristup može ponovno koristiti redirectani vanjski URL dok je taj URL valjan.


### M-23 — Platformski popisi korisnika, studija i naplate nemaju limit

- Ozbiljnost: **MEDIUM** za rast podataka
- Lokacija: `server/src/utils/analytics.js` (`User.find({})`, `Tenant.find({})` bez `.limit`); `server/src/utils/billing.js` `listPlatformBilling`; klijent `PlatformUsersPage.jsx`, `PlatformStudiosPage.jsx`, `PlatformBillingPage.jsx`; polling `analyticsApi.js` `refetchInterval` 20–45 s
- Rezultat: **ANALIZA KODA**. Memorija i vrijeme tih ekrana **nisu mjereni**. Studijske liste imaju serverske limite.
- Preporuka: paginacija i limit na API-ju; klijent ne smije crtati cijeli skup.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: platform users/studios/billing imaju page/limit, max 100, `limit=1000` → 400; klijent šalje q i paginaciju.
- Datoteke: `server/src/utils/analytics.js`, `server/src/utils/billing.js`, `server/src/modules/analytics/schema.js`, platform UI
- Test: `server/test/remediation-integrity.test.js`
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: billing summary i dalje učitava billing polja svih tenanta na serveru radi zbroja, iako je odgovor paginiran. Sort je fiksan na serveru, klijent ne šalje proizvoljan sort.


### M-24 — Odjava ne poništava Web Push pretplatu

- Ozbiljnost: **MEDIUM**
- Lokacija: `client/src/lib/clearSession.js` ne zove `disableWebPush`; `client/src/lib/push.js` ima tu funkciju
- Kako nastaje: token se briše, ali preglednik može zadržati push pretplatu prethodnog korisnika.
- Rezultat: **ANALIZA KODA**. Isporuka obavijesti nakon odjave **nije izvršena**.
- Preporuka: pri odjavi pozvati `disableWebPush` prije brisanja sesije.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: odjava zove `disableWebPush` prije brisanja tokena; tuđi endpoint ostaje 409.
- Datoteke: `client/src/lib/clearSession.js`, `client/src/lib/push.js`, `server/src/modules/push/service.js`
- Test: `client/test/frontend-remediation.test.js`, postojeći push hijack test
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: stvarna isporuka push poruke nakon odjave nije izvršena na uređaju. Prijava drugim računom na istom uređaju oslanja se na unsubscribe pri odjavi.


### M-16 — Prijava pod 10 istodobnih korisnika je spora; većina zahtjeva je 429

- Ozbiljnost: **MEDIUM**
- Rezultat: **IZVRŠENO**. Login k6: 309 zahtjeva, 94,17% označeno kao failed jer je k6 429 tretira kao fail. Check `login 200 or 429` prošao je 309/309. Uspješni odgovori: avg 3,48 s, p95 3,84 s. Limiter prijave je 20 / 15 min po IP-u. bcrypt cost 12 objašnjava dio latencije; točno mjerenje nije odvojeno.
- Status: čeka popravak
- Remediation status: **PARTIALLY FIXED**
- Što je promijenjeno: limiter prijave nije oslabljen. Forgot-password više ne zaključava prijavu.
- Datoteke: auth limiteri
- Test: k6 login
- Rezultat: idle 1 VU, 6 prijava, p95 1,35 s, 0% fail. Nakon 500 VU i booking storma 10 VU login imao je p95 12,8 s. 429 i dalje očekivan iznad 20/15 min.
- Preostali rizik: bcrypt cost 12 ostaje namjerno spor; 10 istodobnih prijava na umornom procesu nije udobno.


### L-01 — JWT u localStorage

- Ozbiljnost: **LOW**
- Lokacija: web `bookingspace.token`
- XSS bi mogao ukrasti token. Nema refresh tokena; istek zadano 24 h.
- Dokaz: ANALIZA KODA
- Status: čeka popravak
- Remediation status: **NOT FIXED**
- Što je promijenjeno: JWT ostaje u localStorage; dodan HS256 pin i kraći default nije mijenjan na cookie.
- Datoteke: web token storage
- Test: nije migrirano
- Rezultat: arhitektura nije mijenjana, 1. siječnja 2027.
- Preostali rizik: XSS može ukrasti token. Cookie migracija je produktna/arhitekturna odluka.


### L-02 — Staff privremena lozinka koristi bcrypt 10, ostalo 12

- Lokacija: `server/src/modules/staff/service.js`
- Dokaz: ANALIZA KODA
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: staff privremena lozinka koristi bcrypt 12.
- Datoteke: `server/src/modules/staff/service.js`
- Test: server suite 95/95
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: nema.


### L-03 — Media token ne provjerava `tokenVersion` ni `deletedAt`

- Lokacija: `server/src/utils/mediaToken.js`, `streamWorkoutMedia`
- Token traje 20 min; stream i dalje provjerava članstvo/osoblje. Klijentski `ONLINE_ENABLED` je `false`, ali API ruta je živa.
- Dokaz: ANALIZA KODA
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: media token nosi verziju; stream odbija deletedAt i zastarjeli tokenVersion.
- Datoteke: `server/src/utils/mediaToken.js`, `server/src/modules/online/service.js`
- Test: security suite
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: vidi M-22 za Cloudinary redirect.


### L-04 — Poruka za Google-only račun otkriva da račun postoji

- Lokacija: `loginUser`, kod `GOOGLE_ONLY`
- Dokaz: ANALIZA KODA. Nepostojeći email vraća generičku poruku; to je **IZVRŠENO** (401 `Invalid email or password`).
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: Google-only prijava lozinkom vraća generički `INVALID_CREDENTIALS`.
- Datoteke: `server/src/modules/auth/service.js`
- Test: `server/test/remediation-security.test.js`
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: timing razlike nisu posebno mjerene.


### L-05 — Produkcijski odgovor nema `Permissions-Policy`

- Rezultat: **IZVRŠENO** na `GET /api/health`. Prisutni: HSTS, CSP, nosniff, SAMEORIGIN, no-referrer, COOP, CORP. `Permissions-Policy` nedostaje.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: API šalje `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- Datoteke: `server/src/app.js`
- Test: izolirani API 4012 header probe
- Rezultat: header prisutan lokalno. Produkcija nije deployana.
- Preostali rizik: produkcijski odgovor ostaje star dok se ne deploya.


### L-06 — Nema ESLint/Prettier; root audit ne radi

- Dokaz: IZVRŠENO (nema configa; root audit `ENOLOCK`)
- Status: čeka popravak
- Remediation status: **NOT FIXED**
- Što je promijenjeno: nije dodan ESLint/Prettier ni root lockfile.
- Datoteke: nema
- Test: root `npm audit` i dalje ENOLOCK
- Rezultat: nije uvedeno, 1. siječnja 2027.
- Preostali rizik: nema lint gatea; root audit ne radi.


### L-07 — React Doctor i kalendar

- Rezultat: **IZVRŠENO**. React Doctor score 53/100, 105 nalaza, 3 errora. Pročitano: `CalendarPage.jsx` zove `setCursor` unutar updatera `setFocusDay`; `CancelWindowSelect.jsx` piše `minutesRef.current` tijekom rendera. To su stabilnosni/React rizici, ne potvrđeni padovi u pregledniku.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: Calendar više ne zove `setCursor` unutar updatera `setFocusDay`; `minutesRef` se piše u `useEffect`.
- Datoteke: `client/src/pages/owner/CalendarPage.jsx`, `client/src/pages/owner/CancelWindowSelect.jsx`
- Test: client suite 51/51; React Doctor nije ponovno pokrenut
- Rezultat: kod pregledan, 1. siječnja 2027.
- Preostali rizik: puni React Doctor score nije ponovljen.


### L-09 — JWT verify ne pinna algoritam

- Ozbiljnost: **LOW**
- Lokacija: `server/src/utils/jwt.js` `jwt.verify(token, secret)` bez `algorithms: ['HS256']`
- Rezultat: **IZVRŠENO** lokalno, s testnim tajnim ključem koji nije produkcijski. Token potpisan HS384 prihvaćen je bez pinna; s `algorithms: ['HS256']` odbijen je. `alg: none` nije ponovno testiran u ovoj dopuni.
- Preporuka: pinati `HS256` pri potpisu i provjeri.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: JWT sign/verify pinaju HS256.
- Datoteke: `server/src/utils/jwt.js`
- Test: `server/test/remediation-security.test.js` odbija HS384
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: nema.


### L-10 — Generator tajne može upisati istek 7d

- Ozbiljnost: **LOW**
- Lokacija: `server/src/utils/generateJwtSecret.js` dodaje `JWT_EXPIRES_IN=7d` ako ključ nedostaje; `render.yaml` postavlja `24h`; zadani fallback u `env.js` je `24h`
- Rezultat: **ANALIZA KODA**. Produkcijska vrijednost nije čitana.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: generator upisuje `JWT_EXPIRES_IN=24h` ako ključ nedostaje.
- Datoteke: `server/src/utils/generateJwtSecret.js`
- Test: analiza koda + postojeći env fallback 24h
- Rezultat: kod ažuriran, 1. siječnja 2027. Produkcijska vrijednost nije čitana.
- Preostali rizik: postojeći .env nije prepisan.


### L-11 — `PATCH /api/auth/me` nema rate limiter

- Ozbiljnost: **LOW**
- Lokacija: `server/src/modules/auth/routes.js`
- Rezultat: **ANALIZA KODA**
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: `PATCH /api/auth/me` koristi auth rate limiter.
- Datoteke: `server/src/modules/auth/routes.js`
- Test: security/server suite
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: limiter je i dalje in-memory (M-15).


### L-12 — Setup preview blob URL ostaje nakon napuštanja stranice

- Ozbiljnost: **LOW**
- Lokacija: `client/src/pages/owner/SetupPage.jsx` `heroPreview` / `logoPreview`; `revokeObjectURL` samo pri zamjeni datoteke
- Rezultat: **ANALIZA KODA**. Heap frontenda **nije mjeren**.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: setup revokea blob preview URL-ove pri unmountu i zamjeni.
- Datoteke: `client/src/pages/owner/SetupPage.jsx`
- Test: `client/test/frontend-remediation.test.js`; javna navigacija heap nije rasla
- Rezultat: source test prošao, 1. siječnja 2027.
- Preostali rizik: setup flow heap na dugom uređivanju nije posebno snapshotiran.


### L-13 — Google GIS listeneri i callback mogu ostati nakon unmounta

- Ozbiljnost: **LOW**
- Lokacija: `client/src/components/GoogleAuthButton.jsx`
- Rezultat: **ANALIZA KODA**. Ako GIS skripta već postoji, `load`/`error` listeneri se dodaju i ne uklanjaju. Google callback i dalje zove `setBusy` nakon što cleanup postavi `cancelled`.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: GIS load listeneri i abort na unmount; cancelled guard.
- Datoteke: `client/src/components/GoogleAuthButton.jsx`
- Test: `client/test/frontend-remediation.test.js`
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: Google GIS runtime nije instrumentiran na uređaju.


### L-14 — Mobilni HTTP nema timeout ni AbortController

- Ozbiljnost: **LOW**
- Lokacija: `mobile/src/api/http.js` `fetch` bez timeouta; više studio/member ekrana radi `setState` nakon async loada bez unmount guarda
- Rezultat: **ANALIZA KODA**. Vješanje zahtjeva **nije simulirano** na uređaju.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: mobilni fetch ima 20 s AbortController timeout.
- Datoteke: `mobile/src/api/http.js`
- Test: `mobile/test/http-timeout.test.js`
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: nije svaki mobilni ekran dobio unmount guard za setState; timeout sprječava vječno visenje zahtjeva.


### L-15 — Dio mobilnih formi ima samo placeholder, bez `accessibilityLabel`

- Ozbiljnost: **LOW**
- Lokacija: `MemberSettingsScreen.tsx`, `StudioContactFields.tsx`, `StudioMembersScreen.tsx`, `StudioSettingsScreen.tsx`
- Rezultat: **ANALIZA KODA**. Čitač zaslona **nije pokrenut**.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: mobilna polja imaju `accessibilityLabel`.
- Datoteke: MemberSettings, StudioContactFields, StudioMembers, StudioSettings
- Test: code review + mobile tsc
- Rezultat: labele prisutne, 1. siječnja 2027.
- Preostali rizik: čitač zaslona nije pokrenut na uređaju.


### L-16 — Service worker zapis u cache nije vezan uz `waitUntil`

- Ozbiljnost: **LOW**
- Lokacija: `client/public/sw.js`
- Rezultat: **ANALIZA KODA**. Gubitak cache zapisa **nije reproduciran**.
- Status: čeka popravak
- Remediation status: **FIXED**
- Što je promijenjeno: service worker cache put vezan uz `event.waitUntil`.
- Datoteke: `client/public/sw.js`
- Test: `client/test/frontend-remediation.test.js`
- Rezultat: prošlo, 1. siječnja 2027.
- Preostali rizik: gubitak cachea u pregledniku nije reproduciran runtimeom.


### L-08 — Lokalna prijava prikazuje demo e-pošte

- Lokacija: `LoginPage.jsx`, samo `IS_DEV`
- Rezultat: **IZVRŠENO**. Localhost prikazuje demo adrese. Produkcijski HTML `/login` nije sadržavao te nizove. Lozinka se ne ispisuje na stranici.
- Status: čeka popravak (samo ako se isti bundle ikad servira kao development)
- Remediation status: **NOT FIXED**
- Što je promijenjeno: demo e-pošte ostaju samo uz `IS_DEV`.
- Datoteke: `client/src/pages/public/LoginPage.jsx`
- Test: produkcijski preview i dalje može pokazati demo ako je bundle development; lokalni 5173 nije restartan
- Rezultat: namjerno development ponašanje, 1. siječnja 2027.
- Preostali rizik: ako se development bundle ikad servira javno, demo adrese bi bile vidljive.


### I-01 — Što je prošlo

- Tenant izolacija A↔B: 44 security testa, plus dodatna proba owner B → memberships/PATCH tenant A = 403.
- Član ne može listati rezervacije tuđeg tenanta: 403.
- NoSQL objekt u emailu prijave: 400 `VALIDATION_ERROR` (na 4013; na 4012 prvi pokušaj bio je 429 zbog prethodnog login flooda).
- CORS: strani origin nema `Access-Control-Allow-Origin`; `http://localhost:5173` ima.
- Upload bajtova koji nisu slika: 400 `UNSUPPORTED_MEDIA`.
- Neispravan JSON: 400, bez stacka.
- Path traversal: sirovi zahtjev na 4012 vratio je 404. `fetch` koji normalizira `..` može dobiti SPA 200; to nije čitanje izvornog koda.
- Konkurentne rezervacije u postojećim testovima nisu prekoračile kapacitet.
- Nakon opterećenja RSS se vratio s ~281 MB na 98,7 MB nakon 20 s mirovanja. To nije dokaz odsutnosti curenja pod dugim radom, ali u ovom uzorku nema rasta koji ostaje nakon mirovanja.

---

## 4. Opterećenje i memorija

Okruženje: Windows, izolirani Node API, MongoMemoryServer, k6. Rate limit uključen. Prvi prolaz djelomično se preklapao s mobile-load i prvim e2e pokušajem, pa latencije mogu biti više nego na mirnom stroju. Kasniji soak rađen je nakon toga.

Javni mix, 15 s, prvi prolaz. p50 = k6 `med`. p99 u ovom prolazu nije izvezen.

| VU | Zahtjevi | req/s | avg ms | p50 ms | p95 ms | max | fail | RSS nakon MB | CPU procesa |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| prije | | | | | | | | 110,1 | 6,09 |
| 10 | 3468 | 229,8 | 9,83 | 6,07 | 29,31 | 101 ms | 0% | 215,8 | 20,20 |
| 50 | 6906 | 454,3 | 75,9 | 55,74 | 172,44 | 289 ms | 0% | 300,8 | 36,23 |
| 100 | 8328 | 541,7 | 149,29 | 108,68 | 320,25 | 508 ms | 0% | 317,6 | 52,45 |
| 250 | 7800 | 489,4 | 466,34 | 379,02 | 1030 | 1,51 s | 0% | 346,7 | 69,80 |
| 500 | 10998 | 659,2 | 696,71 | 451,24 | 2100 | 2,6 s | 22,84% | 396,4 | 88,83 |

Članski mix, 15 s:

| VU | Zahtjevi | req/s | avg ms | p50 ms | p95 ms | fail | RSS MB |
|---|---:|---:|---:|---:|---:|---:|---:|
| 10 | 3429 | 227,0 | 10,32 | 8,2 | 25,34 | 0% | 393,0 |
| 50 | 4743 | 310,5 | 126,41 | 123,26 | 181,57 | 0% | 387,4 |
| 100 | 4788 | 304,7 | 290,46 | 278,78 | 455,89 | 0% | 394,9 |

Prijava 10 VU / 10 s: 309 zahtjeva, 30,7 req/s, medijan 2,01 ms (uglavnom 429), p95 3,06 s, 291/309 k6 fail zbog 429. RSS nakon prijave 108,7 MB.

Kasniji soak, 20 VU, 10 s, p99 uključen:

| Krug | req | req/s | p95 ms | p99 ms | fail | RSS MB |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 4194 | 414,5 | 46,67 | 95,45 | 0% | 253,4 |
| 2 | 4626 | 457,5 | 30,81 | 52,66 | 0% | 288,4 |
| 3 | 4527 | 447,8 | 35,57 | 54,16 | 0% | 281,4 |
| idle 8 s | | | | | | 281,4 |
| idle 20 s | | | | | | 98,7 |

mobile-load harness (memorijski API, nije k6 10–500):

| Scenarij | n | p95 ms | p99 ms | napomena |
|---|---:|---:|---:|---|
| guest-browse | 100 | 771,7 | 789,9 | |
| availability | 60 | 377,6 | 382,6 | |
| bookings-race | 20 | 603,6 | 607,2 | 12/20 uspješnih uz kapacitet 12 |
| owner-tools | 45 | 733,2 | 745,7 | |
| chaos-mix | 120 | 1246,7 | 1261,2 | |

Nije izmjeren: Mongo CPU, broj konekcija, k6 kreiranje/otkazivanje rezervacija na razinama 10–500.

---

## 5. Baza, stabilnost i infrastruktura

- Sheme koriste Zod na ulazu. Query parser je `simple`, što smanjuje NoSQL operatore u queryju. Login s objektom odbijen je validacijom.
- Liste imaju limite (npr. moje rezervacije max 100, tenant rezervacije max 500). Discover učitava do 200 tenanta pa reže.
- `withTransaction` tiho radi bez transakcije kad Mongo ne podržava transakcije.
- `server/test/booking-overlap-race.test.js` šalje rezervacije redom, ne istodobno. Naziv testa ne pokriva konkurentni overlap. Konkurentni capacity testovi su u `test:limits` i `test:mobile-load`.
- Provjera zauzetosti trenera (`assertStaffFreeAfterCreate`) baca grešku ako vidi bilo koji drugi preklapajući termin. Dva istodobna inserta mogu oba pasti i ostaviti prazan termin. To **nije reproducirano**.
- Pad MongoDB-a: **IZVRŠENO**. Health ostaje 200; DB rute 500 nakon ~10 s; klijent dobiva `Internal server error` bez stacka. Proces nije pao tijekom probe.
- Produkcijska zaglavlja: **IZVRŠENO**, vidi L-05. Health body `{"ok":true,"sentry":true}`. Prvi health poziv trajao je oko 47 s (hladni start).
- `render.yaml`: health `/api/health`, `JWT_EXPIRES_IN=24h`, tajne `sync: false`. Vrijednosti na Renderu nisu čitane.
- Backup workflow postoji, ali job se izvršava samo ako je `BACKUP_JOB_ENABLED=true`. Je li uključen i je li restore vježban: **NIJE IZVRŠENO**.
- Cloudflare: **NIJE IZVRŠENO**.
- Produkcijski discover: **IZVRŠENO**, `total: 0`, `source: live`. Uzrok nije dijagnosticiran do kraja. Upit ne filtrira `discoverVisibility`; prazan popis znači da produkcija nije vratila aktivne, neisključene tenante.
- Lokalni Otkrij na 5173 prikazao je 7 poslovanja s lokalnog Atlasa. To su lokalni podaci, ne produkcija.

---

## 6. Frontend, mobilna, pristupačnost

- Lokalna početna učitava se, `lang=hr`, canonical, meta description, jedan H1. Prazna prijava označava polja kao neispravna.
- Registracija na localhostu prikazuje izbor korisnik/pružatelj. E2e selektor je zastario.
- Viewport 390×844: početna i Otkrij bez horizontalnog overflowa (`scrollWidth` nije veći od širine). Otkrij je prvo pokazao učitavanje, zatim 7 mjesta.
- Tipkovnica: Tab pomiče fokus na prijavi. Potpuni keyboard audit modala nije rađen.
- Konzola preglednika nije sustavno snimljena.
- Mobilni unit testovi prolaze; TypeScript ne. Maestro nije pokrenut. Dugotrajno korištenje Expo aplikacije nije mjereno.
- SEO: lokalna početna ima osnovne meta oznake; privatne rute dobivaju `X-Robots-Tag` kad API servira SPA.
- WebSocket, socket.io i EventSource nisu implementirani u klijentu, mobilnoj aplikaciji ni serveru. To je pregled koda, ne runtime mjerenje.
- Native push nije u upotrebi: `mobile/src/api/push.js` postoji, ali nijedan ekran ga ne zove; `expo-notifications` nije u `mobile/package.json`.
- `enableWebPush` u `client/src/lib/push.js` zove `reg.pushManager.subscribe` i kad `registerPushServiceWorker()` vrati `null` (DEV ili nepodržano). To je **ANALIZA KODA**.
- Heap snapshot frontenda i Expo aplikacije nije rađen. Nalazi L-12 do L-16 i M-23/M-24 su analiza koda, ne izmjereni memory leak.

---

## 7. Preostali rizici

- Nema potvrde da produkcijski unique indeksi postoje.
- Race na Atlas replica setu nije ponovljen.
- Dvostruki refund pri otkazivanju, rezervacija neograničene članarine nakon suspenda i dvostruki pad trainerske provjere nisu reproducirani; ostaju rizici iz koda.
- XSS preko `mapsUrl` nije kliknut u pregledniku.
- Tokeni u analyticsu nisu potvrđeni čitanjem produkcijskih redaka.
- Jedan proces na ovom laptopu nije kapacitet produkcije; 500 VU je ipak pokazao odbijanje veza.
- In-memory limiter ne vrijedi jednako na više instanci.
- Backup i restore nisu dokazani ovom revizijom.
- Prolazni testovi ne dokazuju da nema drugih IDOR rupa izvan pokrivenih ruta. Nisu pokriveni: međutenantno `DELETE /api/services/:serviceId`, liste staff/customers/payments, tenant analitika kao tuđi vlasnik, online play/media između tenanata.
- `GET /api/tenants/:tenantId/customers/:userId` prihvaća i neaktivni `TenantUser` link; to je unutar istog tenanta, nije testirano kao curenje.
- Analytics `optionalUser` ne odbija `deletedAt`, ali odbija zastarjeli `tokenVersion`.
- Lokalne slike pod `/uploads/<tenantId>/...` čitljive su ako je nasumični URL poznat. Video putanje nisu u statičkom servisu.
- Discover trenutno ne filtrira `discoverVisibility`; lifecycle test očekuje da je `private` poslovanje na popisu. To je ponašanje koda, ne potvrđeni curenje tuđih podataka.
- Klijentski i mobilni leakovi nisu mjereni heapom. Kod pokazuje nepovučene blob URL-ove, GIS listenere, push pretplatu nakon odjave i neograničene platform liste.

---

## 8. Preporuke prije javnog lansiranja

1. Ukloniti tokene iz analytics i GA pathova.
2. Serverski ograničiti `mapsUrl` na HTTPS.
3. Zabraniti API rezervaciju kad je vidljivost `public_contact`, ako je to poslovno pravilo.
4. Spriječiti duple ACTIVE članarine i suziti vezanje korisnika po ObjectId.
5. Odvojiti forgot-password od lockouta prijave; tražiti lozinku za promjenu e-pošte; uvesti potvrdu e-pošte ako je račun vezan uz tuđu adresu.
6. Health/readiness mora odražavati MongoDB.
7. Nadograditi Mongoose na verziju koja zatvara GHSA-5cx5-32j5-vrmm, bez masovnog `audit fix --force`.
8. Potvrditi produkcijske indekse i backup restore.
9. Uključiti CI za ovu granu i popraviti e2e registracije.
10. Staging load test, uključujući istodobne rezervacije na replica setu, prije šireg prometa.
11. Ne tretirati ovu reviziju kao potvrdu da je sustav siguran.

---

## 9. Predloženi redoslijed popravaka (faza 2, još nije započeta)

1. H-01 tokeni u analitici  
2. H-02 `mapsUrl` sheme  
3. M-06 `public_contact` na API-ju  
4. M-05 duple članarine  
5. M-04 vezanje tuđeg korisnika  
6. M-03 lockout preko forgot-password  
7. M-02 i M-01 e-pošta  
8. M-08 health i Mongo  
9. M-09 Mongoose  
10. M-10/M-11/M-17/M-18/M-19 rezervacije, članarine, otkazivanje i indeksi  
11. H-03 kapacitet, nakon staging mjerenja  
12. Ostalo: bundle, CI, e2e, mobilni tsc, zaglavlja  

Za svaki popravak treba dodati ili prilagoditi test koji pada prije i prolazi poslije. Velike izmjene ne raditi odjednom. API ugovore mijenjati tek nakon provjere weba i Expo klijenta.


---

## 10. Remediation – Sanacija pronađenih problema

Datum sanacije: 1. siječnja 2027.  
Okruženje: lokalni kod, memorijski MongoDB, izolirani portovi. Produkcija, Atlas podaci, Render, DNS i Cloudflare nisu mijenjani. Korisnički `npm run dev` na 5173/4001 nije restartan.

Sažetak statusa: 30 FIXED, 8 PARTIALLY FIXED, 4 NOT FIXED, 1 NOT VERIFIED. Detalji su uz svaki nalaz. Završni izvještaj: `docs/audits/BLIZARI_REMEDIATION_REPORT.md`.

| Status | Nalazi |
|---|---|
| FIXED | H-01, H-02, M-01, M-02, M-03, M-05, M-06, M-07, M-08, M-09, M-13, M-14, M-17, M-18, M-20, M-23, M-24, L-02, L-03, L-04, L-05, L-07, L-09, L-10, L-11, L-12, L-13, L-14, L-15, L-16 |
| PARTIALLY FIXED | H-03, M-04, M-10, M-12, M-16, M-19, M-21, M-22 |
| NOT FIXED | M-15, L-01, L-06, L-08 |
| NOT VERIFIED | M-11 |

Ponovljeni testovi nakon sanacije, uključujući ponovni prolaz 1. siječnja 2027. poslijepodne:

| Provjera | Rezultat |
|---|---|
| `npm run test:server` | 95/95 |
| `npm run test:client` | 51/51 |
| `npm run test:mobile` | 20/20 |
| `npm run test:security` | 50/50 |
| `npm run test:limits` | 27/27 |
| `npm run test:mobile-load` | 10/10 |
| Playwright e2e na 4011/4174 | 41/41 |
| klijentski build iz e2e | uspješan; glavni JS 750,22 kB |
| Mobilni `tsc --noEmit` | exit 0 |
| ESLint | nije pokrenuto, nema konfiguracije |
| k6 10–250 VU javni mix | 0% neuspjelih |
| k6 500 VU javni mix | 39,48% neuspjelih, nije uspjeh |

Pohrana analytics tokena na produkciji nije čišćena. Predloženi operatorski postupak: na staging kopiji pronaći `usageevents` pathove koji sadrže `token=`, `access_token=` ili slično, redigirati ih na pathname, zatim ponoviti na produkciji u održavanju. Ne ispisivati same tokene.

M-08, L-05 i `render.yaml` health putanja vrijede tek nakon deploya. Korisnički lokalni API na 4001 nije restartan, pa tamo `/api/ready` može i dalje vraćati 404.
