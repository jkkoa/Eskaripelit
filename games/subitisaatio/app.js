/* Subitisaatio — Game Engine
 * Direct launch from Hub config, Finite 8 rounds, flash curtain + manual → Next,
 * tappable ? curtain peek, muted ⌂ exit modal, static T-Rex End screen.
 */
(() => {
  const { EskariUI, EskariScheduler, EskariQuantities } = window;
  const GAME_ID = 'subitisaatio';
  EskariUI.setLastGameId(GAME_ID);

  const ROUND_LENGTH = 8;

  const RANGES = {
    '1-5':  { id: '1-5',  min: 1, max: 5 },
    '1-10': { id: '1-10', min: 1, max: 10 }
  };

  const SPEEDS = {
    slow:   2000,
    normal: 1000,
    fast:   700
  };

  const saved = EskariUI.getGameConfig(GAME_ID);
  const config = {
    rangeId: saved.range || '1-5',
    formats: new Set(Array.isArray(saved.formats) && saved.formats.length ? saved.formats : ['subgroups', 'tenframe', 'dice']),
    speedId: saved.speed || 'slow'
  };

  const el = {
    gameScreen: document.getElementById('game-screen'),
    progressDots: document.getElementById('progress-dots'),
    btnPeek: document.getElementById('btn-peek'),
    btnExit: document.getElementById('btn-exit'),

    stageCard: document.getElementById('stage-card'),
    stimulusLayer: document.getElementById('stimulus-layer'),
    revealBadge: document.getElementById('reveal-badge'),
    flashBar: document.getElementById('flash-bar'),
    flashBarFill: document.getElementById('flash-bar-fill'),
    curtain: document.getElementById('curtain'),
    btnCurtainLook: document.getElementById('btn-curtain-look'),
    curtainQuestion: document.getElementById('curtain-question'),

    answerDock: document.querySelector('.answer-dock'),
    keypad: document.getElementById('keypad'),
    nextBar: document.getElementById('next-bar'),
    btnNext: document.getElementById('btn-next'),

    exitModal: document.getElementById('exit-modal'),
    endScreen: document.getElementById('end-screen')
  };

  /* Static icons & shared modals */
  EskariUI.decorateTopbarTool(el.btnPeek, EskariUI.ICON_EYE, 'pebble-1');
  el.btnCurtainLook.innerHTML = EskariUI.ICON_EYE;
  el.btnNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;

  const exitModalCtrl = EskariUI.wireExitModal({
    triggerBtn: el.btnExit,
    modal: el.exitModal,
    onConfirm: () => {
      clearFlashTimers();
      EskariUI.goHome();
    }
  });

  const endScreenCtrl = EskariUI.createEndScreen({
    container: el.endScreen,
    gameId: GAME_ID,
    onReplay: startRound
  });

  /* Game state */
  const advanceGate = EskariUI.createAdvanceGate(450);
  let session = null;
  let phase = 'idle'; // 'ready' | 'flashing' | 'answering' | 'retry' | 'verified'
  let currentValue = 1;
  let currentFormat = 'subgroups';
  let hadMissThisTurn = false;
  let missCountThisTurn = 0;
  let usedPeekThisTurn = false;
  let flashTimer = null;
  let flashRaf1 = null;
  let flashRaf2 = null;
  let keypadBtns = [];
  let stimulusMounted = false;

  function getRange() {
    return RANGES[config.rangeId] || RANGES['1-5'];
  }

  function getFlashMs() {
    return SPEEDS[config.speedId] || SPEEDS.slow;
  }

  function clearFlashTimers() {
    if (flashTimer) {
      clearTimeout(flashTimer);
      flashTimer = null;
    }
    if (flashRaf1) {
      cancelAnimationFrame(flashRaf1);
      flashRaf1 = null;
    }
    if (flashRaf2) {
      cancelAnimationFrame(flashRaf2);
      flashRaf2 = null;
    }
    el.flashBar.classList.remove('active');
    el.flashBarFill.style.transition = 'none';
    el.flashBarFill.style.transform = 'scaleX(0)';
  }

  function chooseFormatForTurn() {
    const active = Array.from(config.formats);
    if (active.length === 0) return 'subgroups';
    return active[Math.floor(Math.random() * active.length)];
  }

  function buildKeypad() {
    const range = getRange();
    const isSmall = range.max <= 5;
    const maxBtn = isSmall ? 5 : 10;

    el.answerDock.classList.toggle('compact', isSmall);

    const btns = [];
    const frag = document.createDocumentFragment();
    for (let n = 1; n <= maxBtn; n++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'num-btn';
      btn.dataset.num = String(n);
      btn.textContent = String(n);
      btn.disabled = true;
      EskariUI.bindFastTap(btn, () => {
        if (btn.disabled) return;
        handleAnswerTap(n, btn);
      });
      btns.push(btn);
      frag.appendChild(btn);
    }
    keypadBtns = btns;
    el.keypad.replaceChildren(frag);
  }

  function setKeypadEnabled(enabled) {
    for (let i = 0; i < keypadBtns.length; i++) {
      const btn = keypadBtns[i];
      btn.disabled = btn.classList.contains('wrong') ? true : !enabled;
    }
  }

  function resetKeypadVisuals() {
    for (let i = 0; i < keypadBtns.length; i++) {
      const btn = keypadBtns[i];
      btn.classList.remove('wrong', 'pressed', 'is-chosen');
      btn.disabled = true;
    }
  }

  function renderProgress() {
    EskariUI.renderProgressDots(el.progressDots, session.progress());
  }

  function startRound() {
    clearFlashTimers();
    endScreenCtrl.hide();

    const range = getRange();
    const pool = [];
    for (let n = range.min; n <= range.max; n++) pool.push(n);

    session = EskariScheduler.createSession({
      pool,
      roundLength: ROUND_LENGTH,
      maxExtraTurns: 3,
      maxRequeuesPerKey: 2
    });


    buildKeypad();
    el.keypad.classList.remove('hidden');
    el.nextBar.classList.add('hidden');
    el.btnPeek.classList.remove('hidden');

    prepareTurn();
  }

  function ensureStimulusMounted() {
    if (stimulusMounted) return;
    el.stimulusLayer.innerHTML = EskariQuantities.render(currentValue, currentFormat);
    el.stimulusLayer.classList.remove('is-swapping');
    stimulusMounted = true;
  }

  function prepareTurn() {
    clearFlashTimers();
    const item = session.current();
    if (!item) {
      finishRound();
      return;
    }

    phase = 'ready';
    advanceGate.reset();
    currentValue = item.key;
    currentFormat = chooseFormatForTurn();
    hadMissThisTurn = false;
    missCountThisTurn = 0;
    usedPeekThisTurn = false;
    stimulusMounted = false;

    renderProgress();

    el.stimulusLayer.classList.add('is-swapping');
    el.stimulusLayer.classList.remove('is-five-cue');
    el.stageCard.classList.remove('state-correct', 'state-retry');
    EskariUI.swapContent(el.revealBadge, () => {
      el.revealBadge.classList.add('hidden');
      el.revealBadge.classList.remove('assisted');
    });

    // Closes gently between questions, but fast after a flash (hiding the dots is part of the task)
    el.curtain.classList.add('is-turn-change');
    el.curtain.classList.remove('open');
    el.btnCurtainLook.classList.remove('hidden');
    el.curtainQuestion.classList.add('hidden');

    el.keypad.classList.remove('hidden');
    el.nextBar.classList.add('hidden');
    resetKeypadVisuals();
    el.btnPeek.disabled = true;
  }

  function runFlash(isPeek = false) {
    if (phase !== 'ready' && phase !== 'answering') return;
    clearFlashTimers();

    if (isPeek) usedPeekThisTurn = true;

    phase = 'flashing';
    const duration = getFlashMs();

    ensureStimulusMounted();

    el.btnCurtainLook.classList.add('hidden');
    el.curtainQuestion.classList.add('hidden');
    el.btnPeek.disabled = true;
    setKeypadEnabled(false);

    el.curtain.classList.remove('is-turn-change');
    el.curtain.classList.add('open');

    if (!EskariUI.prefersReducedMotion()) {
      el.flashBar.classList.add('active');
      el.flashBarFill.style.transition = 'none';
      el.flashBarFill.style.transform = 'scaleX(1)';
      flashRaf1 = requestAnimationFrame(() => {
        flashRaf1 = null;
        flashRaf2 = requestAnimationFrame(() => {
          flashRaf2 = null;
          if (phase !== 'flashing') return;
          el.flashBarFill.style.transition = `transform ${duration}ms linear`;
          el.flashBarFill.style.transform = 'scaleX(0)';
        });
      });
    }

    flashTimer = setTimeout(() => {
      flashTimer = null;
      el.flashBar.classList.remove('active');
      el.curtain.classList.remove('open');
      el.curtainQuestion.classList.remove('hidden');

      phase = 'answering';
      setKeypadEnabled(true);
      el.btnPeek.disabled = false;
    }, duration);
  }

  function handleAnswerTap(val, btn) {
    if (phase !== 'answering' && phase !== 'retry') return;

    if (val === currentValue) {
      phase = 'verified';
      session.record({ correct: !hadMissThisTurn, assisted: usedPeekThisTurn });
      renderProgress();

      setKeypadEnabled(false);
      EskariUI.showChosenThen(btn, () => {
        el.keypad.classList.add('hidden');
        el.nextBar.classList.remove('hidden');
      });
      el.btnPeek.disabled = true;

      el.curtain.classList.add('open');
      el.stageCard.classList.remove('state-retry');
      el.stageCard.classList.add('state-correct');

      el.revealBadge.textContent = String(currentValue);
      el.revealBadge.classList.remove('hidden', 'assisted');
      advanceGate.arm();
    } else {
      hadMissThisTurn = true;
      missCountThisTurn += 1;

      btn.classList.add('wrong');
      btn.disabled = true;
      el.btnPeek.disabled = true;

      el.curtain.classList.add('open');
      EskariUI.showRetry(el.stageCard);

      const isLargeRange = getRange().max > 5;
      if (isLargeRange && missCountThisTurn >= 3) {
        // Miss 3 calm assisted reveal so kids never stall on 1-10; scheduler re-queues at expanding lag
        phase = 'verified';
        session.record({ correct: false, assisted: true });
        renderProgress();
        setKeypadEnabled(false);

        if (currentValue > 5) {
          el.stimulusLayer.classList.add('is-five-cue');
        }
        el.revealBadge.textContent = String(currentValue);
        el.revealBadge.classList.add('assisted');
        el.revealBadge.classList.remove('hidden');

        el.keypad.classList.add('hidden');
        el.nextBar.classList.remove('hidden');
        advanceGate.arm();
        return;
      }

      phase = 'retry';
      if (isLargeRange && missCountThisTurn === 2 && currentValue > 5) {
        el.stimulusLayer.classList.add('is-five-cue');
      }
    }
  }

  function nextTurn() {
    if (phase !== 'verified' || !advanceGate.ready()) return;
    advanceGate.reset();
    if (session.isDone()) {
      finishRound();
    } else {
      prepareTurn();
    }
  }

  function finishRound() {
    clearFlashTimers();
    phase = 'idle';
    advanceGate.reset();
    endScreenCtrl.show();
  }

  /* Event listeners */
  EskariUI.bindFastTap(el.btnCurtainLook, (e) => {
    e.stopPropagation();
    runFlash(false);
  });

  // §6 fix: tapping the closed ? curtain during answering triggers a peek (runFlash(true))
  EskariUI.bindFastTap(el.curtain, () => {
    if (phase === 'ready') {
      runFlash(false);
    } else if (phase === 'answering') {
      runFlash(true);
    }
  });

  EskariUI.bindFastTap(el.btnPeek, () => {
    if (phase === 'answering') runFlash(true);
  });

  EskariUI.bindFastTap(el.btnNext, nextTurn, { on: 'up', guard: () => advanceGate.ready() });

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
    if (phase === 'ready') {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        runFlash(false);
      }
    } else if (phase === 'answering' || phase === 'retry') {
      if (/^[0-9]$/.test(e.key)) {
        const num = e.key === '0' ? 10 : Number(e.key);
        const btn = el.keypad.querySelector(`.num-btn[data-num="${num}"]`);
        if (btn && !btn.disabled) {
          e.preventDefault();
          handleAnswerTap(num, btn);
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
