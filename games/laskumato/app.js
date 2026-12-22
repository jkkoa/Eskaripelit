/* Laskumato — 6×6 Center-Target (2×2) Multi-Solution Loop Grid
 * Strictly silent Math game (zero shared/audio.js).
 * Direct launch from Hub config, 4 grids per round × 4 disjoint solutions per grid
 * (+ up to 2 expanding-retrieval review grids regenerating fresh layouts for missed/assisted targets).
 * Clean worksheet-style colored-pencil rounded loops (Sage, Sky, Lavender, Berry — zero ochre look-alike,
 * zero worm body/eyes/antennae/faces), 4-way orthogonal drag with cached inner hit radius (0.44 * tileSize),
 * drag-back undo, zero-penalty single-tile tap forgiveness, honest no-live-sum equation strip,
 * dynamic remaining-path 3-step calm ochre scaffolding (Miss 3 locks only that single solution),
 * Taulu live multi-student circling + reveal-one-at-a-time Näytä flow,
 * muted ⌂ exit modal, static star-holding T-Rex End screen.
 */
(() => {
  const { EskariUI, EskariScheduler } = window;
  const GAME_ID = 'laskumato';
  EskariUI.setLastGameId(GAME_ID);

  const GRID_N = 6;
  const CENTER_CELLS = [
    [2, 2], [2, 3],
    [3, 2], [3, 3]
  ];
  const SOLUTIONS_PER_GRID = 4;
  const ROUND_LENGTH = 4;
  const HIT_HALF_BOX = 0.46; // nearly the whole tile, minus a sliver so a clean diagonal never grabs a corner
  const DRAG_SAMPLE_PX = 8;
  const MAX_PAIR_MATCH_RATIO = 0.60;
  const WRONG_CLEAR_MS = 900;
  const DRAG_CUE_MS = 850;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const LOOP_PALETTES = ['crayon-sage', 'crayon-sky', 'crayon-lavender', 'crayon-berry'];

  const saved = EskariUI.getGameConfig(GAME_ID);
  const config = {
    range: saved.range === '1-10' || saved.range === '1-20' ? saved.range : '1-5',
    playMode: saved.playMode === 'teacher' ? 'teacher' : 'player'
  };

  const el = {
    gameScreen: document.getElementById('game-screen'),
    progressDots: document.getElementById('progress-dots'),
    btnExit: document.getElementById('btn-exit'),

    stageCard: document.getElementById('stage-card'),
    turnContent: document.getElementById('turn-content'),
    solutionsStrip: document.getElementById('solutions-strip'),

    matoBoard: document.getElementById('mato-board'),
    loopSvg: document.getElementById('loop-svg'),
    matoGrid: document.getElementById('mato-grid'),
    hintSvg: document.getElementById('hint-svg'),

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
     PURE ENGINE, 4-SOLUTION PLANTER, DFS SOLVER & STRATIFIED ROUND GENERATOR
     (Exported on window.__ESKARI_HOOKS['laskumato'])
     ========================================================================== */
  const DIRS = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1]
  ];

  // Exact 32-cell Hamiltonian cycle over all outer tiles of a 6×6 grid (avoiding 2×2 center {2,3}×{2,3})
  const OUTER_CYCLE = [
    [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5],
    [1, 5], [2, 5], [3, 5], [4, 5], [5, 5],
    [5, 4], [4, 4], [3, 4], [2, 4], [1, 4],
    [1, 3], [1, 2], [1, 1],
    [2, 1], [3, 1], [4, 1],
    [4, 2], [4, 3], [5, 3], [5, 2], [5, 1], [5, 0],
    [4, 0], [3, 0], [2, 0], [1, 0]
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

  function isCenter(r, c) {
    return (r === 2 || r === 3) && (c === 2 || c === 3);
  }

  function cellKey(r, c) {
    return `${r},${c}`;
  }

  function normalizeStep(step) {
    if (!step || typeof step !== 'object') return null;
    const r = Number.isInteger(step.r) ? step.r : step.row;
    const c = Number.isInteger(step.c) ? step.c : step.col;
    if (!Number.isInteger(r) || !Number.isInteger(c)) return null;
    return { r, c };
  }

  function isCellLocked(lockedSet, r, c, n) {
    if (!lockedSet || lockedSet.size === 0) return false;
    return lockedSet.has(cellKey(r, c)) || lockedSet.has(r * n + c);
  }

  function validatePath(grid, path, target, lockedSet = null) {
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
      if (n === GRID_N && isCenter(step.r, step.c)) {
        return { valid: false, reason: 'center-cell', sum, values };
      }
      const key = cellKey(step.r, step.c);
      if (seen.has(key)) {
        return { valid: false, reason: 'self-intersection', sum, values };
      }
      if (isCellLocked(lockedSet, step.r, step.c, n)) {
        return { valid: false, reason: 'locked-cell', sum, values };
      }
      if (prev) {
        const dist = Math.abs(step.r - prev.r) + Math.abs(step.c - prev.c);
        if (dist !== 1) {
          return { valid: false, reason: 'not-orthogonal', sum, values };
        }
      }
      const val = grid[step.r][step.c];
      if (val === null || val === undefined) {
        return { valid: false, reason: 'center-cell', sum, values };
      }
      if (!Number.isInteger(val) || val <= 0) {
        return { valid: false, reason: 'invalid-value', sum, values };
      }
      seen.add(key);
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
        const v = grid[r][c];
        if (!Number.isInteger(v)) continue;
        if (c + 1 < n && Number.isInteger(grid[r][c + 1])) {
          total += 1;
          if (v + grid[r][c + 1] === target) matches += 1;
        }
        if (r + 1 < n && Number.isInteger(grid[r + 1][c])) {
          total += 1;
          if (v + grid[r + 1][c] === target) matches += 1;
        }
      }
    }
    return total > 0 ? matches / total : 0;
  }

  function findValidPath(grid, target, lockedKeys = new Set(), maxLen = 6) {
    if (!Array.isArray(grid) || grid.length === 0) return null;
    const n = grid.length;
    let maxCellVal = 0;
    const starts = [];

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (n === GRID_N && isCenter(r, c)) continue;
        const val = grid[r][c];
        if (!Number.isInteger(val) || val <= 0) continue;
        if (isCellLocked(lockedKeys, r, c, n)) continue;
        if (val > maxCellVal) maxCellVal = val;
        if (val < target) starts.push({ r, c, val });
      }
    }
    if (starts.length < 2 || maxCellVal === 0) return null;

    const used = Array.from({ length: n }, () => new Array(n).fill(false));
    const path = [];

    function dfs(r, c, sum, targetLen) {
      const depth = path.length;
      if (depth === targetLen) {
        return sum === target;
      }
      const rem = targetLen - depth;
      if (sum + rem > target) return false;
      if (sum + rem * maxCellVal < target) return false;

      for (const [dr, dc] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
        if (used[nr][nc]) continue;
        if (n === GRID_N && isCenter(nr, nc)) continue;
        if (isCellLocked(lockedKeys, nr, nc, n)) continue;
        const nv = grid[nr][nc];
        if (!Number.isInteger(nv) || nv <= 0) continue;
        const nextSum = sum + nv;
        if (nextSum > target) continue;
        if (depth + 1 < targetLen && nextSum === target) continue;

        used[nr][nc] = true;
        path.push({ r: nr, c: nc });
        if (dfs(nr, nc, nextSum, targetLen)) return true;
        path.pop();
        used[nr][nc] = false;
      }
      return false;
    }

    const capLen = Math.min(maxLen, starts.length);
    for (let targetLen = 2; targetLen <= capLen; targetLen++) {
      if (targetLen * maxCellVal < target) continue;
      if (targetLen > target) break;
      for (const s of starts) {
        used[s.r][s.c] = true;
        path.push({ r: s.r, c: s.c });
        if (dfs(s.r, s.c, s.val, targetLen)) {
          return path.slice();
        }
        path.pop();
        used[s.r][s.c] = false;
      }
    }
    return null;
  }

  function sampleDisjointPaths(lengths) {
    // Fast random-walk placement for 4 pairwise-disjoint paths avoiding 2×2 center {2,3}×{2,3}
    for (let attempt = 0; attempt < 40; attempt++) {
      const used = new Set(CENTER_CELLS.map(([r, c]) => cellKey(r, c)));
      const paths = [];
      let allOk = true;

      for (const len of lengths) {
        const available = [];
        for (let r = 0; r < GRID_N; r++) {
          for (let c = 0; c < GRID_N; c++) {
            if (!used.has(cellKey(r, c))) available.push({ r, c });
          }
        }
        if (available.length < len) {
          allOk = false;
          break;
        }

        let placed = null;
        for (let walkTry = 0; walkTry < 18; walkTry++) {
          const start = pickOne(available);
          const path = [start];
          const localUsed = new Set([cellKey(start.r, start.c)]);

          while (path.length < len) {
            const curr = path[path.length - 1];
            const neighbors = [];
            for (const [dr, dc] of DIRS) {
              const nr = curr.r + dr;
              const nc = curr.c + dc;
              if (nr < 0 || nr >= GRID_N || nc < 0 || nc >= GRID_N) continue;
              const k = cellKey(nr, nc);
              if (!used.has(k) && !localUsed.has(k)) {
                neighbors.push({ r: nr, c: nc });
              }
            }
            if (neighbors.length === 0) break;
            const next = pickOne(neighbors);
            path.push(next);
            localUsed.add(cellKey(next.r, next.c));
          }

          if (path.length === len) {
            placed = path;
            break;
          }
        }

        if (!placed) {
          allOk = false;
          break;
        }
        paths.push(placed);
        for (const step of placed) used.add(cellKey(step.r, step.c));
      }

      if (allOk && paths.length === lengths.length) {
        return paths;
      }
    }

    // Deterministic guaranteed fallback using the 32-cell Hamiltonian cycle around {2,3}×{2,3}
    const offset = randInt(0, OUTER_CYCLE.length - 1);
    const totalUsed = lengths.reduce((a, b) => a + b, 0);
    const slack = OUTER_CYCLE.length - totalUsed;
    const paths = [];
    let cursor = offset;

    for (let i = 0; i < lengths.length; i++) {
      const len = lengths[i];
      const seg = [];
      for (let j = 0; j < len; j++) {
        const [r, c] = OUTER_CYCLE[(cursor + j) % OUTER_CYCLE.length];
        seg.push({ r, c });
      }
      paths.push(seg);
      const gap = i < Math.min(slack, lengths.length) ? 1 : 0;
      cursor += len + gap;
    }
    return paths;
  }

  function partitionTarget(target, length, maxTile) {
    const cap = Math.min(9, maxTile, target - 1);
    if (target < length || target > length * cap) return null;

    for (let attempt = 0; attempt < 60; attempt++) {
      const parts = [];
      let rem = target;
      let ok = true;
      for (let i = 0; i < length; i++) {
        const left = length - 1 - i;
        const lo = Math.max(1, rem - left * cap);
        const hi = Math.min(cap, rem - left);
        if (lo > hi) {
          ok = false;
          break;
        }
        const v = randInt(lo, hi);
        parts.push(v);
        rem -= v;
      }
      if (ok && rem === 0) return shuffle(parts);
    }

    const base = Math.floor(target / length);
    const extra = target % length;
    const out = [];
    for (let i = 0; i < length; i++) out.push(base + (i < extra ? 1 : 0));
    if (out.every(v => v >= 1 && v <= cap)) return shuffle(out);
    return null;
  }

  function partitionSignature(parts) {
    return parts.slice().sort((a, b) => a - b).join(',');
  }

  function sampleDistinctPartitions(target, lengths, maxTile) {
    const usedSigs = new Set();
    const result = [];
    for (const len of lengths) {
      let chosen = null;
      for (let t = 0; t < 15; t++) {
        const cand = partitionTarget(target, len, maxTile);
        if (!cand) continue;
        if (!chosen) chosen = cand;
        const sig = partitionSignature(cand);
        if (!usedSigs.has(sig)) {
          chosen = cand;
          usedSigs.add(sig);
          break;
        }
      }
      if (!chosen) return null;
      result.push(chosen);
    }
    return result;
  }

  function choosePlantedLengths(target, range, isWarmup) {
    if (range === '1-5') {
      if (target === 3) {
        return isWarmup
          ? shuffle([2, 2, 2, 3])
          : shuffle(Math.random() < 0.5 ? [2, 2, 3, 3] : [2, 3, 3, 3]);
      }
      if (target === 4) {
        return isWarmup
          ? shuffle([2, 2, 3, 4])
          : shuffle(Math.random() < 0.55 ? [2, 2, 3, 4] : [2, 3, 3, 4]);
      }
      // target === 5
      if (isWarmup) return shuffle([2, 2, 3, 4]);
      const roll = Math.random();
      if (roll < 0.28) return shuffle([2, 3, 3, 5]);
      if (roll < 0.68) return shuffle([2, 2, 3, 4]);
      return shuffle([2, 3, 4, 4]);
    }

    if (range === '1-10') {
      if (isWarmup) return shuffle([2, 2, 3, 4]);
      const roll = Math.random();
      if (target >= 7) {
        if (roll < 0.30) return shuffle([2, 3, 4, 5]);
        if (roll < 0.65) return shuffle([2, 3, 3, 4]);
        return shuffle([2, 2, 3, 4]);
      }
      if (roll < 0.25) return shuffle([2, 3, 3, 5]);
      if (roll < 0.65) return shuffle([2, 2, 3, 4]);
      return shuffle([2, 3, 4, 4]);
    }

    // 1-20
    if (target >= 19) {
      return Math.random() < 0.40 ? shuffle([3, 3, 4, 5]) : shuffle([3, 3, 4, 4]);
    }
    if (isWarmup) return shuffle([2, 2, 3, 4]);
    const roll = Math.random();
    if (roll < 0.35) return shuffle([2, 3, 4, 5]);
    if (roll < 0.70) return shuffle([2, 3, 3, 4]);
    return shuffle([2, 3, 4, 4]);
  }

  function buildFillDomain(target, range) {
    const domain = [];
    const maxVal = range === '1-5' ? 4 : 9;
    for (let v = 1; v <= maxVal; v++) {
      if (v !== target) domain.push(v);
    }
    return domain;
  }

  function countNeighborMatches(grid, r, c, val, target) {
    let matches = 0;
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= GRID_N || nc < 0 || nc >= GRID_N) continue;
      const nv = grid[nr][nc];
      if (Number.isInteger(nv) && nv + val === target) matches += 1;
    }
    return matches;
  }

  function fillUnplantedCells(grid, plantedSet, target, range, domain, strictMinimize) {
    const coords = [];
    for (let r = 0; r < GRID_N; r++) {
      for (let c = 0; c < GRID_N; c++) {
        if (isCenter(r, c) || plantedSet.has(cellKey(r, c))) continue;
        coords.push({ r, c });
      }
    }
    for (const { r, c } of shuffle(coords)) {
      if (!strictMinimize) {
        let val;
        if (range === '1-10' && target < 9 && Math.random() < 0.14) {
          const above = domain.filter(v => v > target);
          val = above.length > 0 ? pickOne(above) : pickOne(domain);
        } else {
          val = pickOne(domain);
        }
        if (Math.random() < 0.88 && countNeighborMatches(grid, r, c, val, target) > 0) {
          const clean = domain.filter(d => countNeighborMatches(grid, r, c, d, target) === 0);
          if (clean.length > 0) val = pickOne(clean);
        }
        grid[r][c] = val;
      } else {
        let bestMatches = Infinity;
        let bestVals = [];
        for (const d of domain) {
          const m = countNeighborMatches(grid, r, c, d, target);
          if (m < bestMatches) {
            bestMatches = m;
            bestVals = [d];
          } else if (m === bestMatches) {
            bestVals.push(d);
          }
        }
        grid[r][c] = pickOne(bestVals);
      }
    }
  }

  function clearCenterCells(grid) {
    for (const [r, c] of CENTER_CELLS) {
      grid[r][c] = null;
    }
  }

  function verifyDisjointSolutionSet(grid, paths, target) {
    if (!Array.isArray(paths) || paths.length !== SOLUTIONS_PER_GRID) return false;
    const seen = new Set();
    for (const path of paths) {
      if (!validatePath(grid, path, target, seen).valid) return false;
      for (const step of path) seen.add(cellKey(step.r, step.c));
    }
    return true;
  }

  let puzzleNonce = 0;

  function generatePuzzle({
    target,
    range = '1-5',
    isWarmup = false,
    turnIdx = 0
  } = {}) {
    const normRange = range === '1-10' || range === '1-20' ? range : '1-5';
    const maxTile = normRange === '1-5' ? 4 : 9;
    const reqLengths = choosePlantedLengths(target, normRange, isWarmup);
    const domain = buildFillDomain(target, normRange);

    let bestCandidate = null;
    let bestRatio = Infinity;

    for (let attempt = 0; attempt < 90; attempt++) {
      const paths = sampleDisjointPaths(reqLengths);
      const partsList = sampleDistinctPartitions(target, reqLengths, maxTile);
      if (!paths || !partsList) continue;

      const grid = Array.from({ length: GRID_N }, () => new Array(GRID_N).fill(0));
      clearCenterCells(grid);
      const plantedSet = new Set();

      for (let i = 0; i < paths.length; i++) {
        const path = paths[i];
        const parts = partsList[i];
        for (let j = 0; j < path.length; j++) {
          const step = path[j];
          grid[step.r][step.c] = parts[j];
          plantedSet.add(cellKey(step.r, step.c));
        }
      }

      fillUnplantedCells(grid, plantedSet, target, normRange, domain, attempt >= 35);
      if (!verifyDisjointSolutionSet(grid, paths, target)) continue;

      const ratio = getAdjacentPairMatchRatio(grid, target);
      if (ratio < bestRatio) {
        bestRatio = ratio;
        bestCandidate = { grid, solutionPaths: paths, solutionValuesList: partsList };
      }
      if (ratio <= MAX_PAIR_MATCH_RATIO) {
        puzzleNonce += 1;
        return {
          key: `t${turnIdx}-v${target}-${normRange}-${puzzleNonce}`,
          target,
          range: normRange,
          n: GRID_N,
          isWarmup,
          grid,
          solutionPaths: paths,
          solutionPath: paths[0],
          solutionValuesList: partsList,
          solutionsRequired: SOLUTIONS_PER_GRID
        };
      }
    }

    if (bestCandidate) {
      puzzleNonce += 1;
      return {
        key: `t${turnIdx}-v${target}-${normRange}-${puzzleNonce}`,
        target,
        range: normRange,
        n: GRID_N,
        isWarmup,
        grid: bestCandidate.grid,
        solutionPaths: bestCandidate.solutionPaths,
        solutionPath: bestCandidate.solutionPaths[0],
        solutionValuesList: bestCandidate.solutionValuesList,
        solutionsRequired: SOLUTIONS_PER_GRID
      };
    }

    // Guaranteed valid fallback using Hamiltonian cycle + lowest-conflict fill
    const fallbackPaths = [];
    let cursor = 0;
    for (let i = 0; i < reqLengths.length; i++) {
      const seg = [];
      for (let j = 0; j < reqLengths[i]; j++) {
        const [r, c] = OUTER_CYCLE[(cursor + j) % OUTER_CYCLE.length];
        seg.push({ r, c });
      }
      fallbackPaths.push(seg);
      cursor += reqLengths[i] + 1;
    }
    const partsList = sampleDistinctPartitions(target, reqLengths, maxTile)
      || reqLengths.map(l => partitionTarget(target, l, maxTile));
    const grid = Array.from({ length: GRID_N }, () => new Array(GRID_N).fill(0));
    clearCenterCells(grid);
    const plantedSet = new Set();
    for (let i = 0; i < fallbackPaths.length; i++) {
      fallbackPaths[i].forEach((step, j) => {
        grid[step.r][step.c] = partsList[i][j];
        plantedSet.add(cellKey(step.r, step.c));
      });
    }
    fillUnplantedCells(grid, plantedSet, target, normRange, domain, true);
    puzzleNonce += 1;
    return {
      key: `t${turnIdx}-v${target}-${normRange}-${puzzleNonce}`,
      target,
      range: normRange,
      n: GRID_N,
      isWarmup,
      grid,
      solutionPaths: fallbackPaths,
      solutionPath: fallbackPaths[0],
      solutionValuesList: partsList,
      solutionsRequired: SOLUTIONS_PER_GRID
    };
  }

  function arrangeNoAdjacentDuplicates(warmupTarget, coreTargets) {
    for (let attempt = 0; attempt < 80; attempt++) {
      const cand = [warmupTarget, ...shuffle(coreTargets)];
      let ok = true;
      for (let i = 1; i < cand.length; i++) {
        if (cand[i] === cand[i - 1]) {
          ok = false;
          break;
        }
      }
      if (ok) return cand;
    }
    return [warmupTarget, ...coreTargets];
  }

  function buildTargetSequence(range) {
    if (range === '1-5') {
      const warmup = pickOne([3, 4]);
      const extra = pickOne([4, 5]);
      const core = [3, 4, 5, extra];
      core.splice(core.indexOf(warmup), 1);
      return arrangeNoAdjacentDuplicates(warmup, core);
    }

    if (range === '1-10') {
      const warmup = pickOne([5, 6, 7]);
      const restPool = shuffle([5, 6, 7, 8, 9].filter(v => v !== warmup));
      return arrangeNoAdjacentDuplicates(warmup, [10, restPool[0], restPool[1]]);
    }

    const warmup = pickOne([11, 12, 13, 14]);
    const restPool = shuffle([11, 12, 13, 14, 16, 17, 18, 19].filter(v => v !== warmup));
    return arrangeNoAdjacentDuplicates(warmup, [15, 20, restPool[0]]);
  }

  function buildRound(opts = config) {
    const range = opts.range === '1-10' || opts.range === '1-20' ? opts.range : '1-5';
    const targets = buildTargetSequence(range);
    return targets.map((target, idx) =>
      generatePuzzle({
        target,
        range,
        isWarmup: idx === 0,
        turnIdx: idx
      })
    );
  }

  /* ==========================================================================
     RUNTIME STATE, CLEAN LOOP RENDERING & CACHED 4-WAY TOUCH DRAG
     ========================================================================== */
  const advanceGate = EskariUI.createAdvanceGate(450);
  let session = null;
  let turnMap = new Map();
  let phase = 'idle'; // 'idle' | 'answering' | 'retry' | 'verified'
  let currentPuzzle = null;
  let cellEls = []; // Length 36 (null at the 4 center cells {2,3}×{2,3})
  let cachedCells = []; // Length 36 [{ idx, r, c, cx, cy, size, val, isCenter }]
  let foundSolutions = []; // Array<{ path, indices, values, expr, paletteClass, variant }>
  let lockedCellIndices = new Set();
  let activeChain = []; // Array<{ idx, r, c, val }>
  let activeVariant = 'brand'; // 'brand' | 'wrong'
  let wrongFeedback = null; // { expr, sum } | null
  let lastReadout = null; // { text, paletteClass } | null
  let prevFoundCount = 0;
  let activeHintPath = null;
  let hintStep = 0; // 0 | 1 | 2
  let missCountForCurrent = 0;
  let totalMissesThisGrid = 0;
  let hadAssistedThisGrid = false;
  let singleTapStreak = 0;
  let gridComplete = false;
  let teacherRecordedThisGrid = false;
  let boardRectCache = null;
  let lastDragPoint = null;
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

  function getLockedKeySet() {
    const keys = new Set();
    for (const idx of lockedCellIndices) {
      const r = Math.floor(idx / GRID_N);
      const c = idx % GRID_N;
      keys.add(cellKey(r, c));
    }
    return keys;
  }

  function getCellEl(r, c) {
    if (r < 0 || r >= GRID_N || c < 0 || c >= GRID_N || isCenter(r, c)) return null;
    return cellEls[r * GRID_N + c] || null;
  }

  function cacheGeometry() {
    if (!currentPuzzle) {
      cachedCells = [];
      return;
    }
    const boardRect = el.matoBoard.getBoundingClientRect();
    if (boardRect.width === 0 || boardRect.height === 0) {
      cachedCells = [];
      return;
    }
    boardRectCache = boardRect;
    el.loopSvg.setAttribute('viewBox', `0 0 ${boardRect.width} ${boardRect.height}`);
    el.hintSvg.setAttribute('viewBox', `0 0 ${boardRect.width} ${boardRect.height}`);

    cachedCells = new Array(GRID_N * GRID_N);
    for (let idx = 0; idx < GRID_N * GRID_N; idx++) {
      const r = Math.floor(idx / GRID_N);
      const c = idx % GRID_N;
      const node = cellEls[idx];
      if (isCenter(r, c) || !node) {
        cachedCells[idx] = { idx, r, c, isCenter: true, val: null };
        continue;
      }
      const rect = node.getBoundingClientRect();
      cachedCells[idx] = {
        idx,
        r,
        c,
        isCenter: false,
        val: currentPuzzle.grid[r][c],
        cx: rect.left - boardRect.left + rect.width / 2,
        cy: rect.top - boardRect.top + rect.height / 2,
        left: rect.left - boardRect.left,
        top: rect.top - boardRect.top,
        right: rect.right - boardRect.left,
        bottom: rect.bottom - boardRect.top,
        size: Math.min(rect.width, rect.height)
      };
    }
  }

  function getCachedCell(r, c) {
    if (r < 0 || r >= GRID_N || c < 0 || c >= GRID_N || isCenter(r, c)) return null;
    const cell = cachedCells[r * GRID_N + c];
    return cell && !cell.isCenter ? cell : null;
  }

  function pickRemainingHintPath() {
    if (!currentPuzzle) return null;
    const lockedKeys = getLockedKeySet();

    // Prefer an untouched planted path (shortest first for friendliest scaffolding)
    const planted = currentPuzzle.solutionPaths
      .filter(p => validatePath(currentPuzzle.grid, p, currentPuzzle.target, lockedKeys).valid)
      .sort((a, b) => a.length - b.length);
    if (planted.length > 0) return planted[0];

    return findValidPath(currentPuzzle.grid, currentPuzzle.target, lockedKeys);
  }

  function buildPathD(points) {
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

  function drawLoopPath(pts, stateClass) {
    if (!pts || pts.length === 0) return;
    const size = pts[0].size || 68;
    const d = buildPathD(pts);
    const outerW = size * 0.88;
    const innerW = size * 0.78;
    const group = svgEl('g', { class: `loop-state--${stateClass}` });

    group.appendChild(svgEl('path', {
      d,
      class: 'loop-shadow',
      'stroke-width': outerW.toFixed(1),
      transform: 'translate(2 3)'
    }));
    group.appendChild(svgEl('path', {
      d,
      class: 'loop-outline',
      'stroke-width': outerW.toFixed(1)
    }));
    group.appendChild(svgEl('path', {
      d,
      class: 'loop-fill',
      'stroke-width': innerW.toFixed(1)
    }));

    el.loopSvg.appendChild(group);
  }

  function renderSolutionsStrip() {
    if (!currentPuzzle) {
      el.solutionsStrip.replaceChildren();
      return;
    }
    const target = currentPuzzle.target;
    const frag = document.createDocumentFragment();
    const slotCount = gridComplete ? foundSolutions.length : SOLUTIONS_PER_GRID;

    const dotsWrap = document.createElement('div');
    dotsWrap.className = 'sol-dots';
    dotsWrap.setAttribute('role', 'group');
    dotsWrap.setAttribute('aria-label', `Löydetyt laskut: ${foundSolutions.length} / ${slotCount}`);

    for (let i = 0; i < slotCount; i++) {
      const dot = document.createElement('span');
      dot.className = 'sol-dot';
      if (i < foundSolutions.length) {
        const sol = foundSolutions[i];
        dot.classList.add('is-filled', `is-${sol.paletteClass}`);
        if (i >= prevFoundCount) {
          dot.classList.add('is-just-found');
        }
      }
      dotsWrap.appendChild(dot);
    }
    prevFoundCount = foundSolutions.length;
    frag.appendChild(dotsWrap);

    const readout = document.createElement('span');
    readout.className = 'sol-readout';
    if (wrongFeedback) {
      readout.classList.add('is-wrong');
      readout.textContent = `${wrongFeedback.expr} = ${wrongFeedback.sum}`;
      readout.setAttribute('aria-label', `${wrongFeedback.expr} on ${wrongFeedback.sum}`);
    } else if (activeChain.length > 0 && activeVariant === 'brand') {
      // Locked pedagogy guardrail: NEVER show a live running sum or '=' while dragging!
      const addends = activeChain.map(cell => cell.val).join(' + ');
      readout.classList.add('is-dragging');
      readout.textContent = addends;
      readout.setAttribute('aria-label', addends);
    } else if (lastReadout) {
      readout.classList.add(`is-${lastReadout.paletteClass}`);
      readout.textContent = lastReadout.text;
      readout.setAttribute('aria-label', `${lastReadout.text.replace(' = ', ' on ')}`);
    } else {
      readout.classList.add('is-empty');
      readout.setAttribute('aria-hidden', 'true');
      readout.textContent = '';
    }
    frag.appendChild(readout);

    el.solutionsStrip.replaceChildren(frag);
  }

  function syncCellClasses() {
    const activeSet = new Set(activeChain.map(cell => cell.idx));
    const lockedStyleByIdx = new Map();
    for (const sol of foundSolutions) {
      for (const idx of sol.indices) lockedStyleByIdx.set(idx, sol.paletteClass);
    }

    const hintPath = activeHintPath || [];
    const hintStartIdx = (hintStep >= 1 && hintPath[0])
      ? hintPath[0].r * GRID_N + hintPath[0].c
      : -1;
    const hintStepIdx = (hintStep >= 2 && hintPath.length >= 3 && hintPath[1])
      ? hintPath[1].r * GRID_N + hintPath[1].c
      : -1;

    for (let i = 0; i < cellEls.length; i++) {
      const node = cellEls[i];
      if (!node) continue;
      const lockedStyle = lockedStyleByIdx.get(i) || '';
      const inActive = activeSet.has(i);
      const isLocked = Boolean(lockedStyle);
      const inLoop = isLocked || inActive;

      node.className = 'grid-cell';
      if (inLoop) node.classList.add('is-in-loop');

      if (isLocked) {
        node.classList.add('is-locked', `is-${lockedStyle}`);
      } else if (inActive) {
        node.classList.add(activeVariant === 'wrong' ? 'is-wrong' : 'is-dragging');
      } else if (!gridComplete && hintStep >= 1 && i === hintStartIdx) {
        node.classList.add('is-hint-start');
      } else if (!gridComplete && hintStep >= 2 && i === hintStepIdx) {
        node.classList.add('is-hint-step');
      }

      node.setAttribute('aria-selected', inLoop ? 'true' : 'false');
      node.setAttribute('aria-disabled', isLocked ? 'true' : 'false');
      node.setAttribute('tabindex', i === kbFocusIdx ? '0' : '-1');
    }
  }

  function renderLoops() {
    el.loopSvg.replaceChildren();
    el.hintSvg.replaceChildren();
    syncCellClasses();

    if (!currentPuzzle) return;
    if (cachedCells.length === 0) cacheGeometry();
    if (cachedCells.length === 0) return;

    // Locked solutions drawn first underneath any active drag
    for (const sol of foundSolutions) {
      const pts = sol.indices.map(idx => cachedCells[idx]).filter(c => c && !c.isCenter);
      drawLoopPath(pts, sol.paletteClass);
    }

    // Active drag / wrong attempt loop on top
    if (activeChain.length > 0) {
      const pts = activeChain.map(cell => cachedCells[cell.idx]).filter(c => c && !c.isCenter);
      drawLoopPath(pts, activeVariant === 'wrong' ? 'wrong' : 'brand');
    }

    // Miss 2 calm dashed ochre directional cue (activeHintPath[0] -> activeHintPath[1])
    if (
      !gridComplete
      && hintStep >= 2
      && activeVariant === 'brand'
      && activeChain.length === 0
      && activeHintPath
      && activeHintPath.length >= 2
    ) {
      const p0 = getCachedCell(activeHintPath[0].r, activeHintPath[0].c);
      const p1 = getCachedCell(activeHintPath[1].r, activeHintPath[1].c);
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

        el.hintSvg.appendChild(svgEl('line', {
          x1: sx.toFixed(1),
          y1: sy.toFixed(1),
          x2: ex.toFixed(1),
          y2: ey.toFixed(1),
          class: 'loop-hint-arrow'
        }));

        const headLen = Math.max(8, p0.size * 0.14);
        const px = -uy;
        const py = ux;
        const ax1 = ex - ux * headLen + px * (headLen * 0.62);
        const ay1 = ey - uy * headLen + py * (headLen * 0.62);
        const ax2 = ex - ux * headLen - px * (headLen * 0.62);
        const ay2 = ey - uy * headLen - py * (headLen * 0.62);
        el.hintSvg.appendChild(svgEl('path', {
          d: `M ${ax1.toFixed(1)} ${ay1.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)} L ${ax2.toFixed(1)} ${ay2.toFixed(1)}`,
          class: 'loop-hint-head'
        }));
      }
    }
  }

  function renderGrid(puzzle) {
    const frag = document.createDocumentFragment();
    cellEls = new Array(GRID_N * GRID_N).fill(null);

    // 2×2 center target block positioned at grid-column: 3 / 5; grid-row: 3 / 5;
    const targetWrap = document.createElement('div');
    targetWrap.className = 'grid-target-cell';
    targetWrap.setAttribute('role', 'gridcell');
    targetWrap.setAttribute('aria-label', `Tavoitesumma ${puzzle.target}`);
    const targetBox = document.createElement('div');
    targetBox.className = 'grid-target-box';
    const targetNum = document.createElement('span');
    targetNum.className = 'grid-target-num';
    targetNum.textContent = String(puzzle.target);
    targetBox.appendChild(targetNum);
    targetWrap.appendChild(targetBox);
    frag.appendChild(targetWrap);

    for (let r = 0; r < GRID_N; r++) {
      for (let c = 0; c < GRID_N; c++) {
        if (isCenter(r, c)) continue;
        const idx = r * GRID_N + c;
        const val = puzzle.grid[r][c];
        const cell = document.createElement('div');
        cell.className = 'grid-cell';
        cell.style.gridRow = String(r + 1);
        cell.style.gridColumn = String(c + 1);
        cell.setAttribute('role', 'gridcell');
        cell.setAttribute('aria-label', String(val));
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);
        cell.dataset.idx = String(idx);
        cell.dataset.val = String(val);
        cell.textContent = String(val);
        frag.appendChild(cell);
        cellEls[idx] = cell;
      }
    }

    el.matoGrid.replaceChildren(frag);
    requestAnimationFrame(() => {
      cacheGeometry();
      renderLoops();
    });
  }

  /* ==========================================================================
     DRAG INTERACTION (CACHED TILE BOXES + INTERPOLATED FINGER PATH)
     ========================================================================== */
  function canInteract() {
    if (!currentPuzzle || !EskariUI.isStageLive()) return false;
    if (!el.exitModal.classList.contains('hidden')) return false;
    if (!el.endScreen.classList.contains('hidden')) return false;
    if (gridComplete) return false;
    return phase === 'answering' || phase === 'retry';
  }

  function isCellSelectable(cell) {
    if (!cell || cell.isCenter) return false;
    if (lockedCellIndices.has(cell.idx)) return false;
    return true;
  }

  function hitTestInitialCell(x, y) {
    for (const cell of cachedCells) {
      if (!isCellSelectable(cell)) continue;
      if (x >= cell.left && x <= cell.right && y >= cell.top && y <= cell.bottom) {
        return cell;
      }
    }
    return null;
  }

  function hitTestDragCell(x, y) {
    for (const cell of cachedCells) {
      if (!isCellSelectable(cell)) continue;
      const half = cell.size * HIT_HALF_BOX;
      if (Math.abs(x - cell.cx) <= half && Math.abs(y - cell.cy) <= half) return cell;
    }
    return null;
  }

  function clearWrongFeedbackNow() {
    if (wrongClearTimer !== null) {
      clearTimeout(wrongClearTimer);
      wrongClearTimer = null;
    }
    if (activeVariant === 'wrong') {
      activeChain = [];
      activeVariant = 'brand';
      wrongFeedback = null;
      el.stageCard.classList.remove('state-retry');
      renderSolutionsStrip();
      renderLoops();
    }
  }

  function triggerDragCue(originCell) {
    if (!currentPuzzle || !originCell) return;
    if (dragCueTimer !== null) clearTimeout(dragCueTimer);
    for (const node of cellEls) {
      if (node) node.classList.remove('is-drag-cue');
    }
    for (const [dr, dc] of DIRS) {
      const nr = originCell.r + dr;
      const nc = originCell.c + dc;
      if (nr < 0 || nr >= GRID_N || nc < 0 || nc >= GRID_N) continue;
      if (isCenter(nr, nc)) continue;
      const nIdx = nr * GRID_N + nc;
      if (lockedCellIndices.has(nIdx)) continue;
      const neighbor = getCellEl(nr, nc);
      if (neighbor) neighbor.classList.add('is-drag-cue');
    }
    dragCueTimer = setTimeout(() => {
      dragCueTimer = null;
      for (const node of cellEls) {
        if (node) node.classList.remove('is-drag-cue');
      }
    }, DRAG_CUE_MS);
  }

  function lockSolution(path, variant) {
    const indices = path.map(step => step.r * GRID_N + step.c);
    const values = path.map(step => currentPuzzle.grid[step.r][step.c]);
    const expr = values.join(' + ');
    let paletteClass;
    if (variant === 'assisted') paletteClass = 'assisted';
    else if (variant === 'teacher') paletteClass = 'teacher';
    else paletteClass = LOOP_PALETTES[foundSolutions.length % LOOP_PALETTES.length];

    foundSolutions.push({ path, indices, values, expr, paletteClass, variant });
    lastReadout = { text: `${expr} = ${currentPuzzle.target}`, paletteClass };
    for (const idx of indices) lockedCellIndices.add(idx);
  }

  function checkAndFinishIfComplete() {
    const remaining = findValidPath(currentPuzzle.grid, currentPuzzle.target, getLockedKeySet());
    const done = foundSolutions.length >= SOLUTIONS_PER_GRID || !remaining;
    if (!done) return false;

    gridComplete = true;
    phase = 'verified';
    hintStep = 0;
    activeHintPath = null;

    if (config.playMode === 'teacher') {
      el.btnGmReveal.classList.add('hidden');
      el.btnGmNext.classList.remove('hidden');
      if (!teacherRecordedThisGrid) {
        teacherRecordedThisGrid = true;
        session.record({ correct: true, assisted: false });
        renderProgress();
        advanceGate.arm();
      }
      el.stageCard.classList.remove('state-retry');
      if (foundSolutions.some(s => s.variant === 'teacher') && !foundSolutions.some(s => s.variant === 'found')) {
        el.stageCard.classList.add('state-teacher-focus');
      } else {
        el.stageCard.classList.add('state-correct');
      }
      return true;
    }

    el.stageCard.classList.remove('state-retry', 'state-teacher-focus');
    if (!hadAssistedThisGrid) el.stageCard.classList.add('state-correct');

    session.record({
      correct: !hadAssistedThisGrid && totalMissesThisGrid <= 1,
      assisted: hadAssistedThisGrid
    });
    renderProgress();
    el.nextBar.classList.remove('hidden');
    advanceGate.arm();
    return true;
  }

  function submitChain(chain) {
    if (!currentPuzzle) return;

    // Zero-penalty single-tile tap forgiveness
    if (chain.length < 2) {
      const tapped = chain[0] || null;
      activeChain = [];
      activeVariant = 'brand';
      wrongFeedback = null;
      renderSolutionsStrip();
      renderLoops();
      if (tapped && !gridComplete) {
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

    // Exact match — accept ANY valid self-avoiding orthogonal path of unlocked tiles summing to target
    if (sum === target) {
      const path = chain.map(cell => ({ r: cell.r, c: cell.c }));
      activeChain = [];
      activeVariant = 'brand';
      wrongFeedback = null;
      missCountForCurrent = 0;
      hintStep = 0;
      activeHintPath = null;
      el.stageCard.classList.remove('state-retry');

      lockSolution(path, 'found');

      if (config.playMode === 'teacher') {
        if (!teacherRecordedThisGrid) {
          teacherRecordedThisGrid = true;
          session.record({ correct: true, assisted: false });
          renderProgress();
          el.btnGmNext.classList.remove('hidden');
          advanceGate.arm();
        }
        checkAndFinishIfComplete();
        renderSolutionsStrip();
        renderLoops();
        return;
      }

      const finished = checkAndFinishIfComplete();
      if (!finished) phase = 'answering';
      renderSolutionsStrip();
      renderLoops();
      return;
    }

    // Wrong sum — mathematically honest true sum in calm ochre (NEVER red, NEVER false '=')
    activeChain = chain.slice();
    activeVariant = 'wrong';
    lastReadout = null;
    wrongFeedback = { expr, sum };

    if (config.playMode === 'teacher') {
      renderSolutionsStrip();
      renderLoops();
      wrongClearTimer = setTimeout(() => {
        wrongClearTimer = null;
        if (activeVariant === 'wrong') {
          activeChain = [];
          activeVariant = 'brand';
          wrongFeedback = null;
          renderSolutionsStrip();
          renderLoops();
        }
      }, WRONG_CLEAR_MS);
      return;
    }

    missCountForCurrent += 1;
    totalMissesThisGrid += 1;
    EskariUI.showRetry(el.stageCard);

    if (
      !activeHintPath
      || !validatePath(currentPuzzle.grid, activeHintPath, target, getLockedKeySet()).valid
    ) {
      activeHintPath = pickRemainingHintPath();
    }

    if (missCountForCurrent === 1) {
      phase = 'retry';
      hintStep = activeHintPath ? 1 : 0;
      renderSolutionsStrip();
      renderLoops();
      wrongClearTimer = setTimeout(() => {
        wrongClearTimer = null;
        if (activeVariant === 'wrong') {
          activeChain = [];
          activeVariant = 'brand';
          wrongFeedback = null;
          renderSolutionsStrip();
          renderLoops();
        }
      }, WRONG_CLEAR_MS);
      return;
    }

    if (missCountForCurrent === 2) {
      phase = 'retry';
      hintStep = activeHintPath ? 2 : 0;
      renderSolutionsStrip();
      renderLoops();
      wrongClearTimer = setTimeout(() => {
        wrongClearTimer = null;
        if (activeVariant === 'wrong') {
          activeChain = [];
          activeVariant = 'brand';
          wrongFeedback = null;
          renderSolutionsStrip();
          renderLoops();
        }
      }, WRONG_CLEAR_MS);
      return;
    }

    // Miss 3: Lock JUST this one hinted solution in calm ochre so the child finishes the rest
    if (activeHintPath) {
      lockSolution(activeHintPath, 'assisted');
      hadAssistedThisGrid = true;
    }
    activeChain = [];
    activeVariant = 'brand';
    wrongFeedback = null;
    missCountForCurrent = 0;
    hintStep = 0;
    activeHintPath = null;
    el.stageCard.classList.remove('state-retry');

    const finished = checkAndFinishIfComplete();
    if (!finished) phase = 'answering';
    renderSolutionsStrip();
    renderLoops();
  }

  function handlePointerDown(e) {
    if (!canInteract()) return;
    if (e.button !== undefined && e.pointerType === 'mouse' && e.button !== 0) return;
    if (dragPointerId !== null) return;

    clearWrongFeedbackNow();
    if (dragCueTimer !== null) {
      clearTimeout(dragCueTimer);
      dragCueTimer = null;
      for (const node of cellEls) {
        if (node) node.classList.remove('is-drag-cue');
      }
    }

    cacheGeometry();
    if (!boardRectCache) return;
    const x = e.clientX - boardRectCache.left;
    const y = e.clientY - boardRectCache.top;
    const hit = hitTestInitialCell(x, y);
    if (!hit) return;

    e.preventDefault();
    dragPointerId = e.pointerId;
    lastDragPoint = { x, y };
    try {
      el.matoBoard.setPointerCapture(e.pointerId);
    } catch (_) {
      // ignore if capture unsupported in synthetic test env
    }

    activeVariant = 'brand';
    lastReadout = null;
    wrongFeedback = null;
    activeChain = [{ idx: hit.idx, r: hit.r, c: hit.c, val: hit.val }];
    kbFocusIdx = hit.idx;
    renderSolutionsStrip();
    renderLoops();
  }

  /* Extend (or drag-back undo) the chain for one point on the finger path; true when the chain changed */
  function extendChainAt(x, y) {
    const hit = hitTestDragCell(x, y);
    const len = activeChain.length;
    if (!hit || len === 0) return false;
    const last = activeChain[len - 1];
    if (hit.idx === last.idx) return false;

    // Natural drag-back undo onto the previous tile
    if (len >= 2 && hit.idx === activeChain[len - 2].idx) {
      activeChain.pop();
      return true;
    }

    // Disallow self-crossing
    if (activeChain.some(cell => cell.idx === hit.idx)) return false;

    // Strictly 4-way orthogonal adjacency (|dr| + |dc| === 1)
    if (Math.abs(hit.r - last.r) + Math.abs(hit.c - last.c) !== 1) return false;

    activeChain.push({ idx: hit.idx, r: hit.r, c: hit.c, val: hit.val });
    kbFocusIdx = hit.idx;
    return true;
  }

  function handlePointerMove(e) {
    if (dragPointerId === null || e.pointerId !== dragPointerId) return;
    e.preventDefault();
    if (!boardRectCache || !lastDragPoint) return;

    // Walk the whole finger path (coalesced samples, filled in every few px) so a fast swipe never skips a tile
    const coalesced = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
    const samples = [...coalesced, e];
    let changed = false;
    for (const sample of samples) {
      const from = lastDragPoint;
      const to = { x: sample.clientX - boardRectCache.left, y: sample.clientY - boardRectCache.top };
      const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / DRAG_SAMPLE_PX));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        if (extendChainAt(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t)) changed = true;
      }
      lastDragPoint = to;
    }

    if (changed) {
      renderSolutionsStrip();
      renderLoops();
    }
  }

  function handlePointerEnd(e, canceled) {
    if (dragPointerId === null || e.pointerId !== dragPointerId) return;
    const endedId = dragPointerId;
    dragPointerId = null;
    try {
      if (el.matoBoard.hasPointerCapture && el.matoBoard.hasPointerCapture(endedId)) {
        el.matoBoard.releasePointerCapture(endedId);
      }
    } catch (_) {
      // ignore
    }

    if (canceled) {
      activeChain = [];
      activeVariant = 'brand';
      wrongFeedback = null;
      renderSolutionsStrip();
      renderLoops();
      return;
    }

    const finishedChain = activeChain.slice();
    submitChain(finishedChain);
  }

  el.matoBoard.addEventListener('pointerdown', handlePointerDown);
  el.matoBoard.addEventListener('pointermove', handlePointerMove);
  el.matoBoard.addEventListener('pointerup', (e) => handlePointerEnd(e, false));
  el.matoBoard.addEventListener('pointercancel', (e) => handlePointerEnd(e, true));
  el.matoBoard.addEventListener('lostpointercapture', (e) => handlePointerEnd(e, true));

  window.addEventListener('resize', () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      cacheGeometry();
      renderLoops();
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
      maxExtraTurns: config.playMode === 'teacher' ? 0 : 2,
      maxRequeuesPerKey: 1,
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

    // Expanding retrieval: regenerate a FRESH 6×6 grid for returning missed/assisted targets
    const puzzle = item.isReview
      ? generatePuzzle({
          target: basePuzzle.target,
          range: config.range,
          isWarmup: false
        })
      : basePuzzle;

    const apply = () => {
      currentPuzzle = puzzle;
      phase = 'answering';
      advanceGate.reset();
      foundSolutions = [];
      lockedCellIndices = new Set();
      activeChain = [];
      activeVariant = 'brand';
      wrongFeedback = null;
      lastReadout = null;
      prevFoundCount = 0;
      activeHintPath = null;
      hintStep = 0;
      missCountForCurrent = 0;
      totalMissesThisGrid = 0;
      hadAssistedThisGrid = false;
      singleTapStreak = 0;
      gridComplete = false;
      teacherRecordedThisGrid = false;
      kbFocusIdx = 0;

      renderProgress();
      el.stageCard.classList.remove('state-correct', 'state-teacher-focus', 'state-retry');

      renderSolutionsStrip();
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
    if (config.playMode !== 'teacher' || !currentPuzzle || gridComplete) return;
    cancelTimers();
    clearWrongFeedbackNow();

    const path = pickRemainingHintPath();
    if (!path) {
      checkAndFinishIfComplete();
      renderSolutionsStrip();
      renderLoops();
      return;
    }

    lockSolution(path, 'teacher');

    if (!teacherRecordedThisGrid) {
      teacherRecordedThisGrid = true;
      session.record({ correct: true, assisted: false });
      renderProgress();
      el.btnGmNext.classList.remove('hidden');
      advanceGate.arm();
    }

    checkAndFinishIfComplete();
    renderSolutionsStrip();
    renderLoops();
  }

  function canAdvanceNow() {
    if (!advanceGate.ready()) return false;
    if (gridComplete) return true;
    return config.playMode === 'teacher' && teacherRecordedThisGrid;
  }

  function nextTurn() {
    if (!canAdvanceNow()) return;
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

  EskariUI.bindFastTap(el.btnNext, nextTurn, { on: 'up', guard: canAdvanceNow });
  EskariUI.bindFastTap(el.btnGmReveal, revealForTeacher);
  EskariUI.bindFastTap(el.btnGmNext, nextTurn, { on: 'up', guard: canAdvanceNow });

  /* ==========================================================================
     KEYBOARD SUPPORT (Arrows skip 2×2 center block, Space toggle/extend, Enter submit)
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
    const r = Math.floor(kbFocusIdx / GRID_N);
    const c = kbFocusIdx % GRID_N;

    if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      let dr = 0;
      let dc = 0;
      if (e.key === 'ArrowUp') dr = -1;
      else if (e.key === 'ArrowDown') dr = 1;
      else if (e.key === 'ArrowLeft') dc = -1;
      else if (e.key === 'ArrowRight') dc = 1;

      let nr = Math.max(0, Math.min(GRID_N - 1, r + dr));
      let nc = Math.max(0, Math.min(GRID_N - 1, c + dc));
      while (isCenter(nr, nc)) {
        const nextR = Math.max(0, Math.min(GRID_N - 1, nr + dr));
        const nextC = Math.max(0, Math.min(GRID_N - 1, nc + dc));
        if (nextR === nr && nextC === nc) break;
        nr = nextR;
        nc = nextC;
      }
      if (isCenter(nr, nc)) return;
      kbFocusIdx = nr * GRID_N + nc;
      syncCellClasses();
      const targetCell = cellEls[kbFocusIdx];
      if (targetCell && targetCell.focus) targetCell.focus();
      return;
    }

    if (e.code === 'Space' && canInteract()) {
      e.preventDefault();
      if (isCenter(r, c) || lockedCellIndices.has(kbFocusIdx)) return;
      clearWrongFeedbackNow();
      activeVariant = 'brand';
      wrongFeedback = null;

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
      renderSolutionsStrip();
      renderLoops();
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (canInteract() && activeChain.length >= 2 && activeVariant === 'brand') {
        submitChain(activeChain.slice());
        return;
      }
      if (canAdvanceNow()) {
        nextTurn();
        return;
      }
      if (config.playMode === 'teacher' && !gridComplete) {
        revealForTeacher();
      }
    }
  });

  if (window.__ESKARI_HOOKS) {
    window.__ESKARI_HOOKS[GAME_ID] = {
      buildRound,
      generatePuzzle,
      validatePath,
      findValidPath,
      getAdjacentPairMatchRatio,
      GRID_N,
      isCenter,
      SOLUTIONS_PER_GRID,
      ROUND_LENGTH
    };
  }

  startRound();
})();
