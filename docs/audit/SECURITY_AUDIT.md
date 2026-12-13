# Security audit notes

Datum: 2026-12-13 · Veza: [FULL_PROJECT_AUDIT.md](FULL_PROJECT_AUDIT.md) · [SECURITY_POLICY](../security/SECURITY_POLICY.md)

## Faza 3 — kod (gotovo)

| Stavka | Status | Gdje |
| --- | --- | --- |
| Per-email login / forgot lockout (8 / 15 min, hash emaila) | Gotovo | `server/src/utils/authAttemptLimiter.js`, `auth/service.js` |
| Jače pravilo lozinke (10+ upper/lower/digit/symbol) | Gotovo | `shared/passwordPolicy.js`, auth schema, web + mobile UX |
| `E2E_DISABLE_RATE_LIMIT` ignoriran u production | Gotovo | `server/src/middleware/rateLimit.js` |
| ADMIN cross-tenant access audit (`admin_tenant_access`) | Gotovo (log) | `server/src/modules/access.js` + `UsageEvent` |
| Cloudinary obavezan u production | Gotovo (error) | `server/src/config/productionGuard.js` |
| Step-up password za destruktivne ADMIN akcije | Odgođeno | [SECURITY_POLICY](../security/SECURITY_POLICY.md) §2 |

## Faza 4–5 — povezano

| Stavka | Status |
| --- | --- |
| Backup B skripte + opt-in GHA | Gotovo — restore drill čeka staging |
| Membership expire + online debit | Gotovo |
| Regresija `test:security` / Playwright deep | Zeleno — [PHASE5_TESTING.md](PHASE5_TESTING.md) |

## Faza 6 — ops / docs

| Stavka | Status |
| --- | --- |
| Staging blueprint (`blizari-staging`) | Gotovo u `render.yaml` + [STAGING.md](../deployment/STAGING.md) |
| Docs security/database mape | Gotovo (stubovi na starim pathovima) |
| CI dependency-review na PR | Gotovo |

## Testovi

```bash
npm run test:security
```

## Faza 8 — launch readiness

| Stavka | Status |
| --- | --- |
| [LAUNCH_GATE](../deployment/LAUNCH_GATE.md) | Gotovo |
| `npm run backup:crypto-selftest` | Gotovo (lokalni AES round-trip) |
| Crypto red u DR evidenciji | Gotovo |
| Atlas Mongo restore drill | Čeka staging |

## Ostaje van koda (vlasnik)

- Podignuti staging Atlas + Render tajne ([STAGING](../deployment/STAGING.md))
- Upisati prvi **Mongo** restore drill u [DISASTER_RECOVERY](../database/DISASTER_RECOVERY.md)
- Atlas scoped users / MFA na vendor računima
- ADMIN step-up lozinka (kad se odobri)
