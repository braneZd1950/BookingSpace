# Blizari — zaštita MongoDB baze

Indeks: [README.md](../README.md) · Pravila: [10-security-rules.md](../10-security-rules.md) · Backup: [BACKUP_POLICY.md](BACKUP_POLICY.md) · DR: [DISASTER_RECOVERY.md](DISASTER_RECOVERY.md) · Env: [22-render-env-checklist.md](../22-render-env-checklist.md)

**Status:** Faza 2 — politika i checklist (implementacija vanjskog backupa = Faza 3, nakon odobrenja).  
**Ne ispisuj** stvarne URI-je, lozinke ni tokene u ticketima / chatovima / commitovima.

---

## Cilj

Čak i ako netko ukrade korisnički JWT, API ključ aplikacije ili napravi štetu na Renderu, **ne smije lako**:

1. preuzeti cijelu bazu s bilo kojeg IP-a,
2. koristiti admin MongoDB račun iz aplikacije,
3. obrisati i Atlas i vanjske sigurnosne kopije istim kredencijalima.

---

## Postojeća infrastruktura (Blizari)

| Sloj | Stanje |
| --- | --- |
| Baza | MongoDB Atlas, jedna DB + `tenantId` |
| API | Node/Express na Render (Opcija A) |
| URI | samo `MONGO_URI` na backendu / Render env — **nikad** `VITE_*` |
| TLS | `mongodb+srv` (TLS obavezan) |
| App authz | JWT + `tokenVersion`, bcrypt 12, rate limity, Helmet/CSP |
| Tenant | server određuje `tenantId`; ne vjeruj bodyju |

Ovo dokumentira **operativnu** zaštitu Atlasa. Aplikacijska pravila ostaju u [10-security-rules.md](../10-security-rules.md).

---

## 1. Network Access (Atlas)

| Pravilo | Detalj |
| --- | --- |
| Preferirano | Allowlist samo potrebnih IP-ova (Render static egress ako plan nudi) |
| Prihvatljivo privremeno | Širi pristup **samo** ako Render nema statički egress — dokumentiraj rizik |
| Zabranjeno kao cilj | Trajni `0.0.0.0/0` “zato što je lakše” bez zapisa zašto |

**Checklist (ručno u Atlas → Network Access):**

- [ ] Pregledati sva IP pravila
- [ ] Ako postoji `0.0.0.0/0`: zabilježiti datum + razlog + plan sužavanja
- [ ] Ukloniti stare / nepoznate IP-ove
- [ ] Provjeriti mogućnost Private Endpoint / VPC (ovisno o Atlas + Render planu) — ne kupovati bez odobrenja

---

## 2. Database Users i uloge (least privilege)

Tri odvojene uloge — **aplikacija ne smije koristiti Atlas Organization/Project Owner**.

| Korisnik | Svrha | Ovlasti (cilj) |
| --- | --- | --- |
| **App** | Render `MONGO_URI` | read/write samo na aplikacijskoj bazi (npr. `readWrite` na DB `Blizari` / produkcijsko ime) |
| **Backup** | samo cron / dump | read (`backup` / `read` na toj bazi) — **zasebni** URI, nije na web servisu kao jedini secret |
| **Admin** | ljudi u konzoli | Project Owner / DB admin — MFA, malo ljudi, nije u kodu |

**Checklist:**

- [ ] App user ≠ Project Owner
- [ ] Lozinka app usera rotabilna bez dijeljenja admin računa
- [ ] Backup user postoji (prije Faze 3 skripte)
- [ ] Nema dijeljenog “jedan user za sve” u produkciji

---

## 3. Enkripcija i veza

| Kontrola | Očekivanje |
| --- | --- |
| TLS u tranzitu | `mongodb+srv` / TLS — ne isključivati |
| Encryption at rest | Atlas default — potvrdi u Project Settings |
| Scram | SCRAM-SHA autentikacija korisnika |

---

## 4. Sigurnost URI-ja i tajni

| Pravilo | Gdje |
| --- | --- |
| `MONGO_URI` samo Render Environment / lokalni `.env` (gitignore) | Backend |
| Nikad u client buildu, mobilnom `EXPO_PUBLIC_*`, GitHub Issues, screenshotima | — |
| Odvojen staging URI od produkcije | kad postoji staging |
| Rotacija nakon sumnje na curenje | vidi [SECURITY_INCIDENT_RESPONSE.md](../security/INCIDENT_RESPONSE.md) |

Lokalno: [`.env.production.example`](../.env.production.example) — samo placeholderi.

---

## 5. NoSQL injection i upiti

- Express query parser: `simple` (bez bogatih objekata u query stringu).
- Korisnički skalari: ograničiti tipom / `$eq` na call siteovima; ne proslijediti sirovi objekt iz requesta u filter.
- **Ne** uključivati globalni `sanitizeFilter` naslijepo — lomi namjerne operatore (`$gte` / `$lte`) u booking motoru.
- Tenant: svaki query na tenantskim kolekcijama mora uključivati ovjereni `tenantId` s servera.

Detalji authz: [10-security-rules.md](../10-security-rules.md).

---

## 6. Tenant izolacija podataka

| Pravilo | |
| --- | --- |
| Svaki studijski dokument ima `tenantId` | obavezno |
| JWT kontekst određuje dozvoljeni studio | obavezno |
| Član vidi samo svoje rezervacije / članarine | obavezno |
| Platform ADMIN odvojen od tenant ownera | obavezno |

Testovi: `npm run test:security` / matrica u [23-e2e-deep-security.md](../23-e2e-deep-security.md).

---

## 7. Atlas Audit / Alerts

Ovisno o planu:

- [ ] Email alert na failed login / unusual activity (što plan nudi)
- [ ] Alert na disk / connection spike ako je dostupno
- [ ] Sentry na API-ju za greške konekcije (bez URI-ja u logu)

Ne logirati connection string ni lozinku u Render/Sentry.

---

## 8. Što Faza 3 **neće** mijenjati bez odobrenja

- Produkcijski `MONGO_URI` na Renderu
- Brisanje ili rename produkcijske baze
- Automatski overwrite produkcije iz backupa
- Plaćeni Atlas tier / Private Link bez eksplicitnog OK

---

## Ručna potvrda (vlasnik / ops)

Ispuni prije Faze 3 (kod backupa):

| Stavka | Rezultat (datum) |
| --- | --- |
| Atlas cluster tier (M0 / M2 / M10…) | |
| Network Access sažetak (allowlist / 0.0.0.0/0?) | |
| App user scoped? (da/ne) | |
| Cloud Backup / snapshots uključeni? | |
| Render MFA | |
| `MONGO_URI` nije u VITE_* | |

---

## Povezano

- [BACKUP_POLICY.md](BACKUP_POLICY.md) — dual backup  
- [DISASTER_RECOVERY.md](DISASTER_RECOVERY.md) — oporavak  
- [SECURITY_INCIDENT_RESPONSE.md](../security/INCIDENT_RESPONSE.md) — kompromis  
- [19-security-maintenance.md](../19-security-maintenance.md) — tjedni ops  
- [20-production-launch.md](../20-production-launch.md) — go-live Atlas koraci  
