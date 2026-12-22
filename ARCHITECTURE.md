# Eskaripelit — Architecture

## Overview

**Eskaripelit** is a zero-PII, offline-first static PWA designed for Finnish preschool (*esikoulu*, ages 6–7) classrooms on iPads (Landscape & Portrait) and 65" Clevertouch interactive boards (*Taulu* and full-scale *Pelaaja*). It consolidates seven numeracy (*Matikka*) games and three early literacy (*Kirjaimet*) games under a unified, character-free Nordic Risograph visual system.

### Isolated-Iframe Stage Host + Standalone Fallback
- Each game lives cleanly isolated in its own directory under `games/<id>/index.html`, eliminating timer/memory leaks across long school iPad days and preventing CSS bleed between games.
- When launched from the Hub (`index.html`) over HTTP(S), `shared/ui.js` mounts the target game inside `#game-stage-host` (a GPU-composited full-viewport `<iframe>`) while keeping the persistent Hub DOM and cotton-paper ground intact underneath for zero-flash Hub ↔ Game transitions.
- Readiness handshake & safety net: embedded games wait for fonts and initial stage images, then post `eskari:game-ready` to the Hub. The Hub keeps showing until then, crossfades to the game the moment it is ready, and posts `eskari:stage-live` once ≥ 120 ms of the reveal has played and ≥ 350 ms has passed since the tap (so the second tap of a double-tap never lands as an answer). Slow downloads dim the Hub calmly instead of failing: the recovery card (working `⌂` button) appears only if a game is not ready 2.5 s after its document has loaded, has not loaded within 20 s, or throws an uncaught `error`/`unhandledrejection` **before** it has started (`eskari:game-error`). Errors after a successful start never close a running game.
- Standalone fallback: opening any `games/<id>/index.html` directly still works cleanly without the Hub wrapper.

### Atomic Offline PWA (`sw.js`, `scripts/sync-sw-cache.mjs`)
- **Single versioned cache:** `sw.js` serves HTML, JS, CSS, icons, fonts, and media from one immutable `CACHE_NAME` derived from a 10-character SHA-256 content hash over all `CORE_ASSETS` + `MEDIA_ASSETS` (no background HTML revalidation, eliminating version skew between HTML and JS).
- **HTTP cache bypass on install:** Precaching downloads with `new Request(url, { cache: 'reload' })` and checks each file against its SHA-256 in `ASSET_HASHES`, retrying past HTTP/CDN caches (GitHub Pages) when an old copy comes back.
- **Incremental updates:** Files whose hash is unchanged are copied from the previous cache; only changed files are downloaded (max 4 at a time, low priority). On a first visit, precaching starts after the first tapped game is ready or the Hub has been idle for 1.5 s.
- **Quiet-moment activation:** Only the Hub registers `sw.js` (embedded game iframes skip registration). New service workers wait until the Hub is quiet (no active game, open setup sheet, mode drawer or Lapsitila prep, and either untouched for 20 s or in the background), then receive `{ type: 'SKIP_WAITING' }` and reload cleanly on `controllerchange`—never interrupting a child mid-game or a teacher mid-setup. Returning to the foreground checks for a new version at most once an hour.
- **Storage persistence:** The Hub requests `navigator.storage.persist()` best-effort so cached assets survive classroom iPad storage pressure.

## Visual System: Unified Nordic Risograph

- **Colour Makes the Shape**: No outlines and no offset shadows. Hub, setup, games and end screens are flat ink shapes with slightly uneven, hand-cut corners. Every page opts in with `<html data-ground="paper|calm">`, and the shared rules live in section 13 of `shared/style.css`.
- **One Calm Page for All Games**: The Hub sits on cotton paper (`#F8F6F0`, also used for `<meta name="theme-color">` and `manifest.json`). Every setup screen and game uses the same paper one step darker (`--ground-calm`, `data-ground="calm"`, checked by `check-ui`), so white cards and buttons stand out without outlines. Strong colour belongs to the Hub tiles, the pictures and the task, never to the page. The task sits on a white card, answers are plain white buttons with teal letters and numbers below it.
- **Self-Hosted Typography & Text-Free Hub**: SIL Andika (`fonts/andika-regular.woff2`, `fonts/andika-bold.woff2`) is used throughout for early-reader legibility. The Hub is character- and text-free, placing the square Risograph game tiles directly on the cotton paper with an orientation-aware grid layout scaled for up to 15+ games (and size-capped in compact 1–4 game Kid Mode).
- **Semantic Palette (`shared/palette.css`)**:
  - Inks: teal `#215D63` (letters, numbers, icons, `Näytä`), yellow `#FFCD28`, red `#F15448`, green `#3AA868`, pale blue-grey `#C8D7D9`, pink `#FABBB6`, amber `#FA961D`.
  - One job per ink, the same on every page:
    - `--role-go` green: start, OK, continue, next, play again, check, correct answer, finished progress dots
    - `--role-exit` white with a teal icon: every top-right button and home. These always sit on the page, never on a white card
    - `--role-pick` yellow: the chosen option, a tile the child has placed
    - `--role-rest` pale: options not chosen, loose tiles, empty slots (with a dashed teal line)
    - `--role-retry` amber: try again and assisted reveal, and nothing else. **Never red on kid answers**; red is a tile and picture colour only
  - Right, retry and teacher reveal are a coloured frame inside the white card (`--feedback-frame`).
  - Hub tiles are inline SVG (`shared/hub-icons.js`): *Matikka* alternates pale blue-grey and yellow, *Kirjaimet* is red, pink, red.
  - Dots, ten-frames, dice (`--count-ink`) and the four Laskumato loop colours keep their own tested colours.
  - Sarjoittaminen 6-color shape palette: CVD-verified in CIELAB across normal vision, protanopia, deuteranopia, and tritanopia.
- **Classroom Touch & Input Hygiene (`shared/ui.js`, `shared/style.css`)**:
  - Global module-level ghost-click shield (~550 ms after touch while preserving keyboard clicks).
  - Multi-touch and resting-palm tolerant pointer handling across buttons and drag surfaces (`Lukusuora` pin drag, `Lukujonot` tile drag).
  - `touch-action: none` on `html, body` + iOS `gesturestart`/`gesturechange` prevention; generous pointer release slop (~28 px on buttons, ~32 px on lock hold).
  - Time-based advance gates (`EskariUI.createAdvanceGate(450)`) and release-triggered (`{ on: 'up' }`) Next/Exit/End navigation to stop accidental skip-throughs.
- **Dual-Viewport Scaling**:
  - `Taulu` (`mode-teacher`): Widened stages, enlarged reveal badges, and bold centered Lukusuora typography readable from the back of the classroom.
  - 65" `Pelaaja` (`@media (min-width: 1400px)`): Scales non-teacher stages, keypads, stimuli, and choice tiles up so children playing directly on the 65" board get a full-sized stage.

## Hub Modes, Tile-to-Sheet Setup & Stealth Kid Lock

- **Collapsible Top-Right Mode Switcher (`Opettaja` / `Taulu` / `Lapsitila`, 52–66 px):**
  - **`Opettaja` (default):** Tapping any game tile smoothly fades all hub tiles into a page in the tapped tile's colour while opening a consistently sized white Risograph setup sheet (`#hub-stage`, `vmin`-proportioned with a green `▶ Aloita` button and no close button: a tap anywhere outside the sheet closes it) via a uniform-scale, origin-guided WAAPI glide (`▶ Aloita` launches `Pelaaja` mode).
  - **`Taulu`:** Mode trigger turns yellow (chosen) on the Hub (`▶ Aloita` launches teacher-paced `Taulu` mode).
  - **`Lapsitila` (Kid Station Prep):** Mode trigger turns yellow (chosen); corner on/off toggles appear on tiles (≥ 1 visible guardrail); tapping a tile zooms into its options with `OK`; floating bottom-right controls provide **`Valmis`** (and **`Nollaa`** when played stamps exist). Idle `Lapsitila` prep auto-relocks after 60 s so an unlocked iPad left on a table returns safely to Kid Lock.
- **Locked Kid Mode (`kidLocked: true`, persisted in `localStorage`):**
  - Top-right mode bar hides with real `inert`, leaving only a quiet muted **`🔒`** pebble requiring a stealth **2000 ms** hold (no progress ring, no keyboard shortcut) to unlock back into `Lapsitila` prep with the mode drawer automatically opened (guarded briefly so lifting a finger cannot accidentally close it).
  - Shows only included games for 1-tap launch (capped in size so 1–4 games never look oversized), always enforcing `Pelaaja` mode (and forcing any `round: 'vapaa'` game such as `Tavutus` or `Puuttuva kirjain` to an `8`-word round so `Vapaa` cannot block station completion).
  - **Automatic Each-Once → Free Play:** With 2+ visible games, completed games receive a quiet green `✓` stamp and gently rest until all visible games are played, at which point the Hub grid pulses with a celebratory wave across the `✓` stamps and all pebbles reopen for free play while keeping their `✓` badges visible.

## Active Game Settings (`shared/games.js`)

| Game | Domain | Settings |
| :---- | :---- | :---- |
| **Subitisaatio** | Matikka | `Luvut`: `1–5` / `1–10`; `Kuvat`: Pisteet, Ruudukko, Sormet, Nopat; `Aika`: `2 s` / `1 s` / `0,7 s` |
| **Vertailu** | Matikka | `Luvut`: `1–5` / `1–10` / `1–20` (`1–20` forces Numerot); `Kuvat`: Pisteet, Ruudukko, Sormet, Nopat, Numerot; `Tapa`: Enemmän / Vähemmän / `> = <` |
| **Lukusuora** | Matikka | `Luvut`: `0–10` / `0–20` / `0–100`; `Asteikko`: Viivat / Puoliväli / Tyhjä; `Tapa`: Sijoita / Arvioi / Hypyt |
| **Lukujonot** | Matikka | `Luvut`: `0–10` / `0–20` / `0–100`; `Tapa`: Järjestä / Puuttuva / Askeleet; `Askel`: `2` (plus `5` & `10` on `0–100`); `Suunta`: Eteen / Taakse |
| **Sarjoittaminen** | Matikka | `Tapa`: Jatka / Puuttuva / Matriisi; `Sarja`: `AAB · ABC` / `AABB · ABCD`; `Taso` (Matriisi): `2×2` / `3×3` |
| **Laskut** | Matikka | `Tapa`: `Laske` / `Puuttuva` / `Kymppiparit`; `Luvut`: `1–5` / `1–10` (hidden in `Kymppiparit`); `Lasku`: `+` / `−` / `+ −` (hidden in `Kymppiparit`); `Tuki`: `Ruudukko` / `Ei` (default `Ei`) |
| **Laskumato** | Matikka | `Luvut`: `1–5` / `1–10` / `1–20` (6×6 grid with `2×2` center target, 4 grids/round × 4 disjoint 2–5 tile solutions/grid, Sage/Sky/Lavender/Berry loops, no live sum during drag) |
| **Tavutus** | Kirjaimet | `Tavut`: `1–3` / `1–4` / `1–5`; `Kierros`: `8` / Vapaa (SVG infinity icon); session-only topbar mute (`🔊/🔇`) |
| **Puuttuva kirjain** | Kirjaimet | `Tapa`: `Alku` / `Loppu` / `Sekoitus`; `Sanat`: `Lyhyet` (3–6 letters) / `Kaikki`; `Kierros`: `8` / Vapaa (SVG infinity icon); session-only topbar mute (`🔊/🔇`) |
| **Tavut sekaisin** | Kirjaimet | `Tavut`: `2` / `3+`; `Lisätavu`: `Ei` / `Kyllä` (`3+` only); `Kierros`: `8` / Vapaa (SVG infinity icon); session-only topbar mute (`🔊/🔇`) |

## Zero-PII Storage Boundaries

- **`localStorage` (`eskaripelit:v1:config`):** Stores only teacher configuration:
  `{ version: 1, playMode, kidLocked, hiddenIds, lastGameId, games: { [id]: { ... } } }`.
- **`sessionStorage` (`eskaripelit:v1:played`):** Stores `{ playedIds, justPlayedId, stationCelebrated, updatedAt }` with a 20-minute inactivity auto-clear.
- Zero child names, zero scores, zero usage counters, zero analytics, zero third-party network calls.

## Gameplay Shell, Scheduler & Pedagogical Guardrails

- **Finite 8 Rounds & Expanding Retrieval (`shared/scheduler.js`):** All games run 8-turn rounds (+ up to 3 expanding-retrieval review turns in `Pelaaja` mode, `maxExtraTurns: 0` in `Taulu`). Missed or assisted items re-enter at expanding lag (2 turns, then 4–5 turns) using nearest non-adjacent slot search so duplicate items (and `Lukujonot` base sequences) never appear back-to-back.
- **Fair Distractor Generation:** `Lukujonot` (`buildSequenceChoices`), `Lukusuora` (`buildArvioiChoices`), and `Laskut` (`buildChoices`) sample a uniform sorted answer rank before drawing below/above distractors to eliminate middle-answer bias. `Laskut` enforces stratified 8-turn rounds (warm-up, exact 4/4 operator mix with max 2 identical ops in a row, max 1 zero-result per round, zero back-to-back duplicate answers or commutative pairs) and ThinkMath always-2×5 ten-frame dot/slash visuals (`renderEquationFrame`). `Sarjoittaminen` matrices guarantee ≥ 2 novel off-board choices on every `2×2` and `3×3` rule, `dual` strips never pair color-only distractors, and `Jatka` always shows 2 full core repeats. `Puuttuva kirjain` enforces Finnish KÄTS phonetic guardrails (no medial double-letter splits, no `-UU` finals, no blanked `N` in `NK`, 8 distinct target letters per round, and 4 uniformly shuffled same-class core Finnish letter choices).
- **Calm Assisted Scaffolding:** `Lukusuora` (`sijoita`/`hypyt`), `Subitisaatio` (`1–10`), `Laskut` (default `Tuki: Ei` keeps the grid hidden on first-try correct, then uses 2-tier amber hints — Miss 1 reveals `a` dots only, Miss 2 adds white-outlined dots or diagonal slashes; `Ruudukko` uses amber cues), `Laskumato` (honest no-live-sum 4 progress dots + single dynamic equation readout showing addends only during drag, true sum on release in calm amber on miss, dynamic DFS-backed Miss 1 start halo → Miss 2 directional amber cue → Miss 3 locks just that single solution in amber with fresh-grid expanding retrieval), `Tavutus` (uncapped 8-beat drum input, hyphenated retry on miss 1, amber count-up model on miss 2), `Lukujonot` `Järjestä` (correct tiles lock in green, first tile given after miss 2 if none are locked), and `Puuttuva kirjain` (miss 1 syllable grouping + amber target syllable, miss 2 narrowed choices + focus ring) progress through calm visual cues and finish with an amber `assisted: true` reveal on miss 3 so children never stall indefinitely while the scheduler resurfaces the item later.
- **Bounded Image Memory (`shared/art.js`):** `EskariArt` maintains a 16-entry LRU decoded bitmap cache so long `Tavutus` and `Puuttuva kirjain` sessions stay light on school iPad RAM.
- **Progress Trail & Non-Reader Overlays:** Progress dots are white for turns ahead and green for finished turns (with a white rim on the red pages). Exit (`▶` / `⌂`) and End (animated star stamp + fading sunburst rays + `↻` / `⌂`) are 100% text-free: the card stays white and their buttons take the answers' place below it (`moveActionsToDock`). The top-right home button hides meanwhile, so there is never more than one home button. On the End screen the buttons wait 900 ms, because they appear where the child just tapped Next.

## Directory Layout

- `index.html` — Consolidated `Eskaripelit` Hub, in-place setup tray, and `#game-stage-host` iframe shell
- `ROADMAP.md` — Prioritized upcoming games and canonical UI guardrails
- `sw.js` & `manifest.json` — Atomic content-hashed offline Service Worker and PWA manifest
- `icons/` — Raster PNG (`icon-180.png`, `icon-192.png`, `icon-512.png`, `icon-512-maskable.png`) and SVG favicon (`icon-192.svg`)
- `shared/` — `palette.css`, `style.css`, `math.css`, `games.js`, `hub-icons.js`, `ui.js`, `scheduler.js`, `quantities.js`, `audio.js`, `words.js`, `art.js`
- `games/` — `subitisaatio`, `lukumaarien-vertailu`, `lukusuora`, `lukujonot`, `sarjoittaminen`, `yhteen-ja-vahennyslasku`, `laskumato`, `tavutus`, `puuttuva-kirjain`, `tavut-sekaisin`
- `fonts/` — Self-hosted SIL Andika (`andika-regular.woff2`, `andika-bold.woff2`)
- `img/` — `textures/*-2x.webp`, `hands/hand-1..5.webp`, `words/*.webp` (60 illustrations)
- `scripts/` — `check-ui.mjs` (UI/token/SW-hash/fairness/CVD guardrails), `check-fairness.mjs` (1,000-round simulation & CVD suite), `sw-hash.mjs`, `sync-sw-cache.mjs`
