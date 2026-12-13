# Blizari — odgovor na sigurnosni incident

Indeks: [README.md](../README.md) · DR: [DISASTER_RECOVERY.md](../database/DISASTER_RECOVERY.md) · Baza: [DATABASE_SECURITY.md](../database/DATABASE_SECURITY.md) · Ops: [19-security-maintenance.md](../19-security-maintenance.md)

**Status:** Faza 2 — runbook. Cilj: brzo smanjiti štetu, rotirati tajne, sačuvati dokaze, vratiti servis.  
**Ne** zapisuj lozinke, JWT-e, API ključeve ni pune osobne podatke u git, Slack javne kanale ili Sentry breadcrumbove namjerno.

---

## Što je “incident”

Bilo što od:

- sumnja na curenje `.env` / GitHub secret / Render env
- neovlašteni admin / platform staff pristup
- masovni failed login / credential stuffing
- pristup tuđem tenantu (authz bypass)
- kompromis Cloudinary / SMTP / Mongo usera
- ransomware-stil brisanja ili ucjena
- neočekivana izmjena DNS / domena (kad bude custom + Cloudflare)

---

## Ozbiljnost (brza klasifikacija)

| Razina | Primjer | Prva reakcija |
| --- | --- | --- |
| **P1** | Curenje `MONGO_URI` admin, brisanje baze, Render hijack | Odmah rotacija + eventualni maintenance |
| **P2** | Curenje JWT_SECRET, Cloudinary secret, SMTP | Rotacija isti dan |
| **P3** | Pojedinačni brute-force, lažni support mail | Rate limit / blok + praćenje |
| **P4** | Dependency CVE bez dokaza eksploatacije | Zakrpa u idućem deployu |

---

## Opći postupak (svih P1–P2)

### 1. Detektiraj i zabilježi

- Vrijeme (UTC + lokalno), tko je prijavio, što je viđeno  
- Render logovi, Sentry Issues, Atlas Activity (bez pasteanja tajni)  
- **Ne** briši logove dok ne sačuvaš export / screenshot metapodataka  

### 2. Sadrži štetu

| Akcija | Kad |
| --- | --- |
| Rotiraj pogođene tajne kod **pružatelja** pa u Renderu | odmah |
| Disable sumnjivog Atlas / Render usera | odmah |
| Maintenance / privremeni stop pisanja | ako i dalje teče šteta |
| Cloudflare block / WAF (kad postoji custom domena) | po potrebi |

### 3. Izbaci napadača iz sesija

Blizari koristi JWT + **`tokenVersion`** (nema zasebnog refresh-token storea kao primarni model):

- Bump `tokenVersion` za pogođene usere **ili** masovno ako je curio `JWT_SECRET`  
- Ako je curio **`JWT_SECRET`**: generiraj novi secret + redeploy → svi stari tokeni padaju  
- Ako je curio **`EXPORT_SEAL_SECRET`**: rotiraj; stari pečatirani exporti mogu biti nevaljani — očekivano  

```bash
# Primjer lokalnog generatora (vrijednost samo u Render env):
npm --prefix server run generate:jwt-secret
```

### 4. Procijeni podatke

- Jesu li čitani / mijenjani / brisani tenanti?  
- Treba li restore → [DISASTER_RECOVERY.md](../database/DISASTER_RECOVERY.md)  
- GDPR: ako su procurili osobni podaci partnera/članova, planiraj obavijest prema obvezi (privni pravni savjet — ovaj doc nije pravni savjet)  

### 5. Opôravi

- Redeploy s novim tajnama  
- Health + smoke ([24-closed-pilot.md](../24-closed-pilot.md))  
- Pojačaj monitoring 48–72 h  

### 6. Zaključi

Kratki zapis (privatno): uzrok, timeline, što rotirano, što ostaje otvoreno, follow-up (npr. sužavanje Atlas IP).

---

## Playbook po tipu

### A) Curenje tajni u gitu / chatu

1. Smatraj tajnu javnom.  
2. Rotiraj kod pružatelja.  
3. `git` history: ako je commitnut `.env`, rotacija je i dalje #1; po želji BFG/filter-repo kasnije (ne žuri s rewrite javnog historyja bez plana).  
4. Gitleaks / `git log` potvrda.  
5. Dodaj CI Gitleaks u Fazi 3 ako još nije.

### B) Sumnja na authz / tuđi tenant

1. Sačuvaj request ID / Sentry event.  
2. Ne “popravljaj u tišini” bez testa — reproduciraj na staging.  
3. Ako potvrđeno: patch + deploy + bump tokena pogođenih.  
4. Pregledaj audit logove rezervacija / članova za taj period.

### C) Brute-force / credential stuffing

1. Potvrdi da auth rate limit radi.  
2. Po potrebi privremeno stroži limit / Cloudflare rate rule (kad ima domenu).  
3. Ne otključavaj račune bez verifikacije vlasnika.  
4. Reset lozinke samo kroz službeni forgot-password mail.

### D) Kompromis admin / PLATFORM_STAFF

1. Demote / disable račun.  
2. Rotiraj JWT + pregledaj što je admin radio.  
3. `ADMIN_EMAIL_BOOTSTRAP=false` u produ — potvrdi.  
4. Promote novog admina samo poznatim postupkom (`promote-super-admin` / konzola).

### E) Kompromis Mongo / Render / API ključeva

Vidi scenarije C–E u [DISASTER_RECOVERY.md](../database/DISASTER_RECOVERY.md).

---

## Što logirati u normalnom radu (priprema)

Već postoji: Render logovi, Sentry (PII off u produ), rate limity.

**Cilj (Faza 3+, bez PII):**

| Događaj | Log / alert |
| --- | --- |
| Neuspješna prijava (agregat / throttled) | da |
| 403 na tuđi tenant | da (bez body PII) |
| Promjena role → ADMIN | da |
| Backup fail | da (kritično) |
| Promjena `MONGO_URI` hosta u runtimeu | ako detektabilno |

**Nikad:** password, raw JWT, `Authorization` header, SMTP pass, cijeli ID token.

---

## Komunikacija

| Publika | Poruka |
| --- | --- |
| Partneri (pilot) | Kratko, činjenice, bez spekulacije; “radimo na izolaciji / reset prijave” |
| Javnost | Samo ako treba; usklađeno s vlasnikom |
| Interno | Timeline + akcije |

Ne obećavaj “ništa nije procurilo” dok nisi provjerio.

---

## Checklist nakon P1

- [ ] Tajne rotirane kod providera + Render  
- [ ] MFA na Atlas + Render potvrđen  
- [ ] Sesije invalidirane (JWT secret i/ili tokenVersion)  
- [ ] Backup A/B status poznat (dirani?)  
- [ ] Health + smoke OK  
- [ ] Zapis incidenta (privatno)  
- [ ] Follow-up ticketi (IP allowlist, CI secret scan, …)

---

## Povezano

- [10-security-rules.md](../10-security-rules.md)  
- [19-security-maintenance.md](../19-security-maintenance.md)  
- [DATABASE_SECURITY.md](../database/DATABASE_SECURITY.md)  
- [BACKUP_POLICY.md](../database/BACKUP_POLICY.md)  
- [DISASTER_RECOVERY.md](../database/DISASTER_RECOVERY.md)  
