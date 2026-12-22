# Eskaripelit — Product Roadmap & Canonical Guardrails

Single source of truth for future development in `jkkoa/Eskaripelit` (supersedes all legacy `Matikkapelit`, `Kirjainpelit`, v6/v8 build specs, and completed Chunk 1–3 plans).

---

## 1. Current Lineup (Shipped & Verified)

### Matikka (7 games)
1. **Subitisaatio** (`games/subitisaatio/`) — `1–5` / `1–10`; `Pisteet`, `Ruudukko`, `Sormet`, `Nopat`; `2 s` / `1 s` / `0,7 s`.
2. **Vertailu** (`games/lukumaarien-vertailu/`) — `1–5` / `1–10` / `1–20`; `Pisteet`, `Ruudukko`, `Sormet`, `Nopat`, `Numerot`; `Enemmän` / `Vähemmän` / `> = <`.
3. **Lukusuora** (`games/lukusuora/`) — `0–10` / `0–20` / `0–100`; `Viivat` / `Puoliväli` / `Tyhjä`; `Sijoita` / `Arvioi` / `Hypyt`.
4. **Lukujonot** (`games/lukujonot/`) — `0–10` / `0–20` / `0–100`; `Järjestä` / `Puuttuva` / `Askeleet` (`2`, plus `5` & `10` on `0–100`); `Eteen` / `Taakse`.
5. **Sarjoittaminen** (`games/sarjoittaminen/`) — `Jatka` / `Puuttuva` (`AAB · ABC`, `AABB · ABCD`) / `Matriisi` (`2×2`, `3×3`).
6. **Laskut** (`games/yhteen-ja-vahennyslasku/`) — ThinkMath always-2×5 ten-frame addition, subtraction, change-unknown missing number & make-10 (`Tapa`: `Laske` / `Puuttuva` / `Kymppiparit`; `Luvut`: `1–5` / `1–10`; `Lasku`: `+` / `−` / `+ −`; `Tuki`: `Ruudukko` / `Ei`, default `Ei`), 5 ordered choice pebbles, 2-tier mistake hints (`a` dots → dots added/crossed out, no grid pop-in on first-try correct), and `Taulu` `Kuva` + `Näytä` flow.
7. **Laskumato** (`games/laskumato/`) — 6×6 center-target (`2×2` center block) multi-solution touch-drag grid (`Luvut`: `1–5` / `1–10` / `1–20`; 4 grids per round × 4 pairwise-disjoint solutions per grid); clean colored-pencil rounded loops in Sage/Sky/Lavender/Berry (zero ochre look-alike, zero worm body/eyes/antennae), solid Fjord Petrol `2×2` center target box `{2,3}×{2,3}` with soy-ink grain and white numeral, 4 quiet colored progress dots + single dynamic equation readout chip (no idle `?` cards, no live sum during drag), 2–5 tile planted chains, strictly 4-way orthogonal drag with cached interpolated finger-path hit radius, drag-back undo, zero-penalty single-tile tap forgiveness, planted-first solver (zero `0`s, zero `tile === target` traps, ≤ 60% adjacent pair density), dynamic DFS-backed 3-step ochre scaffolding (Miss 3 locks only that single solution), fresh grid on expanding-retrieval return, and `Taulu` multi-student circling + reveal-one-at-a-time `Näytä` flow.

### Kirjaimet (3 games)
1. **Tavutus** (`games/tavutus/`) — 60-word KÄTS deck (`shared/words.js`, `img/words/*.webp`); `Tavut`: `1–3` / `1–4` / `1–5`; `Kierros`: `8` / `Vapaa` (`∞`); 8-beat uncapped drum input, 3-step ochre scaffolding, and compact 8-word tappable End gallery.
2. **Puuttuva kirjain** (`games/puuttuva-kirjain/`) — 60-word KÄTS deck (`shared/words.js`, `img/words/*.webp`); `Tapa`: `Alku` / `Loppu` / `Sekoitus` (`4` medial + `2` initial + `2` final per 8-turn round); `Sanat`: `Lyhyet` (3–6 letters, default) / `Kaikki`; `Kierros`: `8` / `Vapaa` (`∞`, forced to `8` in locked `Lapsitila`); Finnish phonetic guardrails, 3-step ochre syllable scaffolding, `Taulu` `Näytä` flow, and compact 8-word End gallery.
3. **Tavut sekaisin** (`games/tavut-sekaisin/`) — 54 multi-syllable words from `shared/words.js` (`img/words/*.webp`); `Tavut`: `2` / `3+`; `Lisätavu`: `Ei` / `Kyllä` (`3+` only, vowel-harmony & length-matched non-colliding distractor); `Kierros`: `8` / `Vapaa` (`∞`, forced to `8` in locked `Lapsitila`); dual tap/drag + build-then-check (`✓`), 3-step ochre scaffolding (locked Sage matches, Miss 1 pulse/dim, Miss 2 distractor elimination + ghost onset letter, Miss 3 assisted reveal), brief hyphen-bridge (`O-ME-NA`) → plain word (`OMENA`) reveal, `Taulu` drag & `Näytä`, and compact 8-word tappable End gallery.

---

## 2. Prioritized Future Roadmap

### Priority 1 — `Kello` (`games/kello/`, *Matikka*)
- **Scope & Settings:** Geared analog clock — `Tarkkuus`: `Tasatunnit` (default) / `Puolitunnit` / `Vartit`; `Tapa`: `Valitse` (read analog → 4 choices) / `Aseta` (drag hands + explicit `✓`) / `+1 tunti` (wordless analog-to-analog elapsed-time hop).
- **Pedagogical Guardrails:** Always couple hands like a physical geared teaching clock (on `Tasatunnit`, keep minute hand subtly anchored at `12`; on `Puolitunnit`/`Vartit`, dragging minute hand drives hour hand proportionally and dragging hour hand jumps whole hours preserving minute offset). Use 12-hour `3:00` / `3:30` formatting (never `15:00` or leading zeros); bridge the Finnish half-hour spoken/digital mismatch (`3:30` vs. *"puoli neljä"*) via hour-wedge + half-sector ochre scaffolding and the wordless `+1 tunti` mode. Use diagnostic distractors in `Valitse` (e.g., `4:30`, `3:00`, `6:30` for `3:30`).
- **UX & Testing:** Polar-angle (`atan2`) drag anywhere inside the dial with hard tier snapping (`60`/`30`/`15` min), CVD-safe distinct hand shapes/colors, uncluttered 1–12 SIL Andika face (no 1–60 ring on default tiers), 3-step calm ochre scaffolding (hour wedge → ghost-locked hand → assisted animate), silent Math audio, live interactive geared demo clock + `Näytä` toggle in `Taulu`, cool/fresh *Matikka* Hub pastel tile + FLIP setup sheet, and 1,000-round fairness tests in `scripts/check-fairness.mjs`.

### Priority 2 — `Etsi kuva` (`games/etsi-kuva/`, *Kirjaimet*)
- **Scope & Settings:** Combined initial-sound and KÄTS word-decoding game reusing the existing 60-word deck (`shared/words.js`, `img/words/*.webp`) — **no `Loppu` (final-letter) mode and no `Yhdistä` (connect) mode**. Settings: `Tapa`: `Alku` (`K ···`, default) / `Tavutettu` (`KA-LA`) / `Sana` (`KALA`); `Sanat`: `Lyhyet` (3–6 letters, default) / `Kaikki`; `Kierros`: `8` / `Vapaa` (`∞`, forced to `8` in locked `Lapsitila`).
- **Pedagogical Guardrails:** Single prompt tile above 4 large picture cards (`4×1` Landscape/Taulu, `2×2` Portrait). In `Alku`, restrict targets and distractors to a curated synonym-safe `unambiguous` subset (~40–45 words, excluding synonym-prone items such as `muki`, `ampari`, `uuni`, `paloauto`, `poliisiauto`, `pollo`, `reppu`), enforce 4 distinct initial letters per turn and 8 distinct target letters per round, and briefly reveal the word with Sage initial highlight after solving. In `Tavutettu` and `Sana`, use all 60 words and **require 1–2 same-initial-letter distractor pictures** (54/60 words share an onset partner in `shared/words.js`) so children must decode past the first letter.
- **UX & Testing:** 3-step calm ochre scaffolding (Miss 1 dims wrong card + inserts syllable hyphens in `Sana`, Miss 2 narrows to 2 cards + ochre first-syllable cue, Miss 3 assisted ochre highlight + word reveal + `EskariScheduler` return), `Taulu` `Näytä` flow, Kirjaimet marimba chimes + session mute, warm *Kirjaimet* Hub pastel tile (e.g., `butter`), compact 8-word End gallery, and 1,000-round fairness tests.

### Priority 3 — `Reittipaja` (`games/reittipaja/`, *Matikka*)
- **Scope & Settings:** Trimmed cooperative/solo 2D grid navigation and non-destructive debugging game (supersedes earlier over-scoped Drive notes). Keep to 3 settings: `Tapa`: `Nuolet` (absolute `←/→` + `↑/↓`, default) / `Käännökset` (relative `↺/↻` + `↑`) / `Ennusta` (read a 4–6 step queue and tap the landing cell); `Kartta`: `4×4` (default) / `5×5`; `Pelaajat`: `Pari` (side-by-side asymmetric controls, dual `Aja` Ready gate, round-by-round role swap) / `Yksin` (unified tray). Fold `Kerää` (pickup-before-goal) naturally into turns 5–8 of an 8-turn round instead of adding extra toggles; omit `Retki` campaign mode and coordinate labels.
- **Guardrails & Testing:** Strictly silent (Math domain rule), CVD-safe dual player encoding (color + geometric badge), pure inline SVG forest map with unmistakable character facing cues, non-destructive debugging (preserve command queue on bump/shortfall and highlight failing tile in calm ochre), BFS-verified procedural map generator with 1,000-round invariants (guaranteed solvability, mandatory 2-axis or turn+move cooperation, bounded optimal steps, meaningful obstacles), `Taulu` single-`Aja` / step-through mode, cool/fresh *Matikka* Hub pastel tile + FLIP setup sheet, and 1,000-round fairness tests.

---

## 3. Canonical UI & Scope Guardrails (Do NOT Re-Introduce)

To prevent drift across future chats and agents, always preserve these locked decisions (see [`ARCHITECTURE.md`](./ARCHITECTURE.md) for full technical details):

- **Hub & Setup:** Persistent frameless Hub with larger collapsible top-right mode switcher (`Opettaja` / `Taulu` / `Lapsitila`, 52–66 px) + floating tile-to-sheet FLIP setup card + stealth 2000 ms `🔒` Kid Lock (no progress ring; auto-opens mode drawer on unlock). **Never** add a separate `Asetukset` modal, `⚙` button, `#setup-screen`, or `Vapaa | Kaikki kerran` toggle.
- **Character- & Text-Free Hub & End Reward:** No title text, mascot, header illustration, or outer tray box on the Hub (just the big square game tiles directly on the white page, scaling cleanly up to 15+ games and size-capped in compact Kid Mode), and an inline star stamp + fading sunburst rays on the End screen. **Never** re-introduce mascot characters, dino flipbooks, or trophy/sticker collections.
- **Audio:** Math games stay silent; Kirjaimet games use only the lightweight synthesized Web Audio marimba chimes (`shared/audio.js`). **Never** add recorded voice packs, TTS, or spoken word audio clips.
- **Visual System:** Flat paper cutout: clean white page with no paper tint or texture, soft blue (`--tap`) for Hub tiles and buttons (`shared/palette.css` tokens only — zero raw hex colors, zero raw CSS durations, zero hardcoded `border-radius`, `100vh` before `100dvh`), SIL Andika typography, Hub icons in petrol + yellow + white only, yellow for the chosen setup option, and a thick green or yellow card frame for right and try again, and zero red on kid answers (calm ochre retry + miss-3 assisted reveal).
- **Retained Settings Discipline:** Do **not** restore retired options (`Lautaset`/`dots`, `5–10`, `10–20`, `Haaste`). Note that `Kymppiparit` was retired from *Subitisaatio* and now lives properly inside `Laskut`.
- **Privacy & Classroom Rules:** Strictly **zero PII** (no names, scores, analytics, or collectibles/trophies), offline-first atomic SHA-256 `sw.js`, and every new game must add 1,000-round fairness tests in `scripts/check-fairness.mjs` and pass `node scripts/check-ui.mjs`.
