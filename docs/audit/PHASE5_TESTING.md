# Faza 5 — Testiranje (regresija)

Datum: 2026-12-13 · Okruženje: lokalni Windows, Node 22

| Suite | Naredba | Rezultat |
| --- | --- | --- |
| Security | `npm run test:security` | **41 pass** / 0 fail |
| Server CI | `npm --prefix server run test:ci` | **69 pass** / 0 fail |
| Client unit | `npm run test:client` | **40 pass** / 0 fail |
| Capacity race | `node --test server/test/booking-overlap-race.test.js` | **2 pass** / 0 fail |
| Playwright deep | `npm run test:e2e:deep` (porti 4011/4174) | **15 pass** / 0 fail |

## Napomene

- Lockout / ADMIN audit / password policy pokriveni u `server/test/security-phase3.test.js` (Faza 3).
- Phase 4 testovi (expire, online debit, backup crypto) ulaze u server `test:ci`.
- Playwright mora gađati ephemeral e2e API (`E2E_API_PORT` / `PW_API_URL`), ne lokalni `npm run dev` na :4001 — inače IP/email rate-limit daje lažne 429.
- Chromium browser: `npx --prefix client playwright install chromium` ako nedostaje.

## Van opsega Faze 5

- Mobile Maestro / emulator (T-03)
- Automatizirani restore drill protiv pravog Atlas staginga (T-02 / Faza 6)
