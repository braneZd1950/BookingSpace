# Staging — Render + Atlas

Indeks: [README.md](../README.md) · Deploy: [17-render-deploy.md](../17-render-deploy.md) · Env: [22-render-env-checklist.md](../22-render-env-checklist.md) · DR: [../database/DISASTER_RECOVERY.md](../database/DISASTER_RECOVERY.md)

**Status (Faza 6–8):** blueprint u `render.yaml` (`blizari-staging`). **Ops mora** stvoriti Atlas bazu i Render servis / povezati Blueprint — kod ne može samostalno provisionati cloud. Go/no-go: [LAUNCH_GATE.md](LAUNCH_GATE.md).

---

## Ops handoff (redoslijed vlasnika)

```text
1. Atlas: baza blizari_staging + readWrite app user + read backup user
2. Render: Blueprint / servis blizari-staging + odvojene tajne
3. Health + ručni smoke (login, studio, 1 rezervacija)
4. Ručni Backup B na staging URI → .enc
5. Restore drill na privremeni/staging URI → upišite red u DISASTER_RECOVERY
6. (Opcionalno) vars.BACKUP_JOB_ENABLED=true nakon uspješnog ručnog prolaza
```

---

## Zašto staging

| Bez staginga | Sa stagingom |
| --- | --- |
| Restore drill na produ | Restore na `blizari_staging` |
| Test env promjena na pravim podacima | Odvojeni `MONGO_URI` |
| Smoke samo lokalno / memory Mongo | Realan Render + Atlas put |

---

## Atlas checklist

1. Nova baza (ili novi cluster) npr. `blizari_staging` — **nije** produkcijski `MONGO_URI`.
2. App user `readWrite` samo na staging bazi; Backup user `read` (vidi [DATABASE_SECURITY](../database/DATABASE_SECURITY.md)).
3. Network Access: isti pristup kao produ (allowlist / privremeni `0.0.0.0/0` s datumom).
4. **Nikad** `seed:demo` ako baza ikad sadrži prave podatke; za čisti staging seed je OK.

---

## Render checklist (`blizari-staging`)

Blueprint već ima servis u `render.yaml`. Na Dashboardu:

1. New → Blueprint (ili dodaj servis iz istog yaml-a).
2. Postavi **odvojene** tajne (ne kopiraj produkcijski `JWT_SECRET` / `EXPORT_SEAL_SECRET` / `MONGO_URI` ako možeš izbjeći).
3. `CLIENT_ORIGIN` / `VITE_API_URL` = staging URL (npr. `https://blizari-staging.onrender.com`).
4. `VITE_APP_MODE=staging` (opcionalno; PDF/oznake).
5. Cloudinary: zasebni folder / cloud ili isti cloud s `bookingspace-staging/` prefiksom.
6. SMTP: test inbox ili isključeno (dev mail log).
7. Health: `GET /api/health` → `{"ok":true}`.

---

## Nakon podizanja

1. Ručni smoke: login, studio, jedna rezervacija.
2. Backup B restore drill → zapiši u [DISASTER_RECOVERY](../database/DISASTER_RECOVERY.md) evidenciju.
3. `npm run smoke` usmjeri na staging URL kad je spreman.

---

## Što Faza 6 **ne** radi automatski

- Plaćanje Render/Atlas računa
- Kreiranje Atlas projekta
- Popunjavanje tajni na Dashboardu
- Automatski promote staging → produ
