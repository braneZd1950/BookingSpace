# Blizari — conversion optimization

Indeks: [README.md](../README.md) · Product: [../business/PRODUCT_STRATEGY.md](../business/PRODUCT_STRATEGY.md) · Pilot: [../24-closed-pilot.md](../24-closed-pilot.md)

**Status:** Faza 7 — dokument. **Bez** izmjene cijena, CTA labela ili hero copyja u kodu bez odobrenja. Eksperimenti ispod su prijedlozi.

---

## Funnel (sadašnje stanje)

```text
Marketing landing (/ , /za-koga-…, /cijene)
    → CTA “Isprobajte Blizari” → /register (partner)
        → /postavljanje (setup wizard)
            → /stranica (owner shell)
                → dodaj uslugu + članove
                    → član self-book na /s/:slug
```

Sekundarni ulaz: član invite mail → login → `/s/:slug`.  
Mobile: isti API; APK preview za član/vlasnik (vidi closed pilot).

---

## Koraci i trenutni “trenje”

| Korak | Što radi | Poznato trenje |
| --- | --- | --- |
| Landing → register | Jasan CTA | Ne obećavati offline featuree |
| Register partner | Business signup | Password policy (10+ / complexity) — UX hint već postoji |
| Setup wizard | Niche, sati, usluga | Mora završiti barem 1 uslugu |
| Članovi | Invite / privremena lozinka | Ovisi o SMTP |
| Self-book | ACTIVE članarina + sati | Stacked memberships; expire job sada piše EXPIRED |
| Mobile | Paritet book/settings | Emulator / APK instalacija |

---

## North-star (pilot)

**Aktivni studio tjedan:** ≥1 owner login + ≥3 uspješne rezervacije (web ili mobile) u 7 dana.

Ne optimizirati “broj registracija” ako nema rezervacija.

---

## Prijedlozi eksperimenata (samo uz OK)

Prioritet = utjecaj × niska cijena izmjene. **Ne implementirati ovdje.**

1. **Setup empty-state CTA** — ako nema usluge, jedan gumb “Dodaj prvu uslugu” (copy odobriti).  
2. **Post-register checklist** (3 stavke: usluga, sati, član) — UI, ne email spam.  
3. **SMTP smoke u go-live** — invite mail fail = najveći drop-off; checklist već u 22/24.  
4. **Pricing page** — ostaje “pilot besplatno”; ne A/B cijenama dok nema cjenika.  
5. **Online / payments** — uključiti tek nakon flag + debit/UX odobrenja (ne kao conversion “hack”).

---

## Što ne dirati bez razloga

- Hero composition / brand-first pravila (FE design rules).  
- Discover kao paid acquisition.  
- Dark patterns (fake urgency, skriveni otkaz).  
- SEO title bait koji nije u proizvodu.

---

## Instrumentacija

| Signal | Gdje |
| --- | --- |
| Register / tenant_created | UsageEvent / analytics |
| booking_created | UsageEvent |
| Consent | `POST /consent` |
| GA4 | samo nakon privole |

Ne logirati PII u Sentry/GA.

---

## Definition of done za “bolju konverziju”

- Partner završi setup bez podrške u < 30 min.  
- Prvi član uspješno self-booka isti dan.  
- Nema ticketova “gdje je naplata / online video” zbog marketing mismatcha.

---

## Povezano

- SEO: [SEO_STRATEGY.md](SEO_STRATEGY.md)  
- Audit M-02: [../audit/FULL_PROJECT_AUDIT.md](../audit/FULL_PROJECT_AUDIT.md)
