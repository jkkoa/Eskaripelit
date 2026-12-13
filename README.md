# Eskaripelit

Esikoulun (6–7 v.) matematiikka- ja lukivalmiuspelit iPadille ja 65" Clevertouch-taululle. Täysin offline-toimiva PWA ilman seuranta- tai henkilötietoja (zero PII).

## Pelit

### Matikka
- **Subitisaatio** — Hahmota lukumäärä yhdellä silmäyksellä (1–5 / 1–10 / 5–10; pisteet, lautaset, kymppiruudukko, sormet, nopat).
- **Vertailu** — Kumpi on enemmän, vähemmän tai `> = <` (1–5 / 1–10 / 5–10 / 1–20).
- **Lukusuora** — Sijoita, arvioi ja tee hyppyjä lukusuoralla (0–10 / 0–20 / 10–20 / 0–100).
- **Lukujonot** — Järjestä luvut, etsi puuttuva luku tai laske askelin (0–10 / 0–20 / 10–20 / 0–100).
- **Sarjoittaminen** — Jatka säännönmukaista sarjaa, täydennä puuttuva tai ratkaise kuvamatriisi.

### Kirjaimet
- **Tavutus** — Taputa sanan tavut rytmissä 60 kuvitetun sanan pakalla ja marimba-äänillä (8 sanan kierros tai `∞` yhteistuokioon).

## Käyttö luokassa

1. **1-painalluksen käynnistys:** Lapsi napauttaa pelin kuvaketta aloitusnäkymästä suoraan peliin (8 tehtävän kierros).
2. **Opettajan asetukset (`⚙`):** Pidä oikean yläkulman `⚙`-kuvaketta pohjassa (~0,45 s) valitaksesi pysäkin pelit, vaihtelutilan (`Vapaa` | `Kaikki kerran`), `Pelaaja` / `Taulu` -tilan sekä pelikohtaiset vaikeustasot.
3. **Pysäkkiseuranta (`✓`):** Valmiiksi pelatut pelit saavat istuntokohtaisen vihreän `✓`-leiman, joka nollautuu joko opettajan `Nollaa ✓` -painikkeella, kaikkien näkyvien pelien valmistuttua tai 20 minuutin tauon jälkeen.

## Kehitys ja tarkistukset

```bash
node scripts/check-ui.mjs
```

Katso tekniset yksityiskohdat tiedostosta [`ARCHITECTURE.md`](./ARCHITECTURE.md).
