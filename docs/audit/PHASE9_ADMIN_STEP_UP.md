# Faza 9 — ADMIN step-up password

Datum: 2026-12-13 · Audit: [FULL_PROJECT_AUDIT.md](FULL_PROJECT_AUDIT.md) · Policy: [SECURITY_POLICY §2](../security/SECURITY_POLICY.md)

| Stavka | Status | Napomena |
| --- | --- | --- |
| `assertStepUpPassword` | Gotovo | `server/src/utils/stepUpPassword.js` |
| Promjena uloge (platform staff create/update/remove) | Gotovo | `confirmPassword` u bodyju |
| Puni export seal | Gotovo | `/analytics/platform/exports/seal` |
| Audit događaj `admin_step_up` | Gotovo | UsageEvent |
| UI potvrda | Gotovo | AdminStaffPage + ArchiveExportButton |
| Testovi | Gotovo | `server/test/security-phase9.test.js` |
| Brisanje tenanta API | N/A | Endpoint još ne postoji — kad se doda, obavezan step-up |

## Kodovi grešaka

| Code | HTTP | Značenje |
| --- | --- | --- |
| `STEP_UP_REQUIRED` | 401 | Nedostaje `confirmPassword` |
| `STEP_UP_FAILED` | 401 | Kriva lozinka |
| `STEP_UP_UNAVAILABLE` | 403 | Račun bez `passwordHash` (npr. samo Google) |

```bash
npm run test:security
# uključuje security-phase9.test.js
```
