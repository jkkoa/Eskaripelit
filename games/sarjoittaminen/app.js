/* Sarjoittaminen — Evidence-Based Patterning & 2D Visual Matrix Engine (v8 Final)
 * Direct launch from Hub config, unified Finite 8 rounds in BOTH Pelaaja & Taulu (§6),
 * ~160ms inter-slot tap guard in Jatka (§6), CVD-verified PALETTE_COLORS,
 * muted ⌂ exit modal, T-Rex End screen.
 */
(() => {
  const { EskariUI, EskariScheduler } = window;
  const GAME_ID = 'sarjoittaminen';

  EskariUI.registerSW('../../sw.js');
  EskariUI.setLastGameId(GAME_ID);

  const ROUND_LENGTH = 8;
  const INTER_SLOT_GUARD_MS = 160; // §6 fix: prevent accidental double-tap miss on slot 2

  const saved = EskariUI.getGameConfig(GAME_ID);
  const config = {
    taskId: saved.task || 'jatka',
    tierId: saved.tier || 'tri',
    matrixTierId: saved.matrixTier || '2x2',
    modeId: saved.playMode === 'teacher' ? 'teacher' : 'player'
  };

  /* DUAL-CODED GEOMETRIC SHAPES & CVD-VERIFIED PALETTE (Non-State Colors) */
  /* PALETTE_COLORS_START */
  const PALETTE_COLORS = [
    { id: 'navy',  hex: '#1F3A68', label: 'Tummansininen' },
    { id: 'sky',   hex: '#3F9BB8', label: 'Taivaansininen' },
    { id: 'coral', hex: '#CC5F33', label: 'Koralli' },
    { id: 'gold',  hex: '#D9B426', stroke: '#A68612', label: 'Keltainen' },
    { id: 'berry', hex: '#9E3A7A', label: 'Marja' },
    { id: 'stone', hex: '#5A6577', label: 'Harmaa' }
  ];
  /* PALETTE_COLORS_END */

  const MATRIX_COLORS = PALETTE_COLORS.slice(0, 4);

  const SHAPES = [
    {
      id: 'circle',
      label: 'Ympyrä',
      colorObj: PALETTE_COLORS[0],
      render: (fill, strokeAttr) => `<circle cx="40" cy="40" r="32" fill="${fill}"${strokeAttr} />`
    },
    {
      id: 'square',
      label: 'Neliö',
      colorObj: PALETTE_COLORS[1],
      render: (fill, strokeAttr) => `<rect x="11" y="11" width="58" height="58" rx="13" fill="${fill}"${strokeAttr} />`
    },
    {
      id: 'triangle',
      label: 'Kolmio',
      colorObj: PALETTE_COLORS[2],
      render: (fill, strokeAttr) => `<path d="M40 9 C43.1 9 45.3 10.8 46.8 13.6 L71.2 58.8 C73.5 63.1 70.5 68 65.6 68 L14.4 68 C9.5 68 6.5 63.1 8.8 58.8 L33.2 13.6 C34.7 10.8 36.9 9 40 9 Z" fill="${fill}"${strokeAttr} />`
    },
    {
      id: 'star',
      label: 'Tähti',
      colorObj: PALETTE_COLORS[3],
      render: (fill, strokeAttr) => `<path d="M40 8 C42.5 8 47.6 23.1 50 25.4 C52.4 27.4 68.4 28.9 70.2 31.5 C71.7 33.9 59.7 44.4 58.8 47.6 C57.9 50.9 61.2 66.2 58.8 68.5 C56.4 70.3 43.2 62.1 40 62.1 C36.8 62.1 23.6 70.3 21.2 68.5 C18.8 66.2 22.1 50.9 21.2 47.6 C20.3 44.4 8.3 33.9 9.8 31.5 C11.6 28.9 27.6 27.4 30 25.4 C32.4 23.1 37.5 8 40 8 Z" fill="${fill}"${strokeAttr} />`
    },
    {
      id: 'diamond',
      label: 'Salmiakki',
      colorObj: PALETTE_COLORS[4],
      render: (fill, strokeAttr) => `<rect x="17" y="17" width="46" height="46" rx="9" fill="${fill}"${strokeAttr} transform="rotate(45 40 40)" />`
    },
    {
      id: 'heart',
      label: 'Sydän',
      colorObj: PALETTE_COLORS[5],
      render: (fill, strokeAttr) => `<path d="M40 70 C37.8 70 9 52.2 9 30.8 C9 19.4 17.6 11.5 27.6 11.5 C33.6 11.5 37.8 14.8 40 18.8 C42.2 14.8 46.4 11.5 52.4 11.5 C62.4 11.5 71 19.4 71 30.8 C71 52.2 42.2 70 40 70 Z" fill="${fill}"${strokeAttr} />`
    }
  ];

  const DIR_SHAPES = [
    {
      id: 'arrow',
      label: 'Nuoli',
      render: (fill, strokeAttr) => `<path d="M40 9 C42.2 9 44.2 10 45.6 11.5 L67.6 34.8 C70.4 37.8 68.3 42.8 64.1 42.8 L52 42.8 L52 64.5 C52 68.1 49.1 71 45.5 71 L34.5 71 C30.9 71 28 68.1 28 64.5 L28 42.8 L15.9 42.8 C11.7 42.8 9.6 37.8 12.4 34.8 L34.4 11.5 C35.8 10 37.8 9 40 9 Z" fill="${fill}"${strokeAttr} />`
    },
    {
      id: 'half',
      label: 'Puoliympyrä',
      render: (fill, strokeAttr) => `<path d="M9 52 A31 31 0 0 1 71 52 C71 55.2 68.5 57.5 65.2 57.5 L14.8 57.5 C11.5 57.5 9 55.2 9 52 Z" fill="${fill}"${strokeAttr} />`
    },
    {
      id: 'drop',
      label: 'Pisara',
      render: (fill, strokeAttr) => `<path d="M40 8 C42.6 8 65 31.8 65 48 A25 25 0 1 1 15 48 C15 31.8 37.4 8 40 8 Z" fill="${fill}"${strokeAttr} />`
    }
  ];

  const ANGLE_LABELS = { 0: 'ylös', 90: 'oikealle', 180: 'alas', 270: 'vasemmalle' };

  function renderShapeSvg(shape, colorHex, opts = {}) {
    const { scale = 1, count = 1, rotate = 0, stroke = '' } = opts;
    const strokeAttr = stroke ? ` stroke="${stroke}" stroke-width="2" stroke-linejoin="round"` : '';
    const inner = shape.render(colorHex, strokeAttr);

    if (count === 2) {
      const s = 0.44;
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <g transform="translate(20 40) scale(${s}) translate(-40 -40)">${inner}</g>
        <g transform="translate(60 40) scale(${s}) translate(-40 -40)">${inner}</g>
      </svg>`;
    }

    if (count === 3) {
      const s = 0.39;
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <g transform="translate(40 21) scale(${s}) translate(-40 -40)">${inner}</g>
        <g transform="translate(20 58) scale(${s}) translate(-40 -40)">${inner}</g>
        <g transform="translate(60 58) scale(${s}) translate(-40 -40)">${inner}</g>
      </svg>`;
    }

    const transforms = [];
    if (rotate) transforms.push(`rotate(${rotate} 40 40)`);
    if (scale !== 1) transforms.push(`translate(40 40) scale(${scale}) translate(-40 -40)`);

    if (transforms.length) {
      return `<svg viewBox="0 0 80 80" aria-hidden="true"><g transform="${transforms.join(' ')}">${inner}</g></svg>`;
    }
    return `<svg viewBox="0 0 80 80" aria-hidden="true">${inner}</svg>`;
  }

  function renderPos3Svg(shape, colorObj, pos) {
    const strokeAttr = colorObj.stroke ? ` stroke="${colorObj.stroke}" stroke-width="2.5" stroke-linejoin="round"` : '';
    const inner = shape.render(colorObj.hex, strokeAttr);
    const wells = [0, 1, 2].map(i => {
      const x = 4 + i * 25;
      return `<rect x="${x}" y="27" width="22" height="26" rx="7" fill="var(--bg-game)" stroke="var(--border-strong)" stroke-width="1.6" />`;
    }).join('');
    const cx = 15 + pos * 25;
    return `<svg viewBox="0 0 80 80" aria-hidden="true">${wells}<g transform="translate(${cx} 40) scale(0.27) translate(-40 -40)">${inner}</g></svg>`;
  }

  function renderCorner4Svg(shape, colorObj, corner) {
    const strokeAttr = colorObj.stroke ? ` stroke="${colorObj.stroke}" stroke-width="2.4" stroke-linejoin="round"` : '';
    const inner = shape.render(colorObj.hex, strokeAttr);
    const coords = [
      { wx: 8,  wy: 8,  cx: 22, cy: 22 },
      { wx: 44, wy: 8,  cx: 58, cy: 22 },
      { wx: 44, wy: 44, cx: 58, cy: 58 },
      { wx: 8,  wy: 44, cx: 22, cy: 58 }
    ];
    const wells = coords.map(pt =>
      `<rect x="${pt.wx}" y="${pt.wy}" width="28" height="28" rx="8" fill="var(--bg-game)" stroke="var(--border-strong)" stroke-width="1.6" />`
    ).join('');
    const act = coords[corner % 4];
    return `<svg viewBox="0 0 80 80" aria-hidden="true">${wells}<g transform="translate(${act.cx} ${act.cy}) scale(0.32) translate(-40 -40)">${inner}</g></svg>`;
  }

  const SYMBOLS = SHAPES.map(shape => ({
    id: `${shape.id}:${shape.colorObj.id}:1:0`,
    baseId: shape.id,
    label: shape.label,
    color: shape.colorObj.hex,
    colorObj: shape.colorObj,
    shape,
    svg: renderShapeSvg(shape, shape.colorObj.hex, { stroke: shape.colorObj.stroke || '' })
  }));

  function makeTileToken(shape, colorObj, opts = {}) {
    const { scale = 1, rotate = 0, count = 1 } = opts;
    const sizeLabel = scale < 1 ? 'Pieni ' : '';
    const countLabel = count > 1 ? `${count} × ` : '';
    const rotLabel = rotate ? ` ${ANGLE_LABELS[rotate] || ''}` : '';
    return {
      id: `${shape.id}:${colorObj.id}:${scale}:${rotate}:${count}`,
      shape,
      colorObj,
      scale,
      rotate,
      count,
      label: `${countLabel}${sizeLabel}${colorObj.label} ${shape.label}${rotLabel}`.trim(),
      svg: renderShapeSvg(shape, colorObj.hex, { scale, rotate, count, stroke: colorObj.stroke || '' })
    };
  }

  const REPEATING_RULES = {
    AAB:   { id: 'AAB',   core: [0, 0, 1],       symCount: 2, extendShown: [6, 5], missingLen: 6 },
    ABB:   { id: 'ABB',   core: [0, 1, 1],       symCount: 2, extendShown: [6, 5], missingLen: 6 },
    ABC:   { id: 'ABC',   core: [0, 1, 2],       symCount: 3, extendShown: [6, 5], missingLen: 6 },
    AABB:  { id: 'AABB',  core: [0, 0, 1, 1],    symCount: 2, extendShown: [6],    missingLen: 8 },
    ABBC:  { id: 'ABBC',  core: [0, 1, 1, 2],    symCount: 3, extendShown: [6],    missingLen: 8 },
    ABAC:  { id: 'ABAC',  core: [0, 1, 0, 2],    symCount: 3, extendShown: [6],    missingLen: 8 },
    AABC:  { id: 'AABC',  core: [0, 0, 1, 2],    symCount: 3, extendShown: [6],    missingLen: 8 },
    ABCD:  { id: 'ABCD',  core: [0, 1, 2, 3],    symCount: 4, extendShown: [6],    missingLen: 8 },
    AABBC: { id: 'AABBC', core: [0, 0, 1, 1, 2], symCount: 3, extendShown: [7],    missingLen: 10 },
    ABCCB: { id: 'ABCCB', core: [0, 1, 2, 2, 1], symCount: 3, extendShown: [7],    missingLen: 10 },
    ABABC: { id: 'ABABC', core: [0, 1, 0, 1, 2], symCount: 3, extendShown: [7],    missingLen: 10 }
  };

  const el = {
    gameScreen: document.getElementById('game-screen'),
    progressDots: document.getElementById('progress-dots'),
    btnExit: document.getElementById('btn-exit'),

    stageCard: document.getElementById('stage-card'),
    stripWorkspace: document.getElementById('strip-workspace'),
    patternRow: document.getElementById('pattern-row'),
    unitBar: document.getElementById('unit-bar'),

    matrixWorkspace: document.getElementById('matrix-workspace'),
    matrixGrid: document.getElementById('matrix-grid'),

    choicePad: document.getElementById('choice-pad'),
    nextBar: document.getElementById('next-bar'),
    btnNext: document.getElementById('btn-next'),
    teacherBar: document.getElementById('teacher-bar'),
    btnGmReveal: document.getElementById('btn-gm-reveal'),
    btnGmNext: document.getElementById('btn-gm-next'),

    exitModal: document.getElementById('exit-modal'),
    endScreen: document.getElementById('end-screen')
  };

  el.btnNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;
  el.btnGmNext.innerHTML = EskariUI.ICON_ARROW_RIGHT;

  const exitModalCtrl = EskariUI.wireExitModal({
    triggerBtn: el.btnExit,
    modal: el.exitModal,
    onConfirm: () => {
      EskariUI.clearSwap([el.stripWorkspace, el.matrixWorkspace]);
      window.location.assign('../../index.html');
    }
  });

  const endScreenCtrl = EskariUI.createEndScreen({
    container: el.endScreen,
    gameId: GAME_ID,
    onReplay: startSession
  });

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function expandCore(core, length) {
    const out = [];
    for (let i = 0; i < length; i++) out.push(core[i % core.length]);
    return out;
  }

  function uniqueById(tokens) {
    const seen = new Set();
    const out = [];
    for (const t of tokens) {
      if (!seen.has(t.id)) {
        seen.add(t.id);
        out.push(t);
      }
    }
    return out;
  }

  let lastFirstSymId = null;

  function pickSymbolSet(count, excludeBaseIds = []) {
    const exclude = new Set(excludeBaseIds);
    const pool = SYMBOLS.filter(s => !exclude.has(s.baseId));
    let picked = shuffle(pool).slice(0, count);
    if (excludeBaseIds.length === 0 && picked[0].baseId === lastFirstSymId && pool.length > count) {
      picked = shuffle(pool).slice(0, count);
    }
    if (excludeBaseIds.length === 0) lastFirstSymId = picked[0].baseId;
    return picked;
  }

  function buildAttributePalette(attrMode, count, excludeShapeIds = [], excludeColorIds = []) {
    const exS = new Set(excludeShapeIds);
    const exC = new Set(excludeColorIds);
    const shapesPool = shuffle(SHAPES.filter(s => !exS.has(s.id)));
    const colorsPool = shuffle(MATRIX_COLORS.filter(c => !exC.has(c.id)));
    const fullColorsPool = shuffle(PALETTE_COLORS.filter(c => !exC.has(c.id)));
    const availColors = colorsPool.length >= 1 ? colorsPool : fullColorsPool;

    if (attrMode === 'shape') {
      const col = availColors[0];
      return shapesPool.slice(0, count).map(s => makeTileToken(s, col));
    }
    if (attrMode === 'size') {
      const s = shapesPool[0];
      const col = availColors[0];
      const scales = Math.random() < 0.5 ? [0.46, 1] : [1, 0.46];
      return scales.map(sc => makeTileToken(s, col, { scale: sc }));
    }
    if (attrMode === 'rot') {
      const dirShape = pick(DIR_SHAPES);
      const col = availColors[0];
      const startDeg = pick([0, 90, 180, 270]);
      const step = Math.random() < 0.75 ? 90 : 270;
      const angles = [];
      for (let i = 0; i < count; i++) angles.push((startDeg + i * step) % 360);
      return angles.map(deg => makeTileToken(dirShape, col, { rotate: deg }));
    }
    return pickSymbolSet(count, excludeShapeIds).map(sym => makeTileToken(sym.shape, sym.colorObj));
  }

  function buildStripChoices(palette, attrMode, targetCount) {
    const desired = Math.max(targetCount, palette.length);
    const choices = palette.slice();

    if (choices.length < desired) {
      if (attrMode === 'dual') {
        const cross = [];
        for (let i = 0; i < palette.length; i++) {
          for (let j = 0; j < palette.length; j++) {
            if (i !== j) cross.push(makeTileToken(palette[i].shape, palette[j].colorObj));
          }
        }
        for (const c of shuffle(cross)) {
          if (choices.length >= desired) break;
          if (!choices.some(x => x.id === c.id)) choices.push(c);
        }
      } else if (attrMode === 'shape') {
        const col = palette[0].colorObj;
        const usedIds = new Set(palette.map(p => p.shape.id));
        for (const s of shuffle(SHAPES.filter(s => !usedIds.has(s.id)))) {
          if (choices.length >= desired) break;
          choices.push(makeTileToken(s, col));
        }
      } else if (attrMode === 'size') {
        const col = palette[0].colorObj;
        const altShape = pick(SHAPES.filter(s => s.id !== palette[0].shape.id));
        choices.push(makeTileToken(altShape, col, { scale: 1 }));
        if (choices.length < desired) choices.push(makeTileToken(altShape, col, { scale: 0.46 }));
      } else if (attrMode === 'rot') {
        const dirShape = palette[0].shape;
        const col = palette[0].colorObj;
        for (const deg of shuffle([0, 90, 180, 270])) {
          if (choices.length >= desired) break;
          const tok = makeTileToken(dirShape, col, { rotate: deg });
          if (!choices.some(x => x.id === tok.id)) choices.push(tok);
        }
      }
    }

    return shuffle(uniqueById(choices).slice(0, desired));
  }

  function getPoolForConfig() {
    if (config.taskId === 'matriisi') {
      if (config.matrixTierId === '2x2') return ['m2-color', 'm2-size', 'm2-count', 'm2-rotate'];
      if (config.matrixTierId === '3x3') return ['m3-color', 'm3-latin', 'm3-count', 'm3-rotate', 'm3-pos'];
      return ['mh-dual-latin', 'mh-rot-latin', 'mh-count-latin', 'mh-corner', 'mh-pos-latin'];
    }
    if (config.tierId === 'tri') return ['AAB:dual', 'ABB:dual', 'ABC:dual'];
    if (config.tierId === 'quad') {
      return ['AABB:dual', 'ABBC:dual', 'ABAC:shape', 'AABC:dual', 'ABCD:dual', 'ABCD:shape', 'AABB:size', 'ABCD:rot'];
    }
    if (config.taskId === 'jatka') {
      return ['DUAL:sh2-co3', 'DUAL:sh3-co2', 'DUAL:sh3-sz2', 'DUAL:rot4-co2', 'FIVE:AABBC', 'FIVE:ABCCB', 'FIVE:ABABC'];
    }
    return [
      'GAP2:AABB:dual', 'GAP2:ABBC:dual', 'GAP2:ABAC:shape', 'GAP2:AABC:dual',
      'GAP2:ABCD:dual', 'GAP2:ABCD:rot', 'DUAL:sh2-co3', 'DUAL:sh3-co2',
      'DUAL:sh3-sz2', 'DUAL:rot4-co2'
    ];
  }

  function generateStandardStrip(ruleId, attrMode, isExtend, twoGaps = false) {
    const rule = REPEATING_RULES[ruleId] || REPEATING_RULES.AAB;
    const palette = buildAttributePalette(attrMode, rule.symCount);
    let totalLen;
    let blankIndices;

    if (isExtend) {
      const shown = pick(rule.extendShown);
      totalLen = shown + 2;
      blankIndices = [shown, shown + 1];
    } else if (twoGaps && rule.missingLen === 8 && rule.core.length === 4) {
      totalLen = 8;
      const pairs = [];
      for (let i = 1; i <= 3; i++) {
        for (let j = 4; j <= 6; j++) {
          if (j - i >= 2 && (i % 4) !== (j % 4)) pairs.push([i, j]);
        }
      }
      blankIndices = pick(pairs);
    } else {
      totalLen = rule.missingLen;
      const candidates = [];
      for (let i = 1; i < totalLen - 1; i++) candidates.push(i);
      blankIndices = [pick(candidates)];
    }

    const patternIdx = expandCore(rule.core, totalLen);
    const tiles = patternIdx.map(symIdx => palette[symIdx]);
    const minChoices = config.tierId === 'tri' ? 3 : (attrMode === 'size' ? 3 : 4);
    const choices = buildStripChoices(palette, attrMode, minChoices);

    return {
      kind: 'strip',
      ruleId: `${rule.id}:${attrMode}`,
      unitLen: rule.core.length,
      tiles,
      blankIndices,
      answers: blankIndices.map(idx => tiles[idx].id),
      choices
    };
  }

  function generateDualRuleStrip(variant, isExtend) {
    const totalLen = 8;
    const tiles = [];
    let unitLen = 6;
    let distractorBuilder;

    if (variant === 'sh2-co3') {
      const shapes = shuffle(SHAPES).slice(0, 2);
      const colors = shuffle(MATRIX_COLORS).slice(0, 3);
      for (let i = 0; i < totalLen; i++) tiles.push(makeTileToken(shapes[i % 2], colors[i % 3]));
      unitLen = 6;
      distractorBuilder = (t1, t2) => {
        const altC = colors.find(c => c.id !== t1.colorObj.id && c.id !== (t2 ? t2.colorObj.id : '')) || colors[2];
        const altS = shapes.find(s => s.id !== t1.shape.id) || shapes[1];
        return t2
          ? [t1, t2, makeTileToken(t1.shape, t2.colorObj), makeTileToken(t2.shape, t1.colorObj)]
          : [t1, makeTileToken(t1.shape, altC), makeTileToken(altS, t1.colorObj), makeTileToken(altS, altC)];
      };
    } else if (variant === 'sh3-co2') {
      const shapes = shuffle(SHAPES).slice(0, 3);
      const colors = shuffle(MATRIX_COLORS).slice(0, 2);
      for (let i = 0; i < totalLen; i++) tiles.push(makeTileToken(shapes[i % 3], colors[i % 2]));
      unitLen = 6;
      distractorBuilder = (t1, t2) => {
        const altC = colors.find(c => c.id !== t1.colorObj.id) || colors[1];
        const altS = shapes.find(s => s.id !== t1.shape.id && s.id !== (t2 ? t2.shape.id : '')) || shapes[2];
        return t2
          ? [t1, t2, makeTileToken(t1.shape, t2.colorObj), makeTileToken(t2.shape, t1.colorObj)]
          : [t1, makeTileToken(t1.shape, altC), makeTileToken(altS, t1.colorObj), makeTileToken(altS, altC)];
      };
    } else if (variant === 'sh3-sz2') {
      const shapes = shuffle(SHAPES).slice(0, 3);
      const col = pick(MATRIX_COLORS);
      const scales = Math.random() < 0.5 ? [1, 0.46] : [0.46, 1];
      for (let i = 0; i < totalLen; i++) tiles.push(makeTileToken(shapes[i % 3], col, { scale: scales[i % 2] }));
      unitLen = 6;
      distractorBuilder = (t1, t2) => {
        const altSc = t1.scale === 1 ? 0.46 : 1;
        const altS = shapes.find(s => s.id !== t1.shape.id && s.id !== (t2 ? t2.shape.id : '')) || shapes[2];
        return t2
          ? [t1, t2, makeTileToken(t1.shape, col, { scale: t2.scale }), makeTileToken(t2.shape, col, { scale: t1.scale })]
          : [t1, makeTileToken(t1.shape, col, { scale: altSc }), makeTileToken(altS, col, { scale: t1.scale }), makeTileToken(altS, col, { scale: altSc })];
      };
    } else {
      const dirShape = pick(DIR_SHAPES);
      const colors = shuffle(MATRIX_COLORS).slice(0, 2);
      const startDeg = pick([0, 90, 180, 270]);
      const step = Math.random() < 0.75 ? 90 : 270;
      for (let i = 0; i < totalLen; i++) {
        tiles.push(makeTileToken(dirShape, colors[i % 2], { rotate: (startDeg + i * step) % 360 }));
      }
      unitLen = 4;
      distractorBuilder = (t1, t2) => {
        const altC = colors.find(c => c.id !== t1.colorObj.id) || colors[1];
        const altDeg = (t1.rotate + 90) % 360;
        return t2
          ? [t1, t2, makeTileToken(dirShape, t2.colorObj, { rotate: t1.rotate }), makeTileToken(dirShape, t1.colorObj, { rotate: t2.rotate })]
          : [t1, makeTileToken(dirShape, altC, { rotate: t1.rotate }), makeTileToken(dirShape, t1.colorObj, { rotate: altDeg }), makeTileToken(dirShape, altC, { rotate: altDeg })];
      };
    }

    const blankIndices = isExtend ? [6, 7] : [pick([2, 3, 4, 5, 6])];
    const t1 = tiles[blankIndices[0]];
    const t2 = blankIndices.length > 1 ? tiles[blankIndices[1]] : null;
    const choices = shuffle(uniqueById(distractorBuilder(t1, t2)));

    return {
      kind: 'strip',
      ruleId: `DUAL:${variant}`,
      unitLen,
      tiles,
      blankIndices,
      answers: blankIndices.map(idx => tiles[idx].id),
      choices
    };
  }

  function makeMatrixCell(shape, colorObj, opts = {}) {
    return makeTileToken(shape, colorObj, opts);
  }

  function makePos3Cell(shape, colorObj, pos) {
    const posLabels = ['vasemmalla', 'keskellä', 'oikealla'];
    return {
      id: `pos3:${shape.id}:${colorObj.id}:${pos}`,
      label: `${colorObj.label} ${shape.label} ${posLabels[pos]}`,
      svg: renderPos3Svg(shape, colorObj, pos)
    };
  }

  function makeCorner4Cell(shape, colorObj, corner) {
    const cornerLabels = ['ylävasen', 'yläoikea', 'alaoikea', 'alavasen'];
    return {
      id: `corner4:${shape.id}:${colorObj.id}:${corner}`,
      label: `${colorObj.label} ${shape.label} ${cornerLabels[corner % 4]}`,
      svg: renderCorner4Svg(shape, colorObj, corner)
    };
  }

  function pickHaasteTargetPos() {
    return pick([[2, 2], [2, 2], [2, 2], [1, 1], [2, 1], [1, 2]]);
  }

  function generateMatrixItem(ruleKey) {
    const transpose = Math.random() < 0.5;

    if (ruleKey === 'm2-color') {
      const shapes = shuffle(SHAPES).slice(0, 2);
      const colors = shuffle(MATRIX_COLORS).slice(0, 2);
      const cells = [];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) cells.push(makeMatrixCell(transpose ? shapes[c] : shapes[r], transpose ? colors[r] : colors[c]));
      }
      const choices = shuffle([
        makeMatrixCell(shapes[1], colors[1]), makeMatrixCell(shapes[1], colors[0]),
        makeMatrixCell(shapes[0], colors[1]), makeMatrixCell(shapes[0], colors[0])
      ]);
      return { kind: 'matrix', dim: 2, targetIdx: 3, ruleId: ruleKey, cells, answer: cells[3], choices };
    }

    if (ruleKey === 'm2-size') {
      const syms = pickSymbolSet(2);
      const scales = Math.random() < 0.5 ? [0.48, 1] : [1, 0.48];
      const cells = [];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const idx = transpose ? c : r;
          cells.push(makeMatrixCell(syms[idx].shape, syms[idx].colorObj, { scale: transpose ? scales[r] : scales[c] }));
        }
      }
      const choices = shuffle([
        makeMatrixCell(syms[1].shape, syms[1].colorObj, { scale: scales[1] }),
        makeMatrixCell(syms[1].shape, syms[1].colorObj, { scale: scales[0] }),
        makeMatrixCell(syms[0].shape, syms[0].colorObj, { scale: scales[1] }),
        makeMatrixCell(syms[0].shape, syms[0].colorObj, { scale: scales[0] })
      ]);
      return { kind: 'matrix', dim: 2, targetIdx: 3, ruleId: ruleKey, cells, answer: cells[3], choices };
    }

    if (ruleKey === 'm2-count') {
      const syms = pickSymbolSet(2);
      const counts = Math.random() < 0.7 ? [1, 2] : [2, 1];
      const cells = [];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const idx = transpose ? c : r;
          cells.push(makeMatrixCell(syms[idx].shape, syms[idx].colorObj, { count: transpose ? counts[r] : counts[c] }));
        }
      }
      const choices = shuffle([
        makeMatrixCell(syms[1].shape, syms[1].colorObj, { count: counts[1] }),
        makeMatrixCell(syms[1].shape, syms[1].colorObj, { count: counts[0] }),
        makeMatrixCell(syms[0].shape, syms[0].colorObj, { count: counts[1] }),
        makeMatrixCell(syms[0].shape, syms[0].colorObj, { count: counts[0] })
      ]);
      return { kind: 'matrix', dim: 2, targetIdx: 3, ruleId: ruleKey, cells, answer: cells[3], choices };
    }

    if (ruleKey === 'm2-rotate') {
      const dShapes = shuffle(DIR_SHAPES).slice(0, 2);
      const colors = shuffle(MATRIX_COLORS).slice(0, 2);
      const baseDeg = pick([0, 90, 180, 270]);
      const delta = pick([90, 180]);
      const angles = [baseDeg, (baseDeg + delta) % 360];
      const cells = [];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const idx = transpose ? c : r;
          cells.push(makeMatrixCell(dShapes[idx], colors[idx], { rotate: transpose ? angles[r] : angles[c] }));
        }
      }
      const choices = shuffle([
        makeMatrixCell(dShapes[1], colors[1], { rotate: angles[1] }),
        makeMatrixCell(dShapes[1], colors[1], { rotate: angles[0] }),
        makeMatrixCell(dShapes[0], colors[0], { rotate: angles[1] }),
        makeMatrixCell(dShapes[1], colors[1], { rotate: (angles[1] + 90) % 360 === angles[0] ? (angles[1] + 180) % 360 : (angles[1] + 90) % 360 })
      ]);
      return { kind: 'matrix', dim: 2, targetIdx: 3, ruleId: ruleKey, cells, answer: cells[3], choices };
    }

    if (ruleKey === 'm3-color') {
      const shapes = shuffle(SHAPES).slice(0, 3);
      const colors = shuffle(MATRIX_COLORS).slice(0, 3);
      const cells = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) cells.push(makeMatrixCell(transpose ? shapes[c] : shapes[r], transpose ? colors[r] : colors[c]));
      }
      const dCol = Math.random() < 0.5 ? colors[0] : colors[1];
      const dShape = Math.random() < 0.5 ? shapes[0] : shapes[1];
      const otherCol = dCol === colors[0] ? colors[1] : colors[0];
      const otherShape = dShape === shapes[0] ? shapes[1] : shapes[0];
      const choices = shuffle([
        makeMatrixCell(shapes[2], colors[2]), makeMatrixCell(shapes[2], dCol),
        makeMatrixCell(dShape, colors[2]), makeMatrixCell(otherShape, otherCol)
      ]);
      return { kind: 'matrix', dim: 3, targetIdx: 8, ruleId: ruleKey, cells, answer: cells[8], choices };
    }

    if (ruleKey === 'm3-latin') {
      const syms = pickSymbolSet(3);
      const shift = Math.random() < 0.5 ? 1 : 2;
      const cells = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const idx = (r * shift + c) % 3;
          cells.push(makeMatrixCell(syms[idx].shape, syms[idx].colorObj));
        }
      }
      const ansIdx = (2 * shift + 2) % 3;
      const otherIdx = (ansIdx + 1) % 3;
      const choices = shuffle([
        makeMatrixCell(syms[0].shape, syms[0].colorObj), makeMatrixCell(syms[1].shape, syms[1].colorObj),
        makeMatrixCell(syms[2].shape, syms[2].colorObj), makeMatrixCell(syms[ansIdx].shape, syms[otherIdx].colorObj)
      ]);
      return { kind: 'matrix', dim: 3, targetIdx: 8, ruleId: ruleKey, cells, answer: cells[8], choices };
    }

    if (ruleKey === 'm3-count') {
      const syms = pickSymbolSet(3);
      const counts = [1, 2, 3];
      const cells = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const idx = transpose ? c : r;
          cells.push(makeMatrixCell(syms[idx].shape, syms[idx].colorObj, { count: transpose ? counts[r] : counts[c] }));
        }
      }
      const choices = shuffle([
        makeMatrixCell(syms[2].shape, syms[2].colorObj, { count: 3 }),
        makeMatrixCell(syms[2].shape, syms[2].colorObj, { count: 2 }),
        makeMatrixCell(syms[1].shape, syms[1].colorObj, { count: 3 }),
        makeMatrixCell(syms[0].shape, syms[0].colorObj, { count: 2 })
      ]);
      return { kind: 'matrix', dim: 3, targetIdx: 8, ruleId: ruleKey, cells, answer: cells[8], choices };
    }

    if (ruleKey === 'm3-rotate') {
      const dShape = pick(DIR_SHAPES);
      const colors = shuffle(MATRIX_COLORS).slice(0, 3);
      const startDeg = pick([0, 90, 180, 270]);
      const step = Math.random() < 0.75 ? 90 : 270;
      const angles = [0, 1, 2].map(i => (startDeg + i * step) % 360);
      const cells = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) cells.push(makeMatrixCell(dShape, transpose ? colors[c] : colors[r], { rotate: transpose ? angles[r] : angles[c] }));
      }
      const choices = shuffle([
        makeMatrixCell(dShape, colors[2], { rotate: angles[2] }),
        makeMatrixCell(dShape, colors[2], { rotate: angles[1] }),
        makeMatrixCell(dShape, colors[2], { rotate: (angles[2] + step) % 360 }),
        makeMatrixCell(dShape, colors[1], { rotate: angles[2] })
      ]);
      return { kind: 'matrix', dim: 3, targetIdx: 8, ruleId: ruleKey, cells, answer: cells[8], choices };
    }

    if (ruleKey === 'm3-pos') {
      const syms = pickSymbolSet(3);
      const order = Math.random() < 0.75 ? [0, 1, 2] : [2, 1, 0];
      const cells = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const idx = transpose ? c : r;
          cells.push(makePos3Cell(syms[idx].shape, syms[idx].colorObj, order[transpose ? r : c]));
        }
      }
      const choices = shuffle([
        makePos3Cell(syms[2].shape, syms[2].colorObj, order[2]),
        makePos3Cell(syms[2].shape, syms[2].colorObj, order[1]),
        makePos3Cell(syms[2].shape, syms[2].colorObj, order[0]),
        makePos3Cell(syms[1].shape, syms[1].colorObj, order[2])
      ]);
      return { kind: 'matrix', dim: 3, targetIdx: 8, ruleId: ruleKey, cells, answer: cells[8], choices };
    }

    const [tr, tc] = pickHaasteTargetPos();
    const targetIdx = tr * 3 + tc;

    if (ruleKey === 'mh-dual-latin') {
      const shapes = shuffle(SHAPES).slice(0, 3);
      const colors = shuffle(MATRIX_COLORS).slice(0, 3);
      const cells = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) cells.push(makeMatrixCell(shapes[(r + c) % 3], colors[(2 * r + c) % 3]));
      }
      const ansS = shapes[(tr + tc) % 3];
      const ansC = colors[(2 * tr + tc) % 3];
      const choices = shuffle([
        makeMatrixCell(ansS, ansC),
        makeMatrixCell(ansS, colors[(2 * tr + tc + 1) % 3]),
        makeMatrixCell(shapes[(tr + tc + 1) % 3], ansC),
        makeMatrixCell(shapes[(tr + tc + 2) % 3], colors[(2 * tr + tc + 1) % 3])
      ]);
      return { kind: 'matrix', dim: 3, targetIdx, ruleId: ruleKey, cells, answer: cells[targetIdx], choices };
    }

    if (ruleKey === 'mh-rot-latin') {
      const dShape = pick(DIR_SHAPES);
      const colors = shuffle(MATRIX_COLORS).slice(0, 3);
      const startDeg = pick([0, 90, 180, 270]);
      const step = Math.random() < 0.75 ? 90 : 270;
      const cells = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          cells.push(makeMatrixCell(dShape, transpose ? colors[c] : colors[r], { rotate: (startDeg + (r + c) * step) % 360 }));
        }
      }
      const ansDeg = (startDeg + (tr + tc) * step) % 360;
      const ansCol = transpose ? colors[tc] : colors[tr];
      const wrongCol = colors.find(c => c.id !== ansCol.id) || colors[0];
      const choices = shuffle([
        makeMatrixCell(dShape, ansCol, { rotate: ansDeg }),
        makeMatrixCell(dShape, ansCol, { rotate: (ansDeg + 90) % 360 }),
        makeMatrixCell(dShape, ansCol, { rotate: (ansDeg + 180) % 360 }),
        makeMatrixCell(dShape, wrongCol, { rotate: ansDeg })
      ]);
      return { kind: 'matrix', dim: 3, targetIdx, ruleId: ruleKey, cells, answer: cells[targetIdx], choices };
    }

    if (ruleKey === 'mh-count-latin') {
      const syms = pickSymbolSet(3);
      const cells = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const sym = syms[(r + c) % 3];
          cells.push(makeMatrixCell(sym.shape, sym.colorObj, { count: ((2 * r + c) % 3) + 1 }));
        }
      }
      const ansSym = syms[(tr + tc) % 3];
      const ansCnt = ((2 * tr + tc) % 3) + 1;
      const altSym = syms[(tr + tc + 1) % 3];
      const choices = shuffle([
        makeMatrixCell(ansSym.shape, ansSym.colorObj, { count: ansCnt }),
        makeMatrixCell(ansSym.shape, ansSym.colorObj, { count: (ansCnt % 3) + 1 }),
        makeMatrixCell(altSym.shape, altSym.colorObj, { count: ansCnt }),
        makeMatrixCell(altSym.shape, altSym.colorObj, { count: ((ansCnt + 1) % 3) + 1 })
      ]);
      return { kind: 'matrix', dim: 3, targetIdx, ruleId: ruleKey, cells, answer: cells[targetIdx], choices };
    }

    if (ruleKey === 'mh-corner') {
      const shape = pick(SHAPES.slice(0, 4));
      const colors = shuffle(MATRIX_COLORS).slice(0, 3);
      const startCorner = Math.floor(Math.random() * 4);
      const cells = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          cells.push(makeCorner4Cell(shape, transpose ? colors[c] : colors[r], (startCorner + r + c) % 4));
        }
      }
      const ansCorner = (startCorner + tr + tc) % 4;
      const ansCol = transpose ? colors[tc] : colors[tr];
      const wrongCol = colors.find(c => c.id !== ansCol.id) || colors[0];
      const choices = shuffle([
        makeCorner4Cell(shape, ansCol, ansCorner),
        makeCorner4Cell(shape, ansCol, (ansCorner + 1) % 4),
        makeCorner4Cell(shape, ansCol, (ansCorner + 2) % 4),
        makeCorner4Cell(shape, wrongCol, ansCorner)
      ]);
      return { kind: 'matrix', dim: 3, targetIdx, ruleId: ruleKey, cells, answer: cells[targetIdx], choices };
    }

    const syms = pickSymbolSet(3);
    const cells = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const sym = syms[(2 * r + c) % 3];
        cells.push(makePos3Cell(sym.shape, sym.colorObj, (r + c) % 3));
      }
    }
    const ansPos = (tr + tc) % 3;
    const ansSym = syms[(2 * tr + tc) % 3];
    const altSym = syms[(2 * tr + tc + 1) % 3];
    const choices = shuffle([
      makePos3Cell(ansSym.shape, ansSym.colorObj, ansPos),
      makePos3Cell(ansSym.shape, ansSym.colorObj, (ansPos + 1) % 3),
      makePos3Cell(altSym.shape, altSym.colorObj, ansPos),
      makePos3Cell(altSym.shape, altSym.colorObj, (ansPos + 2) % 3)
    ]);
    return { kind: 'matrix', dim: 3, targetIdx, ruleId: ruleKey, cells, answer: cells[targetIdx], choices };
  }

  function generateItem(key) {
    if (config.taskId === 'matriisi') return generateMatrixItem(key);
    const isExtend = config.taskId === 'jatka';
    if (key.startsWith('DUAL:')) return generateDualRuleStrip(key.slice(5), isExtend);
    if (key.startsWith('FIVE:')) return generateStandardStrip(key.slice(5), 'dual', isExtend, false);
    if (key.startsWith('GAP2:')) {
      const [, ruleId, attrMode] = key.split(':');
      return generateStandardStrip(ruleId, attrMode, false, true);
    }
    const [ruleId, attrMode = 'dual'] = key.split(':');
    return generateStandardStrip(ruleId, attrMode, isExtend, false);
  }

  /* Unified Finite 8 Session State (Pelaaja AND Taulu!) */
  let session = null;
  let currentItem = null;
  let canAdvance = false;
  let slotLockUntil = 0;
  let turnState = { activeSlotPos: 0, hadMistake: false, solved: false };

  function isTeacherMode() {
    return config.modeId === 'teacher';
  }

  function updateProgress() {
    EskariUI.renderProgressDots(el.progressDots, session.progress());
  }

  function renderUnitBar(container, totalCols, unitLen) {
    container.innerHTML = '';
    if (!unitLen || unitLen <= 0) {
      container.classList.add('is-hidden-bar');
      return;
    }
    container.classList.remove('is-hidden-bar');
    container.style.setProperty('--cols', String(totalCols));

    const frag = document.createDocumentFragment();
    let col = 0;
    while (col < totalCols) {
      const span = Math.min(unitLen, totalCols - col);
      const seg = document.createElement('span');
      seg.className = span < unitLen ? 'unit-seg is-partial' : 'unit-seg';
      seg.style.gridColumn = `span ${span}`;
      frag.appendChild(seg);
      col += span;
    }
    container.appendChild(frag);
  }

  function renderChoicePad(choices, onPick) {
    el.choicePad.className = `choice-pad choices-${choices.length}`;
    const frag = document.createDocumentFragment();

    choices.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.dataset.choiceId = choice.id;
      btn.dataset.keyIdx = String(idx);
      btn.setAttribute('aria-label', choice.label);
      btn.innerHTML = choice.svg;
      EskariUI.bindFastTap(btn, () => onPick(btn, choice.id));
      frag.appendChild(btn);
    });

    el.choicePad.replaceChildren(frag);
  }

  function resetChoicePadForNextSlot() {
    el.choicePad.querySelectorAll('.choice-btn').forEach(btn => {
      btn.disabled = false;
      btn.classList.remove('wrong');
    });
  }

  function renderStripWorkspace(item) {
    el.matrixWorkspace.classList.add('hidden');
    el.stripWorkspace.classList.remove('hidden');

    const total = item.tiles.length;
    el.patternRow.style.setProperty('--cols', String(total));

    const isTeacher = isTeacherMode();
    const rowMax = isTeacher
      ? (total <= 6 ? '1060px' : (total >= 9 ? '1300px' : '1240px'))
      : (total <= 6 ? '740px' : (total >= 9 ? '890px' : '850px'));
    const tileGap = total >= 9 ? 'clamp(6px, 0.95vw, 10px)' : 'clamp(8px, 1.3vw, 14px)';

    el.patternRow.style.setProperty('--row-max', rowMax);
    el.patternRow.style.setProperty('--tile-gap', tileGap);
    el.unitBar.style.setProperty('--row-max', rowMax);
    el.unitBar.style.setProperty('--tile-gap', tileGap);

    const frag = document.createDocumentFragment();
    const blankSet = new Set(item.blankIndices);

    item.tiles.forEach((tile, idx) => {
      const cell = document.createElement('div');
      cell.className = 'pat-tile';
      cell.dataset.idx = String(idx);

      if (blankSet.has(idx)) {
        const blankOrder = item.blankIndices.indexOf(idx);
        cell.classList.add(blankOrder === 0 ? 'is-active-slot' : 'is-queued-slot');
        cell.innerHTML = `<span class="pat-q" aria-label="Puuttuva">?</span>`;
      } else {
        cell.innerHTML = tile.svg;
        cell.setAttribute('aria-label', tile.label);
      }
      frag.appendChild(cell);
    });

    el.patternRow.replaceChildren(frag);
    renderUnitBar(el.unitBar, total, item.unitLen);
    el.unitBar.classList.add('is-concealed');

    if (isTeacher) {
      el.choicePad.classList.add('hidden');
      el.nextBar.classList.add('hidden');
      el.teacherBar.classList.remove('hidden');
      el.btnGmReveal.classList.remove('hidden');
      el.btnGmNext.classList.add('hidden');
    } else {
      el.teacherBar.classList.add('hidden');
      el.nextBar.classList.add('hidden');
      el.choicePad.classList.remove('hidden');
      renderChoicePad(item.choices, handleStripChoice);
    }
  }

  function disableChoicePad() {
    el.choicePad.querySelectorAll('.choice-btn').forEach(b => { b.disabled = true; });
  }

  function enableAdvanceNextFrame() {
    canAdvance = false;
    requestAnimationFrame(() => {
      if (turnState.solved) canAdvance = true;
    });
  }

  function handleStripChoice(btn, choiceId) {
    if (!currentItem || currentItem.kind !== 'strip' || turnState.solved || isTeacherMode()) return;
    if (EskariUI.isSwapping(el.stripWorkspace)) return;
    if (performance.now() < slotLockUntil) return; // §6 inter-slot tap guard
    if (btn.disabled) return;

    const slotPos = turnState.activeSlotPos;
    const expectedId = currentItem.answers[slotPos];
    const tileIdx = currentItem.blankIndices[slotPos];
    const targetTile = el.patternRow.children[tileIdx];

    if (choiceId === expectedId) {
      targetTile.classList.remove('is-active-slot', 'is-queued-slot');
      targetTile.innerHTML = currentItem.tiles[tileIdx].svg;
      targetTile.setAttribute('aria-label', currentItem.tiles[tileIdx].label);
      const svgEl = targetTile.querySelector('svg');
      if (svgEl) svgEl.classList.add('reveal-pop');

      const hasMoreSlots = slotPos + 1 < currentItem.blankIndices.length;
      if (hasMoreSlots) {
        slotLockUntil = performance.now() + INTER_SLOT_GUARD_MS;
        targetTile.classList.add('is-filled-slot');
        el.stageCard.classList.remove('state-retry');

        turnState.activeSlotPos = slotPos + 1;
        const nextTileIdx = currentItem.blankIndices[turnState.activeSlotPos];
        const nextTile = el.patternRow.children[nextTileIdx];
        if (nextTile) {
          nextTile.classList.remove('is-queued-slot');
          nextTile.classList.add('is-active-slot');
        }
        resetChoicePadForNextSlot();
      } else {
        turnState.solved = true;
        currentItem.blankIndices.forEach(idx => {
          const t = el.patternRow.children[idx];
          if (t) {
            t.classList.remove('is-active-slot', 'is-queued-slot', 'is-filled-slot');
            t.classList.add('is-verified');
          }
        });
        el.stageCard.classList.remove('state-retry');
        el.stageCard.classList.add('state-correct');
        el.unitBar.classList.remove('is-concealed');

        session.record({ correct: !turnState.hadMistake });
        updateProgress();

        disableChoicePad();
        EskariUI.markChosen(btn);
        el.choicePad.classList.add('hidden');
        el.nextBar.classList.remove('hidden');
        enableAdvanceNextFrame();
      }
    } else {
      turnState.hadMistake = true;
      btn.disabled = true;
      btn.classList.add('wrong');
      el.stageCard.classList.add('state-retry');
      el.unitBar.classList.remove('is-concealed');
    }
  }

  function renderMatrixWorkspace(item) {
    el.stripWorkspace.classList.add('hidden');
    el.matrixWorkspace.classList.remove('hidden');

    const dim = item.dim;
    const targetIdx = item.targetIdx;
    const tr = Math.floor(targetIdx / dim);
    const tc = targetIdx % dim;

    el.matrixGrid.className = dim === 3 ? 'matrix-grid dim-3' : 'matrix-grid';

    const frag = document.createDocumentFragment();
    item.cells.forEach((cellData, idx) => {
      const r = Math.floor(idx / dim);
      const c = idx % dim;
      const tile = document.createElement('div');
      tile.className = 'mat-tile';
      tile.dataset.idx = String(idx);

      if (idx === targetIdx) {
        tile.classList.add('is-active-slot');
        tile.innerHTML = `<span class="pat-q" aria-label="Puuttuva">?</span>`;
      } else {
        if (r === tr || c === tc) tile.classList.add('is-axis-hint');
        tile.innerHTML = cellData.svg;
        tile.setAttribute('aria-label', cellData.label);
      }
      frag.appendChild(tile);
    });

    el.matrixGrid.replaceChildren(frag);

    if (isTeacherMode()) {
      el.choicePad.classList.add('hidden');
      el.nextBar.classList.add('hidden');
      el.teacherBar.classList.remove('hidden');
      el.btnGmReveal.classList.remove('hidden');
      el.btnGmNext.classList.add('hidden');
    } else {
      el.teacherBar.classList.add('hidden');
      el.nextBar.classList.add('hidden');
      el.choicePad.classList.remove('hidden');
      renderChoicePad(item.choices, handleMatrixChoice);
    }
  }

  function handleMatrixChoice(btn, choiceId) {
    if (!currentItem || currentItem.kind !== 'matrix' || turnState.solved || isTeacherMode()) return;
    if (EskariUI.isSwapping(el.matrixWorkspace)) return;
    if (btn.disabled) return;

    const targetTile = el.matrixGrid.children[currentItem.targetIdx];

    if (choiceId === currentItem.answer.id) {
      turnState.solved = true;
      targetTile.classList.remove('is-active-slot');
      targetTile.classList.add('is-verified');
      targetTile.innerHTML = currentItem.answer.svg;
      targetTile.setAttribute('aria-label', currentItem.answer.label);
      const svgEl = targetTile.querySelector('svg');
      if (svgEl) svgEl.classList.add('reveal-pop');

      el.stageCard.classList.remove('state-retry');
      el.stageCard.classList.add('state-correct');

      session.record({ correct: !turnState.hadMistake });
      updateProgress();

      disableChoicePad();
      EskariUI.markChosen(btn);
      el.choicePad.classList.add('hidden');
      el.nextBar.classList.remove('hidden');
      enableAdvanceNextFrame();
    } else {
      turnState.hadMistake = true;
      btn.disabled = true;
      btn.classList.add('wrong');
      el.stageCard.classList.add('state-retry');
    }
  }

  function revealTeacherAnswer() {
    if (!currentItem || turnState.solved || !isTeacherMode()) return;
    if (EskariUI.isSwapping(getActiveWorkspace())) return;
    turnState.solved = true;
    session.record({ correct: true });
    updateProgress();

    el.stageCard.classList.add('state-teacher-focus');

    if (currentItem.kind === 'strip') {
      currentItem.blankIndices.forEach(idx => {
        const tile = el.patternRow.children[idx];
        if (!tile) return;
        tile.classList.remove('is-active-slot', 'is-queued-slot');
        tile.classList.add('is-teacher-verified');
        tile.innerHTML = currentItem.tiles[idx].svg;
        tile.setAttribute('aria-label', currentItem.tiles[idx].label);
        const svgEl = tile.querySelector('svg');
        if (svgEl) svgEl.classList.add('reveal-pop');
      });
      el.unitBar.classList.remove('is-concealed');
    } else {
      const targetTile = el.matrixGrid.children[currentItem.targetIdx];
      if (targetTile) {
        targetTile.classList.remove('is-active-slot');
        targetTile.classList.add('is-teacher-verified');
        targetTile.innerHTML = currentItem.answer.svg;
        targetTile.setAttribute('aria-label', currentItem.answer.label);
        const svgEl = targetTile.querySelector('svg');
        if (svgEl) svgEl.classList.add('reveal-pop');
      }
    }

    el.btnGmReveal.classList.add('hidden');
    el.btnGmNext.classList.remove('hidden');
    enableAdvanceNextFrame();
  }

  function getActiveWorkspace() {
    return config.taskId === 'matriisi' ? el.matrixWorkspace : el.stripWorkspace;
  }

  function loadNextTurn(animate = false) {
    const activeWorkspace = getActiveWorkspace();
    if (animate && (!canAdvance || EskariUI.isSwapping(activeWorkspace))) return;
    canAdvance = false;

    if (session.isDone()) {
      endScreenCtrl.show();
      return;
    }

    EskariUI.swapContent(activeWorkspace, () => {
      const key = session.current().key;
      currentItem = generateItem(key);
      slotLockUntil = 0;
      turnState = { activeSlotPos: 0, hadMistake: false, solved: false };

      el.stageCard.classList.remove('state-correct', 'state-retry', 'state-teacher-focus');
      updateProgress();

      if (currentItem.kind === 'matrix') renderMatrixWorkspace(currentItem);
      else renderStripWorkspace(currentItem);
    }, { animate });
  }

  function startSession() {
    canAdvance = false;
    slotLockUntil = 0;
    endScreenCtrl.hide();
    if (exitModalCtrl) exitModalCtrl.close({ immediate: true });
    el.gameScreen.classList.toggle('mode-teacher', isTeacherMode());

    lastFirstSymId = null;

    // §6 fix: unified Finite 8 rounds for BOTH Pelaaja and Taulu
    session = EskariScheduler.createSession({
      pool: getPoolForConfig(),
      roundLength: ROUND_LENGTH,
      maxExtraTurns: isTeacherMode() ? 0 : 3,
      maxRequeuesPerKey: 2
    });

    loadNextTurn(false);
  }

  EskariUI.bindFastTap(el.btnNext, () => loadNextTurn(true));
  EskariUI.bindFastTap(el.btnGmReveal, revealTeacherAnswer);
  EskariUI.bindFastTap(el.btnGmNext, () => loadNextTurn(true));

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!el.endScreen.classList.contains('hidden')) return;
      if (el.exitModal.classList.contains('hidden')) exitModalCtrl.open();
      else exitModalCtrl.close();
      return;
    }
    if (!el.exitModal.classList.contains('hidden')) return;
    if (!el.endScreen.classList.contains('hidden')) {
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (endScreenCtrl.canReplay()) startSession();
        else window.location.assign('../../index.html');
      }
      return;
    }

    if (turnState.solved) {
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        loadNextTurn(true);
      }
      return;
    }

    if (isTeacherMode()) {
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        revealTeacherAnswer();
      }
      return;
    }

    if (/^[1-4]$/.test(e.key)) {
      const idx = Number(e.key) - 1;
      const btn = el.choicePad.querySelector(`.choice-btn[data-key-idx="${idx}"]`);
      if (btn && !btn.disabled) {
        e.preventDefault();
        if (currentItem && currentItem.kind === 'matrix') handleMatrixChoice(btn, btn.dataset.choiceId);
        else handleStripChoice(btn, btn.dataset.choiceId);
      }
    }
  });

  startSession();
})();
