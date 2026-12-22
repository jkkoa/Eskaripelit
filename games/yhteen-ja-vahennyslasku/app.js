/* Laskut — ThinkMath Addition, Subtraction, Missing Number & Kymppiparit
 * Strictly silent Math game (zero shared/audio.js).
 * Direct launch from Hub config, Finite 8 rounds (+ up to 3 expanding-retrieval review turns),
 * always-2×5 ThinkMath ten-frame, 5 ordered choice pebbles, 3-step calm ochre scaffolding,
 * Taulu Kuva + Näytä discussion flow, muted ⌂ exit modal, static T-Rex End screen.
 */
(() => {
  const { EskariUI, EskariScheduler, EskariQuantities } = window;
  const GAME_ID = 'yhteen-ja-vahennyslasku';
  EskariUI.setLastGameId(GAME_ID);

  const ROUND_LENGTH = 8;
  const MINUS = '−'; // U+2212 true minus sign

  const saved = EskariUI.getGameConfig(GAME_ID);
  const config = {
    mode: saved.mode === 'missing' || saved.mode === 'tens' ? saved.mode : 'calc',
    range: saved.range === '1-10' ? '1-10' : '1-5',
    op: saved.op === 'sub' || saved.op === 'mix' ? saved.op : 'add',
    support: saved.support === 'grid' ? 'grid' : 'none',
    playMode: saved.playMode === 'teacher' ? 'teacher' : 'player'
  };

  const el = {
    gameScreen: document.getElementById('game-screen'),
    progressDots: document.getElementById('progress-dots'),
    btnExit: document.getElementById('btn-exit'),

    stageCard: document.getElementById('stage-card'),
    turnContent: document.getElementById('turn-content'),
    equationRow: document.getElementById('equation-row'),
    visualStage: document.getElementById('visual-stage'),
    visualInner: document.getElementById('visual-inner'),

    keypad: document.getElementById('keypad'),
    nextBar: document.getElementById('next-bar'),
    btnNext: document.getElementById('btn-next'),
    teacherBar: document.getElementById('teacher-bar'),
    btnGmVisual: document.getElementById('btn-gm-visual'),
    btnGmReveal: document.getElementById('btn-gm-reveal'),
    btnGmNext: document.getElementById('btn-gm-next'),

    exitModal: document.getElementById('exit-modal'),
    endScreen: document.getElementById('end-screen')
  };

  el.btnNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;
  el.btnGmNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;
  const gmVisualIcon = (EskariUI.ICON_EYE || '').replace('<svg ', '<svg class="btn-ico-eye" ');
  el.btnGmVisual.innerHTML = `${gmVisualIcon}<span>Kuva</span>`;

  const exitModalCtrl = EskariUI.wireExitModal({
    triggerBtn: el.btnExit,
    modal: el.exitModal,
    onConfirm: () => {
      EskariUI.clearSwap([el.turnContent]);
      EskariUI.goHome();
    }
  });

  const endScreenCtrl = EskariUI.createEndScreen({
    container: el.endScreen,
    gameId: GAME_ID,
    onReplay: startRound
  });

  /* ==========================================================================
     PURE FACT GENERATION, STRATIFICATION & FAIR 5-CHOICE BUILDER
     (Exported on window.__ESKARI_HOOKS['yhteen-ja-vahennyslasku'])
     ========================================================================== */
  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function makeFactKey(mode, op, a, b, c) {
    if (mode === 'tens') return `tens:${a}+?=10`;
    if (mode === 'missing') return op === 'sub' ? `missing-sub:${a}-?=${c}` : `missing-add:${a}+?=${c}`;
    return op === 'sub' ? `sub:${a}-${b}=${c}` : `add:${a}+${b}=${c}`;
  }

  function classifyAddTier(a, b, c, max) {
    if (max <= 5) {
      return (c <= 3 || (a === 2 && b === 2)) ? 'warmup' : 'core';
    }
    if (c === 10) return 'make10';
    if (a === b) return c <= 6 ? 'warmup' : 'double';
    if (a === 5 || b === 5) return 'anchor5';
    if (c <= 5 || a <= 2 || b <= 2) return 'warmup';
    if (a < 5 && b < 5 && c > 5) return 'bridge5';
    return 'core';
  }

  function classifySubTier(a, b, c, max) {
    const isZero = c === 0;
    if (isZero) return 'zero';
    if (max <= 5) {
      return (a <= 4 && b <= 2) ? 'warmup' : 'core';
    }
    if (a === 2 * b) return a <= 6 ? 'warmup' : 'double';
    if (c === 5 || b === 5) return 'anchor5';
    if (a === 10) return 'make10';
    if (a <= 5 || (b <= 2 && a <= 7)) return 'warmup';
    if (a > 5 && c < 5) return 'bridge5';
    return 'core';
  }

  function isWarmupCandidate(fact, max) {
    if (fact.isZero) return false;
    if (fact.mode === 'tens') {
      return fact.a === 5 || fact.a === 9 || fact.a === 8 || fact.a === 1;
    }
    if (max <= 5) {
      return fact.tier === 'warmup';
    }
    if (fact.op === 'add') {
      return fact.c <= 5 || fact.a <= 2 || fact.b <= 2 || (fact.a === fact.b && fact.c <= 6);
    }
    return fact.a <= 5 || (fact.b <= 2 && fact.a <= 7) || (fact.a === 2 * fact.b && fact.a <= 6);
  }

  function buildOpPool(mode, range, singleOp) {
    const max = range === '1-10' ? 10 : 5;
    const pool = [];

    if (mode === 'tens') {
      for (let a = 1; a <= 9; a++) {
        const b = 10 - a;
        pool.push({
          key: makeFactKey('tens', 'add', a, b, 10),
          mode: 'tens',
          op: 'add',
          a,
          b,
          c: 10,
          answer: b,
          isZero: false,
          tier: (a === 5 || a === 9 || a === 8 || a === 1) ? 'warmup' : 'core'
        });
      }
      return pool;
    }

    if (singleOp === 'add') {
      for (let a = 1; a < max; a++) {
        for (let b = 1; a + b <= max; b++) {
          const c = a + b;
          const answer = mode === 'missing' ? b : c;
          pool.push({
            key: makeFactKey(mode, 'add', a, b, c),
            mode,
            op: 'add',
            a,
            b,
            c,
            answer,
            isZero: false,
            tier: classifyAddTier(a, b, c, max)
          });
        }
      }
      return pool;
    }

    // Subtraction pool: non-zero facts plus zero-result facts (max 1 picked per round)
    for (let a = 2; a <= max; a++) {
      for (let b = 1; b < a; b++) {
        const c = a - b;
        const answer = mode === 'missing' ? b : c;
        pool.push({
          key: makeFactKey(mode, 'sub', a, b, c),
          mode,
          op: 'sub',
          a,
          b,
          c,
          answer,
          isZero: false,
          tier: classifySubTier(a, b, c, max)
        });
      }
    }
    const zeroMinA = max <= 5 ? 1 : 2;
    for (let a = zeroMinA; a <= max; a++) {
      const b = a;
      const c = 0;
      const answer = mode === 'missing' ? b : 0;
      pool.push({
        key: makeFactKey(mode, 'sub', a, b, 0),
        mode,
        op: 'sub',
        a,
        b,
        c: 0,
        answer,
        isZero: true,
        tier: 'zero'
      });
    }
    return pool;
  }

  function areAdjacentForbidden(f1, f2) {
    if (!f1 || !f2) return false;
    if (f1.key === f2.key) return true;
    if (f1.answer === f2.answer) return true;
    // Commutative pairs (3+4 vs 4+3) and complementary kymppiparit (3+?=10 vs 7+?=10)
    if (f1.op === 'add' && f2.op === 'add' && f1.a === f2.b && f1.b === f2.a) return true;
    return false;
  }

  function pickStratifiedFromPool(pool, count, max, { warmupCount = 0, allowZero = true, zeroChance = 0.45 } = {}) {
    const usedKeys = new Set();
    const answerCounts = new Map();
    const chosen = [];
    const isTenFrameNonTens = max === 10 && pool.length > 0 && pool[0].mode !== 'tens';

    const canTake = (f, strictAnswer) => {
      if (usedKeys.has(f.key)) return false;
      if (strictAnswer && (answerCounts.get(f.answer) || 0) >= 1) return false;
      if ((answerCounts.get(f.answer) || 0) >= 2) return false;
      return true;
    };

    const takeOne = (candidates, { preferNewAnswer = true, avoidExtraMake10 = false } = {}) => {
      const basePool = avoidExtraMake10
        ? candidates.filter(f => f.tier !== 'make10')
        : candidates;
      const source = basePool.length > 0 ? basePool : candidates;
      let avail = source.filter(f => canTake(f, preferNewAnswer));
      if (avail.length === 0 && preferNewAnswer) {
        avail = source.filter(f => canTake(f, false));
      }
      if (avail.length === 0) {
        avail = source.filter(f => !usedKeys.has(f.key));
      }
      if (avail.length === 0 && source !== candidates) {
        avail = candidates.filter(f => !usedKeys.has(f.key));
      }
      if (avail.length === 0) return null;
      const pickPool = (() => {
        if (!preferNewAnswer) return avail;
        const byAns = new Map();
        for (const f of avail) {
          if (!byAns.has(f.answer)) byAns.set(f.answer, []);
          byAns.get(f.answer).push(f);
        }
        const ansKeys = Array.from(byAns.keys());
        const chosenAns = ansKeys[Math.floor(Math.random() * ansKeys.length)];
        return byAns.get(chosenAns);
      })();
      const pick = pickPool[Math.floor(Math.random() * pickPool.length)];
      usedKeys.add(pick.key);
      answerCounts.set(pick.answer, (answerCounts.get(pick.answer) || 0) + 1);
      chosen.push(pick);
      return pick;
    };

    const warmups = pool.filter(f => isWarmupCandidate(f, max));
    const nonZeroPool = pool.filter(f => !f.isZero);
    const zeroPool = pool.filter(f => f.isZero);

    // Reserve warmups first (avoid spending warmup slots on make10 in 1-10 non-tens modes)
    for (let i = 0; i < warmupCount && chosen.length < count; i++) {
      takeOne(warmups, { avoidExtraMake10: isTenFrameNonTens }) || takeOne(nonZeroPool, { avoidExtraMake10: isTenFrameNonTens });
    }

    // Optionally include at most 1 zero-result fact in subtraction pools
    if (allowZero && zeroPool.length > 0 && chosen.length < count && Math.random() < zeroChance) {
      takeOne(zeroPool);
    }

    // For 1-10 non-tens pools, stratify across anchor5, make10, bridge5, and double
    if (isTenFrameNonTens) {
      const targetTiers = shuffle(['anchor5', 'make10', 'bridge5', 'double']);
      for (const t of targetTiers) {
        if (chosen.length >= count) break;
        takeOne(nonZeroPool.filter(f => f.tier === t));
      }
    }

    // Fill remaining slots from non-zero pool, prioritizing distinct answers
    // and avoiding extra make10 repeats (dedicated Kymppiparit mode covers all 9 pairs).
    while (chosen.length < count && takeOne(nonZeroPool, {
      preferNewAnswer: true,
      avoidExtraMake10: isTenFrameNonTens
    })) {
      // fill evenly across distinct answers
    }

    return chosen;
  }

  function validateOrder(seq, isMix) {
    if (seq.length <= 1) return true;
    let opRun = 1;
    for (let i = 1; i < seq.length; i++) {
      if (areAdjacentForbidden(seq[i - 1], seq[i])) return false;
      if (isMix) {
        if (seq[i].op === seq[i - 1].op) {
          opRun += 1;
          if (opRun > 2) return false;
        } else {
          opRun = 1;
        }
      }
    }
    if (isMix && seq.length >= 2 && seq[0].op === seq[1].op) return false;
    return true;
  }

  function arrangeRound(warmups, core, max, isMix) {
    const all = [...warmups, ...core];
    const warmupKeys = new Set(warmups.map(f => f.key));

    // Fast randomized rejection tries first (keeps warm-ups in slots 0..1)
    for (let attempt = 0; attempt < 220; attempt++) {
      const wOrder = shuffle(warmups);
      const cOrder = shuffle(core);
      const cand = [...wOrder, ...cOrder];
      if (validateOrder(cand, isMix)) return cand;
    }

    // Backtracking repair respecting warmup slots 0..1, op runs <= 2, and adjacency rules
    const used = new Array(all.length).fill(false);
    const placed = [];

    function backtrack(idx) {
      if (idx === all.length) return true;
      const indices = shuffle(all.map((_, i) => i));
      for (const i of indices) {
        if (used[i]) continue;
        const f = all[i];
        if (idx < warmups.length && !warmupKeys.has(f.key)) continue;
        if (idx > 0 && areAdjacentForbidden(placed[idx - 1], f)) continue;
        if (isMix) {
          if (idx === 1 && placed[0].op === f.op) continue;
          if (idx >= 2 && placed[idx - 1].op === f.op && placed[idx - 2].op === f.op) continue;
        }
        used[i] = true;
        placed.push(f);
        if (backtrack(idx + 1)) return true;
        placed.pop();
        used[i] = false;
      }
      return false;
    }

    if (backtrack(0)) return placed;

    // Fallback: relax warmup constraint while preserving strict adjacency & op mix
    used.fill(false);
    placed.length = 0;
    function backtrackAny(idx) {
      if (idx === all.length) return true;
      const indices = shuffle(all.map((_, i) => i));
      for (const i of indices) {
        if (used[i]) continue;
        const f = all[i];
        if (idx > 0 && areAdjacentForbidden(placed[idx - 1], f)) continue;
        if (isMix) {
          if (idx === 1 && placed[0].op === f.op) continue;
          if (idx >= 2 && placed[idx - 1].op === f.op && placed[idx - 2].op === f.op) continue;
        }
        used[i] = true;
        placed.push(f);
        if (backtrackAny(idx + 1)) return true;
        placed.pop();
        used[i] = false;
      }
      return false;
    }
    if (backtrackAny(0)) return placed;

    return [...warmups, ...core];
  }

  function buildRound(opts = config) {
    const mode = opts.mode === 'missing' || opts.mode === 'tens' ? opts.mode : 'calc';
    const range = mode === 'tens' ? '1-10' : (opts.range === '1-10' ? '1-10' : '1-5');
    const op = mode === 'tens' ? 'add' : (opts.op === 'sub' || opts.op === 'mix' ? opts.op : 'add');
    const max = range === '1-10' ? 10 : 5;

    for (let outer = 0; outer < 25; outer++) {
      let warmups = [];
      let core = [];
      const isMix = op === 'mix' && mode !== 'tens';

      if (mode === 'tens') {
        const pool = buildOpPool('tens', '1-10', 'add');
        const picked = pickStratifiedFromPool(pool, ROUND_LENGTH, 10, { warmupCount: 2, allowZero: false });
        // Pick two non-complementary warmups explicitly
        const wCand = picked.filter(f => f.tier === 'warmup');
        let wPair = null;
        for (let i = 0; i < wCand.length && !wPair; i++) {
          for (let j = i + 1; j < wCand.length; j++) {
            if (!areAdjacentForbidden(wCand[i], wCand[j])) {
              wPair = [wCand[i], wCand[j]];
              break;
            }
          }
        }
        if (wPair) {
          warmups = wPair;
          const wSet = new Set(wPair.map(f => f.key));
          core = picked.filter(f => !wSet.has(f.key));
        } else {
          warmups = picked.slice(0, 2);
          core = picked.slice(2);
        }
      } else if (isMix) {
        const addPool = buildOpPool(mode, range, 'add');
        const subPool = buildOpPool(mode, range, 'sub');
        const adds = pickStratifiedFromPool(addPool, 4, max, { warmupCount: 1, allowZero: false });
        const subs = pickStratifiedFromPool(subPool, 4, max, { warmupCount: 1, allowZero: true, zeroChance: 0.45 });
        warmups = [adds[0], subs[0]];
        core = [...adds.slice(1), ...subs.slice(1)];
      } else {
        const pool = buildOpPool(mode, range, op);
        const picked = pickStratifiedFromPool(pool, ROUND_LENGTH, max, {
          warmupCount: 2,
          allowZero: op === 'sub',
          zeroChance: 0.45
        });
        const wList = picked.filter(f => isWarmupCandidate(f, max));
        if (wList.length >= 2) {
          warmups = wList.slice(0, 2);
          const wSet = new Set(warmups.map(f => f.key));
          core = picked.filter(f => !wSet.has(f.key));
        } else {
          warmups = picked.slice(0, 2);
          core = picked.slice(2);
        }
      }

      const arranged = arrangeRound(warmups, core, max, isMix);
      if (arranged.length === ROUND_LENGTH && validateOrder(arranged, isMix)) {
        return arranged;
      }
    }

    // Guaranteed valid fallback (should never be reached)
    const fallbackPool = buildOpPool(mode, range, op === 'mix' ? 'add' : op);
    return fallbackPool.slice(0, ROUND_LENGTH);
  }

  function getFactDomain({ mode, range, op, answer } = {}) {
    if (mode === 'tens') return { min: 1, max: 9 };
    if (range === '1-5') {
      if (mode === 'calc' && op === 'sub') return { min: 0, max: 4 };
      if (mode === 'calc' && op === 'mix') return { min: 0, max: 5 };
      return { min: 1, max: 5 };
    }
    // 1-10
    if (mode === 'missing') {
      if ((op === 'sub' || op === 'mix') && answer === 10) return { min: 1, max: 10 };
      return { min: 1, max: 9 };
    }
    if (op === 'add') return { min: 1, max: 10 };
    if (op === 'sub') return { min: 0, max: 9 };
    return { min: 0, max: 10 };
  }

  function getDiagnosticDistractors(fact, opSetting) {
    const slips = [];
    const { mode, op, a, b, c, answer } = fact;
    const isMix = opSetting === 'mix';

    if (mode === 'calc') {
      if (isMix) {
        slips.push(op === 'add' ? a - b : a + b);
      }
    } else if (mode === 'missing') {
      // Common change-unknown slips: answering with the given total/result c, or wrong-op slip
      slips.push(c);
      if (op === 'add') slips.push(a + c);
      else slips.push(a + c, Math.abs(a - c));
      if (isMix) slips.push(op === 'add' ? a + c : a - c);
    }

    // Near neighbors ±1, then ±2, ±3
    const ordered = [
      ...shuffle(slips),
      ...shuffle([answer - 1, answer + 1]),
      ...shuffle([answer - 2, answer + 2]),
      ...shuffle([answer - 3, answer + 3])
    ];
    return ordered;
  }

  function pickSideDistractors(pool, needed, answer, priorityList) {
    if (needed <= 0) return [];
    const poolSet = new Set(pool);
    const chosen = [];
    const used = new Set();

    for (const v of priorityList) {
      if (chosen.length >= needed) break;
      if (v === answer || used.has(v) || !poolSet.has(v)) continue;
      used.add(v);
      chosen.push(v);
    }

    if (chosen.length < needed) {
      const rest = pool
        .filter(v => !used.has(v))
        .sort((x, y) => Math.abs(x - answer) - Math.abs(y - answer) || (Math.random() - 0.5));
      for (const v of rest) {
        if (chosen.length >= needed) break;
        used.add(v);
        chosen.push(v);
      }
    }
    return chosen;
  }

  function buildChoices(fact, opts = config) {
    const mode = fact.mode;
    const range = mode === 'tens' ? '1-10' : (opts.range === '1-10' ? '1-10' : '1-5');
    const opSetting = mode === 'tens' ? 'add' : (opts.op || fact.op);
    const answer = fact.answer;

    // 1–5 fixed ordered sets (always 5 ascending pebbles)
    if (range === '1-5' && mode !== 'tens') {
      if (mode === 'calc' && opSetting === 'sub') return [0, 1, 2, 3, 4];
      if (mode === 'calc' && opSetting === 'mix') {
        if (answer === 0) return [0, 1, 2, 3, 4];
        if (answer === 5) return [1, 2, 3, 4, 5];
        return Math.random() < 0.5 ? [0, 1, 2, 3, 4] : [1, 2, 3, 4, 5];
      }
      return [1, 2, 3, 4, 5];
    }

    // 1–10 & Kymppiparit: uniform feasible rank sampling (eliminates middle-button bias)
    const { min, max } = getFactDomain({ mode, range, op: opSetting, answer });
    const belowAll = [];
    const aboveAll = [];
    for (let v = min; v <= max; v++) {
      if (v < answer) belowAll.push(v);
      else if (v > answer) aboveAll.push(v);
    }

    const totalDistractors = 4;
    const minRank = Math.max(0, totalDistractors - aboveAll.length);
    const maxRank = Math.min(totalDistractors, belowAll.length);
    const rank = randInt(minRank, maxRank);

    const priority = getDiagnosticDistractors(fact, opSetting);
    const belowPick = pickSideDistractors(belowAll, rank, answer, priority);
    const abovePick = pickSideDistractors(aboveAll, totalDistractors - rank, answer, priority);

    return [...belowPick, answer, ...abovePick].sort((x, y) => x - y);
  }

  /* ==========================================================================
     RUNTIME STATE & RENDERING
     ========================================================================== */
  const advanceGate = EskariUI.createAdvanceGate(450);
  let session = null;
  let factMap = new Map();
  let phase = 'idle'; // 'answering' | 'retry' | 'verified'
  let currentFact = null;
  let activeChoices = [];
  let choiceBtns = [];
  let hadMissThisTurn = false;
  let missCountThisTurn = 0;
  let visualVisible = true;
  let frameState = 'initial'; // 'initial' | 'hint1' | 'hint2' | 'solved'
  let slotEl = null;

  function renderProgress() {
    EskariUI.renderProgressDots(el.progressDots, session.progress());
  }

  function buildEquationDom(fact) {
    const frag = document.createDocumentFragment();
    const opChar = fact.op === 'sub' ? MINUS : '+';

    const makeNum = (n) => {
      const span = document.createElement('span');
      span.className = 'eq-num';
      span.textContent = String(n);
      return span;
    };
    const makeOp = (ch) => {
      const span = document.createElement('span');
      span.className = 'eq-op';
      span.textContent = ch;
      return span;
    };
    const makeSlot = () => {
      const span = document.createElement('span');
      span.className = 'eq-slot';
      span.textContent = '?';
      span.setAttribute('aria-label', 'Puuttuva luku');
      return span;
    };

    const slot = makeSlot();
    slotEl = slot;

    if (fact.mode === 'calc') {
      frag.appendChild(makeNum(fact.a));
      frag.appendChild(makeOp(opChar));
      frag.appendChild(makeNum(fact.b));
      frag.appendChild(makeOp('='));
      frag.appendChild(slot);
    } else {
      // Puuttuva & Kymppiparit: strictly change-unknown a ± [?] = c
      frag.appendChild(makeNum(fact.a));
      frag.appendChild(makeOp(opChar));
      frag.appendChild(slot);
      frag.appendChild(makeOp('='));
      frag.appendChild(makeNum(fact.c));
    }

    el.equationRow.replaceChildren(frag);
    const eqAria = fact.mode === 'calc'
      ? `${fact.a} ${fact.op === 'sub' ? 'miinus' : 'plus'} ${fact.b} on kuinka paljon`
      : `${fact.a} ${fact.op === 'sub' ? 'miinus' : 'plus'} mikä luku on ${fact.c}`;
    el.equationRow.setAttribute('aria-label', eqAria);
  }

  function syncVisualStage() {
    el.visualStage.classList.toggle('is-collapsed', !visualVisible);
    el.turnContent.classList.toggle('is-symbolic', !visualVisible);

    if (config.playMode === 'teacher' && config.support === 'none') {
      el.btnGmVisual.classList.toggle('is-active', visualVisible);
      el.btnGmVisual.setAttribute('aria-pressed', String(visualVisible));
      el.btnGmVisual.setAttribute('aria-label', visualVisible ? 'Piilota ruudukko' : 'Näytä ruudukko');
    }
  }

  function renderFrame() {
    if (!currentFact) return;
    el.visualInner.innerHTML = EskariQuantities.renderEquationFrame({
      a: currentFact.a,
      b: currentFact.b,
      op: currentFact.op,
      mode: currentFact.mode,
      state: frameState
    });
  }

  function buildChoiceButtons(choices) {
    const frag = document.createDocumentFragment();
    choiceBtns = choices.map((val) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'num-btn';
      btn.dataset.num = String(val);
      btn.textContent = String(val);
      EskariUI.bindFastTap(btn, () => {
        if (btn.disabled) return;
        handleChoiceTap(val, btn);
      });
      frag.appendChild(btn);
      return btn;
    });
    el.keypad.replaceChildren(frag);
  }

  function setChoicesEnabled(enabled) {
    for (const btn of choiceBtns) {
      if (btn.classList.contains('wrong') || btn.classList.contains('is-chosen')) {
        btn.disabled = true;
      } else {
        btn.disabled = !enabled;
      }
    }
  }

  function startRound() {
    endScreenCtrl.hide();

    const roundFacts = buildRound(config);
    factMap = new Map(roundFacts.map(f => [f.key, f]));

    session = EskariScheduler.createSession({
      pool: roundFacts.map(f => f.key),
      roundLength: ROUND_LENGTH,
      preserveOrder: true,
      maxExtraTurns: config.playMode === 'teacher' ? 0 : 3,
      maxRequeuesPerKey: 2,
      sameGroup: (k1, k2) => areAdjacentForbidden(factMap.get(k1), factMap.get(k2))
    });

    el.gameScreen.classList.toggle('mode-teacher', config.playMode === 'teacher');

    if (config.playMode === 'teacher') {
      el.keypad.classList.add('hidden');
      el.nextBar.classList.add('hidden');
      el.teacherBar.classList.remove('hidden');
    } else {
      el.keypad.classList.remove('hidden');
      el.nextBar.classList.add('hidden');
      el.teacherBar.classList.add('hidden');
    }

    prepareTurn(false);
  }

  function prepareTurn(animate = true) {
    const item = session.current();
    if (!item) {
      finishRound();
      return;
    }

    const fact = factMap.get(item.key);
    if (!fact) {
      finishRound();
      return;
    }

    const apply = () => {
      currentFact = fact;
      phase = 'answering';
      advanceGate.reset();
      hadMissThisTurn = false;
      missCountThisTurn = 0;
      visualVisible = config.support === 'grid';
      frameState = 'initial';

      renderProgress();
      el.stageCard.classList.remove('state-correct', 'state-teacher-focus', 'state-retry');

      buildEquationDom(fact);
      renderFrame();
      syncVisualStage();

      if (config.playMode === 'player') {
        activeChoices = buildChoices(fact, config);
        buildChoiceButtons(activeChoices);
        setChoicesEnabled(true);
        el.keypad.classList.remove('hidden');
        el.nextBar.classList.add('hidden');
      } else {
        el.btnGmVisual.classList.toggle('hidden', config.support !== 'none');
        el.btnGmReveal.classList.remove('hidden');
        el.btnGmNext.classList.add('hidden');
      }
    };

    if (animate) {
      EskariUI.swapContent(el.turnContent, apply);
    } else {
      apply();
    }
  }

  function revealSlot(value, variantClass) {
    if (!slotEl) return;
    slotEl.textContent = String(value);
    slotEl.classList.remove('is-retry-focus', 'is-correct', 'is-teacher', 'is-assisted');
    slotEl.classList.add(variantClass);
    slotEl.setAttribute('aria-label', String(value));
  }

  function handleChoiceTap(val, btn) {
    if (phase !== 'answering' && phase !== 'retry') return;
    if (!currentFact) return;

    if (val === currentFact.answer) {
      phase = 'verified';
      session.record({ correct: !hadMissThisTurn, assisted: false });
      renderProgress();

      setChoicesEnabled(false);
      EskariUI.showChosenThen(btn, () => {
        el.keypad.classList.add('hidden');
        el.nextBar.classList.remove('hidden');
      });

      el.stageCard.classList.remove('state-retry');
      el.stageCard.classList.add('state-correct');
      revealSlot(currentFact.answer, 'is-correct');

      if (visualVisible || config.support === 'grid') {
        visualVisible = true;
        frameState = 'solved';
        renderFrame();
        syncVisualStage();
      }

      advanceGate.arm();
      return;
    }

    // Wrong tap — calm ochre scaffolding (zero red)
    hadMissThisTurn = true;
    missCountThisTurn += 1;
    btn.classList.add('wrong');
    btn.disabled = true;
    EskariUI.showRetry(el.stageCard);

    if (missCountThisTurn === 1) {
      phase = 'retry';
      if (config.support === 'none') {
        // Tuki: Ei — Tier 1 hint: reveal clean 2×5 grid with ONLY a solid black dots
        visualVisible = true;
        frameState = 'base';
        renderFrame();
        syncVisualStage();
      } else {
        // Tuki: Ruudukko Miss 1 -> activate calm ochre cue
        frameState = 'hint1';
        renderFrame();
      }
      return;
    }

    if (missCountThisTurn === 2) {
      phase = 'retry';
      if (slotEl) slotEl.classList.add('is-retry-focus');
      visualVisible = true;
      // Tuki: Ei — Tier 2 hint: show dots added (white-outlined) or crossed out (diagonal slash)
      frameState = config.support === 'none' ? 'solved' : 'hint2';
      renderFrame();
      syncVisualStage();
      return;
    }

    // Miss 3: Assisted Reveal (assisted: true) so children never stall; scheduler re-queues at expanding lag
    phase = 'verified';
    session.record({ correct: false, assisted: true });
    renderProgress();
    setChoicesEnabled(false);

    revealSlot(currentFact.answer, 'is-assisted');
    visualVisible = true;
    frameState = 'solved';
    renderFrame();
    syncVisualStage();

    el.keypad.classList.add('hidden');
    el.nextBar.classList.remove('hidden');
    advanceGate.arm();
  }

  function toggleTeacherVisual() {
    if (config.playMode !== 'teacher' || config.support !== 'none') return;
    if (phase !== 'answering' && phase !== 'verified') return;
    visualVisible = !visualVisible;
    if (visualVisible && el.visualInner.childElementCount === 0) renderFrame();
    syncVisualStage();
  }

  function revealForTeacher() {
    if (phase !== 'answering' || !currentFact) return;
    phase = 'verified';

    session.record({ correct: true, assisted: false });
    renderProgress();

    el.stageCard.classList.add('state-teacher-focus');
    revealSlot(currentFact.answer, 'is-teacher');

    visualVisible = true;
    frameState = 'solved';
    renderFrame();
    syncVisualStage();

    el.btnGmVisual.classList.add('hidden');
    el.btnGmReveal.classList.add('hidden');
    el.btnGmNext.classList.remove('hidden');
    advanceGate.arm();
  }

  function nextTurn() {
    if (phase !== 'verified' || !advanceGate.ready()) return;
    advanceGate.reset();
    if (session.isDone()) {
      finishRound();
    } else {
      prepareTurn(true);
    }
  }

  function finishRound() {
    phase = 'idle';
    advanceGate.reset();
    endScreenCtrl.show();
  }

  EskariUI.bindFastTap(el.btnNext, nextTurn, { on: 'up', guard: () => advanceGate.ready() });
  EskariUI.bindFastTap(el.btnGmVisual, toggleTeacherVisual);
  EskariUI.bindFastTap(el.btnGmReveal, revealForTeacher);
  EskariUI.bindFastTap(el.btnGmNext, nextTurn, { on: 'up', guard: () => advanceGate.ready() });

  window.addEventListener('keydown', (e) => {
    if (!EskariUI.isStageLive()) return;
    if (e.key === 'Escape') {
      if (!el.endScreen.classList.contains('hidden')) return;
      if (el.exitModal.classList.contains('hidden')) exitModalCtrl.open();
      else exitModalCtrl.close();
      return;
    }
    if (!el.exitModal.classList.contains('hidden')) return;
    if (!el.endScreen.classList.contains('hidden')) {
      if (e.code === 'Space' || e.key === 'Enter') {
        if (!endScreenCtrl.isReady()) return;
        e.preventDefault();
        if (endScreenCtrl.canReplay()) startRound();
        else EskariUI.goHome();
      }
      return;
    }
    if (phase === 'answering' || phase === 'retry') {
      if (config.playMode === 'teacher') {
        if (e.code === 'Space' || e.key === 'Enter') {
          e.preventDefault();
          revealForTeacher();
        }
      } else if (/^[1-5]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx < choiceBtns.length) {
          const btn = choiceBtns[idx];
          if (btn && !btn.disabled) {
            e.preventDefault();
            handleChoiceTap(activeChoices[idx], btn);
          }
        }
      }
    } else if (phase === 'verified') {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        nextTurn();
      }
    }
  });

  if (window.__ESKARI_HOOKS) {
    window.__ESKARI_HOOKS[GAME_ID] = {
      buildRound,
      buildChoices,
      getFactDomain,
      areAdjacentForbidden
    };
  }

  startRound();
})();
