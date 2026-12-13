# Strategija testiranja

Kanonski izvori (bez dupliciranja):

- [23-e2e-deep-security.md](../23-e2e-deep-security.md) — matrica E2E + security
- [21-limits-testing.md](../21-limits-testing.md) — load / limits
- [audit/PHASE5_TESTING.md](../audit/PHASE5_TESTING.md) — zadnja regresija (Faza 5)
- Mobile: [../mobile/docs/e2e-maestro.md](../../mobile/docs/e2e-maestro.md)

## Naredbe

```bash
npm run test:security
npm --prefix server run test:ci
npm run test:client
npm run test:e2e:deep   # po potrebi E2E_API_PORT / PW_PORT ako je :4001 zauzet
```
