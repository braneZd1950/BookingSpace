# Blizari — migracije i indeksi

Indeks: [README.md](../README.md) · Sigurnost baze: [DATABASE_SECURITY.md](../DATABASE_SECURITY.md) · Backup: [BACKUP_POLICY.md](../BACKUP_POLICY.md)

**Status:** Faza 4 — politika. Nema odvojenog migration runnera (npr. migrate-mongo); sheme su u Mongoose modelima.

---

## Pravila

1. **Produkcija ne radi `autoIndex`.** `server/src/config/db.js` gasi autoIndex kad je `NODE_ENV=production`.
2. **Indeksi se deployaju eksplicitno:** nakon shema-promjene na produ pokreni  
   `npm --prefix server run db:sync-indexes`  
   (koristi `Model.syncIndexes()` za sve učitane modele).
3. **Podatkovne migracije** (rename polja, backfill, status flip) idu kao **jednokratne skripte** u `server/scripts/` s:
   - dry-run zastavicom gdje ima smisla
   - logom broja matched/modified
   - zabranom `seed:demo` na produ
4. **Nikad** ne prepisuj produkcijsku bazu iz backupa bez DR postupka ([DISASTER_RECOVERY.md](../DISASTER_RECOVERY.md)).
5. Prije destruktivne migracije: Backup B dump + restore smoke na staging.

---

## Checklist za novi indeks

1. Dodaj indeks u Mongoose shemu (`schema.index(...)`).
2. Lokalno / staging: restart API (autoIndex uključen izvan produ) ili `db:sync-indexes`.
3. Produ: deploy koda → `db:sync-indexes` s produkcijskim `MONGO_URI` (Render one-off / ops shell).
4. Provjeri u Atlasu da indeks postoji; prati slow query ako je velika kolekcija.

---

## Checklist za podatkovnu skriptu

1. Staging restore ili kopija.
2. Skripta s `NODE_ENV` / URI eksplicitno postavljenim.
3. Brojači prije/poslije.
4. Zapiši SHA / datum u PR opis.

### Postojeći jobovi (nisu “migracije”, ali mijenjaju podatke)

| Skripta / job | Što radi |
| --- | --- |
| `npm --prefix server run memberships:expire` | `ACTIVE` + `validUntil < danas` → `EXPIRED` |
| Boot scheduler (produ / `ENABLE_MEMBERSHIP_EXPIRE_JOB=1`) | isto, 1× dnevno |

---

## Što nije u opsegu

- Automatski down-migration / rollback generator
- Multi-tenant DB sharding
- Seat-CAS rezervacije (DB-06 — kasnije po volumenu)
