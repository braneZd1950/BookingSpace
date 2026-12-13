# Blizari — SEO strategija

Indeks: [README.md](../README.md) · Product: [../business/PRODUCT_STRATEGY.md](../business/PRODUCT_STRATEGY.md) · Kod: `client/src/lib/seo.js`, `seoCopy.js`

**Status:** Faza 7 — dokument. **Ne mijenja** title/description/CTA u kodu bez odobrenja.

---

## Cilj

Organski dolazak vlasnika studija na Blizari (HR) koji traže **online rezervacije / članarine / studio softver** — bez lažnih obećanja o Stripeu, online videu ili blagajni UI.

---

## Što već radi (stack)

| Element | Stanje |
| --- | --- |
| Meta + JSON-LD | `seo.js` + `SeoHead` |
| Copy katalog | `seoCopy.js` (odvojeno radi Sonar CPD) |
| Prerender | Vite build + `client/scripts/prerender-seo.mjs` |
| Sitemap / canonical | `VITE_SITE_URL` + public sitemap |
| Landing putanje | `/`, `/cijene`, `/za-koga-je-blizari/*`, `/funkcionalnosti/*`, legal |

**Pravilo M-01:** Features hub lead već kaže “Samo ono što je dostupno u pilotu”. Držati to pri novim stranicama.

---

## Primarne namjere (keyword smjerovi)

Ne kupujemo Ads u ovoj fazi; organski fokus:

1. **Fitness / pilates studio rezervacije** (HR)  
2. **Članarine + termini** softver za studio  
3. **Vlastita stranica studija** (ne marketplace)  

Sekundarno (nakon dokazanog ICP-a): saloni / wellness — copy već postoji u `AUDIENCE_ROWS`, ali **ne** forsirati kao glavni ICP.

---

## Struktura sadržaja (postojeća)

```text
/                          → brand + CTA Isprobajte Blizari
/cijene                    → pilot besplatno (ne izmjenjivati bez OK)
/za-koga-je-blizari        → hub + audience landings
/funkcionalnosti           → hub + feature landings (pilot-aware)
/s/:slug                   → tenant site (indexable per studio; ne PII)
/otkrij                    → opt-in katalog (ne “katalog konkurencije”)
```

Tenant stranice: indeksirati samo ono što studio želi javno; ne curiti članove.

---

## Do’s / Don’ts

| Do | Don’t |
| --- | --- |
| Sinkati copy s `ONLINE_ENABLED` / `PAYMENTS_UI_ENABLED` | Objaviti “online treninzi” / “plaćanje karticom u appu” dok je flag off |
| Koristiti lokalne HR fraze i studio-jezik | Generički engleski SaaS buzz |
| Jedan H1, jedan CTA na marketing first viewport | Stat strips / multi-CTA hero (FE design rules) |
| Ažurirati sitemap uz nove javne rute | Indexirati `/stranica`, auth, admin |
| `noindex` na app shell / reset lozinke | Indexirati token URL-ove |

---

## Tehnički checklist (ops / deploy)

1. `VITE_SITE_URL` = kanonski HTTPS origin.  
2. Nakon izmjene `VITE_*`: Clear build cache na Renderu.  
3. Search Console (opcionalno `VITE_GOOGLE_SITE_VERIFICATION`) tek na vlastitoj domeni.  
4. Prerender u CI/build mora proći (`npm run build` client).  

---

## Mjerenje (lagano)

- Search Console: impress + click na brand + “rezervacije studio” queryjeve (kad domena/GSC postoji).  
- GA4 samo uz consent (`VITE_GA_MEASUREMENT_ID`).  
- Ne optimizirati SEO na štetu privatnosti (occupancy bez PII ostaje).

---

## Budući sadržaj (zahtijeva odobrenje)

- Blog / vodiči (“kako uvesti self-book”) — samo ako partneri pitaju.  
- Case study 1. pilota — uz pisanu dozvolu studija.  
- Cjenik nakon pilota — **nova** stranica copy, ne tihi rewrite “besplatno”.

---

## Povezano

- Conversion: [CONVERSION_OPTIMIZATION.md](CONVERSION_OPTIMIZATION.md)  
- Audit M-01, M-04: [../audit/FULL_PROJECT_AUDIT.md](../audit/FULL_PROJECT_AUDIT.md)
