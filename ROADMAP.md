# Eskaripelit — Product Roadmap & Canonical Guardrails

Single source of truth for future development in `jkkoa/Eskaripelit` (supersedes all legacy `Matikkapelit`, `Kirjainpelit`, v6/v8 build specs, and completed Chunk 1–3 plans).

---

## 1. Current Lineup (Shipped & Verified)

### Matikka (8 games)
1. **Subitisaatio** (`games/subitisaatio/`) — `1–5` / `1–10`; `Pisteet`, `Ruudukko`, `Nopat`; `2 s` / `1 s` / `0,7 s`.
2. **Vertailu** (`games/lukumaarien-vertailu/`) — `1–5` / `1–10` / `1–20`; `Pisteet`, `Ruudukko`, `Nopat`, `Numerot`; `Enemmän` / `Vähemmän` / `> = <`.
3. **Lukusuora** (`games/lukusuora/`) — `0–10` / `0–20` / `0–100`; `Viivat` / `Puoliväli` / `Tyhjä`; `Sijoita` / `Arvioi` / `Hypyt`.
4. **Lukujonot** (`games/lukujonot/`) — `0–10` / `0–20` / `0–100`; `Järjestä` / `Puuttuva` / `Askeleet` (`2`, plus `5` & `10` on `0–100`); `Eteen` / `Taakse`.
5. **Sarjoittaminen** (`games/sarjoittaminen/`) — `Jatka` / `Puuttuva` (`AAB · ABC`, `AABB · ABCD`) / `Matriisi` (`2×2`, `3×3`).
6. **Laskut** (`games/yhteen-ja-vahennyslasku/`) — ThinkMath always-2×5 ten-frame addition, subtraction, change-unknown missing number & make-10 (`Tapa`: `Laske` / `Puuttuva` / `Kymppiparit`; `Luvut`: `1–5` / `1–10`; `Lasku`: `+` / `−` / `+ −`; `Tuki`: `Ruudukko` / `Ei`, default `Ei`), 5 ordered choice pebbles, 2-tier mistake hints (`a` dots → dots added/crossed out, no grid pop-in on first-try correct).
7. **Laskumato** (`games/laskumato/`) — 6×6 center-target (`2×2` center block) multi-solution touch-drag grid (`Luvut`: `1–5` / `1–10` / `1–20`; 4 grids per round × 4 pairwise-disjoint solutions per grid); clean colored-pencil rounded loops in Sage/Sky/Lavender/Berry (zero ochre look-alike, zero worm body/eyes/antennae), solid Fjord Petrol `2×2` center target box `{2,3}×{2,3}` with soy-ink grain and white numeral, 4 quiet colored progress dots + single dynamic equation readout chip (no idle `?` cards, no live sum during drag), 2–5 tile planted chains, strictly 4-way orthogonal drag with cached interpolated finger-path hit radius, drag-back undo, zero-penalty single-tile tap forgiveness, planted-first solver (zero `0`s, zero `tile === target` traps, ≤ 60% adjacent pair density), dynamic DFS-backed 3-step ochre scaffolding (Miss 3 locks only that single solution), and fresh grid on expanding-retrieval return.
8. **Kello** (`games/kello/`) — Round geared clock (red hour hand + numerals, petrol minute hand + dots, colour-coded like the classroom teaching clock); `Kellonajat`: `Tasatunnit` (default) / `Puolet` / `Sekoitus` (4 full + 4 half hours per round); `Tapa`: `Lue` (4 choices in spoken Finnish, `3` / `PUOLI 4`; a right answer then shows only the digital `3:30`, a revealed one only the spoken form) / `Aseta` (wind both hands with the roller below the clock, no snapping, capped speed, `✓` accepts ±5 min and the hands then glide to the exact time). Choices come from real misreadings (hour just passed, missed half, minute hand read as the hour) in sets whose pattern never gives the answer away (`Sekoitus` always shows two full and two half hours). 3-step scaffolding: highlighted hand → hour hand's way to the spoken number (`Lue`) or faint target hands (`Aseta`) → assisted reveal. Quarter hours and `+1 tunti` were left out on purpose as beyond preschool.

### Kirjaimet (4 games)
1. **Tavutus** (`games/tavutus/`) — 84-word KÄTS deck (`shared/words.js`, `img/words/*.webp`); `Tavut`: `1–3` / `1–4` / `1–6`; `Kierros`: `8` / `Vapaa` (`∞`); 8-beat uncapped drum input, 3-step ochre scaffolding, and compact 8-word tappable End gallery.
2. **Puuttuva kirjain** (`games/puuttuva-kirjain/`) — 84-word KÄTS deck (`shared/words.js`, `img/words/*.webp`); `Tapa`: `Alku` / `Loppu` / `Sekoitus` (`4` medial + `2` initial + `2` final per 8-turn round); `Sanat`: `Lyhyet` (3–6 letters, default) / `Kaikki`; `Kierros`: `8` / `Vapaa` (`∞`, forced to `8` in locked `Lapsitila`); Finnish phonetic guardrails, 3-step ochre syllable scaffolding, and compact 8-word End gallery.
3. **Tavut sekaisin** (`games/tavut-sekaisin/`) — 77 multi-syllable words from `shared/words.js` (`img/words/*.webp`); `Tavut`: `2` / `3+`; `Lisätavu`: `Ei` / `Kyllä` (`3+` only, vowel-harmony & length-matched non-colliding distractor); `Kierros`: `8` / `Vapaa` (`∞`, forced to `8` in locked `Lapsitila`); dual tap/drag + build-then-check (`✓`), 3-step ochre scaffolding (locked Sage matches, Miss 1 pulse/dim, Miss 2 distractor elimination + ghost onset letter, Miss 3 assisted reveal), brief hyphen-bridge (`O-ME-NA`) → plain word (`OMENA`) reveal, and compact 8-word tappable End gallery.
4. **Etsi kuva** (`games/etsi-kuva/`) — One prompt above 4 large picture cards (`4×1` landscape, `2×2` portrait); `Tapa`: `Alku` (`K`, default) / `Tavu` (`KA`) / `Kuva → sana` (one picture, four written words); `Sanat`: `Lyhyet` (3–6 letters, default) / `Kaikki`; `Kierros`: `8` / `Vapaa` (`∞`, forced to `8` in locked `Lapsitila`). `Alku` uses only the pictures with one obvious name, with 4 different first letters per turn and 8 per round. `Tavu` uses the same pictures: the others share the first letter where the deck allows, but never begin with the shown syllable (`KI` also fits `KISSA`), and one-letter first syllables (`O-ME-NA`) are left out. Pictures that could share a name (`AUTO` / police car) never appear together. `Kuva → sana` uses three hand-picked look-alike words for each of the 43 short words (`ESKARI_SIMILAR_WORDS`: `KALA` / `KANA` / `PALA` / `KYLÄ`) and other long deck words for the rest. 3-step scaffolding: dimmed card → first syllable highlighted (in `Kuva → sana` the letters where the last two words differ) → assisted reveal. Compact 8-word End gallery. No `Loppu`, `Yhdistä`, `Tavutettu` or `Sana` mode on purpose.

---

## 2. Prioritized Future Roadmap

No games are planned at the moment. `Reittipaja` was dropped on 23 December 2026: it may become a separate co-op puzzle game outside this app. Its old spec is in this file's history (commit `3f17740`).

---

## 3. Canonical UI & Scope Guardrails (Do NOT Re-Introduce)

To prevent drift across future chats and agents, always preserve these locked decisions (see [`ARCHITECTURE.md`](./ARCHITECTURE.md) for full technical details):

- **Hub & Setup:** Persistent frameless Hub with larger collapsible top-right mode switcher (`Opettaja` / `Lapsitila`, 52–66 px) + floating tile-to-sheet FLIP setup card + stealth 2000 ms `🔒` Kid Lock (no progress ring; auto-opens mode drawer on unlock). **Never** add a separate `Asetukset` modal, `⚙` button, `#setup-screen`, or `Vapaa | Kaikki kerran` toggle.
- **Character-Free Hub & End Reward:** Game names show under the icons in every mode, the locked child view included. No title text, mascot, header illustration, or outer tray box on the Hub (just the big square game tiles directly on the pale page, scaling cleanly up to 15+ games and size-capped in compact Kid Mode), and an inline star stamp + fading sunburst rays on the End screen. **Never** re-introduce mascot characters, dino flipbooks, or trophy/sticker collections.
- **Audio:** Math games stay silent; Kirjaimet games use only the lightweight synthesized Web Audio marimba chimes (`shared/audio.js`). **Never** add recorded voice packs, TTS, or spoken word audio clips.
- **Visual System:** Flat paper cutout: faint cool page (`--bg-page`) with pure white cards and no paper tint or texture, soft blue (`--tap`) for buttons (`shared/palette.css` tokens only — zero raw hex colors, zero raw CSS durations, zero hardcoded `border-radius`, `100vh` before `100dvh`), SIL Andika typography, white Hub tiles with one big two-colour shape from each game, yellow for the chosen setup option, and a thick green or yellow card frame for right and try again, and zero red on kid answers (calm ochre retry + miss-3 assisted reveal).
- **Retained Settings Discipline:** Do **not** restore retired options (`Lautaset`/`dots`, `5–10`, `10–20`, `Haaste`). Note that `Kymppiparit` was retired from *Subitisaatio* and now lives properly inside `Laskut`.
- **Privacy & Classroom Rules:** Strictly **zero PII** (no names, scores, analytics, or collectibles/trophies), offline-first atomic SHA-256 `sw.js`, and every new game must add 1,000-round fairness tests in `scripts/check-fairness.mjs` and pass `node scripts/check-ui.mjs`.
