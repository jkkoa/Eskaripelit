/* Tavut sekaisin — Evidence-Based Syllable Synthesis Puzzle Engine
 * Settings: Tavut (2 | 3+), Lisätavu (Ei | Kyllä, 3+ only), Kierros (8 | Vapaa ∞, forced to 8 in locked Lapsitila).
 * Dual input (tap-to-place + pointer-capture drag/swap/return) with build-then-check (✓).
 * Research-backed completion transition: brief hyphen bridge (O-ME-NA) → seamless merge to plain word (OMENA).
 * 3-step calm ochre scaffolding (zero red): preserves correct tiles in Sage; Miss 1 dims tried distractor
 * + pulses first empty slot; Miss 2 fades out distractor + ghost first-letter onset cue; Miss 3 assisted reveal.
 */
(() => {
  const { EskariUI, EskariAudio, EskariArt, EskariScheduler } = window;
  const GAME_ID = 'tavut-sekaisin';
  const ALL_WORDS = window.ESKARI_WORDS || [];
  const WORD_BY_ID = new Map(ALL_WORDS.map(w => [w.id, w]));
  const ALL_WORD_TEXTS = new Set(ALL_WORDS.map(w => w.syllables.join('')));
  EskariUI.setLastGameId(GAME_ID);

  const ROUND_LENGTH = 8;
  const MISPLACED_FLASH_MS = 700;
  const REVEAL_START_DELAY_MS = 340;
  const BRIDGE_HOLD_MS = 700;
  const GALLERY_BEAT_MS = 560;
  const VALID_SYL_MODES = new Set(['2', '3+']);
  const BACK_VOWELS = /[AOU]/;
  const FRONT_VOWELS = /[ÄÖY]/;
  const LOAN_LETTERS = /[BD]/;

  const saved = EskariUI.getGameConfig(GAME_ID);
  const config = {
    syllablesId: VALID_SYL_MODES.has(saved.syllables) ? saved.syllables : '2',
    distractorOn: saved.syllables === '3+' && saved.distractor === 'on',
    roundId: saved.round === 'vapaa' ? 'vapaa' : '8',
    playMode: saved.playMode === 'teacher' ? 'teacher' : 'player',
    audioId: saved.audio === 'off' ? 'off' : 'on'
  };

  const el = {
    gameScreen: document.getElementById('game-screen'),
    progressDots: document.getElementById('progress-dots'),
    btnSound: document.getElementById('btn-sound'),
    btnExit: document.getElementById('btn-exit'),

    stageCard: document.getElementById('stage-card'),
    wordImg: document.getElementById('word-img'),
    assemblyWrap: document.querySelector('.assembly-wrap'),
    slotRow: document.getElementById('slot-row'),
    wordReveal: document.getElementById('word-reveal'),
    bankRow: document.getElementById('bank-row'),
    dragGhost: document.getElementById('drag-ghost'),

    answerDock: document.querySelector('.answer-dock'),
    confirmBar: document.getElementById('confirm-bar'),
    btnCheck: document.getElementById('btn-check'),
    nextBar: document.getElementById('next-bar'),
    btnNext: document.getElementById('btn-next'),
    teacherBar: document.getElementById('teacher-bar'),
    btnGmReveal: document.getElementById('btn-gm-reveal'),
    btnGmNext: document.getElementById('btn-gm-next'),

    exitModal: document.getElementById('exit-modal'),
    endScreen: document.getElementById('end-screen')
  };

  /* Static icons, muted topbar utility pebbles & shared modals */
  EskariUI.decorateTopbarTool(el.btnSound, EskariUI.ICON_SOUND_ON, 'pebble-1');
  el.btnCheck.innerHTML = EskariUI.ICON_CHECK;
  el.btnNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;
  el.btnGmNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;

  function syncSoundButton() {
    const muted = EskariAudio.isMuted();
    EskariUI.RisoShapes.setBtnContent(el.btnSound, muted ? EskariUI.ICON_SOUND_OFF : EskariUI.ICON_SOUND_ON);
    el.btnSound.classList.toggle('muted', muted);
    el.btnSound.setAttribute('aria-pressed', String(!muted));
  }

  EskariUI.bindFastTap(el.btnSound, () => {
    EskariAudio.setMuted(!EskariAudio.isMuted());
    syncSoundButton();
  });

  const exitModalCtrl = EskariUI.wireExitModal({
    triggerBtn: el.btnExit,
    modal: el.exitModal,
    onConfirm: () => {
      clearAllTimers();
      cancelDrag(false);
      EskariUI.clearSwap([el.wordImg, el.assemblyWrap, el.bankRow]);
      EskariUI.goHome();
    }
  });

  const endScreenCtrl = EskariUI.createEndScreen({
    container: el.endScreen,
    gameId: GAME_ID,
    onReplay: startGame,
    compactMascot: true,
    hasGallery: true
  });

  /* ========================================================================
     PURE SYLLABLE ENGINE, DISTRACTOR GUARDRAILS & STRATIFIED ROUND BUILDER
     ======================================================================== */
  const UNIQUE_SYLLABLES = Array.from(new Set(ALL_WORDS.flatMap(w => w.syllables)));

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function getEligibleWords(sylMode = config.syllablesId) {
    if (sylMode === '2') {
      return ALL_WORDS.filter(w => w.syllables.length === 2);
    }
    return ALL_WORDS.filter(w => w.syllables.length >= 3);
  }

  function getVowelHarmony(str) {
    const hasBack = BACK_VOWELS.test(str);
    const hasFront = FRONT_VOWELS.test(str);
    if (hasBack && !hasFront) return 'back';
    if (hasFront && !hasBack) return 'front';
    if (hasBack && hasFront) return 'mixed';
    return 'neutral';
  }

  function formsKnownWord(syllables, slotIdx, candidate) {
    const copy = syllables.slice();
    copy[slotIdx] = candidate;
    return ALL_WORD_TEXTS.has(copy.join(''));
  }

  function isValidDistractor(word, candidate) {
    const syls = word.syllables;
    if (syls.includes(candidate)) return false;
    for (let i = 0; i < syls.length; i++) {
      if (formsKnownWord(syls, i, candidate)) return false;
    }
    return true;
  }

  function pickDistractor(word) {
    const syls = word.syllables;
    const wordText = syls.join('');
    const wordHarmony = getVowelHarmony(wordText);
    const hasLoan = LOAN_LETTERS.test(wordText);
    const minLen = Math.min(...syls.map(s => s.length));
    const maxLen = Math.max(...syls.map(s => s.length));

    const valid = UNIQUE_SYLLABLES.filter(cand => isValidDistractor(word, cand));

    const strict = valid.filter(cand => {
      if (!hasLoan && LOAN_LETTERS.test(cand)) return false;
      if (cand.length < Math.max(1, minLen - 1) || cand.length > maxLen + 1) return false;
      if (wordHarmony === 'back' || wordHarmony === 'front') {
        const ch = getVowelHarmony(cand);
        return ch === wordHarmony || ch === 'neutral';
      }
      return true;
    });

    if (strict.length > 0) {
      // Slightly prefer syllables sharing similar char length to word's median
      return strict[Math.floor(Math.random() * strict.length)];
    }

    const coreFallback = valid.filter(cand => hasLoan || !LOAN_LETTERS.test(cand));
    const pool = coreFallback.length > 0 ? coreFallback : valid;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function scrambleTilesNonTrivial(expectedSyls, distractor = null) {
    const expectedEntries = expectedSyls.map((text, targetIdx) => ({ text, isDistractor: false, targetIdx }));
    const allEntries = distractor
      ? expectedEntries.concat([{ text: distractor, isDistractor: true, targetIdx: -1 }])
      : expectedEntries;

    if (!distractor && expectedSyls.length === 2) {
      return [expectedEntries[1], expectedEntries[0]].map((e, id) => ({ ...e, id }));
    }

    const isSameOrder = (cand) => {
      const reals = cand.filter(e => !e.isDistractor);
      return reals.every((e, i) => e.text === expectedSyls[i]);
    };
    const isReversedOrder = (cand) => {
      const reals = cand.filter(e => !e.isDistractor);
      return reals.every((e, i) => e.text === expectedSyls[expectedSyls.length - 1 - i]);
    };

    for (let attempt = 0; attempt < 40; attempt++) {
      const cand = shuffle(allEntries);
      if (!isSameOrder(cand) && (expectedSyls.length < 3 || !isReversedOrder(cand))) {
        return cand.map((e, id) => ({ ...e, id }));
      }
    }

    // Deterministic fallback scramble (rotate by 1 + swap head/tail)
    const fallback = expectedEntries.slice(1).concat([expectedEntries[0]]);
    if (distractor) {
      fallback.splice(Math.floor(fallback.length / 2), 0, { text: distractor, isDistractor: true, targetIdx: -1 });
    }
    return fallback.map((e, id) => ({ ...e, id }));
  }

  function buildStratifiedPool(sylMode = config.syllablesId, openEnded = false) {
    const eligible = getEligibleWords(sylMode);
    if (openEnded) return shuffle(eligible);

    if (sylMode === '2') {
      return shuffle(eligible).slice(0, ROUND_LENGTH);
    }

    // 3+ mode: warm up on a 3-syllable word, then balance 3 (×4), 4 (×2), 5+ (×2) = 8 words
    const b3 = shuffle(eligible.filter(w => w.syllables.length === 3));
    const b4 = shuffle(eligible.filter(w => w.syllables.length === 4));
    const b5 = shuffle(eligible.filter(w => w.syllables.length >= 5));

    const warmup = b3.pop();
    const rest = shuffle([
      ...b3.slice(0, 3),
      ...b4.slice(0, 2),
      ...b5.slice(0, 2)
    ]);
    return warmup ? [warmup, ...rest] : shuffle(eligible).slice(0, ROUND_LENGTH);
  }

  /* ========================================================================
     RUNTIME STATE & TIMERS
     ======================================================================== */
  const advanceGate = EskariUI.createAdvanceGate(450);

  let session = null;
  let currentWord = null;
  let currentDistractor = null;
  let bankTiles = []; // [{ id, text, isDistractor, targetIdx }]
  let slots = [];     // [null | { bankId, text, isDistractor, locked }]
  let slotBtns = [];
  let bankBtns = [];
  let dimmedDistractorIds = new Set();
  let distractorEliminated = false;
  let hintFirstLetterSlotIdx = -1;
  let pulseSlotIdx = -1;

  let attempts = 0;
  let phase = 'idle'; // 'solving' | 'checking' | 'solved' | 'assisted' | 'teacher-wait' | 'teacher-revealed' | 'end'
  let timers = [];
  let solvedWords = [];
  let cardRenderToken = 0;

  let dragState = null;
  let dragRafId = 0;
  let dragPendingX = 0;
  let dragPendingY = 0;
  let dragHasMove = false;

  function scheduleTimer(fn, ms) {
    const t = setTimeout(() => {
      timers = timers.filter(id => id !== t);
      fn();
    }, ms);
    timers.push(t);
    return t;
  }

  function clearAllTimers() {
    timers.forEach(t => clearTimeout(t));
    timers = [];
  }

  function isInteractive() {
    return phase === 'solving' || phase === 'teacher-wait';
  }

  function getBridgeStepMs(sylCount) {
    if (sylCount <= 2) return 620;
    if (sylCount === 3) return 580;
    if (sylCount === 4) return 540;
    return 500;
  }

  /* ========================================================================
     GAME LIFECYCLE
     ======================================================================== */
  function startGame() {
    clearAllTimers();
    cancelDrag(false);
    endScreenCtrl.hide();
    EskariAudio.setMuted(config.audioId === 'off');
    if (config.audioId === 'on') EskariAudio.unlock();
    syncSoundButton();

    const openEnded = config.roundId === 'vapaa';
    const isTeacher = config.playMode === 'teacher';
    const words = buildStratifiedPool(config.syllablesId, openEnded);
    const pool = words.map(w => w.id);

    session = EskariScheduler.createSession({
      pool,
      roundLength: ROUND_LENGTH,
      openEnded,
      preserveOrder: true,
      maxExtraTurns: isTeacher ? 0 : 3
    });

    solvedWords = [];
    el.gameScreen.classList.toggle('mode-teacher', isTeacher);
    el.gameScreen.classList.toggle('has-long-words', config.syllablesId === '3+');
    el.progressDots.classList.toggle('hidden', openEnded);

    EskariArt.preloadIdle(words.slice(0, 10).map(w => w.id));
    loadCurrentCard(false);
  }

  function renderProgressDots() {
    if (!session) return;
    EskariUI.renderProgressDots(el.progressDots, session.progress());
  }

  function loadCurrentCard(animate = false) {
    if (animate && (!advanceGate.ready() || EskariUI.isSwapping(el.wordImg))) return;
    advanceGate.reset();
    clearAllTimers();
    cancelDrag(false);

    if (!session || session.isDone()) {
      showEndGallery();
      return;
    }

    const entry = session.current();
    currentWord = WORD_BY_ID.get(entry.key) || getEligibleWords()[0];
    const useDistractor = config.syllablesId === '3+' && config.distractorOn;
    currentDistractor = useDistractor ? pickDistractor(currentWord) : null;
    bankTiles = scrambleTilesNonTrivial(currentWord.syllables, currentDistractor);
    slots = Array(currentWord.syllables.length).fill(null);

    dimmedDistractorIds = new Set();
    distractorEliminated = false;
    hintFirstLetterSlotIdx = -1;
    pulseSlotIdx = -1;
    attempts = 0;

    const isTeacher = config.playMode === 'teacher';
    phase = isTeacher ? 'teacher-wait' : 'solving';

    renderProgressDots();

    el.wordImg.style.removeProperty('visibility');
    const imgSwap = EskariUI.beginSwap(el.wordImg, { animate });
    const stageSwap = EskariUI.beginSwap([el.assemblyWrap, el.bankRow], { animate });

    el.stageCard.classList.remove('state-correct', 'state-retry', 'state-teacher-focus');
    el.slotRow.classList.remove('is-hidden-for-reveal');
    el.wordReveal.classList.remove('is-visible', 'is-merged', 'is-assisted', 'is-teacher');
    el.wordReveal.classList.add('hidden');
    el.bankRow.classList.remove('is-faded');

    buildBoardDOM();
    syncBoardState();
    stageSwap.commit();

    const token = ++cardRenderToken;
    const altText = currentWord.syllables.join('').toLowerCase();
    const preloadNext = () => {
      if (token !== cardRenderToken || !session) return;
      const nextEntry = session.peekNext();
      if (nextEntry) EskariArt.preloadOne(nextEntry.key);
    };

    if (EskariArt.isDecoded(currentWord.id)) {
      el.wordImg.src = EskariArt.wordUrl(currentWord.id);
      el.wordImg.alt = altText;
      imgSwap.commit();
      preloadNext();
    } else {
      if (!animate) el.wordImg.style.visibility = 'hidden';
      const preloadDone = EskariArt.preloadOne(currentWord.id).then(({ url }) => {
        if (token !== cardRenderToken) {
          imgSwap.cancel();
          return;
        }
        el.wordImg.src = url;
        el.wordImg.alt = altText;
        el.wordImg.style.removeProperty('visibility');
        imgSwap.commit();
        preloadNext();
      });
      if (!animate && typeof EskariUI.waitForReady === 'function') {
        EskariUI.waitForReady(preloadDone);
      }
    }

    if (isTeacher) {
      el.confirmBar.classList.add('hidden');
      el.nextBar.classList.add('hidden');
      el.teacherBar.classList.remove('hidden');
      el.btnGmReveal.classList.remove('hidden');
      el.btnGmNext.classList.add('hidden');
    } else {
      el.teacherBar.classList.add('hidden');
      el.nextBar.classList.add('hidden');
      el.confirmBar.classList.remove('hidden');
      syncCheckButton();
    }
  }

  /* ========================================================================
     BOARD RENDERING (SLOTS, BANK, CHECK BUTTON)
     ======================================================================== */
  function buildBoardDOM() {
    const sylCount = currentWord.syllables.length;
    el.slotRow.classList.remove('len-2', 'len-3', 'len-4', 'len-5', 'len-6');
    el.slotRow.classList.add(`len-${sylCount}`);

    slotBtns = [];
    const slotFrag = document.createDocumentFragment();
    for (let i = 0; i < sylCount; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tavu-slot';
      btn.dataset.slot = String(i);
      attachTilePointerHandlers(btn, 'slot', i);
      slotBtns.push(btn);
      slotFrag.appendChild(btn);
    }
    el.slotRow.replaceChildren(slotFrag);

    el.bankRow.classList.remove('count-2', 'count-3', 'count-4', 'count-5', 'count-6', 'count-7');
    el.bankRow.classList.add(`count-${bankTiles.length}`);

    bankBtns = [];
    const bankFrag = document.createDocumentFragment();
    for (let i = 0; i < bankTiles.length; i++) {
      const tile = bankTiles[i];
      const cell = document.createElement('div');
      cell.className = 'bank-cell';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tavu-tile';
      btn.dataset.bankId = String(tile.id);
      btn.textContent = tile.text;
      btn.setAttribute('aria-label', tile.text);
      attachTilePointerHandlers(btn, 'bank', tile.id);

      bankBtns.push(btn);
      cell.appendChild(btn);
      bankFrag.appendChild(cell);
    }
    el.bankRow.replaceChildren(bankFrag);
  }

  function syncCheckButton() {
    const allFilled = slots.length > 0 && slots.every(s => s !== null);
    const wasReady = el.btnCheck.classList.contains('is-ready');
    el.btnCheck.disabled = !allFilled || phase !== 'solving';
    el.btnCheck.classList.toggle('is-ready', allFilled && phase === 'solving');
    if (allFilled && !wasReady && phase === 'solving') {
      // Restart subtle ready pop cleanly
      el.btnCheck.style.animation = 'none';
      void el.btnCheck.offsetWidth;
      el.btnCheck.style.removeProperty('animation');
    }
  }

  function syncBoardState(misplacedSet = null) {
    const firstEmpty = slots.findIndex(s => s === null);
    const usedIds = new Set(slots.filter(Boolean).map(s => s.bankId));

    for (let i = 0; i < slotBtns.length; i++) {
      const btn = slotBtns[i];
      const entry = slots[i];
      btn.classList.remove('is-filled', 'is-locked', 'is-misplaced', 'is-next-target', 'is-hint-pulse');

      if (entry) {
        btn.textContent = entry.text;
        btn.setAttribute('aria-label', entry.text);
        if (entry.locked) {
          btn.classList.add('is-locked');
          btn.disabled = true;
        } else if (misplacedSet && misplacedSet.has(i)) {
          btn.classList.add('is-misplaced');
          btn.disabled = true;
        } else {
          btn.classList.add('is-filled');
          btn.disabled = !isInteractive();
        }
      } else {
        btn.disabled = true;
        if (i === hintFirstLetterSlotIdx) {
          const firstChar = currentWord.syllables[i][0];
          const hint = document.createElement('span');
          hint.className = 'slot-hint-letter';
          hint.textContent = `${firstChar}_`;
          btn.replaceChildren(hint);
          btn.setAttribute('aria-label', `Tavu ${i + 1}, alkaa ${firstChar}`);
        } else {
          btn.textContent = '';
          btn.setAttribute('aria-label', `Tavu ${i + 1}`);
        }

        if (isInteractive()) {
          if (i === pulseSlotIdx) btn.classList.add('is-hint-pulse');
          else if (i === firstEmpty && pulseSlotIdx === -1) btn.classList.add('is-next-target');
        }
      }
    }

    for (let i = 0; i < bankBtns.length; i++) {
      const tile = bankTiles[i];
      const btn = bankBtns[i];
      const isUsed = usedIds.has(tile.id);
      const isEliminated = distractorEliminated && tile.isDistractor;
      const isDimmed = !isEliminated && dimmedDistractorIds.has(tile.id);

      btn.classList.toggle('is-used', isUsed);
      btn.classList.toggle('is-eliminated', isEliminated);
      btn.classList.toggle('is-distractor-dim', isDimmed);
      btn.disabled = !isInteractive() || isUsed || isEliminated;
    }

    if (phase === 'solving') {
      syncCheckButton();
    }
  }

  function triggerSlotLand(slotIdx) {
    const btn = slotBtns[slotIdx];
    if (!btn) return;
    btn.classList.remove('is-land');
    void btn.offsetWidth;
    btn.classList.add('is-land');
    if (EskariAudio && !EskariAudio.isMuted()) {
      EskariAudio.playSoftTap();
    }
  }

  /* ========================================================================
     DUAL INPUT: TAP-TO-PLACE + POINTER-CAPTURE DRAG / SWAP / RETURN
     ======================================================================== */
  function placeBankTileInFirstEmpty(bankId) {
    if (!isInteractive()) return;
    const tile = bankTiles.find(t => t.id === bankId);
    if (!tile || (distractorEliminated && tile.isDistractor)) return;
    if (slots.some(s => s && s.bankId === bankId)) return;
    const emptyIdx = slots.findIndex(s => s === null);
    if (emptyIdx === -1) return;

    slots[emptyIdx] = {
      bankId: tile.id,
      text: tile.text,
      isDistractor: tile.isDistractor,
      locked: false
    };
    if (emptyIdx === pulseSlotIdx) pulseSlotIdx = -1;
    syncBoardState();
    triggerSlotLand(emptyIdx);
  }

  function returnSlotToBank(slotIdx) {
    if (!isInteractive()) return;
    const entry = slots[slotIdx];
    if (!entry || entry.locked) return;
    slots[slotIdx] = null;
    syncBoardState();
  }

  function cancelDrag(clearClasses = true) {
    if (dragRafId) {
      cancelAnimationFrame(dragRafId);
      dragRafId = 0;
    }
    dragHasMove = false;
    el.dragGhost.classList.add('hidden');
    el.dragGhost.style.transform = '';
    if (clearClasses || dragState) {
      for (const s of slotBtns) s.classList.remove('is-drag-over', 'is-dragging-source', 'pressed');
      for (const b of bankBtns) b.classList.remove('is-dragging-source', 'pressed');
    }
    dragState = null;
  }

  function findHoveredSlot(clientX, clientY, rects) {
    const pad = 18;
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

  function flushDragFrame() {
    dragRafId = 0;
    if (!dragState || !dragState.active || !dragHasMove) return;
    dragHasMove = false;

    const tx = dragPendingX - dragState.offsetX;
    const ty = dragPendingY - dragState.offsetY;
    const scale = EskariUI.prefersReducedMotion() ? 1 : 1.06;
    el.dragGhost.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale})`;

    const hoverIdx = findHoveredSlot(dragPendingX, dragPendingY, dragState.slotRects);
    const validHover = hoverIdx >= 0 && (!slots[hoverIdx] || !slots[hoverIdx].locked) ? hoverIdx : -1;

    if (validHover !== dragState.hoveredSlotIdx) {
      if (dragState.hoveredSlotIdx >= 0) slotBtns[dragState.hoveredSlotIdx].classList.remove('is-drag-over');
      if (validHover >= 0) slotBtns[validHover].classList.add('is-drag-over');
      dragState.hoveredSlotIdx = validHover;
    }
  }

  function attachTilePointerHandlers(node, sourceType, idOrIdx) {
    let lastPointerAction = 0;

    node.addEventListener('pointerdown', (e) => {
      if (!EskariUI.isStageLive()) return;
      if (!EskariUI.isValidPointerDown(e)) return;
      if (dragState) return;
      if (!isInteractive()) return;

      let bankId;
      let text;
      let isDistractor = false;
      let sourceSlotIdx = -1;

      if (sourceType === 'bank') {
        bankId = idOrIdx;
        const tile = bankTiles.find(t => t.id === bankId);
        if (!tile || (distractorEliminated && tile.isDistractor)) return;
        if (slots.some(s => s && s.bankId === bankId)) return;
        text = tile.text;
        isDistractor = tile.isDistractor;
      } else {
        sourceSlotIdx = idOrIdx;
        const entry = slots[sourceSlotIdx];
        if (!entry || entry.locked) return;
        bankId = entry.bankId;
        text = entry.text;
        isDistractor = entry.isDistractor;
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
        text,
        isDistractor,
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
        el.dragGhost.textContent = dragState.text;
        el.dragGhost.style.width = `${dragState.width}px`;
        el.dragGhost.style.height = `${dragState.height}px`;
        el.dragGhost.classList.remove('hidden');
      }

      dragPendingX = e.clientX;
      dragPendingY = e.clientY;
      dragHasMove = true;
      if (!dragRafId) dragRafId = requestAnimationFrame(flushDragFrame);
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
        dragState.hoveredSlotIdx = (hoverIdx >= 0 && (!slots[hoverIdx] || !slots[hoverIdx].locked)) ? hoverIdx : -1;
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
          slots[targetIdx] = {
            bankId: st.bankId,
            text: st.text,
            isDistractor: st.isDistractor,
            locked: false
          };
          if (targetIdx === pulseSlotIdx) pulseSlotIdx = -1;
          syncBoardState();
          triggerSlotLand(targetIdx);
        }
      } else if (targetIdx >= 0) {
        if (targetIdx !== st.sourceSlotIdx) {
          const displaced = slots[targetIdx];
          slots[targetIdx] = slots[st.sourceSlotIdx];
          slots[st.sourceSlotIdx] = displaced;
          syncBoardState();
          triggerSlotLand(targetIdx);
        }
      } else {
        slots[st.sourceSlotIdx] = null;
        syncBoardState();
      }
    };

    node.addEventListener('pointerup', (e) => finishPointer(e, false));
    node.addEventListener('pointercancel', (e) => finishPointer(e, true));
    node.addEventListener('lostpointercapture', (e) => finishPointer(e, true));

    // Keyboard activation fallback (skip ghost clicks after touch)
    node.addEventListener('click', () => {
      if (performance.now() - lastPointerAction < 600) return;
      if (!EskariUI.isStageLive() || !isInteractive()) return;
      if (sourceType === 'bank') placeBankTileInFirstEmpty(idOrIdx);
      else returnSlotToBank(idOrIdx);
    });
  }

  /* ========================================================================
     VERIFICATION, GRADUATED OCHRE SCAFFOLDING & HYPHEN → WHOLE-WORD REVEAL
     ======================================================================== */
  function recordSolvedWord(word) {
    if (!solvedWords.some(w => w.id === word.id)) {
      solvedWords.push(word);
    }
  }

  function playHyphenBridgeReveal(word, styleMode, onDone) {
    // Build syllable spans separated by collapsing hyphen spans (O-ME-NA → OMENA)
    const syls = word.syllables;
    const textLen = syls.join('').length;
    el.wordReveal.classList.remove('len-med', 'len-long', 'is-merged', 'is-assisted', 'is-teacher', 'hidden');
    if (textLen >= 10) el.wordReveal.classList.add('len-long');
    else if (textLen >= 8) el.wordReveal.classList.add('len-med');
    if (styleMode === 'assisted') el.wordReveal.classList.add('is-assisted');
    else if (styleMode === 'teacher') el.wordReveal.classList.add('is-teacher');

    const frag = document.createDocumentFragment();
    const sylEls = [];
    syls.forEach((syl, idx) => {
      if (idx > 0) {
        const hy = document.createElement('span');
        hy.className = 'reveal-hyphen';
        hy.setAttribute('aria-hidden', 'true');
        hy.textContent = '-';
        frag.appendChild(hy);
      }
      const sp = document.createElement('span');
      sp.className = 'reveal-syl';
      sp.textContent = syl;
      sylEls.push(sp);
      frag.appendChild(sp);
    });
    el.wordReveal.replaceChildren(frag);
    el.wordReveal.setAttribute('aria-label', syls.join(''));

    // Crossfade slot row → hyphen bridge
    el.slotRow.classList.add('is-hidden-for-reveal');
    el.bankRow.classList.add('is-faded');
    void el.wordReveal.offsetWidth;
    el.wordReveal.classList.add('is-visible');

    const stepMs = getBridgeStepMs(syls.length);
    const reduced = EskariUI.prefersReducedMotion();

    if (reduced) {
      el.wordReveal.classList.add('is-merged');
      EskariAudio.playSyllable(2, 0);
      if (onDone) onDone();
      return;
    }

    // Step A: pulse each syllable left-to-right with rising pentatonic marimba chime
    sylEls.forEach((sp, idx) => {
      scheduleTimer(() => {
        sylEls.forEach(s => s.classList.remove('is-beat'));
        sp.classList.add('is-beat');
        EskariAudio.playSyllable(idx);
      }, REVEAL_START_DELAY_MS + idx * stepMs);
    });

    // Step B: clear last beat so hyphenated word (O-ME-NA) holds calmly, then glide hyphens shut (OMENA)
    const beatsEnd = REVEAL_START_DELAY_MS + syls.length * stepMs;
    scheduleTimer(() => {
      sylEls.forEach(s => s.classList.remove('is-beat'));
    }, beatsEnd);

    scheduleTimer(() => {
      el.wordReveal.classList.add('is-merged');
      if (onDone) onDone();
    }, beatsEnd + BRIDGE_HOLD_MS);
  }

  function handleCheckAnswer() {
    if (phase !== 'solving') return;
    if (!slots.every(s => s !== null)) return;
    if (EskariUI.isSwapping(el.wordImg)) return;

    attempts += 1;
    const expected = currentWord.syllables;
    const misplaced = new Set();
    let anyCorrectNew = false;

    for (let i = 0; i < expected.length; i++) {
      if (slots[i].text === expected[i]) {
        if (!slots[i].locked) anyCorrectNew = true;
        slots[i].locked = true;
      } else {
        misplaced.add(i);
        if (slots[i].isDistractor) {
          dimmedDistractorIds.add(slots[i].bankId);
        }
      }
    }

    if (misplaced.size === 0) {
      completePlayerCard(attempts === 1);
      return;
    }

    // Calm ochre feedback on misplaced tiles (never red, preserves correct locked tiles!)
    phase = 'checking';
    el.btnCheck.disabled = true;
    el.btnCheck.classList.remove('is-ready');
    EskariUI.showRetry(el.stageCard);
    EskariAudio.playSoftTap();
    syncBoardState(misplaced);

    if (attempts >= 3) {
      scheduleTimer(() => {
        completeAssistedCard();
      }, MISPLACED_FLASH_MS);
      return;
    }

    scheduleTimer(() => {
      if (phase !== 'checking') return;
      for (const idx of misplaced) {
        slots[idx] = null;
      }

      const firstOpen = slots.findIndex(s => s === null);
      if (attempts === 1) {
        // Miss 1: gentle left-to-right ochre pulse on first empty slot + dimmed distractor if tried
        pulseSlotIdx = firstOpen;
        hintFirstLetterSlotIdx = -1;
      } else if (attempts === 2) {
        // Miss 2: fade out/disable distractor completely + faint ghost onset letter on first unsolved slot
        if (currentDistractor) distractorEliminated = true;
        pulseSlotIdx = firstOpen;
        hintFirstLetterSlotIdx = firstOpen;
      }

      phase = 'solving';
      if (!anyCorrectNew && slots.every(s => s === null)) {
        // Reset retry state calmly while keeping pulse cue
      }
      syncBoardState();
    }, MISPLACED_FLASH_MS);
  }

  function completePlayerCard(wasFirstTryCorrect) {
    phase = 'solved';
    pulseSlotIdx = -1;
    hintFirstLetterSlotIdx = -1;

    el.stageCard.classList.remove('state-retry', 'state-teacher-focus');
    el.stageCard.classList.add('state-correct');
    syncBoardState();

    recordSolvedWord(currentWord);
    session.record({ correct: wasFirstTryCorrect });
    renderProgressDots();

    el.confirmBar.classList.add('hidden');
    el.nextBar.classList.remove('hidden');
    advanceGate.arm();

    playHyphenBridgeReveal(currentWord, 'solved');
  }

  function completeAssistedCard() {
    phase = 'assisted';
    pulseSlotIdx = -1;
    hintFirstLetterSlotIdx = -1;

    el.stageCard.classList.remove('state-correct', 'state-teacher-focus');
    el.stageCard.classList.add('state-retry');

    recordSolvedWord(currentWord);
    session.record({ correct: false, assisted: true });
    renderProgressDots();

    el.confirmBar.classList.add('hidden');
    el.nextBar.classList.remove('hidden');
    advanceGate.arm();

    playHyphenBridgeReveal(currentWord, 'assisted');
  }

  function handleTeacherReveal() {
    if (phase !== 'teacher-wait') return;
    if (EskariUI.isSwapping(el.wordImg)) return;
    phase = 'teacher-revealed';
    cancelDrag(false);

    el.stageCard.classList.add('state-teacher-focus');
    recordSolvedWord(currentWord);
    session.record({ correct: true });
    renderProgressDots();

    el.btnGmReveal.classList.add('hidden');
    el.btnGmNext.classList.remove('hidden');
    advanceGate.arm();

    playHyphenBridgeReveal(currentWord, 'teacher');
  }

  /* ========================================================================
     COMPACT 8-WORD TAPPABLE END GALLERY (plain whole word → tap beats syllables)
     ======================================================================== */
  function showEndGallery() {
    clearAllTimers();
    cancelDrag(false);
    phase = 'end';
    advanceGate.reset();

    const grid = endScreenCtrl.galleryGrid;
    if (grid) {
      const frag = document.createDocumentFragment();
      const displayWords = solvedWords.slice(0, ROUND_LENGTH);

      displayWords.forEach(word => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'gallery-card';
        card.setAttribute('role', 'listitem');

        const wordMarkup = word.syllables
          .map(syl => `<span class="gal-syl">${syl}</span>`)
          .join('');

        card.innerHTML = `
          <img class="gallery-img" src="${EskariArt.wordUrl(word.id)}" alt="" decoding="async" draggable="false" />
          <span class="gallery-word">${wordMarkup}</span>`;

        EskariUI.bindFastTap(card, () => playGalleryCard(card, word));
        frag.appendChild(card);
      });

      grid.replaceChildren(frag);
    }

    endScreenCtrl.show();
    EskariAudio.playRoundComplete();
  }

  function playGalleryCard(cardEl, word) {
    clearAllTimers();
    const grid = endScreenCtrl.galleryGrid;
    if (grid) {
      grid.querySelectorAll('.gallery-card.playing').forEach(c => c.classList.remove('playing'));
      grid.querySelectorAll('.gal-syl.is-beat').forEach(s => s.classList.remove('is-beat'));
    }

    cardEl.classList.add('playing');
    const sylEls = Array.from(cardEl.querySelectorAll('.gal-syl'));

    if (EskariUI.prefersReducedMotion()) {
      EskariAudio.playSyllable(2, 0);
      scheduleTimer(() => cardEl.classList.remove('playing'), 420);
      return;
    }

    sylEls.forEach((sp, idx) => {
      scheduleTimer(() => {
        sylEls.forEach(s => s.classList.remove('is-beat'));
        sp.classList.add('is-beat');
        EskariAudio.playSyllable(idx);
      }, idx * GALLERY_BEAT_MS);
    });

    scheduleTimer(() => {
      sylEls.forEach(s => s.classList.remove('is-beat'));
      cardEl.classList.remove('playing');
    }, sylEls.length * GALLERY_BEAT_MS + 260);
  }

  /* ========================================================================
     EVENT WIRING & KEYBOARD ACCESSIBILITY
     ======================================================================== */
  const goToNextCard = () => loadCurrentCard(true);
  EskariUI.bindFastTap(el.btnCheck, handleCheckAnswer, { on: 'up' });
  EskariUI.bindFastTap(el.btnNext, goToNextCard, { on: 'up', guard: () => advanceGate.ready() });
  EskariUI.bindFastTap(el.btnGmReveal, handleTeacherReveal);
  EskariUI.bindFastTap(el.btnGmNext, goToNextCard, { on: 'up', guard: () => advanceGate.ready() });

  window.addEventListener('keydown', (e) => {
    if (!EskariUI.isStageLive()) return;
    if (e.key === 'Escape') {
      if (phase === 'end') return;
      if (el.exitModal.classList.contains('hidden')) exitModalCtrl.open();
      else exitModalCtrl.close();
      return;
    }
    if (!el.exitModal.classList.contains('hidden')) return;

    if (phase === 'end') {
      if (e.key === 'Enter' || e.code === 'Space') {
        if (!endScreenCtrl.isReady()) return;
        e.preventDefault();
        if (endScreenCtrl.canReplay()) startGame();
        else EskariUI.goHome();
      }
      return;
    }

    if (phase === 'solving') {
      if (e.key === 'Enter' || e.code === 'Space') {
        if (slots.every(s => s !== null)) {
          e.preventDefault();
          handleCheckAnswer();
        }
        return;
      }
      if (e.key >= '1' && e.key <= '6') {
        const idx = Number(e.key) - 1;
        const tile = bankTiles[idx];
        if (tile) {
          e.preventDefault();
          placeBankTileInFirstEmpty(tile.id);
        }
        return;
      }
      if (e.key === 'Backspace') {
        for (let i = slots.length - 1; i >= 0; i--) {
          if (slots[i] && !slots[i].locked) {
            e.preventDefault();
            returnSlotToBank(i);
            break;
          }
        }
      }
    } else if (phase === 'solved' || phase === 'assisted') {
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        goToNextCard();
      }
    } else if (phase === 'teacher-wait') {
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handleTeacherReveal();
      }
    } else if (phase === 'teacher-revealed') {
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        goToNextCard();
      }
    }
  });

  if (window.__ESKARI_HOOKS) {
    window.__ESKARI_HOOKS[GAME_ID] = {
      UNIQUE_SYLLABLES,
      getEligibleWords,
      getVowelHarmony,
      isValidDistractor,
      pickDistractor,
      scrambleTilesNonTrivial,
      buildStratifiedPool
    };
  }

  startGame();
})();
