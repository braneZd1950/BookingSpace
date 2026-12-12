# Faza 4 — Database & performance (kod)

Datum: 2026-12-13 · Audit: [FULL_PROJECT_AUDIT.md](FULL_PROJECT_AUDIT.md)

| Stavka | Status | Napomena |
| --- | --- | --- |
| Backup B skripte | Gotovo | `npm run backup:mongo` / `backup:restore` |
| GHA backup workflow | Gotovo (opt-in) | `BACKUP_JOB_ENABLED=true` + secrets |
| Staging restore drill evidencija | Čeka ops | Treba staging Atlas (O-01 / Faza 6) |
| Membership expire | Gotovo | Job + CLI; booking i dalje filtrira po datumu |
| autoIndex off u prod | Gotovo | `db.js` + `db:sync-indexes` |
| Migrations policy | Gotovo | `docs/database/DATABASE_MIGRATIONS.md` |
| Online debit | Gotovo | `POST /online/:workoutId/play`; flag i dalje off |
