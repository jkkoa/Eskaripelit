# Eskaripelit — Architecture

## Overview

**Eskaripelit** is a zero-PII, offline-first static PWA designed for Finnish preschool (*esikoulu*, ages 6–7) classrooms on iPads (Landscape & Portrait) and 65" Clevertouch interactive boards. It consolidates eight numeracy (*Matikka*) games and four early literacy (*Kirjaimet*) games under a unified, character-free Nordic Risograph visual system.

### Isolated-Iframe Stage Host + Standalone Fallback
- Each game lives cleanly isolated in its own directory under `games/<id>/index.html`, eliminating timer/memory leaks across long school iPad days and preventing CSS bleed between games.
- When launched from the Hub (`index.html`) over HTTP(S), `shared/ui.js` mounts the target game inside `#game-stage-host` (a GPU-composited full-viewport `<iframe>`) while keeping the persistent Hub DOM and pale page intact underneath for zero-flash Hub ↔ Game transitions.
- Prepared game: while a setup sheet is open, the Hub loads, starts and draws that game out of sight (`prepareGame`, iframe marked `data-prepared`), so `▶ Aloita` only fades it in and nothing is read from storage after the tap. Changing an option prepares it again; a launch uses the prepared game only if its id and settings still match (`takePreparedGame`), otherwise it loads normally. With no sheet open, the likeliest game (locked child view: the first unplayed; otherwise the last one opened) is prepared about 1 s after the Hub appears and on return to the foreground, which also wakes the shared files. It is dropped whenever the app goes to the background. A prepared game gets no input and no `stage-live` until it is launched (`eskari:launch`).
- Readiness handshake & safety net: embedded games wait for fonts and initial stage images, then post `eskari:game-ready` to the Hub. The Hub keeps showing until then. It first lets the browser draw the game while it is still invisible (`is-warming`, until frames come evenly again, at most 500 ms), so the first heavy draw never lands in the fade, and then fades out and reveals the game the moment it is ready (one after the other, never overlapping), and posts `eskari:stage-live` once the Hub has faded (`--dur-stage-out`) and ≥ 120 ms of the reveal has played and ≥ 350 ms has passed since the tap (so the second tap of a double-tap never lands as an answer). Background preparation in the game (`afterStageLive`: next pictures, sounds) and first-visit precaching wait until the reveal has finished. Slow downloads (over 1 s) dim the Hub calmly instead of failing: the recovery card (working `⌂` button) appears only if a game is not ready 2.5 s after its document has loaded, has not loaded within 20 s, or throws an uncaught `error`/`unhandledrejection` **before** it has started (`eskari:game-error`). Errors after a successful start never close a running game.
- Standalone fallback: opening any `games/<id>/index.html` directly still works cleanly without the Hub wrapper.

### Atomic Offline PWA (`sw.js`, `scripts/sync-sw-cache.mjs`)
- **Single versioned cache:** `sw.js` serves HTML, JS, CSS, icons, fonts, and media from one immutable `CACHE_NAME` derived from a 10-character SHA-256 content hash over all `CORE_ASSETS` + `MEDIA_ASSETS` (no background HTML revalidation, eliminating version skew between HTML and JS).
- **HTTP cache bypass on install:** Precaching downloads with `new Request(url, { cache: 'reload' })` and checks each file against its SHA-256 in `ASSET_HASHES`, retrying past HTTP/CDN caches (GitHub Pages) when an old copy comes back.
- **Incremental updates:** Files whose hash is unchanged are copied from the previous cache; only changed files are downloaded (max 4 at a time, low priority). On a first visit, precaching starts after the first tapped game is ready or the Hub has been idle for 1.5 s.
- **Quiet-moment activation:** Only the Hub registers `sw.js` (embedded game iframes skip registration), a few seconds after load or a return to the foreground and never while a game is opening, because installing a version re-reads every file. New service workers wait until the Hub is quiet (no active game, open setup sheet, mode drawer or Lapsitila prep, and either untouched for 20 s or in the background), then receive `{ type: 'SKIP_WAITING' }` and reload cleanly on `controllerchange`—never interrupting a child mid-game or a teacher mid-setup. Returning to the foreground checks for a new version at most once an hour.
- **Storage persistence:** The Hub requests `navigator.storage.persist()` best-effort so cached assets survive classroom iPad storage pressure.

## Visual System: Flat Paper Cutout

- **Faint Cool Page, White Cards**: A barely blue page (`--bg-page`, #F1F6F7) with pure white cards and no paper tint or texture, so the cards lift and the pictures stay vivid. Edges (`--edge`) keep at least 3:1 contrast against both. It is shared across Hub, Setup, Gameplay, Exit and End, `<meta name="theme-color">` and `manifest.json`. Game cards have a thin blue-grey outline (`--edge`), replaced by a thick green or yellow frame after an answer. What you tap is soft blue (`--tap`) with a darker edge (`--edge`); tiles that hold colour shapes or pictures stay white.
- **Self-Hosted Typography & Hub**: SIL Andika (`fonts/andika-regular.woff2`, `fonts/andika-bold.woff2`) is used throughout for early-reader legibility. The Hub is character-free, placing the square paper game tiles directly on the pale page; each tile shows the game's name under its icon in every mode, the locked child view included (phone-sized screens show icons only). The grid has the same rows and columns, and about the same tile size, in both orientations: all 12 games make three rows of four, with the literacy games on the last row. It scales up to 15+ games (and is size-capped in compact 1–4 game Kid Mode).
- **Semantic Palette (`shared/palette.css`)**:
  - Lead highlight: **Fjord Petrol** (`--brand`)
  - Correct / Next (`→`) / Completed `✓`: **Sage** (`--sage`)
  - Kid Retry & Assisted Reveal (sole retry cue — **never red on kid answers**): **Sunny Yellow** (`--ochre`), also the chosen setup option
  - Hub: every tile is white with the shared `--edge`. Each icon is one big shape taken from what the child sees in that game, in at most two strong illustration colours, so every tile has its own outline; a dashed soft-blue slot means something is missing. Active mode tints the top-right trigger button and setup sheet border.
  - Sarjoittaminen 6-color shape palette: CVD-verified in CIELAB across normal vision, protanopia, deuteranopia, and tritanopia.
- **Classroom Touch & Input Hygiene (`shared/ui.js`, `shared/style.css`)**:
  - Global module-level ghost-click shield (~550 ms after touch while preserving keyboard clicks).
  - In the three word games the picture is about the same size in both orientations: portrait iPads size the card and picture from the screen's short side (`vw`), landscape from its height (`vh`). `Tavut sekaisin` uses a taller portrait card (`.has-long-words`) for `3+` rounds, which can need two rows of tiles.
  - Transitions never show old and new at once: old content fades out fully before new content fades in (`--dur-turn-out` / `--dur-turn-in` with `--ease-soft` between questions, the quicker `--dur-swap-out` for the pause card and End screen). This covers turn swaps (`beginSwap` / `swapContent`), dock buttons (`initDockFade` fades a copy of any button bar hidden with `.hidden`) and the End screen (content fades → card resizes under `is-end-layout` → reward fades in).
  - Multi-touch and resting-palm tolerant pointer handling across buttons and drag surfaces (`Lukusuora` pin drag, `Lukujonot` tile drag).
  - `touch-action: none` on `html, body` + iOS `gesturestart`/`gesturechange` prevention; generous pointer release slop (~28 px on buttons, ~32 px on lock hold).
  - Time-based advance gates (`EskariUI.createAdvanceGate(450)`) and release-triggered (`{ on: 'up' }`) Next/Exit/End navigation to stop accidental skip-throughs.
- **Dual-Viewport Scaling**:
  - 65" board (`@media (min-width: 1400px)`): Scales stages, keypads, stimuli, and choice tiles up so children playing directly on the 65" board get a full-sized stage.

## Hub Modes, Tile-to-Sheet Setup & Stealth Kid Lock

- **Collapsible Top-Right Mode Switcher (`Opettaja` / `Lapsitila`, 52–66 px):**
  - **`Opettaja` (default):** Tapping any game tile smoothly fades all hub tiles to the pale page in both Landscape and Portrait while opening a consistently sized white setup sheet (`#hub-stage`, `vmin`-proportioned with a unified Sage green `▶ Aloita` CTA) via a uniform-scale, origin-guided WAAPI glide (`▶ Aloita` starts the game). Tapping outside the sheet or pressing Escape closes it.
  - **`Lapsitila` (Kid Station Prep):** Mode trigger and setup sheet use Fjord Petrol styling; corner on/off toggles appear on tiles (≥ 1 visible guardrail); tapping a tile zooms into its options with `OK`; floating bottom-right controls provide **`Valmis`** (and **`Nollaa`** when played stamps exist). Idle `Lapsitila` prep auto-relocks after 60 s so an unlocked iPad left on a table returns safely to Kid Lock.
- **Locked Kid Mode (`kidLocked: true`, persisted in `localStorage`):**
  - Top-right mode bar hides with real `inert`, leaving only a quiet muted **`🔒`** pebble requiring a stealth **2000 ms** hold (no progress ring, no keyboard shortcut) to unlock back into `Lapsitila` prep with the mode drawer automatically opened (guarded briefly so lifting a finger cannot accidentally close it).
  - Shows only included games for 1-tap launch (capped in size so 1–4 games never look oversized), forcing any `round: 'vapaa'` game such as `Tavutus` or `Puuttuva kirjain` to an `8`-word round so `Vapaa` cannot block station completion.
  - **Automatic Each-Once → Free Play:** With 2+ visible games, completed games receive a quiet Sage `✓` stamp and gently rest until all visible games are played, at which point the Hub grid pulses with a celebratory wave across the `✓` stamps and all pebbles reopen for free play while keeping their `✓` badges visible.

## Active Game Settings (`shared/games.js`)

| Game | Domain | Settings |
| :---- | :---- | :---- |
| **Subitisaatio** | Matikka | `Luvut`: `1–5` / `1–10`; `Kuvat`: Pisteet, Ruudukko, Nopat; `Aika`: `2 s` / `1 s` / `0,7 s` |
| **Vertailu** | Matikka | `Luvut`: `1–5` / `1–10` / `1–20` (`1–20` forces Numerot); `Kuvat`: Pisteet, Ruudukko, Nopat, Numerot; `Tapa`: Enemmän / Vähemmän / `> = <` |
| **Lukusuora** | Matikka | `Luvut`: `0–10` / `0–20` / `0–100`; `Asteikko`: Viivat / Puoliväli / Tyhjä; `Tapa`: Sijoita / Arvioi / Hypyt |
| **Lukujonot** | Matikka | `Luvut`: `0–10` / `0–20` / `0–100`; `Tapa`: Järjestä / Puuttuva / Askeleet; `Askel`: `2` (plus `5` & `10` on `0–100`); `Suunta`: Eteen / Taakse |
| **Sarjoittaminen** | Matikka | `Tapa`: Jatka / Puuttuva / Matriisi; `Sarja`: `AAB · ABC` / `AABB · ABCD`; `Taso` (Matriisi): `2×2` / `3×3` |
| **Laskut** | Matikka | `Tapa`: `Laske` / `Puuttuva` / `Kymppiparit`; `Luvut`: `1–5` / `1–10` (hidden in `Kymppiparit`); `Lasku`: `+` / `−` / `+ −` (hidden in `Kymppiparit`); `Tuki`: `Ruudukko` / `Ei` (default `Ei`) |
| **Laskumato** | Matikka | `Luvut`: `1–5` / `1–10` / `1–20` (6×6 grid with `2×2` center target, 4 grids/round × 4 disjoint 2–5 tile solutions/grid, Sage/Sky/Lavender/Berry loops, no live sum during drag) |
| **Kello** | Matikka | `Kellonajat`: `Tasatunnit` / `Puolet` / `Sekoitus`; `Tapa`: `Lue` / `Aseta` |
| **Tavutus** | Kirjaimet | `Tavut`: `1–3` / `1–4` / `1–6`; `Kierros`: `8` / Vapaa (SVG infinity icon); session-only topbar mute (`🔊/🔇`) |
| **Puuttuva kirjain** | Kirjaimet | `Tapa`: `Alku` / `Loppu` / `Sekoitus`; `Sanat`: `Lyhyet` (3–6 letters) / `Kaikki`; `Kierros`: `8` / Vapaa (SVG infinity icon); session-only topbar mute (`🔊/🔇`) |
| **Tavut sekaisin** | Kirjaimet | `Tavut`: `2` / `3+`; `Lisätavu`: `Ei` / `Kyllä` (`3+` only); `Kierros`: `8` / Vapaa (SVG infinity icon); session-only topbar mute (`🔊/🔇`) |
| **Etsi kuva** | Kirjaimet | `Tapa`: `Alku` / `Tavu` / `Kuva → sana`; `Sanat`: `Lyhyet` (3–6 letters) / `Kaikki`; `Kierros`: `8` / Vapaa (SVG infinity icon); session-only topbar mute (`🔊/🔇`) |

## Zero-PII Storage Boundaries

- **`localStorage` (`eskaripelit:v1:config`):** Stores only teacher configuration:
  `{ version: 1, kidLocked, hiddenIds, lastGameId, games: { [id]: { ... } } }`.
- **`sessionStorage` (`eskaripelit:v1:played`):** Stores `{ playedIds, justPlayedId, stationCelebrated, updatedAt }` with a 20-minute inactivity auto-clear.
- Zero child names, zero scores, zero usage counters, zero analytics, zero third-party network calls.

## Gameplay Shell, Scheduler & Pedagogical Guardrails

- **Finite 8 Rounds & Expanding Retrieval (`shared/scheduler.js`):** All games run 8-turn rounds (+ up to 3 expanding-retrieval review turns). Missed or assisted items re-enter at expanding lag (2 turns, then 4–5 turns) using nearest non-adjacent slot search so duplicate items (and `Lukujonot` base sequences) never appear back-to-back.
- **Fair Distractor Generation:** `Lukujonot` (`buildSequenceChoices`), `Lukusuora` (`buildArvioiChoices`), and `Laskut` (`buildChoices`) sample a uniform sorted answer rank before drawing below/above distractors to eliminate middle-answer bias. `Laskut` enforces stratified 8-turn rounds (warm-up, exact 4/4 operator mix with max 2 identical ops in a row, max 1 zero-result per round, zero back-to-back duplicate answers or commutative pairs) and ThinkMath always-2×5 ten-frame dot/slash visuals (`renderEquationFrame`). `Sarjoittaminen` matrices guarantee ≥ 2 novel off-board choices on every `2×2` and `3×3` rule, `dual` strips never pair color-only distractors, and `Jatka` always shows 2 full core repeats. `Puuttuva kirjain` enforces Finnish KÄTS phonetic guardrails (no medial double-letter splits, no `-UU` finals, no blanked `N` in `NK`, 8 distinct target letters per round, and 4 uniformly shuffled same-class core Finnish letter choices).
- **Picture Choices (`Etsi kuva`):** `Alku` and `Tavu` leave out pictures a child may name differently (`AMBIGUOUS_NAMES`: muki/kuppi, nalle/karhu). `Tavu` adds up to 3 pictures with the target's first letter, and no other picture begins with the shown syllable. Pictures that could share a name (`LOOKALIKE_GROUPS`) are never side by side. `Kuva → sana` takes its look-alike words from `ESKARI_SIMILAR_WORDS` in `shared/words.js`. The next question's four pictures are chosen and decoded while the current one is being solved.
- **Clock Motion (`Kello`):** one time value drives both hands, so they can never disagree. The roller (370 px per clock hour) sets a goal that the hands follow at 48 clock minutes per second at most, and a fast swipe may run only 7 minutes ahead. The hands never snap while winding; after `✓` they glide to the exact time so a slightly-off clock is never the model.
- **Calm Assisted Scaffolding:** `Lukusuora` (`sijoita`/`hypyt`), `Subitisaatio` (`1–10`), `Laskut` (default `Tuki: Ei` keeps the grid hidden on first-try correct, then uses 2-tier ochre hints — Miss 1 reveals `a` dots only, Miss 2 adds white-outlined dots or diagonal slashes; `Ruudukko` uses ochre cues), `Laskumato` (honest no-live-sum 4 progress dots + single dynamic equation readout showing addends only during drag, true sum on release in calm ochre on miss, dynamic DFS-backed Miss 1 start halo → Miss 2 directional ochre cue → Miss 3 locks just that single solution in ochre with fresh-grid expanding retrieval), `Tavutus` (uncapped 8-beat drum input, hyphenated retry on miss 1, ochre count-up model on miss 2), `Lukujonot` `Järjestä` (correct tiles lock in Sage, first tile given after miss 2 if none are locked), and `Puuttuva kirjain` (miss 1 syllable grouping + ochre target syllable, miss 2 narrowed choices + focus ring) progress through calm visual cues and finish with an ochre `assisted: true` reveal on miss 3 so children never stall indefinitely while the scheduler resurfaces the item later.
- **Bounded Image Memory (`shared/art.js`):** `EskariArt` maintains a 16-entry LRU decoded bitmap cache so long `Tavutus` and `Puuttuva kirjain` sessions stay light on school iPad RAM.
- **Progress Trail & Non-Reader Overlays:** Monochrome Fjord Petrol progress beads track turns cleanly (with a subtle completion pop). In-card Exit (`▶` / `⌂`) and End (animated star stamp + fading sunburst rays + `↻` / `⌂`) overlays are 100% text-free.

## Directory Layout

- `index.html` — Consolidated `Eskaripelit` Hub, in-place setup tray, and `#game-stage-host` iframe shell
- `ROADMAP.md` — Prioritized upcoming games and canonical UI guardrails
- `sw.js` & `manifest.json` — Atomic content-hashed offline Service Worker and PWA manifest
- `icons/` — Raster PNG (`icon-180.png`, `icon-192.png`, `icon-512.png`, `icon-512-maskable.png`) and SVG favicon (`icon-192.svg`)
- `shared/` — `palette.css`, `style.css`, `math.css`, `games.js`, `hub-icons.js`, `ui.js`, `scheduler.js`, `quantities.js`, `audio.js`, `words.js`, `art.js`
- `games/` — `subitisaatio`, `lukumaarien-vertailu`, `lukusuora`, `lukujonot`, `sarjoittaminen`, `yhteen-ja-vahennyslasku`, `laskumato`, `kello`, `tavutus`, `puuttuva-kirjain`, `tavut-sekaisin`, `etsi-kuva`
- `fonts/` — Self-hosted SIL Andika (`andika-regular.woff2`, `andika-bold.woff2`)
- `img/` — `textures/*-2x.webp`, `words/*.webp` (84 illustrations)
- `scripts/` — `check-ui.mjs` (UI/token/SW-hash/fairness/CVD guardrails), `check-fairness.mjs` (1,000-round simulation & CVD suite), `sw-hash.mjs`, `sync-sw-cache.mjs`
