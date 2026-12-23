# Eskaripelit

Esikoulun (6–7 v.) matematiikka- ja lukivalmiuspelit iPadille (vaaka & pysty) ja 65" Clevertouch-taululle. Täysin offline-toimiva PWA ilman seuranta- tai henkilötietoja (zero PII).

## Pelit

### Matikka
- **Subitisaatio** — Hahmota lukumäärä yhdellä silmäyksellä (`1–5` / `1–10`; pisteet, kymppiruudukko, nopat; esitysaika `2 s` / `1 s` / `0,7 s`).
- **Vertailu** — Kumpi on enemmän, vähemmän tai `> = <` (`1–5` / `1–10` / `1–20`; pisteet, kymppiruudukko, nopat, numerot).
- **Lukusuora** — Sijoita, arvioi ja tee hyppyjä lukusuoralla (`0–10` / `0–20` / `0–100`; asteikko `Viivat` / `Puoliväli` / `Tyhjä`).
- **Lukujonot** — Järjestä luvut, etsi puuttuva luku tai laske askelin (`0–10` / `0–20` / `0–100`; askel `2`, sekä `5` ja `10` välillä `0–100`; suunta `Eteen` / `Taakse`).
- **Sarjoittaminen** — Jatka säännönmukaista sarjaa (`Jatka`), täydennä puuttuva (`Puuttuva`: `AAB · ABC` / `AABB · ABCD`) tai ratkaise kuvamatriisi (`Matriisi`: `2×2` / `3×3`).
- **Laskut** — Yhteen- ja vähennyslaskut, puuttuva luku ja kymppiparit ThinkMathin 2×5-kymppiruudukolla (`Tapa`: `Laske` / `Puuttuva` / `Kymppiparit`; `Luvut`: `1–5` / `1–10`; `Lasku`: `+` / `−` / `+ −`; `Tuki`: `Ruudukko` / `Ei`).
- **Laskumato** — Kosketusvedolla koottavat tavoitesummat 6×6-ruudukolla, jossa tavoitesumma on keskellä isossa 2×2-ruudussa (`Luvut`: `1–5` / `1–10` / `1–20`; 4 erillistä ratkaisua ruudukkoa kohti, 4 ruudukkoa kierroksessa). Ei juoksevaa summaa vedon aikana — vapaasti 2–5 yhteenlaskettavaa, selkeät värikynämäiset silmukat (salvia, taivas, laventeli, marja) ja rehellinen loppusumma vapautettaessa.
- **Kello** — Lue pyöreää kelloa tai aseta aika kiertämällä rullaa kellon alla (`Kellonajat`: `Tasatunnit` / `Puolet` / `Sekoitus`; `Tapa`: `Lue` / `Aseta`). Vastaukset ovat puhuttua suomea (`PUOLI 4`), ja oikean vastauksen jälkeen näkyy digitaalinen aika (`3:30`). Molemmat viisarit liikkuvat aina yhdessä kuten oikeassa kellossa.

### Kirjaimet
- **Tavutus** — Taputa sanan tavut rytmissä 84 kuvitetun sanan pakalla ja marimba-äänillä (`Tavut`: `1–3` / `1–4` / `1–6`; `Kierros`: `8` tai vapaa yhteistuokio).
- **Puuttuva kirjain** — Yhdistetty äänne- ja kirjainpeli (`Tapa`: `Alku` / `Loppu` / `Sekoitus`; `Sanat`: `Lyhyet` 3–6 kirjainta / `Kaikki`; `Kierros`: `8` tai vapaa yhteistuokio) 84 kuvitetun sanan pakalla.
- **Tavut sekaisin** — Rakenna sana sekaisin olevista tavuista (`Tavut`: `2` / `3+`; `Lisätavu`: `Ei` / `Kyllä` vain `3+`-tilassa; `Kierros`: `8` tai vapaa yhteistuokio) 84 kuvitetun sanan pakalla, lyhyellä tavuviivasillalla ja koko sanan häivytyksellä.
- **Etsi kuva** — Etsi neljästä kuvasta se, joka sopii alkukirjaimeen, alkutavuun tai sanaan (`Tapa`: `Alku` `K` / `Tavu` `KA` / `Sana` `KALA` / `Kuva → sana`; `Sanat`: `Lyhyet` 3–6 kirjainta / `Kaikki`; `Kierros`: `8` tai vapaa yhteistuokio). `Sana`-tilassa mukana on toinen samalla kirjaimella alkava kuva, jos sellainen löytyy, joten pelkkä ensimmäinen kirjain ei riitä. `Kuva → sana` on sama toisin päin: kuvalle etsitään oikea sana neljästä samannäköisestä (`KALA`, `KANA`, `PALA`, `KYLÄ`).

Katso tarkempi tiekartta ja suunnitteluperiaatteet tiedostosta [`ROADMAP.md`](./ROADMAP.md).

## Käyttö luokassa

1. **Opettajan tilavalitsin (oikea yläkulma):** Valitse tila avattavasta kuvakevalikosta:
   - **Opettaja:** Napauta pelikuvaketta avataksesi pelin asetukset ja käynnistä peli `Pelaaja`-tilassa.
   - **Taulu:** Napauta pelikuvaketta avataksesi asetukset yhteistaulun `Taulu`-tilaan (opettajajohtoinen näyttö ja eteneminen, isot tekstit ja vastausmerkit takariviin asti).
   - **Lapsitila:** Valitse pysäkille mukaan otettavat pelit kulman merkistä, säädä tarvittaessa pelikohtaiset asetukset (`OK`) ja lukitse näkymä **`Valmis`**-painikkeella.
2. **Lukittu lapsitila (`🔒`):** Oikeassa yläkulmassa näkyy vain hillitty `🔒`-kuvake (avaa takaisin Lapsitila-valmisteluun pitämällä pohjassa ~2 s; valmisteleva Lapsitila lukittuu myös automaattisesti 60 s toimettomuuden jälkeen). Lapsi käynnistää pelin yhdellä napautuksella aina `Pelaaja`-tilassa.
3. **Pysäkkiseuranta (`✓`):** Valmiiksi pelatut pelit saavat istuntokohtaisen vihreän `✓`-leiman. Kun näkyvissä on vähintään kaksi peliä, jokainen peli pelataan kerran ennen vapaata uudelleenpeluuta. Leimat nollautuvat opettajan **`Nollaa`**-painikkeella tai 20 minuutin tauon jälkeen.
4. **Offline-käyttö:** Palvelutyöntekijä lataa kaikki tiedostot yhteen versioituun välimuistiin. Päivitykset otetaan käyttöön vasta päävalikkoon palatessa, ei koskaan kesken pelin.

## Kehitys ja tarkistukset

```bash
# Päivitä sw.js-välimuistin SHA-256-tarkistussumma muutosten jälkeen
node scripts/sync-sw-cache.mjs

# Aja kaikki UI-, token-, SW-hash-, CVD- ja 1 000 kierroksen reiluustestit
node scripts/check-ui.mjs
```

Katso tekniset yksityiskohdat tiedostosta [`ARCHITECTURE.md`](./ARCHITECTURE.md) ja tulevat kehitysaskeleet tiedostosta [`ROADMAP.md`](./ROADMAP.md).
