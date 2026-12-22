/* Eskaripelit — Offline Pre-Rendered Marimba Web Audio Engine
 * Warm rising pentatonic marimba chimes pre-computed into PCM waveforms.
 * §6 fix: eagerly precomputes PCM for notes 0–1 synchronously on boot so the
 * very first drum tap after direct Hub launch plays crisply on iPadOS Safari.
 */
window.EskariAudio = (() => {
  let ctx = null;
  let muted = false;
  let noteBuffers = null;
  let softTapBuffer = null;
  let silentBuffer = null;
  let needsPrime = true;
  let resumeInFlight = null;
  let lastPrimeAt = 0;

  // Rising C-major pentatonic scale (C5, D5, E5, G5, A5, C6)
  const MARIMBA_FREQS = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
  const SYNTH_SAMPLE_RATE = 24000;
  const SCHEDULE_CUSHION_SEC = 0.01;
  const PRIME_COOLDOWN_MS = 120;
  const scheduleIdle = window.requestIdleCallback || ((cb) => setTimeout(cb, 40));

  const notePcm = new Array(MARIMBA_FREQS.length).fill(null);
  let softTapPcm = null;

  function renderMarimbaPcm(freq, duration = 0.42) {
    const sampleRate = SYNTH_SAMPLE_RATE;
    const length = Math.ceil(sampleRate * duration);
    const data = new Float32Array(length);

    const invSr = 1 / sampleRate;
    const w1Step = 2 * Math.PI * freq * invSr;
    const w2Step = w1Step * 4;
    const cos1 = Math.cos(w1Step);
    const sin1 = Math.sin(w1Step);
    const cos2 = Math.cos(w2Step);
    const sin2 = Math.sin(w2Step);
    const decay1 = Math.exp(-8.5 * invSr);
    const decay2 = Math.exp(-42 * invSr);

    const atk1Samples = Math.max(1, Math.floor(0.006 * sampleRate));
    const atk2Samples = Math.max(1, Math.floor(0.003 * sampleRate));
    const atk1Inv = 1 / (0.006 * sampleRate);
    const atk2Inv = 1 / (0.003 * sampleRate);
    const fadeOutSamples = Math.max(1, Math.floor(0.004 * sampleRate));
    const fadeOutStart = length - fadeOutSamples;

    let r1 = 1, i1 = 0;
    let r2 = 1, i2 = 0;
    let env1 = 1;
    let env2 = 1;

    for (let i = 0; i < length; i++) {
      let e1;
      if (i < atk1Samples) {
        e1 = i * atk1Inv;
      } else {
        if (i === atk1Samples) env1 = Math.exp(-8.5 * (i * invSr - 0.006));
        e1 = env1;
        env1 *= decay1;
      }

      let e2;
      if (i < atk2Samples) {
        e2 = i * atk2Inv;
      } else {
        if (i === atk2Samples) env2 = Math.exp(-42 * (i * invSr - 0.003));
        e2 = env2;
        env2 *= decay2;
      }

      let sample = i1 * e1 * 0.24 + i2 * e2 * 0.038;
      if (i >= fadeOutStart) {
        sample *= (length - i) / fadeOutSamples;
      }
      data[i] = sample;

      const nr1 = r1 * cos1 - i1 * sin1;
      i1 = r1 * sin1 + i1 * cos1;
      r1 = nr1;

      const nr2 = r2 * cos2 - i2 * sin2;
      i2 = r2 * sin2 + i2 * cos2;
      r2 = nr2;
    }
    return data;
  }

  function renderSoftWoodTapPcm() {
    const sampleRate = SYNTH_SAMPLE_RATE;
    const duration = 0.12;
    const length = Math.ceil(sampleRate * duration);
    const data = new Float32Array(length);

    const invSr = 1 / sampleRate;
    const wStep = 2 * Math.PI * 330 * invSr;
    const cosW = Math.cos(wStep);
    const sinW = Math.sin(wStep);
    const decay = Math.exp(-32 * invSr);
    const atkSamples = Math.max(1, Math.floor(0.004 * sampleRate));
    const atkInv = 1 / (0.004 * sampleRate);

    let r = 1, im = 0;
    let env = 1;

    for (let i = 0; i < length; i++) {
      let e;
      if (i < atkSamples) {
        e = i * atkInv;
      } else {
        if (i === atkSamples) env = Math.exp(-32 * (i * invSr - 0.004));
        e = env;
        env *= decay;
      }
      data[i] = im * e * 0.14;
      const nr = r * cosW - im * sinW;
      im = r * sinW + im * cosW;
      r = nr;
    }
    return data;
  }

  function getNotePcm(idx) {
    if (!notePcm[idx]) {
      notePcm[idx] = renderMarimbaPcm(MARIMBA_FREQS[idx]);
    }
    return notePcm[idx];
  }

  function getSoftTapPcm() {
    if (!softTapPcm) {
      softTapPcm = renderSoftWoodTapPcm();
    }
    return softTapPcm;
  }

  // §6 Direct-launch readiness: compute notes 0–1 eagerly on boot; remaining notes + soft tap on idle
  notePcm[0] = renderMarimbaPcm(MARIMBA_FREQS[0]);
  notePcm[1] = renderMarimbaPcm(MARIMBA_FREQS[1]);

  (function precomputeRemainingIdle() {
    let nextIdx = 2;
    function step() {
      while (nextIdx < MARIMBA_FREQS.length && notePcm[nextIdx]) {
        nextIdx += 1;
      }
      if (nextIdx < MARIMBA_FREQS.length) {
        notePcm[nextIdx] = renderMarimbaPcm(MARIMBA_FREQS[nextIdx]);
        nextIdx += 1;
        scheduleIdle(step);
      } else if (!softTapPcm) {
        softTapPcm = renderSoftWoodTapPcm();
      }
    }
    // In a game, wait until it has finished opening
    if (window.EskariUI) EskariUI.afterStageLive(() => scheduleIdle(step));
    else scheduleIdle(step);
  })();

  function pcmToAudioBuffer(ac, pcm) {
    const buffer = ac.createBuffer(1, pcm.length, SYNTH_SAMPLE_RATE);
    buffer.getChannelData(0).set(pcm);
    return buffer;
  }

  function materializeAllBuffers(ac) {
    if (!noteBuffers) {
      noteBuffers = new Array(MARIMBA_FREQS.length).fill(null);
    }
    for (let i = 0; i < MARIMBA_FREQS.length; i++) {
      if (!noteBuffers[i]) {
        noteBuffers[i] = pcmToAudioBuffer(ac, getNotePcm(i));
      }
    }
    if (!softTapBuffer) {
      softTapBuffer = pcmToAudioBuffer(ac, getSoftTapPcm());
    }
    if (!silentBuffer) {
      silentBuffer = ac.createBuffer(1, 128, ac.sampleRate);
    }
  }

  function createAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      return new AudioCtx({ latencyHint: 'interactive' });
    } catch (_) {
      return new AudioCtx();
    }
  }

  function hasUserActivation() {
    return Boolean(navigator.userActivation && navigator.userActivation.isActive);
  }

  function primeOutput(ac) {
    if (!ac || !silentBuffer) return;
    const now = performance.now();
    if (now - lastPrimeAt < PRIME_COOLDOWN_MS) return;
    lastPrimeAt = now;
    try {
      const src = ac.createBufferSource();
      src.buffer = silentBuffer;
      src.connect(ac.destination);
      src.start(0);
    } catch (_) {}
  }

  /* fresh: ask again even if an earlier resume is still pending. Safari can leave a resume() made
     without a tap (after switching apps) unsettled forever, so a tap must never wait for it. */
  function resumeContext(ac, { fresh = false } = {}) {
    if (!ac || ac.state === 'running') {
      needsPrime = false;
      resumeInFlight = null;
      return Promise.resolve();
    }
    if (resumeInFlight && !fresh) return resumeInFlight;
    const p = ac.resume()
      .then(() => {
        if (ctx === ac && ac.state === 'running') {
          needsPrime = false;
        }
      })
      .catch(() => {})
      .finally(() => {
        if (resumeInFlight === p) {
          resumeInFlight = null;
        }
      });
    resumeInFlight = p;
    return p;
  }

  function prepareContext() {
    if (muted) return null;
    if (!ctx) {
      ctx = createAudioContext();
      if (!ctx) return null;
      try {
        ctx.addEventListener('statechange', () => {
          if (ctx.state === 'running') {
            needsPrime = false;
            resumeInFlight = null;
          }
        });
      } catch (_) {}
      materializeAllBuffers(ctx);
      needsPrime = ctx.state !== 'running';
    }
    return ctx;
  }

  function ensureContext() {
    const ac = prepareContext();
    if (!ac) return null;
    if (needsPrime || ac.state !== 'running') {
      primeOutput(ac);
      if (ac.state === 'running') {
        needsPrime = false;
      } else {
        resumeContext(ac);
      }
    }
    return ac;
  }

  function getNoteBuffer(ac, idx) {
    if (!noteBuffers[idx]) {
      noteBuffers[idx] = pcmToAudioBuffer(ac, getNotePcm(idx));
    }
    return noteBuffers[idx];
  }

  function startBufferNow(ac, buffer, delaySec) {
    const src = ac.createBufferSource();
    src.buffer = buffer;
    src.connect(ac.destination);
    if (delaySec > 0) {
      src.start(ac.currentTime + SCHEDULE_CUSHION_SEC + delaySec);
    } else {
      src.start(0);
    }
  }

  function playBuffer(buffer, delaySec = 0) {
    const ac = prepareContext();
    if (!ac || !buffer) return;
    if (ac.state !== 'running') {
      resumeContext(ac);
    }
    startBufferNow(ac, buffer, delaySec);
  }

  function unlock() {
    const ac = prepareContext();
    if (ac && hasUserActivation()) {
      ensureContext();
    }
  }

  function setMuted(flag) {
    const next = Boolean(flag);
    const changed = muted !== next;
    muted = next;
    if (muted) {
      needsPrime = true;
      if (ctx && ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      }
    } else if (changed || hasUserActivation()) {
      ensureContext();
    } else {
      prepareContext();
    }
  }

  function isMuted() {
    return muted;
  }

  function playSyllable(stepIndex = 0, delaySec = 0) {
    const ac = prepareContext();
    if (!ac || !noteBuffers) return;
    const idx = Math.max(0, Math.min(stepIndex, noteBuffers.length - 1));
    playBuffer(getNoteBuffer(ac, idx), delaySec);
  }

  function playSoftTap() {
    const ac = prepareContext();
    if (!ac) return;
    if (!softTapBuffer) softTapBuffer = pcmToAudioBuffer(ac, getSoftTapPcm());
    playBuffer(softTapBuffer, 0);
  }

  function playRoundComplete() {
    if (muted) return;
    const ac = prepareContext();
    if (!ac || !noteBuffers) return;
    const schedule = () => {
      if (muted || ctx !== ac || ac.state !== 'running') return;
      const base = ac.currentTime + SCHEDULE_CUSHION_SEC;
      [0, 2, 3, 5].forEach((noteIdx, i) => {
        const src = ac.createBufferSource();
        src.buffer = getNoteBuffer(ac, noteIdx);
        src.connect(ac.destination);
        src.start(base + i * 0.11);
      });
    };
    if (ac.state === 'running') {
      schedule();
    } else {
      resumeContext(ac).then(schedule);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) {
      resumeInFlight = null;
      needsPrime = true;
      lastPrimeAt = 0;
      if (ctx.state === 'running') ctx.suspend().catch(() => {});
    } else if (!muted && ctx.state !== 'running') {
      resumeContext(ctx);
    }
  });

  function handleGestureUnlock() {
    if (muted) return;
    const ac = prepareContext();
    if (!ac) return;
    if (ac.state !== 'running' || needsPrime) {
      primeOutput(ac);
      if (ac.state === 'running') {
        needsPrime = false;
      } else {
        resumeContext(ac, { fresh: true });
      }
    }
  }
  window.addEventListener('pointerdown', handleGestureUnlock, { capture: true, passive: true });
  window.addEventListener('pointerup', handleGestureUnlock, { capture: true, passive: true });
  window.addEventListener('touchend', handleGestureUnlock, { capture: true, passive: true });
  window.addEventListener('keydown', handleGestureUnlock, { capture: true, passive: true });

  return {
    unlock,
    setMuted,
    isMuted,
    playSyllable,
    playSoftTap,
    playRoundComplete
  };
})();
