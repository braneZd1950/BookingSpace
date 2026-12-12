# Security audit notes — Phase 3 (code)

Datum: 2026-12-12 · Veza: [FULL_PROJECT_AUDIT.md](FULL_PROJECT_AUDIT.md) · [PLATFORM_SECURITY_PROGRAM.md](../PLATFORM_SECURITY_PROGRAM.md)

## Implementirano u kodu

| Stavka | Status | Gdje |
| --- | --- | --- |
| Per-email login / forgot lockout (8 / 15 min, hash emaila) | Gotovo | `server/src/utils/authAttemptLimiter.js`, `auth/service.js` |
| Jače pravilo lozinke (10+ upper/lower/digit/symbol) | Gotovo | `shared/passwordPolicy.js`, auth schema, web + mobile UX |
| `E2E_DISABLE_RATE_LIMIT` ignoriran u production | Gotovo | `server/src/middleware/rateLimit.js` |
| ADMIN cross-tenant access audit (`admin_tenant_access`) | Gotovo (log) | `server/src/modules/access.js` + `UsageEvent` |
| Cloudinary obavezan u production | Gotovo (error) | `server/src/config/productionGuard.js` |
| Step-up password za destruktivne ADMIN akcije | Odgođeno | Ostaje u programu (korak 2.2) |

## Testovi

- `server/test/security-phase3.test.js` — policy, lockout, ADMIN audit, rate-limit guard
- `server/test/production-guard.test.js` — Cloudinary missing
- Pokreni: `npm run test:security` i `npm --prefix server test -- --test-name-pattern=productionGuard`

## Ostaje izvan koda (vlasnik / ops)

- Produkcijski `MONGO_URI` odvojen od lokalnog testa
- Atlas scoped users, network allowlist, backup
- Vanjski šifrirani dump + restore vježba
- MFA za admine (kasnije)
