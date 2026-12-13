# Eskaripelit — Architecture

## Overview

**Eskaripelit** is a zero-PII, offline-first static PWA designed for Finnish preschool (*esikoulu*, ages 6–7) classrooms on iPads (Landscape & Portrait) and 65" Clevertouch interactive boards (*Taulu*). It consolidates all numeracy (*Matikka*) and early literacy (*Kirjaimet*) games under one unified Risograph visual system and one friendly mascot (**T-Rex**).

### Path A: Multi-Page Static PWA + Native Cross-Document View Transitions
- Each game lives cleanly isolated under `games/<id>/index.html`, eliminating SPA timer/memory leaks across 6-hour school iPad days, preventing CSS bleed, and supporting native browser navigation.
- Smooth Hub ↔ Game navigation uses native CSS `@view-transition { navigation: auto; }` with `prefetch`-only `<script type="speculationrules">` (never `prerender`, preventing stale config reads).
- On Hub `pageshow` (`event.persisted`), `shared/ui.js` re-reads `localStorage` and `sessionStorage`, closes any open setup card cleanly, and re-renders so `✓` played stamps and Kid Mode lock state stay accurate across iPad Safari bfcache restores.

## Visual System: Unified Nordic Risograph

- **Unified Neutral Cotton Ground (`#F4F5F3`)**: Used across Hub, Setup, Gameplay, Modals, End screen, `<meta name="theme-color">`, and `manifest.json`, paired with a 2× lossless cotton-paper `.webp` tile (`img/textures/cotton-paper-2x.webp`, zero live `feTurbulence`).
- **Layer 1 — Static Atmosphere**: Borderless Fjord Mist corner slips (`--mist-slip-back`, `--mist-slip-front` multiply + 2× soy-ink speckle `#riso-grain-pat`), T-Rex puddle, side-by-side **T-Rex + 2-row `ESKARI-` / `PELIT`** OFL Fredoka wordmark, and the faint borderless organic blob tray (`.hub-tray`) cradling the game pebbles.
- **Layer 2 — Interactive Pieces (`RisoShapes`)**: Two-pass SVG cardstock sheets, pebbles, lozenges, stage cards (`.stage-card` / `.compare-card`), gameplay dock buttons, and progress beads with uniform `1.65px` warm charcoal ink outline (`#3A332D`, `vector-effect="non-scaling-stroke"`), pinned tonal under-pass, 2× soy-ink grain, and `0ms pointerdown` pass-alignment press physics.
- **Picture-Book Motion Cadence (`shared/palette.css`)**: Instant `55ms` press-down response paired with warm, readable transitions (`190–360ms` swaps/morphs, `520–720ms` stamps, wiggles, and station celebrations), fully honoring `prefers-reduced-motion: reduce`.
- **Semantic Palette (`shared/palette.css`)**:
  - Lead highlight: **Fjord Petrol** (`--brand: #215D63`)
  - Teacher `Taulu`: **Chalkboard Slate** (`--accent: #4A5560`)
  - Correct / Next (`→`) / Completed `✓`: **Sage** (`--sage: #3B7B54`)
  - Kid Retry (sole retry cue — **never red on kid answers**): **Sunny Marigold Ochre** (`--ochre: #DF9726`)
  - Hub Crayon Pastels: `butter`, `sky`, `sage`, `apricot`, `berry`

## Hub, Morphing Blob Setup & Kid Mode Flow

- **Side-by-Side Hero Lockup**: Front-facing thinking T-Rex (holding calculator + pencil) on the left paired with bold 2-row `ESKARI-` / `PELIT` wordmark on the right, maximizing vertical room across iPad Landscape (`1024×768`), Safari (`1024×700`), iPad Portrait (`768×1024`), and 65" Taulu (`1920×1080`) with zero scroll.
- **Icon-Only Top-Right Controls (`Opettaja` | `Taulu` | `Lapsi`)**:
  - **`Opettaja` (default):** Tapping any pebble smoothly morphs the faint borderless organic blob into a spacious, zero-flicker single-game setup card (2–3 pedagogically audited rows + `▶ Aloita` in Player mode).
  - **`Taulu`:** Tapping any pebble morphs the blob into that game's setup card with Chalkboard Slate accent + `▶ Aloita` in Taulu mode.
  - **`Lapsi` (Kid Station Prep):** Corner on/off toggles appear on pebbles (≥ 1 visible guardrail); tapping a pebble body opens its options with `OK`; inside the bottom of the blob sit **`Valmis`** (plus **`Nollaa ✓`** only when stamps exist).
- **Locked Kid Mode (`kidLocked: true`, persisted in `localStorage`):**
  - Top-right 3-icon bar disappears, leaving only a quiet muted **`🔒`** pebble (~480 ms radial hold or `Enter`/`Space` unlocks straight back to `Lapsi` prep).
  - Only included games appear, wordless, 1-tap direct launch (always enforcing `Pelaaja` mode, never accidentally `Taulu`).
  - **Automatic `Kaikki kerran` → Free Play:** With 2+ visible games, completed games receive a quiet Sage `✓` stamp and gently rest (soft wiggle on tap; End screen hides `↻` leaving `⌂`). Once all visible games are completed, T-Rex celebrates with a hop and all pebbles wake back up into Free Play while keeping their quiet Sage `✓` badges visible for across-the-table teacher verification.

## Zero-PII Storage Boundaries

- **`localStorage` (`eskaripelit:v1:config`):** Stores only teacher configuration:
  `{ version: 1, playMode, kidLocked, hiddenIds, lastGameId, games: { [id]: { ... } } }`.
- **`sessionStorage` (`eskaripelit:v1:played`):** Stores `{ playedIds, justPlayedId, stationCelebrated, updatedAt }` with a 20-minute inactivity auto-clear.
- Zero child names, zero scores, zero usage counters, zero analytics, zero third-party network calls.
- All storage access is wrapped in `try/catch` with in-memory fallback and strict schema validation against `shared/games.js`.

## Gameplay Shell & Finite 8 Rounds

- **No per-game `#setup-screen`:** Launching from the setup card's `▶ Aloita` or 1-tap Locked Kid Hub starts gameplay immediately with saved settings.
- **Finite 8 rounds across all 6 games:** `ROUND_LENGTH = 8` (+ up to 3 expanding-retrieval review turns in `Pelaaja` mode, `maxExtraTurns: 0` in `Taulu` mode). `Tavutus` offers `8 | ∞` and live session-only topbar mute (`🔊/🔇`).
- **Option B Progress Beads + Finish-Line Dino Egg:** Monochrome Fjord Petrol organic beads (solid petrol done, crisp white hollow ring with mist halo for current, quiet muted upcoming) leading to a hand-drawn inline Riso SVG **Dino Egg** at the finish line (dead still while thinking; subtle cracks + one-shot rock on the final two turns; hatches with sage sparkles on completion; hides automatically in `Tavutus` `∞` mode).
- **100% Non-Reader Exit Modal & End Screen:** Topbar muted `⌂` opens a text-free Risograph sheet (`▶` continue / `⌂` Hub, release-confirmed `on: 'up'`, zero red buttons). Every End screen plays a GPU-composited `steps(4)` T-Rex celebration flipbook (`img/mascot/trex-celebrate-stomp.webp`, static Frame 1 under `prefers-reduced-motion`, rotation-ready for additional celebrations) paired with icon-only `↻` / `⌂` controls (`Tavutus` preserves its interactive 8-word tappable mini-gallery).
- **Hub Mascot Idle Blink:** A tiny pixel-locked SVG eyelid overlay (`viewBox="0 0 592 640"`) sits over `trex-hero.webp` for calm cel-style blinks every ~5–8 s (automatically paused while hidden, playing, configuring, or under `prefers-reduced-motion`).

## Directory Layout

- `index.html` — Consolidated `ESKARIPELIT` Hub + morphing single-game setup overlay
- `shared/` — `palette.css`, `style.css`, `math.css`, `games.js`, `hub-icons.js`, `ui.js`, `scheduler.js`, `quantities.js`, `audio.js`, `words.js`, `art.js`
- `games/` — `subitisaatio`, `lukumaarien-vertailu`, `lukusuora`, `lukujonot`, `sarjoittaminen`, `tavutus`
- `fonts/` — Self-hosted SIL Andika (`andika-regular.woff2`, `andika-bold.woff2`) and OFL Fredoka variable (`fredoka-var.ttf`)
- `img/` — `mascot/trex-hero.webp`, `mascot/trex-celebrate-stomp.webp`, `textures/*-2x.webp`, `hands/hand-1..5.webp`, `words/*.webp` (60 illustrations)
- `scripts/check-ui.mjs` — Zero-dependency automated UI, token, schema, and service-worker precache guardrail script
