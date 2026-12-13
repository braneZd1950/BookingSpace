# Blizari — kontrola pristupa

Indeks: [README.md](../README.md) · Politika: [SECURITY_POLICY.md](SECURITY_POLICY.md) · Pravila: [10-security-rules.md](../10-security-rules.md)

Ovaj dokument **ne duplicira** pravila — kanonski izvor ostaje:

- [10-security-rules.md](../10-security-rules.md) — JWT, tenant izolacija, rate limit, password
- [SECURITY_POLICY.md](SECURITY_POLICY.md) — program (lockout, ADMIN audit, MFA plan)
- `server/src/modules/access.js` — `requireMember` / `assertTenantLinkedUser`
- Testovi: `npm run test:security`

## Sažetak modela

| Sloj | Pravilo |
| --- | --- |
| Auth | Bearer JWT + `tokenVersion` |
| Tenant | Ovlast iz `TenantUser` / ADMIN, ne iz body `tenantId` |
| ADMIN | Ulazak u studio logira `admin_tenant_access`; step-up lozinka još nije |
| Javno | `/s/:slug` bez upravljačkih API-ja |
