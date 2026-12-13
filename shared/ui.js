/* Eskaripelit — Shared UI Engine
 * Provides: RisoShapes SVG engine, Grain & Fjord Mist injectors, Icons,
 * Zero-PII Config (eskaripelit:v1:config), Session Played Stamps (eskaripelit:v1:played),
 * Fast Tap / Swap Content, Option B Progress Beads, Unified Risograph Game Chrome,
 * Icon-Only Exit Modal, T-Rex End Screen, and Simplified Hub + Morphing Blob Setup.
 */
window.EskariUI = (() => {
  /* ========================================================================
     ASSET PATH RESOLUTION (Works from root index.html and games/<id>/)
     ======================================================================== */
  const ROOT_BASE = (() => {
    const src = document.currentScript && document.currentScript.src;
    return src ? new URL('../', src).href : './';
  })();

  const TEXTURE_SOY_URL = `${ROOT_BASE}img/textures/soy-ink-grain-2x.webp`;
  const MASCOT_TREX_URL = `${ROOT_BASE}img/mascot/trex-hero.webp`;

  /* ========================================================================
     UNIVERSAL UI ICONS (Clean hand-balanced stroke glyphs)
     ======================================================================== */
  const ICON_HOME = `
    <svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 10.5L12 3l9 7.5"></path>
      <path d="M5.5 9.5V20h13V9.5"></path>
    </svg>`;

  const ICON_CLOSE = `
    <svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>`;

  const ICON_TEACHER = `
    <svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true">
      <polygon points="12 4.5 2.5 9.5 12 14.5 21.5 9.5 12 4.5"></polygon>
      <path d="M6.5 12v4.6c0 1.4 2.5 2.6 5.5 2.6s5.5-1.2 5.5-2.6V12"></path>
      <path d="M20.5 10.2v5.3"></path>
    </svg>`;

  const ICON_TAULU = `
    <svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4.5" width="18" height="12" rx="2"></rect>
      <line x1="7" y1="9.5" x2="13.5" y2="9.5"></line>
      <line x1="7" y1="13" x2="11.5" y2="13"></line>
      <line x1="9" y1="16.5" x2="7" y2="20.5"></line>
      <line x1="15" y1="16.5" x2="17" y2="20.5"></line>
    </svg>`;

  const ICON_KID = `
    <svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12.8" r="7.4"></circle>
      <path d="M9.6 5.8c.7-1.6 2.6-2.2 4.1-1.3"></path>
      <circle cx="9.4" cy="12" r="1" fill="currentColor" stroke="none"></circle>
      <circle cx="14.6" cy="12" r="1" fill="currentColor" stroke="none"></circle>
      <path d="M9.2 15.2c.8 1.2 1.8 1.7 2.8 1.7s2-.5 2.8-1.7"></path>
    </svg>`;

  const ICON_LOCK = `
    <svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="5" y="10.8" width="14" height="9.7" rx="2.2"></rect>
      <path d="M8.2 10.8V7.8a3.8 3.8 0 0 1 7.6 0v3"></path>
      <circle cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none"></circle>
    </svg>`;

  const ICON_EYE = `
    <svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    </svg>`;

  const ICON_ARROW_RIGHT = `
    <svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true">
      <line x1="5" y1="12" x2="19" y2="12"></line>
      <polyline points="13 6 19 12 13 18"></polyline>
    </svg>`;

  const ICON_CHECK = `
    <svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true">
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>`;

  const ICON_PLAY = `
    <svg class="ui-ico ui-ico--fill" viewBox="0 0 24 24" aria-hidden="true">
      <polygon points="7,4.5 20,12 7,19.5"></polygon>
    </svg>`;

  const ICON_REPLAY = `
    <svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true">
      <polyline points="1 4 1 10 7 10"></polyline>
      <path d="M3.5 15a9 9 0 1 0 2.1-9.4L1 10"></path>
    </svg>`;

  const ICON_DRUM = `
    <svg class="ui-ico" viewBox="0 0 28 28" aria-hidden="true">
      <ellipse cx="14" cy="10" rx="10" ry="4.2"></ellipse>
      <path d="M4 10v8.5c0 2.3 4.5 4.2 10 4.2s10-1.9 10-4.2V10"></path>
      <line x1="9" y1="14" x2="9" y2="21.5"></line>
      <line x1="19" y1="14" x2="19" y2="21.5"></line>
      <line x1="14" y1="14.2" x2="14" y2="22.5"></line>
    </svg>`;

  const ICON_SOUND_ON = `
    <svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
      <path d="M15.5 8.5a5 5 0 0 1 0 7"></path>
      <path d="M18.8 5.5a9 9 0 0 1 0 13"></path>
    </svg>`;

  const ICON_SOUND_OFF = `
    <svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
      <line x1="22" y1="9" x2="16" y2="15"></line>
      <line x1="16" y1="9" x2="22" y2="15"></line>
    </svg>`;

  const FORMAT_ICONS = {
    subgroups: `
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="6" cy="7" r="2.2" fill="currentColor" stroke="none"></circle>
        <circle cx="14" cy="7" r="2.2" fill="currentColor" stroke="none"></circle>
        <circle cx="10" cy="14" r="2.2" fill="currentColor" stroke="none"></circle>
      </svg>`,
    tenframe: `
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <rect x="2.2" y="5" width="15.6" height="10" rx="2"></rect>
        <line x1="2.2" y1="10" x2="17.8" y2="10"></line>
        <line x1="7.4" y1="5" x2="7.4" y2="15"></line>
        <line x1="12.6" y1="5" x2="12.6" y2="15"></line>
      </svg>`,
    fingers: `
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M6.5 11V5.5a1.2 1.2 0 0 1 2.4 0V10"></path>
        <path d="M8.9 9.8V4.2a1.2 1.2 0 0 1 2.4 0V10"></path>
        <path d="M11.3 10V5.8a1.2 1.2 0 0 1 2.4 0V13a4.5 4.5 0 0 1-4.5 4.5h-.8A4.2 4.2 0 0 1 4.2 13.3V10.5a1.2 1.2 0 0 1 2.3-.4"></path>
      </svg>`,
    dice: `
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <rect x="3.2" y="3.2" width="13.6" height="13.6" rx="3"></rect>
        <circle cx="7" cy="7" r="1.35" fill="currentColor" stroke="none"></circle>
        <circle cx="10" cy="10" r="1.35" fill="currentColor" stroke="none"></circle>
        <circle cx="13" cy="13" r="1.35" fill="currentColor" stroke="none"></circle>
      </svg>`,
    numeral: `
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <rect x="3.2" y="3.2" width="13.6" height="13.6" rx="3"></rect>
        <path d="M8.4 7.7 L10.3 6 V14"></path>
        <line x1="8.2" y1="14" x2="12.2" y2="14"></line>
      </svg>`
  };

  /* ========================================================================
     RISOSHAPES SVG ENGINE
     ======================================================================== */
  const RisoShapes = (() => {
    const PATHS = {
      'sheet-wide': {
        vb: '0 0 420 260',
        d: 'M22,5.2 C105,2.1 235,3.1 328,5.5 C374,6.5 404,6.8 411.6,22.9 C416.6,75.4 417.5,176.8 413.3,232.7 C410.3,251.7 386.4,255.8 323.4,256.4 C218.4,257.9 100.8,256.9 28.6,254.8 C9.2,253.8 5.0,238.2 4.2,195 C2.5,124.8 4.2,54.6 7.1,22.4 C8.8,8.3 14.3,5.7 22,5.2 Z'
      },
      'sheet-panel': {
        vb: '0 0 360 320',
        d: 'M22,6 C98,2.5 232,4.5 335,7 C350,8 355,18 356,34 C358.5,112 357.5,222 354,292 C352,308 343,314 326,315.5 C242,318 118,317 29,314 C12,313 5.5,303 4.5,286 C2,210 3.5,104 6,31 C7,15 12,7 22,6 Z'
      },
      'sheet-tall': {
        vb: '0 0 240 340',
        d: 'M21,6.5 C82,2.5 164,4 218,8 C231,9.5 235,20 236,36 C238,120 237,236 234,308 C233,324 224,333 209,334.5 C154,338 78,336.5 27,333.5 C12,332 5.5,322 4.5,305 C2,226 3.5,112 5.5,33 C6.5,17 12,8 21,6.5 Z'
      },
      'lozenge-full': {
        vb: '0 0 520 64',
        d: 'M17,5.2 C140,2.2 380,2.5 503,5.6 C512.5,6.8 516.5,15 516.8,32 C517,49 512.5,57.5 502.5,58.8 C382,61.8 142,61.6 17.5,58.6 C7.5,57.4 3.4,49 3.2,32 C3,15 7.5,6.5 17,5.2 Z'
      },
      'lozenge-wide': {
        vb: '0 0 260 76',
        d: 'M20,5.8 C82,2.4 178,2.6 240,6.2 C251.5,7.6 256.5,18 256.8,38 C257,58 251.5,68.8 239.5,70.2 C178,73.6 82,73.5 20.5,70 C8.5,68.6 3.5,58 3.2,38 C3,18 8.5,7.4 20,5.8 Z'
      },
      'lozenge-pill-0': {
        vb: '0 0 150 56',
        d: 'M17,5.5 C54,2.5 100,3 133,6 C143,7.2 147,16 147.2,28 C147.4,40 143,48.8 132.5,50.5 C98,53.2 52,52.8 18,50 C7.8,48.8 3.2,40 3,28 C2.8,16 7.4,7 17,5.5 Z'
      },
      'lozenge-pill-1': {
        vb: '0 0 150 56',
        d: 'M18,4.8 C58,3 102,2.2 134,5.5 C143.5,7 147.5,15.5 147,28.5 C146.5,41 142,49.5 132,50.8 C96,52.8 50,53.5 17,50.2 C7.2,48.8 2.8,39.5 3.2,27.5 C3.6,15.5 8,6.2 18,4.8 Z'
      },
      'lozenge-pill-2': {
        vb: '0 0 150 56',
        d: 'M16.5,6 C52,2.8 98,3.4 133.5,5.2 C143.2,6.5 147.2,15.8 147.2,28 C147.2,40.2 142.8,49.2 132.8,50.6 C99,53.5 54,52.5 17.5,50.4 C7.6,49 3,40.2 2.8,28 C2.6,15.8 7.2,7.4 16.5,6 Z'
      },
      'pebble-0': {
        vb: '0 0 100 100',
        d: 'M20,6 C42,3 66,3.5 81,7 C92,10 96,20 96.5,38 C97.2,58 95.8,78 91,87.5 C86.5,95 75,96.8 54,96.8 C34,96.8 17,95.2 10.5,87 C4.5,79 3.5,62 3.8,42 C4.2,22 6.5,11 20,6 Z'
      },
      'pebble-1': {
        vb: '0 0 100 100',
        d: 'M18,7.5 C38,3.2 64,2.8 83,6.5 C93.5,9 97,21 96.5,44 C96,65 94.5,82 88,90 C81.5,96.5 66,97.2 46,96.5 C26,95.8 13,94 7.5,85 C3,77 3.2,56 4.2,36 C5.2,17 9,10 18,7.5 Z'
      },
      'pebble-2': {
        vb: '0 0 100 100',
        d: 'M22,5.5 C46,3.5 68,4.2 82,8 C92.5,11 96.8,22 96.8,42 C96.8,64 95,80 89.5,88.5 C84,96 71,96.5 50,97 C29,97.5 15,94.5 9,86 C3.5,78 3,59 3.5,39 C4,19 8.5,8.5 22,5.5 Z'
      },
      'pebble-3': {
        vb: '0 0 100 100',
        d: 'M20,6.5 C44,2.5 66,4 80,6.8 C91.5,9.5 96.2,19 97,39 C97.5,60 95.2,79 90,88 C84.5,95.5 72,97.2 52,96.5 C31,95.8 15,95 9.5,86.5 C4,78 3.8,61 4,40 C4.2,20 7.5,9.5 20,6.5 Z'
      },
      'pebble-4': {
        vb: '0 0 100 100',
        d: 'M21,5.8 C43,3.2 65,3 82.5,7.2 C93,10.2 96.5,21 96.2,43 C96,64 94.8,81 88.5,89.2 C82.5,96.2 69,96.8 49,96.8 C28,96.8 14,94.2 8.5,85.5 C3.5,77.5 3.2,58 3.8,37 C4.4,18 8.5,8.5 21,5.8 Z'
      },
      'tile-wide-0': {
        vb: '0 0 120 84',
        d: 'M17,5 C46,2.5 78,3 103,5.8 C113.5,7.2 116.5,16 116.8,36 C117.2,55 115.5,70 108,76.5 C101,81.5 84,81.8 58,81.5 C34,81.2 16,80 9.5,73.5 C3.8,67 3.2,51 3.5,35 C3.8,17 7,7.2 17,5 Z'
      },
      'tile-wide-1': {
        vb: '0 0 120 84',
        d: 'M16,6 C48,3 80,2.4 104,5.5 C114,7 117,17 116.5,38 C116,58 114.5,72 106.5,77.5 C99,82 81,81.5 56,81.8 C32,82 14,79.5 8.5,72.5 C3.5,66 3.5,48 4,33 C4.5,16 7.5,7.8 16,6 Z'
      },
      'tile-wide-2': {
        vb: '0 0 120 84',
        d: 'M18,4.8 C49,3 79,3.5 103,6 C113.5,7.5 117,16.5 117,37 C117,57 115,71 107.5,77 C100,81.8 83,81.2 60,81.6 C35,82 16,79.8 9,73 C3.5,66.5 3,50 3.5,34 C4,16.5 7.5,6.8 18,4.8 Z'
      },
      'tile-wide-3': {
        vb: '0 0 120 84',
        d: 'M17,5.5 C46,2.5 80,3.2 102.5,5.2 C113.5,6.8 116.8,16 116.6,37 C116.4,57 114.8,71.5 107,77 C99.5,81.5 82,82 57,81.4 C33,80.8 15,80.2 9,73.2 C3.8,66.8 3.4,50.5 3.8,34.5 C4.2,17 7.2,7.5 17,5.5 Z'
      },
      'tile-wide-4': {
        vb: '0 0 120 84',
        d: 'M18,5.2 C47,2.8 77,2.6 103.5,5.8 C114,7.4 116.8,17 116.4,37.5 C116,57.5 114.6,71 106.8,76.8 C99,81.8 81,81.6 58,81.8 C34,82 15,79.6 8.8,72.8 C3.6,66.2 3.2,49.5 3.6,33.5 C4,16.2 7.5,7 18,5.2 Z'
      },
      'blob-tray': {
        vb: '0 0 520 260',
        d: 'M42,18 C148,4 374,6 476,18 C506,22 515,54 516,130 C517,204 504,238 470,246 C366,258 152,256 46,246 C14,242 5,204 4,132 C3,56 14,22 42,18 Z'
      },
      'bead-0': { vb: '0 0 28 28', d: 'M14.5,2.4 C21.2,2.2 25.8,6.8 25.6,13.8 C25.4,20.8 20.6,25.6 13.6,25.5 C6.8,25.4 2.4,20.5 2.5,13.6 C2.6,6.8 7.8,2.6 14.5,2.4 Z' },
      'bead-1': { vb: '0 0 28 28', d: 'M13.6,2.5 C20.6,2.8 25.7,7.6 25.5,14.5 C25.3,21.2 20.2,25.7 13.2,25.4 C6.5,25.1 2.2,20.1 2.6,13.2 C3,6.5 7.4,2.2 13.6,2.5 Z' },
      'bead-2': { vb: '0 0 28 28', d: 'M14.2,2.2 C21,2.5 25.5,7.2 25.7,14.2 C25.9,21 20.8,25.5 14,25.7 C7.2,25.9 2.5,20.8 2.3,14 C2.1,7.2 7.5,2 14.2,2.2 Z' },
      'bead-3': { vb: '0 0 28 28', d: 'M13.8,2.6 C20.8,2.2 25.6,7 25.4,13.8 C25.2,20.6 20.4,25.8 13.6,25.6 C6.8,25.4 2.3,20.4 2.5,13.6 C2.7,6.8 7.2,3 13.8,2.6 Z' },
      'bead-4': { vb: '0 0 28 28', d: 'M14.4,2.5 C21.1,2.7 25.8,7.4 25.5,14.3 C25.2,21.1 20.1,25.5 13.4,25.5 C6.7,25.5 2.4,20.3 2.4,13.5 C2.4,6.7 7.8,2.3 14.4,2.5 Z' }
    };

    function svgPair(shapeKey, preserve = 'none') {
      const s = PATHS[shapeKey] || PATHS['pebble-0'];
      return {
        under: `<svg class="riso-svg riso-svg--under" viewBox="${s.vb}" preserveAspectRatio="${preserve}" aria-hidden="true"><path d="${s.d}" /></svg>`,
        top: `<svg class="riso-svg riso-svg--top" viewBox="${s.vb}" preserveAspectRatio="${preserve}" aria-hidden="true">
          <path class="riso-fill-path" d="${s.d}" />
          <path class="riso-grain-path" d="${s.d}" />
          <path class="riso-stroke-path" d="${s.d}" />
        </svg>`
      };
    }

    function btn({ shape = 'pebble-0', cls = '', attrs = '', inner = '', tag = 'button', preserve = 'none' }) {
      const pair = svgPair(shape, preserve);
      const typeAttr = tag === 'button' ? 'type="button"' : '';
      return `<${tag} ${typeAttr} class="riso-btn ${cls}" ${attrs}>${pair.under}<span class="riso-face">${pair.top}<span class="riso-content">${inner}</span></span></${tag}>`;
    }

    function sheet({ shape = 'sheet-panel', cls = '', attrs = '', inner = '', rawInner = false }) {
      const pair = svgPair(shape, 'none');
      const body = rawInner ? inner : `<div class="riso-content">${inner}</div>`;
      return `<div class="riso-sheet ${cls}" ${attrs}>${pair.under}<div class="riso-face">${pair.top}${body}</div></div>`;
    }

    function bead(idx, cls = '') {
      const s = PATHS[`bead-${idx % 5}`];
      return `<span class="prog-bead ${cls}" aria-hidden="true"><svg viewBox="${s.vb}">
        <path class="bead-under" d="${s.d}" />
        <path class="bead-top" d="${s.d}" />
        <path class="bead-grain" d="${s.d}" />
        <path class="bead-stroke" d="${s.d}" />
      </svg></span>`;
    }

    function beatBead(idx) {
      const s = PATHS[`bead-${idx % 5}`];
      return `<span class="beat-bead" aria-hidden="true"><svg viewBox="${s.vb}">
        <path d="${s.d}" fill="var(--brand-riso)" transform="translate(2 2.4)" />
        <path d="${s.d}" fill="var(--brand)" />
        <path d="${s.d}" fill="url(#riso-grain-pat)" opacity="0.92" />
        <path d="${s.d}" fill="none" stroke="var(--ink-deep)" stroke-width="1.55" vector-effect="non-scaling-stroke" />
      </svg></span>`;
    }

    /* Wrap an existing button element's innerHTML in Risograph SVG layers in-place */
    function decorateBtn(node, shape = 'pebble-0', innerHtml = null) {
      if (!node) return;
      if (node.classList.contains('riso-btn') && innerHtml === null) return;
      const content = innerHtml !== null ? innerHtml : node.innerHTML;
      const pair = svgPair(shape, 'none');
      node.classList.add('riso-btn');
      node.innerHTML = `${pair.under}<span class="riso-face">${pair.top}<span class="riso-content">${content}</span></span>`;
    }

    /* Inject non-destructive Risograph SVG surface backdrop onto stage/compare cards */
    function decorateCardSurface(node, shape = 'sheet-wide') {
      if (!node || node.querySelector(':scope > .riso-stage-svg')) return;
      const s = PATHS[shape] || PATHS['sheet-wide'];
      node.classList.add('riso-card-surface');
      const underTpl = document.createElement('template');
      underTpl.innerHTML = `
        <svg class="riso-stage-svg riso-stage-svg--under" viewBox="${s.vb}" preserveAspectRatio="none" aria-hidden="true">
          <path d="${s.d}" />
        </svg>
        <svg class="riso-stage-svg riso-stage-svg--top" viewBox="${s.vb}" preserveAspectRatio="none" aria-hidden="true">
          <path class="riso-fill-path" d="${s.d}" />
          <path class="riso-grain-path" d="${s.d}" />
          <path class="riso-stroke-path" d="${s.d}" />
        </svg>`;
      node.prepend(underTpl.content);
    }

    function setBtnContent(node, innerHtml) {
      if (!node) return;
      const slot = node.querySelector(':scope > .riso-face > .riso-content');
      if (slot) slot.innerHTML = innerHtml;
      else node.innerHTML = innerHtml;
    }

    return { PATHS, svgPair, btn, sheet, bead, beatBead, decorateBtn, decorateCardSurface, setBtnContent };
  })();

  /* ========================================================================
     SHARED GRAIN DEFS, FJORD MIST GROUND & UNIFIED GAME RISO CHROME
     ======================================================================== */
  function injectGrainDefs() {
    if (document.getElementById('eskari-riso-defs')) return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'eskari-riso-defs';
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none;overflow:hidden;';
    svg.innerHTML = `
      <defs>
        <pattern id="riso-grain-pat" width="82" height="82" patternUnits="userSpaceOnUse">
          <image href="${TEXTURE_SOY_URL}" width="82" height="82" preserveAspectRatio="none" />
        </pattern>
        <pattern id="petrol-grain-pat" width="86" height="86" patternUnits="userSpaceOnUse">
          <rect width="86" height="86" fill="var(--brand)" />
          <image href="${TEXTURE_SOY_URL}" width="86" height="86" preserveAspectRatio="none" />
        </pattern>
      </defs>`;
    document.body.prepend(svg);
  }

  function injectGroundAtmosphere(target = document.body) {
    if (!target || target.querySelector(':scope > .ground-layer')) return;
    const div = document.createElement('div');
    div.className = 'ground-layer';
    div.setAttribute('aria-hidden', 'true');
    div.innerHTML = `
      <svg class="ground-corner-bl" viewBox="0 0 240 110" preserveAspectRatio="none">
        <path class="ground-slip-left" d="M-10,115 L-10,56 C44,44 106,52 162,74 C194,86 218,98 232,115 Z" />
        <path class="ground-slip-grain" d="M-10,115 L-10,56 C44,44 106,52 162,74 C194,86 218,98 232,115 Z" />
      </svg>
      <svg class="ground-corner-br" viewBox="0 0 380 210" preserveAspectRatio="none">
        <path class="ground-slip-back" d="M98,215 C146,164 218,110 296,74 C332,58 360,46 390,38 L390,215 Z" />
        <path class="ground-slip-grain" d="M98,215 C146,164 218,110 296,74 C332,58 360,46 390,38 L390,215 Z" />
        <path class="ground-slip-front" d="M138,215 C186,174 252,130 326,96 C352,84 374,76 390,70 L390,215 Z" />
        <path class="ground-slip-grain" d="M138,215 C186,174 252,130 326,96 C352,84 374,76 390,70 L390,215 Z" />
      </svg>`;
    target.prepend(div);
  }

  /* Upgrade in-game stage cards & static dock buttons to match Hub Risograph craft */
  function enhanceGameChrome() {
    if (document.body.dataset.surface !== 'game') return;

    document.querySelectorAll('.stage-card').forEach((card) => {
      RisoShapes.decorateCardSurface(card, 'sheet-wide');
    });

    document.querySelectorAll('.compare-card').forEach((card, idx) => {
      RisoShapes.decorateCardSurface(card, idx % 2 === 0 ? 'sheet-panel' : 'sheet-wide');
    });

    // Decorate gameplay dock action buttons with authentic hand-cut Riso SVG shells
    document.querySelectorAll('.answer-dock button').forEach((btn, idx) => {
      if (btn.classList.contains('riso-btn')) return;
      if (btn.classList.contains('num-btn')) return;
      if (btn.classList.contains('choice-tile')) return;
      if (btn.classList.contains('sym-btn')) {
        RisoShapes.decorateBtn(btn, `pebble-${idx % 5}`);
        return;
      }
      if (btn.classList.contains('btn-taputa')) {
        RisoShapes.decorateBtn(btn, 'lozenge-wide');
        return;
      }
      if (btn.matches('.btn-primary, .btn-brand, .btn-next, .btn-teacher, .btn-teacher-soft, .btn-secondary')) {
        RisoShapes.decorateBtn(btn, 'lozenge-wide');
      }
    });
  }

  function initAtmosphere() {
    injectGrainDefs();
    injectGroundAtmosphere(document.body);
    enhanceGameChrome();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAtmosphere, { once: true });
  } else {
    initAtmosphere();
  }

  /* ========================================================================
     ZERO-PII CONFIG PERSISTENCE (eskaripelit:v1:config)
     ======================================================================== */
  const CONFIG_KEY = 'eskaripelit:v1:config';
  const PLAYED_KEY = 'eskaripelit:v1:played';
  const PLAYED_TTL_MS = 20 * 60 * 1000;

  let memoryConfig = null;
  let memoryPlayed = null;

  function getCatalog() {
    return Array.isArray(window.ESKARI_GAMES) ? window.ESKARI_GAMES : [];
  }

  function getDomains() {
    return Array.isArray(window.ESKARI_DOMAINS) ? window.ESKARI_DOMAINS : [];
  }

  function cloneDefaultsForGame(game) {
    const out = {};
    const defs = game.defaults || {};
    for (const [k, v] of Object.entries(defs)) {
      out[k] = Array.isArray(v) ? v.slice() : v;
    }
    return out;
  }

  function makeDefaultConfig() {
    const games = {};
    const catalog = getCatalog();
    for (const g of catalog) {
      games[g.id] = cloneDefaultsForGame(g);
    }
    return {
      version: 1,
      playMode: 'player',
      kidLocked: false,
      hiddenIds: [],
      lastGameId: catalog[0] ? catalog[0].id : 'subitisaatio',
      games
    };
  }

  function clampGameConfig(game, raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const cfg = cloneDefaultsForGame(game);
    const groups = Array.isArray(game.groups) ? game.groups : [];

    for (const grp of groups) {
      if (grp.type === 'kuvat') {
        const allowed = new Set(grp.opts.map(o => o.id));
        if (Array.isArray(src[grp.key])) {
          const filtered = Array.from(new Set(src[grp.key].filter(v => allowed.has(v))));
          if (filtered.length > 0) cfg[grp.key] = filtered;
        }
      } else {
        const allowed = new Set(grp.opts.map(o => o.v));
        if (typeof src[grp.key] === 'string' && allowed.has(src[grp.key])) {
          cfg[grp.key] = src[grp.key];
        }
      }
    }

    for (const grp of groups) {
      if (grp.type === 'seg' && typeof grp.disabledWhen === 'function') {
        if (grp.disabledWhen(cfg, cfg[grp.key])) {
          cfg[grp.key] = grp.fallbackValue || game.defaults[grp.key];
        }
      }
      if (grp.type === 'kuvat') {
        if (!Array.isArray(cfg[grp.key]) || cfg[grp.key].length === 0) {
          cfg[grp.key] = game.defaults[grp.key].slice();
        }
      }
    }

    return cfg;
  }

  function validateConfig(raw) {
    const def = makeDefaultConfig();
    if (!raw || typeof raw !== 'object') return def;

    const catalog = getCatalog();
    const validIds = new Set(catalog.map(g => g.id));

    const playMode = raw.playMode === 'teacher' ? 'teacher' : 'player';
    const kidLocked = Boolean(raw.kidLocked);

    let hiddenIds = Array.isArray(raw.hiddenIds)
      ? Array.from(new Set(raw.hiddenIds.filter(id => validIds.has(id))))
      : [];
    if (catalog.length > 0 && hiddenIds.length >= catalog.length) {
      hiddenIds = hiddenIds.filter(id => id !== catalog[0].id);
      if (hiddenIds.length >= catalog.length) hiddenIds = [];
    }

    const lastGameId = validIds.has(raw.lastGameId) ? raw.lastGameId : def.lastGameId;

    const games = {};
    const rawGames = raw.games && typeof raw.games === 'object' ? raw.games : {};
    for (const g of catalog) {
      games[g.id] = clampGameConfig(g, rawGames[g.id]);
    }

    return {
      version: 1,
      playMode,
      kidLocked,
      hiddenIds,
      lastGameId,
      games
    };
  }

  function loadConfig() {
    let parsed = null;
    try {
      const str = window.localStorage.getItem(CONFIG_KEY);
      if (str) parsed = JSON.parse(str);
    } catch (_) {
      if (memoryConfig) return validateConfig(memoryConfig);
    }
    const validated = validateConfig(parsed || memoryConfig);
    memoryConfig = validated;
    return validated;
  }

  function saveConfig(cfg) {
    const validated = validateConfig(cfg);
    memoryConfig = validated;
    try {
      window.localStorage.setItem(CONFIG_KEY, JSON.stringify(validated));
    } catch (_) {}
    return validated;
  }

  function resetConfig() {
    return saveConfig(makeDefaultConfig());
  }

  function setLastGameId(gameId) {
    const cfg = loadConfig();
    if (getCatalog().some(g => g.id === gameId)) {
      cfg.lastGameId = gameId;
      saveConfig(cfg);
    }
  }

  function getGameConfig(gameId) {
    const cfg = loadConfig();
    const game = getCatalog().find(g => g.id === gameId);
    const base = cfg.games[gameId] ? { ...cfg.games[gameId] } : (game ? cloneDefaultsForGame(game) : {});
    if (game) {
      for (const grp of game.groups || []) {
        if (grp.type === 'kuvat' && typeof grp.forcedWhen === 'function') {
          const forced = grp.forcedWhen(base);
          if (forced) base[grp.key] = forced.slice();
        }
      }
    }
    // Locked Kid Mode ALWAYS launches in Pelaaja mode (never accidentally Taulu!)
    base.playMode = cfg.kidLocked ? 'player' : cfg.playMode;
    base.kidLocked = cfg.kidLocked;
    return base;
  }

  function getVisibleGames(cfg = loadConfig()) {
    const catalog = getCatalog();
    const hidden = new Set(cfg.hiddenIds || []);
    const vis = catalog.filter(g => !hidden.has(g.id));
    return vis.length ? vis : (catalog.length ? [catalog[0]] : []);
  }

  /* ========================================================================
     ZERO-PII SESSION PLAYED STAMPS (eskaripelit:v1:played)
     ======================================================================== */
  function makeEmptyPlayed() {
    return { playedIds: [], justPlayedId: null, stationCelebrated: false, updatedAt: Date.now() };
  }

  function loadPlayed() {
    let parsed = null;
    try {
      const str = window.sessionStorage.getItem(PLAYED_KEY);
      if (str) parsed = JSON.parse(str);
    } catch (_) {
      parsed = memoryPlayed;
    }
    if (!parsed || typeof parsed !== 'object') {
      const empty = makeEmptyPlayed();
      memoryPlayed = empty;
      return empty;
    }
    const updatedAt = Number(parsed.updatedAt) || 0;
    if (Date.now() - updatedAt > PLAYED_TTL_MS) {
      const empty = makeEmptyPlayed();
      savePlayed(empty);
      return empty;
    }
    const validIds = new Set(getCatalog().map(g => g.id));
    const playedIds = Array.isArray(parsed.playedIds)
      ? Array.from(new Set(parsed.playedIds.filter(id => validIds.has(id))))
      : [];
    const justPlayedId = validIds.has(parsed.justPlayedId) ? parsed.justPlayedId : null;
    const clean = {
      playedIds,
      justPlayedId,
      stationCelebrated: Boolean(parsed.stationCelebrated),
      updatedAt: updatedAt || Date.now()
    };
    memoryPlayed = clean;
    return clean;
  }

  function savePlayed(data) {
    const clean = {
      playedIds: Array.isArray(data.playedIds) ? Array.from(new Set(data.playedIds)) : [],
      justPlayedId: data.justPlayedId || null,
      stationCelebrated: Boolean(data.stationCelebrated),
      updatedAt: Date.now()
    };
    memoryPlayed = clean;
    try {
      window.sessionStorage.setItem(PLAYED_KEY, JSON.stringify(clean));
    } catch (_) {}
    return clean;
  }

  function markGamePlayed(gameId) {
    const cur = loadPlayed();
    if (!cur.playedIds.includes(gameId)) {
      cur.playedIds.push(gameId);
    }
    cur.justPlayedId = gameId;
    return savePlayed(cur);
  }

  function clearPlayed() {
    return savePlayed(makeEmptyPlayed());
  }

  function consumeJustPlayed() {
    const cur = loadPlayed();
    const id = cur.justPlayedId;
    if (id) {
      cur.justPlayedId = null;
      savePlayed(cur);
    }
    return id;
  }

  /* ========================================================================
     PWA SERVICE WORKER REGISTRATION & MOTION TOKENS
     ======================================================================== */
  function registerSW(swPath = './sw.js') {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register(swPath).catch(() => {});
      });
    }
  }

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function motionMs(name, el = document.documentElement) {
    const raw = getComputedStyle(el).getPropertyValue(name).trim();
    const n = parseFloat(raw);
    if (!Number.isFinite(n)) return 0;
    return /ms$/i.test(raw) ? n : n * 1000;
  }

  let tokenCache = null;
  function motionTokens() {
    if (tokenCache) return tokenCache;
    const cs = getComputedStyle(document.documentElement);
    const motion = parseFloat(cs.getPropertyValue('--motion'));
    const motionVal = Number.isFinite(motion) ? motion : 1;
    tokenCache = {
      fast: motionMs('--dur-fast') || 190,
      quick: motionMs('--dur-quick') || 280,
      settle: motionMs('--dur-settle') || 360,
      motion: motionVal,
      riseMd: 10 * motionVal,
      easeOut: cs.getPropertyValue('--ease-out').trim() || 'cubic-bezier(0.22, 1, 0.36, 1)',
      easeIn: cs.getPropertyValue('--ease-in').trim() || 'cubic-bezier(0.4, 0, 1, 1)'
    };
    return tokenCache;
  }
  if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', () => { tokenCache = null; });
  }

  /* ========================================================================
     FADE-THROUGH CONTENT SWAP (Turn Changes — Warm Picture-Book Pace)
     ======================================================================== */
  const swapStates = new WeakMap();

  function clearSwapNode(node) {
    if (!node) return;
    const prev = swapStates.get(node);
    if (!prev) return;
    swapStates.delete(node);
    clearTimeout(prev.timer);
    if (prev.ghostAnim) prev.ghostAnim.cancel();
    if (prev.ghost) prev.ghost.remove();
    if (prev.reveal) prev.reveal.cancel();
    node.style.removeProperty('opacity');
    node.style.removeProperty('pointer-events');
  }

  function clearSwap(target) {
    const nodes = (Array.isArray(target) ? target : [target]).filter(Boolean);
    for (const node of nodes) clearSwapNode(node);
  }

  function makeGhost(node) {
    if (!node.isConnected || node.getClientRects().length === 0) return null;
    const cs = getComputedStyle(node);
    const parsedOpacity = parseFloat(cs.opacity);
    const fromOpacity = Number.isFinite(parsedOpacity) ? parsedOpacity : 1;
    if (fromOpacity <= 0.01) return null;

    const ghost = node.cloneNode(true);
    ghost.removeAttribute('id');
    ghost.querySelectorAll('[id]').forEach((n) => {
      if (!n.closest('svg')) n.removeAttribute('id');
    });
    ghost.classList.add('swap-ghost');
    const stageCard = node.closest('.stage-card');
    if (stageCard) {
      if (stageCard.classList.contains('state-correct')) ghost.classList.add('from-correct');
      if (stageCard.classList.contains('state-retry')) ghost.classList.add('from-retry');
      if (stageCard.classList.contains('state-teacher-focus')) ghost.classList.add('from-teacher-focus');
    }
    ghost.setAttribute('aria-hidden', 'true');
    ghost.inert = true;
    Object.assign(ghost.style, {
      position: 'absolute',
      left: '0px',
      top: '0px',
      right: 'auto',
      bottom: 'auto',
      width: `${node.offsetWidth}px`,
      height: `${node.offsetHeight}px`,
      margin: '0',
      pointerEvents: 'none',
      transform: 'none',
      translate: 'none',
      filter: cs.filter
    });
    ghost.dataset.fromOpacity = String(fromOpacity);
    node.after(ghost);
    const nodeRect = node.getBoundingClientRect();
    const ghostRect = ghost.getBoundingClientRect();
    ghost.style.left = `${nodeRect.left - ghostRect.left}px`;
    ghost.style.top = `${nodeRect.top - ghostRect.top}px`;
    return ghost;
  }

  function beginSwap(target, { animate = true } = {}) {
    const nodes = (Array.isArray(target) ? target : [target]).filter(Boolean);
    const started = performance.now();
    const t = motionTokens();
    const entries = nodes.map((node) => {
      clearSwapNode(node);
      if (!animate) return { node, state: null };
      const ghost = makeGhost(node);
      if (!ghost) return { node, state: null };
      const parsedFrom = parseFloat(ghost.dataset.fromOpacity);
      const fromOpacity = Number.isFinite(parsedFrom) ? parsedFrom : 1;
      const ghostAnim = typeof ghost.animate === 'function'
        ? ghost.animate([{ opacity: fromOpacity }, { opacity: 0 }], {
            duration: t.fast,
            easing: t.easeIn,
            fill: 'forwards'
          })
        : null;
      node.style.opacity = '0';
      node.style.pointerEvents = 'none';
      const state = { ghost, ghostAnim, reveal: null, timer: 0, blocking: true };
      swapStates.set(node, state);
      if (ghostAnim) {
        ghostAnim.finished.then(() => {
          if (state.ghost) {
            state.ghost.remove();
            state.ghost = null;
          }
        }, () => {});
      }
      return { node, state };
    });

    let committed = false;
    return {
      commit() {
        if (committed) return;
        committed = true;
        const tk = motionTokens();
        for (const { node, state } of entries) {
          if (!state || swapStates.get(node) !== state) continue;
          const delay = Math.max(0, tk.fast - (performance.now() - started));
          const isHiddenNow = node.classList.contains('hidden') || node.getClientRects().length === 0;
          node.style.removeProperty('opacity');
          if (!isHiddenNow && typeof node.animate === 'function') {
            state.reveal = node.animate(
              [
                { opacity: 0, translate: `0 ${tk.riseMd}px` },
                { opacity: 1, translate: '0 0' }
              ],
              { duration: tk.quick, delay, easing: tk.easeOut, fill: 'backwards' }
            );
            state.reveal.finished.then(() => {
              if (swapStates.get(node) === state) swapStates.delete(node);
            }, () => {});
          }
          state.timer = setTimeout(() => {
            state.blocking = false;
            node.style.removeProperty('pointer-events');
            if (state.ghost) {
              state.ghost.remove();
              state.ghost = null;
            }
            if (!state.reveal && swapStates.get(node) === state) {
              swapStates.delete(node);
            }
          }, delay);
        }
      },
      cancel() {
        committed = true;
        for (const { node, state } of entries) {
          if (state && swapStates.get(node) === state) clearSwapNode(node);
        }
      }
    };
  }

  function swapContent(target, mutate, opts = {}) {
    const swap = beginSwap(target, opts);
    try {
      if (typeof mutate === 'function') mutate();
    } finally {
      swap.commit();
    }
  }

  function isSwapping(node) {
    const state = node ? swapStates.get(node) : null;
    return Boolean(state && state.blocking);
  }

  function markChosen(btn) {
    if (!btn) return;
    btn.classList.add('is-chosen');
    btn.disabled = true;
  }

  /* ========================================================================
     0ms POINTERDOWN FAST TAP
     ======================================================================== */
  function bindFastTap(node, handler, opts = {}) {
    if (!node) return;
    const guard = typeof opts.guard === 'function' ? opts.guard : null;
    const fireOnUp = opts.on === 'up';
    let lastTouchTime = 0;
    let pressTimer = 0;
    let activePointerId = null;
    let pressStart = 0;
    let detachRelease = null;

    const clearRelease = () => {
      if (detachRelease) {
        detachRelease();
        detachRelease = null;
      }
      activePointerId = null;
    };

    const scheduleUnpress = (delay) => {
      clearTimeout(pressTimer);
      if (delay <= 0) {
        node.classList.remove('pressed');
      } else {
        pressTimer = setTimeout(() => {
          pressTimer = 0;
          node.classList.remove('pressed');
        }, delay);
      }
    };

    const releasedInside = (ev) => {
      if (typeof ev.clientX !== 'number') return false;
      const rect = node.getBoundingClientRect();
      return ev.clientX >= rect.left - 4 && ev.clientX <= rect.right + 4
        && ev.clientY >= rect.top - 4 && ev.clientY <= rect.bottom + 4;
    };

    node.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button > 0) return;
      if (node.disabled || (guard && !guard())) return;
      const now = performance.now();
      lastTouchTime = now;
      pressStart = now;
      e.preventDefault();
      clearTimeout(pressTimer);
      clearRelease();
      activePointerId = e.pointerId;
      node.classList.add('pressed');

      const onMove = fireOnUp
        ? (ev) => {
            if (ev.pointerId !== activePointerId) return;
            node.classList.toggle('pressed', releasedInside(ev));
          }
        : null;
      const onRelease = (ev) => {
        if (ev.type !== 'blur' && ev.pointerId !== activePointerId) return;
        const releaseNow = performance.now();
        lastTouchTime = releaseNow;
        clearRelease();
        const inside = fireOnUp && ev.type === 'pointerup' && releasedInside(ev);
        scheduleUnpress(fireOnUp && !inside ? 0 : Math.max(0, 80 - (releaseNow - pressStart)));
        if (inside) {
          if (node.disabled || (guard && !guard())) return;
          handler(ev);
        }
      };
      if (onMove) window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerup', onRelease, { passive: true });
      window.addEventListener('pointercancel', onRelease, { passive: true });
      window.addEventListener('blur', onRelease, { passive: true });
      detachRelease = () => {
        if (onMove) window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onRelease);
        window.removeEventListener('pointercancel', onRelease);
        window.removeEventListener('blur', onRelease);
      };

      if (!fireOnUp) handler(e);
    });

    node.addEventListener('click', (e) => {
      if (activePointerId !== null || performance.now() - lastTouchTime < 450) return;
      if (node.disabled || (guard && !guard())) return;
      clearTimeout(pressTimer);
      node.classList.add('pressed');
      handler(e);
      scheduleUnpress(110);
    });
  }

  /* ========================================================================
     OPTION B MONOCHROME FJORD PETROL PROGRESS BEADS
     ======================================================================== */
  function renderProgressDots(container, { completed, total, openEnded = false }) {
    if (!container) return;
    if (openEnded || total <= 0) {
      container.classList.add('hidden');
      return;
    }

    container.classList.remove('hidden');
    container.classList.add('progress-beads');

    while (container.children.length < total) {
      const idx = container.children.length;
      const tpl = document.createElement('template');
      tpl.innerHTML = RisoShapes.bead(idx);
      container.appendChild(tpl.content.firstElementChild);
    }
    while (container.children.length > total) {
      container.lastElementChild.remove();
    }

    for (let i = 0; i < total; i++) {
      const bead = container.children[i];
      bead.classList.toggle('done', i < completed);
      bead.classList.toggle('current', i === completed);
    }
  }

  /* ========================================================================
     TOPBAR MUTED UTILITY PEBBLES & 100% NON-READER ICON-ONLY EXIT MODAL
     ======================================================================== */
  function decorateTopbarTool(btn, iconHtml, shape = 'pebble-1') {
    if (!btn) return;
    btn.classList.add('icon-pebble');
    RisoShapes.decorateBtn(btn, shape, iconHtml);
  }

  function wireExitModal({ triggerBtn, modal, onConfirm }) {
    if (!triggerBtn || !modal) return null;
    decorateTopbarTool(triggerBtn, ICON_HOME, 'pebble-3');
    triggerBtn.setAttribute('aria-label', 'Päävalikko');

    modal.innerHTML = RisoShapes.sheet({
      shape: 'sheet-panel',
      cls: 'exit-modal-sheet',
      attrs: 'tabindex="-1"',
      inner: `
        <div class="exit-modal-actions">
          ${RisoShapes.btn({
            shape: 'pebble-0',
            cls: 'exit-icon-btn is-continue',
            attrs: 'data-exit-act="cancel" aria-label="Jatka"',
            inner: ICON_PLAY
          })}
          ${RisoShapes.btn({
            shape: 'pebble-2',
            cls: 'exit-icon-btn is-home',
            attrs: 'data-exit-act="confirm" aria-label="Päävalikko"',
            inner: ICON_HOME
          })}
        </div>`
    });

    const modalCard = modal.querySelector('.exit-modal-sheet');
    const cancelBtn = modal.querySelector('[data-exit-act="cancel"]');
    const confirmBtn = modal.querySelector('[data-exit-act="confirm"]');

    let closeTimer = 0;
    let detachCloseEnd = null;
    let restoreFocusEl = null;

    const cleanupClose = () => {
      clearTimeout(closeTimer);
      closeTimer = 0;
      if (detachCloseEnd) {
        detachCloseEnd();
        detachCloseEnd = null;
      }
    };

    const focusables = [cancelBtn, confirmBtn].filter(Boolean);
    const onModalKeydown = (e) => {
      if (e.key !== 'Tab' || focusables.length === 0) return;
      if (modal.classList.contains('hidden') || modal.classList.contains('is-closing')) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || !modal.contains(active)) {
          e.preventDefault();
          last.focus({ preventScroll: true });
        }
      } else if (active === last || !modal.contains(active)) {
        e.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    const finishHide = () => {
      cleanupClose();
      window.removeEventListener('keydown', onModalKeydown);
      modal.classList.remove('is-closing');
      modal.classList.add('hidden');
      if (restoreFocusEl && typeof restoreFocusEl.focus === 'function' && restoreFocusEl.isConnected) {
        restoreFocusEl.focus({ preventScroll: true });
      }
      restoreFocusEl = null;
    };

    const open = () => {
      if (!modal.classList.contains('hidden') && !modal.classList.contains('is-closing')) return;
      cleanupClose();
      const active = document.activeElement;
      restoreFocusEl = active && active !== document.body ? active : null;
      modal.classList.remove('is-closing', 'hidden');
      window.addEventListener('keydown', onModalKeydown);
      if (restoreFocusEl && cancelBtn && typeof cancelBtn.focus === 'function') {
        cancelBtn.focus({ preventScroll: true });
      } else if (restoreFocusEl && modalCard) {
        modalCard.focus({ preventScroll: true });
      }
    };

    const close = (opts = {}) => {
      if (modal.classList.contains('hidden')) return;
      if (opts.immediate) {
        restoreFocusEl = null;
        finishHide();
        return;
      }
      if (modal.classList.contains('is-closing')) return;
      modal.classList.add('is-closing');

      const onEnd = (e) => {
        if (e.target !== modal) return;
        finishHide();
      };
      modal.addEventListener('animationend', onEnd);
      detachCloseEnd = () => modal.removeEventListener('animationend', onEnd);
      closeTimer = setTimeout(finishHide, motionMs('--dur-quick') + 80);
    };

    bindFastTap(triggerBtn, open);
    bindFastTap(cancelBtn, () => close(), { on: 'up' });
    bindFastTap(confirmBtn, () => {
      if (modal.classList.contains('is-closing')) return;
      close({ immediate: true });
      if (typeof onConfirm === 'function') {
        onConfirm();
      } else {
        window.location.assign(`${ROOT_BASE}index.html`);
      }
    }, { on: 'up' });

    modal.addEventListener('pointerdown', (e) => {
      if (e.target !== modal || !e.isPrimary || e.button > 0) return;
      e.preventDefault();
      close();
    });

    return { open, close };
  }

  /* ========================================================================
     UNIFIED T-REX ICON-ONLY END SCREEN (Auto Kaikki Kerran -> Free Play)
     ======================================================================== */
  function createEndScreen({ container, gameId, onReplay, compactMascot = false, hasGallery = false }) {
    if (!container) return { show: () => {}, hide: () => {} };

    const cardCls = hasGallery ? 'end-card end-gallery-card' : 'end-card';
    const mascotCls = compactMascot ? 'end-mascot end-mascot--compact' : 'end-mascot';
    const gallerySlot = hasGallery ? '<div id="gallery-grid" class="gallery-grid" role="list"></div>' : '';

    container.innerHTML = RisoShapes.sheet({
      shape: 'sheet-panel',
      cls: cardCls,
      inner: `
        <img class="${mascotCls}" src="${MASCOT_TREX_URL}" alt="" decoding="async" draggable="false" />
        ${gallerySlot}
        <div class="end-actions">
          ${RisoShapes.btn({
            shape: 'pebble-0',
            cls: 'end-icon-btn is-replay',
            attrs: 'data-end-act="replay" aria-label="Uudestaan"',
            inner: ICON_REPLAY
          })}
          ${RisoShapes.btn({
            shape: 'pebble-2',
            cls: 'end-icon-btn is-home',
            attrs: 'data-end-act="home" aria-label="Päävalikko"',
            inner: ICON_HOME
          })}
        </div>`
    });

    const btnReplay = container.querySelector('[data-end-act="replay"]');
    const btnHome = container.querySelector('[data-end-act="home"]');

    bindFastTap(btnReplay, () => {
      if (typeof onReplay === 'function') onReplay();
    });

    bindFastTap(btnHome, () => {
      window.location.assign(`${ROOT_BASE}index.html`);
    });

    function show() {
      const cfg = loadConfig();
      const visibleGames = getVisibleGames(cfg);
      const played = cfg.kidLocked ? markGamePlayed(gameId) : loadPlayed();
      const playedSet = new Set(played.playedIds);

      const allVisiblePlayed = visibleGames.length >= 2 && visibleGames.every(g => playedSet.has(g.id));
      // Locked Kid Mode with 2+ games defaults to Kaikki kerran until all are done, then unlocks Free Play
      const isEachOncePhase = cfg.kidLocked && visibleGames.length >= 2 && !allVisiblePlayed;
      const justFinishedStation = cfg.kidLocked && allVisiblePlayed && !played.stationCelebrated;

      if (isEachOncePhase) {
        btnReplay.classList.add('hidden');
        btnHome.classList.add('is-primary');
        btnHome.classList.remove('is-neutral');
      } else if (justFinishedStation) {
        // Station complete! Highlight ⌂ so child returns to see T-Rex celebrate & wake up Free Play
        btnReplay.classList.remove('hidden');
        btnHome.classList.add('is-primary');
        btnHome.classList.remove('is-neutral');
        btnReplay.classList.add('is-neutral');
        btnReplay.classList.remove('is-primary');
      } else {
        btnReplay.classList.remove('hidden');
        btnReplay.classList.add('is-primary');
        btnReplay.classList.remove('is-neutral');
        btnHome.classList.add('is-neutral');
        btnHome.classList.remove('is-primary');
      }

      container.classList.remove('hidden');
    }

    function hide() {
      container.classList.add('hidden');
    }

    function canReplay() {
      return !btnReplay.classList.contains('hidden');
    }

    return { show, hide, canReplay, galleryGrid: container.querySelector('#gallery-grid') };
  }

  /* ========================================================================
     CONSOLIDATED ESKARIPELIT HUB (Teacher Default + Morphing Blob Setup + Kid Mode)
     ======================================================================== */
  function renderWordmarkSvg() {
    return `<svg class="hub-wordmark-svg" viewBox="0 0 388 156" role="img" aria-label="ESKARIPELIT">
      <text x="6" y="68" text-anchor="start" fill="var(--wordmark-shadow)" transform="translate(4.5 5)">ESKARI-</text>
      <text x="6" y="68" text-anchor="start" fill="url(#petrol-grain-pat)" stroke="var(--wordmark-stroke)" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke fill">ESKARI-</text>
      <text x="6" y="140" text-anchor="start" fill="var(--wordmark-shadow)" transform="translate(4.5 5)">PELIT</text>
      <text x="6" y="140" text-anchor="start" fill="url(#petrol-grain-pat)" stroke="var(--wordmark-stroke)" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke fill">PELIT</text>
    </svg>`;
  }

  function initHub() {
    const screenRoot = document.getElementById('hub-root');
    const overlayRoot = document.getElementById('asetukset-root');
    if (!screenRoot || !overlayRoot) return;

    // Hub mode when unlocked: 'teacher' (Opettaja default), 'taulu' (Taulu), 'kid-prep' (Lapsi prep)
    let hubMode = loadConfig().playMode === 'teacher' ? 'taulu' : 'teacher';
    let openSetupGameId = null;
    let isMorphing = false;
    let initialEntranceDone = false;

    const HOLD_DURATION_MS = 480;

    function goToGame(gameId) {
      setLastGameId(gameId);
      window.location.assign(`./games/${gameId}/index.html`);
    }

    /* Mount ONE persistent zero-flicker setup overlay shell */
    overlayRoot.innerHTML = `
      <div id="blob-setup-overlay" class="setup-overlay hidden" role="dialog" aria-modal="true" aria-label="Pelin asetukset">
        <div class="setup-backdrop" data-setup-backdrop="1"></div>
        ${RisoShapes.sheet({
          shape: 'sheet-panel',
          cls: 'setup-sheet',
          attrs: 'id="blob-setup-sheet" tabindex="-1"',
          inner: `
            <div class="setup-head">
              <div class="setup-title-wrap">
                <div id="setup-thumb" class="setup-thumb" aria-hidden="true"></div>
                <h2 id="setup-title" class="setup-title"></h2>
                <span id="setup-mode-tag" class="setup-mode-tag hidden">Taulu</span>
              </div>
              ${RisoShapes.btn({
                shape: 'pebble-3',
                cls: 'setup-close-btn',
                attrs: 'id="btn-setup-close" aria-label="Sulje"',
                inner: ICON_CLOSE
              })}
            </div>
            <div id="setup-groups" class="setup-groups"></div>
            <div class="setup-footer">
              ${RisoShapes.btn({
                shape: 'lozenge-full',
                cls: 'setup-launch-btn',
                attrs: 'id="btn-setup-primary"',
                inner: `${ICON_PLAY}<span>Aloita</span>`
              })}
            </div>`
        })}
      </div>`;

    const setupOverlay = document.getElementById('blob-setup-overlay');
    const setupBackdrop = setupOverlay.querySelector('.setup-backdrop');
    const setupSheet = document.getElementById('blob-setup-sheet');
    const setupThumb = document.getElementById('setup-thumb');
    const setupTitle = document.getElementById('setup-title');
    const setupModeTag = document.getElementById('setup-mode-tag');
    const setupGroups = document.getElementById('setup-groups');
    const btnSetupClose = document.getElementById('btn-setup-close');
    const btnSetupPrimary = document.getElementById('btn-setup-primary');

    /* Build option rows for a single game cleanly (zero modal rebuild) */
    function renderSetupGroups(gameId) {
      const cfg = loadConfig();
      const game = getCatalog().find(g => g.id === gameId);
      if (!game) return;
      const selCfg = cfg.games[game.id] || {};

      const html = (game.groups || []).map((grp) => {
        if (typeof grp.visibleWhen === 'function' && !grp.visibleWhen(selCfg)) {
          return '';
        }

        if (grp.type === 'kuvat') {
          const forced = typeof grp.forcedWhen === 'function' ? grp.forcedWhen(selCfg) : null;
          const activeSet = new Set(forced || selCfg[grp.key] || []);
          const colsCls = grp.cols === 4 ? 'kuvat-grid kuvat-grid--4' : 'kuvat-grid kuvat-grid--5';
          const tiles = grp.opts.map((opt, idx) => {
            const lockedOut = typeof grp.disabledWhen === 'function' && grp.disabledWhen(selCfg, opt.id);
            const on = activeSet.has(opt.id);
            const disabledAttr = lockedOut ? 'disabled' : '';
            return RisoShapes.btn({
              shape: `tile-wide-${idx % 5}`,
              cls: `kuva-tile ${on ? 'is-active' : ''} ${lockedOut ? 'is-locked' : ''}`,
              attrs: `data-opt-act="toggle-kuva" data-game="${game.id}" data-key="${grp.key}" data-val="${opt.id}" ${disabledAttr} aria-pressed="${on}"`,
              inner: `${on ? '<span class="kuva-check" aria-hidden="true">✓</span>' : ''}${FORMAT_ICONS[opt.id] || ''}<span>${opt.label}</span>`
            });
          }).join('');
          return `<div class="setup-group"><div class="setup-group-label">${grp.label}</div><div class="${colsCls}">${tiles}</div></div>`;
        }

        const pills = grp.opts.map((opt, idx) => {
          const isDisabled = typeof grp.disabledWhen === 'function' && grp.disabledWhen(selCfg, opt.v);
          const isActive = !isDisabled && selCfg[grp.key] === opt.v;
          const ariaLbl = opt.ariaLabel ? `aria-label="${opt.ariaLabel}"` : '';
          return RisoShapes.btn({
            shape: `lozenge-pill-${idx % 3}`,
            cls: `seg-pill ${isActive ? 'is-active' : ''}`,
            attrs: `data-opt-act="set-opt" data-game="${game.id}" data-key="${grp.key}" data-val="${opt.v}" ${isDisabled ? 'disabled' : ''} aria-pressed="${isActive}" ${ariaLbl}`,
            inner: opt.l
          });
        }).join('');
        return `<div class="setup-group"><div class="setup-group-label">${grp.label}</div><div class="seg-row">${pills}</div></div>`;
      }).join('');

      setupGroups.innerHTML = html;
      wireSetupGroupButtons();
    }

    /* Patch option states in-place on click — zero flicker, zero outer sheet rebuild */
    function wireSetupGroupButtons() {
      setupGroups.querySelectorAll('[data-opt-act="set-opt"]').forEach((btn) => {
        bindFastTap(btn, () => {
          if (btn.disabled) return;
          const cfg = loadConfig();
          const gid = btn.dataset.game;
          const key = btn.dataset.key;
          const val = btn.dataset.val;
          if (!cfg.games[gid]) cfg.games[gid] = {};
          cfg.games[gid][key] = val;
          saveConfig(cfg);
          renderSetupGroups(gid);
        });
      });

      setupGroups.querySelectorAll('[data-opt-act="toggle-kuva"]').forEach((btn) => {
        bindFastTap(btn, () => {
          if (btn.disabled) return;
          const cfg = loadConfig();
          const gid = btn.dataset.game;
          const key = btn.dataset.key;
          const val = btn.dataset.val;
          const cur = Array.isArray(cfg.games[gid][key]) ? cfg.games[gid][key].slice() : [];
          const idx = cur.indexOf(val);
          if (idx >= 0) {
            if (cur.length > 1) cur.splice(idx, 1);
          } else {
            cur.push(val);
          }
          cfg.games[gid][key] = cur;
          saveConfig(cfg);
          renderSetupGroups(gid);
        });
      });
    }

    function openBlobSetup(gameId) {
      if (isMorphing) return;
      const game = getCatalog().find(g => g.id === gameId);
      if (!game) return;
      openSetupGameId = gameId;
      setLastGameId(gameId);

      const isTaulu = hubMode === 'taulu';
      const isKidPrep = hubMode === 'kid-prep';

      setupThumb.style.background = game.bgVar;
      setupThumb.innerHTML = window.EskariHubIcons.render(game.id);
      setupTitle.textContent = game.title;
      setupModeTag.classList.toggle('hidden', !isTaulu);

      btnSetupPrimary.classList.toggle('is-taulu', isTaulu);
      btnSetupPrimary.classList.toggle('is-ok', isKidPrep);
      RisoShapes.setBtnContent(
        btnSetupPrimary,
        isKidPrep ? `${ICON_CHECK}<span>OK</span>` : `${ICON_PLAY}<span>Aloita</span>`
      );

      renderSetupGroups(gameId);

      const tray = screenRoot.querySelector('.hub-tray');
      const fromRect = tray ? tray.getBoundingClientRect() : null;

      setupOverlay.classList.remove('hidden');
      if (tray) tray.classList.add('is-morphed-open');

      const tk = motionTokens();
      if (fromRect && tk.motion > 0 && typeof setupSheet.animate === 'function') {
        isMorphing = true;
        const toRect = setupSheet.getBoundingClientRect();
        const fromCx = fromRect.left + fromRect.width / 2;
        const fromCy = fromRect.top + fromRect.height / 2;
        const toCx = toRect.left + toRect.width / 2;
        const toCy = toRect.top + toRect.height / 2;
        const dx = fromCx - toCx;
        const dy = fromCy - toCy;
        const sx = Math.max(0.45, Math.min(1.15, fromRect.width / Math.max(1, toRect.width)));
        const sy = Math.max(0.32, Math.min(1.05, fromRect.height / Math.max(1, toRect.height)));

        setupBackdrop.animate(
          [{ opacity: 0 }, { opacity: 1 }],
          { duration: tk.quick, easing: tk.easeOut, fill: 'both' }
        );

        const anim = setupSheet.animate(
          [
            { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`, opacity: 0.45 },
            { transform: 'translate3d(0, 0, 0) scale(1, 1)', opacity: 1 }
          ],
          { duration: tk.settle, easing: tk.easeOut, fill: 'both' }
        );
        anim.finished.then(() => { isMorphing = false; }, () => { isMorphing = false; });
      }
    }

    function closeBlobSetup({ immediate = false } = {}) {
      if (!openSetupGameId && setupOverlay.classList.contains('hidden')) return;
      const tray = screenRoot.querySelector('.hub-tray');
      openSetupGameId = null;

      const tk = motionTokens();
      if (immediate || !tray || tk.motion === 0 || typeof setupSheet.animate !== 'function') {
        if (tray) tray.classList.remove('is-morphed-open');
        setupOverlay.classList.add('hidden');
        isMorphing = false;
        return;
      }

      isMorphing = true;
      const fromRect = setupSheet.getBoundingClientRect();
      const toRect = tray.getBoundingClientRect();
      const dx = (toRect.left + toRect.width / 2) - (fromRect.left + fromRect.width / 2);
      const dy = (toRect.top + toRect.height / 2) - (fromRect.top + fromRect.height / 2);
      const sx = Math.max(0.45, Math.min(1.15, toRect.width / Math.max(1, fromRect.width)));
      const sy = Math.max(0.32, Math.min(1.05, toRect.height / Math.max(1, fromRect.height)));

      tray.classList.remove('is-morphed-open');

      setupBackdrop.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        { duration: tk.fast, easing: tk.easeIn, fill: 'forwards' }
      );

      const anim = setupSheet.animate(
        [
          { transform: 'translate3d(0, 0, 0) scale(1, 1)', opacity: 1 },
          { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`, opacity: 0 }
        ],
        { duration: tk.quick, easing: tk.easeIn, fill: 'forwards' }
      );
      anim.finished.then(() => {
        setupOverlay.classList.add('hidden');
        anim.cancel();
        isMorphing = false;
      }, () => {
        setupOverlay.classList.add('hidden');
        isMorphing = false;
      });
    }

    bindFastTap(btnSetupClose, () => closeBlobSetup());
    bindFastTap(btnSetupPrimary, () => {
      if (!openSetupGameId) return;
      if (hubMode === 'kid-prep') {
        closeBlobSetup();
      } else {
        goToGame(openSetupGameId);
      }
    });
    setupBackdrop.addEventListener('pointerdown', (e) => {
      if (e.isPrimary && e.button === 0) {
        e.preventDefault();
        closeBlobSetup();
      }
    });

    function renderHubView({ animateEntrance = false, justPlayedId = null, stationCompleteHop = false } = {}) {
      const cfg = loadConfig();
      const played = loadPlayed();
      const catalog = getCatalog();
      const hiddenSet = new Set(cfg.hiddenIds);
      const visibleGames = getVisibleGames(cfg);
      const playedSet = new Set(played.playedIds);

      const isLocked = cfg.kidLocked;
      const isKidPrep = !isLocked && hubMode === 'kid-prep';
      const isTaulu = !isLocked && hubMode === 'taulu';

      // In Locked Kid Mode show only included games; in Teacher / Taulu / Kid-Prep show all games
      const shownGames = isLocked ? visibleGames : catalog;

      // Auto Kaikki kerran -> Free Play in Locked Kid Mode (keeps quiet Sage ✓ visible after wake!)
      const allVisiblePlayed = visibleGames.length >= 2 && visibleGames.every(g => playedSet.has(g.id));
      const enforceEachOnce = isLocked && visibleGames.length >= 2 && !allVisiblePlayed;

      // Group shown games by domain (preserving domain order)
      const domainOrder = getDomains().map(d => d.id);
      const domainGroups = [];
      for (const domId of domainOrder) {
        const list = shownGames.filter(g => g.domain === domId);
        if (list.length > 0) domainGroups.push({ domain: domId, games: list });
      }
      const knownDom = new Set(domainOrder);
      const extraGames = shownGames.filter(g => !knownDom.has(g.domain));
      if (extraGames.length > 0) domainGroups.push({ domain: 'other', games: extraGames });

      const totalShown = shownGames.length;
      const isSmallCurated = totalShown <= 5;
      const isMultiDomain = domainGroups.length > 1;
      const layoutMode = isSmallCurated
        ? 'curated'
        : (isMultiDomain ? 'grouped' : 'single-large');

      let landRows = 1;
      if (!isSmallCurated) {
        landRows = isMultiDomain
          ? domainGroups.reduce((sum, grp) => sum + Math.ceil(grp.games.length / 6), 0)
          : Math.ceil(totalShown / 6);
      }

      let pebbleIdx = 0;
      const renderPebble = (g) => {
        const idx = pebbleIdx++;
        const isIncluded = !hiddenSet.has(g.id);
        const isPlayed = (isLocked || isKidPrep) && playedSet.has(g.id);
        const isJustPlayed = isLocked && justPlayedId === g.id && isPlayed;
        const isRested = enforceEachOnce && isPlayed;
        const enterCls = animateEntrance ? ' is-entering' : '';
        const restedCls = isRested ? ' is-rested' : '';
        const excludedCls = isKidPrep && !isIncluded ? ' is-excluded' : '';
        const stampCls = isJustPlayed ? ' is-stamp-in' : '';

        let cornerHtml = '';
        if (isKidPrep) {
          const disableOff = isIncluded && visibleGames.length <= 1;
          cornerHtml = `<span class="kid-toggle-badge ${isIncluded ? 'is-on' : ''}${disableOff ? ' is-locked-on' : ''}" data-hub-toggle="${g.id}" role="checkbox" aria-checked="${isIncluded}" aria-label="${g.title}: ${isIncluded ? 'mukana' : 'piilotettu'}">${isIncluded ? ICON_CHECK : ''}</span>`;
        } else if (isPlayed) {
          cornerHtml = `<span class="played-stamp${stampCls}" aria-hidden="true">${ICON_CHECK}</span>`;
        }

        const staggerStyle = animateEntrance ? `style="--stagger-i:${idx}"` : '';
        const ariaState = isKidPrep
          ? (isIncluded ? ' (mukana)' : ' (piilotettu)')
          : (isPlayed ? ' (pelattu)' : '');

        return RisoShapes.btn({
          shape: `pebble-${idx % 5}`,
          cls: `hub-stamp tint-${g.tint}${enterCls}${restedCls}${excludedCls}`,
          attrs: `data-hub-act="pebble" data-game="${g.id}" ${staggerStyle} aria-label="${g.title}${ariaState}" title="${g.title}"`,
          inner: `<div class="hub-stamp-art" aria-hidden="true">${window.EskariHubIcons.render(g.id)}</div>${cornerHtml}`
        });
      };

      let gridHtml = '';
      if (isSmallCurated) {
        gridHtml = domainGroups.map((grp, gIdx) => {
          const items = grp.games.map(renderPebble).join('');
          const sep = gIdx > 0 ? '<span class="hub-domain-spacer" aria-hidden="true"></span>' : '';
          return `${sep}<div class="hub-domain-inline" data-domain="${grp.domain}" data-count="${grp.games.length}">${items}</div>`;
        }).join('');
      } else {
        gridHtml = domainGroups.map((grp) => {
          const items = grp.games.map(renderPebble).join('');
          return `<div class="hub-domain-block" data-domain="${grp.domain}" data-count="${grp.games.length}">${items}</div>`;
        }).join('');
      }

      // Top-right corner: Icon-only 3-mode bar when unlocked, OR quiet hold-to-unlock 🔒 when locked
      let topRightHtml = '';
      if (isLocked) {
        const holdRingHtml = `<svg class="lock-hold-ring" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="24" /></svg>`;
        topRightHtml = RisoShapes.btn({
          shape: 'pebble-2',
          cls: 'hub-lock-btn',
          attrs: 'id="btn-hub-lock" aria-label="Avaa opettajatila (pidä pohjassa)" title="Pidä pohjassa avataksesi"',
          inner: `${ICON_LOCK}${holdRingHtml}`
        });
      } else {
        topRightHtml = `
          <div class="hub-mode-bar" role="group" aria-label="Tila">
            ${RisoShapes.btn({
              shape: 'pebble-0',
              cls: `hub-mode-ico ${hubMode === 'teacher' ? 'is-active-teacher' : ''}`,
              attrs: `data-mode-btn="teacher" aria-pressed="${hubMode === 'teacher'}" aria-label="Opettaja" title="Opettaja"`,
              inner: ICON_TEACHER
            })}
            ${RisoShapes.btn({
              shape: 'pebble-1',
              cls: `hub-mode-ico ${hubMode === 'taulu' ? 'is-active-taulu' : ''}`,
              attrs: `data-mode-btn="taulu" aria-pressed="${hubMode === 'taulu'}" aria-label="Taulu" title="Taulu"`,
              inner: ICON_TAULU
            })}
            ${RisoShapes.btn({
              shape: 'pebble-3',
              cls: `hub-mode-ico ${hubMode === 'kid-prep' ? 'is-active-kid' : ''}`,
              attrs: `data-mode-btn="kid-prep" aria-pressed="${hubMode === 'kid-prep'}" aria-label="Lapsitila" title="Lapsitila"`,
              inner: ICON_KID
            })}
          </div>`;
      }

      // Inside the bottom of the faint blob: Valmis (+ Nollaa ✓ only when stamps exist) during Kid Prep
      let trayActionsHtml = '';
      if (isKidPrep) {
        const hasStamps = played.playedIds.length > 0;
        const resetStampsHtml = hasStamps
          ? RisoShapes.btn({
              shape: 'lozenge-pill-0',
              cls: 'hub-nollaa-btn',
              attrs: 'id="btn-hub-nollaa" aria-label="Nollaa pelatut leimat"',
              inner: 'Nollaa ✓'
            })
          : '';
        trayActionsHtml = `
          <div class="hub-tray-actions">
            ${resetStampsHtml}
            ${RisoShapes.btn({
              shape: 'lozenge-wide',
              cls: 'hub-valmis-btn',
              attrs: 'id="btn-hub-valmis"',
              inner: `${ICON_CHECK}<span>Valmis</span>`
            })}
          </div>`;
      }

      const mascotStageCls = stationCompleteHop ? 'masthead-mascot-stage is-station-hop' : 'masthead-mascot-stage';
      const trayCls = `hub-tray${isKidPrep ? ' is-kid-prep' : ''}${isTaulu ? ' is-taulu' : ''}${openSetupGameId ? ' is-morphed-open' : ''}`;
      const blobPath = RisoShapes.PATHS['blob-tray'];

      screenRoot.innerHTML = `
        <main class="screen hub-screen${isTaulu ? ' is-taulu-mode' : ''}${isLocked ? ' is-kid-locked' : ''}">
          <div class="hub-top-corner">${topRightHtml}</div>

          <div class="hub-inner" data-layout="${layoutMode}" data-rows="${Math.min(landRows, 2)}" data-count="${totalShown}">
            <header class="hub-masthead">
              <div class="${mascotStageCls}">
                <svg class="masthead-puddle" viewBox="0 0 240 200" aria-hidden="true">
                  <path d="M26,124 C18,86 48,46 102,38 C158,30 214,62 220,112 C226,158 184,186 120,186 C62,186 33,158 26,124 Z" fill="var(--mist-puddle-back)" transform="translate(7 7)" />
                  <path d="M22,122 C16,82 48,42 106,36 C164,30 214,66 218,116 C222,162 180,184 116,184 C58,184 28,158 22,122 Z" fill="var(--mist-puddle-front)" style="mix-blend-mode:multiply" />
                  <path d="M22,122 C16,82 48,42 106,36 C164,30 214,66 218,116 C222,162 180,184 116,184 C58,184 28,158 22,122 Z" fill="url(#riso-grain-pat)" opacity="0.72" />
                </svg>
                <img class="masthead-mascot-img" src="${MASCOT_TREX_URL}" alt="Eskaripelit" decoding="async" draggable="false" />
              </div>
              <div class="hub-wordmark-wrap">${renderWordmarkSvg()}</div>
            </header>

            <section class="${trayCls}" aria-label="Pelivalikko">
              <svg class="hub-blob-svg" viewBox="${blobPath.vb}" preserveAspectRatio="none" aria-hidden="true">
                <path class="hub-blob-fill" d="${blobPath.d}" />
                <path class="hub-blob-grain" d="${blobPath.d}" />
              </svg>
              <nav class="hub-grid" data-layout="${layoutMode}" data-count="${totalShown}" data-domains="${domainGroups.length}" aria-label="Valitse peli">
                ${gridHtml}
              </nav>
              ${trayActionsHtml}
            </section>
          </div>
        </main>`;

      if (isLocked) {
        wireLockHold(document.getElementById('btn-hub-lock'));
      } else {
        wireModeBar();
      }
      if (isKidPrep) {
        wireKidPrepControls();
      }
      wireHubPebbles({ isLocked, isKidPrep, enforceEachOnce, playedSet });
    }

    function wireModeBar() {
      screenRoot.querySelectorAll('[data-mode-btn]').forEach((btn) => {
        bindFastTap(btn, () => {
          const next = btn.dataset.modeBtn;
          if (next === hubMode) return;
          closeBlobSetup({ immediate: true });
          hubMode = next;
          const cfg = loadConfig();
          if (next === 'taulu') {
            cfg.playMode = 'teacher';
            saveConfig(cfg);
          } else if (next === 'teacher') {
            cfg.playMode = 'player';
            saveConfig(cfg);
          }
          renderHubView();
        });
      });
    }

    function wireKidPrepControls() {
      const valmisBtn = document.getElementById('btn-hub-valmis');
      if (valmisBtn) {
        bindFastTap(valmisBtn, () => {
          closeBlobSetup({ immediate: true });
          const cfg = loadConfig();
          cfg.kidLocked = true;
          saveConfig(cfg);
          renderHubView();
        });
      }

      const nollaaBtn = document.getElementById('btn-hub-nollaa');
      if (nollaaBtn) {
        bindFastTap(nollaaBtn, () => {
          clearPlayed();
          renderHubView();
        });
      }

      // Corner toggle badges on each pebble (stopPropagation so body click doesn't open setup)
      screenRoot.querySelectorAll('[data-hub-toggle]').forEach((badge) => {
        badge.addEventListener('pointerdown', (e) => {
          if (!e.isPrimary || e.button > 0) return;
          e.preventDefault();
          e.stopPropagation();
          const gid = badge.dataset.hubToggle;
          const cfg = loadConfig();
          const set = new Set(cfg.hiddenIds);
          if (set.has(gid)) {
            set.delete(gid);
          } else if (getVisibleGames(cfg).length > 1) {
            set.add(gid);
          } else {
            return;
          }
          cfg.hiddenIds = Array.from(set);
          saveConfig(cfg);
          renderHubView();
        });
      });
    }

    function wireLockHold(lockBtn) {
      if (!lockBtn) return;
      let holdTimer = 0;
      let activeId = null;
      let detach = null;

      const cancelHold = () => {
        if (holdTimer) {
          clearTimeout(holdTimer);
          holdTimer = 0;
        }
        if (detach) {
          detach();
          detach = null;
        }
        activeId = null;
        lockBtn.classList.remove('is-holding', 'pressed');
      };

      const unlockToKidPrep = () => {
        cancelHold();
        const cfg = loadConfig();
        cfg.kidLocked = false;
        saveConfig(cfg);
        hubMode = 'kid-prep';
        renderHubView();
      };

      const insideLock = (ev) => {
        const r = lockBtn.getBoundingClientRect();
        return ev.clientX >= r.left - 12 && ev.clientX <= r.right + 12
          && ev.clientY >= r.top - 12 && ev.clientY <= r.bottom + 12;
      };

      lockBtn.addEventListener('pointerdown', (e) => {
        if (!e.isPrimary || e.button > 0) return;
        e.preventDefault();
        cancelHold();
        activeId = e.pointerId;
        lockBtn.classList.add('pressed', 'is-holding');

        const onMove = (ev) => {
          if (ev.pointerId !== activeId) return;
          if (!insideLock(ev)) cancelHold();
        };
        const onEnd = (ev) => {
          if (ev.type !== 'blur' && ev.pointerId !== activeId) return;
          cancelHold();
        };

        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('pointerup', onEnd, { passive: true });
        window.addEventListener('pointercancel', onEnd, { passive: true });
        window.addEventListener('blur', onEnd, { passive: true });
        detach = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onEnd);
          window.removeEventListener('pointercancel', onEnd);
          window.removeEventListener('blur', onEnd);
        };

        holdTimer = setTimeout(unlockToKidPrep, HOLD_DURATION_MS);
      });

      lockBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          unlockToKidPrep();
        }
      });
    }

    function wireHubPebbles({ isLocked, isKidPrep, enforceEachOnce, playedSet }) {
      screenRoot.querySelectorAll('[data-hub-act="pebble"]').forEach((btn) => {
        const gameId = btn.dataset.game;
        bindFastTap(btn, (e) => {
          if (e && e.target && e.target.closest('[data-hub-toggle]')) return;
          if (isLocked) {
            if (enforceEachOnce && playedSet.has(gameId)) {
              btn.classList.remove('is-wiggle');
              void btn.offsetWidth;
              btn.classList.add('is-wiggle');
              return;
            }
            goToGame(gameId);
          } else {
            openBlobSetup(gameId);
          }
        });
      });
    }

    function bootHubState({ fromBfcache = false } = {}) {
      if (fromBfcache && openSetupGameId) {
        closeBlobSetup({ immediate: true });
      }
      const cfg = loadConfig();
      if (!cfg.kidLocked) {
        hubMode = cfg.playMode === 'teacher' ? 'taulu' : 'teacher';
      }
      const visibleGames = getVisibleGames(cfg);
      const visibleIds = visibleGames.map(g => g.id);
      const justPlayedId = consumeJustPlayed();
      const played = loadPlayed();
      const playedSet = new Set(played.playedIds);

      // Station complete celebration: once all visible games in Kid Mode are played, celebrate & wake Free Play (keeping quiet ✓ stamps!)
      const allVisiblePlayed = cfg.kidLocked && visibleIds.length >= 2 && visibleIds.every(id => playedSet.has(id));
      let stationCompleteHop = false;
      if (allVisiblePlayed && !played.stationCelebrated) {
        stationCompleteHop = true;
        played.stationCelebrated = true;
        savePlayed(played);
      }

      const shouldAnimate = !initialEntranceDone && !fromBfcache;
      initialEntranceDone = true;
      renderHubView({ animateEntrance: shouldAnimate, justPlayedId, stationCompleteHop });
    }

    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        bootHubState({ fromBfcache: true });
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && openSetupGameId) {
        e.preventDefault();
        closeBlobSetup();
      }
    });

    bootHubState({ fromBfcache: false });
  }

  return {
    ROOT_BASE,
    MASCOT_TREX_URL,
    ICON_HOME,
    ICON_CLOSE,
    ICON_TEACHER,
    ICON_TAULU,
    ICON_KID,
    ICON_LOCK,
    ICON_EYE,
    ICON_ARROW_RIGHT,
    ICON_CHECK,
    ICON_PLAY,
    ICON_REPLAY,
    ICON_DRUM,
    ICON_SOUND_ON,
    ICON_SOUND_OFF,
    FORMAT_ICONS,
    RisoShapes,
    injectGrainDefs,
    injectGroundAtmosphere,
    enhanceGameChrome,
    loadConfig,
    saveConfig,
    resetConfig,
    setLastGameId,
    getGameConfig,
    getVisibleGames,
    loadPlayed,
    markGamePlayed,
    clearPlayed,
    consumeJustPlayed,
    registerSW,
    prefersReducedMotion,
    motionMs,
    swapContent,
    beginSwap,
    clearSwap,
    isSwapping,
    markChosen,
    bindFastTap,
    renderProgressDots,
    decorateTopbarTool,
    wireExitModal,
    createEndScreen,
    initHub
  };
})();
