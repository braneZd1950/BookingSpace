# Blizari Mobile — Architecture (READ-ONLY AUDIT)

**Datum audita:** 2026-12-14  
**Opseg:** `mobile/` (Expo managed) u monorepu BookingApp / Blizari  
**Status:** FAZA 1 — samo analiza; bez nadogradnji koda ili buildova

Povezano: [MOBILE_DEPENDENCY_AUDIT.md](./MOBILE_DEPENDENCY_AUDIT.md) · [MOBILE_SECURITY.md](./MOBILE_SECURITY.md) · [mobile/docs/02-arhitektura.md](../../mobile/docs/02-arhitektura.md)

---

## 1. Što je potvrđeno iz konfiguracije

| Stavka | Stvarno stanje (iz datoteka) |
| --- | --- |
| Toolchain | **Expo managed** (`expo` u `dependencies`, nema `android/` / `ios/` foldera) |
| Ne | React Native CLI bare workflow |
| Expo SDK | `~58.1.3` (`mobile/package.json`) — patch 2026-12-14 |
| React Native | `0.88.2` |
| React / React DOM | `19.3.0` |
| Node | `engines: >=22 <23` (usklađeno s monorepom) |
| TypeScript | `~6.0.3`, `strict: true`, extends `expo/tsconfig.base` |
| Entry | `index.ts` → `installNativeTokenStorage()` → `registerRootComponent(App)` |
| App verzija (store) | `app.json` → `version: "1.0.3"` |
| npm package verzija | `package.json` → `1.0.3` (usklađeno) |
| Bundle / package | iOS `hr.blizari.app` · Android `hr.blizari.app` |
| EAS project | `@branezd1950/blizari` (`98997174-0bcc-4c24-9a2b-455ce63ea020`) |

**Zaključak:** Ovo je Expo SDK 58 managed aplikacija. Prisutnost Expo Go u razvoju nije pretpostavka — potvrđeno je `expo` + `app.json` + `eas.json` + odsutnost native projekata.

---

## 2. Monorepo položaj

```text
BookingApp/
├── client/          # Vite web SPA
├── server/          # Express API + MongoDB
├── shared/          # passwordPolicy, legal copy (Metro watchFolders)
├── mobile/          # Expo app (zaseban package-lock)
└── docs/mobile/     # ovaj audit set
```

- Metro (`mobile/metro.config.js`) gleda `../shared`, rješava module samo iz `mobile/node_modules`, `disableHierarchicalLookup: true` (namjerno zbog monorepa).
- Root skripte: `test:mobile`, `test:mobile-load`, `test:mobile:e2e` (Maestro).
- Web i mobile dijele **isti** REST API i tenant model (`tenantId` + `TenantUser`).

---

## 3. Navigacija i state

| Sloj | Izbor | Napomena |
| --- | --- | --- |
| Navigacija | **Custom screen state machine** u `App.tsx` (`useState<AppScreen>`) | Nema `expo-router`, nema `@react-navigation/*` |
| State | Lokalni React state | Nema Redux / Zustand / RTK Query |
| UI tema | `uiTheme.js` (web: `localStorage`; native: in-memory / sync put) | |
| Error boundary | `AppErrorBoundary` | |

Ekrani (grupe): auth (landing/login/register/forgot/session) · member · studio · javni (discover/faq/about).

**Rizik arhitekture:** ručna navigacija ne skalira (deep link, back stack, tabovi). Ciljna migracija (nakon odobrenja): React Navigation ili Expo Router — **nije dio FAZE 1**.

---

## 4. API sloj

```text
UI ekrani → mobile/src/api/*.js → http.apiRequest (fetch) → Express /api
                                      ↓
                              token.js (Bearer JWT)
```

| Modul | Uloga |
| --- | --- |
| `config.js` | `EXPO_PUBLIC_API_URL` / `API_URL`; release bez URL-a → throw |
| `http.js` | JSON fetch, 401 → `clearToken` (osim `INVALID_CREDENTIALS`) |
| `auth.js` | login/register/google/me/password/logout/logout-all/delete |
| `bookings.js` | my / create / cancel / tenant list / complete / no-show |
| `tenants.js`, `memberships.js`, `services.js`, `staff.js`, … | ostali REST wraperi |
| `push.js` | VAPID/web-push endpointi (nije native Expo push) |

Član `createBooking` šalje `serviceId`, `date`, `startTime`, opcionalno `staffId` — **bez** klijentskog `tenantId` u bodyju. Studio book dodaje `userId` člana; ovlasti ostaju na serveru.

---

## 5. Autentikacija i sesija

```text
POST /auth/login → JWT → SecureStore (native) / localStorage (web)
GET /auth/me → restore uloge → member | studio | session
POST /auth/logout (+ lokalni clearToken)
POST /auth/logout-all
```

- Nema refresh-token toka u mobilnom klijentu (jedan access JWT + `tokenVersion` na serveru).
- Boot restore u `AppRoot` useEffect; neuspjeh → `clearToken`.

---

## 6. Push, mediji, deep link, offline

| Značajka | Stanje |
| --- | --- |
| Native push (`expo-notifications`) | **Nije implementirano** (lean M4 otvoren) |
| Web Push API klijent | Postoji (`push.js`) — primarno web model |
| Image upload / kamera / galerija | **Nema** (samo `mediaUrl` za prikaz) |
| Deep linking / `scheme` | **Nema** u `app.json` |
| Offline-first | **Nema** (mrežni fetch; greške u UI) |
| OTA updates | `expo-updates` + `runtimeVersion.policy: appVersion` |

---

## 7. Build i native konfiguracija

- **EAS** profili: `development` (dev client), `preview` (APK, channel preview), `e2e-test` (APK), `production` (AAB, autoIncrement).
- EAS: `preview` (prod API, pilot), `preview-staging` (staging URL kad ops podigne servis), `production` (AAB).
- Ikona / splash / adaptive icon definirani u `app.json`.
- `plugins`: `expo-font`, `expo-status-bar`, `expo-secure-store`, `expo-splash-screen` (config plugin; legacy top-level `splash` uklonjen).
- iOS `supportsTablet: false`.

---

## 8. Testovi (arhitekturni pokrov)

| Vrsta | Lokacija / naredba |
| --- | --- |
| Unit (Node) | `mobile/test/*.test.js` → `npm run test:ci` |
| API load harness | root `npm run test:mobile-load` |
| Maestro E2E | `mobile/docs/e2e-maestro.md` + root `test:mobile:e2e` |
| CI | `.github/workflows/ci.yml` job `mobile-tests` |

---

## 9. Namjerni gapovi (dokumentirani u lean)

- M4 native push  
- M5 store internal + Sentry RN  
- React Navigation / Router  
- Odvojeni staging API URL u EAS  
- Platform admin na mobitelu  

Detalji statusa: [mobile/docs/07-status.md](../../mobile/docs/07-status.md).
