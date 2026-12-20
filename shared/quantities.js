/* Eskaripelit — Reusable Quantity Renderer
 * Shared by Subitisaatio and Vertailu.
 * Clean ThinkMath-style solid charcoal dots/ten-frames, dice, numerals (SIL Andika),
 * and closed-wrist WebP hands. Includes optional subtle 5-group visual cue elements
 * activated via .is-five-cue on Subitisaatio 1–10 miss 2.
 */
window.EskariQuantities = (() => {
  const INK = 'var(--ink)';
  const PLATE_BG = 'var(--bg-page)';
  const PLATE_RIM = 'var(--border)';
  const DIE_SHADOW = 'var(--border)';
  const DIE_INNER_RIM = 'var(--bg-page)';

  // Resolve ../img/hands/ relative to shared/quantities.js regardless of page depth
  const HANDS_BASE = (() => {
    const src = document.currentScript && document.currentScript.src;
    return src ? new URL('../img/hands/', src).href : '../../img/hands/';
  })();

  // Preload & decode all 5 hand assets eagerly so turn 1 never pops in
  const PRELOADED_HANDS = [];
  const handReadyPromises = [];
  if (typeof Image !== 'undefined') {
    for (let i = 1; i <= 5; i++) {
      const preload = new Image();
      preload.decoding = 'async';
      preload.src = `${HANDS_BASE}hand-${i}.webp`;
      const p = typeof preload.decode === 'function'
        ? preload.decode().catch(() => {})
        : new Promise((resolve) => {
            preload.onload = resolve;
            preload.onerror = resolve;
          });
      handReadyPromises.push(p);
      PRELOADED_HANDS.push(preload);
    }
  }
  const ready = Promise.all(handReadyPromises);

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function svgDot(cx, cy, r) {
    return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${INK}" />`;
  }

  const MINI_PATTERNS = {
    1: [[0, 0]],
    2: [[-0.65, 0], [0.65, 0]],
    3: [[0, -0.62], [-0.68, 0.5], [0.68, 0.5]],
    4: [[-0.62, -0.62], [0.62, -0.62], [-0.62, 0.62], [0.62, 0.62]],
    5: [[-0.78, -0.74], [0.78, -0.74], [0, 0], [-0.78, 0.74], [0.78, 0.74]]
  };

  function placeCluster(count, cx, cy, scale, angleDeg, dotR) {
    const pts = MINI_PATTERNS[count] || MINI_PATTERNS[1];
    const rad = (angleDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    let out = '';
    for (let i = 0; i < pts.length; i++) {
      const px = pts[i][0];
      const py = pts[i][1];
      const rx = (px * cos - py * sin) * scale;
      const ry = (px * sin + py * cos) * scale;
      out += svgDot(cx + rx, cy + ry, dotR);
    }
    return out;
  }

  const TENFRAME_CACHE = new Map();
  const FINGERS_CACHE = new Map();
  const NUMERAL_CACHE = new Map();

  /* 1. TEN-FRAME (Kymppiruudukko) */
  function renderTenFrame(n) {
    const cached = TENFRAME_CACHE.get(n);
    if (cached) return cached;

    const W = 520;
    const H = 260;
    const cols = 5;
    const rows = 2;
    const cell = 88;
    const gridW = cols * cell;
    const gridH = rows * cell;
    const ox = (W - gridW) / 2;
    const oy = (H - gridH) / 2;

    const fiveCue = n >= 5
      ? `<rect class="five-cue-halo" x="${ox + 2}" y="${oy + 2}" width="${gridW - 4}" height="${cell - 4}" rx="8" />`
      : '';

    let lines = `<line x1="${ox}" y1="${oy + cell}" x2="${ox + gridW}" y2="${oy + cell}" stroke="${INK}" stroke-width="2.6" />`;
    for (let c = 1; c < cols; c++) {
      const x = ox + c * cell;
      lines += `<line x1="${x}" y1="${oy}" x2="${x}" y2="${oy + gridH}" stroke="${INK}" stroke-width="2.6" />`;
    }

    let dots = '';
    const dotR = 22;
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / 5);
      const c = i % 5;
      const cx = ox + c * cell + cell / 2;
      const cy = oy + r * cell + cell / 2;
      dots += svgDot(cx, cy, dotR);
    }

    const svg = `<svg viewBox="0 0 ${W} ${H}" class="qty-svg" role="img" aria-label="${n} pistettä kymppiruudukossa"><rect x="${ox}" y="${oy}" width="${gridW}" height="${gridH}" rx="10" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5" />${fiveCue}${lines}${dots}</svg>`;
    TENFRAME_CACHE.set(n, svg);
    return svg;
  }

  /* 2. GROUPED DOTS (Pisteet) — always separated cleanly horizontally */
  const SUBGROUP_SPLITS = {
    1: [[1]],
    2: [[2]],
    3: [[3]],
    4: [[4], [2, 2]],
    5: [[5], [3, 2], [4, 1]],
    6: [[5, 1], [4, 2], [3, 3]],
    7: [[5, 2], [4, 3]],
    8: [[5, 3], [4, 4]],
    9: [[5, 4], [3, 3, 3]],
    10: [[5, 5]]
  };

  function renderSubgroups(n) {
    const W = 540;
    const H = 320;
    const parts = pick(SUBGROUP_SPLITS[n] || [[Math.min(5, n)]]);
    const ordered = parts.length === 2 && Math.random() < 0.45 ? [parts[1], parts[0]] : parts;
    const dotR = ordered.length === 3 ? 14 : (n <= 5 ? 17 : 15.5);

    let inner = '';
    if (ordered.length === 1) {
      inner = placeCluster(ordered[0], W / 2, H / 2, 80, rand(-18, 18), dotR);
    } else if (ordered.length === 2) {
      const s0 = ordered[0] >= 5 ? 64 : (ordered[0] >= 4 ? 58 : 52);
      const s1 = ordered[1] >= 5 ? 64 : (ordered[1] >= 4 ? 58 : 52);
      const x0 = 144 + rand(-6, 6);
      const y0 = H / 2 + rand(-10, 10);
      const x1 = 396 + rand(-6, 6);
      const y1 = H / 2 + rand(-10, 10);
      if (n > 5) {
        const cueIdx = ordered[0] === 5 ? 0 : (ordered[1] === 5 ? 1 : 0);
        const cx = cueIdx === 0 ? x0 : x1;
        const cy = cueIdx === 0 ? y0 : y1;
        const r = (cueIdx === 0 ? s0 : s1) * 1.38;
        inner += `<circle class="five-cue-halo" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" />`;
      }
      inner += placeCluster(ordered[0], x0, y0, s0, rand(-12, 12), dotR);
      inner += placeCluster(ordered[1], x1, y1, s1, rand(-12, 12), dotR);
    } else {
      const y0 = 160 + rand(-10, 10);
      const y1 = 160 + rand(-10, 10);
      const y2 = 160 + rand(-10, 10);
      inner += `<circle class="five-cue-halo" cx="118" cy="${y0.toFixed(1)}" r="66" />`;
      inner += placeCluster(ordered[0], 118, y0, 46, rand(-10, 10), dotR);
      inner += placeCluster(ordered[1], 270, y1, 46, rand(-10, 10), dotR);
      inner += placeCluster(ordered[2], 422, y2, 46, rand(-10, 10), dotR);
    }

    return `<svg viewBox="0 0 ${W} ${H}" class="qty-svg" role="img" aria-label="${n} pistettä"><rect x="20" y="16" width="${W - 40}" height="${H - 32}" rx="32" fill="${PLATE_BG}" stroke="${PLATE_RIM}" stroke-width="3" />${inner}</svg>`;
  }

  /* 3. DICE (Nopat) — tight framing so dice remain large on portrait iPad */
  const DIE_PIPS = {
    1: [[0, 0]],
    2: [[-1, -1], [1, 1]],
    3: [[-1, -1], [0, 0], [1, 1]],
    4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
    6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]
  };

  const TWO_DICE_PAIRS = {
    7: [[5, 2], [4, 3], [6, 1]],
    8: [[4, 4], [5, 3], [6, 2]],
    9: [[5, 4], [6, 3]],
    10: [[5, 5], [6, 4]]
  };

  function svgDie(val, cx, cy, size, tiltDeg, highlight = false) {
    const half = size / 2;
    const step = size * 0.27;
    const pipR = size * 0.098;
    const list = DIE_PIPS[val] || [];
    let pips = '';
    for (let i = 0; i < list.length; i++) {
      pips += `<circle cx="${(list[i][0] * step).toFixed(1)}" cy="${(list[i][1] * step).toFixed(1)}" r="${pipR.toFixed(1)}" fill="${INK}" />`;
    }
    const halo = highlight
      ? `<rect class="five-cue-halo" x="${-half - 10}" y="${-half - 10}" width="${size + 20}" height="${size + 20}" rx="34" />`
      : '';

    return `<g transform="translate(${cx}, ${cy}) rotate(${tiltDeg.toFixed(1)})">${halo}<rect x="${-half + 4}" y="${-half + 7}" width="${size}" height="${size}" rx="28" fill="${DIE_SHADOW}" /><rect x="${-half}" y="${-half}" width="${size}" height="${size}" rx="28" fill="#FFFFFF" stroke="${INK}" stroke-width="5.5" /><rect x="${-half + 8}" y="${-half + 8}" width="${size - 16}" height="${size - 16}" rx="21" fill="none" stroke="${DIE_INNER_RIM}" stroke-width="2" />${pips}</g>`;
  }

  function renderDice(n) {
    if (n <= 6) {
      const W = 360;
      const H = 290;
      const inner = svgDie(n, W / 2, H / 2, 214, rand(-5.5, 5.5), n === 6);
      return `<svg viewBox="0 0 ${W} ${H}" class="qty-svg qty-svg--dice" role="img" aria-label="${n} nopassa">${inner}</svg>`;
    }
    const W = 440;
    const H = 280;
    const pair = pick(TWO_DICE_PAIRS[n] || [[5, n - 5]]);
    const [a, b] = Math.random() < 0.5 ? pair : [pair[1], pair[0]];
    const cueA = a === 5 || (b !== 5);
    const cueB = !cueA;
    const inner = svgDie(a, 115, H / 2 + rand(-5, 5), 182, rand(-6, -1), cueA)
      + svgDie(b, 325, H / 2 + rand(-5, 5), 182, rand(1, 6), cueB);
    return `<svg viewBox="0 0 ${W} ${H}" class="qty-svg qty-svg--dice" role="img" aria-label="${n} nopissa">${inner}</svg>`;
  }

  /* 5. HANDS (Sormet) */
  function renderFingers(n) {
    const clamped = Math.max(1, Math.min(10, n));
    const cached = FINGERS_CACHE.get(clamped);
    if (cached) return cached;

    let html;
    if (clamped <= 5) {
      html = `<div class="qty-hands single" role="img" aria-label="${clamped} sormea"><img class="qty-hand" src="${HANDS_BASE}hand-${clamped}.webp" alt="" decoding="async" draggable="false" /></div>`;
    } else {
      const rightCount = clamped - 5;
      html = `<div class="qty-hands pair" role="img" aria-label="${clamped} sormea"><img class="qty-hand qty-hand--five" src="${HANDS_BASE}hand-5.webp" alt="" decoding="async" draggable="false" /><img class="qty-hand mirror" src="${HANDS_BASE}hand-${rightCount}.webp" alt="" decoding="async" draggable="false" /></div>`;
    }
    FINGERS_CACHE.set(clamped, html);
    return html;
  }

  /* 6. NUMERAL (EskariReader so numerals render cleanly in SIL Andika) */
  function renderNumeral(n) {
    const cached = NUMERAL_CACHE.get(n);
    if (cached) return cached;
    const svg = `<svg viewBox="0 0 320 260" class="qty-svg" role="img" aria-label="Luku ${n}"><text x="160" y="182" text-anchor="middle" font-family="EskariReader, sans-serif" font-size="168" font-weight="700" fill="${INK}">${n}</text></svg>`;
    NUMERAL_CACHE.set(n, svg);
    return svg;
  }

  /* 7. EQUATION 2×5 TEN-FRAME (ThinkMath addition, subtraction, missing & kymppiparit) */
  function renderEquationFrame({ a = 0, b = 0, op = 'add', mode = 'calc', state = 'initial' } = {}) {
    const W = 520;
    const H = 260;
    const cols = 5;
    const rows = 2;
    const cell = 88;
    const gridW = cols * cell;
    const gridH = rows * cell;
    const ox = (W - gridW) / 2;
    const oy = (H - gridH) / 2;
    const dotR = 22;
    const whiteDotR = 20;
    const slashHalf = 29;

    const safeA = Math.max(0, Math.min(10, Math.round(a)));
    const safeB = Math.max(0, Math.min(10, Math.round(b)));
    const isSub = op === 'sub' && mode !== 'tens';
    const isMissing = mode === 'missing' || mode === 'tens';
    const isTens = mode === 'tens';
    const c = isTens ? 10 : (isSub ? Math.max(0, safeA - safeB) : Math.min(10, safeA + safeB));
    const showHint = state === 'hint1' || state === 'hint2';
    const isHint2 = state === 'hint2';
    const isSolved = state === 'solved';
    const isBaseOnly = state === 'base';

    const cellOrigin = (idx) => ({
      x: ox + (idx % 5) * cell,
      y: oy + Math.floor(idx / 5) * cell
    });
    const cellCenter = (idx) => {
      const p = cellOrigin(idx);
      return { cx: p.x + cell / 2, cy: p.y + cell / 2 };
    };

    let cellCues = '';
    let fiveHalo = '';
    let targetRings = '';
    let excessRings = '';
    let dots = '';
    let slashes = '';

    const addCellFill = (idx, cls) => {
      const p = cellOrigin(idx);
      cellCues += `<rect class="${cls}" x="${p.x + 2}" y="${p.y + 2}" width="${cell - 4}" height="${cell - 4}" rx="6" />`;
    };

    const addSolidDot = (idx) => {
      const { cx, cy } = cellCenter(idx);
      dots += `<circle class="eq-dot eq-dot--solid" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${dotR}" fill="${INK}" />`;
    };

    const addWhiteDot = (idx) => {
      const { cx, cy } = cellCenter(idx);
      dots += `<circle class="eq-dot eq-dot--open" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${whiteDotR}" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5" />`;
    };

    const addSlash = (idx) => {
      const { cx, cy } = cellCenter(idx);
      const x1 = (cx + slashHalf).toFixed(1);
      const y1 = (cy - slashHalf).toFixed(1);
      const x2 = (cx - slashHalf).toFixed(1);
      const y2 = (cy + slashHalf).toFixed(1);
      slashes += `<g class="eq-slash">`;
      slashes += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#FFFFFF" stroke-width="10.5" stroke-linecap="round" />`;
      slashes += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="5.5" stroke-linecap="round" />`;
      slashes += `</g>`;
    };

    if (isBaseOnly) {
      // Tier-1 hint: show ONLY the starting a solid black dots unmarked in the 2×5 grid
      for (let i = 0; i < safeA; i++) addSolidDot(i);
    } else if (!isMissing) {
      if (isSub) {
        for (let i = 0; i < safeA; i++) addSolidDot(i);
        for (let i = c; i < safeA; i++) addSlash(i);
        if (showHint && safeA >= 5) {
          fiveHalo = `<rect class="eq-five-halo${isHint2 ? ' is-strong' : ''}" x="${ox + 2}" y="${oy + 2}" width="${gridW - 4}" height="${cell - 4}" rx="8" />`;
        }
        if (isHint2) {
          for (let i = 0; i < c; i++) addCellFill(i, 'eq-cell-cue is-strong');
        }
      } else {
        for (let i = 0; i < safeA; i++) addSolidDot(i);
        for (let i = safeA; i < c; i++) addWhiteDot(i);
        if (showHint && c >= 5) {
          fiveHalo = `<rect class="eq-five-halo${isHint2 ? ' is-strong' : ''}" x="${ox + 2}" y="${oy + 2}" width="${gridW - 4}" height="${cell - 4}" rx="8" />`;
        }
        if (isHint2) {
          for (let i = 0; i < c; i++) addCellFill(i, 'eq-cell-cue is-strong');
        }
      }
    } else if (isSub) {
      // Puuttuva − (a − [?] = c): show ONLY a solid black dots unmarked until Miss 1
      for (let i = 0; i < safeA; i++) addSolidDot(i);
      if (showHint) {
        for (let i = c; i < safeA; i++) {
          addCellFill(i, `eq-cell-cue eq-cell-cue--excess${isHint2 ? ' is-strong' : ''}`);
          const { cx, cy } = cellCenter(i);
          excessRings += `<circle class="eq-excess-ring${isHint2 ? ' is-strong' : ''}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${dotR + 9}" />`;
        }
      } else if (isSolved) {
        for (let i = c; i < safeA; i++) addSlash(i);
      }
    } else {
      // Puuttuva + (a + [?] = c) and Kymppiparit (a + [?] = 10):
      // ONLY a solid black dots unmarked until Miss 1
      for (let i = 0; i < safeA; i++) addSolidDot(i);
      if (showHint) {
        for (let i = safeA; i < c; i++) {
          addCellFill(i, `eq-cell-cue eq-cell-cue--target${isHint2 ? ' is-strong' : ''}`);
          const { cx, cy } = cellCenter(i);
          targetRings += `<circle class="eq-target-ring${isHint2 ? ' is-strong' : ''}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${dotR}" />`;
        }
      } else if (isSolved) {
        for (let i = safeA; i < c; i++) addWhiteDot(i);
      }
    }

    let lines = `<line x1="${ox}" y1="${oy + cell}" x2="${ox + gridW}" y2="${oy + cell}" stroke="${INK}" stroke-width="2.6" />`;
    for (let col = 1; col < cols; col++) {
      const x = ox + col * cell;
      lines += `<line x1="${x}" y1="${oy}" x2="${x}" y2="${oy + gridH}" stroke="${INK}" stroke-width="2.6" />`;
    }

    const label = isBaseOnly
      ? `Kymppiruudukko: ${safeA} pistettä`
      : isTens
        ? (isSolved ? `Kymppiruudukko: ${safeA} ja ${10 - safeA} tekevät kymmenen` : `Kymppiruudukko: ${safeA} pistettä, kuinka monta puuttuu kymmenestä`)
        : isMissing
          ? (isSub
            ? (isSolved ? `Kymppiruudukko: ${safeA} miinus ${safeA - c} on ${c}` : `Kymppiruudukko: ${safeA} pistettä, kuinka monta otetaan pois jotta jää ${c}`)
            : (isSolved ? `Kymppiruudukko: ${safeA} plus ${c - safeA} on ${c}` : `Kymppiruudukko: ${safeA} pistettä, kuinka monta lisää jotta saadaan ${c}`))
          : (isSub
            ? `Kymppiruudukko: ${safeA} pistettä, joista ${safeB} ylivedetty`
            : `Kymppiruudukko: ${safeA} mustaa ja ${safeB} valkoista pistettä`);

    const stateClass = `eq-frame--${state}`;
    return `<svg viewBox="0 0 ${W} ${H}" class="qty-svg eq-frame ${stateClass}" role="img" aria-label="${label}">`
      + `<rect x="${ox}" y="${oy}" width="${gridW}" height="${gridH}" rx="10" fill="#FFFFFF" />`
      + `${cellCues}${fiveHalo}${lines}`
      + `<rect x="${ox}" y="${oy}" width="${gridW}" height="${gridH}" rx="10" fill="none" stroke="${INK}" stroke-width="4.5" />`
      + `${targetRings}${dots}${excessRings}${slashes}`
      + `</svg>`;
  }

  function render(n, format = 'subgroups') {
    switch (format) {
      case 'tenframe': return renderTenFrame(n);
      case 'subgroups': return renderSubgroups(n);
      case 'dice': return renderDice(n);
      case 'fingers': return renderFingers(n);
      case 'numeral': return renderNumeral(n);
      default: return renderSubgroups(n);
    }
  }

  return { render, renderEquationFrame, ready };
})();
