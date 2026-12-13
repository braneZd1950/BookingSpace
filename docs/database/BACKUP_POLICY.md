# Blizari — politika sigurnosnih kopija

Indeks: [README.md](../README.md) · Baza: [DATABASE_SECURITY.md](DATABASE_SECURITY.md) · DR: [DISASTER_RECOVERY.md](DISASTER_RECOVERY.md) · Incident: [SECURITY_INCIDENT_RESPONSE.md](../security/INCIDENT_RESPONSE.md)

**Status:** Faza 4 — skripte i workflow spremni. Faza 8 — `npm run backup:crypto-selftest` zelen. Ops mora postaviti tajne + jednom uspješno pokrenuti **Mongo** restore drill (evidencija u [DISASTER_RECOVERY.md](DISASTER_RECOVERY.md)).  
**Ne** spremaj nešifrirane dumpove na javne URL-ove, laptop kao jedinu kopiju, ni Render disk kao jedinu kopiju.

---

## Zašto dvije kopije

| Kopija | Gdje | Što štiti |
| --- | --- | --- |
| **A — Atlas** | MongoDB Atlas Cloud Backup / snapshots (prema planu) | Brzi restore unutar Atlasa; greška operatera; kratki outage |
| **B — Vanjska** | S3-compatible storage (preporuka: **Backblaze B2** ili AWS S3), **drugi račun** | Kompromis Atlas računa, brisanje clustera, greška u Atlas backup postavkama |

Jedna kopija = jedan račun koji može nestati. Dvije neovisne = preživljavanje većine realnih scenarija za mali SaaS.

---

## Ciljevi (za potvrditi testom, ne jamstvo)

| Metrika | Cilj | Kako mjeriti |
| --- | --- | --- |
| **RPO** | ≤ 24 h gubitka podataka | Uspješan dnevni vanjski backup |
| **RTO** | ≤ 4 h do radne aplikacije | Stopwatch na restore drillu (Faza 4) |

Ako Atlas plan nudi češći continuous backup, RPO unutar Atlasa može biti bolji — vanjski dump i dalje drži RPO ≤ 24 h prema vanjskom storageu.

---

## Retencija (početna politika)

| Tip | Učestalost | Čuvanje |
| --- | --- | --- |
| Atlas (A) | Prema Atlas planu | Prema Atlas pravilima |
| Dnevni vanjski (B) | 1× dnevno | 30 dana |
| Tjedni vanjski (B) | 1× tjedno (npr. nedjelja) | 90 dana |
| Mjesečni vanjski (B) | 1× mjesečno (1. u mjesecu) | 12 mjeseci |

Prilagodi kad poraste volumen / trošak; ne skraćuj ispod 7 dnevnih bez zapisa zašto.

---

## Format vanjskog backupa

```text
blizari-backup-YYYY-MM-DD.archive.gz.enc
```

Tok (implementirano):

1. Spoji se **Backup** MongoDB userom (read-only), ne app adminom (`BACKUP_MONGO_URI`).
2. `mongodump --archive --gzip` (MongoDB Database Tools).
3. **Šifriranje** AES-256-GCM (`scripts/backup/lib/cryptoArchive.mjs`; ključ `BACKUP_ENCRYPTION_KEY` ≠ `MONGO_URI` ≠ `JWT_SECRET`).
4. Opcionalni upload na B2/S3 preko AWS CLI (`BACKUP_S3_*`).
5. Lokalni retention na `BACKUP_OUT_DIR` (default 30 dnevnih `.enc`).
6. Obriši nešifriran archive lokalno (osim `BACKUP_KEEP_LOCAL=1`).

**Pokretanje:**

```bash
npm run backup:mongo
# restore na staging (ne produ):
RESTORE_MONGO_URI=… npm run backup:restore -- --file path/to/blizari-backup-YYYY-MM-DD.archive.gz.enc
```

GitHub Actions: `.github/workflows/backup-mongo.yml` (uključi s `BACKUP_JOB_ENABLED=true` + secrets).  
**Nikad** kao javni HTTP endpoint.

---

## Preporučeni storage (trošak — orijentacija)

| Opcija | Zašto |
| --- | --- |
| **Backblaze B2** (preporuka za start) | Jeftin S3-compatible, jednostavan, dovoljan za male dumpove |
| AWS S3 + Object Lock | Ako već imaš AWS i želiš immutability |
| Google Drive / Dropbox / laptop | **Ne** kao jedina ili primarna Backup B |

Procjena za zatvoreni pilot (mala baza): tipično **&lt; nekoliko € / mjesec** storagea; točan iznos ovisi o veličini dumpa × retenciji. Ne uvoditi plaćeni SIEM zbog backupa.

### Env predložak (ne commitati vrijednosti)

```text
BACKUP_MONGO_URI=          # read-only user, odvojen od app MONGO_URI
BACKUP_ENCRYPTION_KEY=     # dugačka slučajna tajna
BACKUP_S3_ENDPOINT=
BACKUP_S3_BUCKET=
BACKUP_S3_ACCESS_KEY=
BACKUP_S3_SECRET_KEY=
BACKUP_S3_REGION=          # ako treba
BACKUP_ALERT_EMAIL=        # ili osloni se na Sentry/SMTP admin
```

Ove varijable idu na **cron runner**, ne u Vite i po mogućnosti ne dijele isti “copy-paste” set kao web tajne na način da kompromis Render weba automatski da i brisanje backupa — idealno zaseban job env.

---

## Atlas Backup A — što provjeriti sad

U Atlas konzoli (ovisno o tieru):

- [ ] Je li Cloud Backup / Continuous Backup / Snapshot dostupan?
- [ ] Je li uključen?
- [ ] Koliki je retention na planu?
- [ ] Tko može restoreati (MFA na Atlas računu)?

Ako si na **M0** i nema pravog continuous backupa: Backup B postaje **obavezan** prije širenja pilota; Backup A = što god snapshot opcija dopušta + disciplinarna ručna kopija dok automatika nije gotova.

---

## Restore pravila (sažetak)

Pun postupak: [DISASTER_RECOVERY.md](DISASTER_RECOVERY.md).

1. Dekripcija samo na kontroliranom stroju / CI secret env.  
2. Prvo restore na **staging / privremeni** cluster ili lokalni test Mongo.  
3. Provjeri broj dokumenata (users, tenants, bookings, …) i smoke API.  
4. Produkcijski overwrite **samo** uz eksplicitnu pisanu potvrdu vlasnika.  
5. Nikad automatski cron koji prepisuje produkciju.

### Mjesečni drill

- [ ] Uzmi najnoviji `.enc`  
- [ ] `npm run backup:restore` na staging / privremeni cluster  
- [ ] Usporedi brojače / smoke (`GET /api/health`, login)  
- [ ] Zapiši trajanje (RTO vježba) u [DISASTER_RECOVERY.md](DISASTER_RECOVERY.md)  

**Kod ima skripte; prvi uspješan ops drill još treba evidenciju** (staging Atlas = Faza 6 / O-01).

---

## Povezano

- [DATABASE_SECURITY.md](DATABASE_SECURITY.md) — Backup DB user, mreža  
- [DISASTER_RECOVERY.md](DISASTER_RECOVERY.md) — kad treba vratiti  
- [22-render-env-checklist.md](../22-render-env-checklist.md) — app tajne (odvojeno od backup joba)  
