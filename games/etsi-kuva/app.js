/* Etsi kuva — Find the Picture: Initial Sounds & KÄTS Word Decoding
 * One prompt above four choices. Tapa: Alku (K) | Tavu (KA) | Sana (KALA) | Kuva → sana (a picture, four written words),
 * Sanat: Lyhyet (3–6 letters) | Kaikki, Kierros: 8 | Vapaa (∞, forced to 8 in locked Lapsitila).
 * Alku uses only pictures with one obvious name, and all four pictures start with a different letter.
 * Tavu uses the same clearly named pictures, but the others share the first letter and never start with the shown syllable.
 * Sana always includes 1–2 pictures with the same first letter, so the whole word must be read.
 * Kuva → sana puts look-alike words side by side (KALA, KANA, PALA), so every letter counts.
 * 3-step ochre scaffolding, Taulu mode (Näytä) and compact 8-word End gallery.
 */
(() => {
  const { EskariUI, EskariAudio, EskariArt, EskariScheduler } = window;
  const GAME_ID = 'etsi-kuva';
  const ALL_WORDS = window.ESKARI_WORDS || [];
  const SIMILAR_WORDS = window.ESKARI_SIMILAR_WORDS || {};
  const WORD_BY_ID = new Map(ALL_WORDS.map(w => [w.id, w]));
  EskariUI.setLastGameId(GAME_ID);

  const ROUND_LENGTH = 8;
  const CHOICE_COUNT = 4;
  const MAX_SAME_INITIAL_PER_ROUND = 2;
  const VALID_MODES = new Set(['alku', 'tavu', 'sana', 'kuvasana']);
  const VALID_WORDS = new Set(['lyhyet', 'kaikki']);
  const CONTINUANT_ONSETS = new Set(['A', 'E', 'I', 'O', 'U', 'Y', 'Ä', 'Ö', 'H', 'J', 'L', 'M', 'N', 'R', 'S', 'V']);

  /* Pictures a child may well call something that starts with another letter
     (muki/kuppi, nalle/karhu, puhelin/kännykkä, tie/katu, talo/koti): never used in Alku or Tavu */
  const AMBIGUOUS_NAMES = new Set([
    'ampari', 'aurinkolasit', 'hai', 'helikopteri', 'ilmapallo', 'joutsen', 'kuumailmapallo', 'leipa',
    'liikennevalot', 'lumihiutale', 'muki', 'mustekala', 'nalle', 'paloauto', 'poliisiauto', 'pollo',
    'puhelin', 'rapu', 'reppu', 'sieni', 'sormus', 'sukellusvene', 'suu', 'suurennuslasi', 'talo',
    'tie', 'tietokone', 'tyyny', 'uimalasit', 'uuni', 'yksisarvinen'
  ]);

  /* Pictures that could share a name (a police car is also an AUTO): never side by side */
  const LOOKALIKE_GROUPS = [
    ['auto', 'paloauto', 'poliisiauto'],
    ['kala', 'hai', 'mustekala'],
    ['ilmapallo', 'kuumailmapallo'],
    ['vene', 'sukellusvene'],
    ['aurinkolasit', 'uimalasit'],
    ['hevonen', 'yksisarvinen']
  ];

  const saved = EskariUI.getGameConfig(GAME_ID);
  const config = {
    modeId: VALID_MODES.has(saved.mode) ? saved.mode : 'alku',
    wordsId: VALID_WORDS.has(saved.words) ? saved.words : 'lyhyet',
    roundId: saved.round === 'vapaa' ? 'vapaa' : '8',
    playMode: saved.playMode === 'teacher' ? 'teacher' : 'player',
    audioId: saved.audio === 'off' ? 'off' : 'on'
  };
  const isTeacher = config.playMode === 'teacher';
  const isPicturePrompt = config.modeId === 'kuvasana';

  const $ = (id) => document.getElementById(id);
  const el = {
    gameScreen: $('game-screen'),
    progressDots: $('progress-dots'),
    btnSound: $('btn-sound'),
    btnExit: $('btn-exit'),
    promptCard: $('prompt-card'),
    promptWord: $('prompt-word'),
    picGrid: $('pic-grid'),
    nextBar: $('next-bar'),
    btnNext: $('btn-next'),
    teacherBar: $('teacher-bar'),
    btnGmReveal: $('btn-gm-reveal'),
    btnGmNext: $('btn-gm-next'),
    exitModal: $('exit-modal'),
    endScreen: $('end-screen')
  };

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
      clearTimeout(galleryTimer);
      EskariUI.clearSwap([el.promptWord, el.picGrid]);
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

  /* ---------- Words, rounds & choices ---------- */

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  const textOf = (word) => word.syllables.join('');
  const initialOf = (word) => word.syllables[0][0];

  function areLookalikes(a, b) {
    return LOOKALIKE_GROUPS.some(group => group.includes(a.id) && group.includes(b.id));
  }

  /* Alku and Tavu show only the beginning of the word, so the picture's name has to be obvious */
  const showsOnlyStart = (mode) => mode === 'alku' || mode === 'tavu';

  function getPictureWords(mode, wordsFilter) {
    return ALL_WORDS.filter(w =>
      (wordsFilter === 'kaikki' || textOf(w).length <= 6)
      && !(showsOnlyStart(mode) && AMBIGUOUS_NAMES.has(w.id)));
  }

  /* Tavu: KI also fits KISSA, so no other picture may begin with the shown syllable */
  const startsWithSyllable = (word, syl) => textOf(word).startsWith(syl);

  function isTavuTarget(word) {
    const [first] = word.syllables;
    return word.syllables.length > 1 && first.length > 1
      && getPictureWords('tavu', 'kaikki').some(w => initialOf(w) === first[0] && !startsWithSyllable(w, first));
  }

  /* Words that can be asked for */
  function getEligibleWords(mode = config.modeId, wordsFilter = config.wordsId) {
    const words = getPictureWords(mode, wordsFilter);
    return mode === 'tavu' ? words.filter(isTavuTarget) : words;
  }

  /* Alku: draw the letter first, so that E and J come up as often as K */
  function drawWord(candidates, mode) {
    if (mode !== 'alku') return candidates[Math.floor(Math.random() * candidates.length)];
    const letters = Array.from(new Set(candidates.map(initialOf)));
    const letter = letters[Math.floor(Math.random() * letters.length)];
    const matching = candidates.filter(w => initialOf(w) === letter);
    return matching[Math.floor(Math.random() * matching.length)];
  }

  /* Two easy two-syllable words first. Alku: eight different letters. Others: a letter at most twice, never in a row.
     Tavu: eight different syllables. */
  function buildRound(mode = config.modeId, wordsFilter = config.wordsId) {
    const words = getEligibleWords(mode, wordsFilter);
    const maxPerInitial = mode === 'alku' ? 1 : MAX_SAME_INITIAL_PER_ROUND;
    const isWarmup = (w) => w.syllables.length === 2 && textOf(w).length <= 5
      && (mode !== 'alku' || CONTINUANT_ONSETS.has(initialOf(w)));

    const round = [];
    while (round.length < ROUND_LENGTH) {
      const last = round[round.length - 1];
      const open = words.filter(w => !round.includes(w)
        && !(mode === 'tavu' && round.some(r => r.syllables[0] === w.syllables[0]))
        && !(last && initialOf(last) === initialOf(w))
        && round.filter(r => initialOf(r) === initialOf(w)).length < maxPerInitial);
      const easy = round.length < 2 ? open.filter(isWarmup) : [];
      round.push(drawWord(easy.length > 0 ? easy : open, mode));
    }
    return round;
  }

  /* Vapaa: a normal round first, then every other word once, keeping equal first letters apart where possible */
  function buildOpenStream(mode = config.modeId, wordsFilter = config.wordsId) {
    const stream = buildRound(mode, wordsFilter);
    const rest = shuffle(getEligibleWords(mode, wordsFilter).filter(w => !stream.includes(w)));
    const clashes = (a, b) => Boolean(a && b) && initialOf(a) === initialOf(b);
    for (const word of rest) {
      let at = stream.length;
      while (at > ROUND_LENGTH && (clashes(stream[at - 1], word) || clashes(stream[at], word))) at -= 1;
      stream.splice(at > ROUND_LENGTH ? at : stream.length, 0, word);
    }
    return stream;
  }

  function buildChoices(target, mode = config.modeId, wordsFilter = config.wordsId) {
    const picks = [target];
    const fits = (w) => !picks.includes(w) && !picks.some(p => areLookalikes(p, w))
      && !(mode === 'tavu' && startsWithSyllable(w, target.syllables[0]));
    const add = (candidates, count) => {
      for (const word of shuffle(candidates)) {
        if (count <= 0) break;
        if (!fits(word)) continue;
        picks.push(word);
        count -= 1;
      }
    };
    if (mode === 'kuvasana' && SIMILAR_WORDS[target.id]) {
      return shuffle([target, ...SIMILAR_WORDS[target.id].map(text => ({ id: null, syllables: [text] }))]);
    }

    const isLong = (w) => textOf(w).length > 6;
    const pool = getPictureWords(mode, wordsFilter).filter(w => mode !== 'kuvasana' || isLong(w));
    const letter = initialOf(target);

    if (mode === 'alku') {
      const byLetter = new Map();
      for (const w of shuffle(pool)) {
        if (initialOf(w) !== letter) byLetter.set(initialOf(w), w);
      }
      add(Array.from(byLetter.values()), CHOICE_COUNT - 1);
      return shuffle(picks);
    }

    const sameLetter = (w) => initialOf(w) === letter;
    add(pool.filter(sameLetter), (mode === 'tavu' ? 2 : 1) + Math.floor(Math.random() * 2));
    // A few short words have no short partner (MUKI, JUNA): borrow one from the whole deck
    if (picks.length === 1) add(getPictureWords(mode, 'kaikki').filter(sameLetter), 1);
    add(pool.filter(w => !sameLetter(w)), CHOICE_COUNT - picks.length);
    return shuffle(picks);
  }

  /* How many syllables must be read before the target differs from the other word */
  function countTellingSyllables(target, other) {
    const n = target.syllables.findIndex((syl, i) => syl !== other.syllables[i]);
    return n === -1 ? target.syllables.length : n + 1;
  }

  /* Where two written words differ: KA[L]A / KA[N]A. When little is shared, only the first differing letter. */
  function findDifference(a, b) {
    let start = 0;
    while (start < a.length && start < b.length && a[start] === b[start]) start += 1;
    let tail = 0;
    while (tail < Math.min(a.length, b.length) - start && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail += 1;
    const size = Math.max(a.length, b.length) - start - tail;
    const endOf = (text) => (size <= 3 ? text.length - tail : Math.min(text.length, start + 1));
    return [[start, endOf(a)], [start, endOf(b)]];
  }

  /* ---------- Round state ---------- */

  const advanceGate = EskariUI.createAdvanceGate(450);
  let session = null;
  let phase = 'idle'; // 'solving' | 'solved' | 'teacher-wait' | 'teacher-revealed' | 'end'
  let target = null;
  let choices = [];
  let cards = [];
  let missCount = 0;
  let solvedWords = [];
  let prepared = null; // the next question's pictures, chosen early so they can be decoded early
  let turnToken = 0;
  let galleryTimer = 0;

  function startGame() {
    clearTimeout(galleryTimer);
    endScreenCtrl.hide();
    EskariAudio.setMuted(config.audioId === 'off');
    if (config.audioId === 'on') EskariAudio.unlock();
    syncSoundButton();

    const openEnded = config.roundId === 'vapaa';
    const words = openEnded ? buildOpenStream() : buildRound();
    session = EskariScheduler.createSession({
      pool: words.map(w => w.id),
      roundLength: ROUND_LENGTH,
      openEnded,
      preserveOrder: true,
      maxExtraTurns: isTeacher ? 0 : 3,
      sameGroup: (a, b) => initialOf(WORD_BY_ID.get(a)) === initialOf(WORD_BY_ID.get(b))
    });

    solvedWords = [];
    prepared = null;
    el.gameScreen.classList.toggle('mode-teacher', isTeacher);
    el.gameScreen.classList.toggle('is-picture-prompt', isPicturePrompt);
    el.gameScreen.classList.toggle('has-long-words', config.wordsId === 'kaikki');
    el.progressDots.classList.toggle('hidden', openEnded);
    loadTurn(false);
  }

  function renderProgress() {
    EskariUI.renderProgressDots(el.progressDots, session.progress());
  }

  /* ---------- Prompt ---------- */

  function setPrompt(html, length) {
    el.promptWord.classList.toggle('len-med', length > 7 && length <= 11);
    el.promptWord.classList.toggle('len-long', length > 11);
    el.promptWord.innerHTML = html;
  }

  /* Syllables with hyphens between them; the first cueCount ones are highlighted */
  function showSyllables(cueCount = 0) {
    const html = target.syllables
      .map((syl, i) => `<span class="prompt-syl${i < cueCount ? ' is-cue' : ''}">${syl}</span>`)
      .join('<span class="prompt-hyphen">-</span>');
    setPrompt(html, textOf(target).length + target.syllables.length - 1);
  }

  /* The part of the word that Alku and Tavu ask for */
  const leadOf = (word) => (config.modeId === 'alku' ? initialOf(word) : word.syllables[0]);

  const pictureHtml = (word) => `<img class="pic-img" src="${EskariArt.wordUrl(word.id)}" alt="" decoding="sync" draggable="false" />`;

  function showQuestion() {
    if (showsOnlyStart(config.modeId)) setPrompt(leadOf(target), leadOf(target).length);
    else if (isPicturePrompt) el.promptWord.innerHTML = pictureHtml(target);
    else setPrompt(textOf(target), textOf(target).length);
  }

  function showHint() {
    if (missCount === 1) {
      if (config.modeId === 'sana') showSyllables();
      return;
    }
    if (config.modeId === 'alku') {
      const [first] = target.syllables;
      setPrompt(`<span class="prompt-syl is-cue">${first}</span>`, first.length);
      return;
    }
    if (config.modeId === 'tavu') {
      showSyllables(1);
      return;
    }
    const other = choices.find((w, i) => w !== target && !cards[i].disabled);
    if (isPicturePrompt) {
      markDifference(other);
      return;
    }
    showSyllables(countTellingSyllables(target, other));
  }

  function markDifference(other) {
    const words = [target, other];
    findDifference(textOf(target), textOf(other)).forEach(([from, to], i) => {
      const text = textOf(words[i]);
      cards[choices.indexOf(words[i])].innerHTML = from < to
        ? `${text.slice(0, from)}<span class="is-cue">${text.slice(from, to)}</span>${text.slice(to)}`
        : text;
    });
  }

  function showAnswerWord(leadCls) {
    if (isPicturePrompt) return;
    const text = textOf(target);
    if (showsOnlyStart(config.modeId)) {
      const lead = leadOf(target);
      setPrompt(`<span class="prompt-lead ${leadCls}">${lead}</span>${text.slice(lead.length)}`, text.length);
    } else {
      setPrompt(text, text.length);
    }
  }

  /* ---------- Turns ---------- */

  function buildCards() {
    const longest = Math.max(...choices.map(w => textOf(w).length));
    el.picGrid.classList.toggle('len-long', longest > 9);
    cards = choices.map((word) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.disabled = isTeacher;
      if (isPicturePrompt) {
        btn.className = 'num-btn word-btn';
        btn.textContent = textOf(word);
      } else {
        btn.className = 'pic-card';
        btn.setAttribute('aria-label', textOf(word).toLowerCase());
        btn.innerHTML = pictureHtml(word);
      }
      EskariUI.bindFastTap(btn, () => handlePick(word, btn));
      return btn;
    });
    el.picGrid.replaceChildren(...cards);
  }

  const picturesOf = (word, options) => (isPicturePrompt ? [word] : options);

  /* Pick the next question's choices and decode its pictures ahead of time */
  function prepareNext() {
    const next = session.peekNext();
    if (!next || (prepared && prepared.key === next.key)) return;
    const word = WORD_BY_ID.get(next.key);
    prepared = { key: next.key, choices: buildChoices(word) };
    EskariArt.preloadWords(picturesOf(word, prepared.choices));
  }

  function loadTurn(animate) {
    if (animate && (!advanceGate.ready() || EskariUI.isSwapping(el.picGrid))) return;
    advanceGate.reset();
    if (session.isDone()) {
      showEndGallery();
      return;
    }

    const { key } = session.current();
    target = WORD_BY_ID.get(key);
    choices = prepared && prepared.key === key ? prepared.choices : buildChoices(target);
    prepared = null;
    missCount = 0;
    phase = isTeacher ? 'teacher-wait' : 'solving';
    renderProgress();

    const swap = EskariUI.beginSwap([el.promptWord, el.picGrid], { animate });
    el.promptCard.classList.remove('state-retry', 'is-right', 'is-assisted', 'is-teacher');

    const token = ++turnToken;
    const showPictures = () => {
      if (token !== turnToken) {
        swap.cancel();
        return;
      }
      showQuestion();
      buildCards();
      swap.commit();
      EskariUI.afterStageLive(() => {
        if (token === turnToken) prepareNext();
      });
    };
    const pictures = picturesOf(target, choices);
    if (pictures.every(w => EskariArt.isDecoded(w.id))) {
      showPictures();
    } else {
      if (!animate) el.picGrid.replaceChildren();
      const ready = EskariArt.preloadWords(pictures).then(showPictures);
      if (!animate) EskariUI.waitForReady(ready);
    }

    el.nextBar.classList.add('hidden');
    el.teacherBar.classList.toggle('hidden', !isTeacher);
    el.btnGmReveal.classList.remove('hidden');
    el.btnGmNext.classList.add('hidden');
  }

  function handlePick(word, btn) {
    if (phase !== 'solving' || btn.disabled || EskariUI.isSwapping(el.picGrid)) return;

    if (word === target) {
      EskariAudio.playSyllable(1, 0);
      EskariAudio.playSyllable(3, 0.11);
      finishTurn('is-right', { correct: missCount === 0 });
      return;
    }

    missCount += 1;
    btn.disabled = true;
    btn.classList.add('is-wrong');
    EskariAudio.playSoftTap();
    if (missCount < CHOICE_COUNT - 1) {
      EskariUI.showRetry(el.promptCard);
      showHint();
    } else {
      // Only the right picture is left: show it calmly, and let the word come back later
      finishTurn('is-assisted', { correct: false, assisted: true });
    }
  }

  function finishTurn(cardCls, result) {
    phase = isTeacher ? 'teacher-revealed' : 'solved';
    el.promptCard.classList.remove('state-retry');
    showAnswerWord(cardCls === 'is-assisted' ? 'is-assisted' : 'is-solved');

    if (isPicturePrompt) el.promptCard.classList.add(cardCls);
    cards.forEach((card, i) => {
      card.disabled = true;
      if (choices[i] === target) card.classList.add(cardCls);
      else if (!card.classList.contains('is-wrong')) card.classList.add('is-faded');
    });

    if (!solvedWords.includes(target)) solvedWords.push(target);
    session.record(result);
    renderProgress();
    advanceGate.arm();

    if (isTeacher) {
      el.btnGmReveal.classList.add('hidden');
      el.btnGmNext.classList.remove('hidden');
    } else {
      el.nextBar.classList.remove('hidden');
    }
  }

  function handleTeacherReveal() {
    if (phase !== 'teacher-wait' || EskariUI.isSwapping(el.picGrid) || cards.length === 0) return;
    EskariAudio.playSyllable(2, 0);
    finishTurn('is-teacher', { correct: true });
  }

  /* ---------- End gallery ---------- */

  function showEndGallery() {
    phase = 'end';
    turnToken += 1;
    endScreenCtrl.galleryGrid.replaceChildren(...solvedWords.slice(0, ROUND_LENGTH).map((word) => {
      const text = textOf(word);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'gallery-card';
      card.setAttribute('role', 'listitem');
      const lead = showsOnlyStart(config.modeId) ? leadOf(word) : '';
      const label = lead
        ? `<span class="gallery-ch is-practiced">${lead}</span>${text.slice(lead.length)}`
        : text;
      card.innerHTML = `
        <img class="gallery-img" src="${EskariArt.wordUrl(word.id)}" alt="" decoding="async" draggable="false" />
        <span class="gallery-word">${label}</span>`;
      EskariUI.bindFastTap(card, () => playGalleryCard(card));
      return card;
    }));
    endScreenCtrl.show();
    EskariAudio.playRoundComplete();
  }

  function playGalleryCard(card) {
    clearTimeout(galleryTimer);
    endScreenCtrl.galleryGrid.querySelectorAll('.playing').forEach(c => c.classList.remove('playing'));
    card.classList.add('playing');
    EskariAudio.playSyllable(2, 0);
    galleryTimer = setTimeout(() => card.classList.remove('playing'), 460);
  }

  /* ---------- Controls ---------- */

  const goToNext = () => loadTurn(true);
  EskariUI.bindFastTap(el.btnNext, goToNext, { on: 'up', guard: () => advanceGate.ready() });
  EskariUI.bindFastTap(el.btnGmReveal, handleTeacherReveal);
  EskariUI.bindFastTap(el.btnGmNext, goToNext, { on: 'up', guard: () => advanceGate.ready() });

  window.addEventListener('keydown', (e) => {
    if (!EskariUI.isStageLive()) return;
    const exitOpen = !el.exitModal.classList.contains('hidden');
    if (e.key === 'Escape') {
      if (phase === 'end') return;
      if (exitOpen) exitModalCtrl.close();
      else exitModalCtrl.open();
      return;
    }
    if (exitOpen) return;

    if (phase === 'solving' && e.key >= '1' && e.key <= String(CHOICE_COUNT)) {
      const i = Number(e.key) - 1;
      if (cards[i]) handlePick(choices[i], cards[i]);
      return;
    }
    if (e.key !== 'Enter' && e.code !== 'Space') return;
    if (phase === 'end') {
      if (!endScreenCtrl.isReady()) return;
      e.preventDefault();
      if (endScreenCtrl.canReplay()) startGame();
      else EskariUI.goHome();
    } else if (phase === 'solved' || phase === 'teacher-revealed') {
      e.preventDefault();
      goToNext();
    } else if (phase === 'teacher-wait') {
      e.preventDefault();
      handleTeacherReveal();
    }
  });

  if (window.__ESKARI_HOOKS) {
    window.__ESKARI_HOOKS[GAME_ID] = {
      LOOKALIKE_GROUPS,
      getEligibleWords,
      buildRound,
      buildOpenStream,
      buildChoices,
      countTellingSyllables,
      findDifference
    };
  }

  startGame();
})();
