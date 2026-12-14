# Blizari Mobile — Dependency Audit

**Datum audita:** 2026-12-14 (read-only)  
**Datum patcha (SDK 58):** 2026-12-14 — odobrena nadogradnja  
**Alati:** `npx expo install --check`, `npx expo-doctor`, `npm audit`  
**Pravilo:** Ne forsirati RN verziju izvan Expo SDK 58 matrice. Ne koristiti `npm audit fix --force` (pokušava Expo 52).

---

## 1. Trenutačne verzije (nakon patcha)

| Paket | Verzija | Napomena |
| --- | --- | --- |
| `expo` | **~58.1.3** | patch s 58.0.26 |
| `react-native` | **0.88.2** | patch s 0.88.1 |
| `react` / `react-dom` | 19.3.0 | Expo pin |
| `typescript` | **~6.0.3** | majorni unutar Expo očekivanja |
| `expo-splash-screen` | **~58.0.15** | novi; zamjena legacy `splash` u app.json |
| `expo-font` | ~58.0.12 | |
| `expo-linear-gradient` | ~58.0.4 | |
| `expo-secure-store` | ~58.0.4 | |
| `expo-status-bar` | ~58.0.6 | |
| `expo-updates` | ~58.0.23 | |
| `@expo/vector-icons` | ^15.0.2 | |
| `@expo-google-fonts/geologica` | ^0.4.2 | |
| `react-native-web` | ^0.21.4 | |
| `@types/react` | ~19.3.0 | |
| App / npm version | **1.0.3** | usklađeno `app.json` ↔ `package.json` |

**Nisu u projektu** (i dalje namjerno):

- `expo-router` / `@react-navigation/*`
- `react-native-reanimated`, gesture-handler, safe-area-context
- AsyncStorage za JWT (SecureStore)
- `expo-notifications`, image-picker, camera, location
- ESLint u `mobile/package.json`

---

## 2. `expo install --check` / `expo-doctor` (nakon patcha)

| Check | Rezultat |
| --- | --- |
| `expo install --check` | **Dependencies are up to date** |
| `expo-doctor` | **19/20** |
| Metro `disableHierarchicalLookup: true` | **Namjerno** (monorepo izolacija) — jedini remaining fail |
| Legacy `splash` schema | **Riješeno** → `expo-splash-screen` plugin + `web.splash` |

---

## 3. npm audit (mobile)

| Stanje | Detalj |
| --- | --- |
| Prije `audit fix` | 7 (low/moderate/high/critical u toolchainu) |
| Nakon `npm audit fix` (bez force) | **3 moderate** — `minimatch` via `@expo/fingerprint` → `expo` |
| `audit fix --force` | **Zabranjeno** — predlaže `expo@52.0.49` |

Preostali advisoryji su u Expo tooling lancu; čekati upstream SDK patch.

---

## 4. Test evidencija (2026-12-14)

| Suite | Rezultat |
| --- | --- |
| `mobile` `npm run test:ci` | **18/18** pass |
| root `npm run test:mobile-load` | **10/10** pass |

---

## 5. Faza 2 status (2026-12-14)

1. ✅ EAS projekt `@branezd1950/blizari` (star ID pripadao `anyminutes`)  
2. ✅ `preview-staging` profil + `EXPO_PUBLIC_APP_ENV`  
3. ✅ Preview APK build (Android) — https://expo.dev/accounts/branezd1950/projects/blizari/builds/1e21c480-42b7-4d40-b65f-9066486582a4
4. ⏳ Ops: podignuti `blizari-staging` pa prebaciti pilote na `preview-staging`  
5. Navigation / Expo Router — zasebna faza  
6. Native push M4 — zasebna faza  
7. Expo SDK 59+ — **ne** u ovoj iteraciji  

**Rollback:** revert `mobile/package.json` + `package-lock.json` + `app.json`; EAS channel ostaje na starom binaryju (`runtimeVersion: appVersion`).
