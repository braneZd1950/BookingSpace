# Blizari — izvještaj o sanaciji

Datum: 1. siječnja 2027.  
Grana: `chore/blizari-modernization`  
Izvor nalaza: `docs/audits/BLIZARI_SECURITY_PERFORMANCE_AUDIT.md`  
Okruženje: lokalni kod, memorijski MongoDB, izolirani portovi. Produkcija, Atlas podaci, Render, DNS i Cloudflare nisu mijenjani. Korisnički `npm run dev` na 5173/4001 nije restartan. Tajne, tokeni, lozinke i hostname Atlas klastera nisu uključeni.

Ovaj izvještaj ne briše povijest izvorne revizije. Status svakog nalaza upisan je i uz izvorni tekst u audit dokumentu.

---

## 1. Brojke statusa

Od 43 nalaza (H-01 do H-03, M-01 do M-24, L-01 do L-16):

| Status | Broj |
|---|---:|
| FIXED | 30 |
| PARTIALLY FIXED | 8 |
| NOT FIXED | 4 |
| NOT VERIFIED | 1 |

**FIXED (30):** H-01, H-02, M-01, M-02, M-03, M-05, M-06, M-07, M-08, M-09, M-13, M-14, M-17, M-18, M-20, M-23, M-24, L-02, L-03, L-04, L-05, L-07, L-09, L-10, L-11, L-12, L-13, L-14, L-15, L-16.

**PARTIALLY FIXED (8):** H-03, M-04, M-10, M-12, M-16, M-19, M-21, M-22.

**NOT FIXED (4):** M-15, L-01, L-06, L-08.

**NOT VERIFIED (1):** M-11.

Nijedan nalaz nije označen kao FIXED bez testa ili, gdje runtime nije bio moguć, bez ciljane provjere koda i navedenog preostalog rizika. Za M-08 i L-05 kod i lokalni test postoje; produkcijski deploy nije rađen.

---

## 2. Što je popravljeno

### Sigurnost

- **H-01.** UsageTracker, GA i server sanitiziraju path. Tokeni s `/nova-lozinka` i `/potvrda-emaila` ne ulaze u analitiku. Stranice odmah skidaju token iz adresne trake. Mail logovi redigiraju tijelo.
- **H-02.** Backend prima samo HTTPS `mapsUrl`. `javascript:`, `data:`, `vbscript:`, `file:`, `http:` i neispravni URL-ovi vraćaju 400. Javni profil skida već spremljene nesigurne vrijednosti.
- **M-04 (djelomično).** Vezanje po ObjectId radi samo ako već postoji TenantUser veza. Inače 404, bez e-pošte. Poziv postojećeg računa putem e-pošte i dalje veže člana, jer je to postojeći studijski tok. Nova privola nije uvedena jer poslovno pravilo nije odlučeno.
- **M-06.** Član ne može sam rezervirati kad je `discoverVisibility=public_contact` (`BOOKING_CONTACT_ONLY`). Osoblje i dalje može upisati termin za povezanog člana.
- **M-07.** Javni profil, discover, availability, occupancy, online katalog/play/media i nove rezervacije traže aktivan tenant. Otkaz postojeće rezervacije ostaje moguć. Vlasnik može upravljati neaktivnim poslovanjem radi ponovnog aktiviranja.
- **Multi-tenant.** Dodani testovi za DELETE usluge, liste staff/customers/payments, tenant analitiku tuđeg vlasnika i online play/media između tenanata. Studio A ne čita, ne mijenja i ne briše podatke Studija B. Klijentski `tenantId` ne nadjačava članstvo.

### Autentifikacija i računi

- **M-01.** Registracija šalje potvrdu e-pošte. Novi nepotvrđeni račun ne može otvoriti poslovanje ni rezervirati (`EMAIL_NOT_VERIFIED`). Stari računi bez pending tokena ostaju uporabljivi.
- **M-02.** Promjena e-pošte traži trenutnu lozinku. Adresa se mijenja tek nakon potvrde nove. Potvrda povećava `tokenVersion`.
- **M-03.** Forgot-password ima zaseban brojač od lockouta prijave.
- **M-20.** Potvrda e-pošte više ne izdaje JWT.
- **L-04, L-09, L-10, L-11.** Generička greška za Google-only prijavu, JWT pinan na HS256, generator predlaže 24 h, `PATCH /api/auth/me` ima rate limit.

### Integritet podataka

- **M-05.** Druga ACTIVE članarina vraća 409. Unique partial indeks `{tenantId, userId}` uz `status: ACTIVE`. Concurrent create testiran.
- **M-17.** Otkaz koristi `findOneAndUpdate({ status: CONFIRMED })`.
- **M-18.** Neograničena članarina ponovno potvrđuje ACTIVE prije inserta.
- **M-10 (djelomično).** Replica-set test na memorijskom replica setu: 6 istodobnih zahtjeva za zadnje mjesto, 1×201, 1 CONFIRMED. Dvostruki otkaz: točno jedan 200. Atlas race nije izvršen.

### API i infrastruktura

- **M-08.** `/api/health` ostaje liveness. `/api/ready` pinguje Mongo i vraća 503 `{ ok: false }` ako baza nije dostupna. `render.yaml` pokazuje na `/api/ready`, bez deploya.
- **M-09.** Mongoose 9.13.5. GHSA-5cx5-32j5-vrmm više nije na `npm audit` popisu.
- **M-23.** Platform users/studios/billing imaju page/limit, zadano 50, max 100. `limit=1000` vraća 400.
- **M-15** ostaje NOT FIXED: limiter je i dalje u memoriji jednog procesa.

### Frontend, push i LOW nalazi

- **M-12 (djelomično).** Rute su `React.lazy`. Glavni JS pao je s 3 331,60 kB na 750,22 kB. I dalje je iznad 500 kB.
- **M-13.** CI uključuje ovu granu. Playwright traži „Nastavi kao pružatelj usluga”. UI nije mijenjan zbog zastarjelog testa.
- **M-14.** Mobilni `tsc --noEmit` prolazi.
- **M-24.** Odjava zove `disableWebPush` prije brisanja tokena. Tuđi push endpoint ostaje 409.
- **L-12 do L-16.** Blob preview se revokea, GIS listeneri se abortaju, mobilni fetch ima 20 s timeout, mobilna polja imaju `accessibilityLabel`, service worker cache piše unutar `waitUntil`.
- **L-07.** Calendar više ne zove `setCursor` unutar updatera `setFocusDay`.

---

## 3. Rezultati testova

Svi navedeni prolazi izvršeni su 1. siječnja 2027. na memorijskom MongoDB-u. Mutacije nisu rađene na Atlasu.

| Provjera | Rezultat |
|---|---|
| `npm run test:server` | 95/95, fail 0 |
| `npm run test:client` | 51/51, fail 0 |
| `npm run test:mobile` | 20/20, fail 0 |
| `npm run test:security` | 50/50, fail 0 |
| `npm run test:limits` | 27/27, fail 0 |
| `npm run test:mobile-load` | 10/10, fail 0 |
| Playwright e2e, portovi 4011/4174 | 41/41 |
| Mobilni `tsc --noEmit` | exit 0 |
| Klijentski build (dio e2e) | uspješan |
| ESLint / Prettier | nije pokrenuto, nema konfiguracije |
| Maestro | nije pokrenut; YAML usklađen s UI tekstom |

Novi ili prošireni testovi:

- `server/test/remediation-security.test.js`
- `server/test/remediation-integrity.test.js`
- `server/test/booking-capacity-replset.test.js`
- `server/test/security-tenant-isolation.test.js` (DELETE usluge, staff/customers/payments, analitika, online play/media)
- `client/test/safe-url.test.js`
- `client/test/frontend-remediation.test.js`
- `mobile/test/http-timeout.test.js`
- `client/e2e/remediation-flows.spec.js`
- `client/e2e/auth.spec.js` usklađen sa stvarnim UI tekstom

Playwright remediation tokovi pokrivaju registraciju korisnika, kreiranje poslovanja, prijavu, rezervaciju, otkaz, promjenu članarine, password gate za promjenu e-pošte, stranicu reseta lozinke i izolaciju tuđih customers. Puni token tok reseta i potvrde e-pošte pokriven je server testovima preko `takeLastTestMail()`, ne Playwright mail inboxom.

`NODE_ENV=test` automatski potvrđuje fixture korisnike, osim kad se eksplicitno očisti `emailVerifiedAt`. To drži postojeće testove zelenima. Produkcijski gate dokazuje zaseban remediation test.

mobile-load nakon sanacije:

| Scenarij | n | uspjeh | 5xx | p95 ms |
|---|---:|---:|---:|---:|
| guest-browse | 100 | 100 | 0 | 708,1 |
| availability | 60 | 60 | 0 | 363,4 |
| bookings-race | 20 | 12 | 0 | 599,3 |
| owner-tools | 45 | 45 | 0 | 795,3 |
| chaos-mix | 120 | 120 | 0 | 997,2 |

bookings-race 12/20 je očekivano: kapacitet je 12, ostali zahtjevi padaju bez 5xx.

---

## 4. Usporedba performansi

k6 je ponovljen na izoliranom API-ju `127.0.0.1:4012`, memorijski MongoDB, `NODE_ENV=development`, rate limit uključen. Staging i produkcija nisu opterećivani. CPU postotak procesa nije uzorkovan u ovom prolazu. Mongo CPU nije dostupan iz memorijskog servera; uzorkovani su konekcije i resident memorija.

### Javni mix

| VU | Prije zahtjevi | Prije req/s | Prije p95 | Prije fail | Poslije zahtjevi | Poslije req/s | Poslije p50 | Poslije p95 | Poslije p99 | Poslije fail |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 10 | 3468 | 229,8 | 29,31 | 0% | 3132 | 207,4 | 8,75 | 45,59 | 56,00 | 0% |
| 50 | 6906 | 454,3 | 172,44 | 0% | 10257 | 676,8 | 29,19 | 93,06 | 126,23 | 0% |
| 100 | 8328 | 541,7 | 320,25 | 0% | 10317 | 674,1 | 79,63 | 269,56 | 300,73 | 0% |
| 250 | 7800 | 489,4 | 1030 | 0% | 8880 | 523,9 | 221,98 | 1214,59 | 3045,54 | 0% |
| 500 | 10998 | 659,2 | 2100 | 22,84% | 6543 | 350,6 | 137,64 | 5219,92 | 5402,93 | 39,48% |

Razine 10/50/100/250 ostale su bez neuspjelih zahtjeva. p95 na 50 i 100 VU bio je niži nego u izvornoj reviziji. p95 na 10 i 250 VU bio je viši. To je mjerenje jednog laptopa, ne produkcije.

**500 VU nije uspješan test.** 6543 zahtjeva, 2583 timeouta, 39,48% neuspjelih, 0 zabilježenih 5xx u sažetku neuspjeha kao HTTP grešaka aplikacije. Izvorna revizija imala je 22,84% neuspjelih i veći broj zahtjeva. Ovaj stroj i dalje ne drži 500 istodobnih javnih korisnika. Nakon testa izolirani API ponovno je odgovarao na ready.

### Članski mix, članarine, rezervacije

| Scenarij | VU | Zahtjevi | req/s | p95 ms | fail |
|---|---:|---:|---:|---:|---:|
| member | 10 | 1422 | 93,5 | 107,47 | 0% |
| member | 50 | 1737 | 109,6 | 682,83 | 0% |
| member | 100 | 1884 | 115,9 | 1123,04 | 0% |
| memberships | 10 | 897 | 59,5 | 89,25 | 0% |
| memberships | 50 | 1644 | 107,8 | 450,51 | 0% |
| memberships | 100 | 1604 | 103,6 | 1066,33 | 0% |

Članski k6 nakon sanacije ima niži req/s i viši p95 od izvornog članskog mixa. Usporedba nije 1:1: seed, potvrda e-pošte i skup ruta nisu identični.

Fokusirani jednokratni k6 nakon restarta izoliranog API-ja:

- race 8 VU / 1 iteracija: 1×201 i 7×409; slot FULL, booked=1
- book-once: 8/8 status 201
- cancel-once: 8/8 status 200
- login idle 1 VU: 6 zahtjeva, p95 1,35 s, 0% fail

Prvi mješoviti k6 book/calendar prolazi nisu korišteni kao dokaz uspjeha: booking limiter 60/15 min po korisniku i occupancy limiter 120/15 min po IP-u proizveli su očekivane 429. Login 10 VU odmah nakon 500 VU imao je p95 oko 12,8 s.

Mongo uzorci tijekom k6: najviše 22 konekcije, najviši resident 166 MB. Pool klijenta ograničen je na 20.

---

## 5. Dodatne sigurnosne provjere

| Provjera | Rezultat |
|---|---|
| `npm audit --omit=dev` server | 6 moderate (glob/minimatch/Sentry lanac). Mongoose advisory nije na popisu. |
| `npm audit --omit=dev` client | 0 |
| `npm audit --omit=dev` mobile | 6 (2 high: node-forge, ws), uglavnom Expo tooling. Nije rađen `audit fix --force` ni Expo downgrade. |
| Root `npm audit` | i dalje `ENOLOCK` |
| Semgrep | alat nije instaliran |
| OWASP ZAP | alat nije instaliran |
| Tajne u repou | `.env` je gitignorean; vrijednosti nisu ispisane |
| HTTP zaglavlja na izoliranom API-ju | CSP, HSTS, nosniff, SAMEORIGIN, no-referrer, Permissions-Policy, COOP, CORP |
| CORS | strani origin nema ACAO; lokalni origin e2e dopušten |
| Upload | postojeći testovi odbijaju bajtove koji nisu slika |

ZAP i Semgrep zahtijevaju instalaciju alata. Nisu pokrenuti nad produkcijom.

---

## 6. Preostali rizici

- H-03: jedan Node proces na ovom laptopu i dalje pada na 500 VU.
- M-04: poziv postojećeg korisnika e-poštom i dalje veže račun bez novog koraka privole. Treba odluka vlasnika proizvoda.
- M-10: replica-set dokaz je memorijski, ne Atlas.
- M-11: produkcijski indeksi nisu čitani. Operator treba `npm --prefix server run db:sync-indexes` na stagingu/produkciji.
- M-12: glavni paket i export chunk i dalje prelaze 500 kB.
- M-15: in-memory limiter ne vrijedi jednako na više instanci.
- M-16: prijava ostaje namjerno spora zbog bcrypt cost 12 i limitera.
- M-19: `listCustomers` i dalje učitava do 2000 CUSTOMER linkova prije limita odgovora.
- M-21: Cloudinary fallback i dalje može učitati buffer; RAM velikih uploada nije mjeren.
- M-22: autorizirani stream i dalje može 302 na Cloudinary URL.
- L-01: JWT ostaje u `localStorage`. Cookie migracija je arhitekturna odluka.
- L-06: nema ESLint/Prettier ni root lockfilea.
- L-08: demo e-pošte ostaju na lokalnoj DEV prijavi.
- Produkcijski analytics reci s tokenom nisu očišćeni.
- `/api/ready`, Permissions-Policy i `render.yaml` vrijede na produkciji tek nakon deploya.
- Lokalni API na 4001 nije restartan, pa tamo novi readiness može biti 404.
- Heap Expo dugih sesija, otvaranja modala i setup toka nije izmjeren. Javna navigacija na previewu nakon GC nije pokazala rast u jednom uzorku; to nije dokaz da leakova nema.
- Push isporuka nakon odjave nije izvršena na uređaju.
- Maestro nije pokrenut.
- Backup restore drill nije ponovljen.
- Discover i dalje može listati `private` poslovanje, kako očekuje postojeći lifecycle test. To nije potvrđeno curenje tuđih podataka.

---

## 7. Preporuke prije javnog lansiranja

1. Deployati API s `/api/ready` i ažurirati Render health check. Bez toga produkcija ostaje na starom healthu.
2. Na stagingu i produkciji pokrenuti `db:sync-indexes` i potvrditi unique partial indeks ACTIVE članarina.
3. Očistiti postojeće analytics pathove s tokenima, prvo na kopiji, bez ispisa tokena.
4. Odlučiti treba li poziv postojećeg člana e-poštom dodatnu privolu.
5. Izmjeriti 10–500 VU na stagingu sličnom produkciji. 500 VU na ovom laptopu nije kapacitet lansiranja.
6. Uvesti shared rate-limit store prije više instanci.
7. Potvrditi backup restore.
8. Instalirati i pokrenuti Semgrep i OWASP ZAP baseline na stagingu, ne na produkciji.
9. Pokrenuti Maestro na uređaju ili emulatoru.
10. Ne tretirati ovu sanaciju kao potvrdu da je sustav spreman za javni promet bez gornjih operatorskih koraka.

Promjene nisu commitane, pushane ni deployane.
