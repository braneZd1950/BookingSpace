# Dependency Audit — FAZA 2

**Datum:** 2026-12-12  
**Status:** izvršeno (patch/minor + Mongoose 9 + uklanjanje socket.io)

Vidi i: [FULL_PROJECT_AUDIT.md](./FULL_PROJECT_AUDIT.md)

---

## Cilj FAZE 2

1. Ukloniti nekorištene / ranjive dependencyje.  
2. Zakrpati CRITICAL MongoDB driver putanju.  
3. Patch/minor bumpovi bez Vite 8 / Helmet 9 / dotenv 18 / TS migracije.  
4. Dodati `engines.node` (`>=22 <23`).

---

## Promjene verzija

### Server (`server/package.json`)

| Paket | Prije | Poslije | Napomena |
| --- | --- | --- | --- |
| mongoose | ^8.24.11 | **^9.13.4** | CRITICAL fix — driver `mongodb@7.9.1` |
| socket.io | ^4.8.4 | **uklonjen** | nije korišten u `server/src`; uklonjen i `ws` DoS |
| @sentry/node | ^11.17.0 | ^11.27.0 | minor |
| @sentry/profiling-node | ^11.17.0 | ^11.27.0 | minor |
| express-rate-limit | ^8.7.5 | ^8.7.6 | patch |
| google-auth-library | ^11.3.4 | ^11.4.0 | minor |
| helmet | ^8.3.0 | ^8.3.1 | patch (ostaje 8.x) |
| nodemailer | ^10.6.1 | ^10.6.6 | patch |
| mongodb-memory-server | ^11.4.0 | ^11.5.0 | dev |
| engines | — | `node: >=22 <23` | novo |

**Namjerno nije dirano:** dotenv 16→18, helmet 9, web-push 4.

### Client (`client/package.json`)

| Paket | Prije | Poslije |
| --- | --- | --- |
| @reduxjs/toolkit | ^2.15.0 | ^2.16.0 |
| @sentry/react | ^11.17.0 | ^11.27.0 |
| react-router-dom | ^7.18.6 | ^7.18.7 |
| @playwright/test | ^1.65.1 | ^1.66.0 |
| sass | ^1.108.2 | ^1.109.0 |
| engines | — | `node: >=22 <23` |

**Namjerno nije dirano:** Vite 7→8, `@vitejs/plugin-react` 5→6.

### Mobile (`mobile/package.json`)

| Paket | Prije | Poslije |
| --- | --- | --- |
| expo-secure-store | ~58.0.3 | ~58.0.4 |
| expo-status-bar | ~58.0.5 | ~58.0.6 |
| expo-updates | ~58.0.22 | ~58.0.23 |
| engines | — | `node: >=22 <23` |

### Root

- Dodano `engines.node: >=22 <23`.

---

## npm audit (produkcija)

| Paket | Prije (FAZA 1) | Poslije FAZE 2 |
| --- | --- | --- |
| server `--omit=dev` | 6 vulns (2 critical, 3 high, …) | **0 vulnerabilities** |
| client | 8 vulns (3 high, 5 moderate) | `unzipper` override → `0.12.5` (exceljs) |

### Testovi

| Suite | Rezultat |
| --- | --- |
| `server` `npm run test:ci` | **60 pass / 0 fail** |
| `npm run test:security` | **36 pass / 0 fail** |
| `client` `npm test` | **40 pass / 0 fail** |

Dev-only: `mongodb-memory-server` i dalje vuče `mongodb@7.5.0` — **nije** u produkcijskom stablu.

---

## Breaking changes — Mongoose 8 → 9

- **Zašto major u FAZI 2:** Mongoose 8.x vuče `mongodb@~6.20` koji ostaje unutar advisory raspona; zakrpa zahtijeva driver ≥ 7.9.x → Mongoose 9.
- **Kompatibilnost:** driver 7 default `retryWrites=true` lomi standalone / `mongodb-memory-server`. Fix u `server/src/config/db.js` (`normalizeMongoUri`) — za non-`mongodb+srv` URI bez eksplicitnog `retryWrites` postavlja `retryWrites=false`. Atlas (`mongodb+srv`) ostaje na driver defaultu.
- **Očekivano:** standardni model/query API u ovom repo-u; potvrda kroz `npm run test:ci` / `test:security`.
- **Rollback:** vratiti `server/package.json` + `package-lock.json` + `db.js` / `transaction.js` na prethodni commit; `npm ci --prefix server`.

---

## Rollback plan

```powershell
git checkout HEAD~1 -- server/package.json server/package-lock.json client/package.json client/package-lock.json mobile/package.json mobile/package-lock.json package.json
npm ci --prefix server
npm ci --prefix client --include=dev
npm ci --prefix mobile
```

(Ako je FAZA 2 u više commitova, checkout na SHA prije FAZE 2.)

---

## Preostalo (nije u FAZI 2)

- Vite 8 + plugin-react 6  
- Helmet 9, dotenv 18, web-push 4  
- TypeScript na client/server  
- Expo SDK 58.1.x / RN 0.89 (mobile)  

## Kasnije faze (referenca)

- FAZA 3 security — gotovo (osim ADMIN step-up) → [SECURITY_AUDIT.md](SECURITY_AUDIT.md)  
- FAZA 4–5 — vidi `PHASE4_DATABASE.md` / `PHASE5_TESTING.md`  
- FAZA 6 — docs mapa + staging blueprint → [PHASE6_DEVOPS_DOCS.md](PHASE6_DEVOPS_DOCS.md)  
- CI: `dependency-review` na PR (O-02)
