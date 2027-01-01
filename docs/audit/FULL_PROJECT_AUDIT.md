# Blizari — Full Project Audit (FAZA 1)

**Datum:** 2026-12-12  
**Opseg:** read-only analiza repozitorija (bez izmjene aplikacijskog koda u ovoj fazi)  
**Okruženje analize:** lokalni clone · Node `v22.13.1` · npm `11.21.3`  
**Produkcija (referenca):** `https://bookingspaceapp.onrender.com` (zatvoreni pilot)

Ovaj dokument je ulaz u modernizaciju. **FAZA 2+ (dependency update, security fixes, DB, DevOps) ne počinje dok se plan ne odobri.**

---

## 1. Executive summary

Blizari je **modularni monolit** (web SPA + Express API + Expo mobile) s **multi-tenant** modelom (`tenantId` + `TenantUser`). Pilot funkcionalnost (auth, rezervacije, članarine, studio stranica, analitika, CI) je u kodu i pokrivena testovima izolacije.

**Najvažniji nalazi**

| Prioritet | Nalaz |
| --- | --- |
| CRITICAL | `mongoose` 8.x vuče ranjivi MongoDB Node driver (npm audit: **2 critical** advisoryja u `server`) |
| HIGH | Nekorišteni `socket.io` vuče ranjivi `ws` (DoS) — kandidat za uklanjanje |
| HIGH | Platform `ADMIN` ima cross-tenant pristup **bez audit traga** |
| HIGH | Login rate-limit samo po IP (nema per-email lockout) |
| HIGH | Backup B skripte gotove; crypto self-test OK; **Atlas** restore drill još čeka staging |
| MEDIUM | Web JWT u `localStorage` (XSS → krađa sesije); namjerni tradeoff |
| MEDIUM | Nema staging okruženja; jedan Render web servis |
| INFORMATIONAL | Client/server su **JavaScript**, ne TypeScript (TS uglavnom u mobile) |

**Verdict za produkciju (zatvoreni pilot):** pogodan za **1–2 partnera** uz strogu env disciplinu i Cloudinary. **Nije** spreman za široki javni launch dok se ne riješe CRITICAL dependency audit, ADMIN audit, per-email brute-force i vanjski backup/DR.

---

## 2. Trenutačna arhitektura

```text
                    ┌─────────────────────────────┐
                    │  Render (jedan web service) │
                    │  SPA static + Express API   │
                    └─────────────┬───────────────┘
                                  │
         ┌────────────────────────┼────────────────────────┐
         ▼                        ▼                        ▼
   Vite React SPA           Express modules          MongoDB Atlas
   RTK Query / RR7          JWT Bearer auth          shared DB + tenantId
         │                        │
         │                        ▼
         │                  Cloudinary / SMTP / VAPID
         ▼
   Expo mobile (SecureStore JWT) ──► isti /api
```

| Sloj | Put | Stack (stvarno u repo) |
| --- | --- | --- |
| Root orchestrator | `/` | npm skripte; bez root lockfilea |
| Web client | `client/` | React 19.3, Vite 7.3, RR 7, RTK, SCSS, Playwright — **JS/JSX** |
| API | `server/` | Express 5.2, Mongoose 9.13, Zod 4, Helmet, rate-limit — **JS** |
| Shared | `shared/` | JS helpers (npr. legal) — bez package.json |
| Mobile | `mobile/` | Expo ~58, RN 0.88, React 19.3 — **TS + JS** |
| Docs | `docs/` | bogata flat dokumentacija (+ ovaj audit) |

**Stil:** modularni monolit. Mikroservisi nisu potrebni u ovoj fazi.

**Multi-tenancy:** jedna baza; `tenantId` na studijskim dokumentima; autorizacija preko JWT + `TenantUser` (ne vjeruje se body `tenantId`). Javni pristup: `/s/:slug`.

---

## 3. Tehnološki stack i verzije

### Runtime

| Komponenta | Verzija / stanje |
| --- | --- |
| Node (lokalno / CI) | 22.x LTS (CI: Node 22) |
| npm | 11.x · package manager: **npm** |
| Lockfilei | `client/`, `server/`, `mobile/` — **nema** root `package-lock.json` |
| TypeScript | Samo mobile (`~5.9`); client/server bez TS |

### Ključne dependencyje (instalirano / wanted / latest snapshot 2026-12-12)

**Client**

| Paket | Current | Wanted | Latest | Napomena |
| --- | --- | --- | --- | --- |
| react / react-dom | 19.3.1 | — | 19.3.1 | OK |
| vite | 7.3.8 | 7.3.8 | **8.x** | Major — zasebna migracija |
| @vitejs/plugin-react | 5.2.0 | 5.2.0 | **6.x** | Uz Vite 8 |
| react-router-dom | 7.18.6 | 7.18.7 | 7.18.7 | Patch |
| @reduxjs/toolkit | 2.15.0 | 2.16.0 | 2.16.0 | Minor |
| @sentry/react | 11.17.0 | 11.27.0 | 11.27.0 | Minor |
| sass | 1.108.2 | 1.109.0 | 1.109.0 | Patch |
| @playwright/test | 1.65.1 | 1.66.0 | 1.66.0 | Minor |

**Server**

| Paket | Current | Wanted | Latest | Napomena |
| --- | --- | --- | --- | --- |
| express | 5.2.1 | — | 5.x | OK (već v5) |
| mongoose | 8.24.11 | 8.24.13 | **9.x** | Wanted patch; 9 = breaking |
| zod | 4.6.5 | — | 4.x | OK |
| helmet | 8.3.0 | 8.3.1 | **9.x** | Patch u 8.x; 9 zasebno |
| jsonwebtoken | 9.0.3 | — | 9.x | OK |
| bcryptjs | 3.0.3 | — | 3.x | OK |
| multer | 2.5.0 | — | 2.x | OK |
| nodemailer | 10.6.1 | 10.6.6 | 10.6.6 | Patch |
| dotenv | 16.6.1 | 16.6.1 | **18.x** | Major — pažljivo |
| socket.io | 4.8.4 | — | 4.x | **Nekorišten u src** |
| web-push | 3.6.7 | 3.6.7 | **4.x** | Major kasnije |
| @sentry/node | 11.17.0 | 11.27.0 | 11.27.0 | Minor |

**Mobile:** Expo SDK 58 (patch dostupni); React 19.3.0 vs client 19.3.1 — uskladiti unutar Expo-compatible rangea. TypeScript Latest 7 nije Expo-target.

### npm audit (snapshot)

| Paket | Rezultat |
| --- | --- |
| **server** (`--omit=dev`) | **6** vulns: **2 critical** (mongodb via mongoose), **3 high** (ws via socket.io), 1 low |
| **client** | **8** vulns: 0 critical, **3 high**, 5 moderate (detalji ovise o transitive stablu; CI već pokreće `npm audit`) |

---

## 4. Pronađeni problemi (katalog)

Legenda: **CRITICAL** · **HIGH** · **MEDIUM** · **LOW** · **INFORMATIONAL**

### 4.1 Dependency / supply chain

#### D-01 — CRITICAL — Ranjivi MongoDB driver preko Mongoose 8

- **Lokacija:** `server/package.json` → `mongoose@^8.24.11` → nested `mongodb`
- **Razlog:** npm advisoryja (SRV redirect, timeout reply mix, OIDC ENVIRONMENT) na MongoDB driveru u opsegu koji vuče trenutačni Mongoose 8
- **Rizik:** teorijski preusmjeravanje / curenje u određenim driver scenarijima; blokira “clean audit” za produkciju
- **Rješenje (FAZA 2):** (1) bump na najnoviji **8.24.x** i provjeri je li nested driver zakrpan; (2) ako nije — planirana migracija na **Mongoose 9** uz changelog + test suite; (3) ne forsirati `audit fix --force` bez regresije

#### D-02 — HIGH — Nekorišteni `socket.io` + ranjivi `ws`

- **Lokacija:** `server/package.json`; nema importa u `server/src`
- **Razlog:** dependency postoji, dokumentiran kao “nije u upotrebi” (`docs/16-current-status.md`)
- **Rizik:** napadna površina + high severity DoS u `ws`
- **Rješenje:** ukloniti `socket.io` (i transitive) ako nema skrite upotrebe; lockfile refresh

#### D-03 — MEDIUM — Client transitive high/moderate vulns

- **Lokacija:** `client/` (npm audit total 8)
- **Rješenje:** `npm audit` + pin/override gdje je sigurno; CI već ima high audit gate — zadržati

#### D-04 — MEDIUM — Nema `engines` polja

- **Lokacija:** svi `package.json`
- **Rizik:** lokalni Node ≠ CI/Render
- **Rješenje:** `"engines": { "node": ">=22 <23" }` (ili dogovoreni LTS)

#### D-05 — LOW — Nema root lockfile / workspace

- **Lokacija:** root `package.json` bez `package-lock.json`
- **Rizik:** manja reproducibilnost root skripti
- **Rješenje:** ostaviti per-package locks (OK) ili npm workspaces u zasebnoj migraciji

#### D-06 — INFORMATIONAL — TypeScript nije na web/API

- **Lokacija:** `client/`, `server/`
- **Rizik:** manje compile-time garancija
- **Rješenje:** ne forsirati big-bang TS; opcionalno gradual (`allowJs`) u kasnijoj fazi

#### D-07 — INFORMATIONAL — Vite 8 / Helmet 9 / dotenv 18 / Mongoose 9

- **Razlog:** major verzije dostupne
- **Rješenje:** odvojene migracije nakon patch/minor i security fixes; ne “sve odjednom”

---

### 4.2 Security

#### S-01 — HIGH — ADMIN cross-tenant bez audita

- **Lokacija:** `server/src/modules/access.js` (`user.role === 'ADMIN'` short-circuit)
- **Rizik:** kompromitirani superadmin = svi tenanti, bez traga
- **Rješenje:** audit log (tko, što, koji tenant) + step-up za destruktivne/export operacije (`docs/security/SECURITY_POLICY.md` §2)

#### S-02 — HIGH — Login brute-force samo po IP

- **Lokacija:** `server/src/modules/auth/routes.js`, `middleware/rateLimit.js`
- **Rizik:** distribuirani stuffing na jedan email
- **Rješenje:** per-email (hashed) failure budget (program već specificira ~8/15 min)

#### S-03 — MEDIUM — JWT u `localStorage` (web)

- **Lokacija:** client auth storage; dokumentirano u `docs/10-security-rules.md`
- **Rizik:** XSS → session theft do `tokenVersion` bumpa
- **Rješenje:** zadržati strogi CSP; httpOnly cookie samo uz potpuni CSRF redizajn (ne u FAZI 2 bez plana)

#### S-04 — MEDIUM — Slab password policy (`min 8`)

- **Lokacija:** `server/src/modules/auth/schema.js`
- **Rješenje:** uskladiti s pravilima privremenih lozinki članova (složenost)

#### S-05 — MEDIUM — `E2E_DISABLE_RATE_LIMIT=1` može se zloupotrijebiti

- **Lokacija:** `server/src/middleware/rateLimit.js`
- **Rješenje:** ignorirati flag kad je `NODE_ENV=production`

#### S-06 — MEDIUM — Lokalni `/uploads` javno čitljivi bez Cloudinaryja

- **Lokacija:** `server/src/app.js`, upload fallback
- **Rješenje:** Cloudinary obavezan u produkciji (productionGuard već upozorava)

#### S-07 — LOW — Media token u query (`?m=`)

- **Lokacija:** online media token flow
- **Rizik:** Referer/log leak; TTL 20 min ublažava
- **Rješenje:** zasebni signing secret; preferirati Authorization gdje player dopušta

#### S-08 — LOW — Demo/docs lozinke u repo tekstu

- **Lokacija:** `seed-demo.js`, security docs
- **Rješenje:** nikad na prod DB; rotacija ako ikad curi

#### S-09 — INFORMATIONAL — Tenant izolacija solidna

- **Dokaz:** `server/test/security-tenant-isolation.test.js` + matrix/regressions; CI `test:security` + Semgrep
- **Model:** tenant iz URL/resursa → `requireMember`; body `tenantId` nije izvor ovlasti

#### S-10 — INFORMATIONAL — Helmet CSP, query parser simple, productionGuard

- **Lokacija:** `server/src/app.js`, `productionGuard`
- **Status:** dobra baza; CSP već bez `unsafe-inline` script

---

### 4.3 Database

#### DB-01 — HIGH (ops) — Backup B + DR nisu provedeni

- **Lokacija:** `docs/database/BACKUP_POLICY.md`, `docs/database/DISASTER_RECOVERY.md`
- **Rizik:** Atlas-only = jedinstvena točka; RPO/RTO deklarirani, ne testirani
- **Rješenje:** vanjski enkriptirani dump + restore drill na staging prije šireg launcha

#### DB-02 — MEDIUM — Stacked ACTIVE memberships; EXPIRED se ne piše

- **Lokacija:** `memberships` service/model
- **Rizik:** UI/analitika; više aktivnih paketa; status ostaje ACTIVE nakon datuma
- **Rješenje:** cron/job za expire; pravilo “jedan primary ACTIVE” ili jasna prioritetna selekcija (već “najraniji validUntil”)

#### DB-03 — MEDIUM — Online workout ne debitira `sessionsUsed`

- **Lokacija:** `server/src/modules/online/service.js` (feature flag off na clientu)
- **Rizik:** kad se ONLINE_ENABLED uključi — neograničen pristup uz “ima kredita”
- **Rješenje:** debit ili zasebna online kvota prije uključivanja flaga

#### DB-04 — MEDIUM — Nema formalnih migracija / index rollout

- **Lokacija:** nema `migrations/`; Mongoose schema indexes
- **Rizik:** autoIndex u produkciji na većim kolekcijama
- **Rješenje:** `DATABASE_MIGRATIONS.md` + isključiti autoIndex u prod + eksplicitni index deploy

#### DB-05 — MEDIUM — App-layer izolacija (DB user vidi sve)

- **Razlog:** shared cluster user
- **Rješenje:** least-privilege Atlas users (app/backup/admin) — vidi `docs/database/DATABASE_SECURITY.md`

#### DB-06 — LOW — Kapacitet = insert + assert (+ post-commit), ne seat CAS

- **Lokacija:** `bookings/service.js`, `utils/transaction.js`
- **Status:** race testovi postoje; kratki overbook window moguć pri ekstremnom failu
- **Rješenje:** zadržati; opcionalno seat document kasnije ako volume raste

#### DB-07 — INFORMATIONAL — 13 modela, dobri unique indeksi na bookings/memberships

- Partial unique CONFIRMED booking (isti user/slot); `TenantUser` unique `(tenantId, userId)`

---

### 4.4 Performance i skalabilnost

| Tenant skala | Procjena (modularni monolit, Atlas M10+) |
| --- | --- |
| 100 | Udobno na Starter/standard |
| 500 | Pratiti indekse booking po `(tenantId, date, …)` |
| 1 000 | Connection pool, pagination, projekcije obavezni |
| 5 000–10 000 | Read preference, caching occupancy, CDN za SPA, možda odvojeni API/web; još ne mikroservisi |

#### P-01 — MEDIUM — Jedan Render servis (SPA+API)

- **Rizik:** deploy/restart pogađa sve; cold start na free/starter
- **Rješenje:** staging servis; kasnije split static CDN + API

#### P-02 — MEDIUM — Nema redis/cache sloja

- **Rizik:** ponovljeni occupancy/availability upiti
- **Rješenje:** kratki TTL cache tek kad metrike pokažu usko grlo

#### P-03 — LOW — Bundle / lazy routes

- Provjeriti code-splitting za owner/admin/heavy libs (`jspdf`, `exceljs`, `html2canvas`)

#### P-04 — INFORMATIONAL — Cloudinary trošak raste s galerijom

- Gallery enabled; limitirati dimenzije/broj (već max ~24 u UI)

---

### 4.5 DevOps / CI / Render

#### O-01 — HIGH — Nema staging okruženja

- **Lokacija:** `render.yaml` — jedan `blizari` web service
- **Rizik:** testovi na produkcijskim podacima / nemogućnost sigurnog DR drill-a
- **Rješenje:** `blizari-staging` + odvojena Atlas DB + test ključevi

#### O-02 — MEDIUM — CI solidan, ali production deploy nije gated na ovaj audit

- **Lokacija:** `.github/workflows/ci.yml` — server tests, security+Semgrep, mobile, client build, Playwright, env soft-check
- **Rješenje:** zadržati; dodati dependency review; ne auto-deployati neprovjerene major bumpove

#### O-03 — MEDIUM — Secrets samo na Render dashboardu (dobro)

- Sync:false u yaml; productionGuard za JWT/seal
- **Rješenje:** rotacijski runbook pri curenju (već u incident docs)

#### O-04 — LOW — Health check `/api/health` postoji

- INFORMATIONAL pozitivno

---

### 4.6 QA / testiranje

#### T-01 — INFORMATIONAL — Dobra baza security + API testova

- `test:security`, tenant isolation, races, Playwright boundaries, Maestro pripremljen

#### T-02 — MEDIUM — Nema odvojenog automated restore testa za backup

- Veže se na DB-01

#### T-03 — LOW — Mobile e2e ovisi o emulatoru/mreži

- Dokumentirano kao “zeleni prolaz nije garantiran u CI”

#### T-04 — MEDIUM — Coverage rupa: per-email lockout, ADMIN audit, password policy — **zatvoreno u Fazi 3/5** (`security-phase3.test.js`)

- Dodati testove **kad** se implementiraju

---

### 4.7 SEO / UX / produkt

#### M-01 — MEDIUM — Marketinške tvrdnje moraju ostati usklađene s flagovima

- **Lokacija:** `client/src/lib/seo.js` + `seoCopy.js`, feature flags (`ONLINE_ENABLED=false`, `PAYMENTS_UI_ENABLED=false`)
- **Rizik:** obećanje online treninga / naplate koje nisu u pilotu
- **Rješenje:** SEO copy već “pilot-aware”; držati discipline pri novim landingima

#### M-02 — MEDIUM — Onboarding / konverzija

- Setup wizard postoji; CTA “Isprobajte Blizari”
- **Rješenje:** FAZA 7 dokumenti (PRODUCT_STRATEGY, SEO_STRATEGY, CONVERSION) — bez izmjene cijena bez odobrenja

#### M-03 — LOW — Discover javni katalog

- Samo opt-in studiji; privatnost tenanta OK
- **Rješenje:** ne pretvarati u “katalog konkurencije”

#### M-04 — INFORMATIONAL — Prerender + sitemap/canonical stack postoji

- Vite build + `prerender-seo.mjs`; legal/audience landings

#### M-05 — INFORMATIONAL — UX nedavno: usluge+cijene, gallery, Geologica branding

- Pozitivno za studio homepage vjerodostojnost

---

### 4.8 Tehnički dug (sažetak)

| Stavka | Prioritet |
| --- | --- |
| Ukloniti dead `socket.io` | HIGH |
| Zakrpati mongoose/mongodb | CRITICAL |
| Staging + backup drill | HIGH |
| ADMIN audit + step-up | HIGH → audit F3, step-up F9 ✅ |
| Per-email login lockout | HIGH |
| Password policy | MEDIUM |
| Membership expire job | MEDIUM |
| Online debit prije flag-on | MEDIUM |
| Formalne migracije | MEDIUM |
| Vite 8 / TS gradual | LOW / kasnije |
| Socket realtime (ako ikad) | ne dodavati dok nema use-case |

---

## 5. Što je već dobro (ne dirati bez razloga)

1. Multi-tenant autorizacijski model + security testovi  
2. Booking capacity race hardening + testovi  
3. Helmet CSP, Zod validacija, rate limits, productionGuard  
4. CI: unit/API + security + Playwright + Semgrep  
5. Feature flags za unfinished product surface  
6. Dokumentacija sigurnosti/backupa/DR (policy sloj)  
7. Mobile SecureStore za JWT  
8. Cloudinary path + magic-byte upload checks  

---

## 6. Plan modernizacije (odobravanje po fazama)

### FAZA 1 — READ-ONLY AUDIT (ova)

- [x] Struktura, stack, dependency snapshot  
- [x] Security / DB / DevOps / SEO nalazi  
- [x] Ovaj izvještaj  
- [x] **Mobile deep audit** (2026-12-14) — `docs/mobile/*` (bez code/dep bumpova)  

### FAZA 2 — DEPENDENCY UPDATE ✅ (2026-12-12)

Detalji: [DEPENDENCY_AUDIT.md](./DEPENDENCY_AUDIT.md)

1. ✅ Uklonjen `socket.io`  
2. ✅ Mongoose **9.13.4** (driver `mongodb@7.9.1`) — CRITICAL audit clean na serveru  
3. ✅ Patch/minor: Sentry, nodemailer, rate-limit, google-auth, helmet 8.x, RTK, Playwright, sass, mobile Expo patch  
4. ✅ server `npm audit --omit=dev` → **0**; client: `unzipper` override  
5. ✅ `engines.node: >=22 <23`  
6. ✅ Vite 8 / Helmet 9 / dotenv 18 / TS — odgođeno  
7. Rollback: vidi DEPENDENCY_AUDIT.md  

### FAZA 3 — SECURITY FIXES

1. ✅ Per-email login lockout  
2. ✅ ADMIN audit log (`admin_tenant_access`); step-up → **Faza 9**  
3. ✅ Production ignore `E2E_DISABLE_RATE_LIMIT`  
4. ✅ Password policy (shared + web/mobile)  
5. ✅ Cloudinary required-in-prod hard fail  
6. ✅ Testovi + `docs/audit/SECURITY_AUDIT.md`  


### FAZA 4 — DATABASE & PERFORMANCE

1. ✅ Backup B skripte + GHA workflow; restore drill **čeka staging** (evidencija u DR)  
2. ✅ Membership expire job (`expireMemberships` + produ scheduler / CLI)  
3. ✅ Migrations policy (`docs/database/DATABASE_MIGRATIONS.md`) + autoIndex off u prod  
4. ✅ Online debit na `POST …/online/:id/play` (+ stream); `ONLINE_ENABLED` i dalje false  


### FAZA 5 — TESTIRANJE

1. ✅ Regresija `test:security` (41), server `test:ci` (69), client (40), Playwright deep (15)  
2. ✅ Lockout/audit/password u `security-phase3.test.js` (Faza 3; regresija u Fazi 5)  
3. ✅ Capacity race re-run (`booking-overlap-race.test.js` — 2/2)  
4. ✅ E2E helper: `PW_API_URL` / `E2E_API_PORT` da ne gađa lokalni `npm run dev`  


### FAZA 6 — DEVOPS & DOCS

1. ✅ Staging blueprint (`blizari-staging` u `render.yaml` + [deployment/STAGING.md](../deployment/STAGING.md)); **cloud provision = ops**  
2. ✅ Dopunjeni `DEPENDENCY_AUDIT.md`, `SECURITY_AUDIT.md`  
3. ✅ `docs/database/DATABASE_MIGRATIONS.md` (Faza 4)  
4. ✅ Docs mapa (audit/architecture/database/security/testing/deployment/business/marketing) + stubovi  
5. ✅ CI `dependency-review` na PR  


### FAZA 7 — PRODUCT & MARKETING

1. ✅ `docs/business/PRODUCT_STRATEGY.md`  
2. ✅ `docs/marketing/SEO_STRATEGY.md`  
3. ✅ `docs/marketing/CONVERSION_OPTIMIZATION.md`  
4. ✅ Bez izmjene cijena/poruka u kodu (samo dokumenti + disciplina flagova)  


### FAZA 8 — LAUNCH READINESS / OPS CLOSURE ✅ (2026-12-13)

Detalji: [PHASE8_LAUNCH_READINESS.md](./PHASE8_LAUNCH_READINESS.md)

1. ✅ Launch gate go/no-go — [deployment/LAUNCH_GATE.md](../deployment/LAUNCH_GATE.md)  
2. ✅ Backup B crypto self-test (`npm run backup:crypto-selftest`) + DR evidencija  
3. ✅ Staging ops handoff checklist dopunjen — cloud provision i dalje **ops**  
4. ✅ ADMIN step-up lozinka — **zatvoreno u Fazi 9**  
5. ⏳ Atlas restore drill na staging — **ops** (blokira “Launch OK”, ne zatvoreni pilot)  


### FAZA 9 — ADMIN STEP-UP ✅ (2026-12-13)

Detalji: [PHASE9_ADMIN_STEP_UP.md](./PHASE9_ADMIN_STEP_UP.md)

1. ✅ `confirmPassword` step-up za platform staff create/update/remove  
2. ✅ Step-up za platform export seal (puni arhivski izvoz)  
3. ✅ UsageEvent `admin_step_up` + UI potvrda  
4. ✅ `security-phase9.test.js` u `npm run test:security`  


---

## 7. Odgovori na kontrolna pitanja (stanje nakon FAZE 1)

| Pitanje | Odgovor |
| --- | --- |
| Spreman za široku produkciju? | **Ne** — OK za zatvoreni pilot uz uvjete |
| Multi-tenant izolacija testirana? | **Da** (API security suite); nastaviti na svakom PR-u |
| Poznate kritične ranjivosti? | **Da** — mongoose→mongodb advisoryja (D-01); treba FAZA 2 |
| Svi dependencyji podržani? | **Većinom da**; dead socket.io i major backlog |
| Backup postupak provjeren? | **Djelomično** — crypto self-test OK (Faza 8); Atlas restore drill čeka staging |
| Može li sustav rasti? | **Da do ~stotine tenanta** uz trenutačni monolit; 1k+ traži staging, indekse, cache |
| Sljedeći koraci? | Ops: staging provision + Atlas restore drill → Launch OK u [LAUNCH_GATE](../deployment/LAUNCH_GATE.md) |

---

## 8. Rollback plan (za nadolazeće faze)

1. Sve promjene na feature branchu / PR  
2. Lockfile commit obavezan  
3. CI zelen prije merge u `master`  
4. Render deploy ručno nakon smoke (`npm run smoke`)  
5. Pri regresiji: revert PR + prethodni lockfile; Atlas restore samo uz backup checklist  

---

## 9. Reference (postojeći docs — ne duplicirati sadržaj)

- Arhitektura: `docs/02-architecture.md`  
- Status: `docs/16-current-status.md`, `docs/24-closed-pilot.md`  
- Sigurnost: `docs/10-security-rules.md`, `docs/security/SECURITY_POLICY.md`, `docs/19-security-maintenance.md`  
- DB: `docs/03-database.md`, `docs/database/*`  
- Deploy: `docs/17-render-deploy.md`, `docs/deployment/STAGING.md`, `22-render-env-checklist.md`, `render.yaml`  
- CI: `.github/workflows/ci.yml`  
- Mobile audit: `docs/mobile/MOBILE_ARCHITECTURE.md`, `MOBILE_DEPENDENCY_AUDIT.md`, `MOBILE_SECURITY.md`, `MOBILE_RELEASE_GUIDE.md`, `MOBILE_TESTING.md`  

---

## 10. Mobile addendum — FAZA 1 + SDK 58 patch (2026-12-14)

Deep audit (read-only), zatim odobreni patch unutar Expo SDK 58 (bez store submita).

| Stavka | Stvarno |
| --- | --- |
| Toolchain | Expo **managed** SDK **~58.1.3** (ne RN CLI bare) |
| RN / React / TS | **0.88.2** / 19.3.0 / **~6.0.3** |
| Splash | `expo-splash-screen` plugin (legacy `splash` uklonjen) |
| Navigacija | Custom `App.tsx` state (nema Expo Router / React Navigation) |
| Auth storage | SecureStore (native); localStorage (Expo web) |
| Push | Native **nema**; VAPID API wrap postoji |
| EAS | development / preview (APK) / e2e-test / production (AAB) |
| Identitet | `hr.blizari.app` (Android + iOS) — **ne mijenjati bez odobrenja** |
| Unit / load | **18/18** + **10/10** pass |
| expo-doctor | **19/20** — preostaje namjerni Metro monorepo override |
| npm audit | 3 moderate (minimatch via Expo fingerprint); `--force` zabranjen |

**Faza 2 (2026-12-14):** EAS `@branezd1950/blizari`; `preview-staging` profil; preview APK **OK** — [build 1e21c480](https://expo.dev/accounts/branezd1950/projects/blizari/builds/1e21c480-42b7-4d40-b65f-9066486582a4). Staging Render još nije live → preview gađa produ. **Sljedeće:** uređajni smoke → ops staging → Navigation/push kasnije. **Ne** Expo 59+/store submit bez odobrenja.

---

**Faze 1–9 (kod/docs) zatvorene; mobile deep audit dokumentiran.** Nadogradnja mobile ovisnosti i novi EAS buildovi čekaju izričito odobrenje. Preostalo za široki launch: staging cloud + Atlas restore drill (vlasnik).
