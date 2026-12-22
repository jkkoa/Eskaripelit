/* Lukusuora — Evidence-Based Mental Number Line Engine
 * Direct launch from Hub config, Finite 8 rounds, swapReadyAt guard on lineSvg pointerdown,
 * interactive pin drag active in Taulu mode before Näytä, muted ⌂ exit modal, static T-Rex End screen.
 */
(() => {
  const { EskariUI, EskariScheduler } = window;
  const GAME_ID = 'lukusuora';
  EskariUI.setLastGameId(GAME_ID);

  const ROUND_LENGTH = 8;

  const RANGES = {
    '0-10':  { id: '0-10',  min: 0,  max: 10,  mid: 5,  majorStep: 5,  unitStep: 1,  tolerance: 0.72, hypytTolerance: 0.45, viivatTol: 0 },
    '0-20':  { id: '0-20',  min: 0,  max: 20,  mid: 10, majorStep: 5,  unitStep: 1,  tolerance: 1.35, hypytTolerance: 0.45, viivatTol: 0 },
    '0-100': { id: '0-100', min: 0,  max: 100, mid: 50, majorStep: 10, unitStep: 10, tolerance: 6.0,  hypytTolerance: 4.5,  viivatTol: 5 }
  };

  const saved = EskariUI.getGameConfig(GAME_ID);
  const config = {
    rangeId: saved.range || '0-10',
    scaleId: saved.scale || 'puolivali',
    taskId: saved.task || 'sijoita',
    modeId: saved.playMode === 'teacher' ? 'teacher' : 'player'
  };

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const LINE_X1 = 68;
  const LINE_X2 = 852;
  const LINE_W = LINE_X2 - LINE_X1;
  const LINE_Y = 148;
  const PIN_HEAD_Y = 50;

  const COLORS = {
    ink: 'var(--ink)',
    inkSoft: 'var(--ink-soft)',
    inkFaded: 'var(--ink-faded)',
    tickMinor: 'var(--border-strong)',
    surface: 'var(--surface)',
    brand: 'var(--brand)',
    brandDeep: 'var(--brand-deep)',
    brandSoft: 'var(--brand-soft)',
    sage: 'var(--sage)',
    sageDeep: 'var(--sage-deep)',
    sageSoft: 'var(--sage-soft)',
    ochre: 'var(--ochre)',
    ochreSoft: 'var(--ochre-soft)',
    ochreDeep: 'var(--ochre-deep)',
    ochreInk: 'var(--ochre-ink)',
    accent: 'var(--accent)',
    accentDeep: 'var(--accent-deep)',
    accentSoft: 'var(--accent-soft)'
  };

  const el = {
    gameScreen: document.getElementById('game-screen'),
    progressDots: document.getElementById('progress-dots'),
    btnExit: document.getElementById('btn-exit'),

    stageCard: document.getElementById('stage-card'),
    promptRow: document.getElementById('prompt-row'),
    lineSvg: document.getElementById('line-svg'),
    layerRuler: document.getElementById('layer-ruler'),
    layerTrack: document.getElementById('layer-track'),
    layerArc: document.getElementById('layer-arc'),
    layerGhost: document.getElementById('layer-ghost'),
    layerAnchor: document.getElementById('layer-anchor'),
    layerTarget: document.getElementById('layer-target'),
    layerPin: document.getElementById('layer-pin'),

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
      EskariUI.clearSwap(el.promptRow);
      cancelPendingDragFrame();
      EskariUI.goHome();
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

  function valToX(val, range) {
    const t = (val - range.min) / (range.max - range.min);
    return LINE_X1 + Math.max(0, Math.min(1, t)) * LINE_W;
  }

  function xToVal(svgX, range) {
    const t = Math.max(0, Math.min(1, (svgX - LINE_X1) / LINE_W));
    const raw = range.min + t * (range.max - range.min);

    if (config.scaleId === 'viivat') {
      if (range.id === '0-100' && config.taskId === 'hypyt') {
        return Math.round(raw / 10) * 10;
      }
      return Math.round(raw);
    }
    return Math.round(raw * 20) / 20;
  }

  function buildNumberPool(range, taskId, scaleId = config.scaleId) {
    const excludeMid = scaleId === 'puolivali';
    const filterMid = arr => (excludeMid ? arr.filter(v => v !== range.mid) : arr);

    if (range.id === '0-10') return shuffle(filterMid([1, 2, 3, 4, 5, 6, 7, 8, 9]));
    if (range.id === '0-20') {
      if (excludeMid) {
        const lower = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4);
        const upper = shuffle([11, 12, 13, 14, 15, 16, 17, 18, 19]).slice(0, 4);
        return shuffle([...lower, ...upper]);
      }
      const lower = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
      const upper = shuffle([11, 12, 13, 14, 15, 16, 17, 18, 19]).slice(0, 4);
      return shuffle([...lower, 10, ...upper]);
    }
    if (taskId === 'arvioi') {
      return shuffle(filterMid([10, 20, 30, 40, 50, 60, 70, 80, 90]));
    }

    const decadeChoices = excludeMid ? [1, 2, 3, 4, 6, 7, 8] : [1, 2, 3, 4, 5, 6, 7, 8];
    const roundDecades = new Set(shuffle(decadeChoices).slice(0, 2));
    const pool = [];
    for (let d = 0; d < 10; d++) {
      if (roundDecades.has(d)) {
        pool.push(d * 10);
      } else {
        let v = randInt(d === 0 ? 3 : d * 10 + 1, d === 9 ? 97 : d * 10 + 9);
        if (excludeMid && v === range.mid) v = range.mid + 1;
        pool.push(v);
      }
    }
    return shuffle(pool);
  }

  function buildJumpPool(range) {
    const plusCross = [];
    const plusSame = [];
    const minusCross = [];
    const minusSame = [];

    if (range.id === '0-100') {
      for (let s = 10; s <= 90; s += 10) {
        for (const step of [10, 20, 30, 40]) {
          if (s + step <= 90) {
            const key = `${s}+${step}`;
            (s < 50 && s + step > 50 ? plusCross : plusSame).push(key);
          }
          if (s - step >= 10) {
            const key = `${s}-${step}`;
            (s > 50 && s - step < 50 ? minusCross : minusSame).push(key);
          }
        }
      }
    } else {
      const minStart = range.min + 1;
      const maxStart = range.max - 1;
      const minStep = range.id === '0-20' ? 2 : 1;
      const maxStep = range.id === '0-20' ? 8 : 5;
      const crossPoint = range.mid;

      for (let s = minStart; s <= maxStart; s++) {
        for (let step = minStep; step <= maxStep; step++) {
          const endPlus = s + step;
          if (endPlus <= range.max - 1) {
            const key = `${s}+${step}`;
            (s < crossPoint && endPlus > crossPoint ? plusCross : plusSame).push(key);
          }
          const endMinus = s - step;
          if (endMinus >= range.min + 1) {
            const key = `${s}-${step}`;
            (s > crossPoint && endMinus < crossPoint ? minusCross : minusSame).push(key);
          }
        }
      }
    }

    const picks = [];
    const take = (src, n) => {
      for (const k of shuffle(src)) {
        if (picks.length >= ROUND_LENGTH || n <= 0) break;
        if (!picks.includes(k)) {
          picks.push(k);
          n -= 1;
        }
      }
    };

    take(plusCross, 2);
    take(plusSame, 2);
    take(minusCross, 2);
    take(minusSame, 2);

    const fallback = shuffle([...plusCross, ...minusCross, ...plusSame, ...minusSame]);
    for (const k of fallback) {
      if (picks.length >= ROUND_LENGTH) break;
      if (!picks.includes(k)) picks.push(k);
    }

    return shuffle(picks);
  }

  function parseJumpKey(key) {
    const match = String(key).match(/^(\d+)([+-])(\d+)$/);
    if (!match) return { start: 5, delta: 3, target: 8 };
    const start = Number(match[1]);
    const sign = match[2] === '-' ? -1 : 1;
    const mag = Number(match[3]);
    return { start, delta: sign * mag, target: start + sign * mag };
  }

  /**
   * Build Arvioi choices with uniform random sorted rank (eliminates middle-answer bias)
   * while preserving minimum spacing between distractors.
   */
  function buildArvioiChoices(target, range, scaleId = config.scaleId) {
    const isMarked = scaleId === 'viivat';
    let domain = [];
    let count = 4;
    let minGap = 1;
    let nearDist = 2;

    if (range.id === '0-10') {
      domain = [1, 2, 3, 4, 5, 6, 7, 8, 9];
      count = 4;
      minGap = isMarked ? 1 : 2;
      nearDist = isMarked ? 2 : 5;
    } else if (range.id === '0-20') {
      domain = Array.from({ length: 19 }, (_, i) => i + 1);
      count = 5;
      minGap = isMarked ? 1 : 3;
      nearDist = isMarked ? 3 : 9;
    } else {
      domain = [10, 20, 30, 40, 50, 60, 70, 80, 90];
      count = isMarked ? 5 : 4;
      minGap = isMarked ? 10 : 20;
      nearDist = isMarked ? 20 : 40;
    }

    const needed = count - 1;
    const belowAll = domain.filter(v => v <= target - minGap).sort((a, b) => b - a);
    const aboveAll = domain.filter(v => v >= target + minGap).sort((a, b) => a - b);

    const greedyPack = (sortedClosestFirst, gap) => {
      const out = [];
      for (const v of sortedClosestFirst) {
        if (out.every(p => Math.abs(p - v) >= gap)) out.push(v);
      }
      return out;
    };

    const maxBelow = greedyPack(belowAll, minGap).length;
    const maxAbove = greedyPack(aboveAll, minGap).length;

    const minRank = Math.max(0, needed - maxAbove);
    const maxRank = Math.min(needed, maxBelow);
    const rank = minRank <= maxRank ? randInt(minRank, maxRank) : Math.min(needed, maxBelow);
    const needBelow = rank;
    const needAbove = needed - rank;

    const pickSide = (sortedClosestFirst, need) => {
      if (need <= 0) return [];
      const near = sortedClosestFirst.filter(v => Math.abs(v - target) <= nearDist);
      const far = sortedClosestFirst.filter(v => Math.abs(v - target) > nearDist);

      for (let attempt = 0; attempt < 50; attempt++) {
        const picked = [];
        const order = [...shuffle(near), ...shuffle(far)];
        for (const v of order) {
          if (picked.length >= need) break;
          if (picked.every(p => Math.abs(p - v) >= minGap)) picked.push(v);
        }
        if (picked.length === need) return picked;
      }

      // Deterministic max-packing fallback guaranteed to fit <= maxSide items
      return greedyPack(sortedClosestFirst, minGap).slice(0, need);
    };

    const picked = [target, ...pickSide(belowAll, needBelow), ...pickSide(aboveAll, needAbove)];
    if (picked.length < count) {
      for (const v of shuffle(domain)) {
        if (picked.length >= count) break;
        if (!picked.includes(v)) picked.push(v);
      }
    }
    return shuffle(picked);
  }

  const advanceGate = EskariUI.createAdvanceGate(450);
  let session = null;
  let phase = 'idle';
  let targetVal = 5;
  let startVal = null;
  let jumpDelta = 0;
  let placedVal = null;
  let lastMissVal = null;
  let missCountThisTurn = 0;
  let hadMissThisTurn = false;
  let isDragging = false;
  let activePointerId = null;
  let activeKeypadChoices = [];
  let swapReadyAt = 0;

  let renderedTrackRangeId = null;
  let activePinGroup = null;
  let draftArcGroup = null;
  let draftArcPath = null;
  let draftArcHead = null;
  let keypadBtns = [];

  function isPlacementTask() {
    return config.taskId === 'sijoita' || config.taskId === 'hypyt';
  }

  // §6: Keep interactive pin drag active in Taulu mode before teacher presses Näytä
  function isLineInteractive() {
    if (phase !== 'answering' && phase !== 'retry') return false;
    return isPlacementTask();
  }

  function isWithinTolerance(placed, target, range, taskId = config.taskId, scaleId = config.scaleId) {
    if (scaleId === 'viivat') {
      if (range.id === '0-100' && taskId === 'sijoita') {
        return Math.abs(placed - target) <= range.viivatTol;
      }
      return Math.round(placed) === target;
    }
    const tol = (taskId === 'hypyt' && typeof range.hypytTolerance === 'number')
      ? range.hypytTolerance
      : range.tolerance;
    return Math.abs(placed - target) <= tol;
  }

  function renderProgress() {
    EskariUI.renderProgressDots(el.progressDots, session.progress());
  }

  function clearActivePin() {
    activePinGroup = null;
    el.layerPin.textContent = '';
  }

  function clearDraftArc() {
    draftArcGroup = null;
    draftArcPath = null;
    draftArcHead = null;
    el.layerArc.textContent = '';
  }

  function renderTrackLayer(range) {
    if (renderedTrackRangeId === range.id) return;
    renderedTrackRangeId = range.id;
    const x1 = LINE_X1;
    const x2 = LINE_X2;
    el.layerTrack.innerHTML = `
      <line x1="${x1}" y1="${LINE_Y}" x2="${x2}" y2="${LINE_Y}"
            stroke="${COLORS.ink}" stroke-width="7" stroke-linecap="round" />
      <line x1="${x1}" y1="${LINE_Y - 21}" x2="${x1}" y2="${LINE_Y + 21}"
            stroke="${COLORS.ink}" stroke-width="6" stroke-linecap="round" />
      <line x1="${x2}" y1="${LINE_Y - 21}" x2="${x2}" y2="${LINE_Y + 21}"
            stroke="${COLORS.ink}" stroke-width="6" stroke-linecap="round" />
      <text class="svg-endpoint-label" x="${x1}" y="${LINE_Y + 60}">${range.min}</text>
      <text class="svg-endpoint-label" x="${x2}" y="${LINE_Y + 60}">${range.max}</text>
    `;
  }

  function renderRulerLayer(range, mode) {
    const isFull = mode === 'full';
    const showAllTicks = isFull || config.scaleId === 'viivat' || mode === 'retry2';
    const showMajorTicks = showAllTicks
      || mode === 'retry1';
    const showMid = showMajorTicks
      || config.scaleId === 'puolivali';

    const parts = [];

    if (showAllTicks) {
      // On 0-100 where unitStep === majorStep (10), draw 5-step minor ticks on retry2/full for visible progression
      const minorStep = (range.id === '0-100' && (mode === 'retry2' || isFull)) ? 5 : range.unitStep;
      for (let v = range.min + minorStep; v < range.max; v += minorStep) {
        if ((v - range.min) % range.majorStep === 0) continue;
        const x = valToX(v, range);
        parts.push(
          `<line x1="${x.toFixed(1)}" y1="${LINE_Y - 10}" x2="${x.toFixed(1)}" y2="${LINE_Y + 10}"
                 stroke="${COLORS.tickMinor}" stroke-width="2.8" stroke-linecap="round" />`
        );
      }
    }

    if (showMajorTicks) {
      for (let v = range.min + range.majorStep; v < range.max; v += range.majorStep) {
        const x = valToX(v, range);
        const isMid = v === range.mid;
        const half = isMid ? 17 : 14;
        const sw = isMid ? 4.2 : 3.5;
        parts.push(
          `<line x1="${x.toFixed(1)}" y1="${LINE_Y - half}" x2="${x.toFixed(1)}" y2="${LINE_Y + half}"
                 stroke="${COLORS.inkSoft}" stroke-width="${sw}" stroke-linecap="round" />`
        );
        const showLabel = isFull
          || (mode === 'retry2')
          || (isMid && (config.scaleId === 'puolivali' || mode === 'retry1'));
        if (showLabel) {
          const cls = isMid ? 'svg-mid-label' : 'svg-sub-label';
          const yOff = isMid ? 56 : 54;
          parts.push(`<text class="${cls}" x="${x.toFixed(1)}" y="${LINE_Y + yOff}">${v}</text>`);
        }
      }
    } else if (showMid) {
      const mx = valToX(range.mid, range);
      parts.push(
        `<line x1="${mx.toFixed(1)}" y1="${LINE_Y - 17}" x2="${mx.toFixed(1)}" y2="${LINE_Y + 17}"
               stroke="${COLORS.inkSoft}" stroke-width="4.2" stroke-linecap="round" />`
      );
      parts.push(
        `<text class="svg-mid-label" x="${mx.toFixed(1)}" y="${LINE_Y + 56}">${range.mid}</text>`
      );
    }

    const cls = mode === 'initial' ? '' : ' class="reveal-fade"';
    el.layerRuler.innerHTML = parts.length ? `<g${cls}>${parts.join('')}</g>` : '';
  }

  function renderAnchorLayer(range) {
    if (config.taskId !== 'hypyt' || startVal === null) {
      el.layerAnchor.textContent = '';
      return;
    }
    const sx = valToX(startVal, range);
    el.layerAnchor.innerHTML = `
      <g>
        <circle cx="${sx.toFixed(1)}" cy="${LINE_Y}" r="19" fill="${COLORS.ink}" stroke="${COLORS.surface}" stroke-width="3.5" />
        <text class="svg-anchor-label" x="${sx.toFixed(1)}" y="${LINE_Y}">${startVal}</text>
      </g>`;
  }

  function renderJumpArc(range, toVal, style) {
    if (config.taskId !== 'hypyt' || startVal === null || toVal === null) {
      clearDraftArc();
      return;
    }
    const x1 = valToX(startVal, range);
    const x2 = valToX(toVal, range);
    if (Math.abs(x2 - x1) < 6) {
      clearDraftArc();
      return;
    }

    const dir = x2 > x1 ? 1 : -1;
    const startX = x1 + dir * 10;
    const startY = LINE_Y - 17;
    const endX = x2 - dir * 5;
    const endY = LINE_Y - 12;
    const midX = (startX + endX) / 2;
    const dist = Math.abs(x2 - x1);
    const lift = Math.min(62, Math.max(34, dist * 0.28));
    const ctrlY = Math.max(82, LINE_Y - 22 - lift);

    const ax = endX;
    const ay = endY;
    const wing1X = ax - dir * 11;
    const wing1Y = ay - 9;
    const wing2X = ax - dir * 2;
    const wing2Y = ay - 13;

    const pathD = `M ${startX.toFixed(1)} ${startY.toFixed(1)} Q ${midX.toFixed(1)} ${ctrlY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`;
    const headPts = `${wing1X.toFixed(1)},${wing1Y.toFixed(1)} ${ax.toFixed(1)},${ay.toFixed(1)} ${wing2X.toFixed(1)},${wing2Y.toFixed(1)}`;

    if (style === 'draft') {
      if (!draftArcGroup || draftArcGroup.parentNode !== el.layerArc) {
        draftArcGroup = document.createElementNS(SVG_NS, 'g');
        draftArcPath = document.createElementNS(SVG_NS, 'path');
        draftArcPath.setAttribute('fill', 'none');
        draftArcPath.setAttribute('stroke', COLORS.brand);
        draftArcPath.setAttribute('stroke-width', '4');
        draftArcPath.setAttribute('stroke-linecap', 'round');
        draftArcPath.setAttribute('stroke-dasharray', '8 6');

        draftArcHead = document.createElementNS(SVG_NS, 'polyline');
        draftArcHead.setAttribute('fill', 'none');
        draftArcHead.setAttribute('stroke', COLORS.brand);
        draftArcHead.setAttribute('stroke-width', '4');
        draftArcHead.setAttribute('stroke-linecap', 'round');
        draftArcHead.setAttribute('stroke-linejoin', 'round');

        draftArcGroup.appendChild(draftArcPath);
        draftArcGroup.appendChild(draftArcHead);
        el.layerArc.replaceChildren(draftArcGroup);
      }
      draftArcPath.setAttribute('d', pathD);
      draftArcHead.setAttribute('points', headPts);
      return;
    }

    draftArcGroup = null;
    draftArcPath = null;
    draftArcHead = null;

    const color = style === 'correct'
      ? COLORS.sage
      : (style === 'assisted' ? COLORS.ochreDeep : COLORS.accent);
    const signStr = jumpDelta > 0 ? `+${jumpDelta}` : `−${Math.abs(jumpDelta)}`;
    const pillBg = style === 'teacher'
      ? COLORS.accentSoft
      : (style === 'assisted' ? COLORS.ochreSoft : COLORS.sageSoft);
    const apexY = 0.25 * startY + 0.5 * ctrlY + 0.25 * endY;
    const ly = Math.max(86, apexY - 2);
    const labelMarkup = `
      <g class="reveal-fade">
        <rect x="${(midX - 28).toFixed(1)}" y="${(ly - 15).toFixed(1)}" width="56" height="30" rx="10"
              fill="${pillBg}" stroke="${color}" stroke-width="2" />
        <text class="svg-arc-label" x="${midX.toFixed(1)}" y="${ly.toFixed(1)}" fill="${color}">${signStr}</text>
      </g>`;

    el.layerArc.innerHTML = `
      <g class="reveal-fade">
        <path d="${pathD}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" />
        <polyline points="${headPts}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
        ${labelMarkup}
      </g>`;
  }

  function renderPinSvg(x, { fill, stroke, label, isDot = false, isDraggingPin = false, extraClass = '' }) {
    const headW = 58;
    const headH = 44;
    const headRx = 14;
    const inner = isDot
      ? `<circle cx="0" cy="0" r="7.5" fill="#FFFFFF" />`
      : `<text class="svg-pin-label" x="0" y="0">${label}</text>`;

    return `
      <g class="pin-group${isDraggingPin ? ' dragging' : ''}${extraClass ? ' ' + extraClass : ''}" transform="translate(${x.toFixed(1)} 0)">
        <line x1="0" y1="${PIN_HEAD_Y + headH / 2 - 1}" x2="0" y2="${LINE_Y - 7}"
              stroke="${fill}" stroke-width="4.5" stroke-linecap="round" />
        <circle cx="0" cy="${LINE_Y}" r="8.5" fill="${fill}" stroke="${COLORS.surface}" stroke-width="3" />
        <g transform="translate(0 ${PIN_HEAD_Y})">
          <g class="pin-head-wrap">
            <rect x="${-headW / 2}" y="${-headH / 2}" width="${headW}" height="${headH}" rx="${headRx}"
                  fill="${fill}" stroke="${stroke}" stroke-width="2.5" />
            ${inner}
          </g>
        </g>
      </g>`;
  }

  function renderGhostLayer(range) {
    if (lastMissVal === null || phase === 'verified') {
      el.layerGhost.textContent = '';
      return;
    }

    const gx = valToX(lastMissVal, range);
    const goRight = targetVal > lastMissVal;
    const arrowX = gx + (goRight ? 26 : -26);
    const arrowPts = goRight
      ? `${arrowX - 5},${LINE_Y - 56} ${arrowX + 4},${LINE_Y - 49} ${arrowX - 5},${LINE_Y - 42}`
      : `${arrowX + 5},${LINE_Y - 56} ${arrowX - 4},${LINE_Y - 49} ${arrowX + 5},${LINE_Y - 42}`;

    el.layerGhost.innerHTML = `
      <g class="reveal-fade">
        <line x1="${gx.toFixed(1)}" y1="${LINE_Y - 44}" x2="${gx.toFixed(1)}" y2="${LINE_Y - 7}"
              stroke="${COLORS.inkFaded}" stroke-width="3" stroke-dasharray="4 4" stroke-linecap="round" />
        <circle cx="${gx.toFixed(1)}" cy="${LINE_Y}" r="6.5" fill="${COLORS.inkFaded}" stroke="${COLORS.surface}" stroke-width="2.5" />
        <circle cx="${arrowX.toFixed(1)}" cy="${LINE_Y - 49}" r="14" fill="${COLORS.ochreSoft}" stroke="${COLORS.ochreDeep}" stroke-width="2.2" />
        <polyline points="${arrowPts}" fill="none" stroke="${COLORS.ochreInk}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
      </g>`;
  }

  function renderActivePin(range, animatePin = false) {
    if (config.taskId === 'arvioi') {
      activePinGroup = null;
      if (phase === 'verified') {
        el.layerPin.textContent = '';
        return;
      }
      const tx = valToX(targetVal, range);
      el.layerPin.innerHTML = renderPinSvg(tx, {
        fill: COLORS.brand,
        stroke: COLORS.brandDeep,
        label: '?',
        extraClass: animatePin ? 'pin-appear' : ''
      });
      return;
    }

    if (placedVal === null || phase === 'verified') {
      clearActivePin();
      return;
    }

    const px = valToX(placedVal, range);
    if (!activePinGroup || activePinGroup.parentNode !== el.layerPin) {
      el.layerPin.innerHTML = renderPinSvg(px, {
        fill: COLORS.brand,
        stroke: COLORS.brandDeep,
        isDot: true,
        isDraggingPin: isDragging,
        extraClass: 'pin-appear'
      });
      activePinGroup = el.layerPin.firstElementChild;
    } else {
      activePinGroup.setAttribute('transform', `translate(${px.toFixed(1)} 0)`);
      activePinGroup.classList.toggle('dragging', isDragging);
    }

    if (config.taskId === 'hypyt') {
      renderJumpArc(range, placedVal, 'draft');
    }
  }

  function renderVerifiedTarget(range, style = 'correct') {
    const mode = style === true ? 'teacher' : (style === false ? 'correct' : style);
    const tx = valToX(targetVal, range);
    const fill = mode === 'teacher'
      ? COLORS.accent
      : (mode === 'assisted' ? COLORS.ochre : COLORS.sage);
    const stroke = mode === 'teacher'
      ? COLORS.accentDeep
      : (mode === 'assisted' ? COLORS.ochreDeep : COLORS.sageDeep);

    let calibrationMarkup = '';
    if (isPlacementTask() && placedVal !== null) {
      const px = valToX(placedVal, range);
      if (Math.abs(px - tx) > 4.5) {
        calibrationMarkup = `
          <line x1="${px.toFixed(1)}" y1="${LINE_Y}" x2="${tx.toFixed(1)}" y2="${LINE_Y}"
                stroke="${fill}" stroke-width="7" stroke-linecap="round" opacity="0.55" />
          <circle cx="${px.toFixed(1)}" cy="${LINE_Y}" r="6.5"
                  fill="${COLORS.inkFaded}" stroke="${COLORS.surface}" stroke-width="2.5" />`;
      }
    }

    clearActivePin();
    el.layerGhost.textContent = '';
    el.layerTarget.innerHTML = `
      <g class="reveal-fade">
        ${calibrationMarkup}
        ${renderPinSvg(tx, { fill, stroke, label: String(targetVal) })}
      </g>`;

    if (config.taskId === 'hypyt') {
      renderJumpArc(range, targetVal, mode);
    }
  }

  function renderPrompt(verified) {
    if (config.taskId === 'arvioi') {
      el.promptRow.classList.add('hidden');
      el.promptRow.classList.remove('is-faded');
      el.promptRow.textContent = '';
      return;
    }

    el.promptRow.classList.remove('hidden');
    if (!verified) {
      const label = config.taskId === 'hypyt'
        ? (jumpDelta > 0 ? `+ ${jumpDelta}` : `− ${Math.abs(jumpDelta)}`)
        : String(targetVal);
      el.promptRow.classList.remove('is-faded');
      el.promptRow.innerHTML = `<div class="target-chip">${label}</div>`;
    } else {
      el.promptRow.classList.add('is-faded');
    }
  }

  function buildArvioiKeypad(range) {
    const values = buildArvioiChoices(targetVal, range);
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
    endScreenCtrl.hide();
    const range = getRange();
    const pool = config.taskId === 'hypyt'
      ? buildJumpPool(range)
      : buildNumberPool(range, config.taskId);

    session = EskariScheduler.createSession({
      pool,
      roundLength: ROUND_LENGTH,
      maxExtraTurns: config.modeId === 'teacher' ? 0 : 3,
      maxRequeuesPerKey: 2
    });

    el.gameScreen.classList.toggle('mode-teacher', config.modeId === 'teacher');
    prepareTurn(false);
  }

  /* Fade a copy of the finished turn's marks (labels, arc, pins); the number line itself stays put */
  function fadeOutLineMarks() {
    if (EskariUI.prefersReducedMotion() || typeof el.lineSvg.animate !== 'function') return;
    const copy = document.createElementNS(SVG_NS, 'g');
    copy.setAttribute('class', 'swap-ghost');
    copy.setAttribute('aria-hidden', 'true');
    for (const layer of [el.layerRuler, el.layerAnchor, el.layerArc, el.layerGhost, el.layerTarget, el.layerPin]) {
      const layerCopy = layer.cloneNode(true);
      layerCopy.removeAttribute('id');
      copy.appendChild(layerCopy);
    }
    el.layerPin.after(copy);
    const remove = () => copy.remove();
    copy.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: EskariUI.motionMs('--dur-turn-out'),
      easing: 'ease-in',
      fill: 'forwards'
    }).finished.then(remove, remove);
  }

  function prepareTurn(animate = false) {
    const item = session.current();
    if (!item) {
      finishRound();
      return;
    }

    const range = getRange();
    phase = 'answering';
    advanceGate.reset();
    swapReadyAt = animate ? performance.now() + EskariUI.motionMs('--dur-turn-out') : 0;
    isDragging = false;
    activePointerId = null;
    placedVal = null;
    lastMissVal = null;
    missCountThisTurn = 0;
    hadMissThisTurn = false;

    if (config.taskId === 'hypyt') {
      const parsed = parseJumpKey(item.key);
      startVal = parsed.start;
      jumpDelta = parsed.delta;
      targetVal = parsed.target;
    } else {
      startVal = null;
      jumpDelta = 0;
      targetVal = Number(item.key);
    }

    renderProgress();

    el.stageCard.classList.remove('state-correct', 'state-teacher-focus', 'state-retry');
    el.btnCheck.classList.remove('is-chosen', 'pressed');
    el.lineSvg.classList.toggle('interactive', isLineInteractive());
    el.lineSvg.classList.remove('dragging');

    if (animate) fadeOutLineMarks();
    clearDraftArc();
    el.layerGhost.textContent = '';
    el.layerTarget.textContent = '';
    clearActivePin();

    renderTrackLayer(range);
    renderRulerLayer(range, 'initial');
    renderAnchorLayer(range);
    if (animate && el.layerAnchor.firstElementChild) {
      el.layerAnchor.firstElementChild.classList.add('reveal-fade', 'is-after-swap');
    }
    renderActivePin(range, animate);
    if (animate && el.layerPin.firstElementChild) {
      el.layerPin.firstElementChild.classList.add('is-after-swap');
    }

    EskariUI.swapContent(el.promptRow, () => renderPrompt(false), { animate });

    el.nextBar.classList.add('hidden');

    if (config.modeId === 'teacher') {
      el.confirmBar.classList.add('hidden');
      el.keypad.classList.add('hidden');
      el.teacherBar.classList.remove('hidden');
      el.btnGmReveal.classList.remove('hidden');
      el.btnGmNext.classList.add('hidden');
    } else if (config.taskId === 'arvioi') {
      el.teacherBar.classList.add('hidden');
      el.confirmBar.classList.add('hidden');
      el.keypad.classList.remove('hidden');
      buildArvioiKeypad(range);
    } else {
      el.teacherBar.classList.add('hidden');
      el.keypad.classList.add('hidden');
      el.confirmBar.classList.remove('hidden');
      el.btnCheck.disabled = true;
    }
  }

  function completeCorrectPlayerTurn(chosenBtn = null) {
    const range = getRange();
    phase = 'verified';
    isDragging = false;
    activePointerId = null;
    cancelPendingDragFrame();

    session.record({ correct: !hadMissThisTurn, assisted: false });
    renderProgress();

    el.lineSvg.classList.remove('interactive', 'dragging');
    el.stageCard.classList.remove('state-retry');
    el.stageCard.classList.add('state-correct');

    renderPrompt(true);
    renderRulerLayer(range, 'full');
    renderVerifiedTarget(range, 'correct');

    setKeypadDisabled(true);
    EskariUI.showChosenThen(chosenBtn || el.btnCheck, () => {
      el.confirmBar.classList.add('hidden');
      el.keypad.classList.add('hidden');
      el.nextBar.classList.remove('hidden');
    });
    advanceGate.arm();
  }

  function completeAssistedPlacementTurn() {
    const range = getRange();
    phase = 'verified';
    isDragging = false;
    activePointerId = null;
    cancelPendingDragFrame();

    session.record({ correct: false, assisted: true });
    renderProgress();

    el.lineSvg.classList.remove('interactive', 'dragging');
    el.stageCard.classList.remove('state-correct');
    el.stageCard.classList.add('state-retry');

    renderPrompt(true);
    renderRulerLayer(range, 'full');
    renderVerifiedTarget(range, 'assisted');

    el.confirmBar.classList.add('hidden');
    el.nextBar.classList.remove('hidden');
    advanceGate.arm();
  }

  function handlePlacementConfirm() {
    if (phase !== 'answering' && phase !== 'retry') return;
    if (config.modeId !== 'player' || !isPlacementTask()) return;
    if (placedVal === null) return;

    const range = getRange();
    if (isWithinTolerance(placedVal, targetVal, range)) {
      completeCorrectPlayerTurn();
      return;
    }

    hadMissThisTurn = true;
    missCountThisTurn += 1;

    // Miss 3 assisted reveal so kids never loop indefinitely; scheduler re-queues at expanding lag
    if (missCountThisTurn >= 3) {
      completeAssistedPlacementTurn();
      return;
    }

    phase = 'retry';
    lastMissVal = placedVal;
    placedVal = null;
    el.btnCheck.disabled = true;

    EskariUI.showRetry(el.stageCard);
    clearDraftArc();
    clearActivePin();
    renderRulerLayer(range, missCountThisTurn >= 2 ? 'retry2' : 'retry1');
    renderGhostLayer(range);
  }

  function handleKeypadTap(val, btn) {
    if (phase !== 'answering' && phase !== 'retry') return;
    if (config.modeId !== 'player' || config.taskId !== 'arvioi') return;
    if (performance.now() < swapReadyAt) return;

    if (val === targetVal) {
      completeCorrectPlayerTurn(btn);
      return;
    }

    hadMissThisTurn = true;
    missCountThisTurn += 1;
    phase = 'retry';

    btn.classList.add('wrong');
    btn.disabled = true;
    EskariUI.showRetry(el.stageCard);

    const range = getRange();
    renderRulerLayer(range, missCountThisTurn >= 2 ? 'retry2' : 'retry1');
  }

  function revealForTeacher() {
    if (phase !== 'answering' && phase !== 'retry') return;
    const range = getRange();
    phase = 'verified';
    isDragging = false;
    activePointerId = null;
    cancelPendingDragFrame();

    session.record({ correct: true, assisted: false });
    renderProgress();

    el.lineSvg.classList.remove('interactive', 'dragging');
    el.stageCard.classList.remove('state-retry');
    el.stageCard.classList.add('state-teacher-focus');

    renderPrompt(true);
    renderRulerLayer(range, 'full');
    renderVerifiedTarget(range, true);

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
    isDragging = false;
    activePointerId = null;
    cancelPendingDragFrame();
    endScreenCtrl.show();
  }

  /* 120fps Touch & Pointer Dragging */
  const reusableSvgPt = el.lineSvg.createSVGPoint ? el.lineSvg.createSVGPoint() : null;
  let dragInvCtm = null;
  let dragRect = null;
  let dragRange = null;
  let dragRafId = 0;
  let hasPendingMove = false;
  let pendingClientX = 0;
  let pendingClientY = 0;

  function cacheDragTransform() {
    const ctm = el.lineSvg.getScreenCTM && el.lineSvg.getScreenCTM();
    if (ctm && reusableSvgPt) {
      dragInvCtm = ctm.inverse();
      dragRect = null;
    } else {
      dragInvCtm = null;
      dragRect = el.lineSvg.getBoundingClientRect();
    }
  }

  function cancelPendingDragFrame() {
    if (dragRafId) {
      cancelAnimationFrame(dragRafId);
      dragRafId = 0;
    }
    hasPendingMove = false;
  }

  window.addEventListener('resize', () => {
    if (isDragging) cacheDragTransform();
  }, { passive: true });

  function clientToSvgX(clientX, clientY) {
    if (dragInvCtm && reusableSvgPt) {
      reusableSvgPt.x = clientX;
      reusableSvgPt.y = clientY;
      return reusableSvgPt.matrixTransform(dragInvCtm).x;
    }
    const rect = dragRect || el.lineSvg.getBoundingClientRect();
    return ((clientX - rect.left) / Math.max(1, rect.width)) * 920;
  }

  function applyPlacementFromClient(clientX, clientY, forceRender = false) {
    const range = dragRange || getRange();
    const svgX = clientToSvgX(clientX, clientY);
    const nextVal = xToVal(svgX, range);
    if (!forceRender && nextVal === placedVal) return;
    placedVal = nextVal;
    renderActivePin(range);
    if (config.modeId === 'player' && el.btnCheck.disabled) {
      el.btnCheck.disabled = false;
    }
  }

  function flushDragFrame() {
    dragRafId = 0;
    if (!hasPendingMove || !isDragging) return;
    hasPendingMove = false;
    applyPlacementFromClient(pendingClientX, pendingClientY, false);
  }

  el.lineSvg.addEventListener('pointerdown', (e) => {
    if (!EskariUI.isStageLive()) return;
    if (!EskariUI.isValidPointerDown(e)) return;
    if (isDragging) return;
    if (!isLineInteractive()) return;
    // §6 fix: prevent accidental pin drops while turn fade-in is still settling
    if (performance.now() < swapReadyAt) return;
    e.preventDefault();
    isDragging = true;
    activePointerId = e.pointerId;
    dragRange = getRange();
    cacheDragTransform();
    el.lineSvg.classList.add('dragging');
    try { el.lineSvg.setPointerCapture(e.pointerId); } catch (_) {}
    applyPlacementFromClient(e.clientX, e.clientY, true);
  });

  el.lineSvg.addEventListener('pointermove', (e) => {
    if (!isDragging || e.pointerId !== activePointerId) return;
    e.preventDefault();
    pendingClientX = e.clientX;
    pendingClientY = e.clientY;
    hasPendingMove = true;
    if (!dragRafId) dragRafId = requestAnimationFrame(flushDragFrame);
  });

  function endDrag(e) {
    if (!isDragging || (e && e.pointerId !== activePointerId)) return;
    if (hasPendingMove) {
      cancelPendingDragFrame();
      applyPlacementFromClient(pendingClientX, pendingClientY, false);
    } else {
      cancelPendingDragFrame();
    }
    isDragging = false;
    activePointerId = null;
    dragInvCtm = null;
    dragRect = null;
    dragRange = null;
    el.lineSvg.classList.remove('dragging');
    if (e) {
      try { el.lineSvg.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    if ((phase === 'answering' || phase === 'retry') && activePinGroup) {
      activePinGroup.classList.remove('dragging');
    }
  }

  el.lineSvg.addEventListener('pointerup', endDrag);
  el.lineSvg.addEventListener('pointercancel', endDrag);
  el.lineSvg.addEventListener('lostpointercapture', endDrag);
  window.addEventListener('blur', () => {
    if (isDragging) endDrag();
  });

  EskariUI.bindFastTap(el.btnCheck, handlePlacementConfirm);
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
      if (config.modeId === 'teacher') {
        if (e.code === 'Space' || e.key === 'Enter') {
          e.preventDefault();
          revealForTeacher();
        }
        return;
      }

      if (isPlacementTask()) {
        const range = getRange();
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          const dir = e.key === 'ArrowRight' ? 1 : -1;
          const baseStep = range.id === '0-100'
            ? (e.shiftKey ? 10 : (config.taskId === 'hypyt' && config.scaleId === 'viivat' ? 10 : 1))
            : (e.shiftKey ? 5 : 1);
          const seed = placedVal === null ? range.mid : placedVal;
          placedVal = Math.max(range.min, Math.min(range.max, seed + dir * baseStep));
          renderActivePin(range);
          el.btnCheck.disabled = false;
        } else if ((e.code === 'Space' || e.key === 'Enter') && placedVal !== null) {
          e.preventDefault();
          handlePlacementConfirm();
        }
      } else if (config.taskId === 'arvioi' && /^[1-5]$/.test(e.key)) {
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

  if (window.__ESKARI_HOOKS) {
    window.__ESKARI_HOOKS.lukusuora = {
      RANGES,
      buildNumberPool,
      buildJumpPool,
      parseJumpKey,
      buildArvioiChoices,
      isWithinTolerance
    };
  }

  startRound();
})();
