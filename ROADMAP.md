# Eskaripelit — Product Roadmap & Canonical Guardrails

Single source of truth for future development in `jkkoa/Eskaripelit` (supersedes all legacy `Matikkapelit`, `Kirjainpelit`, v6/v8 build specs, and completed Chunk 1–3 plans).

---

## 1. Current Lineup (Shipped & Verified)

### Matikka (5 games)
1. **Subitisaatio** (`games/subitisaatio/`) — `1–5` / `1–10`; `Pisteet`, `Ruudukko`, `Sormet`, `Nopat`; `2 s` / `1 s` / `0,7 s`.
2. **Vertailu** (`games/lukumaarien-vertailu/`) — `1–5` / `1–10` / `1–20`; `Pisteet`, `Ruudukko`, `Sormet`, `Nopat`, `Numerot`; `Enemmän` / `Vähemmän` / `> = <`.
3. **Lukusuora** (`games/lukusuora/`) — `0–10` / `0–20` / `0–100`; `Viivat` / `Puoliväli` / `Tyhjä`; `Sijoita` / `Arvioi` / `Hypyt`.
4. **Lukujonot** (`games/lukujonot/`) — `0–10` / `0–20` / `0–100`; `Järjestä` / `Puuttuva` / `Askeleet` (`2`, plus `5` & `10` on `0–100`); `Eteen` / `Taakse`.
5. **Sarjoittaminen** (`games/sarjoittaminen/`) — `Jatka` / `Puuttuva` (`AAB · ABC`, `AABB · ABCD`) / `Matriisi` (`2×2`, `3×3`).

### Kirjaimet (1 game)
1. **Tavutus** (`games/tavutus/`) — 60-word KÄTS deck (`shared/words.js`, `img/words/*.webp`); `Tavut`: `1–3` / `1–4` / `1–5`; `Kierros`: `8` / `Vapaa` (`∞`); 8-beat uncapped drum input, 3-step ochre scaffolding, and compact 8-word tappable End gallery.

---

## 2. Prioritized Future Roadmap

### Priority 1 — `Puuttuva kirjain` (`games/puuttuva-kirjain/`, *Kirjaimet*)
Combines the original *Alku- ja loppuäänne* and *Puuttuva kirjain* concepts into one progressive KÄTS game so `Kirjaimet` supports multi-game `Lapsitila` stations immediately using the existing 60-word deck:
- **Settings:** `Tapa`: `Alku` | `Loppu` | `Sekoitus` (4 medial + 2 initial + 2 final per 8-turn round); `Sanat`: `Lyhyet` (3–6 letters, default) | `Kaikki`; `Kierros`: `8` | `Vapaa` (`∞`, forced to `8` in locked `Lapsitila`).
- **Evidence-based guardrails:** No double-letter splits on medial slots, no `-UU` monosyllables on final slots, no blanked `N` in `NK` (*äng-äänne*), 8 distinct target letters per round, 4 uniformly shuffled uppercase choices matched by vowel/consonant class, Miss 1 syllable-grouping ochre scaffold, and compact 8-word End gallery.
- **Full specification:** See attached project plan `puuttuva_kirjain_plan.md`.

### Priority 2 — Spoken Finnish Word Audio Pack (Remaining Chunk 4.1)
Shared across **`Tavutus`**, **`Puuttuva kirjain`**, and future **`Tavupalapeli`** so non-readers and S2/multilingual *eskarilaiset* never have to guess picture synonyms:
- **Assets:** 60 short whole-word Finnish voice clips (`audio/words/<id>.m4a` or `.mp3`, ~0.8–1.2 MB total), precached in `sw.js` and verified in `scripts/check-ui.mjs` against `shared/words.js`.
- **Playback UX:** Auto-play spoken word when a card settles (when unmuted) + prominent `🔊` replay button on the word card.
- **iPad silent-switch reliability (`shared/audio.js`):** Set `navigator.audioSession.type = 'playback'` (iPadOS 16.4+) plus a silent HTML5 `<audio>` unlock fallback on first user gesture so audio plays reliably on classroom iPads even when the hardware silent switch is flipped.

### Priority 3 — `Tavupalapeli` (`games/tavupalapeli/`, *Kirjaimet*)
Syllable synthesis puzzle bridging `Tavutus` (segmentation) to early decoding — reuses the 60-word deck (`shared/words.js`, `img/words/*.webp`) and spoken Finnish audio pack:
- Show picture + scrambled uppercase syllable tiles (`O`, `ME`, `NA`) to tap/drag into order (reusing `Lukujonot` slot/drag ergonomics).
- Planned progression: `Tavut` (`2` / `2–3` / `2–4`) and optional distractor-syllable tier.

### Priority 4 — `Laskut` (`games/yhteen-ja-vahennyslasku/`, *Matikka*)
Addition and subtraction rounding out the `Matikka` row to 6 pebbles (full Landscape row width):
- Concrete visual supports (reusing `shared/quantities.js`) fading to numerals (`1–5`, `1–10`, `1–20`), with `+`, `−`, and mixed modes plus `Taulu` discussion support.
- Hub icon concept: offset Sage `+` and ochre/coral `−` hand-drawn Risograph woodblocks.

### Priority 5 — `Laskumato` (`games/laskumato/`, *Matikka*)
Touch-drag / swipe chain to compose target sums (*"Kosketusvedolla koottavat tavoitesummat"*).

---

## 3. Canonical UI, Mascot & Scope Guardrails (Do NOT Re-Introduce)

To prevent drift across future chats and agents, always preserve these locked decisions (see [`ARCHITECTURE.md`](./ARCHITECTURE.md) for full technical details):

- **Hub & Setup:** Persistent Hub with collapsible top-right mode switcher (`Opettaja` / `Taulu` / `Lapsitila`) + in-place morphing setup tray + hardened 2000 ms `🔒` Kid Lock (`kidLocked`). **Never** add a separate `Asetukset` modal, `⚙` button, `#setup-screen`, or `Vapaa | Kaikki kerran` toggle.
- **Mascot:** Static glassless Hub T-Rex (`img/mascot/trex-hero.webp`, holding calculator & pencil) + static star-holding End T-Rex (`img/mascot/trex-celebrate.webp`). **Never** add glasses to T-Rex, eye-blink sprites, Dino Stomp flipbooks, or progress-trail dino eggs. (Only the brief Hub station-complete `trexStationHop` remains.)
- **Visual System:** Unified Nordic Risograph on `#F4F5F3` cotton ground (`shared/palette.css` tokens only — zero raw hex colors, zero raw CSS durations, zero hardcoded `border-radius`, `100vh` before `100dvh`), SIL Andika typography, inline SVG wordmark (`ESKARIPELIT`), zero red on kid answers (calm ochre retry + miss-3 assisted reveal).
- **Retained Settings Discipline:** Do **not** restore retired options (`Lautaset`/`dots`, `5–10`, `10–20`, `Haaste`, `Kymppiparit`).
- **Privacy & Classroom Rules:** Strictly **zero PII** (no names, scores, analytics, or collectibles/trophies), offline-first atomic SHA-256 `sw.js`, and every new game must add 1,000-round fairness tests in `scripts/check-fairness.mjs` and pass `node scripts/check-ui.mjs`.
