/* Tavutus — Rhythmic Syllable Counting Game Engine
 * Direct launch from Hub config, Tavut (1–3 / 1–4 / 1–6) filter, Finite 8 or ∞ circle time,
 * session-only topbar mute, uncapped 8-beat drum input with lit-chip & overflow undo,
 * 3-step retry scaffolding (miss 1 hyphenated syllables, miss 2 calm ochre count-up model,
 * miss 3 assisted ochre reveal with zero false-green celebration), stratified round builder,
 * muted ⌂ exit modal, static T-Rex + 8-word tappable gallery End screen.
 */
(() => {
  const { EskariUI, EskariAudio, EskariArt, EskariScheduler } = window;
  const GAME_ID = 'tavutus';
  const ALL_WORDS = window.ESKARI_WORDS || [];
  const WORD_BY_ID = new Map(ALL_WORDS.map(w => [w.id, w]));
  EskariUI.setLastGameId(GAME_ID);

  const MAX_BEATS = 8;
  const TAP_DEBOUNCE_MS = 85;
  const ROUND_LENGTH = 8;
  const SYLLABLES_MAX = { '1-3': 3, '1-4': 4, '1-6': 6 };

  const REVEAL_START_DELAY_MS = 240;
  const SYLLABLE_BEAT_MS = 620;
  const CHIP_PULSE_MS = 420;
  const GALLERY_BEAT_MS = 580;

  const saved = EskariUI.getGameConfig(GAME_ID);
  const config = {
    syllablesId: Object.prototype.hasOwnProperty.call(SYLLABLES_MAX, saved.syllables) ? saved.syllables : '1-6',
    roundId: saved.round === 'vapaa' ? 'vapaa' : '8',
    modeId: saved.playMode === 'teacher' ? 'teacher' : 'player',
    audioId: saved.audio === 'off' ? 'off' : 'on'
  };

  const el = {
    gameScreen: document.getElementById('game-screen'),
    progressDots: document.getElementById('progress-dots'),
    btnSound: document.getElementById('btn-sound'),
    btnExit: document.getElementById('btn-exit'),

    stageCard: document.getElementById('stage-card'),
    wordImg: document.getElementById('word-img'),
    stripSlot: document.querySelector('.stage-strip-slot'),
    revealBadge: document.getElementById('reveal-badge'),
    beatRow: document.getElementById('beat-row'),
    syllableStrip: document.getElementById('syllable-strip'),

    answerDock: document.querySelector('.answer-dock'),
    tapDock: document.getElementById('tap-dock'),
    btnTaputa: document.getElementById('btn-taputa'),
    btnValmis: document.getElementById('btn-valmis'),

    nextBar: document.getElementById('next-bar'),
    btnReplay: document.getElementById('btn-replay'),
    btnNext: document.getElementById('btn-next'),

    teacherBar: document.getElementById('teacher-bar'),
    btnGmReveal: document.getElementById('btn-gm-reveal'),
    btnGmReplay: document.getElementById('btn-gm-replay'),
    btnGmNext: document.getElementById('btn-gm-next'),

    exitModal: document.getElementById('exit-modal'),
    endScreen: document.getElementById('end-screen')
  };

  /* Static icons, muted topbar utility pebbles & shared modals */
  EskariUI.decorateTopbarTool(el.btnSound, EskariUI.ICON_SOUND_ON, 'pebble-1');
  el.btnTaputa.innerHTML = EskariUI.ICON_DRUM;
  el.btnValmis.innerHTML = EskariUI.ICON_CHECK;
  el.btnReplay.innerHTML = EskariUI.ICON_REPLAY;
  el.btnNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;
  el.btnGmReplay.innerHTML = EskariUI.ICON_REPLAY;
  el.btnGmNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;

  function syncSoundButton() {
    const muted = EskariAudio.isMuted();
    EskariUI.RisoShapes.setBtnContent(el.btnSound, muted ? EskariUI.ICON_SOUND_OFF : EskariUI.ICON_SOUND_ON);
    el.btnSound.classList.toggle('muted', muted);
    el.btnSound.setAttribute('aria-pressed', String(!muted));
  }

  // Session-only mute toggle — does not overwrite saved config
  EskariUI.bindFastTap(el.btnSound, () => {
    EskariAudio.setMuted(!EskariAudio.isMuted());
    syncSoundButton();
  });

  const exitModalCtrl = EskariUI.wireExitModal({
    triggerBtn: el.btnExit,
    modal: el.exitModal,
    onConfirm: () => {
      clearPlaybackTimers();
      EskariUI.clearSwap([el.wordImg, el.stripSlot, el.revealBadge]);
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

  /* §6 Stratified Round Builder:
   * Starts each 8-word round with a friendly 2–3 syllable warm-up and balances
   * syllable lengths (1..maxLen) across the round according to the Tavut setting.
   */
  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function buildStratifiedWordPool(openEnded, syllablesOpt = config.syllablesId) {
    const maxLen = SYLLABLES_MAX[syllablesOpt] || 6;
    const byLen = { 1: [], 2: [], 3: [], 4: [], 5: [] }; // 5 = five or more syllables
    for (const w of ALL_WORDS) {
      const len = w.syllables.length;
      if (len >= 1 && len <= maxLen) {
        byLen[Math.min(len, 5)].push(w.id);
      }
    }
    for (let k = 1; k <= 5; k++) byLen[k] = shuffle(byLen[k]);

    const take = (len, n) => byLen[len].splice(0, n);
    // Warm-up: 2-syllable then 3-syllable friendly opening
    const warmup = [...take(2, 1), ...take(3, 1)];
    // Balanced core of 6 words matching the selected Tavut syllable ceiling
    const coreCounts = maxLen === 3
      ? [[1, 1], [2, 3], [3, 2]]
      : maxLen === 4
        ? [[1, 1], [2, 2], [3, 1], [4, 2]]
        : [[1, 1], [2, 2], [3, 1], [4, 1], [5, 1]];
    const restPool = [];
    for (const [len, count] of coreCounts) {
      restPool.push(...take(len, count));
    }
    const rest8 = shuffle(restPool);

    const remaining = shuffle([
      ...byLen[1],
      ...byLen[2],
      ...byLen[3],
      ...byLen[4],
      ...byLen[5]
    ]);

    const firstEight = [...warmup, ...rest8];
    while (firstEight.length < ROUND_LENGTH && remaining.length > 0) {
      firstEight.push(remaining.shift());
    }
    if (!openEnded) return firstEight.slice(0, ROUND_LENGTH);

    // For ∞ circle time, append all remaining eligible words shuffled after the warm-up block
    return [...firstEight, ...remaining];
  }

  /* Game state */
  const advanceGate = EskariUI.createAdvanceGate(450);
  let session = null;
  let currentWord = null;
  let beats = 0;
  let attempts = 0;
  let phase = 'idle'; // 'solving' | 'retry' | 'retry-model' | 'solved' | 'assisted' | 'teacher-wait' | 'teacher-revealed' | 'end'
  let lastTapAt = 0;
  let playbackTimers = [];
  let solvedWords = [];
  let cardRenderToken = 0;
  let currentSyllableChips = [];
  let extraBeatDots = [];

  function clearPlaybackTimers() {
    playbackTimers.forEach(t => clearTimeout(t));
    playbackTimers = [];
  }

  let cachedEaseOut = '';
  function getEaseOut() {
    if (!cachedEaseOut) {
      cachedEaseOut = getComputedStyle(document.documentElement).getPropertyValue('--ease-out').trim() || 'ease-out';
    }
    return cachedEaseOut;
  }

  function startGame() {
    clearPlaybackTimers();
    endScreenCtrl.hide();
    EskariAudio.setMuted(config.audioId === 'off');
    if (config.audioId === 'on') EskariAudio.unlock();
    syncSoundButton();

    const openEnded = config.roundId === 'vapaa';
    const isTeacher = config.modeId === 'teacher';
    const pool = buildStratifiedWordPool(openEnded, config.syllablesId);

    session = EskariScheduler.createSession({
      pool,
      roundLength: ROUND_LENGTH,
      openEnded,
      preserveOrder: true,
      maxExtraTurns: isTeacher ? 0 : 3
    });

    solvedWords = [];
    el.gameScreen.classList.toggle('mode-teacher', isTeacher);
    el.answerDock.classList.toggle('compact', isTeacher);
    el.progressDots.classList.toggle('hidden', openEnded);

    // Preload opening word art eagerly
    EskariArt.preloadIdle(pool.slice(0, 10));
    loadCurrentCard(false);
  }

  function renderProgressDots() {
    if (!session) return;
    EskariUI.renderProgressDots(el.progressDots, session.progress());
  }

  function renderEmergingBeats() {
    const showBeats = phase === 'solving';
    el.beatRow.classList.toggle('hidden', !showBeats);
    el.beatRow.classList.toggle('is-many', beats >= 6);

    if (showBeats) {
      while (el.beatRow.children.length < beats) {
        const idx = el.beatRow.children.length;
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'beat-dot';
        dot.setAttribute('aria-label', `${idx + 1}`);
        EskariUI.bindFastTap(dot, () => handleBeatDotUndo(idx));
        el.beatRow.appendChild(dot);
      }
      while (el.beatRow.children.length > beats) {
        el.beatRow.removeChild(el.beatRow.lastChild);
      }
    }

    el.btnValmis.disabled = beats === 0;
  }

  function handleBeatDotUndo(idx) {
    if (phase !== 'solving') return;
    const now = performance.now();
    if (now - lastTapAt < TAP_DEBOUNCE_MS) return;
    lastTapAt = now;

    beats = (idx + 1 === beats) ? beats - 1 : idx + 1;
    EskariAudio.playSoftTap();
    renderEmergingBeats();
  }

  function loadCurrentCard(animate = false) {
    if (animate && (!advanceGate.ready() || EskariUI.isSwapping(el.wordImg))) return;
    advanceGate.reset();
    clearPlaybackTimers();
    if (!session || session.isDone()) {
      showEndGallery();
      return;
    }

    const entry = session.current();
    currentWord = WORD_BY_ID.get(entry.key) || ALL_WORDS[0];
    beats = 0;
    attempts = 0;

    const isTeacher = config.modeId === 'teacher';
    phase = isTeacher ? 'teacher-wait' : 'solving';

    renderProgressDots();

    el.wordImg.style.removeProperty('visibility');
    const imgSwap = EskariUI.beginSwap(el.wordImg, { animate });
    const stageSwap = EskariUI.beginSwap([el.stripSlot, el.revealBadge], { animate });

    el.stageCard.classList.remove('state-correct', 'state-retry', 'state-teacher-focus');
    el.revealBadge.classList.add('hidden');
    el.revealBadge.classList.remove('teacher', 'assisted');
    el.revealBadge.textContent = '';
    el.beatRow.classList.remove('is-many');
    el.beatRow.textContent = '';
    el.syllableStrip.classList.add('hidden');
    el.syllableStrip.textContent = '';
    currentSyllableChips = [];
    extraBeatDots = [];
    el.btnValmis.classList.remove('is-chosen', 'pressed');
    el.btnTaputa.disabled = false;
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
      el.beatRow.classList.add('hidden');
      el.tapDock.classList.add('hidden');
      el.nextBar.classList.add('hidden');
      el.teacherBar.classList.remove('hidden');
      el.btnGmReveal.classList.remove('hidden');
      el.btnGmReplay.classList.add('hidden');
      el.btnGmNext.classList.add('hidden');
    } else {
      el.teacherBar.classList.add('hidden');
      el.nextBar.classList.add('hidden');
      el.tapDock.classList.remove('hidden');
      renderEmergingBeats();
    }
  }

  function clearExtraBeatDots() {
    while (extraBeatDots.length > 0) {
      const dot = extraBeatDots.pop();
      if (dot.parentNode) dot.parentNode.removeChild(dot);
    }
  }

  function buildSyllableStrip(mode) {
    el.beatRow.classList.add('hidden');
    extraBeatDots = [];
    const frag = document.createDocumentFragment();
    const chips = [];
    const startPending = mode === 'solved' || mode === 'teacher' || mode === 'assisted';

    currentWord.syllables.forEach((syl, idx) => {
      if (idx > 0) {
        const hyp = document.createElement('span');
        hyp.className = 'syl-hyphen';
        hyp.textContent = '–';
        hyp.setAttribute('aria-hidden', 'true');
        frag.appendChild(hyp);
      }

      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = startPending ? 'syl-chip pending' : 'syl-chip';
      chip.textContent = syl;
      chip.dataset.idx = String(idx);

      EskariUI.bindFastTap(chip, () => {
        // During retry, tapping any lit syllable chip cleanly trims/undoes beats
        if (phase === 'retry' && idx < beats) {
          const now = performance.now();
          if (now - lastTapAt < TAP_DEBOUNCE_MS) return;
          lastTapAt = now;
          beats = (idx + 1 === beats) ? beats - 1 : idx + 1;
          EskariAudio.playSoftTap();
          syncRetrySyllables();
          return;
        }
        if (phase === 'retry-model') return;
        EskariAudio.playSyllable(idx);
        pulseChip(chip);
      });

      chips.push(chip);
      frag.appendChild(chip);
    });

    currentSyllableChips = chips;
    el.syllableStrip.replaceChildren(frag);
    el.syllableStrip.classList.toggle('is-long', chips.length >= 6);
    el.syllableStrip.classList.remove('hidden');
  }

  function syncRetrySyllables() {
    const targetLen = currentSyllableChips.length;
    for (let idx = 0; idx < targetLen; idx++) {
      const chip = currentSyllableChips[idx];
      chip.classList.remove('model-lit');
      chip.classList.toggle('lit', idx < beats);
      if (idx === beats - 1) pulseChip(chip);
    }

    const extraCount = Math.max(0, beats - targetLen);
    while (extraBeatDots.length < extraCount) {
      const beatNum = targetLen + extraBeatDots.length + 1;
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'extra-beat-dot';
      dot.setAttribute('aria-label', `${beatNum}`);
      EskariUI.bindFastTap(dot, () => {
        if (phase !== 'retry') return;
        const now = performance.now();
        if (now - lastTapAt < TAP_DEBOUNCE_MS) return;
        lastTapAt = now;
        beats = (beatNum === beats) ? beats - 1 : beatNum;
        EskariAudio.playSoftTap();
        syncRetrySyllables();
      });
      el.syllableStrip.appendChild(dot);
      extraBeatDots.push(dot);
    }
    while (extraBeatDots.length > extraCount) {
      const dot = extraBeatDots.pop();
      if (dot.parentNode) dot.parentNode.removeChild(dot);
    }

    el.btnValmis.disabled = beats === 0;
    el.btnTaputa.disabled = false;
  }

  function pulseChip(chip) {
    if (EskariUI.prefersReducedMotion()) return;
    if (typeof chip.animate === 'function') {
      chip.animate(
        [
          { transform: 'scale(1)' },
          { transform: 'scale(1.11)', offset: 0.4 },
          { transform: 'scale(1)' }
        ],
        { duration: CHIP_PULSE_MS, easing: getEaseOut() }
      );
      return;
    }
    chip.classList.add('pulse');
    const t = setTimeout(() => chip.classList.remove('pulse'), CHIP_PULSE_MS);
    playbackTimers.push(t);
  }

  function tickBadge(num, mode) {
    el.revealBadge.textContent = String(num);
    el.revealBadge.classList.remove('hidden');
    el.revealBadge.classList.toggle('teacher', mode === 'teacher');
    el.revealBadge.classList.toggle('assisted', mode === 'assisted');
    if (EskariUI.prefersReducedMotion()) return;
    if (typeof el.revealBadge.animate === 'function') {
      el.revealBadge.animate(
        [
          { transform: 'scale(0.84)' },
          { transform: 'scale(1.12)', offset: 0.45 },
          { transform: 'scale(1)' }
        ],
        { duration: 340, easing: getEaseOut() }
      );
    }
  }

  function playCountUpReveal(word = currentWord, mode = 'solved') {
    clearPlaybackTimers();
    const chips = currentSyllableChips;
    const activeCls = mode === 'teacher' ? 'teacher-lit' : (mode === 'assisted' ? 'model-lit' : 'solved');

    for (let i = 0; i < chips.length; i++) {
      chips[i].classList.remove('solved', 'teacher-lit', 'lit', 'model-lit', 'pulse');
      chips[i].classList.add('pending');
    }

    word.syllables.forEach((_, idx) => {
      const t = setTimeout(() => {
        const chip = chips[idx];
        if (chip) {
          chip.classList.remove('pending');
          chip.classList.add(activeCls);
          pulseChip(chip);
        }
        tickBadge(idx + 1, mode);
        EskariAudio.playSyllable(idx);
      }, REVEAL_START_DELAY_MS + idx * SYLLABLE_BEAT_MS);
      playbackTimers.push(t);
    });
  }

  /* Calm ochre slow count-up model after Miss 2
   * (zero false-green celebration — child gets one more guided try before assisted reveal) */
  function playCalmOchreModel() {
    clearPlaybackTimers();
    clearExtraBeatDots();
    phase = 'retry-model';
    beats = 0;
    el.btnTaputa.disabled = true;
    el.btnValmis.disabled = true;

    const chips = currentSyllableChips;
    for (let i = 0; i < chips.length; i++) {
      chips[i].classList.remove('lit', 'model-lit', 'pulse');
    }

    currentWord.syllables.forEach((_, idx) => {
      const t = setTimeout(() => {
        const chip = chips[idx];
        if (chip) {
          chip.classList.add('model-lit');
          pulseChip(chip);
        }
        EskariAudio.playSyllable(idx);
      }, REVEAL_START_DELAY_MS + idx * SYLLABLE_BEAT_MS);
      playbackTimers.push(t);
    });

    const endT = setTimeout(() => {
      for (let i = 0; i < chips.length; i++) {
        chips[i].classList.remove('model-lit', 'lit');
      }
      phase = 'retry';
      beats = 0;
      el.btnTaputa.disabled = false;
      el.btnValmis.disabled = true;
    }, REVEAL_START_DELAY_MS + currentWord.syllables.length * SYLLABLE_BEAT_MS + 320);
    playbackTimers.push(endT);
  }

  function handleTaputa() {
    if (phase !== 'solving' && phase !== 'retry') return;
    if (EskariUI.isSwapping(el.wordImg) || EskariUI.isSwapping(el.stripSlot)) return;

    const now = performance.now();
    if (now - lastTapAt < TAP_DEBOUNCE_MS) return;
    lastTapAt = now;

    if (beats >= MAX_BEATS) return;

    beats += 1;
    EskariAudio.playSyllable(beats - 1);

    if (phase === 'solving') {
      renderEmergingBeats();
    } else {
      syncRetrySyllables();
    }
  }

  function handleValmis() {
    if ((phase !== 'solving' && phase !== 'retry') || beats === 0) return;
    if (EskariUI.isSwapping(el.wordImg) || EskariUI.isSwapping(el.stripSlot)) return;

    attempts += 1;
    const target = currentWord.syllables.length;
    const isExact = beats === target;

    if (isExact) {
      const wasFirstTryCorrect = attempts === 1;
      completePlayerCard(wasFirstTryCorrect);
    } else if (phase === 'solving') {
      // Miss 1: enter calm ochre guided retry with hyphenated syllables
      phase = 'retry';
      beats = 0;
      el.stageCard.classList.add('state-retry');
      EskariAudio.playSoftTap();
      buildSyllableStrip('retry');
      syncRetrySyllables();
    } else if (attempts === 2) {
      // Miss 2: replay calm ochre count-up model, then give one guided retry
      EskariUI.showRetry(el.stageCard);
      playCalmOchreModel();
    } else {
      // Miss 3+: calm ochre assisted reveal so the child moves on and retries the word later
      completeAssistedCard();
    }
  }

  function completePlayerCard(wasFirstTryCorrect) {
    phase = 'solved';
    beats = currentWord.syllables.length;

    el.stageCard.classList.remove('state-retry', 'state-teacher-focus');
    el.stageCard.classList.add('state-correct');

    buildSyllableStrip('solved');
    playCountUpReveal(currentWord, 'solved');

    if (!solvedWords.some(w => w.id === currentWord.id)) {
      solvedWords.push(currentWord);
    }

    session.record({ correct: wasFirstTryCorrect });
    renderProgressDots();

    el.btnTaputa.disabled = true;
    EskariUI.showChosenThen(el.btnValmis, () => {
      el.tapDock.classList.add('hidden');
      el.nextBar.classList.remove('hidden');
    });
    advanceGate.arm();
  }

  function completeAssistedCard() {
    phase = 'assisted';
    beats = currentWord.syllables.length;

    el.stageCard.classList.remove('state-correct', 'state-teacher-focus');
    el.stageCard.classList.add('state-retry');

    buildSyllableStrip('assisted');
    playCountUpReveal(currentWord, 'assisted');

    if (!solvedWords.some(w => w.id === currentWord.id)) {
      solvedWords.push(currentWord);
    }

    session.record({ correct: false, assisted: true });
    renderProgressDots();

    el.btnTaputa.disabled = true;
    el.tapDock.classList.add('hidden');
    el.nextBar.classList.remove('hidden');
    advanceGate.arm();
  }

  function handleTeacherReveal() {
    if (phase !== 'teacher-wait') return;
    if (EskariUI.isSwapping(el.wordImg)) return;
    phase = 'teacher-revealed';

    el.stageCard.classList.add('state-teacher-focus');
    buildSyllableStrip('teacher');
    playCountUpReveal(currentWord, 'teacher');

    if (!solvedWords.some(w => w.id === currentWord.id)) {
      solvedWords.push(currentWord);
    }

    session.record({ correct: true });
    renderProgressDots();

    el.btnGmReveal.classList.add('hidden');
    el.btnGmReplay.classList.remove('hidden');
    el.btnGmNext.classList.remove('hidden');
    advanceGate.arm();
  }

  function showEndGallery() {
    clearPlaybackTimers();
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
        const sylMarkup = word.syllables
          .map((s, idx) => `${idx > 0 ? '<span>–</span>' : ''}<span class="gallery-syl" data-idx="${idx}">${s}</span>`)
          .join('');
        card.innerHTML = `
          <span class="gallery-count">${word.syllables.length}</span>
          <img class="gallery-img" src="${EskariArt.wordUrl(word.id)}" alt="" decoding="async" draggable="false" />
          <span class="gallery-word">${sylMarkup}</span>`;
        EskariUI.bindFastTap(card, () => playGalleryCard(card, word));
        frag.appendChild(card);
      });

      grid.replaceChildren(frag);
    }

    endScreenCtrl.show();
    EskariAudio.playRoundComplete();
  }

  function playGalleryCard(cardEl, word) {
    clearPlaybackTimers();
    const grid = endScreenCtrl.galleryGrid;
    if (grid) {
      grid.querySelectorAll('.gallery-card.playing').forEach(c => {
        c.classList.remove('playing');
        c.querySelectorAll('.gallery-syl.lit').forEach(s => s.classList.remove('lit'));
      });
    }
    cardEl.classList.add('playing');
    const sylEls = cardEl.querySelectorAll('.gallery-syl');

    word.syllables.forEach((_, idx) => {
      const t = setTimeout(() => {
        sylEls.forEach((s, i) => s.classList.toggle('lit', i === idx));
        EskariAudio.playSyllable(idx);
      }, idx * GALLERY_BEAT_MS);
      playbackTimers.push(t);
    });

    const endT = setTimeout(() => {
      cardEl.classList.remove('playing');
      sylEls.forEach(s => s.classList.remove('lit'));
    }, word.syllables.length * GALLERY_BEAT_MS + 260);
    playbackTimers.push(endT);
  }

  EskariUI.bindFastTap(el.btnTaputa, handleTaputa);
  EskariUI.bindFastTap(el.btnValmis, handleValmis);
  EskariUI.bindFastTap(el.btnReplay, () => {
    playCountUpReveal(currentWord, phase === 'assisted' ? 'assisted' : 'solved');
  });
  const goToNextCard = () => loadCurrentCard(true);
  EskariUI.bindFastTap(el.btnNext, goToNextCard, { on: 'up', guard: () => advanceGate.ready() });

  EskariUI.bindFastTap(el.btnGmReveal, handleTeacherReveal);
  EskariUI.bindFastTap(el.btnGmReplay, () => playCountUpReveal(currentWord, 'teacher'));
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
    if (phase === 'solving' || phase === 'retry') {
      if (e.code === 'Space') {
        e.preventDefault();
        handleTaputa();
      } else if (e.key === 'Enter' && beats > 0) {
        e.preventDefault();
        handleValmis();
      } else if (e.key === 'Backspace' && beats > 0) {
        e.preventDefault();
        beats -= 1;
        EskariAudio.playSoftTap();
        if (phase === 'solving') renderEmergingBeats();
        else syncRetrySyllables();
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
    window.__ESKARI_HOOKS.tavutus = {
      MAX_BEATS,
      SYLLABLES_MAX,
      buildStratifiedWordPool
    };
  }

  startGame();
})();
