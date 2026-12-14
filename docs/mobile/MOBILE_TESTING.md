# Blizari Mobile — Testing (READ-ONLY AUDIT)

**Datum:** 2026-12-14  
**U ovom auditu:** unit testovi pokrenuti lokalno; uređajni matrix / store buildovi **nisu** izvršeni (read-only, bez novog EAS builda).

---

## 1. Što postoji danas

| Sloj | Naredba | Pokrov |
| --- | --- | --- |
| Unit | `npm run test:ci` (u `mobile/`) | config, token storage, mediaUrl, consent, booking errors, discover, memberContent, studioTime |
| API load | root `npm run test:mobile-load` | simulirani mobilni promet prema API-ju |
| CI | job `mobile-tests` | install + unit + load harness |
| Maestro | `npm run test:mobile:e2e` / `mobile/docs/e2e-maestro.md` | pripremljeni flowovi; zeleni prolaz treba uređaj + mrežu |
| Server tenant izolacija | `npm run test:security` | indirektno štiti mobile API ugovor |

---

## 2. Rezultat audita (2026-12-14)

```text
mobile npm run test:ci
→ 18 tests, 9 suites, 0 fail
```

Upozorenja: `MODULE_TYPELESS_PACKAGE_JSON` (nema `"type": "module"` u `mobile/package.json`) — ne blokira.

**Nije pokrenuto u FAZI 1 (namjerno):**

- EAS preview/production build  
- Expo Go na više Android verzija  
- iOS Simulator / uređaj  
- Maestro na fizičkom uređaju  
- Network throttling / offline UI matrix  
- Push end-to-end (nema native push)

---

## 3. API kompatibilnost — checklist (ručno / Maestro)

| Scenarij | Očekivanje | Automatizacija danas |
| --- | --- | --- |
| Login | JWT + SecureStore + redirect member/studio | Djelomično (Maestro) |
| Registracija | token ako API vrati | Djelomično |
| Refresh token | N/A (nema refresh toka) | — |
| Logout / logout-all | server + lokalni clear | Unit token clear |
| Dohvat studija / membership | `resolveMemberStudio` | — |
| Raspored / availability | member + studio ekrani | — |
| Kreiranje rezervacije | server kapacitet / membership | load + server race testovi |
| Otkaz | cancel window poruke | `bookingErrors` unit |
| Članarine | memberships API | — |
| Profil | `getMe` / `updateMe` / password | — |
| Push | native — nedostaje; VAPID API wrap postoji | — |
| API greške | `ApiError` + UI poruke | bookingErrors unit |
| Offline / slaba mreža | UI greška; nema offline queue | **ručno** |
| Session istek (401) | clearToken + ponovna prijava | http.js logika |
| Istovremene rezervacije | server race suite | server test |
| tenantId manipulacija | server 403 | security-tenant-isolation |

---

## 4. Platform / UX checklist (za sljedeću fazu)

| Područje | Što provjeriti |
| --- | --- |
| Ekrani | mali telefon, veliki Android, notch |
| Android | API 26+ (Expo 58 default min); 1× noviji uređaj |
| iOS | ako se shippa — minimalni deployment target SDK 58 |
| Tipkovnica | login/register/password — scroll + focus |
| Navigacija | back iz nested studio/member tabova (custom state) |
| Tema | dark default; system/light sync |
| Slabi net | throttle 3G; timeout poruke |
| Offline | airplane → greška; povratak → retry |
| Concurrent book | dva uređaja isti slot |

---

## 5. Preporučeni test redoslijed nakon odobrenja patcha

1. `cd mobile && npx expo-doctor`  
2. `npm run test:ci`  
3. Root `npm run test:mobile-load` + `npm run test:security`  
4. Lokalni `expo start` + Expo Go smoke (login, book, cancel)  
5. `eas build --profile preview` → instalacija APK  
6. Maestro critical path  
7. Tek onda production AAB (bez submita dok nema odobrenja)

---

## 6. Poznati test gapovi

| Gap | Prioritet |
| --- | --- |
| Nema component/UI test library (RNTL) | P3 |
| Nema automatskog offline testa | P2 |
| Native push E2E | P2 (uz M4) |
| iOS CI runner | P3 (trenutačno Android-first) |
| Detox / Maestro u GHA bez uređaja | P3 |

---

## 7. Evidencija za Launch Gate

Pilot mobile OK kad:

- [x] Unit 18/18  
- [x] Preview APK izgrađen (2026-12-14) — https://expo.dev/accounts/branezd1950/projects/blizari/builds/1e21c480-42b7-4d40-b65f-9066486582a4  
- [ ] Preview APK instaliran na ≥1 stvarnom uređaju (ops/pilot)  
- [ ] Book/cancel member + studio na tom APK-u  
- [ ] Potvrđen API URL (staging ili svjesni prod pilot)  
- [ ] Nema tajni u bundleu (ovaj audit: OK)  

Store Launch OK dodatno: internal track, privacy answers, crash reporting, (opcionalno) iOS.
