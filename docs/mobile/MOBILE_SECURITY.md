# Blizari Mobile — Security Audit (READ-ONLY)

**Datum:** 2026-12-14  
**Opseg:** `mobile/` klijent + interakcija s Express API-jem  
**Pravilo:** Nema tajni u app paketu; server je izvor istine za tenant ovlasti.

---

## 1. Sažetak

| Područje | Ocena | Komentar |
| --- | --- | --- |
| JWT spremanje (native) | **Dobro** | `expo-secure-store` via `installNativeTokenStorage` |
| JWT (Expo web) | Prihvatljivo za preview | `localStorage` — ne tretirati kao produkcijski web auth |
| Logout / revoke | **Dobro** | `logout`, `logoutAll`, 401 → `clearToken` |
| Backend tajne u app | **Čisto** | Nema Mongo URI, admin ključeva, privatnih API secretima |
| Multi-tenant trust | **Uglavnom dobro** | Član ne šalje `tenantId` u book body; server mora enforcirati |
| Deep links | Nizak rizik danas | Nema `scheme` — površina napada mala |
| Native push | N/A | Nije shippano |
| Staging vs prod URL | **Slabost ops** | Preview i production EAS dijele isti Render URL |
| Upload / kamera | N/A | Nema local image upload |

---

## 2. Tokeni i sesija

**Implementacija**

- Ključ: `bookingspace.token`
- Native: `SecureStore.getItemAsync/setItemAsync/deleteItemAsync`
- Web Metro: `localStorage`
- Memory fallback ako storage padne

**Ponašanje**

- Login/register/google: spremi `token` / `accessToken`
- `http.js`: `Authorization: Bearer …` kad `auth !== false`
- 401 s postojećim tokenom (osim `INVALID_CREDENTIALS`): lokalni clear
- `logout` / `logoutAll` / `deleteMyAccount`: server poziv + lokalni clear (server greška ne blokira lokalni logout)

**Nema**

- Refresh token rotacije u mobilnom klijentu
- Certificate pinning
- Biometrija za otključavanje sesije

**Preporuka (nakon odobrenja):** ostati na SecureStore; ne premjestiti JWT u AsyncStorage; razmotriti biometriju tek uz product potrebu.

---

## 3. Tajne i konfiguracija

| Tip | U mobilnoj app? |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | Da (javni base URL — očekivano) |
| MongoDB connection | **Ne** |
| JWT signing secret | **Ne** |
| Cloudinary secret / admin | **Ne** |
| VAPID private | **Ne** (samo public key endpoint) |

EAS `env` u `eas.json` sadrži samo javni API URL. Produkcijski build **mora** imati `EXPO_PUBLIC_API_URL` (`config.js` baca grešku u release bez nje).

---

## 4. Multi-tenant i API povjerenje

| Tok | Klijentsko ponašanje | Očekivanje servera |
| --- | --- | --- |
| Član book | `serviceId` + slot; bez `tenantId` u body | Tenant iz membership / service |
| Studio book | `userId` člana + service/slot; `tenantId` u pathovima liste | JWT + TenantUser OWNER/STAFF |
| Liste | `listTenantBookings(tenantId)`, memberships, staff | 403 ako nije član tima |
| Discover / public | public tenant by slug | Javni podaci |

**Pravilo:** mobilna app **ne smije** tretirati korisnički uneseni `businessId`/`tenantId` kao dokaz ovlasti. Trenutačni member book tok to poštuje. Studio UI koristi `tenantId` iz `/tenants/mine` / session — i dalje ovisi o **API izolaciji** (pokrito server `security-tenant-isolation` suiteom).

---

## 5. Deep linking

- `app.json` nema `scheme` / intent filters.
- Nema OAuth redirect URI-ja u Expo configu za native Google (googleAuth API postoji; UI tok treba re-provjeriti prije store).

Kad se uvede deep link / magic link / OAuth:

- Validacija hosta i path allowliste
- Ne automatski trustati query `tenantId`
- HTTPS App Links / Universal Links uz verified domain

---

## 6. Dozvole (kamera, galerija, obavijesti)

Trenutačno **nisu** deklarirane u `app.json` — ispravno jer featurei nisu u kodu.

Pri dodavanju:

| Feature | Android | iOS |
| --- | --- | --- |
| Notifications | POST_NOTIFICATIONS (13+) | usage description + APNs |
| Image picker | READ_MEDIA_* / legacy storage | `NSPhotoLibraryUsageDescription` |
| Camera | CAMERA | `NSCameraUsageDescription` |

Ne tražiti dozvole unaprijed.

---

## 7. Mediji

- `mediaUrl` sanitizira nesigurne stringove; relativni `/uploads/…` resolvaju na API origin.
- Nema klijentskog uploada s mobitela → nema lokalne validacije tipova datoteka (server Cloudinary/path checks ostaju autoritativni za web upload).

---

## 8. Lokalni podaci

| Podatak | Spremište | Osjetljivost |
| --- | --- | --- |
| JWT | SecureStore (native) | Visoka |
| UI theme | `localStorage` (web path) | Niska |
| Session user u memoriji | React state | Srednja (nestaje na kill) |

Nema enkripcije SQLite / offline cachea (nema offline DB).

---

## 9. Production / staging

| Profil EAS | API URL (trenutačno) |
| --- | --- |
| preview | `https://bookingspaceapp.onrender.com/api` (pilot dok staging nije live) |
| preview-staging | `https://blizari-staging.onrender.com/api` (ops još nije provisionao — 404) |
| e2e-test | produkcijski API |
| production | produkcijski API |

**MS-01 (2026-12-14):** profili razdvojeni (`EXPO_PUBLIC_APP_ENV` + `preview-staging`). Dok `blizari-staging` nije podignut, preview namjerno gađa produ radi radnog APK-a.

---

## 10. Popis nalaza (prioritet)

| ID | Nalaz | P | Status |
| --- | --- | --- | --- |
| MS-01 | Preview/prod isti API URL | P2 | **Ublaženo** — `preview-staging` profil spreman; ops provision čeka |
| MS-02 | Nema native push — consent prefs postoje | P3 | Product M4 |
| MS-03 | Expo web JWT u localStorage | P3 | Prihvatljivo za Metro web |
| MS-04 | app.json splash schema / doctor fail | P2 | **Riješeno** (expo-splash-screen plugin, 2026-12-14) |
| MS-05 | Nema deep link hardening (nema scheme) | Info | Pratiti pri uvođenju |
| MS-06 | googleAuth bez potpune native OAuth config audita | P3 | Prije store Google login |
| MS-07 | Version mismatch package vs app.json | P3 | Release hygiene |

**Kritičnih tajni u mobilnom paketu: 0 (u ovom auditu).**
