#!/usr/bin/env node
/* Eskaripelit — Sync sw.js CACHE_NAME to the deterministic SHA-256 content hash
 * Usage: node scripts/sync-sw-cache.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeSwCacheHash } from './sw-hash.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const swPath = path.join(ROOT, 'sw.js');

const swText = fs.readFileSync(swPath, 'utf8');
const { cacheName, missing } = computeSwCacheHash(ROOT, swText);

if (missing.length > 0) {
  console.error('[sync-sw-cache] Missing precached file(s):');
  for (const m of missing) {
    console.error(`  - ${m.url} (${m.rel})`);
  }
  process.exit(1);
}

const nextText = swText
  .replace(/const\s+CACHE_NAME\s*=\s*['"][^'"]+['"];/, `const CACHE_NAME = '${cacheName}';`)
  .replace(/\(eskaripelit-cache-[^)]+\)/, `(${cacheName})`);

if (nextText === swText) {
  console.log(`[sync-sw-cache] sw.js already up to date (${cacheName}).`);
} else {
  fs.writeFileSync(swPath, nextText, 'utf8');
  console.log(`[sync-sw-cache] Updated sw.js CACHE_NAME -> ${cacheName}`);
}
