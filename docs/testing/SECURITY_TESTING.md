# Security testiranje

Kanonski: [23-e2e-deep-security.md](../23-e2e-deep-security.md) · [10-security-rules.md](../10-security-rules.md) · [audit/SECURITY_AUDIT.md](../audit/SECURITY_AUDIT.md)

```bash
npm run test:security
# uključuje security-phase3 (lockout, password, ADMIN audit)
```

CI: `.github/workflows/ci.yml` job `security` (+ Semgrep + npm audit).
