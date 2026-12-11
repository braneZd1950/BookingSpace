# Blizari — politika sigurnosnih kopija

Indeks: [README.md](README.md) · Baza: [DATABASE_SECURITY.md](DATABASE_SECURITY.md) · DR: [DISASTER_RECOVERY.md](DISASTER_RECOVERY.md) · Incident: [SECURITY_INCIDENT_RESPONSE.md](SECURITY_INCIDENT_RESPONSE.md)

**Status:** Faza 2 — politika i dizajn. Automatska skripta / cron = **Faza 3** (nakon odobrenja).  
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

## Format vanjskog backupa (cilj Faze 3)

```text
blizari-backup-YYYY-MM-DD.archive.gz.enc
```

Tok (konceptualno):

1. Spoji se **Backup** MongoDB userom (read-only), ne app adminom.
2. `mongodump` u archive formatu (MongoDB Database Tools).
3. Kompresija (gzip / ugrađeno u archive).
4. **Šifriranje** prije uploada (npr. AES-256-GCM; ključ `BACKUP_ENCRYPTION_KEY` ≠ `MONGO_URI` ≠ `JWT_SECRET`).
5. Upload na B2/S3 s credentialsima koji imaju **samo** put/write/list na backup bucket (idealno + Object Lock / immutability ako je dostupno i odobreno).
6. Zapiši status (ok / fail) + pošalji upozorenje na fail (mail i/ili Sentry).
7. Obriši lokalni privremeni file; primijeni retention na remote objekte.

**Pokretanje:** scheduled job (GitHub Actions `schedule` ili Render Cron) — **nikad** kao javni HTTP endpoint koji korisnik može triggerati.

---

## Preporučeni storage (trošak — orijentacija)

| Opcija | Zašto |
| --- | --- |
| **Backblaze B2** (preporuka za start) | Jeftin S3-compatible, jednostavan, dovoljan za male dumpove |
| AWS S3 + Object Lock | Ako već imaš AWS i želiš immutability |
| Google Drive / Dropbox / laptop | **Ne** kao jedina ili primarna Backup B |

Procjena za zatvoreni pilot (mala baza): tipično **&lt; nekoliko € / mjesec** storagea; točan iznos ovisi o veličini dumpa × retenciji. Ne uvoditi plaćeni SIEM zbog backupa.

### Env predložak (Faza 3 — ne commitati vrijednosti)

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

### Mjesečni drill (Faza 4+)

- [ ] Uzmi najnoviji `.enc`  
- [ ] Dekriptiraj → restore na test  
- [ ] Usporedi brojače / smoke  
- [ ] Zapiši trajanje (RTO vježba) i probleme  

---

## Što Faza 3 implementira (nakon odobrenja)

1. Skripta `mongodump` + encrypt + upload  
2. Retention cleanup  
3. Cron raspored  
4. Fail alert  
5. Kratke upute “kako ručno pokrenuti” u ovom dokumentu (dopuna)  
6. Ažuriranje `.env.production.example` **samo** komentarima / placeholderima za backup job (bez tajni)

**Faza 3 ne radi:** brisanje produkcije, plaćene usluge bez OK, mijenjanje app `MONGO_URI` bez odobrenja.

---

## Privremeno dok Faza 3 nije gotova

Do automatike:

1. Potvrdi Atlas Backup A.  
2. Jednokratno: ručni šifrirani dump na B2 (ops osoba) — čak i bez CI.  
3. Jedan test restore na non-prod.  
4. Zapiši datum u [24-closed-pilot.md](24-closed-pilot.md) / privatni ops sheet.

---

## Povezano

- [DATABASE_SECURITY.md](DATABASE_SECURITY.md) — Backup DB user, mreža  
- [DISASTER_RECOVERY.md](DISASTER_RECOVERY.md) — kad treba vratiti  
- [22-render-env-checklist.md](22-render-env-checklist.md) — app tajne (odvojeno od backup joba)  
