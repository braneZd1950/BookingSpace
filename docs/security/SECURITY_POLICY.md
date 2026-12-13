# Blizari — program sigurnosti korisnika i platforme

Indeks: [README.md](../README.md) · Pravila: [10-security-rules.md](../10-security-rules.md) · Ops: [19-security-maintenance.md](../19-security-maintenance.md) · Baza: [DATABASE_SECURITY.md](../database/DATABASE_SECURITY.md) · Backup: [BACKUP_POLICY.md](../database/BACKUP_POLICY.md) · DR: [DISASTER_RECOVERY.md](../database/DISASTER_RECOVERY.md) · Incident: [SECURITY_INCIDENT_RESPONSE.md](INCIDENT_RESPONSE.md)

**Status:** koraci **2–4** u kodu (uključujući step-up lozinku, Faza 9); Backup B skripte (Faza 4); staging **blueprint** (Faza 6); launch gate + crypto self-test (Faza 8). Atlas/Render provision i prvi Mongo restore drill = vlasnik. Detalj: [audit/SECURITY_AUDIT.md](../audit/SECURITY_AUDIT.md) · [audit/PHASE9_ADMIN_STEP_UP.md](../audit/PHASE9_ADMIN_STEP_UP.md) · [deployment/LAUNCH_GATE.md](../deployment/LAUNCH_GATE.md).

Cilj nije kupiti sigurnosni paket. Cilj je da ukraden korisnički račun, jedan API ključ ili jedan kompromitirani server ne otvori sve studije i ne obriše jedinu kopiju podataka.

---

## Što već drži

| Kontrola | Gdje |
| --- | --- |
| JWT + `tokenVersion` | `server/src/middleware/auth.js` |
| bcrypt, 12 rundi | `server/src/modules/auth/service.js` |
| Jaka lozinka za pozivnice osoblja | `server/src/utils/password.js` |
| Rate limit po IP-u (auth 20/15 min, forgot 8/15 min) | `server/src/modules/auth/routes.js` |
| Helmet, CSP, JSON limit 1 MB, query parser `simple` | `server/src/app.js` |
| Tenant iz JWT, ne iz bodyja | `server/src/modules/access.js` |
| Produkcijske tajne | `server/src/config/productionGuard.js` |
| Web Bearer token | `client/src/api/api.js` |
| Mobilni token u SecureStore | `mobile/src/api/installTokenStorage.js` |
| Security testovi A↔B | `npm run test:security` |

CSRF token se **ne** dodaje. Sesija nije u kolačiću. Web rizik je XSS krađa JWT-a iz `localStorage`.

---

## 1. Identitet

### 1.1 Lozinka superadmina

Lokalno testiranje zadržava lozinku `lozinka1234` na testnoj bazi koju čita lokalni `.env` (Atlas `testcluster`, baza `test`). Prijava: `admin@blizari.hr`.

Produkcija dobiva **novi** `MONGO_URI` (drugi cluster ili druga baza). Na tu bazu se ne kopira `lozinka1234`. Produkcijski superadmin dobiva dugu slučajnu lozinku iz password managera, samo u Render env, nikad u git.

### 1.2 Pravilo lozinke (kod)

| | Sada | Cilj |
| --- | --- | --- |
| Datoteka | `server/src/modules/auth/schema.js` | ista |
| Registracija | `z.string().min(8).max(72)` | najmanje 10 znakova, veliko, malo, brojka, simbol — isto kao `generateMemberPassword` |
| Prijava | `min(1)` | ostaje `min(1)` da stari računi uđu i promijene lozinku |

Ne odbijaj postojeće hashove. Novo pravilo vrijedi za registraciju, reset i promjenu lozinke.

### 1.3 Blokada po emailu (kod)

IP limit ostaje. Dodatno, u `loginUser` i `requestPasswordReset` (`server/src/modules/auth/service.js`):

| Pravilo | Vrijednost |
| --- | --- |
| Ključ | hash emaila, ne sirovi email u logu |
| Prag | 8 neuspjelih pokušaja u 15 minuta |
| Odgovor | 429, isti tekst za postojeći i nepostojeći račun |
| Uspjeh | briše brojač |
| Trajanje | 15 minuta, ne trajno zaključavanje |

Zaboravljena lozinka troši isti brojač da se limit ne zaobiđe drugim endpointom. U `NODE_ENV=test` express limiter i dalje može biti ugašen. Novi brojač mora imati vlastiti test koji ne ovisi o `FORCE_RATE_LIMIT`.

### 1.4 Sesija

Ostaje JWT i `tokenVersion`. Ne seliti token u httpOnly cookie samo radi CSRF-a.

### 1.5 MFA (kasnije)

Drugi faktor samo za `ADMIN`, `PLATFORM_STAFF` i vlasnika studija. Ne za svakog člana u pilotu. Radi se nakon 1.2 i 1.3.

---

## 2. Superadmin

`requireMember` u `server/src/modules/access.js` pušta `ADMIN` u svaki studio bez `TenantUser` zapisa. To ostaje za podršku platforme, uz dva ograničenja:

1. Svaki takav ulazak piše događaj: tko, koji tenant, koja ruta, vrijeme. Bez tijela zahtjeva, lozinke i tokena.
2. Brisanje tenanta, promjena tuđe uloge i puni export traže ponovno unesenu lozinku (`confirmPassword` / step-up). Implementirano za platform staff create/update/remove i export seal; tenant-delete API još ne postoji.

Član i vlasnik ne dobivaju novi API put.

---

## 3. Izolacija studija

Svaka nova ruta s `:tenantId` ide kroz `requireMember` ili `assertTenantLinkedUser`. `tenantId` iz bodyja nije izvor ovlasti.

`npm run test:security` ostaje obavezan. Matrica Studio A protiv Studija B u `server/test/security-tenant-isolation.test.js` mora i dalje padati na 403/404 za tuđi profil, rezervaciju, članarinu i uslugu.

---

## 4. Baza i kopije

Detalj: [DATABASE_SECURITY.md](../database/DATABASE_SECURITY.md), [BACKUP_POLICY.md](../database/BACKUP_POLICY.md), [DISASTER_RECOVERY.md](../database/DISASTER_RECOVERY.md).

| Gdje | Što |
| --- | --- |
| Atlas → Database Access | App user `readWrite` samo na aplikacijskoj bazi. Backup user `read`. Nitko od njih nije Atlas admin. |
| Atlas → Network Access | Allowlist. `0.0.0.0/0` samo privremeno, s datumom i razlogom, dok Render nema fiksni izlazni IP. |
| Atlas → Backup | Uključiti ono što tier nudi. Ako tier nema backup, vanjska kopija je obavezna prije širenja pilota. |
| Render → Environment | `MONGO_URI` samo ovdje. Nikad u `VITE_*` ni `EXPO_PUBLIC_*`. |
| Zaseban posao | Dnevni `mongodump`, šifriranje, upload na drugi račun (B2 ili S3). Čuvanje: dnevno 30 dana, tjedno 90, mjesečno 12 mjeseci. Cron, ne HTTP ruta. |

Jednom mjesečno restore ide na praznu test bazu. Produkcija se ne prepisuje bez pisane potvrde.

---

## 5. Platforma oko aplikacije

- MFA na ljudskim računima Atlasa, Rendera i GitHuba. Malo ljudi s owner pravom.
- Tajne samo u Render env i GitHub Actions secrets. `.env` ostaje izvan gita.
- Testni i produkcijski `MONGO_URI` moraju biti različiti. Lokalni dev ne piše u bazu pravih studija.
- Cloudflare (DNS, HTTPS, limit na `/api/auth/login`) tek uz vlastitu domenu. Na `*.onrender.com` to ne diže sigurnost korisnika.
- Plaćeni WAF, SIEM i bug-bounty tek kad ima prometa. Do tada: Helmet, rate limit, Sentry bez PII-a, `npm run test:security`.

---

## Što se ne radi

| Ne | Zašto |
| --- | --- |
| CSRF token / httpOnly cookie | Bearer JWT se ne šalje sam. Cookie bi tražio novi auth model. |
| Trajno zaključavanje računa | Napadač može zaključati tuđi email. |
| Log lozinke, JWT-a ili cijelog emaila | Curri se u Sentry i Render log. |
| Novi security proizvod prije scoped Mongo usera i druge kopije | Ne smanjuje glavni rizik. |
| `seed:demo` na produ | Miješa testne i prave podatke. |

---

## Redoslijed

| # | Tko | Što | Gotovo kad |
| --- | --- | --- | --- |
| 1 | Vlasnik | Produkcijski `MONGO_URI` je nova baza. Lozinka `lozinka1234` ostaje samo na lokalnom testu. | Render env pokazuje drugi cluster. Lokalni login i dalje `admin@blizari.hr` / `lozinka1234` |
| 2 | Kod | Jače pravilo lozinke u `schema.js` | **Gotovo** — registracija `lozinka1234` pada. Stari login prolazi |
| 3 | Kod | Brojač po emailu u `service.js` + test | **Gotovo** — 9. kriva prijava istog emaila je 429 |
| 4 | Kod | Audit admin ulaska u `access.js` | **Djelomično** — `admin_tenant_access` UsageEvent. Step-up lozinka još nije |
| 5 | Vlasnik | Atlas useri, mreža, backup | Checklist u [DATABASE_SECURITY.md](../database/DATABASE_SECURITY.md) ispunjen |
| 6 | Vlasnik + kod | Šifrirani vanjski dump (`npm run backup:mongo`) i restore na staging | **Kod gotov**; evidencija drillova u [DISASTER_RECOVERY.md](../database/DISASTER_RECOVERY.md) čeka staging |
| 7 | Kasnije | MFA za admine, zatim Cloudflare uz vlastitu domenu | Nije uvjet zatvorenog pilota |

Koraci 2–4 idu zajedno s `npm run test:security` i `npm run test:limits`. Ne diraju produkcijski `MONGO_URI`.

---

## Testovi nakon koda

```bash
npm run test:security
npm run test:limits
```

Oba rade na privremenoj bazi u memoriji. Ne gađaju `bookingspaceapp.onrender.com` ni prave korisnike.
