/* Eskaripelit — Automated 1,000-Round Fairness, Logic & CVD Verification Suite
 * Loaded and executed by scripts/check-ui.mjs (zero external dependencies).
 * Exercises the real production modules (scheduler, Lukujonot, Lukusuora, Sarjoittaminen)
 * inside a minimal mock-DOM Node vm sandbox so tests never drift from production code.
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

function createMockElement(tag = 'div') {
  const classSet = new Set();
  const children = [];
  const el = {
    tagName: tag.toUpperCase(),
    id: '',
    className: '',
    textContent: '',
    innerHTML: '',
    disabled: false,
    dataset: {},
    children,
    style: {
      setProperty() {},
      removeProperty() {}
    },
    classList: {
      add(...cls) { cls.forEach(c => classSet.add(c)); },
      remove(...cls) { cls.forEach(c => classSet.delete(c)); },
      toggle(c, force) {
        if (force === undefined) {
          if (classSet.has(c)) classSet.delete(c); else classSet.add(c);
        } else if (force) classSet.add(c);
        else classSet.delete(c);
      },
      contains(c) { return classSet.has(c); }
    },
    setAttribute() {},
    getAttribute() { return ''; },
    addEventListener() {},
    removeEventListener() {},
    appendChild(child) { child.parentNode = el; children.push(child); return child; },
    removeChild(child) {
      const idx = children.indexOf(child);
      if (idx >= 0) children.splice(idx, 1);
      if (child) child.parentNode = null;
      return child;
    },
    replaceChildren(...nodes) { children.length = 0; nodes.forEach(n => { n.parentNode = el; children.push(n); }); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100 }; },
    createSVGPoint() { return { x: 0, y: 0, matrixTransform() { return { x: 0, y: 0 }; } }; }
  };
  return el;
}

function loadGameHooks(rootDir, gameRelPath, extraScripts = []) {
  const elements = new Map();
  const getEl = (id) => {
    if (!elements.has(id)) {
      const el = createMockElement();
      el.id = id;
      elements.set(id, el);
    }
    return elements.get(id);
  };

  const sandbox = {
    Math,
    Date,
    Set,
    Map,
    Array,
    Object,
    Number,
    String,
    Boolean,
    RegExp,
    Error,
    JSON,
    console,
    performance: { now: () => 1000 },
    setTimeout: () => 1,
    clearTimeout() {},
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    document: {
      getElementById: getEl,
      querySelector: () => createMockElement(),
      querySelectorAll: () => [],
      createElement: (tag) => createMockElement(tag),
      createElementNS: (_ns, tag) => createMockElement(tag),
      createDocumentFragment: () => createMockElement('fragment'),
      addEventListener() {}
    },
    window: null
  };

  sandbox.window = {
    __ESKARI_HOOKS: {},
    addEventListener() {},
    EskariAudio: {
      isMuted: () => false,
      setMuted() {},
      unlock() {},
      playSoftTap() {},
      playSyllable() {},
      playRoundComplete() {}
    },
    EskariArt: {
      preloadIdle() {},
      preloadWords: () => Promise.resolve([]),
      preloadOne: () => Promise.resolve({ url: '' }),
      isDecoded: () => true,
      wordUrl: (id) => `${id}.webp`
    },
    EskariUI: {
      ICON_CHECK: '<svg/>',
      ICON_ARROW_RIGHT: '<svg/>',
      ICON_SOUND_ON: '<svg/>',
      ICON_SOUND_OFF: '<svg/>',
      ICON_DRUM: '<svg/>',
      ICON_REPLAY: '<svg/>',
      RisoShapes: { setBtnContent() {} },
      decorateTopbarTool() {},
      setLastGameId() {},
      getGameConfig: () => ({ playMode: 'player' }),
      wireExitModal: () => ({ open() {}, close() {} }),
      createEndScreen: () => ({ show() {}, hide() {}, canReplay: () => true, isReady: () => true }),
      createAdvanceGate: () => ({ arm() {}, reset() {}, ready: () => true }),
      renderProgressDots() {},
      bindFastTap() {},
      beginSwap: () => ({ commit() {}, cancel() {} }),
      swapContent: (_target, fn) => { if (typeof fn === 'function') fn(); },
      clearSwap() {},
      isSwapping: () => false,
      markChosen() {},
      prefersReducedMotion: () => true,
      motionMs: () => 0,
      isStageLive: () => true,
      afterStageLive() {},
      waitForReady() {},
      isValidPointerDown: () => true,
      isGhostClick: () => false,
      goHome() {}
    }
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.document = sandbox.document;
  sandbox.window.performance = sandbox.performance;

  const schedulerCode = fs.readFileSync(path.join(rootDir, 'shared/scheduler.js'), 'utf8');
  vm.runInNewContext(schedulerCode, sandbox, { filename: 'shared/scheduler.js' });

  for (const rel of extraScripts) {
    const code = fs.readFileSync(path.join(rootDir, rel), 'utf8');
    vm.runInNewContext(code, sandbox, { filename: rel });
  }

  const gameCode = fs.readFileSync(path.join(rootDir, gameRelPath), 'utf8');
  vm.runInNewContext(gameCode, sandbox, { filename: gameRelPath });

  return {
    EskariScheduler: sandbox.window.EskariScheduler,
    EskariQuantities: sandbox.window.EskariQuantities,
    ESKARI_WORDS: sandbox.window.ESKARI_WORDS,
    ESKARI_SIMILAR_WORDS: sandbox.window.ESKARI_SIMILAR_WORDS,
    hooks: sandbox.window.__ESKARI_HOOKS
  };
}

/* ==========================================================================
   CIELAB ΔE2000 & ΔE76 + Machado 2009 CVD Simulation
   ========================================================================== */
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function srgbToLin(c) {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function linRgbToLab([r, g, b]) {
  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047;
  const y = (0.2126729 * r + 0.7151522 * g + 0.0721750 * b) / 1.00000;
  const z = (0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / 1.08883;
  const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function deltaE76(l1, l2) {
  return Math.hypot(l1[0] - l2[0], l1[1] - l2[1], l1[2] - l2[2]);
}

function deltaE2000(lab1, lab2) {
  const [L1, a1, b1] = lab1;
  const [L2, a2, b2] = lab2;
  const avgLp = (L1 + L2) / 2;
  const C1 = Math.hypot(a1, b1);
  const C2 = Math.hypot(a2, b2);
  const avgC = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Math.pow(avgC, 7) / (Math.pow(avgC, 7) + Math.pow(25, 7))));
  const a1p = (1 + G) * a1;
  const a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1);
  const C2p = Math.hypot(a2p, b2);
  const avgCp = (C1p + C2p) / 2;
  const h1p = (Math.atan2(b1, a1p) * 180 / Math.PI + 360) % 360;
  const h2p = (Math.atan2(b2, a2p) * 180 / Math.PI + 360) % 360;
  let dhp = h2p - h1p;
  if (C1p * C2p === 0) dhp = 0;
  else if (dhp > 180) dhp -= 360;
  else if (dhp < -180) dhp += 360;
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * Math.PI / 180);
  const dLp = L2 - L1;
  const dCp = C2p - C1p;
  let avgHp = (h1p + h2p) / 2;
  if (C1p * C2p === 0) avgHp = h1p + h2p;
  else if (Math.abs(h1p - h2p) > 180) avgHp += (h1p + h2p < 360 ? 180 : -180);
  const T = 1
    - 0.17 * Math.cos((avgHp - 30) * Math.PI / 180)
    + 0.24 * Math.cos((2 * avgHp) * Math.PI / 180)
    + 0.32 * Math.cos((3 * avgHp + 6) * Math.PI / 180)
    - 0.20 * Math.cos((4 * avgHp - 63) * Math.PI / 180);
  const SL = 1 + (0.015 * Math.pow(avgLp - 50, 2)) / Math.sqrt(20 + Math.pow(avgLp - 50, 2));
  const SC = 1 + 0.045 * avgCp;
  const SH = 1 + 0.015 * avgCp * T;
  const RT = -2 * Math.sqrt(Math.pow(avgCp, 7) / (Math.pow(avgCp, 7) + Math.pow(25, 7)))
    * Math.sin((60 * Math.exp(-Math.pow((avgHp - 275) / 25, 2))) * Math.PI / 180);
  return Math.sqrt(
    Math.pow(dLp / SL, 2)
    + Math.pow(dCp / SC, 2)
    + Math.pow(dHp / SH, 2)
    + RT * (dCp / SC) * (dHp / SH)
  );
}

const CVD_MATRICES = {
  normal: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998]
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.011820, 0.042940, 0.968881]
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.303900]
  ]
};

function simLab(hex, mode) {
  const lin = hexToRgb(hex).map(srgbToLin);
  const M = CVD_MATRICES[mode];
  const out = M.map(row => Math.max(0, Math.min(1, row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2])));
  return linRgbToLab(out);
}

function assertUniformRanks(rankCounts, label, fail) {
  const total = rankCounts.reduce((a, b) => a + b, 0);
  const k = rankCounts.length;
  const expected = 1 / k;
  const freqs = rankCounts.map(c => c / total);
  const maxFreq = Math.max(...freqs);
  const minFreq = Math.min(...freqs);
  // Generous enough for random Monte Carlo variance over 1,000+ rounds, strict enough to catch median bias
  if (maxFreq > expected + 0.09 || minFreq < expected - 0.09) {
    const pct = freqs.map((f, i) => `r${i}=${(f * 100).toFixed(1)}%`).join(', ');
    fail(`${label}: biased answer-rank distribution [${pct}] (expected ~${(expected * 100).toFixed(1)}% each)`);
  }
}

export function runFairnessAndCvdChecks(rootDir, fail) {
  const SIM_ROUNDS = 1000;

  /* 1. Scheduler back-to-back invariant across 1,000 simulated rounds with misses */
  {
    const { EskariScheduler } = loadGameHooks(rootDir, 'games/lukujonot/app.js');
    for (const poolSize of [3, 5, 8]) {
      const pool = Array.from({ length: poolSize }, (_, i) => `item-${i}`);
      for (let r = 0; r < SIM_ROUNDS; r++) {
        const s = EskariScheduler.createSession({ pool, roundLength: 8, maxExtraTurns: 3, maxRequeuesPerKey: 2 });
        let prevKey = null;
        let guard = 0;
        while (!s.isDone() && guard++ < 30) {
          const cur = s.current();
          if (prevKey !== null && cur.key === prevKey) {
            fail(`Scheduler back-to-back duplicate "${cur.key}" (poolSize=${poolSize})`);
            return;
          }
          prevKey = cur.key;
          const roll = Math.random();
          s.record({ correct: roll > 0.35, assisted: roll <= 0.15 });
        }
      }
    }
  }

  /* 2. Lukujonot 1,000-round fairness, base-sequence uniqueness, step-5 disable, and distractors */
  {
    const { EskariScheduler, hooks } = loadGameHooks(rootDir, 'games/lukujonot/app.js');
    const L = hooks.lukujonot;
    if (!L) {
      fail('Failed to load Lukujonot test hooks');
    } else {
      if (L.buildAskeleetCandidates(L.RANGES['0-20'], 5, 1).length !== 0) {
        fail('Lukujonot 0-20 step 5 must return no candidates');
      }

      const configs = [
        { task: 'puuttuva', rangeId: '0-10',  dir: 'eteen',  expectUniqueBases: false },
        { task: 'puuttuva', rangeId: '0-20',  dir: 'eteen',  expectUniqueBases: true },
        { task: 'puuttuva', rangeId: '0-100', dir: 'taakse', expectUniqueBases: true },
        { task: 'askeleet', rangeId: '0-10',  step: '2',  dir: 'eteen',  expectUniqueBases: false },
        { task: 'askeleet', rangeId: '0-20',  step: '2',  dir: 'eteen',  expectUniqueBases: true },
        { task: 'askeleet', rangeId: '0-100', step: '2',  dir: 'eteen',  expectUniqueBases: true },
        { task: 'askeleet', rangeId: '0-100', step: '5',  dir: 'taakse', expectUniqueBases: true },
        { task: 'askeleet', rangeId: '0-100', step: '10', dir: 'eteen',  expectUniqueBases: false }
      ];

      for (const cfg of configs) {
        const range = L.RANGES[cfg.rangeId];
        const rankCounts = Array(range.choiceCount).fill(0);
        let backToBackBaseViolations = 0;
        let uniqueBaseViolations = 0;
        let invalidChoiceViolations = 0;
        let lowCompatViolations = 0;

        for (let r = 0; r < SIM_ROUNDS; r++) {
          const pool = cfg.task === 'puuttuva'
            ? L.buildPuuttuvaPool(range, cfg.dir)
            : L.buildAskeleetPool(range, cfg.step, cfg.dir);

          if (cfg.expectUniqueBases) {
            const baseSet = new Set(pool.map(L.getBaseSequenceKey));
            if (baseSet.size < pool.length) uniqueBaseViolations += 1;
          }

          const sess = EskariScheduler.createSession({
            pool,
            roundLength: 8,
            maxExtraTurns: 3,
            maxRequeuesPerKey: 2,
            sameGroup: (a, b) => L.getBaseSequenceKey(a) === L.getBaseSequenceKey(b)
          });

          let prevBase = null;
          let guard = 0;
          while (!sess.isDone() && guard++ < 20) {
            const key = sess.current().key;
            const base = L.getBaseSequenceKey(key);
            if (prevBase !== null && base === prevBase) backToBackBaseViolations += 1;
            prevBase = base;

            const turn = L.parseTurnKey(key);
            const choices = L.buildSequenceChoices(turn.nums, turn.missingIdx, turn.step, range);
            const visible = new Set(turn.nums.filter((_, i) => i !== turn.missingIdx));

            const uniqueChoices = new Set(choices);
            const valid = choices.length === range.choiceCount
              && uniqueChoices.size === range.choiceCount
              && uniqueChoices.has(turn.target)
              && choices.every(v => Number.isInteger(v) && v >= range.min && v <= range.max && !visible.has(v));
            if (!valid) invalidChoiceViolations += 1;

            const sorted = choices.slice().sort((a, b) => a - b);
            const rank = sorted.indexOf(turn.target);
            if (rank >= 0 && rank < rankCounts.length) rankCounts[rank] += 1;

            const absStep = Math.abs(turn.step);
            if (absStep > 1) {
              let availCompat = 0;
              for (let v = range.min; v <= range.max; v++) {
                if (v !== turn.target && !visible.has(v) && ((v - turn.target) % absStep + absStep) % absStep === 0) {
                  availCompat += 1;
                }
              }
              const gotCompat = choices.filter(v => v !== turn.target && ((v - turn.target) % absStep + absStep) % absStep === 0).length;
              if (gotCompat < Math.min(2, availCompat)) lowCompatViolations += 1;
            }

            sess.record({ correct: Math.random() > 0.2 });
          }
        }

        const label = `Lukujonot ${cfg.task} ${cfg.rangeId}${cfg.step ? ` step=${cfg.step}` : ''}`;
        if (backToBackBaseViolations > 0) fail(`${label}: ${backToBackBaseViolations} back-to-back base-sequence collision(s)`);
        if (uniqueBaseViolations > 0) fail(`${label}: ${uniqueBaseViolations} round(s) repeated base sequence when pool >= 8`);
        if (invalidChoiceViolations > 0) fail(`${label}: ${invalidChoiceViolations} invalid choice set(s)`);
        if (lowCompatViolations > 0) fail(`${label}: ${lowCompatViolations} turn(s) had < 2 step-compatible distractors`);
        // Rank uniformity check on wide ranges (skip 0-10 step 2 where 0 & 10 edge targets heavily clamp feasible ranks)
        if (!(cfg.task === 'askeleet' && cfg.rangeId === '0-10')) {
          assertUniformRanks(rankCounts, label, fail);
        }
      }
    }
  }

  /* 3. Lukusuora 1,000-round midpoint exclusion, tolerances, and Arvioi rank uniformity */
  {
    const { hooks } = loadGameHooks(rootDir, 'games/lukusuora/app.js');
    const S = hooks.lukusuora;
    if (!S) {
      fail('Failed to load Lukusuora test hooks');
    } else {
      // Check tolerances
      if (!S.isWithinTolerance(55, 50, S.RANGES['0-100'], 'sijoita', 'viivat')
        || S.isWithinTolerance(56, 50, S.RANGES['0-100'], 'sijoita', 'viivat')) {
        fail('Lukusuora 0-100 viivat sijoita tolerance must be 5');
      }
      if (!S.isWithinTolerance(5.6, 6, S.RANGES['0-10'], 'hypyt', 'puolivali')
        || S.isWithinTolerance(5.35, 6, S.RANGES['0-10'], 'hypyt', 'puolivali')) {
        fail('Lukusuora 0-10 unmarked hypyt tolerance must be < 0.5 (0.45)');
      }
      if (!S.isWithinTolerance(10.4, 10, S.RANGES['0-20'], 'hypyt', 'puolivali')
        || S.isWithinTolerance(10.6, 10, S.RANGES['0-20'], 'hypyt', 'puolivali')) {
        fail('Lukusuora 0-20 unmarked hypyt tolerance must be < 0.5 (0.45)');
      }
      if (!S.isWithinTolerance(54, 50, S.RANGES['0-100'], 'hypyt', 'puolivali')
        || S.isWithinTolerance(55, 50, S.RANGES['0-100'], 'hypyt', 'puolivali')) {
        fail('Lukusuora 0-100 unmarked hypyt tolerance must be < 5 (4.5)');
      }

      for (const rangeId of ['0-10', '0-20', '0-100']) {
        const range = S.RANGES[rangeId];
        let midViolations = 0;
        for (let r = 0; r < SIM_ROUNDS; r++) {
          for (const taskId of ['sijoita', 'arvioi']) {
            const pool = S.buildNumberPool(range, taskId, 'puolivali');
            if (pool.includes(range.mid)) midViolations += 1;
          }
        }
        if (midViolations > 0) {
          fail(`Lukusuora ${rangeId} puolivali included midpoint ${range.mid} in ${midViolations} pool(s)`);
        }

        for (const scaleId of ['viivat', 'puolivali', 'tyhja']) {
          const isMarked = scaleId === 'viivat';
          const count = rangeId === '0-10' ? 4 : (rangeId === '0-20' ? 5 : (isMarked ? 5 : 4));
          const rankCounts = Array(count).fill(0);
          let invalidChoiceViolations = 0;

          for (let r = 0; r < SIM_ROUNDS; r++) {
            const pool = S.buildNumberPool(range, 'arvioi', scaleId);
            for (const target of pool) {
              const choices = S.buildArvioiChoices(target, range, scaleId);
              const uniq = new Set(choices);
              if (choices.length !== count || uniq.size !== count || !uniq.has(target)) {
                invalidChoiceViolations += 1;
              }
              const sorted = choices.slice().sort((a, b) => a - b);
              const rank = sorted.indexOf(target);
              if (rank >= 0 && rank < count) rankCounts[rank] += 1;
            }
          }

          const label = `Lukusuora arvioi ${rangeId} ${scaleId}`;
          if (invalidChoiceViolations > 0) fail(`${label}: ${invalidChoiceViolations} invalid choice set(s)`);
          assertUniformRanks(rankCounts, label, fail);
        }
      }
    }
  }

  /* 4. Sarjoittaminen 1,000-round strip/matrix checks + CIELAB ΔE CVD verification */
  {
    const { hooks } = loadGameHooks(rootDir, 'games/sarjoittaminen/app.js');
    const P = hooks.sarjoittaminen;
    if (!P) {
      fail('Failed to load Sarjoittaminen test hooks');
    } else {
      // 4a. CVD CIELAB ΔE verification across normal, protanopia, deuteranopia, tritanopia
      const pal = P.PALETTE_COLORS;
      if (!Array.isArray(pal) || pal.length !== 6) {
        fail(`Sarjoittaminen PALETTE_COLORS must have 6 colors (got ${pal ? pal.length : 0})`);
      } else {
        for (const mode of Object.keys(CVD_MATRICES)) {
          let min2000 = Infinity;
          let min76 = Infinity;
          let worstPair = '';
          for (let i = 0; i < pal.length; i++) {
            for (let j = i + 1; j < pal.length; j++) {
              const l1 = simLab(pal[i].hex, mode);
              const l2 = simLab(pal[j].hex, mode);
              const d2 = deltaE2000(l1, l2);
              const d7 = deltaE76(l1, l2);
              if (d2 < min2000) {
                min2000 = d2;
                worstPair = `${pal[i].id}/${pal[j].id}`;
              }
              if (d7 < min76) min76 = d7;
            }
          }
          if (min2000 < 12.0 || min76 < 18.0) {
            fail(`Sarjoittaminen palette failed ${mode} CVD threshold: min ΔE2000=${min2000.toFixed(1)}, min ΔE76=${min76.toFixed(1)} (${worstPair})`);
          }
        }
      }

      // 4b. Strip rules: 2 full repeats in Jatka, no color-only pairs in dual strips
      let repeatViolations = 0;
      let colorOnlyDualViolations = 0;
      let invalidStripChoices = 0;
      for (const tierId of ['tri', 'quad']) {
        for (const taskId of ['jatka', 'puuttuva']) {
          const pool = P.getPoolForConfig(taskId, tierId, '2x2');
          for (let r = 0; r < Math.ceil(SIM_ROUNDS / pool.length); r++) {
            for (const key of pool) {
              const item = P.generateItem(key, taskId, tierId);
              if (taskId === 'jatka') {
                const shown = item.blankIndices[0];
                if (shown < 2 * item.unitLen) repeatViolations += 1;
                if (item.unitLen === 4 && (shown !== 8 || item.blankIndices.length !== 1 || item.tiles.length !== 9)) {
                  repeatViolations += 1;
                }
              }
              const choiceIds = new Set(item.choices.map(c => c.id));
              if (choiceIds.size !== item.choices.length || !item.answers.every(a => choiceIds.has(a))) {
                invalidStripChoices += 1;
              }
              if (key.endsWith(':dual')) {
                const shapeIds = new Set(item.choices.map(c => c.shape && c.shape.id));
                if (shapeIds.size !== item.choices.length) {
                  colorOnlyDualViolations += 1;
                }
              }
            }
          }
        }
      }
      if (repeatViolations > 0) fail(`Sarjoittaminen Jatka repeat check failed ${repeatViolations} time(s)`);
      if (colorOnlyDualViolations > 0) fail(`Sarjoittaminen dual strip generated color-only choice pair ${colorOnlyDualViolations} time(s)`);
      if (invalidStripChoices > 0) fail(`Sarjoittaminen strip generated invalid choices ${invalidStripChoices} time(s)`);

      // 4c. Matrix rules: >= 2 choices not already present on visible board across ALL 9 matrix types
      let novelViolations = 0;
      let invalidMatrixViolations = 0;
      const matrixRules = [
        ...P.getPoolForConfig('matriisi', 'tri', '2x2'),
        ...P.getPoolForConfig('matriisi', 'tri', '3x3')
      ];
      for (const ruleKey of matrixRules) {
        for (let i = 0; i < SIM_ROUNDS; i++) {
          const item = P.generateMatrixItem(ruleKey);
          const visibleIds = new Set(item.cells.filter((_, idx) => idx !== item.targetIdx).map(c => c.id));
          const choiceIds = new Set(item.choices.map(c => c.id));
          if (item.choices.length !== 4 || choiceIds.size !== 4 || !choiceIds.has(item.answer.id)) {
            invalidMatrixViolations += 1;
          }
          const novelCount = item.choices.filter(c => !visibleIds.has(c.id)).length;
          if (novelCount < 2) {
            novelViolations += 1;
          }
        }
      }
      if (invalidMatrixViolations > 0) fail(`Sarjoittaminen matrix generated invalid choices ${invalidMatrixViolations} time(s)`);
      if (novelViolations > 0) fail(`Sarjoittaminen matrix had < 2 novel off-board choices ${novelViolations} time(s)`);
    }
  }

  /* 5. Tavutus MAX_BEATS=8 & 1,000-round Tavut (1-3 / 1-4 / 1-6) pool invariants */
  {
    const { ESKARI_WORDS, hooks } = loadGameHooks(rootDir, 'games/tavutus/app.js', ['shared/words.js']);
    const T = hooks.tavutus;
    if (!T) {
      fail('Failed to load Tavutus test hooks');
    } else {
      if (T.MAX_BEATS !== 8) {
        fail(`Tavutus MAX_BEATS expected 8, got ${T.MAX_BEATS}`);
      }
      const wordById = new Map((ESKARI_WORDS || []).map(w => [w.id, w]));
      const cases = [
        { id: '1-3', maxLen: 3 },
        { id: '1-4', maxLen: 4 },
        { id: '1-6', maxLen: 6 }
      ];
      for (const c of cases) {
        const expectedOpenCount = (ESKARI_WORDS || []).filter(w => w.syllables.length >= 1 && w.syllables.length <= c.maxLen).length;
        let finiteViolations = 0;
        let openViolations = 0;
        for (let r = 0; r < SIM_ROUNDS; r++) {
          const finite = T.buildStratifiedWordPool(false, c.id);
          const uniqueFinite = new Set(finite);
          const finiteValid = finite.length === 8
            && uniqueFinite.size === 8
            && wordById.get(finite[0])?.syllables.length === 2
            && wordById.get(finite[1])?.syllables.length === 3
            && finite.every(id => {
              const w = wordById.get(id);
              return w && w.syllables.length >= 1 && w.syllables.length <= c.maxLen;
            });
          if (!finiteValid) finiteViolations += 1;

          if (r < 200) {
            const open = T.buildStratifiedWordPool(true, c.id);
            const uniqueOpen = new Set(open);
            const openValid = open.length === expectedOpenCount
              && uniqueOpen.size === expectedOpenCount
              && open.every(id => {
                const w = wordById.get(id);
                return w && w.syllables.length >= 1 && w.syllables.length <= c.maxLen;
              });
            if (!openValid) openViolations += 1;
          }
        }
        if (finiteViolations > 0) fail(`Tavutus finite pool (${c.id}) failed ${finiteViolations} time(s)`);
        if (openViolations > 0) fail(`Tavutus open-ended pool (${c.id}) failed ${openViolations} time(s)`);
      }
    }
  }

  /* 6. Puuttuva kirjain 1,000-round Finnish phonetic guardrails & fairness suite */
  {
    const { hooks } = loadGameHooks(rootDir, 'games/puuttuva-kirjain/app.js', ['shared/words.js']);
    const PK = hooks['puuttuva-kirjain'];
    if (!PK) {
      fail('Failed to load Puuttuva kirjain test hooks');
    } else {
      const vowelSet = new Set(PK.CORE_VOWELS);
      const foreignSet = new Set(['C', 'F', 'G', 'Q', 'W', 'X', 'Z', 'Å']);
      const loanSet = new Set(['B', 'D']);
      const uuMonosyllables = new Set(['KUU', 'LUU', 'PUU', 'SUU']);

      for (const mode of ['alku', 'loppu', 'sekoitus']) {
        for (const wordsFilter of ['lyhyet', 'kaikki']) {
          const label = `Puuttuva kirjain ${mode} ${wordsFilter}`;
          const posCounts = [0, 0, 0, 0];
          let doubleSplitViolations = 0;
          let uuFinalViolations = 0;
          let nkViolations = 0;
          let sekoitusMixViolations = 0;
          let lyhyetLoanViolations = 0;
          let distinctViolations = 0;
          let backToBackViolations = 0;
          let invalidChoiceViolations = 0;
          let classMismatchViolations = 0;
          let foreignChoiceViolations = 0;

          for (let r = 0; r < SIM_ROUNDS; r++) {
            const round = PK.buildStratifiedRound(mode, wordsFilter, false);
            if (!Array.isArray(round) || round.length !== 8) {
              distinctViolations += 1;
              continue;
            }

            const wordIds = new Set(round.map(t => t.wordId));
            const letterCounts = new Map();
            for (const t of round) {
              letterCounts.set(t.targetLetter, (letterCounts.get(t.targetLetter) || 0) + 1);
            }
            const maxLetterCount = Math.max(...letterCounts.values());
            const allowRepeated = mode === 'loppu' && wordsFilter === 'lyhyet';
            if (wordIds.size !== 8 || (allowRepeated ? maxLetterCount > 2 : letterCounts.size !== 8)) {
              distinctViolations += 1;
            }

            let initialCount = 0;
            let finalCount = 0;
            let medialCount = 0;

            for (let i = 0; i < round.length; i++) {
              const t = round[i];
              const text = t.text;
              const idx = t.blankIndex;

              if (i > 0 && (round[i - 1].wordId === t.wordId || round[i - 1].targetLetter === t.targetLetter)) {
                backToBackViolations += 1;
              }

              if (wordsFilter === 'lyhyet') {
                if (text.length < 3 || text.length > 6 || text.startsWith('TR') || text.startsWith('KR') || Array.from(text).some(ch => loanSet.has(ch))) {
                  lyhyetLoanViolations += 1;
                }
              }

              if (idx === 0) {
                initialCount += 1;
              } else if (idx === text.length - 1) {
                finalCount += 1;
                if (uuMonosyllables.has(text) || text[idx] === text[idx - 1]) {
                  uuFinalViolations += 1;
                }
              } else {
                medialCount += 1;
                if (text[idx] === text[idx - 1] || text[idx] === text[idx + 1]) {
                  doubleSplitViolations += 1;
                }
                if (text[idx] === 'N' && text[idx + 1] === 'K') {
                  nkViolations += 1;
                }
              }

              const choices = PK.buildLetterChoices(t.word, idx, wordsFilter);
              const uniq = new Set(choices);
              if (choices.length !== 4 || uniq.size !== 4 || !uniq.has(t.targetLetter)) {
                invalidChoiceViolations += 1;
              }
              const targetIsVowel = vowelSet.has(t.targetLetter);
              if (!choices.every(ch => vowelSet.has(ch) === targetIsVowel)) {
                classMismatchViolations += 1;
              }
              if (choices.some(ch => foreignSet.has(ch))) {
                foreignChoiceViolations += 1;
              }
              const pos = choices.indexOf(t.targetLetter);
              if (pos >= 0 && pos < 4) posCounts[pos] += 1;
            }

            if (mode === 'sekoitus' && (medialCount !== 4 || initialCount !== 2 || finalCount !== 2)) {
              sekoitusMixViolations += 1;
            }
          }

          if (doubleSplitViolations > 0) fail(`${label}: ${doubleSplitViolations} medial double-letter split(s)`);
          if (uuFinalViolations > 0) fail(`${label}: ${uuFinalViolations} -UU / double-letter final slot violation(s)`);
          if (nkViolations > 0) fail(`${label}: ${nkViolations} blanked N-in-NK (äng-äänne) violation(s)`);
          if (sekoitusMixViolations > 0) fail(`${label}: ${sekoitusMixViolations} round(s) missed 4 medial + 2 initial + 2 final mix`);
          if (lyhyetLoanViolations > 0) fail(`${label}: ${lyhyetLoanViolations} loan letter or onset cluster in Lyhyet`);
          if (distinctViolations > 0) fail(`${label}: ${distinctViolations} round(s) failed 8 distinct words & target letters`);
          if (backToBackViolations > 0) fail(`${label}: ${backToBackViolations} back-to-back duplicate word/letter violation(s)`);
          if (invalidChoiceViolations > 0) fail(`${label}: ${invalidChoiceViolations} invalid choice set(s)`);
          if (classMismatchViolations > 0) fail(`${label}: ${classMismatchViolations} vowel/consonant class mismatch(es)`);
          if (foreignChoiceViolations > 0) fail(`${label}: ${foreignChoiceViolations} foreign freebie letter(s) in choices`);

          // Uniform button-position distribution (0..3 each within 20-30%)
          const totalPos = posCounts.reduce((a, b) => a + b, 0);
          for (let p = 0; p < 4; p++) {
            const pct = (posCounts[p] / totalPos) * 100;
            if (pct < 20 || pct > 30) {
              fail(`${label}: biased button position p${p}=${pct.toFixed(1)}% (expected 20–30%)`);
            }
          }
        }
      }

      // Also verify Vapaa (open-ended) Sekoitus maintains exact 50/25/25 balance
      for (const wordsFilter of ['lyhyet', 'kaikki']) {
        const stream = PK.buildStratifiedRound('sekoitus', wordsFilter, true);
        const m = stream.filter(t => t.slotType === 'medial').length;
        const ini = stream.filter(t => t.slotType === 'initial').length;
        const fin = stream.filter(t => t.slotType === 'final').length;
        if (stream.length < 16 || m !== stream.length / 2 || ini !== stream.length / 4 || fin !== stream.length / 4) {
          fail(`Puuttuva kirjain sekoitus ${wordsFilter} Vapaa failed 50/25/25 balance (m=${m}, i=${ini}, f=${fin}, n=${stream.length})`);
        }
      }
    }
  }

  /* 7. Tavut sekaisin 1,000-round syllable filtering, distractor hygiene & non-trivial scramble checks */
  {
    const { hooks } = loadGameHooks(rootDir, 'games/tavut-sekaisin/app.js', ['shared/words.js']);
    const TS = hooks['tavut-sekaisin'];
    if (!TS) {
      fail('Failed to load Tavut sekaisin test hooks');
    } else {
      const words2 = TS.getEligibleWords('2');
      const words3p = TS.getEligibleWords('3+');
      if (words2.length !== 29) {
        fail(`Tavut sekaisin 2-syllable pool expected 29 words (got ${words2.length})`);
      }
      if (words3p.length !== 48) {
        fail(`Tavut sekaisin 3+-syllable pool expected 48 words (got ${words3p.length})`);
      }

      for (const sylMode of ['2', '3+']) {
        const useDistOptions = sylMode === '3+' ? [false, true] : [false];
        for (const useDist of useDistOptions) {
          const label = `Tavut sekaisin ${sylMode} lisatavu=${useDist ? 'on' : 'off'}`;
          let lengthViolations = 0;
          let dupWordViolations = 0;
          let dupTileViolations = 0;
          let orderViolations = 0;
          let distractorViolations = 0;
          let mixViolations = 0;
          let harmonyViolations = 0;

          for (let r = 0; r < SIM_ROUNDS; r++) {
            const round = TS.buildStratifiedPool(sylMode, false);
            if (!Array.isArray(round) || round.length !== 8) {
              lengthViolations += 1;
              continue;
            }
            if (new Set(round.map(w => w.id)).size !== 8) {
              dupWordViolations += 1;
            }

            if (sylMode === '3+') {
              const c3 = round.filter(w => w.syllables.length === 3).length;
              const c4 = round.filter(w => w.syllables.length === 4).length;
              const c5 = round.filter(w => w.syllables.length >= 5).length;
              if (round[0].syllables.length !== 3 || c3 !== 4 || c4 !== 2 || c5 !== 2) {
                mixViolations += 1;
              }
            }

            for (const w of round) {
              const syls = w.syllables;
              if (sylMode === '2' && syls.length !== 2) lengthViolations += 1;
              if (sylMode === '3+' && syls.length < 3) lengthViolations += 1;

              const dist = useDist ? TS.pickDistractor(w) : null;
              if (useDist) {
                if (!dist || !TS.isValidDistractor(w, dist)) {
                  distractorViolations += 1;
                } else {
                  const wh = TS.getVowelHarmony(syls.join(''));
                  const dh = TS.getVowelHarmony(dist);
                  if ((wh === 'back' || wh === 'front') && dh !== wh && dh !== 'neutral') {
                    harmonyViolations += 1;
                  }
                }
              }

              const tiles = TS.scrambleTilesNonTrivial(syls, dist);
              // A word may repeat a syllable (KUU-MA-IL-MA-PAL-LO), so only the extra tile must be unique
              const expectedCount = syls.length + (dist ? 1 : 0);
              if (tiles.length !== expectedCount || new Set(tiles.map(t => t.text)).size !== new Set(syls).size + (dist ? 1 : 0)) {
                dupTileViolations += 1;
              }

              const reals = tiles.filter(t => !t.isDistractor).map(t => t.text);
              const isSame = reals.every((t, i) => t === syls[i]);
              const isRev = syls.length >= 3 && reals.every((t, i) => t === syls[syls.length - 1 - i]);
              if (isSame || isRev) {
                orderViolations += 1;
              }
            }
          }

          if (lengthViolations > 0) fail(`${label}: ${lengthViolations} syllable-count violation(s)`);
          if (dupWordViolations > 0) fail(`${label}: ${dupWordViolations} round(s) repeated a word`);
          if (dupTileViolations > 0) fail(`${label}: ${dupTileViolations} tile-uniqueness violation(s)`);
          if (orderViolations > 0) fail(`${label}: ${orderViolations} trivial (sorted/reversed) scramble(s)`);
          if (distractorViolations > 0) fail(`${label}: ${distractorViolations} invalid/colliding distractor(s)`);
          if (mixViolations > 0) fail(`${label}: ${mixViolations} round(s) missed 3+-warm-up 4/2/2 mix`);
          if (harmonyViolations > 0) fail(`${label}: ${harmonyViolations} distractor vowel-harmony mismatch(es)`);
        }
      }
    }
  }

  /* 8. Laskut (yhteen-ja-vahennyslasku) 1,000-round fairness suite across all 13 active combos */
  {
    const { hooks, EskariQuantities } = loadGameHooks(
      rootDir,
      'games/yhteen-ja-vahennyslasku/app.js',
      ['shared/quantities.js']
    );
    const L = hooks['yhteen-ja-vahennyslasku'];
    if (!L || !EskariQuantities || typeof EskariQuantities.renderEquationFrame !== 'function') {
      fail('Failed to load Laskut test hooks or EskariQuantities.renderEquationFrame');
    } else {
      const combos = [
        { mode: 'calc',    range: '1-5',  op: 'add' },
        { mode: 'calc',    range: '1-5',  op: 'sub' },
        { mode: 'calc',    range: '1-5',  op: 'mix' },
        { mode: 'calc',    range: '1-10', op: 'add' },
        { mode: 'calc',    range: '1-10', op: 'sub' },
        { mode: 'calc',    range: '1-10', op: 'mix' },
        { mode: 'missing', range: '1-5',  op: 'add' },
        { mode: 'missing', range: '1-5',  op: 'sub' },
        { mode: 'missing', range: '1-5',  op: 'mix' },
        { mode: 'missing', range: '1-10', op: 'add' },
        { mode: 'missing', range: '1-10', op: 'sub' },
        { mode: 'missing', range: '1-10', op: 'mix' },
        { mode: 'tens',    range: '1-10', op: 'add' }
      ];

      for (const combo of combos) {
        const label = `Laskut ${combo.mode} ${combo.range} ${combo.op}`;
        const maxVal = combo.mode === 'tens' ? 10 : (combo.range === '1-10' ? 10 : 5);
        const slotCounts = [0, 0, 0, 0, 0];
        let totalTurns = 0;

        let lenViol = 0;
        let uniqViol = 0;
        let rangeViol = 0;
        let zeroViol = 0;
        let adjAnsViol = 0;
        let adjCommViol = 0;
        let mixViol = 0;
        let choiceViol = 0;
        let tensViol = 0;

        for (let r = 0; r < SIM_ROUNDS; r++) {
          const round = L.buildRound(combo);
          if (!Array.isArray(round) || round.length !== 8) {
            lenViol += 1;
            continue;
          }
          if (new Set(round.map(f => f.key)).size !== 8) uniqViol += 1;

          const zeros = round.filter(f => f.c === 0).length;
          if (zeros > 1) zeroViol += 1;
          if ((combo.op === 'add' || combo.mode === 'tens') && zeros > 0) zeroViol += 1;

          if (combo.mode === 'tens') {
            const ansSet = new Set(round.map(f => f.answer));
            if (ansSet.size !== 8) tensViol += 1;
            for (const f of round) {
              if (f.c !== 10 || f.a < 1 || f.a > 9 || f.answer !== 10 - f.a || f.op !== 'add') tensViol += 1;
            }
          }

          if (combo.mode !== 'tens' && combo.op === 'mix') {
            const adds = round.filter(f => f.op === 'add').length;
            const subs = round.filter(f => f.op === 'sub').length;
            if (adds !== 4 || subs !== 4 || round[0].op === round[1].op) {
              mixViol += 1;
            } else {
              let run = 1;
              for (let i = 1; i < round.length; i++) {
                if (round[i].op === round[i - 1].op) {
                  run += 1;
                  if (run > 2) { mixViol += 1; break; }
                } else {
                  run = 1;
                }
              }
            }
          }

          for (let i = 0; i < round.length; i++) {
            const f = round[i];
            if (f.a < 1 || f.b < 1 || f.c < 0 || f.c > maxVal || f.answer < 0 || f.answer > maxVal) {
              rangeViol += 1;
            }
            if (f.op === 'add' && f.a + f.b !== f.c) rangeViol += 1;
            if (f.op === 'sub' && f.a - f.b !== f.c) rangeViol += 1;
            if (f.mode === 'calc' && f.answer !== f.c) rangeViol += 1;
            if ((f.mode === 'missing' || f.mode === 'tens') && f.answer !== f.b) rangeViol += 1;

            if (i > 0) {
              const prev = round[i - 1];
              if (prev.answer === f.answer) adjAnsViol += 1;
              if (prev.op === 'add' && f.op === 'add' && prev.a === f.b && prev.b === f.a) adjCommViol += 1;
            }

            const choices = L.buildChoices(f, combo);
            const domain = L.getFactDomain({ mode: f.mode, range: combo.range, op: combo.op, answer: f.answer });
            const ansIdx = choices.indexOf(f.answer);
            if (
              !Array.isArray(choices)
              || choices.length !== 5
              || new Set(choices).size !== 5
              || ansIdx === -1
              || choices.some(v => v < domain.min || v > domain.max)
            ) {
              choiceViol += 1;
            } else {
              for (let k = 1; k < choices.length; k++) {
                if (choices[k] <= choices[k - 1]) choiceViol += 1;
              }
              slotCounts[ansIdx] += 1;
              totalTurns += 1;
            }
          }
        }

        if (lenViol > 0) fail(`${label}: ${lenViol} round(s) did not have 8 turns`);
        if (uniqViol > 0) fail(`${label}: ${uniqViol} round(s) had duplicate equations`);
        if (rangeViol > 0) fail(`${label}: ${rangeViol} fact(s) violated range/arithmetic bounds`);
        if (zeroViol > 0) fail(`${label}: ${zeroViol} round(s) violated zero-result limit`);
        if (adjAnsViol > 0) fail(`${label}: ${adjAnsViol} back-to-back duplicate answer(s)`);
        if (adjCommViol > 0) fail(`${label}: ${adjCommViol} back-to-back commutative/complementary pair(s)`);
        if (mixViol > 0) fail(`${label}: ${mixViol} round(s) violated 4/4 op mix or max-2-in-a-row`);
        if (choiceViol > 0) fail(`${label}: ${choiceViol} invalid 5-choice array(s)`);
        if (tensViol > 0) fail(`${label}: ${tensViol} Kymppiparit invariant violation(s)`);

        if (combo.range === '1-10' || combo.mode === 'tens') {
          const maxShare = Math.max(...slotCounts.map(c => c / Math.max(1, totalTurns)));
          if (maxShare > 0.35) {
            fail(`${label}: middle/slot bias detected (max slot ${(maxShare * 100).toFixed(1)}% > 35%)`);
          }
        }
      }

      // ThinkMath 2×5 renderEquationFrame SVG contract checks
      const countMatches = (str, re) => (str.match(re) || []).length;
      const calcAddSvg = EskariQuantities.renderEquationFrame({ a: 3, b: 2, op: 'add', mode: 'calc', state: 'initial' });
      if (!calcAddSvg.includes('viewBox="0 0 520 260"')) fail('renderEquationFrame calc+ must use 2×5 viewBox');
      if (countMatches(calcAddSvg, /eq-dot--solid/g) !== 3 || countMatches(calcAddSvg, /eq-dot--open/g) !== 2) {
        fail('renderEquationFrame calc+ 3+2 must render 3 solid + 2 white-outlined dots');
      }

      const calcSubSvg = EskariQuantities.renderEquationFrame({ a: 5, b: 2, op: 'sub', mode: 'calc', state: 'initial' });
      if (countMatches(calcSubSvg, /eq-dot--solid/g) !== 5 || countMatches(calcSubSvg, /class="eq-slash"/g) !== 2) {
        fail('renderEquationFrame calc- 5-2 must render 5 solid dots + 2 slashes');
      }
      if (/red|#[ef][0-9a-f]{2}|#[ef][0-9a-f]{5}/i.test(calcSubSvg.replace(/#FFFFFF/gi, ''))) {
        fail('renderEquationFrame calc- must not use red');
      }

      const missAddInit = EskariQuantities.renderEquationFrame({ a: 3, b: 4, op: 'add', mode: 'missing', state: 'initial' });
      if (countMatches(missAddInit, /eq-dot--solid/g) !== 3 || countMatches(missAddInit, /eq-dot--open/g) !== 0 || /eq-target-ring/.test(missAddInit)) {
        fail('renderEquationFrame missing+ initial must show ONLY a solid black dots unmarked');
      }
      const missAddHint = EskariQuantities.renderEquationFrame({ a: 3, b: 4, op: 'add', mode: 'missing', state: 'hint1' });
      if (countMatches(missAddHint, /eq-target-ring/g) !== 4) {
        fail('renderEquationFrame missing+ hint1 must show b ochre target rings');
      }
      const missAddSolved = EskariQuantities.renderEquationFrame({ a: 3, b: 4, op: 'add', mode: 'missing', state: 'solved' });
      if (countMatches(missAddSolved, /eq-dot--open/g) !== 4) {
        fail('renderEquationFrame missing+ solved must show b white-outlined dots');
      }

      const missSubInit = EskariQuantities.renderEquationFrame({ a: 7, b: 3, op: 'sub', mode: 'missing', state: 'initial' });
      if (countMatches(missSubInit, /eq-dot--solid/g) !== 7 || countMatches(missSubInit, /eq-slash/g) !== 0 || /eq-excess-ring/.test(missSubInit)) {
        fail('renderEquationFrame missing- initial must show ONLY a solid black dots unmarked');
      }
      const missSubHint = EskariQuantities.renderEquationFrame({ a: 7, b: 3, op: 'sub', mode: 'missing', state: 'hint1' });
      if (countMatches(missSubHint, /eq-excess-ring/g) !== 3) {
        fail('renderEquationFrame missing- hint1 must show b ochre excess rings');
      }
      const missSubSolved = EskariQuantities.renderEquationFrame({ a: 7, b: 3, op: 'sub', mode: 'missing', state: 'solved' });
      if (countMatches(missSubSolved, /class="eq-slash"/g) !== 3) {
        fail('renderEquationFrame missing- solved must show b diagonal slashes');
      }

      const tensInit = EskariQuantities.renderEquationFrame({ a: 6, b: 4, op: 'add', mode: 'tens', state: 'initial' });
      if (countMatches(tensInit, /eq-dot--solid/g) !== 6 || countMatches(tensInit, /eq-dot--open/g) !== 0 || /eq-target-ring/.test(tensInit)) {
        fail('renderEquationFrame tens initial must show ONLY a solid black dots unmarked');
      }
      const tensHint = EskariQuantities.renderEquationFrame({ a: 6, b: 4, op: 'add', mode: 'tens', state: 'hint1' });
      if (countMatches(tensHint, /eq-target-ring/g) !== 4) {
        fail('renderEquationFrame tens hint1 must highlight 10-a empty cells');
      }
      const tensSolved = EskariQuantities.renderEquationFrame({ a: 6, b: 4, op: 'add', mode: 'tens', state: 'solved' });
      if (countMatches(tensSolved, /eq-dot--open/g) !== 4) {
        fail('renderEquationFrame tens solved must fill 10-a white-outlined dots');
      }

      // Tier-1 base state: ONLY a solid black dots unmarked across ALL modes & ops
      const baseCases = [
        { a: 3, b: 2, op: 'add', mode: 'calc' },
        { a: 5, b: 2, op: 'sub', mode: 'calc' },
        { a: 3, b: 4, op: 'add', mode: 'missing' },
        { a: 7, b: 3, op: 'sub', mode: 'missing' },
        { a: 6, b: 4, op: 'add', mode: 'tens' }
      ];
      for (const bc of baseCases) {
        const svg = EskariQuantities.renderEquationFrame({ ...bc, state: 'base' });
        if (
          !svg.includes('viewBox="0 0 520 260"')
          || countMatches(svg, /eq-dot--solid/g) !== bc.a
          || /eq-dot--open|eq-slash|eq-target-ring|eq-excess-ring|eq-five-halo|eq-cell-cue/.test(svg)
        ) {
          fail(`renderEquationFrame base (${bc.mode} ${bc.op}) must show ONLY ${bc.a} solid black dots unmarked`);
        }
      }
    }
  }

  /* 8b. Kello (games/kello/) spoken-Finnish labels, time pools, diagnostic choices & tolerance */
  {
    const { EskariScheduler, hooks } = loadGameHooks(rootDir, 'games/kello/app.js');
    const K = hooks.kello;
    if (!K || !K.buildTimePool || !K.buildChoices || !K.buildStartOffset || !K.isCloseEnough) {
      fail('Kello hooks missing on window.__ESKARI_HOOKS');
    } else {
      const LABELS = [
        [0, '12', '12:00'], [30, 'puoli 1', '12:30'], [180, '3', '3:00'], [210, 'puoli 4', '3:30'],
        [660, '11', '11:00'], [690, 'puoli 12', '11:30']
      ];
      for (const [time, spoken, digital] of LABELS) {
        if (K.spokenLabel(time) !== spoken || K.digitalLabel(time) !== digital) {
          fail(`Kello label for ${time} min is "${K.spokenLabel(time)}" / "${K.digitalLabel(time)}" (expected "${spoken}" / "${digital}")`);
        }
      }
      if (!K.isCloseEnough(205, 210) || !K.isCloseEnough(-4, 0) || !K.isCloseEnough(724, 0) || K.isCloseEnough(216, 210) || K.isCloseEnough(570, 210)) {
        fail('Kello isCloseEnough must accept ±5 minutes, across 12 o\'clock too, and nothing further');
      }
      if (K.misreadHand(240, 210) !== 'minute' || K.misreadHand(150, 210) !== 'hour') {
        fail('Kello misreadHand must point at the minute hand only when just the half was missed');
      }
      if (K.wrongHands(150, 210) !== 'hour' || K.wrongHands(240, 210) !== 'minute' || K.wrongHands(208 - 60, 210) !== 'hour') {
        fail('Kello wrongHands must point at the hand that is off');
      }

      for (const timesId of ['tasa', 'puolet', 'sekoitus']) {
        const mixed = timesId === 'sekoitus';
        const halfCount = { tasa: 0, puolet: 8, sekoitus: 4 }[timesId];
        const halfChoices = { tasa: 0, puolet: 4, sekoitus: 2 }[timesId];
        const near = { below: 0, above: 0, both: 0 };
        const rankCounts = [0, 0, 0, 0];
        const starts = { back: 0 };
        let bad = 0;
        let leaks = 0;
        let loneRight = 0;
        let halfTurns = 0;
        for (let r = 0; r < SIM_ROUNDS; r++) {
          const pool = K.buildTimePool(timesId);
          const halves = pool.filter(K.isHalf).length;
          if (
            pool.length !== K.ROUND_LENGTH
            || new Set(pool).size !== K.ROUND_LENGTH
            || pool.some(t => t < 0 || t >= 720 || t % 30 !== 0)
            || halves !== halfCount
            || pool[0] === 0
            || pool.some((t, i) => i > 0 && K.spokenNumber(t) === K.spokenNumber(pool[i - 1]))
          ) bad += 1;

          const s = EskariScheduler.createSession({ pool, roundLength: K.ROUND_LENGTH, preserveOrder: true });
          if (s.current().key !== pool[0]) bad += 1;

          for (const target of pool) {
            const choices = K.buildChoices(target, timesId);
            const labels = new Set(choices.map(K.spokenLabel));
            if (choices.length !== 4 || labels.size !== 4 || !choices.includes(target)) bad += 1;
            if (choices.filter(K.isHalf).length !== halfChoices) leaks += 1;
            rankCounts[choices.indexOf(target)] += 1;
            const below = choices.includes((target + 660) % 720);
            const above = choices.includes((target + 60) % 720);
            if (below) near.below += 1;
            if (above) near.above += 1;
            if (below && above) near.both += 1;
            if (mixed && K.isHalf(target)) {
              halfTurns += 1;
              // The hour just passed ("puoli 3" at 3:30) is the key Finnish misreading and must always be offered
              if (!choices.includes((target + 660) % 720)) bad += 1;
              if (choices.filter(c => K.spokenNumber(c) === K.spokenNumber(target)).length === 1) loneRight += 1;
            }

            const off = K.buildStartOffset(timesId);
            if (off === 0 || Math.abs(off) > 120 || off % (timesId === 'tasa' ? 60 : 30) !== 0) bad += 1;
            if (off < 0) starts.back += 1;
          }
        }
        const label = `Kello(${timesId})`;
        if (bad > 0) fail(`${label}: ${bad} invalid pools, choice sets or start offsets`);
        if (leaks > 0) fail(`${label}: ${leaks} choice sets reveal the answer through the full/half mix`);
        if (mixed && (loneRight / halfTurns < 0.1 || loneRight / halfTurns > 0.4)) {
          fail(`${label}: the right number is repeated too predictably (${((loneRight / halfTurns) * 100).toFixed(1)}% unrepeated)`);
        }
        if (!mixed) {
          // Neighbours on both sides every time would make "the middle number" the answer
          const turns = SIM_ROUNDS * K.ROUND_LENGTH;
          if (near.both / turns > 0.6 || Math.abs(near.below - near.above) / turns > 0.05 || near.below / turns < 0.65) {
            fail(`${label}: answer sits predictably among its neighbours (both ${near.both}, below ${near.below}, above ${near.above} of ${turns})`);
          }
        }
        const back = starts.back / (SIM_ROUNDS * K.ROUND_LENGTH);
        if (back < 0.45 || back > 0.55) fail(`${label}: winding direction is biased (${(back * 100).toFixed(1)}% backwards)`);
        assertUniformRanks(rankCounts, `${label} choices`, fail);
      }
    }
  }

  /* 8c. Etsi kuva (games/etsi-kuva/) initial-sound rounds, same-letter distractors & lookalike pictures */
  {
    const { hooks, ESKARI_WORDS, ESKARI_SIMILAR_WORDS: similar } = loadGameHooks(rootDir, 'games/etsi-kuva/app.js', ['shared/words.js']);
    const E = hooks['etsi-kuva'];
    if (!E || !E.buildRound || !E.buildOpenStream || !E.buildChoices) {
      fail('Etsi kuva hooks missing on window.__ESKARI_HOOKS');
    } else {
      const textOf = (w) => w.syllables.join('');
      const initialOf = (w) => textOf(w)[0];
      const deckIds = new Set(ESKARI_WORDS.map(w => w.id));
      for (const id of E.LOOKALIKE_GROUPS.flat()) {
        if (!deckIds.has(id)) fail(`Etsi kuva lookalike list names unknown word "${id}"`);
      }
      const shortIds = ESKARI_WORDS.filter(w => textOf(w).length <= 6).map(w => w.id);
      if (shortIds.length !== Object.keys(similar).length) fail('Etsi kuva similar words must cover exactly the short words');
      for (const w of ESKARI_WORDS.filter(x => shortIds.includes(x.id))) {
        if (new Set([textOf(w), ...(similar[w.id] || [])]).size !== 4) fail(`Etsi kuva needs three different similar words for "${w.id}"`);
      }
      const promptWords = E.getEligibleWords('alku', 'kaikki').map(w => w.id);
      for (const id of ['muki', 'ampari', 'uuni', 'paloauto', 'poliisiauto', 'pollo', 'reppu', 'nalle', 'puhelin']) {
        if (promptWords.includes(id)) fail(`Etsi kuva Alku must not use "${id}" (it has another common name)`);
      }

      for (const mode of ['alku', 'tavu', 'sana', 'kuvasana']) {
        for (const wordsFilter of ['lyhyet', 'kaikki']) {
          const label = `Etsi kuva ${mode} ${wordsFilter}`;
          const eligible = E.getEligibleWords(mode, wordsFilter);
          const posCounts = [0, 0, 0, 0];
          let roundViolations = 0;
          let rowViolations = 0;
          let choiceViolations = 0;
          let letterViolations = 0;
          let lookalikeViolations = 0;

          const checkChoices = (target) => {
            const choices = E.buildChoices(target, mode, wordsFilter);
            const ids = choices.map(w => w.id);
            if (choices.length !== 4 || new Set(choices.map(textOf)).size !== 4 || !choices.includes(target)) choiceViolations += 1;
            const sameLetter = choices.filter(w => w !== target && initialOf(w) === initialOf(target)).length;
            if (mode === 'alku') {
              if (new Set(choices.map(initialOf)).size !== 4 || !choices.every(w => promptWords.includes(w.id))) letterViolations += 1;
            } else if (mode === 'tavu') {
              const [syl] = target.syllables;
              const others = choices.filter(w => w !== target);
              if (syl.length < 2 || target.syllables.length < 2 || sameLetter < 1) letterViolations += 1;
              if (others.some(w => textOf(w).startsWith(syl)) || !choices.every(w => promptWords.includes(w.id))) letterViolations += 1;
            } else if (mode === 'kuvasana' && textOf(target).length <= 6) {
              if (choices.some(w => w !== target && !similar[target.id].includes(textOf(w)))) letterViolations += 1;
            } else {
              const hasPartner = ESKARI_WORDS.some(w => w.id !== target.id && initialOf(w) === initialOf(target));
              if (sameLetter > 2 || (hasPartner && sameLetter < 1)) letterViolations += 1;
            }
            if (E.LOOKALIKE_GROUPS.some(g => g.filter(id => ids.includes(id)).length > 1)) lookalikeViolations += 1;
            posCounts[choices.indexOf(target)] += 1;
          };

          for (let r = 0; r < SIM_ROUNDS; r++) {
            const round = E.buildRound(mode, wordsFilter);
            const letters = round.map(initialOf);
            const maxPerLetter = Math.max(...letters.map(l => letters.filter(x => x === l).length));
            if (
              round.length !== 8
              || new Set(round).size !== 8
              || maxPerLetter > (mode === 'alku' ? 1 : 2)
              || (mode === 'tavu' && new Set(round.map(w => w.syllables[0])).size !== 8)
              || round.slice(0, 2).some(w => w.syllables.length !== 2)
              || (wordsFilter === 'lyhyet' && round.some(w => textOf(w).length > 6))
            ) roundViolations += 1;
            if (letters.some((l, i) => i > 0 && l === letters[i - 1])) rowViolations += 1;
            round.forEach(checkChoices);
          }
          eligible.forEach(checkChoices);

          const stream = E.buildOpenStream(mode, wordsFilter);
          if (stream.length !== eligible.length || new Set(stream).size !== eligible.length) {
            fail(`${label}: Vapaa must use every word once (${stream.length} of ${eligible.length})`);
          }
          if (roundViolations > 0) fail(`${label}: ${roundViolations} round(s) broke the word, letter or warm-up rules`);
          if (rowViolations > 0) fail(`${label}: ${rowViolations} round(s) had the same first letter twice in a row`);
          if (choiceViolations > 0) fail(`${label}: ${choiceViolations} invalid choice set(s)`);
          if (letterViolations > 0) fail(`${label}: ${letterViolations} choice set(s) broke the first-letter rule`);
          if (lookalikeViolations > 0) fail(`${label}: ${lookalikeViolations} choice set(s) showed two pictures that could share a name`);
          const total = posCounts.reduce((a, b) => a + b, 0);
          posCounts.forEach((n, i) => {
            const pct = (n / total) * 100;
            if (pct < 22 || pct > 28) fail(`${label}: biased answer position ${i + 1} (${pct.toFixed(1)}%, expected 22–28%)`);
          });
        }
      }

      const marked = (a, b) => E.findDifference(a, b).map(([from, to], i) => [a, b][i].slice(from, to)).join('/');
      for (const [a, b, expected] of [['KALA', 'KANA', 'L/N'], ['RAPU', 'APU', 'R/'], ['KUKKA', 'KAKKU', 'U/A'], ['KUU', 'LUU', 'K/L'], ['UUNI', 'UNI', 'U/']]) {
        if (marked(a, b) !== expected) fail(`Etsi kuva marks ${marked(a, b)} between ${a} and ${b} (expected ${expected})`);
      }

      const word = (id) => ESKARI_WORDS.find(w => w.id === id);
      const telling = [['kala', 'kissa', 1], ['omena', 'orava', 2], ['aurinkolasit', 'aurinko', 4], ['kuu', 'kuumailmapallo', 1]];
      for (const [a, b, expected] of telling) {
        const got = E.countTellingSyllables(word(a), word(b));
        if (got !== expected) fail(`Etsi kuva hint for ${a} next to ${b} marks ${got} syllable(s) (expected ${expected})`);
      }
    }
  }

  /* 9. Laskumato (games/laskumato/) 1,000-round fairness suite across all 6 setting combos */
  {
    const { hooks } = loadGameHooks(rootDir, 'games/laskumato/app.js', ['shared/scheduler.js']);
    const M = hooks['laskumato'];
    if (
      !M
      || !M.buildRound
      || !M.generatePuzzle
      || !M.validatePath
      || !M.findValidPath
      || !M.getAdjacentPairMatchRatio
    ) {
      fail('Laskumato hooks missing on window.__ESKARI_HOOKS');
    } else {
      // Pure validatePath & findValidPath unit checks on a 6×6 center-null (2×2) grid
      const sampleGrid = [
        [1, 2, 3, 4, 1, 2],
        [4, 2, 1, 2, 3, 1],
        [2, 3, null, null, 1, 4],
        [1, 4, null, null, 3, 2],
        [3, 1, 4, 2, 1, 3],
        [2, 3, 1, 4, 2, 1]
      ];
      if (!M.validatePath(sampleGrid, [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 1, c: 1 }], 5).valid) {
        fail('Laskumato validatePath must accept valid 3-tile orthogonal path');
      }
      if (M.validatePath(sampleGrid, [{ r: 0, c: 0 }], 1).valid) {
        fail('Laskumato validatePath must reject 1-tile path');
      }
      if (M.validatePath(sampleGrid, [{ r: 0, c: 0 }, { r: 1, c: 1 }], 3).valid) {
        fail('Laskumato validatePath must reject diagonal move');
      }
      if (M.validatePath(sampleGrid, [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 0 }], 4).valid) {
        fail('Laskumato validatePath must reject self-intersecting path');
      }
      if (M.validatePath(sampleGrid, [{ r: 0, c: 0 }, { r: 0, c: 1 }], 5).valid) {
        fail('Laskumato validatePath must reject wrong sum');
      }
      if (M.validatePath(sampleGrid, [{ r: 0, c: 0 }, { r: -1, c: 0 }], 1).valid) {
        fail('Laskumato validatePath must reject out-of-bounds step');
      }
      for (const [cr, cc] of [[2, 2], [2, 3], [3, 2], [3, 3]]) {
        if (M.validatePath(sampleGrid, [{ r: cr, c: cc }, { r: 1, c: 2 }], 1).valid) {
          fail(`Laskumato validatePath must reject center target cell (${cr},${cc})`);
        }
      }
      if (M.validatePath(sampleGrid, [{ r: 0, c: 0 }, { r: 0, c: 1 }], 3, new Set(['0,1'])).valid) {
        fail('Laskumato validatePath must reject locked cell');
      }
      const found = M.findValidPath(sampleGrid, 5, new Set());
      if (!found || !M.validatePath(sampleGrid, found, 5).valid) {
        fail('Laskumato findValidPath must return a valid path when available');
      }
      const allKeys = new Set();
      for (let rr = 0; rr < 6; rr++) {
        for (let cc = 0; cc < 6; cc++) allKeys.add(`${rr},${cc}`);
      }
      if (M.findValidPath(sampleGrid, 5, allKeys) !== null) {
        fail('Laskumato findValidPath must return null when all cells are locked');
      }

      const ranges = ['1-5', '1-10', '1-20'];
      const ROUNDS = 1000;
      for (const range of ranges) {
        const label = `Laskumato(${range},6x6)`;
        let lenViol = 0;
        let domainViol = 0;
        let adjDupViol = 0;
        let stratViol = 0;
        let gridViol = 0;
        let trapViol = 0;
        let disjointViol = 0;
        let warmupViol = 0;
        let densityViol = 0;
        let remainViol = 0;
        let long4Count = 0;
        let long5Count = 0;

        for (let r = 0; r < ROUNDS; r++) {
          const round = M.buildRound({ range });
          if (!Array.isArray(round) || round.length !== 4) {
            lenViol += 1;
            continue;
          }

          const targets = round.map(p => p.target);
          const distinctTargets = new Set(targets);

          if (range === '1-5') {
            if (targets.some(t => t < 3 || t > 5)) domainViol += 1;
            if (!distinctTargets.has(3) || !distinctTargets.has(4) || !distinctTargets.has(5)) {
              stratViol += 1;
            }
          } else if (range === '1-10') {
            if (targets.some(t => t < 5 || t > 10)) domainViol += 1;
            if (distinctTargets.size !== 4 || !distinctTargets.has(10)) stratViol += 1;
          } else {
            if (targets.some(t => t < 11 || t > 20)) domainViol += 1;
            if (distinctTargets.size !== 4 || !distinctTargets.has(15) || !distinctTargets.has(20)) {
              stratViol += 1;
            }
          }

          for (let i = 0; i < round.length; i++) {
            const p = round[i];
            if (i > 0 && p.target === round[i - 1].target) {
              adjDupViol += 1;
            }

            if (
              !Array.isArray(p.grid)
              || p.grid.length !== 6
              || p.grid[2][2] !== null
              || p.grid[2][3] !== null
              || p.grid[3][2] !== null
              || p.grid[3][3] !== null
            ) {
              gridViol += 1;
              continue;
            }
            let badCell = false;
            let hasTrap = false;
            for (let row = 0; row < 6; row++) {
              if (!Array.isArray(p.grid[row]) || p.grid[row].length !== 6) {
                badCell = true;
                break;
              }
              for (let col = 0; col < 6; col++) {
                if ((row === 2 || row === 3) && (col === 2 || col === 3)) continue;
                const v = p.grid[row][col];
                if (!Number.isInteger(v) || v < 1 || v > 9) badCell = true;
                if (range === '1-5' && v > 4) badCell = true;
                if (v === p.target || v === 0) hasTrap = true;
              }
            }
            if (badCell) gridViol += 1;
            if (hasTrap) trapViol += 1;

            // Verify 4 pairwise-disjoint valid planted solutions & track 4-/5-tile chain coverage
            if (!Array.isArray(p.solutionPaths) || p.solutionPaths.length !== 4) {
              disjointViol += 1;
            } else {
              const seen = new Set();
              let ok = true;
              for (const sp of p.solutionPaths) {
                if (sp.length >= 4) long4Count += 1;
                if (sp.length >= 5) long5Count += 1;
                if (!M.validatePath(p.grid, sp, p.target, seen).valid) {
                  ok = false;
                  break;
                }
                for (const step of sp) seen.add(`${step.r},${step.c}`);
              }
              if (!ok) disjointViol += 1;

              // Locking first 2 planted paths must still leave a valid remaining path
              const locked2 = new Set();
              for (const sp of [p.solutionPaths[0], p.solutionPaths[1]]) {
                for (const step of sp) locked2.add(`${step.r},${step.c}`);
              }
              if (!M.findValidPath(p.grid, p.target, locked2)) {
                remainViol += 1;
              }
            }

            // Warm-up grid 0 has >= 2 planted 2-tile paths (when target <= 18)
            if (i === 0 && p.target <= 18) {
              const twoCount = (p.solutionPaths || []).filter(sp => sp.length === 2).length;
              if (twoCount < 2) warmupViol += 1;
            }

            const ratio = M.getAdjacentPairMatchRatio(p.grid, p.target);
            if (ratio > 0.60 + 1e-9) densityViol += 1;
          }
        }

        if (lenViol > 0) fail(`${label}: ${lenViol} round(s) did not have 4 grids`);
        if (domainViol > 0) fail(`${label}: ${domainViol} round(s) had out-of-range targets`);
        if (adjDupViol > 0) fail(`${label}: ${adjDupViol} back-to-back duplicate target(s)`);
        if (stratViol > 0) fail(`${label}: ${stratViol} round(s) violated stratification rules`);
        if (gridViol > 0) fail(`${label}: ${gridViol} board(s) had invalid 6×6 2×2 center-null grid or tile values`);
        if (trapViol > 0) fail(`${label}: ${trapViol} board(s) had 0 or tile === target single-tile trap`);
        if (disjointViol > 0) fail(`${label}: ${disjointViol} board(s) failed 4 pairwise-disjoint solutionPaths check`);
        if (remainViol > 0) fail(`${label}: ${remainViol} board(s) had no remaining valid path after locking 2 solutions`);
        if (warmupViol > 0) fail(`${label}: ${warmupViol} warm-up grid(s) had < 2 planted 2-tile paths`);
        if (densityViol > 0) fail(`${label}: ${densityViol} board(s) exceeded 60% adjacent pair match ratio`);
        if (long4Count === 0) fail(`${label}: expected 4+-tile planted chains across 1,000 rounds`);
        if (long5Count === 0) fail(`${label}: expected 5-tile planted chains across 1,000 rounds`);
      }
    }
  }
}

