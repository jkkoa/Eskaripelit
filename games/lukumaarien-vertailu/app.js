/* Vertailu — Game Engine (v8 Final)
 * Direct launch from Hub config, Finite 8 rounds, §6 visual magnitude icon in #task-pill,
 * §6 1-to-1 ThinkMath align-strip scaffold on miss in Enemmän/Vähemmän AND > = <,
 * muted ⌂ exit modal, T-Rex End screen.
 */
(() => {
  const { EskariUI, EskariScheduler, EskariQuantities } = window;
  const GAME_ID = 'lukumaarien-vertailu';

  EskariUI.registerSW('../../sw.js');
  EskariUI.setLastGameId(GAME_ID);

  const ROUND_LENGTH = 8;

  const RANGES = {
    '1-5':  { id: '1-5',  min: 1, max: 5,  numbersOnly: false },
    '1-10': { id: '1-10', min: 1, max: 10, numbersOnly: false },
    '5-10': { id: '5-10', min: 5, max: 10, numbersOnly: false },
    '1-20': { id: '1-20', min: 1, max: 20, numbersOnly: true }
  };

  const saved = EskariUI.getGameConfig(GAME_ID);
  const config = {
    rangeId: saved.range || '1-5',
    formats: new Set(Array.isArray(saved.formats) && saved.formats.length ? saved.formats : ['subgroups', 'dots', 'tenframe', 'fingers', 'dice']),
    taskId: saved.task || 'more',
    modeId: saved.playMode === 'teacher' ? 'teacher' : 'player'
  };

  if (config.formats.has('fingers') && EskariQuantities && EskariQuantities.ready && typeof EskariUI.waitForReady === 'function') {
    EskariUI.waitForReady(EskariQuantities.ready);
  }

  const el = {
    gameScreen: document.getElementById('game-screen'),
    progressDots: document.getElementById('progress-dots'),
    taskPill: document.getElementById('task-pill'),
    btnExit: document.getElementById('btn-exit'),

    cardLeft: document.getElementById('card-left'),
    cardRight: document.getElementById('card-right'),
    stimLeft: document.getElementById('stim-left'),
    stimRight: document.getElementById('stim-right'),
    badgeLeft: document.getElementById('badge-left'),
    badgeRight: document.getElementById('badge-right'),
    alignLeft: document.getElementById('align-left'),
    alignRight: document.getElementById('align-right'),

    compareSlot: document.getElementById('compare-slot'),
    slotPlaceholder: document.getElementById('slot-placeholder'),
    slotStick: document.getElementById('slot-stick'),

    symbolBar: document.getElementById('symbol-bar'),
    symbolBtns: Array.from(document.querySelectorAll('#symbol-bar .sym-btn')),
    nextBar: document.getElementById('next-bar'),
    btnNext: document.getElementById('btn-next'),
    teacherBar: document.getElementById('teacher-bar'),
    btnGmReveal: document.getElementById('btn-gm-reveal'),
    btnGmNext: document.getElementById('btn-gm-next'),

    exitModal: document.getElementById('exit-modal'),
    endScreen: document.getElementById('end-screen')
  };

  /* Static icons & shared modals */
  el.btnNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;
  el.btnGmNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;

  const exitModalCtrl = EskariUI.wireExitModal({
    triggerBtn: el.btnExit,
    modal: el.exitModal,
    onConfirm: () => {
      EskariUI.clearSwap([
        el.stimLeft, el.stimRight,
        el.badgeLeft, el.badgeRight,
        el.alignLeft, el.alignRight,
        el.slotStick
      ]);
      EskariUI.goHome();
    }
  });

  const endScreenCtrl = EskariUI.createEndScreen({
    container: el.endScreen,
    gameId: GAME_ID,
    onReplay: startRound
  });

  /* Clear visual magnitude icons for non-readers inside #task-pill (1-dot vs 4-dot mini-cards) */
  const MAG_ICON_MORE = `
    <svg class="mag-icon" viewBox="0 0 46 26" aria-hidden="true">
      <rect x="1.5" y="3" width="18" height="20" rx="5" fill="var(--surface)" stroke="var(--muted-ink)" stroke-width="1.8" />
      <circle cx="10.5" cy="13" r="2.4" fill="var(--muted-ink)" />
      <rect x="24.5" y="1.5" width="20" height="23" rx="5.5" fill="var(--brand)" stroke="var(--ink-line)" stroke-width="1.8" />
      <circle cx="30.5" cy="9" r="2.3" fill="#FFFFFF" />
      <circle cx="38.5" cy="9" r="2.3" fill="#FFFFFF" />
      <circle cx="30.5" cy="17" r="2.3" fill="#FFFFFF" />
      <circle cx="38.5" cy="17" r="2.3" fill="#FFFFFF" />
    </svg>`;

  const MAG_ICON_LESS = `
    <svg class="mag-icon" viewBox="0 0 46 26" aria-hidden="true">
      <rect x="1.5" y="1.5" width="20" height="23" rx="5.5" fill="var(--brand)" stroke="var(--ink-line)" stroke-width="1.8" />
      <circle cx="11.5" cy="13" r="2.8" fill="#FFFFFF" />
      <rect x="26.5" y="3" width="18" height="20" rx="5" fill="var(--surface)" stroke="var(--muted-ink)" stroke-width="1.8" />
      <circle cx="32.2" cy="9.5" r="2" fill="var(--muted-ink)" />
      <circle cx="38.8" cy="9.5" r="2" fill="var(--muted-ink)" />
      <circle cx="32.2" cy="16.5" r="2" fill="var(--muted-ink)" />
      <circle cx="38.8" cy="16.5" r="2" fill="var(--muted-ink)" />
    </svg>`;

  const STICK_SVG = {
    gt: `<svg viewBox="0 0 100 100" class="rel-svg" aria-hidden="true"><polyline points="24,20 76,50 24,80"></polyline></svg>`,
    eq: `<svg viewBox="0 0 100 100" class="rel-svg" aria-hidden="true"><line x1="20" y1="36" x2="80" y2="36"></line><line x1="20" y1="64" x2="80" y2="64"></line></svg>`,
    lt: `<svg viewBox="0 0 100 100" class="rel-svg" aria-hidden="true"><polyline points="76,20 24,50 76,80"></polyline></svg>`
  };

  function renderAlignStrip(n, maxRange) {
    const twoRows = maxRange > 10;
    const perRow = 10;
    const dotR = 7.5;
    const step = 22;
    const groupGap = 14;
    const padX = 12;
    const rowY1 = twoRows ? 14 : 16;
    const rowY2 = 38;
    const W = padX * 2 + (perRow - 1) * step + groupGap;
    const H = twoRows ? 52 : 32;

    let dots = '';
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / perRow);
      const col = i % perRow;
      const cx = padX + col * step + (col >= 5 ? groupGap : 0);
      const cy = row === 0 ? rowY1 : rowY2;
      dots += `<circle cx="${cx}" cy="${cy}" r="${dotR}" fill="var(--ink)" />`;
    }

    return `<svg viewBox="0 0 ${W} ${H}" class="align-svg${twoRows ? ' two-row' : ''}" aria-hidden="true">${dots}</svg>`;
  }

  function getRange() {
    return RANGES[config.rangeId] || RANGES['1-5'];
  }

  function getActiveFormats() {
    const range = getRange();
    if (range.numbersOnly) return ['numeral'];
    return Array.from(config.formats);
  }

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function buildPairPool(range, allowEqual) {
    const { min, max } = range;
    const span = max - min;
    const equals = [];
    const close = [];
    const wide = [];

    for (let a = min; a <= max; a++) {
      if (allowEqual) equals.push(`${a}-${a}`);
      for (let b = a + 1; b <= max; b++) {
        const diff = b - a;
        if (diff <= (span <= 5 ? 1 : 2)) close.push(`${a}-${b}`);
        else wide.push(`${a}-${b}`);
      }
    }

    const picked = [];
    const addFrom = (src, count) => {
      const sh = shuffle(src);
      for (let i = 0; i < count && i < sh.length; i++) picked.push(sh[i]);
    };

    if (allowEqual) {
      addFrom(equals, 2);
      addFrom(close, 3);
      addFrom(wide, 3);
    } else {
      addFrom(close, 4);
      addFrom(wide, 4);
    }

    const all = shuffle([...close, ...wide, ...(allowEqual ? equals : [])]);
    for (const k of all) {
      if (picked.length >= ROUND_LENGTH) break;
      if (!picked.includes(k)) picked.push(k);
    }

    return picked;
  }

  function pickFormatsForPair(active) {
    if (active.length <= 1) {
      const f = active[0] || 'numeral';
      return [f, f];
    }
    const left = active[Math.floor(Math.random() * active.length)];
    if (Math.random() < 0.68) {
      const others = active.filter(f => f !== left);
      const right = others[Math.floor(Math.random() * others.length)];
      return [left, right];
    }
    return [left, left];
  }

  const advanceGate = EskariUI.createAdvanceGate(450);
  let session = null;
  let phase = 'idle';
  let leftVal = 1;
  let rightVal = 1;
  let leftFmt = 'numeral';
  let rightFmt = 'numeral';
  let correctRel = 'gt';
  let hadMissThisTurn = false;
  let lastSideBias = null;
  let sameSideStreak = 0;

  function pickSideLeftLarger() {
    let leftLarger = Math.random() < 0.5;
    if (sameSideStreak >= 2 && leftLarger === lastSideBias) leftLarger = !leftLarger;
    if (leftLarger === lastSideBias) sameSideStreak += 1;
    else {
      lastSideBias = leftLarger;
      sameSideStreak = 1;
    }
    return leftLarger;
  }

  function renderProgress() {
    EskariUI.renderProgressDots(el.progressDots, session.progress());
  }

  function startRound() {
    endScreenCtrl.hide();
    const range = getRange();
    const allowEqual = config.taskId === 'symbol';
    const pool = buildPairPool(range, allowEqual);

    session = EskariScheduler.createSession({
      pool,
      roundLength: ROUND_LENGTH,
      maxExtraTurns: config.modeId === 'teacher' ? 0 : 3,
      maxRequeuesPerKey: 2
    });

    lastSideBias = null;
    sameSideStreak = 0;

    el.gameScreen.classList.toggle('mode-teacher', config.modeId === 'teacher');
    el.gameScreen.classList.toggle('is-card-tap', config.modeId === 'player' && config.taskId !== 'symbol');

    if (config.taskId === 'more') {
      el.taskPill.innerHTML = `${MAG_ICON_MORE}<span>Enemmän</span>`;
      el.taskPill.classList.remove('hidden');
    } else if (config.taskId === 'less') {
      el.taskPill.innerHTML = `${MAG_ICON_LESS}<span>Vähemmän</span>`;
      el.taskPill.classList.remove('hidden');
    } else {
      el.taskPill.classList.add('hidden');
    }

    prepareTurn(false);
  }

  function resetSlotVisuals() {
    const isCardTapTask = config.taskId !== 'symbol';
    el.compareSlot.classList.remove('filled', 'teacher');
    el.compareSlot.classList.toggle('quiet', isCardTapTask);
    el.slotPlaceholder.classList.toggle('hidden', isCardTapTask);
    el.slotStick.classList.add('hidden');
  }

  function showSlotVisual(rel, isTeacher) {
    el.compareSlot.classList.remove('quiet');
    el.compareSlot.classList.add('filled');
    el.compareSlot.classList.toggle('teacher', isTeacher);
    el.slotPlaceholder.classList.add('hidden');
    el.slotStick.innerHTML = STICK_SVG[rel] || STICK_SVG.eq;
    el.slotStick.classList.remove('hidden');
  }

  function resetTurnUI() {
    const isPlayer = config.modeId === 'player';
    const isCardTap = isPlayer && config.taskId !== 'symbol';

    el.cardLeft.classList.remove('state-correct', 'state-teacher-focus', 'state-retry', 'state-wrong', 'pressed');
    el.cardRight.classList.remove('state-correct', 'state-teacher-focus', 'state-retry', 'state-wrong', 'pressed');
    el.cardLeft.classList.toggle('tappable', isCardTap);
    el.cardRight.classList.toggle('tappable', isCardTap);

    el.badgeLeft.classList.add('hidden');
    el.badgeRight.classList.add('hidden');
    el.badgeLeft.classList.remove('neutral', 'teacher');
    el.badgeRight.classList.remove('neutral', 'teacher');

    el.alignLeft.classList.add('hidden');
    el.alignRight.classList.add('hidden');

    resetSlotVisuals();

    for (const btn of el.symbolBtns) {
      btn.classList.remove('wrong', 'pressed', 'is-chosen');
      btn.disabled = false;
    }

    el.nextBar.classList.add('hidden');

    if (!isPlayer) {
      el.symbolBar.classList.add('hidden');
      el.teacherBar.classList.remove('hidden');
      el.btnGmReveal.classList.remove('hidden');
      el.btnGmNext.classList.add('hidden');
    } else if (config.taskId === 'symbol') {
      el.symbolBar.classList.remove('hidden');
      el.teacherBar.classList.add('hidden');
    } else {
      el.symbolBar.classList.add('hidden');
      el.teacherBar.classList.add('hidden');
    }
  }

  function prepareTurn(animate = false) {
    const item = session.current();
    if (!item) {
      finishRound();
      return;
    }

    phase = 'answering';
    advanceGate.reset();
    hadMissThisTurn = false;

    const [aStr, bStr] = String(item.key).split('-');
    const a = Number(aStr);
    const b = Number(bStr);

    if (a === b) {
      leftVal = a;
      rightVal = b;
      correctRel = 'eq';
    } else if (pickSideLeftLarger()) {
      leftVal = b;
      rightVal = a;
      correctRel = 'gt';
    } else {
      leftVal = a;
      rightVal = b;
      correctRel = 'lt';
    }

    const activeFormats = getActiveFormats();
    [leftFmt, rightFmt] = pickFormatsForPair(activeFormats);

    const swap = EskariUI.beginSwap([
      el.stimLeft, el.stimRight,
      el.badgeLeft, el.badgeRight,
      el.alignLeft, el.alignRight,
      el.slotStick
    ], { animate });
    renderProgress();
    resetTurnUI();

    el.stimLeft.innerHTML = EskariQuantities.render(leftVal, leftFmt);
    el.stimRight.innerHTML = EskariQuantities.render(rightVal, rightFmt);
    swap.commit();
  }

  function showAlignScaffold() {
    const maxRange = getRange().max;
    el.alignLeft.innerHTML = renderAlignStrip(leftVal, maxRange);
    el.alignRight.innerHTML = renderAlignStrip(rightVal, maxRange);
    el.alignLeft.classList.remove('hidden');
    el.alignRight.classList.remove('hidden');
  }

  function revealComparison(isTeacher) {
    const focusClass = isTeacher ? 'state-teacher-focus' : 'state-correct';

    el.cardLeft.classList.remove('tappable', 'state-retry', 'state-wrong');
    el.cardRight.classList.remove('tappable', 'state-retry', 'state-wrong');

    if (correctRel === 'eq') {
      el.cardLeft.classList.add(focusClass);
      el.cardRight.classList.add(focusClass);
    } else {
      const targetIsLeft = config.taskId === 'less'
        ? (leftVal < rightVal)
        : (leftVal > rightVal);
      (targetIsLeft ? el.cardLeft : el.cardRight).classList.add(focusClass);
    }

    showSlotVisual(correctRel, isTeacher);

    const leftTarget = correctRel === 'eq' || (config.taskId === 'less' ? leftVal < rightVal : leftVal > rightVal);
    const rightTarget = correctRel === 'eq' || (config.taskId === 'less' ? rightVal < leftVal : rightVal > leftVal);

    if (leftFmt !== 'numeral') {
      el.badgeLeft.textContent = String(leftVal);
      el.badgeLeft.classList.toggle('teacher', isTeacher && leftTarget);
      el.badgeLeft.classList.toggle('neutral', !leftTarget);
      el.badgeLeft.classList.remove('hidden');
    }
    if (rightFmt !== 'numeral') {
      el.badgeRight.textContent = String(rightVal);
      el.badgeRight.classList.toggle('teacher', isTeacher && rightTarget);
      el.badgeRight.classList.toggle('neutral', !rightTarget);
      el.badgeRight.classList.remove('hidden');
    }
  }

  function completeCorrectPlayerTurn(chosenBtn = null) {
    phase = 'verified';
    session.record({ correct: !hadMissThisTurn, assisted: false });
    renderProgress();

    for (const btn of el.symbolBtns) btn.disabled = true;
    EskariUI.markChosen(chosenBtn);

    revealComparison(false);

    el.symbolBar.classList.add('hidden');
    el.nextBar.classList.remove('hidden');
    advanceGate.arm();
  }

  function handleMiss(wrongTargetEl) {
    hadMissThisTurn = true;
    phase = 'retry';

    if (wrongTargetEl) {
      if (wrongTargetEl.classList.contains('compare-card')) {
        wrongTargetEl.classList.add('state-wrong');
        wrongTargetEl.classList.remove('tappable');
      } else {
        wrongTargetEl.classList.add('wrong');
        wrongTargetEl.disabled = true;
      }
    }

    if (!el.cardLeft.classList.contains('state-wrong')) el.cardLeft.classList.add('state-retry');
    if (!el.cardRight.classList.contains('state-wrong')) el.cardRight.classList.add('state-retry');

    // §6 fix: show ThinkMath 1-to-1 aligned dot scaffold on miss in Enemmän / Vähemmän AND > = <
    showAlignScaffold();
  }

  function handleSymbolTap(rel, btn) {
    if (phase !== 'answering' && phase !== 'retry') return;
    if (config.modeId !== 'player' || config.taskId !== 'symbol') return;
    if (EskariUI.isSwapping(el.stimLeft) || EskariUI.isSwapping(el.stimRight)) return;

    if (rel === correctRel) completeCorrectPlayerTurn(btn);
    else handleMiss(btn);
  }

  function handleCardTap(side, cardEl) {
    if (phase !== 'answering' && phase !== 'retry') return;
    if (config.modeId !== 'player' || config.taskId === 'symbol') return;
    if (EskariUI.isSwapping(el.stimLeft) || EskariUI.isSwapping(el.stimRight)) return;
    if (cardEl.classList.contains('state-wrong')) return;

    const isCorrect = config.taskId === 'more'
      ? (side === 'left' ? leftVal > rightVal : rightVal > leftVal)
      : (side === 'left' ? leftVal < rightVal : rightVal < leftVal);

    if (isCorrect) completeCorrectPlayerTurn();
    else handleMiss(cardEl);
  }

  function revealForTeacher() {
    if (phase !== 'answering') return;
    if (EskariUI.isSwapping(el.stimLeft) || EskariUI.isSwapping(el.stimRight)) return;
    phase = 'verified';

    session.record({ correct: true, assisted: false });
    renderProgress();
    revealComparison(true);

    el.btnGmReveal.classList.add('hidden');
    el.btnGmNext.classList.remove('hidden');
    advanceGate.arm();
  }

  function nextTurn() {
    if (phase !== 'verified' || !advanceGate.ready()) return;
    advanceGate.reset();
    if (session.isDone()) finishRound();
    else prepareTurn(true);
  }

  function finishRound() {
    phase = 'idle';
    advanceGate.reset();
    endScreenCtrl.show();
  }

  for (const btn of el.symbolBtns) {
    EskariUI.bindFastTap(btn, () => {
      if (btn.disabled) return;
      handleSymbolTap(btn.dataset.rel, btn);
    });
  }

  EskariUI.bindFastTap(el.cardLeft, () => handleCardTap('left', el.cardLeft), {
    guard: () => el.cardLeft.classList.contains('tappable') && !EskariUI.isSwapping(el.stimLeft)
  });
  EskariUI.bindFastTap(el.cardRight, () => handleCardTap('right', el.cardRight), {
    guard: () => el.cardRight.classList.contains('tappable') && !EskariUI.isSwapping(el.stimRight)
  });

  EskariUI.bindFastTap(el.btnNext, nextTurn, { on: 'up', guard: () => advanceGate.ready() });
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
      if (config.modeId === 'teacher' && (e.code === 'Space' || e.key === 'Enter')) {
        e.preventDefault();
        revealForTeacher();
      } else if (config.modeId === 'player') {
        if (config.taskId === 'symbol') {
          const map = { '>': 'gt', '1': 'gt', '=': 'eq', '2': 'eq', '<': 'lt', '3': 'lt' };
          const rel = map[e.key];
          if (rel) {
            const btn = el.symbolBtns.find(b => b.dataset.rel === rel);
            if (btn && !btn.disabled) {
              e.preventDefault();
              handleSymbolTap(rel, btn);
            }
          }
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          handleCardTap('left', el.cardLeft);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          handleCardTap('right', el.cardRight);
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
