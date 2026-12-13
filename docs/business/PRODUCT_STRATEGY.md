# Blizari — product strategy

Indeks: [README.md](../README.md) · Vizija: [01-product-vision.md](../01-product-vision.md) · Status: [16-current-status.md](../16-current-status.md) · Roadmap: [12-roadmap.md](../12-roadmap.md) · Pilot: [24-closed-pilot.md](../24-closed-pilot.md)

**Status:** Faza 7 — dokument. Ne mijenja cijene, SEO copy ni feature flagove bez odobrenja.

---

## Jedna rečenica

Studio vodi članarine i termine na jednom mjestu; članovi rezerviraju sami — web i mobilno — bez WhatsApp/Excel kaosa.

---

## Pozicija

| | Blizari (pilot) |
| --- | --- |
| Tko | Mali fitness / pilates / yoga / Power Plate studiji (HR) |
| Što | Multi-tenant SaaS: auth, studio shell, self-book, članarine, staff, javna `/s/:slug` stranica, Expo app |
| Što nije | Marketplace koji “krade” klijente; Stripe u appu; blagajna UI; online video (flag off) |
| Cijena (sada) | Zatvoreni pilot **besplatno** — vidi `/cijene` copy; budući cjenik samo uz odobrenje |

---

## ICP (idealni kupac)

1. **Vlasnik studija** s 1 lokacijom, 20–200 članova, termini + paketi.  
2. Danas: WhatsApp / papir / Excel; želi self-book i pregled kapaciteta.  
3. Spreman na 1–2 tjedna zatvorenog pilota (web + opcionalno APK).

**Nije ICP u ovoj fazi:** lanci s više lokacija, saloni kojima treba samo “šalter bez članarine” (niša kasnije), marketplace / Otkrij kao glavni kanal rasta.

---

## Sadašnji proizvod (istina koda)

Kanonski: [16-current-status.md](../16-current-status.md).

**Uključeno:** auth (JWT, Google), owner `/stranica`, member `/s/:slug`, članarine, usluge+cijene, kalendar occupancy, staff, web push + consent, platform admin, arhivski izvoz, SaaS trial polja, mobile Expo (član + vlasnik).

**Isključeno (flag / namjerno):**

| Feature | Flag / stanje | Pravilo |
| --- | --- | --- |
| Online treninzi | `ONLINE_ENABLED=false` | Debit postoji u API-ju; UX/flag off dok se ne odobri |
| Blagajna UI | `PAYMENTS_UI_ENABLED=false` | Payment API postoji; UI ne u pilotu |
| Stripe | nije u upotrebi | Ne obećavati u marketingu |
| Custom DNS | samo slug | Kasnije |

---

## Ciljevi po horizontu

### H0 — Zatvoreni pilot (1–2 partnera)

- Dokazati dnevni booking loop (vlasnik + član web + 1 član na APK).  
- Stabilan Render URL + health; bez `seed:demo` na produ.  
- Feedback: što koči onboarding, što zbunjuje u članarinama.

**Metrika uspjeha (kvalitativno):** partner koristi Blizari ≥ 5 radnih dana zaredom za stvarne termine.

### H1 — Nakon pozitivnog pilota

Redoslijed iz [12-roadmap.md](../12-roadmap.md) — ne skakati na Stripe prije dokazanog bookinga:

1. Blagajna UI (ako studio traži zapis plaćanja)  
2. Native push / store track  
3. Waitlist / podsjetnici / custom domena  

### H2 — Monetizacija

- Objaviti pretplatu **tek** nakon odobrenog cjenika i obavijesti postojećih pilota.  
- Do tada SEO i landing ostaju “pilot besplatno” (postojeći copy).

---

## Principi odlučivanja

1. **Server je izvor istine** za rezervacije i pristup.  
2. **Jedna petlja prije širenja niša** — sport/fitness prvo.  
3. **Flag discipline** — marketing = ono što je uključeno.  
4. **Ne graditi marketplace rast** preko Otkrij na štetu privatnosti tenanta (opt-in).  
5. **Staging + backup** prije šireg launcha (Faza 4/6).

---

## Rizici proizvoda

| Rizik | Mitigacija |
| --- | --- |
| Obećanje online/naplate koje nije u pilotu | `seoCopy` + flagovi; review prije novih landinga |
| Preširok ICP (igraonice, wellness) | [15-niches](../15-niches-playroom-wellness.md) tek nakon sportskog dokaza |
| Cold start Render free | Komunikacija u pilotu; kasnije paid tier |
| Jedan superadmin JWT | SECURITY_POLICY; step-up još nije |

---

## Povezano

- Marketing: [../marketing/SEO_STRATEGY.md](../marketing/SEO_STRATEGY.md) · [../marketing/CONVERSION_OPTIMIZATION.md](../marketing/CONVERSION_OPTIMIZATION.md)  
- Audit M-01/M-02: [../audit/FULL_PROJECT_AUDIT.md](../audit/FULL_PROJECT_AUDIT.md)
