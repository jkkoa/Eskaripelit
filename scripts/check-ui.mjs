#!/usr/bin/env node
/* Eskaripelit — Zero-Dependency Single-Repo UI & Asset Guardrail Script
 * Usage: node scripts/check-ui.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { computeSwCacheHash, formatAssetHashes, ASSET_HASHES_RE } from './sw-hash.mjs';
import { runFairnessAndCvdChecks } from './check-fairness.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const REPO_NAME = path.basename(ROOT);

const errors = [];

function fail(msg) {
  errors.push(msg);
}

function walkFiles(dir, relBase = '') {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const abs = path.join(dir, entry.name);
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      out.push(...walkFiles(abs, rel));
    } else {
      out.push({ abs, rel });
    }
  }
  return out;
}

function stripCssComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
}

const allFiles = walkFiles(ROOT);

/* 1. Every games/<id> directory is declared in shared/games.js with valid domain & option schema,
 *    and NO games/<id>/index.html contains #setup-screen. */
const gamesDir = path.join(ROOT, 'games');
const gameIds = fs.existsSync(gamesDir)
  ? fs.readdirSync(gamesDir, { withFileTypes: true })
      .filter(d => d.isDirectory() && !d.name.startsWith('.'))
      .map(d => d.name)
      .sort()
  : [];

const gamesJsPath = path.join(ROOT, 'shared/games.js');
let registeredGames = [];
if (!fs.existsSync(gamesJsPath)) {
  fail('Missing shared/games.js');
} else {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(gamesJsPath, 'utf8'), sandbox, { filename: 'shared/games.js' });
  const registry = sandbox.window.ESKARI_GAMES;
  const domains = sandbox.window.ESKARI_DOMAINS;
  const validDomains = new Set((Array.isArray(domains) ? domains : []).map(d => d.id));

  if (!Array.isArray(registry) || registry.length === 0) {
    fail('shared/games.js must define a non-empty window.ESKARI_GAMES array');
  } else {
    registeredGames = Array.from(registry);
    const byId = new Map(registry.map(g => [g.id, g]));
    for (const id of gameIds) {
      const entry = byId.get(id);
      if (!entry) {
        fail(`games/${id} is not declared in shared/games.js`);
        continue;
      }
      if (!entry.domain || !validDomains.has(entry.domain)) {
        fail(`shared/games.js entry "${id}" has invalid domain "${entry.domain}"`);
      }
      if (!entry.defaults || typeof entry.defaults !== 'object') {
        fail(`shared/games.js entry "${id}" missing defaults object`);
      }
      if (!Array.isArray(entry.groups) || entry.groups.length === 0) {
        fail(`shared/games.js entry "${id}" missing non-empty option groups schema`);
      }
    }
    for (const entry of registry) {
      if (!gameIds.includes(entry.id)) {
        fail(`shared/games.js declares "${entry.id}" but games/${entry.id}/ directory does not exist`);
      }
    }
  }
}

for (const id of gameIds) {
  const htmlRel = `games/${id}/index.html`;
  const htmlPath = path.join(ROOT, htmlRel);
  if (!fs.existsSync(htmlPath)) {
    fail(`Missing ${htmlRel}`);
    continue;
  }
  const html = fs.readFileSync(htmlPath, 'utf8');
  if (/id=["']setup-screen["']/.test(html) || /#setup-screen\b/.test(html)) {
    fail(`${htmlRel} must not contain #setup-screen (configuration lives in the Hub setup tray)`);
  }
  if (/type=["']speculationrules["']/i.test(html)) {
    fail(`${htmlRel} must not contain dead <script type="speculationrules"> blocks`);
  }
}

/* Also verify index.html has no dead speculationrules block */
const rootHtmlPath = path.join(ROOT, 'index.html');
if (fs.existsSync(rootHtmlPath)) {
  const rootHtml = fs.readFileSync(rootHtmlPath, 'utf8');
  if (/type=["']speculationrules["']/i.test(rootHtml)) {
    fail('index.html must not contain dead <script type="speculationrules"> blocks');
  }
}

/* 2. Raw hex colors outside shared/palette.css (plus allowed exceptions) */
const HEX_RE = /(?<![\w-])#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?![\w-])/g;
const ALLOW_HEX = new Set(['#ffffff', '#fff']);
const HEX_SCAN_EXTS = new Set(['.css', '.js', '.mjs', '.html', '.svg']);

for (const { abs, rel } of allFiles) {
  const ext = path.extname(rel).toLowerCase();
  if (!HEX_SCAN_EXTS.has(ext)) continue;
  if (rel === 'shared/palette.css') continue;
  if (rel === 'scripts/check-ui.mjs') continue;
  if (rel.startsWith('icons/') && ext === '.svg') continue;

  const lines = fs.readFileSync(abs, 'utf8').split(/\r?\n/);
  let inPaletteBlock = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (rel === 'games/sarjoittaminen/app.js') {
      if (line.includes('PALETTE_COLORS_START')) inPaletteBlock = true;
      if (line.includes('PALETTE_COLORS_END')) {
        inPaletteBlock = false;
        continue;
      }
      if (inPaletteBlock) continue;
    }
    if (ext === '.html' && /<meta\s+name="theme-color"/i.test(line)) continue;

    let match;
    HEX_RE.lastIndex = 0;
    while ((match = HEX_RE.exec(line)) !== null) {
      const hex = match[0].toLowerCase();
      if (ALLOW_HEX.has(hex)) continue;
      fail(`Raw hex color ${match[0]} in ${rel}:${i + 1} (use CSS var from shared/palette.css)`);
    }
  }
}

/* 3. Hardcoded border-radius values in *.css */
const ALLOWED_RADIUS_TOKEN = /^(?:var\(--radius-[a-z0-9-]+\)|50%|999px|0)$/i;
for (const { abs, rel } of allFiles) {
  if (path.extname(rel).toLowerCase() !== '.css') continue;
  if (rel === 'shared/palette.css') continue;

  const lines = stripCssComments(fs.readFileSync(abs, 'utf8')).split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/border-radius\s*:\s*([^;]+);/i);
    if (!m) continue;
    const rawVal = m[1].replace(/\s*!important\s*$/i, '').trim();
    const bad = rawVal.split(/\s+/).filter(p => !ALLOWED_RADIUS_TOKEN.test(p));
    if (bad.length > 0) {
      fail(`Hardcoded border-radius "${rawVal}" in ${rel}:${i + 1} (use var(--radius-*), 50%, 999px, or 0)`);
    }
  }
}

/* 3b. Riso look: a game's page has its Hub tile's colour, and nothing has an outline or an offset shadow */
for (const { id, tile } of registeredGames) {
  const htmlRel = `games/${id}/index.html`;
  const abs = path.join(ROOT, htmlRel);
  if (!fs.existsSync(abs)) continue;
  const ground = (/<html[^>]*\bdata-ground="([a-z]+)"/i.exec(fs.readFileSync(abs, 'utf8')) || [])[1];
  if (ground !== tile) {
    fail(`${htmlRel} needs <html data-ground="${tile}"> to match its Hub tile in shared/games.js (found "${ground || 'none'}")`);
  }
}

const OUTLINE_RE = /\bborder(?:-color)?\s*:[^;]*var\(--ink-line\)/;
const OFFSET_SHADOW_RE = /\bbox-shadow\s*:\s*(?!inset\b)(?:var\(--offset-[a-z-]+\)|[1-9][\d.]*px)\s+(?:var\(--offset-[a-z-]+\)|[1-9][\d.]*px)\s+0\s+0\b/;
for (const { abs, rel } of allFiles) {
  if (!/^games\/[^/]+\/style\.css$/.test(rel.split(path.sep).join('/'))) continue;
  const lines = stripCssComments(fs.readFileSync(abs, 'utf8')).split(/\r?\n/);
  lines.forEach((line, i) => {
    if (OUTLINE_RE.test(line)) fail(`Ink outline in ${rel}:${i + 1} (riso shapes have no outline)`);
    if (OFFSET_SHADOW_RE.test(line)) fail(`Offset shadow in ${rel}:${i + 1} (riso shapes are flat)`);
  });
}

/* 4. Assert ICON_CHECK is not redefined inside any games/<id>/app.js */
for (const id of gameIds) {
  const jsRel = `games/${id}/app.js`;
  const jsPath = path.join(ROOT, jsRel);
  if (!fs.existsSync(jsPath)) continue;
  const js = fs.readFileSync(jsPath, 'utf8');
  if (/\b(?:const|let|var)\s+ICON_CHECK\b/.test(js)) {
    fail(`Duplicate local ICON_CHECK definition in ${jsRel} (use EskariUI.ICON_CHECK)`);
  }
}

/* 5. Assert sw.js precaches all shared/*, icons/*, games/*, fonts/*, img/* and CACHE_NAME matches content hash */
const swPath = path.join(ROOT, 'sw.js');
if (!fs.existsSync(swPath)) {
  fail('Missing sw.js');
} else {
  const swText = fs.readFileSync(swPath, 'utf8');
  const coreMatch = swText.match(/const\s+CORE_ASSETS\s*=\s*\[([\s\S]*?)\];/);
  const mediaMatch = swText.match(/const\s+MEDIA_ASSETS\s*=\s*\[([\s\S]*?)\];/);
  if (!coreMatch || !mediaMatch) {
    fail('Could not parse CORE_ASSETS / MEDIA_ASSETS arrays in sw.js');
  } else {
    const listedCore = new Set([...coreMatch[1].matchAll(/['"]([^'"]+)['"]/g)].map(m => m[1]));
    const listedAll = new Set([
      ...listedCore,
      ...[...mediaMatch[1].matchAll(/['"]([^'"]+)['"]/g)].map(m => m[1])
    ]);

    const checkDirPrecached = (subDir, targetSet, label) => {
      const absDir = path.join(ROOT, subDir);
      if (!fs.existsSync(absDir)) {
        fail(`Missing directory ${subDir}`);
        return;
      }
      for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
        if (!entry.isFile() || entry.name.startsWith('.')) continue;
        const expected = `./${subDir}/${entry.name}`;
        if (!targetSet.has(expected)) {
          fail(`sw.js ${label} missing ${expected}`);
        }
      }
    };

    checkDirPrecached('icons', listedCore, 'CORE_ASSETS');
    checkDirPrecached('shared', listedCore, 'CORE_ASSETS');
    checkDirPrecached('fonts', listedAll, 'MEDIA_ASSETS');
    checkDirPrecached('img/textures', listedAll, 'MEDIA_ASSETS');
    checkDirPrecached('img/hands', listedAll, 'MEDIA_ASSETS');
    checkDirPrecached('img/words', listedAll, 'MEDIA_ASSETS');

    for (const id of gameIds) {
      for (const fname of ['index.html', 'style.css', 'app.js']) {
        const rel = `games/${id}/${fname}`;
        if (!fs.existsSync(path.join(ROOT, rel))) continue;
        const expected = `./${rel}`;
        if (!listedCore.has(expected)) {
          fail(`sw.js CORE_ASSETS missing ${expected}`);
        }
      }
    }

    const { cacheName: expectedCacheName, missing, assetHashes } = computeSwCacheHash(ROOT, swText);
    for (const m of missing) {
      fail(`sw.js lists non-existent asset ${m.url} (${m.rel})`);
    }
    const hashesMatch = swText.match(ASSET_HASHES_RE);
    if (!hashesMatch || hashesMatch[0] !== formatAssetHashes(assetHashes)) {
      fail('sw.js ASSET_HASHES is missing or stale; run "node scripts/sync-sw-cache.mjs"');
    }
    const cacheNameMatch = swText.match(/const\s+CACHE_NAME\s*=\s*['"]([^'"]+)['"];/);
    if (!cacheNameMatch) {
      fail('sw.js missing CACHE_NAME declaration');
    } else if (cacheNameMatch[1] !== expectedCacheName) {
      fail(`sw.js CACHE_NAME "${cacheNameMatch[1]}" is stale (expected "${expectedCacheName}"); run "node scripts/sync-sw-cache.mjs"`);
    }
  }
}

/* 6. Motion tokens: zero raw CSS durations outside shared/palette.css, and no comma-list transition-duration/-timing-function */
const RAW_TIME_RE = /(?<![\w.-])\d*\.?\d+m?s\b/g;
for (const { abs, rel } of allFiles) {
  if (path.extname(rel).toLowerCase() !== '.css') continue;
  if (rel === 'shared/palette.css') continue;

  const lines = stripCssComments(fs.readFileSync(abs, 'utf8')).split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    RAW_TIME_RE.lastIndex = 0;
    const m = RAW_TIME_RE.exec(line);
    if (m) {
      fail(`Raw duration "${m[0]}" in ${rel}:${i + 1} (use var(--dur-*) from shared/palette.css)`);
    }
    const listMatch = line.match(/transition-(?:duration|timing-function)\s*:\s*([^;]+);/i);
    if (listMatch && listMatch[1].includes(',')) {
      fail(`Comma-list ${listMatch[0].split(':')[0].trim()} in ${rel}:${i + 1} (use --press-t / --press-e instead)`);
    }
  }
}

/* 7. Viewport height fallback: every 100dvh in *.css must be immediately preceded by 100vh */
for (const { abs, rel } of allFiles) {
  if (path.extname(rel).toLowerCase() !== '.css') continue;
  const lines = stripCssComments(fs.readFileSync(abs, 'utf8')).split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (/\b100dvh\b/.test(lines[i])) {
      const prev = i > 0 ? lines[i - 1] : '';
      if (!/\b100vh\b/.test(prev)) {
        fail(`100dvh without preceding 100vh fallback in ${rel}:${i + 1}`);
      }
    }
  }
}

/* 8. Balanced CSS braces in every *.css file */
for (const { abs, rel } of allFiles) {
  if (path.extname(rel).toLowerCase() !== '.css') continue;
  const text = stripCssComments(fs.readFileSync(abs, 'utf8'));
  let depth = 0;
  let line = 1;
  for (const ch of text) {
    if (ch === '\n') line += 1;
    else if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    if (depth < 0) {
      fail(`Unbalanced "}" in ${rel}:${line}`);
      break;
    }
  }
  if (depth > 0) fail(`Unclosed "{" in ${rel} (${depth} missing "}")`);
}

/* 9. 1,000-round fairness, scheduler, matrix novelty & CIELAB ΔE CVD simulation suite */
runFairnessAndCvdChecks(ROOT, fail);

if (errors.length > 0) {
  console.error(`\n[check-ui] ${REPO_NAME}: ${errors.length} violation(s) found:\n`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  console.error('');
  process.exit(1);
} else {
  console.log(`[check-ui] ${REPO_NAME}: all checks passed (${gameIds.length} games + 1,000-round fairness & CVD verified).`);
}
