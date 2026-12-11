# Blizari — Disaster Recovery

Indeks: [README.md](README.md) · Backup: [BACKUP_POLICY.md](BACKUP_POLICY.md) · Baza: [DATABASE_SECURITY.md](DATABASE_SECURITY.md) · Incident: [SECURITY_INCIDENT_RESPONSE.md](SECURITY_INCIDENT_RESPONSE.md)

**Status:** Faza 2 — runbook. Brojevi RPO/RTO su **ciljevi** dok ih Faza 4 (restore drill) ne potvrdi.  
**Zlatno pravilo:** nikad automatski ne prepisuj produkcijsku bazu bez eksplicitne potvrde vlasnika.

---

## Ciljevi

| | Cilj | Napomena |
| --- | --- | --- |
| **RPO** | ≤ 24 h | Ovisi o uspješnom dnevnom Backup B (+ Atlas A) |
| **RTO** | ≤ 4 h | Od odluke “restore” do `GET /api/health` + login smoke |

Zatvoreni pilot: bolje imati sporiji, **ispravan** restore nego brzi overwrite krivom kopijom.

---

## Kontakti i pristupi (privatno, ne u gitu)

Drži izvan repozitorija (password manager / ops sheet):

- Atlas Project Owner (MFA)
- Render owner (MFA)
- Backup storage račun (B2/S3)
- `BACKUP_ENCRYPTION_KEY` lokacija
- SMTP / Cloudinary / Sentry admin
- Domeni / DNS (kad custom domena + Cloudflare)

---

## Scenarij A — MongoDB Atlas nedostupan

**Simptomi:** API 500 / timeout, Render log `MongoServerSelectionError`, health ne ok.

1. Provjeri [MongoDB Atlas Status](https://status.mongodb.com/) i Atlas konzolu (cluster paused? billing?).  
2. Provjeri Network Access (slučajno obrisana IP pravila?).  
3. Provjeri da `MONGO_URI` na Renderu nije slučajno promijenjen.  
4. Ako je regionalni outage: čekaj vendor ili failover prema Atlas docs za tvoj tier (ne improviziraj migrate bez backupa).  
5. Ako je cluster **obrisan** ili nepopravljiv → Scenarij B / restore iz Backup A pa B.  
6. Komuniciraj partnerima (kratko: “održavanje / baza, radimo na tome”) — bez tehničkih tajni.

---

## Scenarij B — Podaci obrisani ili oštećeni

**Primjeri:** netko dropao kolekciju, loš migration, ransomware-stil brisanja, greška skripte.

1. **Zaustavi štetu:** privremeno stavi servis u maintenance ili skaliraj down ako netko i dalje briše.  
2. **Ne** radi `seed:demo` na produ.  
3. Identificiraj “zadnju poznatu dobru” točku (Atlas snapshot vrijeme / vanjski dump datum).  
4. Restore **prvo na staging/test** cluster (vidi dolje “Postupak restore”).  
5. Validiraj (brojači + smoke).  
6. Tek nakon pisane potvrde: restore na produkciju ili cutover URI-ja.  
7. Rotiraj app DB lozinku ako je brisanje bilo zlonamjerno → [SECURITY_INCIDENT_RESPONSE.md](SECURITY_INCIDENT_RESPONSE.md).

---

## Scenarij C — Kompromitiran MongoDB korisnik

1. U Atlasu: **disable / rotate** lozinku kompromitiranog usera odmah.  
2. Provjeri Database Access audit (što je user radio).  
3. Ažuriraj Render `MONGO_URI` (novi password) → redeploy.  
4. Ako je bio **admin** user: pretpostavi najgore — pregledaj backupe, uključi Object Lock temu, rotiraj Backup B credentials ako su dijeljeni.  
5. Provjeri jesu li podaci mijenjani; po potrebi restore iz čiste točke.  
6. Zapiši incident.

---

## Scenarij D — Kompromitiran Render račun / servis

1. Promijeni Render lozinku + provjeri MFA + pregledaj members.  
2. Rotiraj **sve** env tajne koje su na servisu: `JWT_SECRET`, `EXPORT_SEAL_SECRET`, `MONGO_URI` password, SMTP, Cloudinary, VAPID, Sentry…  
3. Redeploy.  
4. Bump svih korisnika `tokenVersion` / forsiranje logouta (vidi incident doc).  
5. Ako napadač nije imao Backup B ključeve: vanjske kopije su i dalje dobre. Ako je imao — tretiraj Backup B kao sumnjiv; osloni se na Atlas A + offline kopije.  
6. Pregledaj deploy history i shell/cron ako postoji.

---

## Scenarij E — Kompromitirani API ključevi (Cloudinary, SMTP, VAPID, Sentry, Google)

1. Rotiraj kod **pružatelja** (ne samo u Render env).  
2. Ažuriraj Render env → clear cache deploy ako `VITE_*`.  
3. Cloudinary: pregledaj sumnjive uploadove / delete rules.  
4. SMTP: pregledaj abuse / poslani mail.  
5. VAPID: stari push subscriptioni mogu prestati raditi nakon rotacije — očekivano.  
6. Mongo nije nužno pogođen; ipak provjeri auth logove.

---

## Postupak restore (Backup B — vanjski)

*Detaljne naredbe dolaze u Fazi 3 uz skriptu; ovo je redoslijed.*

1. **Odaberi** datoteku: `blizari-backup-YYYY-MM-DD.archive.gz.enc`.  
2. Preuzmi na kontrolirani stroj (ne dijeljeni laptop bez diska enkripcije).  
3. **Integritet:** veličina / checksum ako ga čuvaš uz objekt.  
4. **Dekriptiraj** s `BACKUP_ENCRYPTION_KEY` (samo lokalno / secret env).  
5. Podigni **privremeni** Mongo (Atlas temporary cluster ili Docker) — **ne** produ.  
6. `mongorestore` u test bazu.  
7. **Provjere integriteta:**
   - broj `users`, `tenants`, `bookings`, `sessions` / termina (prilagodi imenima kolekcija)
   - jedan login owner + jedan član
   - `GET /api/health`
   - uzorak rezervacija za poznati tenant
8. Ako OK i odobreno: restore na produkcijski cluster **ili** preusmjeri `MONGO_URI` na novi cluster.  
9. Evidencija: tko, kada, koji dump, trajanje, rezultat.

### Restore iz Atlas Backup A

1. Atlas UI → Backup → Restore u **novi** cluster ili po Atlas uputama za in-place (oprez!).  
2. Preferiraj restore u novi cluster + cutover URI (lakši rollback).  
3. Iste validacije kao gore.  
4. Tek onda ugasi stari oštećeni cluster (nakon potvrde).

---

## Ponovno pokretanje aplikacije

1. Render: ispravan `MONGO_URI`, `CLIENT_ORIGIN`, SMTP.  
2. Deploy / restart.  
3. `GET https://…/api/health` → `{"ok":true}`.  
4. Ručni smoke: login, lista termina, jedna test rezervacija (ili read-only smoke na produ).  
5. `npm run smoke` protiv produ ako je okruženje stabilno ([24-closed-pilot.md](24-closed-pilot.md)).  
6. Sentry: stišaj flapping, potvrdi da nema URI-ja u eventima.

---

## Što raditi / ne raditi

| Da | Ne |
| --- | --- |
| Staging restore prvo | Auto-overwrite produ iz crona |
| Pisana potvrda vlasnika | Pogoditi “koji dump” bez datuma |
| Rotacija tajni nakon kompromisa | Commitati dekriptirani dump |
| Kratka komunikacija partnerima | Objaviti detalje napada javno odmah |

---

## Evidencija drillova

| Datum | Dump korišten | Trajanje | Rezultat | Napomena |
| --- | --- | --- | --- | --- |
| _(popuni u Fazi 4)_ | | | | |

---

## Povezano

- [BACKUP_POLICY.md](BACKUP_POLICY.md)  
- [SECURITY_INCIDENT_RESPONSE.md](SECURITY_INCIDENT_RESPONSE.md)  
- [20-production-launch.md](20-production-launch.md)  
