# Faza 8 — Launch readiness / ops closure

Datum: 2026-12-13 · Audit: [FULL_PROJECT_AUDIT.md](FULL_PROJECT_AUDIT.md)

| Stavka | Status | Napomena |
| --- | --- | --- |
| Launch gate (go/no-go) | Gotovo | [deployment/LAUNCH_GATE.md](../deployment/LAUNCH_GATE.md) |
| Backup B crypto self-test | Gotovo | `npm run backup:crypto-selftest` |
| DR evidencija (lokalni crypto drill) | Gotovo | Red u [DISASTER_RECOVERY](../database/DISASTER_RECOVERY.md) |
| Staging cloud provision | Ops | [STAGING.md](../deployment/STAGING.md) — vlasnik |
| Atlas restore drill | Ops | Čeka staging URI |
| ADMIN step-up lozinka | → Faza 9 | [PHASE9_ADMIN_STEP_UP](PHASE9_ADMIN_STEP_UP.md) |
| Workflow IDE false-positive utišavanje | Gotovo | `.vscode/settings.json` + `@v4` tagovi |

## Što Faza 8 **nije**

- Plaćanje / kreiranje Atlas ili Render resursa
- Automatski promote staging → produ
- Uključivanje `ONLINE_ENABLED` / `PAYMENTS_UI_ENABLED`
- Major migracije (Vite 8, Helmet 9, TS)
