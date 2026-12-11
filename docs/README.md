# Dokumentacija — Blizari

Jednostavan indeks na hrvatskom. Počni od **što trebaš**, ne od broja datoteke.

Brand u aplikaciji: **Blizari**. Expo slug: `blizari`. Android package: `hr.blizari.app`.

---

## Brzi start

| Želim… | Idi ovdje |
| --- | --- |
| Pokrenuti lokalno | [Root README](../README.md#lokalno) → `npm run dev` |
| Znati što je gotovo (demo/pilot) | [16 — Status](16-current-status.md) |
| Ići u produkciju | [20 — Go-live](20-production-launch.md) |
| Postaviti Render env | [22 — Env checklist](22-render-env-checklist.md) |
| Razumjeti Render | [17 — Deploy](17-render-deploy.md) |
| Kompletno testiranje | [23 — E2E + security](23-e2e-deep-security.md) |
| Zatvoreni pilot (1–2 partnera) | [24 — Closed pilot](24-closed-pilot.md) |
| Sentry analiza (web/API/mobile) | [25 — Sentry pilot](25-sentry-pilot-analysis.md) |
| Zaštita baze / backup / DR | [DATABASE_SECURITY](DATABASE_SECURITY.md) · [BACKUP_POLICY](BACKUP_POLICY.md) · [DISASTER_RECOVERY](DISASTER_RECOVERY.md) |
| Odgovor na incident | [SECURITY_INCIDENT_RESPONSE](SECURITY_INCIDENT_RESPONSE.md) |
| Program sigurnosti (koraci) | [PLATFORM_SECURITY_PROGRAM](PLATFORM_SECURITY_PROGRAM.md) |
| Mobilna app (RN/Expo) | [../mobile/docs/README.md](../mobile/docs/README.md) |

```bash
cp .env.example .env
npm run dev    # web :5173 + API :4001
npm test
```

---

## Po ulozi

### Pilot / proizvod

1. [16 — Status](16-current-status.md)  
2. [12 — Roadmap](12-roadmap.md)  
3. [lean/README.md](lean/README.md) — faze 1–5 (5 = blagajna, **nije u demou**)  
4. [01 — Vizija](01-product-vision.md)  

### Deploy

1. [20 — Go-live](20-production-launch.md)  
2. [22 — Env](22-render-env-checklist.md)  
3. [17 — Render](17-render-deploy.md)  
4. [19 — Ops sigurnost](19-security-maintenance.md)  
5. [21 — Limits](21-limits-testing.md)  

### Razvoj

1. [11 — Kako raditi](11-cursor-instructions.md)  
2. [08 — FE rute](08-routes-frontend.md)  
3. [07 — API](07-api-spec.md)  
4. [03 — Baza](03-database.md)  
5. [lean/backend-status.md](lean/backend-status.md)  

### QA / sigurnost

1. [23 — Dubinski E2E + security](23-e2e-deep-security.md)  
2. [21 — Limits](21-limits-testing.md)  
3. [PLATFORM_SECURITY_PROGRAM](PLATFORM_SECURITY_PROGRAM.md) — redoslijed pojačanja  
4. [DATABASE_SECURITY](DATABASE_SECURITY.md) · [BACKUP_POLICY](BACKUP_POLICY.md) · [DISASTER_RECOVERY](DISASTER_RECOVERY.md) · [SECURITY_INCIDENT_RESPONSE](SECURITY_INCIDENT_RESPONSE.md)  
5. [../mobile/docs/e2e-maestro.md](../mobile/docs/e2e-maestro.md)  

---

## Svi dokumenti

### Svakodnevno

| Datoteka | Sadržaj |
| --- | --- |
| [16-current-status.md](16-current-status.md) | Što je shipped (demo/pilot) |
| [20-production-launch.md](20-production-launch.md) | Prva produkcija |
| [22-render-env-checklist.md](22-render-env-checklist.md) | Render Environment |
| [17-render-deploy.md](17-render-deploy.md) | Deploy |
| [08-routes-frontend.md](08-routes-frontend.md) | FE rute |
| [07-api-spec.md](07-api-spec.md) | REST |
| [23-e2e-deep-security.md](23-e2e-deep-security.md) | Test matrica |
| [24-closed-pilot.md](24-closed-pilot.md) | Zatvoreni pilot checklist |
| [25-sentry-pilot-analysis.md](25-sentry-pilot-analysis.md) | Sentry web/API/mobile |
| [lean/README.md](lean/README.md) | Lean faze |

### Referenca

| Datoteka | Sadržaj |
| --- | --- |
| [01](01-product-vision.md) | Vizija |
| [02](02-architecture.md) | Arhitektura |
| [03](03-database.md) | Baza |
| [04](04-booking-engine.md) | Motor rezervacija |
| [05](05-memberships-physical-payments.md) | Članarine / naplata (API; UI van pilota) |
| [06](06-tenant-website.md) | Javna stranica |
| [09](09-mvp-build-plan.md) | MVP acceptance |
| [10](10-security-rules.md) | Sigurnosna pravila |
| [11](11-cursor-instructions.md) | Razvojne upute |
| [12](12-roadmap.md) | Roadmap |
| [13](13-decisions.md) | Odluke (ADR) |
| [14](14-example-powerplate.md) | Primjer Power Plate |
| [15](15-niches-playroom-wellness.md) | Niše (kasnije) |
| [19](19-security-maintenance.md) | Ops sigurnost |
| [21](21-limits-testing.md) | Limits test |
| [DATABASE_SECURITY](DATABASE_SECURITY.md) | Atlas / DB zaštita |
| [BACKUP_POLICY](BACKUP_POLICY.md) | Dual backup politika |
| [DISASTER_RECOVERY](DISASTER_RECOVERY.md) | Oporavak |
| [SECURITY_INCIDENT_RESPONSE](SECURITY_INCIDENT_RESPONSE.md) | Incident runbook |
| [PLATFORM_SECURITY_PROGRAM](PLATFORM_SECURITY_PROGRAM.md) | Program sigurnosti korisnika i platforme |

### Lean

[lean/README.md](lean/README.md) · [backend-status](lean/backend-status.md) · phase-01 … phase-05

---

## Konvencije

- **Status** = [16](16-current-status.md)  
- **API / baza** = [07](07-api-spec.md) / [03](03-database.md) — ažuriraj uz kod  
- Tajne nikad u git  
- Ne `seed:demo` na produ  
- Blagajna / Stripe **nisu** dio demo/pilota  

Ne znaš odakle? → ovaj README → **Brzi start**.
