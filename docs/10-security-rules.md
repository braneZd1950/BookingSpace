# Sigurnosna pravila

Indeks: [README.md](README.md) · Program: [PLATFORM_SECURITY_PROGRAM.md](PLATFORM_SECURITY_PROGRAM.md) · Ops: [19-security-maintenance.md](19-security-maintenance.md) · Baza: [DATABASE_SECURITY.md](DATABASE_SECURITY.md) · Incident: [SECURITY_INCIDENT_RESPONSE.md](SECURITY_INCIDENT_RESPONSE.md) · Backend: [lean/backend-status.md](lean/backend-status.md)

Ova pravila su **obvezujuća**. Frontend ih ne smije zaobići.

---

## Autentikacija

- Lozinke: bcrypt (12 rundi)  
- JWT: `sub` + `tokenVersion` — bump na odjavu / promjenu / reset lozinke  
- Rate limit na auth i kreiranje rezervacija (vidi brute-force niže)  
- Ne logiraj lozinke ni tokene  
- Privremene lozinke samo e-poštom, **ne** u JSON-u  
- Produkcija: kraći život JWT-a (`JWT_EXPIRES_IN`, default `24h`)

## Brute-force i CSRF (stanje koda)

**Brute-force.** `server/src/modules/auth/routes.js` stavlja `authLimiter` (20 / 15 min) na login, register, Google, reset i promjenu lozinke, te `forgotLimiter` (8 / 15 min) na forgot-password. Ključ je IP (`server/src/middleware/rateLimit.js`). Dodatno, `authAttemptLimiter` broji neuspjeli login/forgot po hashu emaila (8 / 15 min). `E2E_DISABLE_RATE_LIMIT` se **ne** poštuje u `NODE_ENV=production`. U `NODE_ENV=test` express limiter je isključen osim uz `FORCE_RATE_LIMIT=1`.

Nema zaključavanja računa ni brojača neuspjelih prijava u `server/src/modules/auth/service.js` (`loginUser`). Napad s više IP-ova na isti email limiter ne zaustavlja. Odobreni sljedeći korak je kratki lock po hashu emaila (8 / 15 min, isti odgovor za nepostojeći račun, bez trajne blokade). Specifikacija: [PLATFORM_SECURITY_PROGRAM.md](PLATFORM_SECURITY_PROGRAM.md).

**CSRF — ne uvoditi cookie token.** Web drži JWT u `localStorage` i šalje `Authorization: Bearer` (`client/src/api/api.js`). Mobilna app drži JWT u SecureStore (`mobile/src/api/installTokenStorage.js`, `mobile/src/api/http.js`). Preglednik ne šalje taj token sam od sebe, pa klasični CSRF ne vrijedi. `credentials: true` u CORS-u (`server/src/app.js`) ne stvara sesijski kolačić. Stvarni rizik weba je krađa JWT-a preko XSS-a, ne CSRF. CSRF token dodati tek ako se auth prebaci na httpOnly cookie.

## Admin platforme

- Produkcija: samo uloga `ADMIN` / `PLATFORM_STAFF`  
- `ADMIN_EMAILS` = bootstrap **izvan** produkcije (ili eksplicitni flag)  
- Promote: `server/scripts/promote-super-admin.js`

## Izolacija studija

Svaki dokument studija ima `tenantId`.  
Server sam određuje dozvoljeni studio iz JWT konteksta.

```text
JWT → autorizirani studio → resource.tenantId mora odgovarati
```

Pogrešno: vjerovati `tenantId` iz bodyja.  
`GET /tenants/mine` za člana: **bez** OIB-a i punih internih booking postavki.

## Privatnost

Član vidi samo svoje rezervacije / članarine.  
Osoblje vidi samo članove **svog** studija.

## Booking i cijene

Prije inserta server **ponovno** računa dostupnost.  
Ne vjeruj frontend `available`, kapacitetu, statusu članarine ni cijeni.  
Pri uplati: plan i iznos validiraj na serveru; stvarni iznos spremi u payment/membership.

## Uploadi

MIME + magic bytes, veličina, formati.  
Cloudinary u produkciji.  
Plaćeni video **nije** javni static file — auth / signed ruta.

## GDPR (osnova)

Privatnost, uvjeti, brisanje računa, razumna retencija.  
Ne skupljaj podatke koji nisu potrebni za booking.
