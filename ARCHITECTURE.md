# Eskaripelit — Architecture (v8 Consolidated)

## Overview

**Eskaripelit** is a zero-PII, offline-first static PWA designed for Finnish preschool (*esikoulu*, ages 6–7) classrooms on iPads (Landscape & Portrait) and 65" Clevertouch interactive boards (*Taulu*). It consolidates all numeracy (*Matikka*) and early literacy (*Kirjaimet*) games under one unified Risograph visual system and one friendly mascot (**T-Rex**).

### Path A: Multi-Page Static PWA + Native Cross-Document View Transitions
- Each game lives cleanly isolated under `games/<id>/index.html`, eliminating SPA timer/memory leaks across 6-hour school iPad days, preventing CSS bleed, and supporting native browser navigation.
- Smooth Hub ↔ Game navigation uses native CSS `@view-transition { navigation: auto; }` with `prefetch`-only `<script type="speculationrules">` (never `prerender`, preventing stale config reads).
- On Hub `pageshow` (`event.persisted`), `shared/ui.js` re-reads `localStorage` and `sessionStorage`, closes `Asetukset` if open, and re-renders cleanly so `✓` played stamps update reliably across iPad Safari bfcache restores.

## Visual System: Nordic Risograph

- **Unified Neutral Cotton Ground (`#F4F5F3`)**: Used across Hub, `Asetukset`, Gameplay, Modals, End screen, `<meta name="theme-color">`, and `manifest.json`, paired with a 2× lossless cotton-paper `.webp` tile (`img/textures/cotton-paper-2x.webp`, zero live `feTurbulence`).
- **Layer 1 — Static Atmosphere**: Borderless Fjord Mist corner slips (`--mist-slip-back`, `--mist-slip-front` multiply + 2× soy-ink speckle `#riso-grain-pat`), T-Rex puddle, and trimmed `ESKARIPELIT` OFL Fredoka wordmark.
- **Layer 2 — Interactive Pieces (`RisoShapes`)**: Two-pass SVG cardstock sheets, pebbles, lozenges, and beads with uniform `1.65px` warm charcoal ink outline (`#3A332D`, `vector-effect="non-scaling-stroke"`), pinned tonal under-pass, 2× soy-ink grain, and `0ms pointerdown` pass-alignment press physics.
- **Semantic Palette (`shared/palette.css`)**:
  - Lead highlight: **Fjord Petrol** (`--brand: #215D63`)
  - Teacher `Taulu`: **Chalkboard Slate** (`--accent: #4A5560`)
  - Correct / Next (`→`) / Completed `✓`: **Sage** (`--sage: #3B7B54`)
  - Kid Retry (sole retry cue — **never red on kid answers**): **Sunny Marigold Ochre** (`--ochre: #DF9726`)
  - Hub Crayon Pastels: `butter`, `sky`, `sage`, `apricot`, `berry`

## Consolidated Hub & Pure-Spacing Domain Grouping

- **Zero-scroll stacked centered cover** across iPad Landscape (`1024×768`), Safari (`1024×700`), iPad Portrait (`768×1024`), and 65" Taulu (`1920×1080`).
- **Wordless 1:1 inked pebbles** (`aria-label` + `title` preserved for accessibility).
- **Pure-spacing separation** (zero subject headers, zero row glyphs):
  - **Curated small stations (`≤ 5` visible games):** 1 centered row on Landscape/Taulu (with wider pure-space horizontal gap between mixed domains), `1–3` / `2×2` / `3+2` on Portrait.
  - **Full / larger library (`≥ 6` visible games):** Separate domain rows on Landscape/Taulu (up to 6 wide, max 2 rows for ≤ 12 games) and clean centered domain blocks on Portrait (`@media (orientation: portrait)`, 3–4 rows).
- **Kid-proofed top-right `⚙`:** ~450 ms radial-ring hold to open `Asetukset` (instant on keyboard `Enter`/`Space`), Chalkboard-Slate fill when `Taulu` is active, subtle corner dot when customized in `Pelaaja` mode.

## Station Flow: Quiet `✓` Played Stamps & `Kaikki kerran`

- **Session Played Stamps (`sessionStorage` key `eskaripelit:v1:played`):**
  - Payload: `{ playedIds: [...], justPlayedId: string|null, updatedAt: number }` — strictly zero PII, auto-clears after 20 minutes of inactivity or browser session close.
  - Completing a finite round stamps a quiet Sage `✓` onto the top-right of that pebble on return to the Hub.
  - **Station-Complete Auto-Wake:** When all visible games (at least 2) are stamped `✓`, T-Rex performs a joyful hop and stamps gently clear so fast finishers can keep playing freely.
- **Station Modes (`Vapaa` | `Kaikki kerran`):**
  - **`Vapaa` (default):** Any pebble can be tapped anytime. On End screen, `⌂` is Sage when another visible game is unplayed (nudging variety), else `↻` is Sage.
  - **`Kaikki kerran`:** End screen hides `↻` (leaving `⌂` as the sole Sage button); stamped Hub pebbles rest dimmed and give a soft friendly wiggle if tapped until all visible games finish.

## Zero-PII Storage Boundaries

- **`localStorage` (`eskaripelit:v1:config`):** Stores only teacher configuration:
  `{ version: 1, playMode, stationMode, hiddenIds, lastGameId, games: { [id]: { ... } } }`.
- Zero child names, zero scores, zero usage counters, zero analytics, zero third-party network calls.
- All `localStorage`/`sessionStorage` access is wrapped in `try/catch` with in-memory fallback and strict schema validation against `shared/games.js` (guaranteeing ≥ 1 visible game, ≥ 1 quantity format, and range/option invariants).

## Gameplay Shell & Finite 8 Rounds

- **No per-game `#setup-screen`:** Tapping any Hub pebble (or `▶ Aloita` in `Asetukset`) launches directly into gameplay with saved settings.
- **Finite 8 rounds across all 6 games:** `ROUND_LENGTH = 8` (+ up to 3 expanding-retrieval review turns in `Pelaaja` mode, `maxExtraTurns: 0` in `Taulu` mode). `Tavutus` retains `8 | ∞` in `Asetukset` for open-ended circle time.
- **Option B Progress Beads:** Monochrome Fjord Petrol organic beads (solid petrol done, crisp white hollow ring with mist halo for current, quiet muted upcoming).
- **100% Non-Reader Exit Modal & End Screen:** Topbar muted `⌂` opens a text-free Risograph sheet (`▶` continue / `⌂` Hub, release-confirmed `on: 'up'`, zero red buttons). Every End screen features `trex-hero.webp` and icon-only `↻` / `⌂` controls (`Tavutus` preserves its interactive 8-word tappable mini-gallery).

## Directory Layout

- `index.html` — Consolidated `ESKARIPELIT` Hub + `Asetukset` sheet
- `shared/` — `palette.css`, `style.css`, `math.css`, `games.js`, `hub-icons.js`, `ui.js`, `scheduler.js`, `quantities.js`, `audio.js`, `words.js`, `art.js`
- `games/` — `subitisaatio`, `lukumaarien-vertailu`, `lukusuora`, `lukujonot`, `sarjoittaminen`, `tavutus`
- `fonts/` — Self-hosted SIL Andika (`andika-regular.woff2`, `andika-bold.woff2`) and OFL Fredoka variable (`fredoka-var.ttf`)
- `img/` — `mascot/trex-hero.webp`, `textures/*-2x.webp`, `hands/hand-1..5.webp`, `words/*.webp` (60 illustrations)
- `scripts/check-ui.mjs` — Zero-dependency automated UI, token, schema, and service-worker precache guardrail script
