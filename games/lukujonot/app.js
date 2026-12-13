/* Lukujonot — Evidence-Based Number Sequence Engine (v8 Final)
 * Direct launch from Hub config, Finite 8 rounds, §6 700ms misplaced-tile ochre flash,
 * §6 stronger bookend contrast with directional cue (‹ / ›), interactive drag in Taulu mode,
 * muted ⌂ exit modal, T-Rex End screen.
 */
(() => {
  const { EskariUI, EskariScheduler } = window;
  const GAME_ID = 'lukujonot';

  EskariUI.registerSW('../../sw.js');
  EskariUI.setLastGameId(GAME_ID);

  const ROUND_LENGTH = 8;
  const SORT_COUNT = 4;
  const SEQ_COUNT = 5;
  const MISPLACED_FLASH_MS = 700; // §6 fix: extended from 340ms -> 700ms

  const RANGES = {
    '0-10':  { id: '0-10',  min: 0,  max: 10,  choiceCount: 4 },
    '0-20':  { id: '0-20',  min: 0,  max: 20,  choiceCount: 5 },
    '10-20': { id: '10-20', min: 10, max: 20,  choiceCount: 4 },
    '0-100': { id: '0-100', min: 0,  max: 100, choiceCount: 5 }
  };

  const saved = EskariUI.getGameConfig(GAME_ID);
  const config = {
    rangeId: saved.range || '0-10',
    taskId: saved.task || 'jarjesta',
    stepId: saved.step || '2',
    dirId: saved.dir || 'eteen',
    modeId: saved.playMode === 'teacher' ? 'teacher' : 'player'
  };

  const el = {
    gameScreen: document.getElementById('game-screen'),
    progressDots: document.getElementById('progress-dots'),
    btnExit: document.getElementById('btn-exit'),

    stageCard: document.getElementById('stage-card'),
    sortWorkspace: document.getElementById('sort-workspace'),
    sortBookendLeft: document.getElementById('sort-bookend-left'),
    sortBookendRight: document.getElementById('sort-bookend-right'),
    sortSlotsRow: document.getElementById('sort-slots-row'),
    sortBank: document.getElementById('sort-bank'),

    seqWorkspace: document.getElementById('seq-workspace'),
    seqRow: document.getElementById('seq-row'),
    dragGhost: document.getElementById('drag-ghost'),

    confirmBar: document.getElementById('confirm-bar'),
    btnCheck: document.getElementById('btn-check'),
    keypad: document.getElementById('keypad'),
    nextBar: document.getElementById('next-bar'),
    btnNext: document.getElementById('btn-next'),
    teacherBar: document.getElementById('teacher-bar'),
    btnGmReveal: document.getElementById('btn-gm-reveal'),
    btnGmNext: document.getElementById('btn-gm-next'),

    exitModal: document.getElementById('exit-modal'),
    endScreen: document.getElementById('end-screen')
  };

  el.btnCheck.innerHTML = EskariUI.ICON_CHECK;
  el.btnNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;
  el.btnGmNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;

  const exitModalCtrl = EskariUI.wireExitModal({
    triggerBtn: el.btnExit,
    modal: el.exitModal,
    onConfirm: () => {
      clearRetryTimer();
      cancelDrag(false);
      EskariUI.clearSwap([el.sortWorkspace, el.seqWorkspace]);
      window.location.assign('../../index.html');
    }
  });

  const endScreenCtrl = EskariUI.createEndScreen({
    container: el.endScreen,
    gameId: GAME_ID,
    onReplay: startRound
  });

  function getRange() {
    return RANGES[config.rangeId] || RANGES['0-10'];
  }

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

  function getDirectionPlan(count) {
    if (config.dirId === 'eteen') return Array(count).fill(1);
    if (config.dirId === 'taakse') return Array(count).fill(-1);
    const half = Math.floor(count / 2);
    return shuffle([...Array(half).fill(1), ...Array(count - half).fill(-1)]);
  }

  function reverseTwoDigit(n) {
    if (n < 10 || n > 99) return null;
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    if (tens === ones || ones === 0) return null;
    return ones * 10 + tens;
  }

  function scrambleNonTrivial(expected) {
    const isSame = (a, b) => a.every((v, i) => v === b[i]);
    const reversed = expected.slice().reverse();
    for (let attempt = 0; attempt < 40; attempt++) {
      const cand = shuffle(expected);
      if (!isSame(cand, expected) && !isSame(cand, reversed)) return cand;
    }
    return [expected[2], expected[0], expected[3], expected[1]];
  }

  function buildConsecutiveSortNums(range) {
    const innerMin = range.min + 1;
    const innerMax = range.max - 1;
    const maxStart = innerMax - (SORT_COUNT - 1);
    if (range.id === '0-10' || range.id === '10-20') {
      const s = randInt(innerMin, maxStart);
      return [s, s + 1, s + 2, s + 3];
    }
    if (range.id === '0-20') {
      const s = Math.random() < 0.6 ? randInt(7, 10) : randInt(innerMin, maxStart);
      return [s, s + 1, s + 2, s + 3];
    }
    if (Math.random() < 0.72) {
      const decade = randInt(1, 9) * 10;
      const s = Math.max(innerMin, Math.min(maxStart, decade - randInt(1, 3)));
      return [s, s + 1, s + 2, s + 3];
    }
    const s = randInt(innerMin, maxStart);
    return [s, s + 1, s + 2, s + 3];
  }

  function buildSparseSortNums(range) {
    const innerMin = range.min + 1;
    const innerMax = range.max - 1;
    const isConsecutive = arr => arr[3] - arr[0] === 3;

    if (range.id === '0-10' || range.id === '10-20') {
      const domain = [];
      for (let v = innerMin; v <= innerMax; v++) domain.push(v);
      for (let attempt = 0; attempt < 40; attempt++) {
        const pick = shuffle(domain).slice(0, SORT_COUNT).sort((a, b) => a - b);
        if (!isConsecutive(pick)) return pick;
      }
      return [innerMin, innerMin + 2, innerMin + 5, innerMax];
    }

    if (range.id === '0-20') {
      for (let attempt = 0; attempt < 40; attempt++) {
        const lowCount = Math.random() < 0.5 ? 2 : 1;
        const lows = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, lowCount);
        const highs = shuffle([10, 11, 12, 13, 14, 15, 16, 17, 18, 19]).slice(0, SORT_COUNT - lowCount);
        const pick = [...lows, ...highs].sort((a, b) => a - b);
        if (!isConsecutive(pick)) return pick;
      }
      return [3, 9, 13, 18];
    }

    const styleRoll = Math.random();
    if (styleRoll < 0.35) {
      for (let attempt = 0; attempt < 40; attempt++) {
        const a = randInt(12, 89);
        const rev = reverseTwoDigit(a);
        if (rev === null || rev === a) continue;
        const set = new Set([a, rev]);
        while (set.size < SORT_COUNT) set.add(randInt(5, 98));
        const pick = Array.from(set).sort((x, y) => x - y);
        if (!isConsecutive(pick)) return pick;
      }
    } else if (styleRoll < 0.7) {
      const base = randInt(5, 68);
      const set = new Set();
      while (set.size < SORT_COUNT) set.add(randInt(base, Math.min(innerMax, base + 30)));
      const pick = Array.from(set).sort((x, y) => x - y);
      if (!isConsecutive(pick)) return pick;
    }

    const decades = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, SORT_COUNT);
    return decades.map(d => randInt(d * 10 + 1, d === 9 ? 99 : d * 10 + 9)).sort((x, y) => x - y);
  }

  function buildJarjestaPool(range) {
    const dirs = getDirectionPlan(ROUND_LENGTH);
    const kinds = shuffle(['consec', 'consec', 'consec', 'consec', 'sparse', 'sparse', 'sparse', 'sparse']);
    const keys = [];
    const used = new Set();

    for (let i = 0; i < ROUND_LENGTH; i++) {
      const dir = dirs[i];
      const kind = kinds[i];
      let chosenKey = null;

      for (let attempt = 0; attempt < 60; attempt++) {
        const ascNums = kind === 'consec' ? buildConsecutiveSortNums(range) : buildSparseSortNums(range);
        const ordered = dir === 1 ? ascNums : ascNums.slice().reverse();
        const key = `sort|${dir === 1 ? 'asc' : 'desc'}|${ordered.join(',')}`;
        if (!used.has(key)) {
          chosenKey = key;
          break;
        }
      }

      if (!chosenKey) {
        const fallbackAsc = [range.min + 1, range.min + 3, range.min + 6, range.max - 1];
        const ordered = dir === 1 ? fallbackAsc : fallbackAsc.slice().reverse();
        chosenKey = `sort|${dir === 1 ? 'asc' : 'desc'}|${ordered.join(',')}`;
      }

      used.add(chosenKey);
      keys.push(chosenKey);
    }

    return keys;
  }

  function buildPuuttuvaPool(range) {
    const dirs = getDirectionPlan(ROUND_LENGTH);
    const missingPlan = shuffle([0, 1, 2, 3, 4, 1, 2, 3]);
    const keys = [];
    const used = new Set();

    const makeSeq = (start, dir) => {
      const out = [];
      for (let k = 0; k < SEQ_COUNT; k++) out.push(start + k * dir);
      return out;
    };

    const allValidStarts = dir => {
      const out = [];
      if (dir === 1) {
        for (let s = range.min; s <= range.max - (SEQ_COUNT - 1); s++) out.push(s);
      } else {
        for (let s = range.min + (SEQ_COUNT - 1); s <= range.max; s++) out.push(s);
      }
      return out;
    };

    for (let i = 0; i < ROUND_LENGTH; i++) {
      const dir = dirs[i];
      let missIdx = missingPlan[i];
      let chosenKey = null;

      for (let attempt = 0; attempt < 80; attempt++) {
        let start;
        if (range.id === '0-20' && i < 5 && attempt < 40) {
          start = dir === 1 ? randInt(6, 10) : randInt(10, 14);
        } else if (range.id === '0-100' && i < 6 && attempt < 50) {
          const decade = randInt(1, 9) * 10;
          if (dir === 1) {
            start = randInt(Math.max(range.min, decade - 3), Math.min(range.max - 4, decade - 1));
          } else {
            start = randInt(Math.max(range.min + 4, decade + 1), Math.min(range.max, decade + 3));
          }
          if (attempt < 25) {
            const seq = makeSeq(start, dir);
            const boundaryIdx = seq.findIndex(v => v % 10 === 0);
            if (boundaryIdx >= 0) missIdx = Math.random() < 0.65 ? boundaryIdx : missingPlan[i];
          }
        } else {
          const starts = allValidStarts(dir);
          start = starts[randInt(0, starts.length - 1)];
        }

        const seq = makeSeq(start, dir);
        const key = `miss|${dir}|${seq.join(',')}|${missIdx}`;
        if (!used.has(key)) {
          chosenKey = key;
          break;
        }
      }

      if (!chosenKey) {
        const starts = shuffle(allValidStarts(dir));
        for (const s of starts) {
          for (const m of shuffle([0, 1, 2, 3, 4])) {
            const key = `miss|${dir}|${makeSeq(s, dir).join(',')}|${m}`;
            if (!used.has(key)) {
              chosenKey = key;
              break;
            }
          }
          if (chosenKey) break;
        }
      }

      if (chosenKey) {
        used.add(chosenKey);
        keys.push(chosenKey);
      }
    }

    return shuffle(keys);
  }

  function buildAskeleetCandidates(range, stepMag, dir) {
    const signedStep = stepMag * dir;
    const seqs = [];
    const span = stepMag * (SEQ_COUNT - 1);
    const buildFrom = start => {
      const nums = [];
      for (let k = 0; k < SEQ_COUNT; k++) nums.push(start + k * signedStep);
      return nums;
    };

    if (range.id === '0-10' || range.id === '10-20') {
      if (stepMag !== 2) return [];
      const minStart = dir === 1 ? range.min : range.min + span;
      const maxStart = dir === 1 ? range.max - span : range.max;
      for (let s = minStart; s <= maxStart; s++) seqs.push(buildFrom(s));
      return seqs;
    }

    if (range.id === '0-20') {
      if (stepMag === 5) {
        seqs.push(buildFrom(dir === 1 ? 0 : 20));
        return seqs;
      }
      if (stepMag === 2) {
        const minStart = dir === 1 ? 0 : 8;
        const maxStart = dir === 1 ? 12 : 20;
        for (let s = minStart; s <= maxStart; s += 2) seqs.push(buildFrom(s));
        for (const odd of (dir === 1 ? [1, 5, 9] : [9, 13, 17])) seqs.push(buildFrom(odd));
      }
      return seqs;
    }

    if (stepMag === 10) {
      for (let d = 0; d <= 60; d += 10) seqs.push(buildFrom(dir === 1 ? d : d + 40));
      return seqs;
    }
    if (stepMag === 5) {
      for (let s = 0; s <= 80; s += 5) seqs.push(buildFrom(dir === 1 ? s : s + 20));
      return seqs;
    }
    if (stepMag === 2) {
      for (let decade = 10; decade <= 90; decade += 10) {
        for (const offset of [4, 2, 6]) {
          const s = dir === 1 ? decade - offset : decade + offset;
          const end = s + 4 * signedStep;
          if (s >= 0 && s <= 100 && end >= 0 && end <= 100) seqs.push(buildFrom(s));
        }
      }
      return seqs;
    }
    return seqs;
  }

  function buildAskeleetPool(range) {
    const dirs = getDirectionPlan(ROUND_LENGTH);
    const missingPlan = shuffle([0, 1, 2, 3, 4, 1, 2, 3]);

    let stepPlan;
    if (config.stepId === '2' || config.stepId === '5' || config.stepId === '10') {
      stepPlan = Array(ROUND_LENGTH).fill(Number(config.stepId));
    } else if (range.id === '0-20') {
      stepPlan = shuffle([5, 5, 5, 2, 2, 2, 2, 2]);
    } else if (range.id === '0-100') {
      stepPlan = shuffle([10, 10, 10, 5, 5, 5, 2, 2]);
    } else {
      stepPlan = Array(ROUND_LENGTH).fill(2);
    }

    const keys = [];
    const used = new Set();

    for (let i = 0; i < ROUND_LENGTH; i++) {
      const dir = dirs[i];
      const stepMag = stepPlan[i];
      const signedStep = stepMag * dir;
      const candidates = shuffle(buildAskeleetCandidates(range, stepMag, dir));
      const preferredMiss = missingPlan[i];
      const missOrder = [preferredMiss, ...shuffle([0, 1, 2, 3, 4].filter(m => m !== preferredMiss))];

      let chosenKey = null;
      for (const seq of candidates) {
        for (const m of missOrder) {
          const key = `step|${signedStep}|${seq.join(',')}|${m}`;
          if (!used.has(key)) {
            chosenKey = key;
            break;
          }
        }
        if (chosenKey) break;
      }

      if (chosenKey) {
        used.add(chosenKey);
        keys.push(chosenKey);
      }
    }

    return shuffle(keys);
  }

  function parseTurnKey(key) {
    const parts = String(key).split('|');
    const kind = parts[0];
    if (kind === 'sort') {
      return { kind: 'sort', dir: parts[1] === 'desc' ? -1 : 1, expected: parts[2].split(',').map(Number) };
    }
    const step = Number(parts[1]);
    const nums = parts[2].split(',').map(Number);
    const missingIdx = Number(parts[3]);
    return { kind, step, nums, missingIdx, target: nums[missingIdx] };
  }

  function buildSequenceChoices(nums, missingIdx, step, range) {
    const target = nums[missingIdx];
    const count = range.choiceCount;
    const visible = new Set();
    for (let i = 0; i < nums.length; i++) if (i !== missingIdx) visible.add(nums[i]);

    const isValid = v => Number.isInteger(v) && v >= range.min && v <= range.max && v !== target && !visible.has(v);

    const primary = [];
    const secondary = [];
    const absStep = Math.abs(step);
    const sign = step > 0 ? 1 : -1;

    if (absStep === 1) {
      primary.push(nums[0] - step, nums[nums.length - 1] + step, target - 1, target + 1, target - 2, target + 2);
      if (range.max >= 20) {
        primary.push(target - 10, target + 10);
        const rev = reverseTwoDigit(target);
        if (rev !== null) primary.push(rev);
      }
      secondary.push(target - 3, target + 3, target - 4, target + 4, target - 5, target + 5);
    } else {
      const prev = missingIdx > 0 ? nums[missingIdx - 1] : null;
      const next = missingIdx < nums.length - 1 ? nums[missingIdx + 1] : null;
      if (prev !== null) primary.push(prev + sign, prev + sign * (absStep - 1), prev + sign * (absStep + 1));
      if (next !== null) primary.push(next - sign, next - sign * (absStep - 1));
      if (absStep === 10) {
        primary.push(target - 5, target + 5, target - 1, target + 1, target - 10, target + 10, target + 20, target - 20);
      } else if (absStep === 5) {
        primary.push(target - 1, target + 1, target - 2, target + 2, target - 5, target + 5, target - 10, target + 10);
      } else {
        primary.push(target - 1, target + 1, target - 2, target + 2, target - 3, target + 3, target - 4, target + 4);
      }
      primary.push(nums[0] - step, nums[nums.length - 1] + step);
      secondary.push(target - 6, target + 6, target - 8, target + 8, target - 15, target + 15);
    }

    const picked = [target];
    const tryAddFrom = list => {
      for (const v of shuffle(Array.from(new Set(list)))) {
        if (picked.length >= count) break;
        if (isValid(v) && !picked.includes(v)) picked.push(v);
      }
    };

    tryAddFrom(primary);
    tryAddFrom(secondary);

    if (picked.length < count) {
      const rest = [];
      for (let v = range.min; v <= range.max; v++) if (isValid(v) && !picked.includes(v)) rest.push(v);
      rest.sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
      for (const v of rest) {
        if (picked.length >= count) break;
        picked.push(v);
      }
    }

    return shuffle(picked);
  }

  let session = null;
  let phase = 'idle';
  let currentTurn = null;
  let hadMissThisTurn = false;
  let missCountThisTurn = 0;
  let canAdvance = false;
  let retryClearTimer = 0;

  let sortBank = [];
  let sortSlots = [];
  let misplacedMask = [];
  let slotBtns = [];
  let bankBtns = [];

  let keypadBtns = [];
  let activeKeypadChoices = [];

  function clearRetryTimer() {
    if (retryClearTimer) {
      clearTimeout(retryClearTimer);
      retryClearTimer = 0;
    }
  }

  function renderProgress() {
    EskariUI.renderProgressDots(el.progressDots, session.progress());
  }

  let dragState = null;
  let dragRafId = 0;
  let dragPendingX = 0;
  let dragPendingY = 0;
  let dragHasMove = false;

  function cancelDrag(keepClasses = false) {
    if (dragRafId) {
      cancelAnimationFrame(dragRafId);
      dragRafId = 0;
    }
    dragHasMove = false;
    el.dragGhost.classList.add('hidden');
    el.dragGhost.style.transform = '';
    if (!keepClasses) {
      for (const s of slotBtns) s.classList.remove('is-drag-over', 'is-dragging-source', 'pressed');
      for (const b of bankBtns) b.classList.remove('is-dragging-source', 'pressed');
    }
    dragState = null;
  }

  function buildJarjestaDOM() {
    const range = getRange();
    const isAsc = currentTurn.dir === 1;
    const leftVal = isAsc ? range.min : range.max;
    const rightVal = isAsc ? range.max : range.min;
    // §6 fix: clear bookend contrast + quiet directional cue (‹ for ascending 0 ‹ ... ‹ 10, › for descending 10 › ... › 0)
    const cue = isAsc ? '‹' : '›';
    el.sortBookendLeft.innerHTML = `<span class="bookend-val">${leftVal}</span><span class="bookend-cue" aria-hidden="true">${cue}</span>`;
    el.sortBookendRight.innerHTML = `<span class="bookend-cue" aria-hidden="true">${cue}</span><span class="bookend-val">${rightVal}</span>`;
    el.sortSlotsRow.setAttribute('aria-label', `Lukujono ${leftVal}–${rightVal}`);

    slotBtns = [];
    const slotFrag = document.createDocumentFragment();
    for (let i = 0; i < SORT_COUNT; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sort-slot';
      btn.dataset.slot = String(i);
      btn.setAttribute('aria-label', `Paikka ${i + 1}`);
      attachTilePointerHandlers(btn, 'slot', i);
      slotBtns.push(btn);
      slotFrag.appendChild(btn);
    }
    el.sortSlotsRow.replaceChildren(slotFrag);

    bankBtns = [];
    const bankFrag = document.createDocumentFragment();
    for (let i = 0; i < SORT_COUNT; i++) {
      const cell = document.createElement('div');
      cell.className = 'bank-cell';
      const tile = sortBank[i];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bank-tile';
      btn.dataset.bankId = String(tile.id);
      btn.textContent = String(tile.val);
      attachTilePointerHandlers(btn, 'bank', tile.id);
      bankBtns.push(btn);
      cell.appendChild(btn);
      bankFrag.appendChild(cell);
    }
    el.sortBank.classList.remove('is-faded');
    el.sortBank.replaceChildren(bankFrag);
  }

  function renderJarjestaState(verifiedMode = null) {
    const placedIds = new Set();
    let firstEmpty = -1;
    for (let i = 0; i < SORT_COUNT; i++) {
      const s = sortSlots[i];
      if (s) placedIds.add(s.bankId);
      else if (firstEmpty === -1) firstEmpty = i;
    }

    for (let i = 0; i < SORT_COUNT; i++) {
      const btn = slotBtns[i];
      const entry = sortSlots[i];
      btn.classList.remove('is-filled', 'is-next-target', 'is-locked', 'is-misplaced', 'is-verified', 'is-teacher-verified');

      if (verifiedMode) {
        btn.textContent = String(currentTurn.expected[i]);
        btn.classList.add(verifiedMode === 'teacher' ? 'is-teacher-verified' : 'is-verified');
        btn.disabled = true;
      } else if (entry) {
        btn.textContent = String(entry.val);
        if (misplacedMask[i]) {
          btn.classList.add('is-misplaced');
          btn.disabled = true;
        } else if (entry.locked) {
          btn.classList.add('is-locked');
          btn.disabled = true;
        } else {
          btn.classList.add('is-filled');
          btn.disabled = false;
        }
      } else {
        btn.textContent = '';
        btn.disabled = false;
        if (i === firstEmpty && (phase === 'answering' || phase === 'retry')) {
          btn.classList.add('is-next-target');
        }
      }
    }

    for (let i = 0; i < SORT_COUNT; i++) {
      const btn = bankBtns[i];
      const tile = sortBank[i];
      const isPlaced = placedIds.has(tile.id);
      btn.classList.toggle('is-placed', isPlaced || Boolean(verifiedMode));
      btn.disabled = isPlaced || Boolean(verifiedMode);
    }

    el.sortBank.classList.toggle('is-faded', Boolean(verifiedMode));

    if (config.modeId === 'player' && !verifiedMode) {
      const allFilled = sortSlots.every(s => s !== null);
      const isFlashingMiss = misplacedMask.some(Boolean);
      el.btnCheck.disabled = !allFilled || isFlashingMiss;
    }
  }

  function triggerSlotLand(slotIdx) {
    const btn = slotBtns[slotIdx];
    if (!btn || EskariUI.prefersReducedMotion()) return;
    btn.classList.remove('is-landing');
    void btn.offsetWidth;
    btn.classList.add('is-landing');
  }

  // §6: Keep interactive tile drag active in Taulu mode before Näytä
  function isSortInteractive() {
    if (config.taskId !== 'jarjesta') return false;
    if (phase !== 'answering' && phase !== 'retry') return false;
    if (EskariUI.isSwapping(el.sortWorkspace)) return false;
    if (misplacedMask.some(Boolean)) return false;
    return true;
  }

  function placeBankTileInFirstEmpty(bankId) {
    if (!isSortInteractive()) return;
    if (sortSlots.some(s => s && s.bankId === bankId)) return;
    const emptyIdx = sortSlots.findIndex(s => s === null);
    if (emptyIdx === -1) return;
    const tile = sortBank[bankId];
    sortSlots[emptyIdx] = { bankId: tile.id, val: tile.val, locked: false };
    renderJarjestaState(null);
    triggerSlotLand(emptyIdx);
  }

  function returnSlotToBank(slotIdx) {
    if (!isSortInteractive()) return;
    const entry = sortSlots[slotIdx];
    if (!entry || entry.locked) return;
    sortSlots[slotIdx] = null;
    renderJarjestaState(null);
  }

  function findHoveredSlot(clientX, clientY, rects) {
    const pad = 16;
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (clientX >= r.left - pad && clientX <= r.right + pad && clientY >= r.top - pad && clientY <= r.bottom + pad) {
        const d = Math.hypot(clientX - (r.left + r.right) * 0.5, clientY - (r.top + r.bottom) * 0.5);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
    }
    return bestIdx;
  }

  function flushSortDragFrame() {
    dragRafId = 0;
    if (!dragState || !dragState.active || !dragHasMove) return;
    dragHasMove = false;

    const tx = dragPendingX - dragState.offsetX;
    const ty = dragPendingY - dragState.offsetY;
    const scale = EskariUI.prefersReducedMotion() ? 1 : 1.06;
    el.dragGhost.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale})`;

    const hoverIdx = findHoveredSlot(dragPendingX, dragPendingY, dragState.slotRects);
    const validHover = hoverIdx >= 0 && (!sortSlots[hoverIdx] || !sortSlots[hoverIdx].locked) ? hoverIdx : -1;

    if (validHover !== dragState.hoveredSlotIdx) {
      if (dragState.hoveredSlotIdx >= 0) slotBtns[dragState.hoveredSlotIdx].classList.remove('is-drag-over');
      if (validHover >= 0) slotBtns[validHover].classList.add('is-drag-over');
      dragState.hoveredSlotIdx = validHover;
    }
  }

  function attachTilePointerHandlers(node, sourceType, idOrIdx) {
    let lastPointerAction = 0;

    node.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button > 0) return;
      if (!isSortInteractive()) return;

      let bankId;
      let val;
      let sourceSlotIdx = -1;

      if (sourceType === 'bank') {
        bankId = idOrIdx;
        if (sortSlots.some(s => s && s.bankId === bankId)) return;
        val = sortBank[bankId].val;
      } else {
        sourceSlotIdx = idOrIdx;
        const entry = sortSlots[sourceSlotIdx];
        if (!entry || entry.locked) return;
        bankId = entry.bankId;
        val = entry.val;
      }

      e.preventDefault();
      lastPointerAction = performance.now();
      node.classList.add('pressed');

      const rect = node.getBoundingClientRect();
      const slotRects = slotBtns.map(s => s.getBoundingClientRect());

      dragState = {
        pointerId: e.pointerId,
        node,
        sourceType,
        bankId,
        sourceSlotIdx,
        val,
        startX: e.clientX,
        startY: e.clientY,
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top,
        width: rect.width,
        height: rect.height,
        slotRects,
        active: false,
        hoveredSlotIdx: -1
      };

      try { node.setPointerCapture(e.pointerId); } catch (_) {}
    });

    node.addEventListener('pointermove', (e) => {
      if (!dragState || dragState.pointerId !== e.pointerId || dragState.node !== node) return;
      e.preventDefault();

      if (!dragState.active) {
        if (Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY) <= 8) return;
        dragState.active = true;
        node.classList.remove('pressed');
        node.classList.add('is-dragging-source');
        el.dragGhost.textContent = String(dragState.val);
        el.dragGhost.style.width = `${dragState.width}px`;
        el.dragGhost.style.height = `${dragState.height}px`;
        el.dragGhost.classList.remove('hidden');
      }

      dragPendingX = e.clientX;
      dragPendingY = e.clientY;
      dragHasMove = true;
      if (!dragRafId) dragRafId = requestAnimationFrame(flushSortDragFrame);
    });

    const finishPointer = (e, isCancel) => {
      if (!dragState || dragState.pointerId !== e.pointerId || dragState.node !== node) return;
      if (dragHasMove && dragState.active && !isCancel) {
        dragHasMove = false;
        if (dragRafId) {
          cancelAnimationFrame(dragRafId);
          dragRafId = 0;
        }
        const hoverIdx = findHoveredSlot(e.clientX, e.clientY, dragState.slotRects);
        dragState.hoveredSlotIdx = (hoverIdx >= 0 && (!sortSlots[hoverIdx] || !sortSlots[hoverIdx].locked)) ? hoverIdx : -1;
      }

      const st = dragState;
      try { node.releasePointerCapture(e.pointerId); } catch (_) {}
      cancelDrag(false);

      if (isCancel) return;
      lastPointerAction = performance.now();

      if (!st.active) {
        if (st.sourceType === 'bank') placeBankTileInFirstEmpty(st.bankId);
        else returnSlotToBank(st.sourceSlotIdx);
        return;
      }

      const targetIdx = st.hoveredSlotIdx;
      if (st.sourceType === 'bank') {
        if (targetIdx >= 0) {
          sortSlots[targetIdx] = { bankId: st.bankId, val: st.val, locked: false };
          renderJarjestaState(null);
          triggerSlotLand(targetIdx);
        }
      } else if (targetIdx >= 0) {
        if (targetIdx !== st.sourceSlotIdx) {
          const displaced = sortSlots[targetIdx];
          sortSlots[targetIdx] = sortSlots[st.sourceSlotIdx];
          sortSlots[st.sourceSlotIdx] = displaced;
          renderJarjestaState(null);
          triggerSlotLand(targetIdx);
        }
      } else {
        sortSlots[st.sourceSlotIdx] = null;
        renderJarjestaState(null);
      }
    };

    node.addEventListener('pointerup', (e) => finishPointer(e, false));
    node.addEventListener('pointercancel', (e) => finishPointer(e, true));
    node.addEventListener('lostpointercapture', (e) => finishPointer(e, true));

    node.addEventListener('click', () => {
      if (performance.now() - lastPointerAction < 450) return;
      if (!isSortInteractive()) return;
      if (sourceType === 'bank') placeBankTileInFirstEmpty(idOrIdx);
      else returnSlotToBank(idOrIdx);
    });
  }

  function getRetryHintIndices(missingIdx) {
    if (missingIdx === 0) return new Set([1, 2]);
    if (missingIdx === SEQ_COUNT - 1) return new Set([SEQ_COUNT - 3, SEQ_COUNT - 2]);
    return new Set([missingIdx - 1, missingIdx + 1]);
  }

  function renderSeqTiles(mode) {
    const { nums, missingIdx } = currentTurn;
    const retryHints = mode === 'retry' ? getRetryHintIndices(missingIdx) : null;
    const reuse = mode !== 'initial' && el.seqRow.children.length === SEQ_COUNT;
    const frag = reuse ? null : document.createDocumentFragment();

    for (let i = 0; i < SEQ_COUNT; i++) {
      const tile = reuse ? el.seqRow.children[i] : document.createElement('div');
      tile.className = 'seq-tile';

      if (i === missingIdx) {
        if (mode === 'correct') {
          tile.classList.add('is-verified', 'reveal-fade');
          tile.textContent = String(nums[i]);
        } else if (mode === 'teacher') {
          tile.classList.add('is-teacher-verified', 'reveal-fade');
          tile.textContent = String(nums[i]);
        } else {
          tile.classList.add('is-missing');
          tile.textContent = '?';
        }
      } else {
        tile.textContent = String(nums[i]);
        if (retryHints && retryHints.has(i)) tile.classList.add('is-neighbor-hint');
      }

      if (frag) frag.appendChild(tile);
    }

    if (frag) el.seqRow.replaceChildren(frag);
  }

  function buildKeypad(range) {
    const { nums, missingIdx, step } = currentTurn;
    const values = buildSequenceChoices(nums, missingIdx, step, range);
    const layoutClass = values.length <= 4 ? 'keypad-choices-4' : 'keypad-choices-5';

    activeKeypadChoices = values;
    el.keypad.className = `keypad ${layoutClass}`;

    const btns = [];
    const frag = document.createDocumentFragment();
    for (const n of values) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'num-btn';
      btn.dataset.num = String(n);
      btn.textContent = String(n);
      EskariUI.bindFastTap(btn, () => {
        if (btn.disabled) return;
        handleKeypadTap(n, btn);
      });
      btns.push(btn);
      frag.appendChild(btn);
    }
    keypadBtns = btns;
    el.keypad.replaceChildren(frag);
  }

  function setKeypadDisabled(disabled) {
    for (let i = 0; i < keypadBtns.length; i++) {
      const btn = keypadBtns[i];
      btn.disabled = btn.classList.contains('wrong') ? true : disabled;
    }
  }

  function startRound() {
    clearRetryTimer();
    cancelDrag(false);
    endScreenCtrl.hide();

    const range = getRange();
    let pool;
    if (config.taskId === 'jarjesta') pool = buildJarjestaPool(range);
    else if (config.taskId === 'puuttuva') pool = buildPuuttuvaPool(range);
    else pool = buildAskeleetPool(range);

    session = EskariScheduler.createSession({
      pool,
      roundLength: ROUND_LENGTH,
      maxExtraTurns: config.modeId === 'teacher' ? 0 : 3,
      maxRequeuesPerKey: 2
    });

    el.gameScreen.classList.toggle('mode-teacher', config.modeId === 'teacher');
    prepareTurn(false);
  }

  function prepareTurn(animate = false) {
    clearRetryTimer();
    cancelDrag(false);

    const item = session.current();
    if (!item) {
      finishRound();
      return;
    }

    const range = getRange();
    phase = 'answering';
    canAdvance = false;
    hadMissThisTurn = false;
    missCountThisTurn = 0;
    currentTurn = parseTurnKey(item.key);

    const swap = EskariUI.beginSwap([el.sortWorkspace, el.seqWorkspace], { animate });
    renderProgress();
    el.stageCard.classList.remove('state-correct', 'state-teacher-focus', 'state-retry');
    el.btnCheck.classList.remove('is-chosen', 'pressed');

    if (currentTurn.kind === 'sort') {
      el.seqWorkspace.classList.add('hidden');
      el.sortWorkspace.classList.remove('hidden');

      const scrambled = scrambleNonTrivial(currentTurn.expected);
      sortBank = scrambled.map((val, idx) => ({ id: idx, val }));
      sortSlots = Array(SORT_COUNT).fill(null);
      misplacedMask = Array(SORT_COUNT).fill(false);

      buildJarjestaDOM();
      renderJarjestaState(null);
    } else {
      el.sortWorkspace.classList.add('hidden');
      el.seqWorkspace.classList.remove('hidden');
      renderSeqTiles('initial');
    }
    swap.commit();

    el.nextBar.classList.add('hidden');

    if (config.modeId === 'teacher') {
      el.confirmBar.classList.add('hidden');
      el.keypad.classList.add('hidden');
      el.teacherBar.classList.remove('hidden');
      el.btnGmReveal.classList.remove('hidden');
      el.btnGmNext.classList.add('hidden');
    } else if (currentTurn.kind === 'sort') {
      el.teacherBar.classList.add('hidden');
      el.keypad.classList.add('hidden');
      el.confirmBar.classList.remove('hidden');
      el.btnCheck.disabled = true;
    } else {
      el.teacherBar.classList.add('hidden');
      el.confirmBar.classList.add('hidden');
      el.keypad.classList.remove('hidden');
      buildKeypad(range);
    }
  }

  function enableAdvanceNextFrame() {
    canAdvance = false;
    requestAnimationFrame(() => {
      if (phase === 'verified') canAdvance = true;
    });
  }

  function completeCorrectPlayerTurn(chosenBtn = null) {
    clearRetryTimer();
    cancelDrag(false);
    phase = 'verified';

    session.record({ correct: !hadMissThisTurn, assisted: false });
    renderProgress();

    el.stageCard.classList.remove('state-retry');
    el.stageCard.classList.add('state-correct');

    if (currentTurn.kind === 'sort') {
      renderJarjestaState('correct');
      EskariUI.markChosen(el.btnCheck);
    } else {
      renderSeqTiles('correct');
      setKeypadDisabled(true);
      EskariUI.markChosen(chosenBtn);
    }

    el.confirmBar.classList.add('hidden');
    el.keypad.classList.add('hidden');
    el.nextBar.classList.remove('hidden');
    enableAdvanceNextFrame();
  }

  function handleSortConfirm() {
    if (phase !== 'answering' && phase !== 'retry') return;
    if (config.modeId !== 'player' || currentTurn.kind !== 'sort') return;
    if (sortSlots.some(s => s === null) || misplacedMask.some(Boolean)) return;

    let allCorrect = true;
    let lockedCount = 0;
    const wrongIndices = [];

    for (let i = 0; i < SORT_COUNT; i++) {
      if (sortSlots[i].val === currentTurn.expected[i]) {
        sortSlots[i].locked = true;
        lockedCount += 1;
      } else {
        allCorrect = false;
        wrongIndices.push(i);
      }
    }

    if (allCorrect) {
      completeCorrectPlayerTurn();
      return;
    }

    hadMissThisTurn = true;
    missCountThisTurn += 1;
    phase = 'retry';
    el.stageCard.classList.add('state-retry');

    misplacedMask = Array(SORT_COUNT).fill(false);
    for (const idx of wrongIndices) misplacedMask[idx] = true;
    renderJarjestaState(null);

    clearRetryTimer();
    retryClearTimer = setTimeout(() => {
      retryClearTimer = 0;
      if (phase !== 'retry') return;

      for (const idx of wrongIndices) sortSlots[idx] = null;
      misplacedMask = Array(SORT_COUNT).fill(false);

      if (missCountThisTurn >= 2 && lockedCount === 0) {
        const anchorVal = currentTurn.expected[0];
        const anchorTile = sortBank.find(t => t.val === anchorVal);
        if (anchorTile) {
          sortSlots[0] = { bankId: anchorTile.id, val: anchorTile.val, locked: true };
        }
      }

      renderJarjestaState(null);
    }, MISPLACED_FLASH_MS);
  }

  function handleKeypadTap(val, btn) {
    if (phase !== 'answering' && phase !== 'retry') return;
    if (config.modeId !== 'player' || currentTurn.kind === 'sort') return;
    if (EskariUI.isSwapping(el.seqWorkspace)) return;

    if (val === currentTurn.target) {
      completeCorrectPlayerTurn(btn);
      return;
    }

    hadMissThisTurn = true;
    missCountThisTurn += 1;
    phase = 'retry';

    btn.classList.add('wrong');
    btn.disabled = true;
    el.stageCard.classList.add('state-retry');

    renderSeqTiles('retry');
  }

  function revealForTeacher() {
    if (phase !== 'answering' && phase !== 'retry') return;
    if (EskariUI.isSwapping(el.sortWorkspace) || EskariUI.isSwapping(el.seqWorkspace)) return;
    clearRetryTimer();
    cancelDrag(false);
    phase = 'verified';

    session.record({ correct: true, assisted: false });
    renderProgress();

    el.stageCard.classList.remove('state-retry');
    el.stageCard.classList.add('state-teacher-focus');

    if (currentTurn.kind === 'sort') renderJarjestaState('teacher');
    else renderSeqTiles('teacher');

    el.btnGmReveal.classList.add('hidden');
    el.btnGmNext.classList.remove('hidden');
    enableAdvanceNextFrame();
  }

  function nextTurn() {
    if (phase !== 'verified' || !canAdvance) return;
    canAdvance = false;
    if (session.isDone()) finishRound();
    else prepareTurn(true);
  }

  function finishRound() {
    clearRetryTimer();
    cancelDrag(false);
    phase = 'idle';
    canAdvance = false;
    endScreenCtrl.show();
  }

  EskariUI.bindFastTap(el.btnCheck, handleSortConfirm);
  EskariUI.bindFastTap(el.btnNext, nextTurn);
  EskariUI.bindFastTap(el.btnGmReveal, revealForTeacher);
  EskariUI.bindFastTap(el.btnGmNext, nextTurn);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!el.endScreen.classList.contains('hidden')) return;
      if (el.exitModal.classList.contains('hidden')) exitModalCtrl.open();
      else exitModalCtrl.close();
      return;
    }
    if (!el.exitModal.classList.contains('hidden')) return;
    if (!el.endScreen.classList.contains('hidden')) {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        if (endScreenCtrl.canReplay()) startRound();
        else window.location.assign('../../index.html');
      }
      return;
    }

    if (phase === 'answering' || phase === 'retry') {
      if (config.modeId === 'teacher') {
        if (e.code === 'Space' || e.key === 'Enter') {
          e.preventDefault();
          revealForTeacher();
        }
        return;
      }

      if (currentTurn && currentTurn.kind === 'sort') {
        if (/^[1-4]$/.test(e.key)) {
          const idx = Number(e.key) - 1;
          if (idx < sortBank.length) {
            e.preventDefault();
            placeBankTileInFirstEmpty(sortBank[idx].id);
          }
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          for (let i = SORT_COUNT - 1; i >= 0; i--) {
            if (sortSlots[i] && !sortSlots[i].locked) {
              returnSlotToBank(i);
              break;
            }
          }
        } else if ((e.code === 'Space' || e.key === 'Enter') && !el.btnCheck.disabled) {
          e.preventDefault();
          handleSortConfirm();
        }
      } else if (/^[1-5]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx < activeKeypadChoices.length) {
          const matchVal = activeKeypadChoices[idx];
          const btn = keypadBtns[idx];
          if (btn && !btn.disabled) {
            e.preventDefault();
            handleKeypadTap(matchVal, btn);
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

  startRound();
})();
