/* Laskumato — Touch-Drag Target Sum Worm
 * Strictly silent Math game (zero shared/audio.js).
 * Direct launch from Hub config, Finite 8 rounds (+ up to 3 expanding-retrieval review turns
 * regenerating fresh grids for returning targets), 4-way orthogonal drag with cached inner hit
 * radius (0.44 * tileSize), drag-back undo, zero-penalty single-tile forgiveness, honest
 * no-live-sum readout, 3-step calm ochre scaffolding, Taulu live multi-decomposition drag + Näytä,
 * muted ⌂ exit modal, static star-holding T-Rex End screen.
 */
(() => {
  const { EskariUI, EskariScheduler } = window;
  const GAME_ID = 'laskumato';
  EskariUI.setLastGameId(GAME_ID);

  const ROUND_LENGTH = 8;
  const HIT_RADIUS_FACTOR = 0.44;
  const MAX_PAIR_MATCH_RATIO = 0.60;
  const WRONG_CLEAR_MS = 900;
  const DRAG_CUE_MS = 850;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const saved = EskariUI.getGameConfig(GAME_ID);
  const config = {
    range: saved.range === '1-10' || saved.range === '1-20' ? saved.range : '1-5',
    gridSize: saved.gridSize === '4x4' ? '4x4' : '3x3',
    playMode: saved.playMode === 'teacher' ? 'teacher' : 'player'
  };

  const el = {
    gameScreen: document.getElementById('game-screen'),
    progressDots: document.getElementById('progress-dots'),
    btnExit: document.getElementById('btn-exit'),

    stageCard: document.getElementById('stage-card'),
    turnContent: document.getElementById('turn-content'),
    targetBadge: document.getElementById('target-badge'),
    targetNum: document.getElementById('target-num'),
    chainReadout: document.getElementById('chain-readout'),
    chainSlot: document.getElementById('chain-slot'),

    wormBoard: document.getElementById('worm-board'),
    wormSvg: document.getElementById('worm-svg'),
    wormGrid: document.getElementById('worm-grid'),
    wormOverlaySvg: document.getElementById('worm-overlay-svg'),

    nextBar: document.getElementById('next-bar'),
    btnNext: document.getElementById('btn-next'),
    teacherBar: document.getElementById('teacher-bar'),
    btnGmReveal: document.getElementById('btn-gm-reveal'),
    btnGmNext: document.getElementById('btn-gm-next'),

    exitModal: document.getElementById('exit-modal'),
    endScreen: document.getElementById('end-screen')
  };

  el.btnNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;
  el.btnGmNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;

  const exitModalCtrl = EskariUI.wireExitModal({
    triggerBtn: el.btnExit,
    modal: el.exitModal,
    onConfirm: () => {
      cancelTimers();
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
     PURE ENGINE, PLANTED-FIRST SOLVER & STRATIFIED 8-TURN ROUND GENERATOR
     (Exported on window.__ESKARI_HOOKS['laskumato'])
     ========================================================================== */
  const DIRS = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1]
  ];

  function randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function pickOne(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function parseGridDim(gridSize) {
    return gridSize === '4x4' ? 4 : 3;
  }

  function normalizeStep(step) {
    if (!step || typeof step !== 'object') return null;
    const r = Number.isInteger(step.r) ? step.r : step.row;
    const c = Number.isInteger(step.c) ? step.c : step.col;
    if (!Number.isInteger(r) || !Number.isInteger(c)) return null;
    return { r, c };
  }

  function validatePath(grid, path, target) {
    if (!Array.isArray(grid) || grid.length === 0 || !Array.isArray(grid[0])) {
      return { valid: false, reason: 'invalid-grid', sum: 0, values: [] };
    }
    const n = grid.length;
    if (!Array.isArray(path) || path.length < 2) {
      return { valid: false, reason: 'too-short', sum: 0, values: [] };
    }
    const seen = new Set();
    const values = [];
    let sum = 0;
    let prev = null;

    for (const raw of path) {
      const step = normalizeStep(raw);
      if (!step) {
        return { valid: false, reason: 'invalid-step', sum, values };
      }
      if (step.r < 0 || step.r >= n || step.c < 0 || step.c >= n) {
        return { valid: false, reason: 'out-of-bounds', sum, values };
      }
      const key = `${step.r},${step.c}`;
      if (seen.has(key)) {
        return { valid: false, reason: 'self-intersection', sum, values };
      }
      if (prev) {
        const dist = Math.abs(step.r - prev.r) + Math.abs(step.c - prev.c);
        if (dist !== 1) {
          return { valid: false, reason: 'not-orthogonal', sum, values };
        }
      }
      seen.add(key);
      const val = grid[step.r][step.c];
      if (!Number.isInteger(val) || val <= 0) {
        return { valid: false, reason: 'invalid-value', sum, values };
      }
      values.push(val);
      sum += val;
      prev = step;
    }

    if (sum !== target) {
      return { valid: false, reason: 'wrong-sum', sum, values };
    }
    return { valid: true, reason: 'ok', sum, values };
  }

  function getAdjacentPairMatchRatio(grid, target) {
    const n = grid.length;
    let total = 0;
    let matches = 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (c + 1 < n) {
          total += 1;
          if (grid[r][c] + grid[r][c + 1] === target) matches += 1;
        }
        if (r + 1 < n) {
          total += 1;
          if (grid[r][c] + grid[r + 1][c] === target) matches += 1;
        }
      }
    }
    return total > 0 ? matches / total : 0;
  }

  function sampleSelfAvoidingPath(n, length) {
    for (let attempt = 0; attempt < 80; attempt++) {
      const startR = randInt(0, n - 1);
      const startC = randInt(0, n - 1);
      const path = [{ r: startR, c: startC }];
      const used = new Set([`${startR},${startC}`]);

      while (path.length < length) {
        const curr = path[path.length - 1];
        const neighbors = [];
        for (const [dr, dc] of DIRS) {
          const nr = curr.r + dr;
          const nc = curr.c + dc;
          if (nr >= 0 && nr < n && nc >= 0 && nc < n && !used.has(`${nr},${nc}`)) {
            neighbors.push({ r: nr, c: nc });
          }
        }
        if (neighbors.length === 0) break;
        const next = pickOne(neighbors);
        path.push(next);
        used.add(`${next.r},${next.c}`);
      }

      if (path.length === length) return path;
    }

    // Deterministic serpentine fallback (always valid for length <= n*n)
    const fallback = [];
    for (let r = 0; r < n && fallback.length < length; r++) {
      if (r % 2 === 0) {
        for (let c = 0; c < n && fallback.length < length; c++) {
          fallback.push({ r, c });
        }
      } else {
        for (let c = n - 1; c >= 0 && fallback.length < length; c--) {
          fallback.push({ r, c });
        }
      }
    }
    return fallback;
  }

  function partitionTarget(target, length, maxTile) {
    const cap = Math.min(9, maxTile, target - 1);
    const minPossible = length * 1;
    const maxPossible = length * cap;
    if (target < minPossible || target > maxPossible) return null;

    // Special-friendly partitions for common ESKARI sums (doubles, 5-anchors, make-10)
    for (let attempt = 0; attempt < 60; attempt++) {
      const parts = [];
      let rem = target;
      let ok = true;
      for (let i = 0; i < length; i++) {
        const left = length - 1 - i;
        const lo = Math.max(1, rem - left * cap);
        const hi = Math.min(cap, rem - left * 1);
        if (lo > hi) {
          ok = false;
          break;
        }
        const v = randInt(lo, hi);
        parts.push(v);
        rem -= v;
      }
      if (ok && rem === 0) {
        return shuffle(parts);
      }
    }

    // Deterministic balanced fallback
    const base = Math.floor(target / length);
    const extra = target % length;
    const out = [];
    for (let i = 0; i < length; i++) {
      out.push(base + (i < extra ? 1 : 0));
    }
    if (out.every(v => v >= 1 && v <= cap)) return shuffle(out);
    return null;
  }

  function choosePlantedLength(target, range, n, isWarmup) {
    if (isWarmup && target <= 18) return 2;
    if (range === '1-5') {
      if (target === 3) return Math.random() < 0.72 ? 2 : 3;
      if (target === 4) return Math.random() < 0.58 ? 2 : 3;
      return Math.random() < 0.52 ? 2 : 3;
    }
    if (range === '1-10') {
      if (target === 5) return Math.random() < 0.62 ? 2 : 3;
      return Math.random() < 0.52 ? 2 : 3;
    }
    // 1-20: single-digit tiles (1..9), so 19 and 20 strictly require L >= 3
    if (target >= 19) {
      if (n === 4 && Math.random() < 0.28) return 4;
      return 3;
    }
    const roll = Math.random();
    if (n === 4 && roll < 0.22 && target >= 14) return 4;
    return roll < 0.58 ? 2 : 3;
  }

  function buildFillDomain(target, range) {
    const domain = [];
    const maxVal = range === '1-5' ? 4 : 9;
    for (let v = 1; v <= maxVal; v++) {
      if (v !== target) domain.push(v);
    }
    return domain;
  }

  function sampleFillTile(target, range, domain) {
    if (range === '1-10' && target < 9) {
      const below = domain.filter(v => v < target);
      const above = domain.filter(v => v > target);
      if (above.length > 0 && Math.random() < 0.14) {
        return pickOne(above);
      }
      return pickOne(below);
    }
    return pickOne(domain);
  }

  let puzzleNonce = 0;

  function generatePuzzle({
    target,
    range = '1-5',
    gridSize = '3x3',
    isWarmup = false,
    plantedLength = null,
    turnIdx = 0
  } = {}) {
    const normRange = range === '1-10' || range === '1-20' ? range : '1-5';
    const normGrid = gridSize === '4x4' ? '4x4' : '3x3';
    const n = parseGridDim(normGrid);
    const maxTile = normRange === '1-5' ? 4 : 9;
    const minLen = target > 18 ? 3 : 2;
    const reqLen = plantedLength !== null
      ? Math.max(minLen, plantedLength)
      : choosePlantedLength(target, normRange, n, isWarmup);

    const domain = buildFillDomain(target, normRange);
    let bestCandidate = null;
    let bestRatio = Infinity;

    for (let attempt = 0; attempt < 90; attempt++) {
      const path = sampleSelfAvoidingPath(n, reqLen);
      const parts = partitionTarget(target, reqLen, maxTile);
      if (!parts) continue;

      const grid = Array.from({ length: n }, () => new Array(n).fill(0));
      const pathSet = new Set();
      for (let i = 0; i < path.length; i++) {
        const step = path[i];
        grid[step.r][step.c] = parts[i];
        pathSet.add(`${step.r},${step.c}`);
      }

      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (pathSet.has(`${r},${c}`)) continue;
          // Mild bias against creating matching adjacent pairs with already-placed neighbors
          let val = sampleFillTile(target, normRange, domain);
          if (Math.random() < 0.45) {
            const left = c > 0 ? grid[r][c - 1] : 0;
            const up = r > 0 ? grid[r - 1][c] : 0;
            if ((left > 0 && left + val === target) || (up > 0 && up + val === target)) {
              const alt = domain.filter(d =>
                (left === 0 || left + d !== target) && (up === 0 || up + d !== target)
              );
              if (alt.length > 0) val = pickOne(alt);
            }
          }
          grid[r][c] = val;
        }
      }

      const check = validatePath(grid, path, target);
      if (!check.valid) continue;

      const ratio = getAdjacentPairMatchRatio(grid, target);
      if (ratio < bestRatio) {
        bestRatio = ratio;
        bestCandidate = { grid, solutionPath: path, solutionValues: parts, ratio };
      }
      if (ratio <= MAX_PAIR_MATCH_RATIO) {
        puzzleNonce += 1;
        return {
          key: `t${turnIdx}-v${target}-${normRange}-${normGrid}-${puzzleNonce}`,
          target,
          range: normRange,
          gridSize: normGrid,
          n,
          isWarmup,
          plannedLength: reqLen,
          grid,
          solutionPath: path,
          solutionValues: parts
        };
      }
    }

    // Best-effort deterministic fallback if random fill ever exceeded attempts
    if (bestCandidate) {
      puzzleNonce += 1;
      return {
        key: `t${turnIdx}-v${target}-${normRange}-${normGrid}-${puzzleNonce}`,
        target,
        range: normRange,
        gridSize: normGrid,
        n,
        isWarmup,
        plannedLength: reqLen,
        grid: bestCandidate.grid,
        solutionPath: bestCandidate.solutionPath,
        solutionValues: bestCandidate.solutionValues
      };
    }

    // Guaranteed valid trivial fallback
    const safeLen = Math.max(minLen, 2);
    const path = sampleSelfAvoidingPath(n, safeLen);
    const parts = partitionTarget(target, safeLen, maxTile) || [Math.floor(target / 2), target - Math.floor(target / 2)];
    const grid = Array.from({ length: n }, () =>
      Array.from({ length: n }, () => domain[0] || 1)
    );
    path.forEach((step, idx) => { grid[step.r][step.c] = parts[idx]; });
    puzzleNonce += 1;
    return {
      key: `t${turnIdx}-v${target}-${normRange}-${normGrid}-${puzzleNonce}`,
      target,
      range: normRange,
      gridSize: normGrid,
      n,
      isWarmup,
      plannedLength: safeLen,
      grid,
      solutionPath: path,
      solutionValues: parts
    };
  }

  function arrangeNoAdjacentDuplicates(warmupTargets, coreTargets) {
    const all = [...warmupTargets, ...coreTargets];
    for (let attempt = 0; attempt < 150; attempt++) {
      const cand = [...shuffle(warmupTargets), ...shuffle(coreTargets)];
      let ok = true;
      for (let i = 1; i < cand.length; i++) {
        if (cand[i] === cand[i - 1]) {
          ok = false;
          break;
        }
      }
      if (ok) return cand;
    }

    // Backtracking repair respecting warmup slots 0..1
    const warmupSet = new Set(warmupTargets);
    const counts = new Map();
    for (const v of all) counts.set(v, (counts.get(v) || 0) + 1);
    const placed = [];

    function bt(idx) {
      if (idx === all.length) return true;
      const keys = shuffle(Array.from(counts.keys()).filter(k => counts.get(k) > 0));
      for (const k of keys) {
        if (idx < warmupTargets.length && !warmupSet.has(k)) continue;
        if (idx > 0 && placed[idx - 1] === k) continue;
        counts.set(k, counts.get(k) - 1);
        placed.push(k);
        if (bt(idx + 1)) return true;
        placed.pop();
        counts.set(k, counts.get(k) + 1);
      }
      return false;
    }

    if (bt(0)) return placed;
    return all;
  }

  function buildTargetSequence(range) {
    if (range === '1-5') {
      // Exact stratified mix: 2×3, 3×4, 3×5; warm-ups are 3 & 4
      const warmups = [3, 4];
      const core = [3, 4, 4, 5, 5, 5];
      return arrangeNoAdjacentDuplicates(warmups, core);
    }

    if (range === '1-10') {
      // All of {5,6,7,8,9} + 2×10 + 1 extra from {5..10} => always 6 distinct targets & >= 2 tens
      const extra = pickOne([5, 6, 7, 8, 9, 10]);
      const multiset = [5, 6, 7, 8, 9, 10, 10, extra];
      const warmupPool = shuffle([5, 6, 7, 10]);
      const w1 = warmupPool[0];
      const w2 = warmupPool[1];
      const core = multiset.slice();
      core.splice(core.indexOf(w1), 1);
      core.splice(core.indexOf(w2), 1);
      return arrangeNoAdjacentDuplicates([w1, w2], core);
    }

    // 1-20: 8 distinct targets from {11..20}, always including 15 and 20, warm-ups in {11..14}
    const teensWarmup = shuffle([11, 12, 13, 14]);
    const w1 = teensWarmup[0];
    const w2 = teensWarmup[1];
    const remaining = shuffle([teensWarmup[2], teensWarmup[3], 16, 17, 18, 19]);
    const core = [15, 20, ...remaining.slice(0, 4)];
    return arrangeNoAdjacentDuplicates([w1, w2], core);
  }

  function buildRound(opts = config) {
    const range = opts.range === '1-10' || opts.range === '1-20' ? opts.range : '1-5';
    const gridSize = opts.gridSize === '4x4' ? '4x4' : '3x3';
    const targets = buildTargetSequence(range);
    return targets.map((target, idx) =>
      generatePuzzle({
        target,
        range,
        gridSize,
        isWarmup: idx < 2,
        turnIdx: idx
      })
    );
  }

  /* ==========================================================================
     RUNTIME STATE, SVG WORM RENDERING & CACHED 4-WAY TOUCH DRAG
     ========================================================================== */
  const advanceGate = EskariUI.createAdvanceGate(450);
  let session = null;
  let turnMap = new Map();
  let phase = 'idle'; // 'idle' | 'answering' | 'retry' | 'verified'
  let currentPuzzle = null;
  let cellEls = [];
  let cachedCells = []; // [{ idx, r, c, cx, cy, size }]
  let activeChain = []; // Array<{ idx, r, c, val }>
  let wormVariant = 'brand'; // 'brand' | 'sage' | 'ochre' | 'teacher'
  let hintStep = 0; // 0 | 1 | 2
  let hadMissThisTurn = false;
  let missCountThisTurn = 0;
  let singleTapStreak = 0;
  let teacherSolvedOnce = false;
  let dragPointerId = null;
  let kbFocusIdx = 0;
  let wrongClearTimer = null;
  let dragCueTimer = null;
  let resizeRaf = 0;

  function cancelTimers() {
    if (wrongClearTimer !== null) {
      clearTimeout(wrongClearTimer);
      wrongClearTimer = null;
    }
    if (dragCueTimer !== null) {
      clearTimeout(dragCueTimer);
      dragCueTimer = null;
    }
  }

  function svgEl(tag, attrs = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    return node;
  }

  function renderProgress() {
    EskariUI.renderProgressDots(el.progressDots, session.progress());
  }

  function getCellEl(r, c) {
    if (!currentPuzzle) return null;
    return cellEls[r * currentPuzzle.n + c] || null;
  }

  function cacheGeometry() {
    if (!currentPuzzle) {
      cachedCells = [];
      return;
    }
    const boardRect = el.wormBoard.getBoundingClientRect();
    if (boardRect.width === 0 || boardRect.height === 0) {
      cachedCells = [];
      return;
    }
    el.wormSvg.setAttribute('viewBox', `0 0 ${boardRect.width} ${boardRect.height}`);
    el.wormOverlaySvg.setAttribute('viewBox', `0 0 ${boardRect.width} ${boardRect.height}`);

    cachedCells = cellEls.map((node, idx) => {
      const rect = node.getBoundingClientRect();
      const r = Math.floor(idx / currentPuzzle.n);
      const c = idx % currentPuzzle.n;
      return {
        idx,
        r,
        c,
        val: currentPuzzle.grid[r][c],
        cx: rect.left - boardRect.left + rect.width / 2,
        cy: rect.top - boardRect.top + rect.height / 2,
        left: rect.left - boardRect.left,
        top: rect.top - boardRect.top,
        right: rect.right - boardRect.left,
        bottom: rect.bottom - boardRect.top,
        size: Math.min(rect.width, rect.height)
      };
    });
  }

  function getCachedCell(r, c) {
    if (!currentPuzzle) return null;
    return cachedCells[r * currentPuzzle.n + c] || null;
  }

  function setReadout(text, stateClass = '') {
    el.chainSlot.textContent = text;
    el.chainSlot.className = stateClass ? `chain-slot ${stateClass}` : 'chain-slot';
  }

  function updateReadoutForChain(chain) {
    if (chain.length === 0) {
      setReadout('?');
      el.chainSlot.setAttribute('aria-label', 'Tyhjä');
      return;
    }
    // Locked pedagogy guardrail: NEVER show a live running sum or '=' while dragging!
    const addends = chain.map(cell => cell.val).join(' + ');
    setReadout(addends, 'is-dragging');
    el.chainSlot.setAttribute('aria-label', addends);
  }

  function syncCellClasses() {
    const chainSet = new Set(activeChain.map(cell => cell.idx));
    const isResolved = wormVariant !== 'brand';
    const sol = currentPuzzle ? currentPuzzle.solutionPath : [];
    const hintStartIdx = (hintStep >= 1 && sol[0]) ? sol[0].r * currentPuzzle.n + sol[0].c : -1;
    const hintStepIdx = (hintStep >= 2 && sol.length >= 3 && sol[1]) ? sol[1].r * currentPuzzle.n + sol[1].c : -1;

    for (let i = 0; i < cellEls.length; i++) {
      const node = cellEls[i];
      const inChain = chainSet.has(i);
      node.classList.toggle('is-chain', inChain);
      node.classList.toggle('is-correct', inChain && wormVariant === 'sage');
      node.classList.toggle('is-wrong', inChain && wormVariant === 'ochre' && phase !== 'verified');
      node.classList.toggle('is-assisted', inChain && wormVariant === 'ochre' && phase === 'verified');
      node.classList.toggle('is-teacher', inChain && wormVariant === 'teacher');

      node.classList.toggle('is-hint-start', !inChain && !isResolved && hintStep >= 1 && i === hintStartIdx);
      node.classList.toggle('is-hint-step', !inChain && !isResolved && hintStep >= 2 && i === hintStepIdx);
      node.setAttribute('aria-selected', inChain ? 'true' : 'false');
      node.setAttribute('tabindex', i === kbFocusIdx ? '0' : '-1');
    }
  }

  function buildSmoothPathD(points) {
    if (points.length === 0) return '';
    if (points.length === 1) {
      return `M ${points[0].cx.toFixed(1)} ${points[0].cy.toFixed(1)} L ${(points[0].cx + 0.1).toFixed(1)} ${points[0].cy.toFixed(1)}`;
    }
    let d = `M ${points[0].cx.toFixed(1)} ${points[0].cy.toFixed(1)}`;
    for (let i = 1; i < points.length; i++) {
      d += ` L ${points[i].cx.toFixed(1)} ${points[i].cy.toFixed(1)}`;
    }
    return d;
  }

  function drawHeadFeatures(container, headPt, prevPt, happy) {
    const size = headPt.size || 80;
    // Direction vector pointing forward away from the previous tile (default up on single tile)
    let dx = 0;
    let dy = -1;
    if (prevPt) {
      const vx = headPt.cx - prevPt.cx;
      const vy = headPt.cy - prevPt.cy;
      const len = Math.hypot(vx, vy) || 1;
      dx = vx / len;
      dy = vy / len;
    }
    // Perpendicular unit vector
    const px = -dy;
    const py = dx;

    // Place eyes & smile cleanly inside the soft head fill (well clear of both numeral and outer stroke),
    // and tuck delicate curled antennae into the tile gutter so they never poke into neighbor tiles.
    const eyeForward = size * 0.305;
    const eyeSpread = size * 0.135;
    const eyeR = Math.max(2.6, size * 0.036);

    for (const side of [-1, 1]) {
      const ex = headPt.cx + dx * eyeForward + px * (eyeSpread * side);
      const ey = headPt.cy + dy * eyeForward + py * (eyeSpread * side);

      // Tiny curled antenna rising neatly from the outer rim into the gutter
      const abx = headPt.cx + dx * (size * 0.43) + px * (size * 0.145 * side);
      const aby = headPt.cy + dy * (size * 0.43) + py * (size * 0.145 * side);
      const acx = headPt.cx + dx * (size * 0.485) + px * (size * 0.19 * side);
      const acy = headPt.cy + dy * (size * 0.485) + py * (size * 0.19 * side);
      const atx = headPt.cx + dx * (size * 0.495) + px * (size * 0.245 * side);
      const aty = headPt.cy + dy * (size * 0.495) + py * (size * 0.245 * side);

      container.appendChild(svgEl('path', {
        d: `M ${abx.toFixed(1)} ${aby.toFixed(1)} Q ${acx.toFixed(1)} ${acy.toFixed(1)} ${atx.toFixed(1)} ${aty.toFixed(1)}`,
        class: 'worm-face-stroke',
        'stroke-width': Math.max(2, size * 0.023).toFixed(1)
      }));
      container.appendChild(svgEl('circle', {
        cx: atx.toFixed(1),
        cy: aty.toFixed(1),
        r: Math.max(2.1, size * 0.028).toFixed(1),
        class: 'worm-face-ink'
      }));
      container.appendChild(svgEl('circle', {
        cx: ex.toFixed(1),
        cy: ey.toFixed(1),
        r: eyeR.toFixed(1),
        class: 'worm-face-ink'
      }));
    }

    if (happy) {
      // Subtle happy smile tucked cleanly on the soft head fill between the eyes
      const mForward = size * 0.325;
      const mSpread = size * 0.075;
      const x1 = headPt.cx + dx * mForward - px * mSpread;
      const y1 = headPt.cy + dy * mForward - py * mSpread;
      const x2 = headPt.cx + dx * mForward + px * mSpread;
      const y2 = headPt.cy + dy * mForward + py * mSpread;
      const cx = headPt.cx + dx * (size * 0.375);
      const cy = headPt.cy + dy * (size * 0.375);
      container.appendChild(svgEl('path', {
        d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
        class: 'worm-face-stroke',
        'stroke-width': Math.max(1.9, size * 0.023).toFixed(1)
      }));
    }
  }

  function renderWorm() {
    el.wormSvg.replaceChildren();
    el.wormOverlaySvg.replaceChildren();
    syncCellClasses();

    if (!currentPuzzle) return;
    if (cachedCells.length === 0) cacheGeometry();
    if (cachedCells.length === 0) return;

    // Miss 2 calm dashed ochre directional cue (solutionPath[0] -> solutionPath[1])
    if (hintStep >= 2 && wormVariant === 'brand' && activeChain.length === 0 && currentPuzzle.solutionPath.length >= 2) {
      const p0 = getCachedCell(currentPuzzle.solutionPath[0].r, currentPuzzle.solutionPath[0].c);
      const p1 = getCachedCell(currentPuzzle.solutionPath[1].r, currentPuzzle.solutionPath[1].c);
      if (p0 && p1) {
        const vx = p1.cx - p0.cx;
        const vy = p1.cy - p0.cy;
        const len = Math.hypot(vx, vy) || 1;
        const ux = vx / len;
        const uy = vy / len;
        const sx = p0.cx + ux * (p0.size * 0.34);
        const sy = p0.cy + uy * (p0.size * 0.34);
        const ex = p1.cx - ux * (p1.size * 0.30);
        const ey = p1.cy - uy * (p1.size * 0.30);
        el.wormOverlaySvg.appendChild(svgEl('line', {
          x1: sx.toFixed(1),
          y1: sy.toFixed(1),
          x2: ex.toFixed(1),
          y2: ey.toFixed(1),
          class: 'worm-hint-arrow'
        }));
        const headLen = Math.max(10, p0.size * 0.14);
        const px = -uy;
        const py = ux;
        const ax1 = ex - ux * headLen + px * (headLen * 0.62);
        const ay1 = ey - uy * headLen + py * (headLen * 0.62);
        const ax2 = ex - ux * headLen - px * (headLen * 0.62);
        const ay2 = ey - uy * headLen - py * (headLen * 0.62);
        el.wormOverlaySvg.appendChild(svgEl('path', {
          d: `M ${ax1.toFixed(1)} ${ay1.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)} L ${ax2.toFixed(1)} ${ay2.toFixed(1)}`,
          class: 'worm-hint-head'
        }));
      }
    }

    if (activeChain.length === 0) return;

    const pts = activeChain
      .map(cell => cachedCells[cell.idx])
      .filter(Boolean);
    if (pts.length === 0) return;

    const size = pts[0].size || 80;
    const bodyD = buildSmoothPathD(pts);
    const outerW = size * 0.88;
    const innerW = size * 0.78;
    const group = svgEl('g', { class: `worm-state--${wormVariant}` });

    // Subtle Risograph offset shadow behind worm body
    group.appendChild(svgEl('path', {
      d: bodyD,
      class: 'worm-shadow',
      'stroke-width': outerW.toFixed(1),
      transform: 'translate(2.5 3.5)'
    }));
    // Outer ink stroke
    group.appendChild(svgEl('path', {
      d: bodyD,
      class: 'worm-outline',
      'stroke-width': outerW.toFixed(1)
    }));
    // Soft inner worm fill
    group.appendChild(svgEl('path', {
      d: bodyD,
      class: 'worm-fill',
      'stroke-width': innerW.toFixed(1)
    }));

    // Subtle segment rings on trailing body tiles (leave head tile open for clean eyes/smile)
    if (pts.length >= 2) {
      const jointR = (size * 0.365).toFixed(1);
      for (let i = 0; i < pts.length - 1; i++) {
        const pt = pts[i];
        group.appendChild(svgEl('circle', {
          cx: pt.cx.toFixed(1),
          cy: pt.cy.toFixed(1),
          r: jointR,
          class: 'worm-joint'
        }));
      }
    }

    el.wormSvg.appendChild(group);

    // Subtle outer-rim eyes & antennae on the leading head tile (never covering numeral)
    const headPt = pts[pts.length - 1];
    const prevPt = pts.length >= 2 ? pts[pts.length - 2] : null;
    drawHeadFeatures(el.wormOverlaySvg, headPt, prevPt, wormVariant === 'sage');
  }

  function renderGrid(puzzle) {
    el.wormBoard.dataset.grid = String(puzzle.n);
    const frag = document.createDocumentFragment();
    cellEls = [];

    for (let r = 0; r < puzzle.n; r++) {
      for (let c = 0; c < puzzle.n; c++) {
        const idx = r * puzzle.n + c;
        const val = puzzle.grid[r][c];
        const cell = document.createElement('div');
        cell.className = 'worm-cell';
        cell.setAttribute('role', 'gridcell');
        cell.setAttribute('aria-label', String(val));
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);
        cell.dataset.idx = String(idx);
        cell.dataset.val = String(val);
        cell.textContent = String(val);
        frag.appendChild(cell);
        cellEls.push(cell);
      }
    }

    el.wormGrid.replaceChildren(frag);
    requestAnimationFrame(() => {
      cacheGeometry();
      renderWorm();
    });
  }

  /* ==========================================================================
     DRAG INTERACTION (CACHED INNER HIT RADIUS 0.44 * tileSize)
     ========================================================================== */
  function canInteract() {
    if (!currentPuzzle || !EskariUI.isStageLive()) return false;
    if (!el.exitModal.classList.contains('hidden')) return false;
    if (!el.endScreen.classList.contains('hidden')) return false;
    if (config.playMode === 'teacher') {
      return phase === 'answering' || phase === 'verified';
    }
    return phase === 'answering' || phase === 'retry';
  }

  function hitTestInitialCell(x, y) {
    for (const cell of cachedCells) {
      if (x >= cell.left && x <= cell.right && y >= cell.top && y <= cell.bottom) {
        return cell;
      }
    }
    return null;
  }

  function hitTestInnerRadius(x, y) {
    let closest = null;
    let bestD2 = Infinity;
    for (const cell of cachedCells) {
      const r = cell.size * HIT_RADIUS_FACTOR;
      const dx = x - cell.cx;
      const dy = y - cell.cy;
      const d2 = dx * dx + dy * dy;
      if (d2 <= r * r && d2 < bestD2) {
        bestD2 = d2;
        closest = cell;
      }
    }
    return closest;
  }

  function clearWrongFeedbackNow() {
    if (wrongClearTimer !== null) {
      clearTimeout(wrongClearTimer);
      wrongClearTimer = null;
    }
    if (wormVariant === 'ochre' && phase !== 'verified') {
      activeChain = [];
      wormVariant = 'brand';
      el.stageCard.classList.remove('state-retry');
      setReadout('?');
      renderWorm();
    }
  }

  function triggerDragCue(originCell) {
    if (!currentPuzzle || !originCell) return;
    if (dragCueTimer !== null) clearTimeout(dragCueTimer);
    for (const node of cellEls) node.classList.remove('is-drag-cue');
    for (const [dr, dc] of DIRS) {
      const nr = originCell.r + dr;
      const nc = originCell.c + dc;
      if (nr >= 0 && nr < currentPuzzle.n && nc >= 0 && nc < currentPuzzle.n) {
        const neighbor = getCellEl(nr, nc);
        if (neighbor) neighbor.classList.add('is-drag-cue');
      }
    }
    dragCueTimer = setTimeout(() => {
      dragCueTimer = null;
      for (const node of cellEls) node.classList.remove('is-drag-cue');
    }, DRAG_CUE_MS);
  }

  function chainFromPath(path) {
    if (!currentPuzzle) return [];
    return path.map(step => {
      const idx = step.r * currentPuzzle.n + step.c;
      return {
        idx,
        r: step.r,
        c: step.c,
        val: currentPuzzle.grid[step.r][step.c]
      };
    });
  }

  function submitChain(chain) {
    if (!currentPuzzle) return;

    // Zero-penalty single-tile tap forgiveness
    if (chain.length < 2) {
      const tapped = chain[0] || null;
      activeChain = [];
      wormVariant = 'brand';
      setReadout('?');
      renderWorm();
      if (tapped) {
        singleTapStreak += 1;
        if (singleTapStreak >= 2) {
          triggerDragCue(tapped);
          singleTapStreak = 0;
        }
      }
      return;
    }

    singleTapStreak = 0;
    const sum = chain.reduce((acc, cell) => acc + cell.val, 0);
    const expr = chain.map(cell => cell.val).join(' + ');
    const target = currentPuzzle.target;

    // Exact match — accept ANY valid self-avoiding orthogonal path summing to target
    if (sum === target) {
      activeChain = chain.slice();
      wormVariant = 'sage';
      el.stageCard.classList.remove('state-retry', 'state-teacher-focus');
      el.stageCard.classList.add('state-correct');
      setReadout(`${expr} = ${target}`, 'is-correct');
      el.chainSlot.setAttribute('aria-label', `${expr} on ${target}`);

      if (config.playMode === 'teacher') {
        if (!teacherSolvedOnce) {
          teacherSolvedOnce = true;
          phase = 'verified';
          session.record({ correct: true, assisted: false });
          renderProgress();
          el.btnGmNext.classList.remove('hidden');
          advanceGate.arm();
        } else if (phase !== 'verified') {
          phase = 'verified';
          el.btnGmNext.classList.remove('hidden');
          advanceGate.arm();
        }
        renderWorm();
        return;
      }

      phase = 'verified';
      session.record({ correct: !hadMissThisTurn, assisted: false });
      renderProgress();
      renderWorm();
      el.nextBar.classList.remove('hidden');
      advanceGate.arm();
      return;
    }

    // Wrong sum — mathematically honest true sum in calm ochre (NEVER red, NEVER false '=')
    activeChain = chain.slice();
    wormVariant = 'ochre';
    setReadout(`${expr} = ${sum}`, 'is-wrong');
    el.chainSlot.setAttribute('aria-label', `${expr} on ${sum}`);

    if (config.playMode === 'teacher') {
      renderWorm();
      wrongClearTimer = setTimeout(() => {
        wrongClearTimer = null;
        if (wormVariant === 'ochre') {
          activeChain = [];
          wormVariant = 'brand';
          setReadout('?');
          renderWorm();
        }
      }, WRONG_CLEAR_MS);
      return;
    }

    hadMissThisTurn = true;
    missCountThisTurn += 1;
    el.stageCard.classList.add('state-retry');

    if (missCountThisTurn === 1) {
      phase = 'retry';
      hintStep = 1;
      renderWorm();
      wrongClearTimer = setTimeout(() => {
        wrongClearTimer = null;
        if (phase === 'retry' && wormVariant === 'ochre') {
          activeChain = [];
          wormVariant = 'brand';
          setReadout('?');
          renderWorm();
        }
      }, WRONG_CLEAR_MS);
      return;
    }

    if (missCountThisTurn === 2) {
      phase = 'retry';
      hintStep = 2;
      renderWorm();
      wrongClearTimer = setTimeout(() => {
        wrongClearTimer = null;
        if (phase === 'retry' && wormVariant === 'ochre') {
          activeChain = [];
          wormVariant = 'brand';
          setReadout('?');
          renderWorm();
        }
      }, WRONG_CLEAR_MS);
      return;
    }

    // Miss 3: Assisted Reveal (calm ochre worm + true equation; scheduler re-queues target on fresh grid)
    phase = 'verified';
    hintStep = 0;
    const solChain = chainFromPath(currentPuzzle.solutionPath);
    const solExpr = solChain.map(cell => cell.val).join(' + ');
    activeChain = solChain;
    wormVariant = 'ochre';
    session.record({ correct: false, assisted: true });
    renderProgress();
    setReadout(`${solExpr} = ${target}`, 'is-assisted');
    el.chainSlot.setAttribute('aria-label', `${solExpr} on ${target}`);
    renderWorm();
    el.nextBar.classList.remove('hidden');
    advanceGate.arm();
  }

  function handlePointerDown(e) {
    if (!canInteract()) return;
    if (e.button !== undefined && e.pointerType === 'mouse' && e.button !== 0) return;
    if (dragPointerId !== null) return; // Ignore secondary resting-palm touches

    clearWrongFeedbackNow();
    if (dragCueTimer !== null) {
      clearTimeout(dragCueTimer);
      dragCueTimer = null;
      for (const node of cellEls) node.classList.remove('is-drag-cue');
    }

    cacheGeometry();
    const boardRect = el.wormBoard.getBoundingClientRect();
    const x = e.clientX - boardRect.left;
    const y = e.clientY - boardRect.top;
    const hit = hitTestInitialCell(x, y);
    if (!hit) return;

    e.preventDefault();
    dragPointerId = e.pointerId;
    try {
      el.wormBoard.setPointerCapture(e.pointerId);
    } catch (_) {
      // ignore if capture unsupported in synthetic test env
    }

    el.stageCard.classList.remove('state-correct', 'state-teacher-focus');
    wormVariant = 'brand';
    activeChain = [{ idx: hit.idx, r: hit.r, c: hit.c, val: hit.val }];
    kbFocusIdx = hit.idx;
    updateReadoutForChain(activeChain);
    renderWorm();
  }

  function handlePointerMove(e) {
    if (dragPointerId === null || e.pointerId !== dragPointerId) return;
    e.preventDefault();

    const boardRect = el.wormBoard.getBoundingClientRect();
    const x = e.clientX - boardRect.left;
    const y = e.clientY - boardRect.top;
    const hit = hitTestInnerRadius(x, y);
    if (!hit) return;

    const len = activeChain.length;
    if (len === 0) return;
    const last = activeChain[len - 1];
    if (hit.idx === last.idx) return;

    // Natural drag-back undo onto the previous tile
    if (len >= 2 && hit.idx === activeChain[len - 2].idx) {
      activeChain.pop();
      updateReadoutForChain(activeChain);
      renderWorm();
      return;
    }

    // Disallow self-crossing
    if (activeChain.some(cell => cell.idx === hit.idx)) return;

    // Strictly 4-way orthogonal adjacency (|dr| + |dc| === 1)
    if (Math.abs(hit.r - last.r) + Math.abs(hit.c - last.c) !== 1) return;

    activeChain.push({ idx: hit.idx, r: hit.r, c: hit.c, val: hit.val });
    kbFocusIdx = hit.idx;
    updateReadoutForChain(activeChain);
    renderWorm();
  }

  function handlePointerEnd(e, canceled) {
    if (dragPointerId === null || e.pointerId !== dragPointerId) return;
    const endedId = dragPointerId;
    dragPointerId = null;
    try {
      if (el.wormBoard.hasPointerCapture && el.wormBoard.hasPointerCapture(endedId)) {
        el.wormBoard.releasePointerCapture(endedId);
      }
    } catch (_) {
      // ignore
    }

    if (canceled) {
      // Clean abort without penalty
      activeChain = [];
      wormVariant = 'brand';
      setReadout('?');
      renderWorm();
      return;
    }

    const finishedChain = activeChain.slice();
    submitChain(finishedChain);
  }

  el.wormBoard.addEventListener('pointerdown', handlePointerDown);
  el.wormBoard.addEventListener('pointermove', handlePointerMove);
  el.wormBoard.addEventListener('pointerup', (e) => handlePointerEnd(e, false));
  el.wormBoard.addEventListener('pointercancel', (e) => handlePointerEnd(e, true));
  el.wormBoard.addEventListener('lostpointercapture', (e) => handlePointerEnd(e, true));

  window.addEventListener('resize', () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      cacheGeometry();
      renderWorm();
    });
  });

  /* ==========================================================================
     ROUND LIFECYCLE & TAULU MODE
     ========================================================================== */
  function startRound() {
    cancelTimers();
    endScreenCtrl.hide();

    const roundPuzzles = buildRound(config);
    turnMap = new Map(roundPuzzles.map(p => [p.key, p]));

    session = EskariScheduler.createSession({
      pool: roundPuzzles.map(p => p.key),
      roundLength: ROUND_LENGTH,
      preserveOrder: true,
      maxExtraTurns: config.playMode === 'teacher' ? 0 : 3,
      maxRequeuesPerKey: 2,
      sameGroup: (k1, k2) => {
        const p1 = turnMap.get(k1);
        const p2 = turnMap.get(k2);
        return Boolean(p1 && p2 && p1.target === p2.target);
      }
    });

    el.gameScreen.classList.toggle('mode-teacher', config.playMode === 'teacher');

    if (config.playMode === 'teacher') {
      el.nextBar.classList.add('hidden');
      el.teacherBar.classList.remove('hidden');
    } else {
      el.nextBar.classList.add('hidden');
      el.teacherBar.classList.add('hidden');
    }

    prepareTurn(false);
  }

  function prepareTurn(animate = true) {
    cancelTimers();
    dragPointerId = null;

    const item = session.current();
    if (!item) {
      finishRound();
      return;
    }

    const basePuzzle = turnMap.get(item.key);
    if (!basePuzzle) {
      finishRound();
      return;
    }

    // Expanding retrieval: regenerate a FRESH mini-grid for returning missed/assisted targets
    const puzzle = item.isReview
      ? generatePuzzle({
          target: basePuzzle.target,
          range: config.range,
          gridSize: config.gridSize,
          isWarmup: false
        })
      : basePuzzle;

    const apply = () => {
      currentPuzzle = puzzle;
      phase = 'answering';
      advanceGate.reset();
      activeChain = [];
      wormVariant = 'brand';
      hintStep = 0;
      hadMissThisTurn = false;
      missCountThisTurn = 0;
      singleTapStreak = 0;
      teacherSolvedOnce = false;
      kbFocusIdx = 0;

      renderProgress();
      el.stageCard.classList.remove('state-correct', 'state-teacher-focus', 'state-retry');

      el.targetNum.textContent = String(puzzle.target);
      el.targetBadge.setAttribute('aria-label', `Tavoitesumma ${puzzle.target}`);
      setReadout('?');
      el.chainSlot.setAttribute('aria-label', 'Tyhjä');

      renderGrid(puzzle);

      if (config.playMode === 'player') {
        el.nextBar.classList.add('hidden');
      } else {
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

  function revealForTeacher() {
    if (config.playMode !== 'teacher' || !currentPuzzle) return;
    if (phase !== 'answering' && phase !== 'verified') return;

    cancelTimers();
    if (!teacherSolvedOnce) {
      teacherSolvedOnce = true;
      session.record({ correct: true, assisted: false });
      renderProgress();
    }
    phase = 'verified';
    hintStep = 0;

    const solChain = chainFromPath(currentPuzzle.solutionPath);
    const solExpr = solChain.map(cell => cell.val).join(' + ');
    activeChain = solChain;
    wormVariant = 'teacher';

    el.stageCard.classList.remove('state-correct', 'state-retry');
    el.stageCard.classList.add('state-teacher-focus');
    setReadout(`${solExpr} = ${currentPuzzle.target}`, 'is-teacher');
    el.chainSlot.setAttribute('aria-label', `${solExpr} on ${currentPuzzle.target}`);
    renderWorm();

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
    cancelTimers();
    phase = 'idle';
    advanceGate.reset();
    endScreenCtrl.show();
  }

  EskariUI.bindFastTap(el.btnNext, nextTurn, { on: 'up', guard: () => advanceGate.ready() });
  EskariUI.bindFastTap(el.btnGmReveal, revealForTeacher);
  EskariUI.bindFastTap(el.btnGmNext, nextTurn, { on: 'up', guard: () => advanceGate.ready() });

  /* ==========================================================================
     KEYBOARD SUPPORT (Arrows move focus, Space toggle/extend/backtrack, Enter submit)
     ========================================================================== */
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

    if (!currentPuzzle) return;
    const n = currentPuzzle.n;
    const r = Math.floor(kbFocusIdx / n);
    const c = kbFocusIdx % n;

    if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      let nr = r;
      let nc = c;
      if (e.key === 'ArrowUp') nr = Math.max(0, r - 1);
      else if (e.key === 'ArrowDown') nr = Math.min(n - 1, r + 1);
      else if (e.key === 'ArrowLeft') nc = Math.max(0, c - 1);
      else if (e.key === 'ArrowRight') nc = Math.min(n - 1, c + 1);
      kbFocusIdx = nr * n + nc;
      syncCellClasses();
      const targetCell = cellEls[kbFocusIdx];
      if (targetCell && targetCell.focus) targetCell.focus();
      return;
    }

    if (e.code === 'Space' && canInteract()) {
      e.preventDefault();
      clearWrongFeedbackNow();
      el.stageCard.classList.remove('state-correct', 'state-teacher-focus');
      wormVariant = 'brand';

      const cell = { idx: kbFocusIdx, r, c, val: currentPuzzle.grid[r][c] };
      if (activeChain.length === 0) {
        activeChain = [cell];
      } else {
        const last = activeChain[activeChain.length - 1];
        if (cell.idx === last.idx) {
          activeChain.pop();
        } else if (activeChain.length >= 2 && cell.idx === activeChain[activeChain.length - 2].idx) {
          activeChain.pop();
        } else if (
          !activeChain.some(x => x.idx === cell.idx) &&
          Math.abs(cell.r - last.r) + Math.abs(cell.c - last.c) === 1
        ) {
          activeChain.push(cell);
        }
      }
      updateReadoutForChain(activeChain);
      renderWorm();
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (canInteract() && activeChain.length >= 2 && wormVariant === 'brand') {
        submitChain(activeChain.slice());
        return;
      }
      if (phase === 'verified' && advanceGate.ready()) {
        nextTurn();
        return;
      }
      if (config.playMode === 'teacher' && phase === 'answering') {
        revealForTeacher();
      }
    }
  });

  if (window.__ESKARI_HOOKS) {
    window.__ESKARI_HOOKS[GAME_ID] = {
      buildRound,
      generatePuzzle,
      validatePath,
      getAdjacentPairMatchRatio
    };
  }

  startRound();
})();
