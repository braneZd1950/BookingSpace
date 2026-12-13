# Launch gate — go / no-go

Indeks: [README.md](../README.md) · Go-live: [20-production-launch.md](../20-production-launch.md) · Staging: [STAGING.md](STAGING.md) · Audit: [audit/FULL_PROJECT_AUDIT.md](../audit/FULL_PROJECT_AUDIT.md)

**Svrha:** jedna tablica prije šireg javnog launcha (više od 1–2 zatvorena partnera). Zatvoreni pilot može ići sa “Pilot OK”; široki launch traži sve **Must** stavke zelene.

---

## Status (Faza 8)

| Razina | Značenje |
| --- | --- |
| **Pilot OK** | 1–2 partnera, strogi env, Cloudinary, bez Stripe/online flagova |
| **Launch OK** | Širi B2B acquisition; staging + restore drill dokazani |

Trenutačno: **Pilot OK** (kod + CI). **Launch OK** čeka ops (staging cloud + Atlas restore drill).

---

## Must (široki launch)

| # | Stavka | Dokaz | Status |
| --- | --- | --- | --- |
| 1 | Server `npm audit --omit=dev` bez critical/high | CI security job | Gotovo (Faza 2+) |
| 2 | Per-email login lockout + jaka lozinka | `test:security` / Faza 3 | Gotovo |
| 3 | ADMIN cross-tenant audit log | `admin_tenant_access` | Gotovo |
| 4 | Cloudinary obavezan u production | `productionGuard` | Gotovo |
| 5 | Backup B skripte + opt-in GHA | `scripts/backup/*`, `backup-mongo.yml` | Gotovo |
| 6 | Crypto self-test (AES round-trip) | `npm run backup:crypto-selftest` | Gotovo (Faza 8) |
| 7 | Staging Atlas + Render `blizari-staging` | [STAGING.md](STAGING.md) | **Ops** |
| 8 | Restore drill na staging URI | [DISASTER_RECOVERY.md](../database/DISASTER_RECOVERY.md) evidencija | **Ops** |
| 9 | CI zelen na `master` | GitHub Actions | Gotovo (pratiti) |
| 10 | Feature flag disciplina (ONLINE/PAYMENTS off dok nije spremno) | `studioFeatures` / SEO | Gotovo |

## Should (uskoro nakon launcha)

| Stavka | Napomena |
| --- | --- |
| ADMIN step-up lozinka za destruktivne akcije | Odgođeno (Faza 3/8) — audit log pokriva trag |
| Atlas least-privilege users + MFA na vendorima | [DATABASE_SECURITY](../database/DATABASE_SECURITY.md) |
| `BACKUP_JOB_ENABLED=true` + S3 tajne | Nakon uspješnog ručnog Backup B |
| Vite 8 / Helmet 9 / dotenv 18 / gradual TS | Major backlog — ne blokira pilot |

## Must not (prije launcha)

| Ne | Zašto |
| --- | --- |
| `seed:demo` na produ | Kontaminacija |
| Isti `JWT_SECRET` staging ↔ produ | Blast radius |
| Uključiti `ONLINE_ENABLED` bez debit regresije | Već debit u kodu — ipak smoke na stagingu |
| Auto-overwrite produ iz cron restorea | DR zlatno pravilo |

---

## Odlučivanje

```text
Sve Must zelene?  →  Launch OK (širi go-live po 20-production-launch.md)
Samo 1–6 + 9–10? →  Pilot OK (zatvoreni partneri)
Bilo što crveno u 1–5 ili 9? →  Stop deploy / rollback
```

Vlasnik potpisuje (datum + inicijali) u privatnom ops sheetu — ne u gitu.
