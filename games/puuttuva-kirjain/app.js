/* Puuttuva kirjain — Combined Phoneme Isolation & Missing-Letter Game Engine
 * Unified KÄTS progression: Tapa (Alku | Loppu | Sekoitus), Sanat (Lyhyet 3–6 | Kaikki),
 * Kierros (8 | Vapaa ∞, forced to 8 in locked Lapsitila).
 * Phonetic guardrails: no double-letter splits on medial slots, no -UU monosyllables on final slots,
 * no blanked N in NK (äng-äänne), 8 distinct target letters per round, 4 uniformly shuffled
 * uppercase choices matched by vowel/consonant class, 3-step calm ochre retry scaffolding,
 * Taulu mode (Näytä), and compact 8-word End gallery.
 */
(() => {
  const { EskariUI, EskariAudio, EskariArt, EskariScheduler } = window;
  const GAME_ID = 'puuttuva-kirjain';
  const ALL_WORDS = window.ESKARI_WORDS || [];
  const WORD_BY_ID = new Map(ALL_WORDS.map(w => [w.id, w]));
  EskariUI.setLastGameId(GAME_ID);

  const ROUND_LENGTH = 8;
  const CHOICE_COUNT = 4;
  const VALID_MODES = new Set(['alku', 'loppu', 'sekoitus']);
  const VALID_WORDS = new Set(['lyhyet', 'kaikki']);

  const CORE_VOWELS = ['A', 'E', 'I', 'O', 'U', 'Y', 'Ä', 'Ö'];
  const CORE_CONSONANTS = ['H', 'J', 'K', 'L', 'M', 'N', 'P', 'R', 'S', 'T', 'V'];
  const LOAN_CONSONANTS = ['B', 'D'];
  const VOWEL_SET = new Set(CORE_VOWELS);
  const CONTINUANT_ONSETS = new Set(['A', 'E', 'I', 'O', 'U', 'Y', 'Ä', 'Ö', 'H', 'J', 'L', 'M', 'N', 'R', 'S', 'V']);
  const CONFUSABLE_GROUPS = [
    new Set(['A', 'Ä']),
    new Set(['O', 'Ö']),
    new Set(['U', 'Y']),
    new Set(['K', 'P', 'T'])
  ];

  const saved = EskariUI.getGameConfig(GAME_ID);
  const config = {
    modeId: VALID_MODES.has(saved.mode) ? saved.mode : 'alku',
    wordsId: VALID_WORDS.has(saved.words) ? saved.words : 'lyhyet',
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
    slotsWrap: document.querySelector('.word-slots-wrap'),
    wordSlots: document.getElementById('word-slots'),

    answerDock: document.querySelector('.answer-dock'),
    choiceBar: document.getElementById('choice-bar'),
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
  el.btnNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;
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
      EskariUI.clearSwap([el.wordImg, el.slotsWrap]);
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
     PURE PHONETIC ENGINE & STRATIFIED ROUND BUILDER
     ======================================================================== */
  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function getWordText(word) {
    return typeof word === 'string' ? word : word.syllables.join('');
  }

  function isFinalEligible(text) {
    if (text.length < 2) return false;
    // Exclude -UU monosyllables (KUU, LUU, PUU, SUU) / any double-letter final
    return text[text.length - 1] !== text[text.length - 2];
  }

  function getEligibleMedialIndices(text) {
    const out = [];
    for (let i = 1; i <= text.length - 2; i++) {
      // Never split double letters on medial slots
      if (text[i] === text[i - 1] || text[i] === text[i + 1]) continue;
      // Never blank N in NK (velar nasal / äng-äänne: AURINKO, AURINKOLASIT)
      if (text[i] === 'N' && text[i + 1] === 'K') continue;
      out.push(i);
    }
    return out;
  }

  function getEligibleWords(mode = config.modeId, wordsFilter = config.wordsId) {
    const lenFiltered = wordsFilter === 'lyhyet'
      ? ALL_WORDS.filter(w => {
          const len = getWordText(w).length;
          return len >= 3 && len <= 6;
        })
      : ALL_WORDS.slice();

    if (mode === 'alku' || mode === 'initial') return lenFiltered;
    if (mode === 'loppu' || mode === 'final') {
      return lenFiltered.filter(w => isFinalEligible(getWordText(w)));
    }
    if (mode === 'medial') {
      return lenFiltered.filter(w => getEligibleMedialIndices(getWordText(w)).length > 0);
    }
    // 'sekoitus': any word eligible for at least one slot
    return lenFiltered;
  }

  function pickBlankIndex(word, slotTypeOrMode = 'medial', preferredLetter = null) {
    const text = getWordText(word);
    if (slotTypeOrMode === 'alku' || slotTypeOrMode === 'initial') {
      return (preferredLetter === null || text[0] === preferredLetter) ? 0 : -1;
    }
    if (slotTypeOrMode === 'loppu' || slotTypeOrMode === 'final') {
      if (!isFinalEligible(text)) return -1;
      const idx = text.length - 1;
      return (preferredLetter === null || text[idx] === preferredLetter) ? idx : -1;
    }
    const medialIndices = getEligibleMedialIndices(text);
    const matching = preferredLetter === null
      ? medialIndices
      : medialIndices.filter(i => text[i] === preferredLetter);
    if (matching.length > 0) {
      return matching[Math.floor(Math.random() * matching.length)];
    }
    if (slotTypeOrMode === 'sekoitus') {
      const fallbacks = [0];
      if (isFinalEligible(text)) fallbacks.push(text.length - 1);
      const fbMatch = preferredLetter === null
        ? fallbacks
        : fallbacks.filter(i => text[i] === preferredLetter);
      if (fbMatch.length > 0) {
        return fbMatch[Math.floor(Math.random() * fbMatch.length)];
      }
    }
    return -1;
  }

  function makeTurn(word, blankIndex, slotType) {
    const text = getWordText(word);
    const targetLetter = text[blankIndex];
    return {
      key: `${word.id}:${blankIndex}:${slotType}`,
      wordId: word.id,
      word,
      text,
      blankIndex,
      slotType,
      targetLetter
    };
  }

  function parseTurnKey(key) {
    const [wordId, idxStr, slotType] = String(key).split(':');
    const word = WORD_BY_ID.get(wordId) || ALL_WORDS[0];
    const text = getWordText(word);
    const blankIndex = Math.max(0, Math.min(text.length - 1, Number(idxStr) || 0));
    return makeTurn(word, blankIndex, slotType || (blankIndex === 0 ? 'initial' : (blankIndex === text.length - 1 ? 'final' : 'medial')));
  }

  function getCandidatesForSlot(slotType, wordsFilter) {
    const words = getEligibleWords(slotType, wordsFilter);
    const cands = [];
    for (const w of words) {
      const text = getWordText(w);
      if (slotType === 'initial') {
        cands.push({ word: w, text, blankIndex: 0, slotType: 'initial', targetLetter: text[0] });
      } else if (slotType === 'final') {
        const idx = text.length - 1;
        cands.push({ word: w, text, blankIndex: idx, slotType: 'final', targetLetter: text[idx] });
      } else {
        for (const idx of getEligibleMedialIndices(text)) {
          cands.push({ word: w, text, blankIndex: idx, slotType: 'medial', targetLetter: text[idx] });
        }
      }
    }
    return cands;
  }

  function pickOneFromCandidates(cands, usedWords, letterCounts, preferPredicate = null, maxPerLetter = 1, balanceByLetter = true) {
    const avail = cands.filter(c => !usedWords.has(c.word.id) && (letterCounts.get(c.targetLetter) || 0) < maxPerLetter);
    if (avail.length === 0) return null;

    const pool = preferPredicate ? avail.filter(preferPredicate) : avail;
    const source = pool.length > 0 ? pool : avail;

    if (!balanceByLetter) {
      return source[Math.floor(Math.random() * source.length)];
    }

    // Group by targetLetter first so rare letters get equal representation instead of skewing to A/I
    const byLetter = new Map();
    for (const c of source) {
      if (!byLetter.has(c.targetLetter)) byLetter.set(c.targetLetter, []);
      byLetter.get(c.targetLetter).push(c);
    }
    const letters = Array.from(byLetter.keys());
    const chosenLetter = letters[Math.floor(Math.random() * letters.length)];
    const letterCands = byLetter.get(chosenLetter);
    return letterCands[Math.floor(Math.random() * letterCands.length)];
  }

  function hasAdjacentDuplicateLetter(turns) {
    for (let i = 1; i < turns.length; i++) {
      if (turns[i - 1].targetLetter === turns[i].targetLetter) return true;
    }
    return false;
  }

  function buildSingleStratifiedBlock(mode, wordsFilter, avoidFirstWordId = null, avoidFirstLetter = null) {
    const isWarmupInitial = (c) => c.word.syllables.length === 2 && CONTINUANT_ONSETS.has(c.targetLetter);
    const isWarmupFinal = (c) => c.word.syllables.length === 2 && VOWEL_SET.has(c.targetLetter);
    const isWarmupMedial = (c) => c.word.syllables.length === 2 && VOWEL_SET.has(c.targetLetter);
    const allowRepeatedLetters = mode === 'loppu' && wordsFilter === 'lyhyet';
    const maxPerLetter = allowRepeatedLetters ? 2 : 1;

    for (let attempt = 0; attempt < 24; attempt++) {
      const usedWords = new Set();
      const letterCounts = new Map();
      const warmup = [];
      const rest = [];

      const take = (slotType, preferFn, targetArr, forbidFirst = false) => {
        const allCands = getCandidatesForSlot(slotType, wordsFilter);
        const filtered = forbidFirst
          ? allCands.filter(c => c.word.id !== avoidFirstWordId && c.targetLetter !== avoidFirstLetter)
          : allCands;
        const picked = pickOneFromCandidates(
          filtered.length > 0 ? filtered : allCands,
          usedWords,
          letterCounts,
          preferFn,
          maxPerLetter,
          !allowRepeatedLetters
        );
        if (!picked) return false;
        usedWords.add(picked.word.id);
        letterCounts.set(picked.targetLetter, (letterCounts.get(picked.targetLetter) || 0) + 1);
        targetArr.push(makeTurn(picked.word, picked.blankIndex, picked.slotType));
        return true;
      };

      let ok = true;
      if (mode === 'alku') {
        ok = take('initial', isWarmupInitial, warmup, true)
          && take('initial', isWarmupInitial, warmup);
        for (let i = 0; i < ROUND_LENGTH - 2 && ok; i++) {
          ok = take('initial', null, rest);
        }
      } else if (mode === 'loppu') {
        ok = take('final', isWarmupFinal, warmup, true)
          && take('final', isWarmupFinal, warmup);
        for (let i = 0; i < ROUND_LENGTH - 2 && ok; i++) {
          ok = take('final', null, rest);
        }
      } else {
        // Sekoitus: exact 4 medial + 2 initial + 2 final per 8-turn round.
        // Warm-up: Turn 1 = onset or coda on 2-syllable word, Turn 2 = clear medial vowel on 2-syllable word.
        const startWithInitial = Math.random() < 0.5;
        if (startWithInitial) {
          ok = take('initial', isWarmupInitial, warmup, true)
            && take('medial', isWarmupMedial, warmup);
          // Remaining needed: 2 final, 1 initial, 3 medial (pick final first since it has fewest letters)
          for (let i = 0; i < 2 && ok; i++) ok = take('final', null, rest);
          if (ok) ok = take('initial', null, rest);
          for (let i = 0; i < 3 && ok; i++) ok = take('medial', null, rest);
        } else {
          ok = take('final', isWarmupFinal, warmup, true)
            && take('medial', isWarmupMedial, warmup);
          // Remaining needed: 1 final, 2 initial, 3 medial
          if (ok) ok = take('final', null, rest);
          for (let i = 0; i < 2 && ok; i++) ok = take('initial', null, rest);
          for (let i = 0; i < 3 && ok; i++) ok = take('medial', null, rest);
        }
      }

      if (ok && warmup.length + rest.length === ROUND_LENGTH) {
        for (let tries = 0; tries < 12; tries++) {
          const candidate = [...warmup, ...shuffle(rest)];
          if (!hasAdjacentDuplicateLetter(candidate)) {
            return candidate;
          }
        }
      }
    }

    // Fallback (should never be reached with 60-word deck)
    const fallbackSlot = mode === 'loppu' ? 'final' : 'initial';
    return getEligibleWords(fallbackSlot, wordsFilter)
      .slice(0, ROUND_LENGTH)
      .map(w => makeTurn(w, pickBlankIndex(w, fallbackSlot), fallbackSlot));
  }

  function buildStratifiedRound(mode = config.modeId, wordsFilter = config.wordsId, openEnded = false) {
    const firstBlock = buildSingleStratifiedBlock(mode, wordsFilter);
    if (!openEnded) return firstBlock;

    // For Vapaa (∞), chain 4 stratified 8-turn blocks (32 turns) preserving the exact 50/25/25 mix
    const stream = firstBlock.slice();
    for (let b = 0; b < 3; b++) {
      const last = stream[stream.length - 1];
      const nextBlock = buildSingleStratifiedBlock(mode, wordsFilter, last.wordId, last.targetLetter);
      stream.push(...nextBlock);
    }
    return stream;
  }

  function buildLetterChoices(wordOrText, blankIndex, wordsFilter = config.wordsId) {
    const text = getWordText(wordOrText);
    const target = text[blankIndex];
    const isVowel = VOWEL_SET.has(target);
    const isMedial = blankIndex > 0 && blankIndex < text.length - 1;

    let pool;
    if (isVowel) {
      pool = CORE_VOWELS.slice();
    } else {
      pool = CORE_CONSONANTS.slice();
      if (wordsFilter === 'kaikki' && (LOAN_CONSONANTS.includes(target) || text.includes('B') || text.includes('D'))) {
        pool.push(...LOAN_CONSONANTS);
      }
    }

    const forbidden = new Set([target]);
    if (isMedial) {
      forbidden.add(text[blankIndex - 1]);
      forbidden.add(text[blankIndex + 1]);
    }

    const targetGroup = CONFUSABLE_GROUPS.find(g => g.has(target)) || null;
    const candidates = shuffle(pool.filter(ch => !forbidden.has(ch)));

    const distractors = [];
    let confusableUsed = 0;
    for (const ch of candidates) {
      if (distractors.length >= CHOICE_COUNT - 1) break;
      if (targetGroup && targetGroup.has(ch)) {
        if (confusableUsed >= 1) continue;
        confusableUsed += 1;
      }
      distractors.push(ch);
    }

    // Safety fallback if pool was ever tight
    for (const ch of candidates) {
      if (distractors.length >= CHOICE_COUNT - 1) break;
      if (!distractors.includes(ch)) distractors.push(ch);
    }

    return shuffle([target, ...distractors]);
  }

  /* ========================================================================
     GAMEPLAY STATE & STAGE RENDERING
     ======================================================================== */
  const advanceGate = EskariUI.createAdvanceGate(450);
  let session = null;
  let currentTurn = null;
  let currentChoices = [];
  let choiceButtons = [];
  let blankTileEl = null;
  let attempts = 0;
  let phase = 'idle'; // 'solving' | 'solved' | 'assisted' | 'teacher-wait' | 'teacher-revealed' | 'end'
  let playbackTimers = [];
  let solvedTurns = [];
  let cardRenderToken = 0;

  function clearPlaybackTimers() {
    playbackTimers.forEach(t => clearTimeout(t));
    playbackTimers = [];
  }

  function startGame() {
    clearPlaybackTimers();
    endScreenCtrl.hide();
    EskariAudio.setMuted(config.audioId === 'off');
    if (config.audioId === 'on') EskariAudio.unlock();
    syncSoundButton();

    const openEnded = config.roundId === 'vapaa';
    const isTeacher = config.playMode === 'teacher';
    const turns = buildStratifiedRound(config.modeId, config.wordsId, openEnded);
    const pool = turns.map(t => t.key);

    session = EskariScheduler.createSession({
      pool,
      roundLength: ROUND_LENGTH,
      openEnded,
      preserveOrder: true,
      maxExtraTurns: isTeacher ? 0 : 3,
      sameGroup: (a, b) => {
        const ta = parseTurnKey(a);
        const tb = parseTurnKey(b);
        return ta.wordId === tb.wordId || ta.targetLetter === tb.targetLetter;
      }
    });

    solvedTurns = [];
    el.gameScreen.classList.toggle('mode-teacher', isTeacher);
    el.answerDock.classList.toggle('compact', isTeacher);
    el.progressDots.classList.toggle('hidden', openEnded);

    // Preload opening word illustrations eagerly
    EskariArt.preloadIdle(turns.slice(0, 10).map(t => t.wordId));
    loadCurrentCard(false);
  }

  function renderProgressDots() {
    if (!session) return;
    EskariUI.renderProgressDots(el.progressDots, session.progress());
  }

  function buildWordSlots(turn) {
    const { word, text, blankIndex } = turn;
    const len = text.length;
    el.wordSlots.classList.remove('len-short', 'len-med', 'len-long', 'show-target-syl', 'focus-blank');
    if (len <= 6) el.wordSlots.classList.add('len-short');
    else if (len <= 9) el.wordSlots.classList.add('len-med');
    else el.wordSlots.classList.add('len-long');

    const frag = document.createDocumentFragment();
    blankTileEl = null;
    let charOffset = 0;

    word.syllables.forEach((syl) => {
      const sylStart = charOffset;
      const sylEnd = charOffset + syl.length - 1;
      const containsBlank = blankIndex >= sylStart && blankIndex <= sylEnd;

      const sylWrap = document.createElement('span');
      sylWrap.className = containsBlank ? 'slot-syl is-target-syl' : 'slot-syl';

      for (let k = 0; k < syl.length; k++) {
        const globalIdx = charOffset + k;
        const chEl = document.createElement('span');
        const isBlank = globalIdx === blankIndex;
        chEl.className = isBlank ? 'letter-ch is-blank' : 'letter-ch';
        chEl.textContent = isBlank ? '' : syl[k];
        if (isBlank) {
          chEl.setAttribute('aria-label', 'Puuttuva kirjain');
          blankTileEl = chEl;
        }
        sylWrap.appendChild(chEl);
      }

      charOffset += syl.length;
      frag.appendChild(sylWrap);
    });

    el.wordSlots.replaceChildren(frag);
  }

  function buildChoiceButtons(choices) {
    const frag = document.createDocumentFragment();
    choiceButtons = [];

    choices.forEach((letter, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'num-btn letter-btn';
      btn.textContent = letter;
      btn.dataset.letter = letter;
      btn.dataset.idx = String(idx);
      btn.setAttribute('aria-label', letter);
      EskariUI.bindFastTap(btn, () => handleChoiceTap(letter, btn));
      choiceButtons.push(btn);
      frag.appendChild(btn);
    });

    el.choiceBar.replaceChildren(frag);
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
    currentTurn = parseTurnKey(entry.key);
    attempts = 0;

    const isTeacher = config.playMode === 'teacher';
    phase = isTeacher ? 'teacher-wait' : 'solving';

    renderProgressDots();

    el.wordImg.style.removeProperty('visibility');
    const imgSwap = EskariUI.beginSwap(el.wordImg, { animate });
    const stageSwap = EskariUI.beginSwap([el.slotsWrap], { animate });

    el.stageCard.classList.remove('state-correct', 'state-retry', 'state-teacher-focus');
    buildWordSlots(currentTurn);
    stageSwap.commit();

    const token = ++cardRenderToken;
    const altText = currentTurn.text.toLowerCase();
    const preloadNext = () => {
      if (token !== cardRenderToken || !session) return;
      const nextEntry = session.peekNext();
      if (nextEntry) EskariArt.preloadOne(parseTurnKey(nextEntry.key).wordId);
    };

    if (EskariArt.isDecoded(currentTurn.wordId)) {
      el.wordImg.src = EskariArt.wordUrl(currentTurn.wordId);
      el.wordImg.alt = altText;
      imgSwap.commit();
      preloadNext();
    } else {
      if (!animate) el.wordImg.style.visibility = 'hidden';
      const preloadDone = EskariArt.preloadOne(currentTurn.wordId).then(({ url }) => {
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
      el.choiceBar.classList.add('hidden');
      el.nextBar.classList.add('hidden');
      el.teacherBar.classList.remove('hidden');
      el.btnGmReveal.classList.remove('hidden');
      el.btnGmNext.classList.add('hidden');
    } else {
      currentChoices = buildLetterChoices(currentTurn.word, currentTurn.blankIndex, config.wordsId);
      buildChoiceButtons(currentChoices);
      el.teacherBar.classList.add('hidden');
      el.nextBar.classList.add('hidden');
      el.choiceBar.classList.remove('hidden');
    }
  }

  function recordSolvedTurn(turn) {
    if (!solvedTurns.some(t => t.wordId === turn.wordId)) {
      solvedTurns.push(turn);
    }
  }

  function handleChoiceTap(letter, btn) {
    if (phase !== 'solving') return;
    if (btn.disabled || btn.classList.contains('wrong')) return;
    if (EskariUI.isSwapping(el.wordImg) || EskariUI.isSwapping(el.slotsWrap)) return;

    attempts += 1;

    if (letter === currentTurn.targetLetter) {
      completePlayerCard(attempts === 1, btn);
      return;
    }

    // Wrong tap: sink calmly into muted neutral (never red, no buzzer)
    btn.classList.add('wrong');
    btn.disabled = true;
    EskariAudio.playSoftTap();

    if (attempts === 1) {
      // Miss 1: calmly highlight only the target syllable in ochre (no hyphens, zero layout shift)
      EskariUI.showRetry(el.stageCard);
      el.wordSlots.classList.add('show-target-syl');
    } else if (attempts === 2) {
      // Miss 2: 2 choices remain + calm ochre focus ring on the empty slot
      EskariUI.showRetry(el.stageCard);
      el.wordSlots.classList.add('show-target-syl', 'focus-blank');
    } else {
      // Miss 3: calm ochre assisted reveal + scheduler expanding-lag return
      completeAssistedCard();
    }
  }

  function completePlayerCard(wasFirstTryCorrect, chosenBtn) {
    phase = 'solved';

    el.stageCard.classList.remove('state-retry', 'state-teacher-focus');
    el.stageCard.classList.add('state-correct');
    el.wordSlots.classList.remove('show-target-syl', 'focus-blank');

    if (blankTileEl) {
      blankTileEl.textContent = currentTurn.targetLetter;
      blankTileEl.classList.remove('is-blank');
      blankTileEl.classList.add('is-solved');
      blankTileEl.removeAttribute('aria-label');
    }

    // Gentle rising 2-note marimba chime
    EskariAudio.playSyllable(1, 0);
    EskariAudio.playSyllable(3, 0.11);

    choiceButtons.forEach(b => { b.disabled = true; });

    recordSolvedTurn(currentTurn);
    session.record({ correct: wasFirstTryCorrect });
    renderProgressDots();

    EskariUI.showChosenThen(chosenBtn, () => {
      el.choiceBar.classList.add('hidden');
      el.nextBar.classList.remove('hidden');
    });
    advanceGate.arm();
  }

  function completeAssistedCard() {
    phase = 'assisted';

    el.stageCard.classList.remove('state-correct', 'state-teacher-focus');
    el.stageCard.classList.add('state-retry');
    el.wordSlots.classList.remove('show-target-syl', 'focus-blank');

    if (blankTileEl) {
      blankTileEl.textContent = currentTurn.targetLetter;
      blankTileEl.classList.remove('is-blank');
      blankTileEl.classList.add('is-assisted');
      blankTileEl.removeAttribute('aria-label');
    }

    choiceButtons.forEach(b => { b.disabled = true; });

    recordSolvedTurn(currentTurn);
    session.record({ correct: false, assisted: true });
    renderProgressDots();

    el.choiceBar.classList.add('hidden');
    el.nextBar.classList.remove('hidden');
    advanceGate.arm();
  }

  function handleTeacherReveal() {
    if (phase !== 'teacher-wait') return;
    if (EskariUI.isSwapping(el.wordImg)) return;
    phase = 'teacher-revealed';

    el.stageCard.classList.add('state-teacher-focus');
    el.wordSlots.classList.remove('show-target-syl', 'focus-blank');

    if (blankTileEl) {
      blankTileEl.textContent = currentTurn.targetLetter;
      blankTileEl.classList.remove('is-blank');
      blankTileEl.classList.add('is-solved');
      blankTileEl.removeAttribute('aria-label');
    }

    EskariAudio.playSyllable(2, 0);

    recordSolvedTurn(currentTurn);
    session.record({ correct: true });
    renderProgressDots();

    el.btnGmReveal.classList.add('hidden');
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
      const displayTurns = solvedTurns.slice(0, ROUND_LENGTH);

      displayTurns.forEach(turn => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'gallery-card';
        card.setAttribute('role', 'listitem');

        const wordMarkup = Array.from(turn.text)
          .map((ch, idx) => `<span class="gallery-ch${idx === turn.blankIndex ? ' is-practiced' : ''}">${ch}</span>`)
          .join('');

        card.innerHTML = `
          <img class="gallery-img" src="${EskariArt.wordUrl(turn.wordId)}" alt="" decoding="async" draggable="false" />
          <span class="gallery-word">${wordMarkup}</span>`;

        EskariUI.bindFastTap(card, () => playGalleryCard(card));
        frag.appendChild(card);
      });

      grid.replaceChildren(frag);
    }

    endScreenCtrl.show();
    EskariAudio.playRoundComplete();
  }

  function playGalleryCard(cardEl) {
    clearPlaybackTimers();
    const grid = endScreenCtrl.galleryGrid;
    if (grid) {
      grid.querySelectorAll('.gallery-card.playing').forEach(c => c.classList.remove('playing'));
    }
    cardEl.classList.add('playing');
    EskariAudio.playSyllable(2, 0);
    const t = setTimeout(() => cardEl.classList.remove('playing'), 460);
    playbackTimers.push(t);
  }

  const goToNextCard = () => loadCurrentCard(true);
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
      if (e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        const btn = choiceButtons[idx];
        if (btn && !btn.disabled) {
          e.preventDefault();
          handleChoiceTap(currentChoices[idx], btn);
        }
        return;
      }
      if (e.key.length === 1) {
        const upper = e.key.toLocaleUpperCase('fi');
        const idx = currentChoices.indexOf(upper);
        if (idx >= 0 && choiceButtons[idx] && !choiceButtons[idx].disabled) {
          e.preventDefault();
          handleChoiceTap(upper, choiceButtons[idx]);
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
    window.__ESKARI_HOOKS['puuttuva-kirjain'] = {
      CORE_VOWELS,
      CORE_CONSONANTS,
      LOAN_CONSONANTS,
      getEligibleWords,
      getEligibleMedialIndices,
      pickBlankIndex,
      buildStratifiedRound,
      buildLetterChoices
    };
  }

  startGame();
})();
