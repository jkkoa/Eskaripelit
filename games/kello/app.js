/* Kello — Clock Reading (Lue) & Clock Setting (Aseta) for full and half hours
 * Answers follow spoken Finnish ("puoli 4"); the digital form (3:30) replaces it once the turn is solved.
 * Both hands are always geared together. In Aseta the child winds them with the roller below the clock,
 * without snapping, and ✓ accepts a time within TOLERANCE_MIN.
 */
(() => {
  const { EskariUI, EskariScheduler } = window;
  const GAME_ID = 'kello';
  EskariUI.setLastGameId(GAME_ID);

  const ROUND_LENGTH = 8;
  const DAY = 720; // one lap of the hour hand, in minutes
  const TOLERANCE_MIN = 5;

  const ROLLER_PX_PER_HOUR = 370;
  const MAX_SPEED = 48;  // clock minutes per second, so the minute hand stays easy to follow
  const MAX_LEAD = 7;    // how far (clock minutes) a fast swipe may run ahead of the hands

  const saved = EskariUI.getGameConfig(GAME_ID);
  const config = {
    timesId: saved.times || 'tasa',
    taskId: saved.task || 'lue',
    modeId: saved.playMode === 'teacher' ? 'teacher' : 'player'
  };

  /* ---------- Pure time helpers (a time is minutes past 12, 0–719) ---------- */

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  const coin = () => Math.random() < 0.5;
  const wrap = (min) => ((min % DAY) + DAY) % DAY;
  const isHalf = (time) => time % 60 !== 0;

  /* The number said aloud: 3:00 → 3, 3:30 → 4 ("puoli neljä") */
  const spokenNumber = (time) => Math.floor(wrap(time + (isHalf(time) ? 30 : 0)) / 60) || 12;
  const spokenLabel = (time) => (isHalf(time) ? `puoli ${spokenNumber(time)}` : String(spokenNumber(time)));
  const digitalLabel = (time) => `${Math.floor(time / 60) || 12}:${isHalf(time) ? '30' : '00'}`;

  const fullHour = (n) => wrap(n * 60);
  const halfTo = (n) => wrap(n * 60 - 30);

  /* Signed shortest distance from target to time, −360…360 */
  function offsetFrom(time, target) {
    const d = wrap(time - target);
    return d > DAY / 2 ? d - DAY : d;
  }

  const isCloseEnough = (time, target) => Math.abs(offsetFrom(time, target)) <= TOLERANCE_MIN;

  /* Tasatunnit: 8 full hours. Puolet: 8 half hours. Sekoitus: 4 of each, so both hands have to be read.
     Never opens on 12:00 (the hands overlap) and never says the same number twice in a row. */
  function buildTimePool(timesId) {
    const hours = Array.from({ length: 12 }, (_, i) => i + 1);
    const pick = (count, toTime) => shuffle(hours).slice(0, count).map(toTime);
    let pool = [];
    for (let attempt = 0; attempt < 200; attempt++) {
      if (timesId === 'sekoitus') pool = shuffle([...pick(ROUND_LENGTH / 2, halfTo), ...pick(ROUND_LENGTH / 2, fullHour)]);
      else pool = pick(ROUND_LENGTH, timesId === 'puolet' ? halfTo : fullHour);
      const repeats = pool.some((t, i) => i > 0 && spokenNumber(t) === spokenNumber(pool[i - 1]));
      if (pool[0] !== 0 && !repeats) break;
    }
    return pool;
  }

  /* Four options built from real misreadings, varied so that their pattern never gives the answer away */
  function buildChoices(target, timesId) {
    return shuffle(timesId === 'sekoitus' ? mixedChoices(target) : sameKindChoices(target));
  }

  /* Tasatunnit & Puolet: four neighbouring numbers with the answer equally often in each place.
     Half the time the furthest one is swapped for the number the minute hand points at. */
  function sameKindChoices(target) {
    const toTime = isHalf(target) ? halfTo : fullHour;
    const minuteHandAt = toTime(isHalf(target) ? 6 : 12);
    const n = spokenNumber(target);
    const place = Math.floor(Math.random() * 4);
    const picks = [0, 1, 2, 3].map((i) => toTime(n - place + i));
    if (coin() && !picks.includes(minuteHandAt)) picks[place < 2 ? 3 : 0] = minuteHandAt;
    return picks;
  }

  /* Sekoitus: always two full and two half hours, and which number is repeated varies */
  function mixedChoices(target) {
    const n = spokenNumber(target);
    const picks = [target];
    const add = (time) => {
      if (picks.length < 4 && !picks.includes(time)) picks.push(time);
    };

    if (isHalf(target)) {
      add(halfTo(n - 1)); // the hour just passed
      if (coin()) {
        add(fullHour(coin() ? n : n - 1)); // missed the half
        add(fullHour(6));                  // read the minute hand
      }
      add(fullHour(n));
      add(fullHour(n - 1));
    } else {
      const near = coin() ? n + 1 : n - 1;
      if (coin()) {
        add(fullHour(near));
        add(halfTo(n));
        add(halfTo(near));
      } else {
        add(fullHour(n === 12 ? 6 : 12)); // read the minute hand
        add(halfTo(coin() ? n : near));
        add(halfTo(n + 1));
        add(halfTo(n - 1));
      }
    }
    return picks;
  }

  /* Aseta starts one step to two hours away from the answer, in either direction */
  function buildStartOffset(timesId) {
    const step = timesId === 'tasa' ? 60 : 30;
    const steps = 1 + Math.floor(Math.random() * (120 / step));
    return steps * step * (coin() ? 1 : -1);
  }

  /* Which hand led to a wrong answer: the minute hand if only the half was missed, else the hour hand */
  function misreadHand(choice, target) {
    return spokenNumber(choice) === spokenNumber(target) ? 'minute' : 'hour';
  }

  function wrongHands(time, target) {
    const m = Math.abs(offsetFrom(time, target)) % 60;
    return Math.min(m, 60 - m) > TOLERANCE_MIN ? 'minute' : 'hour';
  }

  /* ---------- Elements & clock drawing ---------- */

  const $ = (id) => document.getElementById(id);
  const el = {
    gameScreen: $('game-screen'),
    progressDots: $('progress-dots'),
    btnExit: $('btn-exit'),
    stageCard: $('stage-card'),
    layerFace: $('layer-face'),
    layerHint: $('layer-hint'),
    layerHands: $('layer-hands'),
    handHour: $('hand-hour'),
    handMinute: $('hand-minute'),
    haloHour: $('halo-hour'),
    haloMinute: $('halo-minute'),
    ghostHour: $('ghost-hour'),
    ghostMinute: $('ghost-minute'),
    timeLabel: $('time-label'),
    roller: $('roller'),
    rollerRibs: $('roller-ribs'),
    confirmBar: $('confirm-bar'),
    btnCheck: $('btn-check'),
    keypad: $('keypad'),
    nextBar: $('next-bar'),
    btnNext: $('btn-next'),
    teacherBar: $('teacher-bar'),
    btnGmReveal: $('btn-gm-reveal'),
    btnGmNext: $('btn-gm-next'),
    exitModal: $('exit-modal'),
    endScreen: $('end-screen')
  };

  el.btnCheck.innerHTML = EskariUI.ICON_CHECK;
  el.btnNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;
  el.btnGmNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;

  const isSetting = config.taskId === 'aseta';
  /* The word is in capitals, the letters preschoolers read first */
  const screenLabel = (time) => spokenLabel(time).toUpperCase();
  const isTeacher = config.modeId === 'teacher';

  function polar(deg, r) {
    const a = (deg * Math.PI) / 180;
    return [(200 + r * Math.sin(a)).toFixed(1), (200 - r * Math.cos(a)).toFixed(1)];
  }

  function arrowPath(len, shaft, head, headLen) {
    const neck = 200 - len + headLen;
    return `M${200 - shaft / 2} 200V${neck}H${200 - head / 2}L200 ${200 - len}L${200 + head / 2} ${neck}H${200 + shaft / 2}V200Z`;
  }

  function renderFace() {
    const parts = [
      '<circle class="clock-rim" cx="200" cy="200" r="193" />',
      '<circle class="clock-dial" cx="200" cy="200" r="178" />'
    ];
    for (let i = 0; i < 60; i++) {
      const [x, y] = polar(i * 6, 166);
      parts.push(`<circle class="clock-dot" cx="${x}" cy="${y}" r="${i % 5 ? 2.6 : 5}" />`);
    }
    for (let h = 1; h <= 12; h++) {
      const [x, y] = polar(h * 30, 132);
      parts.push(`<text class="clock-numeral" x="${x}" y="${y}" dy=".35em">${h}</text>`);
    }
    el.layerFace.innerHTML = parts.join('');

    // The tips stop just short of the numerals, so no hand ever covers one
    const hour = arrowPath(72, 15, 38, 27);
    const minute = arrowPath(105, 11, 30, 25);
    for (const node of [el.handHour, el.haloHour, el.ghostHour]) node.setAttribute('d', hour);
    for (const node of [el.handMinute, el.haloMinute, el.ghostMinute]) node.setAttribute('d', minute);
  }

  const rotate = (node, deg) => node.setAttribute('transform', `rotate(${deg.toFixed(2)} 200 200)`);

  function drawHands() {
    for (const node of [el.handHour, el.haloHour]) rotate(node, shownTime / 2);
    for (const node of [el.handMinute, el.haloMinute]) rotate(node, shownTime * 6);
  }

  function clearHints() {
    el.layerHint.textContent = '';
    for (const node of [el.haloHour, el.haloMinute, el.ghostHour, el.ghostMinute]) node.classList.remove('is-on');
    el.handMinute.classList.remove('is-dim');
  }

  function showHalo(which) {
    el.haloHour.classList.toggle('is-on', which === 'hour');
    el.haloMinute.classList.toggle('is-on', which === 'minute');
  }

  function showGhostHands() {
    rotate(el.ghostHour, targetTime / 2);
    rotate(el.ghostMinute, targetTime * 6);
    el.ghostHour.classList.add('is-on');
    el.ghostMinute.classList.add('is-on');
  }

  /* Lue, second hint: the hour hand on its way to the number that is said */
  function showSpokenNumberHint() {
    const n = spokenNumber(targetTime);
    const [cx, cy] = polar(n * 30, 132);
    let wedge = '';
    if (isHalf(targetTime)) {
      const [x1, y1] = polar(n * 30 - 30, 108);
      const [x2, y2] = polar(n * 30, 108);
      wedge = `<path d="M200 200L${x1} ${y1}A108 108 0 0 1 ${x2} ${y2}Z" />`;
    }
    el.layerHint.innerHTML = `<g class="clock-hint reveal-fade">${wedge}<circle cx="${cx}" cy="${cy}" r="27" /></g>`;
    showHalo(null);
    el.handMinute.classList.add('is-dim');
  }

  /* ---------- Round state ---------- */

  const advanceGate = EskariUI.createAdvanceGate(450);
  let session = null;
  let phase = 'idle';
  let targetTime = 0;
  let shownTime = 0;  // what the hands show; runs past 0–719 while winding
  let goalTime = 0;   // where the roller has been turned to
  let missCount = 0;
  let swapReadyAt = 0;
  let choices = [];
  let choiceBtns = [];

  const isOpen = () => phase === 'answering' || phase === 'retry';

  const exitModalCtrl = EskariUI.wireExitModal({
    triggerBtn: el.btnExit,
    modal: el.exitModal,
    onConfirm: () => {
      EskariUI.clearSwap(el.timeLabel);
      stopClock();
      EskariUI.goHome();
    }
  });

  const endScreenCtrl = EskariUI.createEndScreen({
    container: el.endScreen,
    gameId: GAME_ID,
    onReplay: startRound
  });

  /* ---------- Clock motion ---------- */

  let clockRaf = 0;
  let lastTick = 0;
  let drag = null;
  let ribOffset = 0;

  function stopClock() {
    if (clockRaf) cancelAnimationFrame(clockRaf);
    clockRaf = 0;
    drag = null;
    el.roller.classList.remove('dragging');
  }

  function followRoller(now) {
    const dt = Math.min(50, Math.max(0, now - lastTick)) / 1000;
    lastTick = now;
    const gap = goalTime - shownTime;
    const step = MAX_SPEED * dt;
    shownTime = Math.abs(gap) <= step ? goalTime : shownTime + Math.sign(gap) * step;
    drawHands();
    clockRaf = shownTime !== goalTime ? requestAnimationFrame(followRoller) : 0;
  }

  function wind(minutes) {
    const next = Math.max(shownTime - MAX_LEAD, Math.min(shownTime + MAX_LEAD, goalTime + minutes));
    ribOffset += ((next - goalTime) / 60) * ROLLER_PX_PER_HOUR;
    goalTime = next;
    el.rollerRibs.style.transform = `translate3d(${(ribOffset % 40).toFixed(1)}px, 0, 0)`;
    if (!isTeacher) el.btnCheck.disabled = false;
    if (phase === 'retry') {
      el.stageCard.classList.remove('state-retry');
      showHalo(null);
    }
    if (!clockRaf) {
      lastTick = performance.now();
      clockRaf = requestAnimationFrame(followRoller);
    }
  }

  function glideTo(time, ms) {
    stopClock();
    goalTime = time;
    const from = shownTime;
    if (EskariUI.prefersReducedMotion() || Math.abs(time - from) < 0.01) {
      shownTime = time;
      drawHands();
      return;
    }
    const start = performance.now();
    const frame = (now) => {
      const k = Math.min(1, Math.max(0, (now - start) / ms));
      const eased = k < 0.5 ? 2 * k * k : 1 - ((2 - 2 * k) ** 2) / 2;
      shownTime = from + (time - from) * eased;
      drawHands();
      clockRaf = k < 1 ? requestAnimationFrame(frame) : 0;
    };
    clockRaf = requestAnimationFrame(frame);
  }

  /* Let the hands settle on the exact answer, taking the short way round */
  function glideToTarget() {
    const off = offsetFrom(shownTime, targetTime);
    glideTo(shownTime - off, Math.max(500, (Math.abs(off) / MAX_SPEED) * 1000));
  }

  /* Next question: the old hands fade out fully before the new ones fade in; the clock face stays put */
  function swapHands(apply, animate) {
    const hands = el.layerHands;
    if (!animate || EskariUI.prefersReducedMotion() || typeof hands.animate !== 'function') {
      apply();
      return;
    }
    hands.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: EskariUI.motionMs('--dur-turn-out'),
      easing: 'ease-in',
      fill: 'forwards'
    }).finished.then((out) => {
      apply();
      hands.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: EskariUI.motionMs('--dur-turn-in'),
        easing: 'ease-out'
      });
      out.cancel();
    }, apply);
  }

  /* ---------- Rendering ---------- */

  function renderProgress() {
    EskariUI.renderProgressDots(el.progressDots, session.progress());
  }

  /* One form at a time: 'hidden' (Lue asks for it), 'spoken' (PUOLI 4) or 'digital' (3:30) */
  function renderTimeLabel(form) {
    if (form === 'hidden') {
      el.timeLabel.innerHTML = '<div class="time-slot" aria-hidden="true">?</div>';
      return;
    }
    const isDigital = form === 'digital';
    el.timeLabel.innerHTML = `<div class="time-value${isDigital ? ' is-new' : ''}">${isDigital ? digitalLabel(targetTime) : screenLabel(targetTime)}</div>`;
  }

  function buildKeypad() {
    choices = buildChoices(targetTime, config.timesId);
    choiceBtns = choices.map((time) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'num-btn';
      btn.textContent = screenLabel(time);
      EskariUI.bindFastTap(btn, () => {
        if (!btn.disabled) handleChoice(time, btn);
      });
      return btn;
    });
    el.keypad.replaceChildren(...choiceBtns);
  }

  function startRound() {
    endScreenCtrl.hide();
    session = EskariScheduler.createSession({
      pool: buildTimePool(config.timesId),
      roundLength: ROUND_LENGTH,
      preserveOrder: true,
      maxExtraTurns: isTeacher ? 0 : 3,
      maxRequeuesPerKey: 2
    });
    el.gameScreen.classList.toggle('mode-teacher', isTeacher);
    el.gameScreen.classList.toggle('is-setting', isSetting);
    el.roller.classList.toggle('hidden', !isSetting);
    prepareTurn(false);
  }

  function prepareTurn(animate) {
    const item = session.current();
    if (!item) {
      finishRound();
      return;
    }

    stopClock();
    phase = 'answering';
    advanceGate.reset();
    swapReadyAt = animate ? performance.now() + EskariUI.motionMs('--dur-turn-out') : 0;
    missCount = 0;
    targetTime = Number(item.key);
    const startTime = isSetting ? targetTime + buildStartOffset(config.timesId) : targetTime;

    renderProgress();
    el.stageCard.classList.remove('state-correct', 'state-teacher-focus', 'state-retry');
    el.btnCheck.classList.remove('is-chosen', 'pressed');
    el.roller.classList.remove('is-resting');
    el.nextBar.classList.add('hidden');

    swapHands(() => {
      clearHints();
      shownTime = startTime;
      goalTime = startTime;
      drawHands();
    }, animate);
    EskariUI.swapContent(el.timeLabel, () => renderTimeLabel(isSetting ? 'spoken' : 'hidden'), { animate });

    el.teacherBar.classList.toggle('hidden', !isTeacher);
    el.confirmBar.classList.toggle('hidden', isTeacher || !isSetting);
    el.keypad.classList.toggle('hidden', isTeacher || isSetting);
    if (isTeacher) {
      el.btnGmReveal.classList.remove('hidden');
      el.btnGmNext.classList.add('hidden');
    } else if (isSetting) {
      el.btnCheck.disabled = true;
    } else {
      buildKeypad();
    }
  }

  /* ---------- Answers ---------- */

  function settleTurn(cardState) {
    phase = 'verified';
    renderProgress();
    clearHints();
    el.stageCard.classList.remove('state-correct', 'state-retry');
    el.stageCard.classList.add(cardState);
    el.roller.classList.add('is-resting');
    /* In Lue a revealed answer is the word itself: the child has not found "PUOLI 4" yet, and 3:30 would not tell it */
    renderTimeLabel(isSetting || cardState === 'state-correct' ? 'digital' : 'spoken');
    if (isSetting) glideToTarget();
    advanceGate.arm();
  }

  function completeCorrectTurn(btn) {
    session.record({ correct: missCount === 0, assisted: false });
    settleTurn('state-correct');
    choiceBtns.forEach((b) => { b.disabled = true; });
    EskariUI.showChosenThen(btn, () => {
      el.confirmBar.classList.add('hidden');
      el.keypad.classList.add('hidden');
      el.nextBar.classList.remove('hidden');
    });
  }

  /* Third miss: show the answer calmly; the scheduler brings this time back later */
  function completeAssistedTurn() {
    session.record({ correct: false, assisted: true });
    settleTurn('state-retry');
    el.confirmBar.classList.add('hidden');
    el.keypad.classList.add('hidden');
    el.nextBar.classList.remove('hidden');
  }

  function handleChoice(time, btn) {
    if (!isOpen() || isTeacher || isSetting) return;
    if (performance.now() < swapReadyAt) return;

    if (time === targetTime) {
      completeCorrectTurn(btn);
      return;
    }

    missCount += 1;
    if (missCount >= 3) {
      completeAssistedTurn();
      return;
    }
    phase = 'retry';
    btn.classList.add('wrong');
    btn.disabled = true;
    EskariUI.showRetry(el.stageCard);
    if (missCount === 1) showHalo(misreadHand(time, targetTime));
    else showSpokenNumberHint();
  }

  function handleCheck() {
    if (!isOpen() || isTeacher || !isSetting || el.btnCheck.disabled) return;
    stopClock();
    goalTime = shownTime;

    if (isCloseEnough(shownTime, targetTime)) {
      completeCorrectTurn(el.btnCheck);
      return;
    }

    missCount += 1;
    if (missCount >= 3) {
      completeAssistedTurn();
      return;
    }
    phase = 'retry';
    el.btnCheck.disabled = true;
    EskariUI.showRetry(el.stageCard);
    showHalo(wrongHands(shownTime, targetTime));
    if (missCount >= 2) showGhostHands();
  }

  function revealForTeacher() {
    if (!isOpen() || performance.now() < swapReadyAt) return;
    session.record({ correct: true, assisted: false });
    settleTurn('state-teacher-focus');
    el.btnGmReveal.classList.add('hidden');
    el.btnGmNext.classList.remove('hidden');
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
    stopClock();
    endScreenCtrl.show();
  }

  /* ---------- Roller input ---------- */

  const canWind = () => isSetting && isOpen() && performance.now() >= swapReadyAt;

  el.roller.addEventListener('pointerdown', (e) => {
    if (!EskariUI.isStageLive() || !EskariUI.isValidPointerDown(e)) return;
    if (drag || !canWind()) return;
    e.preventDefault();
    drag = { id: e.pointerId, x: e.clientX };
    el.roller.classList.add('dragging');
    try { el.roller.setPointerCapture(e.pointerId); } catch (_) {}
  });

  el.roller.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    e.preventDefault();
    const dx = e.clientX - drag.x;
    drag.x = e.clientX;
    if (dx !== 0) wind((dx / ROLLER_PX_PER_HOUR) * 60);
  });

  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    drag = null;
    el.roller.classList.remove('dragging');
  }

  el.roller.addEventListener('pointerup', endDrag);
  el.roller.addEventListener('pointercancel', endDrag);
  el.roller.addEventListener('lostpointercapture', endDrag);
  window.addEventListener('blur', () => endDrag());

  EskariUI.bindFastTap(el.btnCheck, handleCheck);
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
    const isGo = e.code === 'Space' || e.key === 'Enter';
    if (!el.endScreen.classList.contains('hidden')) {
      if (!isGo || !endScreenCtrl.isReady()) return;
      e.preventDefault();
      if (endScreenCtrl.canReplay()) startRound();
      else EskariUI.goHome();
      return;
    }

    if (isOpen()) {
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && canWind()) {
        e.preventDefault();
        wind(e.key === 'ArrowRight' ? 5 : -5);
      } else if (isGo && isTeacher) {
        e.preventDefault();
        revealForTeacher();
      } else if (isGo && isSetting) {
        e.preventDefault();
        handleCheck();
      } else if (!isTeacher && !isSetting && /^[1-4]$/.test(e.key)) {
        const btn = choiceBtns[Number(e.key) - 1];
        if (btn && !btn.disabled) {
          e.preventDefault();
          handleChoice(choices[Number(e.key) - 1], btn);
        }
      }
    } else if (phase === 'verified' && isGo) {
      e.preventDefault();
      nextTurn();
    }
  });

  if (window.__ESKARI_HOOKS) {
    window.__ESKARI_HOOKS.kello = {
      ROUND_LENGTH,
      buildTimePool,
      buildChoices,
      buildStartOffset,
      spokenLabel,
      digitalLabel,
      spokenNumber,
      isHalf,
      isCloseEnough,
      misreadHand,
      wrongHands
    };
  }

  renderFace();
  startRound();
})();
