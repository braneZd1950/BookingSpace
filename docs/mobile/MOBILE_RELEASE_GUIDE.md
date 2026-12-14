# Blizari Mobile — Release Guide (READ-ONLY AUDIT)

**Datum:** 2026-12-14  
**Važno:** Ovaj dokument opisuje **postojeći** način izrade. **Ne** objavljuj automatski na Play / App Store. Novi buildovi tek nakon odobrenja plana.

---

## 1. Identitet aplikacije (ne mijenjati bez odobrenja)

| Polje | Vrijednost |
| --- | --- |
| Display name | Blizari |
| Slug | blizari |
| Android package | `hr.blizari.app` |
| iOS bundleIdentifier | `hr.blizari.app` |
| App version (`app.json`) | `1.0.3` |
| npm `package.json` version | `1.0.0` (usklađiti pri release) |
| EAS project | `@branezd1950/blizari` |
| EAS projectId | `98997174-0bcc-4c24-9a2b-455ce63ea020` |
| Updates URL | `https://u.expo.dev/98997174-…` |
| Dashboard | https://expo.dev/accounts/branezd1950/projects/blizari |
| runtimeVersion | `policy: appVersion` |

---

## 2. EAS profili (`mobile/eas.json`)

| Profil | Distribution | Android artifact | Channel | API | Napomena |
| --- | --- | --- | --- | --- | --- |
| `development` | internal | (default) | — | lokalno | dev client |
| `preview` | internal | **APK** | preview | produkcijski API | pilot dok staging nije live |
| `preview-staging` | internal | **APK** | preview-staging | `blizari-staging.onrender.com` | nakon ops provisioninga |
| `e2e-test` | — | APK (`withoutCredentials`) | — | produkcijski API | Maestro / CI uređaj |
| `production` | store-ready | **AAB** (`app-bundle`) | production | produkcijski API | `autoIncrement: true` |

CLI: `eas-cli >= 27.4.1`, `appVersionSource: remote`.

`submit.production` postoji (prazan objekt) — spremno za ručni `eas submit`, **ne** pokretati bez odobrenja.

---

## 3. Environment variables

| Varijabla | Gdje | Svrha |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | EAS `env` po profilu | API base |
| `EXPO_PUBLIC_APP_ENV` | EAS `env` (`preview` / `staging` / `e2e` / `production`) | oznaka okoline |
| Dev fallback | `config.js` → `http://localhost:4001/api` | samo `__DEV__` |

`preview` i `production` dijele produkcijski API dok `blizari-staging` nije podignut. Za izolirani pilot koristi `eas build --profile preview-staging` nakon ops provisioninga.

Lokalni telefon: LAN IP, ne `localhost`.

---

## 4. Android

| Stavka | Stanje |
| --- | --- |
| Managed workflow | Da (nema checked-in `android/`) |
| Production artifact | AAB |
| Preview artifact | APK |
| Adaptive icon | Da (foreground/background/monochrome) |
| Explicit `compileSdk` / `targetSdk` u repo | Nema — EAS/Expo SDK 58 defaulti |
| Permissions u `app.json` | Minimalno / default (nema camera/notify) |
| Signing | EAS credentials (remote) — ne rotirati lokalno bez odobrenja |

---

## 5. iOS

| Stavka | Stanje |
| --- | --- |
| bundleIdentifier | `hr.blizari.app` |
| supportsTablet | `false` |
| Privacy usage strings | Nisu dodane (nema camera/photos/mic featurea) |
| Push entitlements | Nisu (nema expo-notifications) |
| TestFlight | Lean M5 — **nije** zatvoreno |

---

## 6. Ikona, splash, updates

- Icon: `./assets/icon.png`
- Splash: `expo-splash-screen` plugin (`splash-icon.png`, background `#0F172A`, `contain`, `imageWidth: 200`); web koristi `web.splash`
- `userInterfaceStyle: dark`
- OTA: `expo-updates` vezan na EAS project; binary kompatibilnost po `appVersion`

**SDK 58:** legacy top-level `splash` uklonjen (2026-12-14). Native splash ide isključivo preko `expo-splash-screen` config plugina.

---

## 7. Preporučeni release tok (nakon odobrenja)

1. Dependency patch unutar SDK 58 + zeleni `expo-doctor` / testovi.  
2. Potvrdi `EXPO_PUBLIC_API_URL` (staging za preview, prod za production).  
3. `eas build --profile preview` → internal APK smoke.  
4. Maestro / ručni checklist ([MOBILE_TESTING.md](./MOBILE_TESTING.md)).  
5. `eas build --profile production` → AAB.  
6. Internal testing track (Play) / TestFlight — **ručno**.  
7. Javni store submit — **samo uz izričito odobrenje**.  
8. Crash reporting (Sentry RN) prije širokog pilota.

**Ne raditi u FAZI 1:** publish, submit, autoIncrement na produkciji, promjena package/bundle id, promjena signing keys.

---

## 8. Expo Go vs development build

| Način | Kada |
| --- | --- |
| Expo Go | Brzi UI/API razvoj dok se koriste samo Go-compatible moduli |
| EAS `development` | Kad uđu custom native moduli (notifications, itd.) |
| Preview APK | Pilot studija bez storea |

Trenutačni dependency set (SecureStore, font, updates, gradient) je uobičajeno Go-compatible; native push će forsirati dev/preview build.

---

## 9. Store zahtjevi (checklist za kasnije)

- [ ] Privacy policy / ToS URL (isti kao web)  
- [ ] Data safety / App Privacy answers  
- [ ] Account deletion tok (`deleteMyAccount` već u API klijentu)  
- [ ] Screenshots HR  
- [ ] Odvojeni staging dokaz  
- [ ] Crash reporting  
- [ ] Push privacy strings (ako M4)  
