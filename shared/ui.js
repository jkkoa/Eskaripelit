/* Eskaripelit — Shared UI Engine
 * Provides: RisoShapes SVG engine, Soy-Ink Grain defs, Icons,
 * Zero-PII Config (eskaripelit:v1:config), Session Played Stamps (eskaripelit:v1:played),
 * Fast Tap / Smooth Overlapped Swap Content, Option B Progress Beads,
 * Unified Risograph Game Chrome, Zero-Popup In-Card Exit & End Screens,
 * and Persistent Zero-Flicker Hub with In-Place Morphing Organic Blob Setup.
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
  const END_CELEBRATIONS = [
    {
      id: 'stomp',
      url: `${ROOT_BASE}img/mascot/trex-celebrate-stomp.webp`,
      frames: 4,
      ratio: '15 / 16'
    }
  ];
  let lastCelebrationIdx = -1;

  /* ========================================================================
     SEAMLESS EMBEDDED GAME STAGE BRIDGE & STANDALONE MPA FALLBACK
     ======================================================================== */
  const IS_EMBEDDED_GAME = (() => {
    try {
      return window.self !== window.top
        && window.location.protocol.startsWith('http')
        && window.parent.location.origin === window.location.origin
        && document.body?.dataset?.surface !== 'page';
    } catch (_) {
      return false;
    }
  })();

  if (IS_EMBEDDED_GAME) {
    document.documentElement.classList.add('is-embedded');
  }

  // Block iOS Safari pinch-zoom gestures across Hub and all games
  const blockPinchGesture = (e) => {
    e.preventDefault();
  };
  document.addEventListener('gesturestart', blockPinchGesture, { passive: false });
  document.addEventListener('gesturechange', blockPinchGesture, { passive: false });

  function isStageLive() {
    return !IS_EMBEDDED_GAME || document.documentElement.classList.contains('is-stage-live');
  }

  const settledDockNodes = new WeakSet();

  function settleInitialDock() {
    const nodes = document.querySelectorAll('.answer-dock > :not(.hidden), #teacher-bar > :not(.hidden)');
    nodes.forEach((node) => {
      if (settledDockNodes.has(node)) return;
      settledDockNodes.add(node);
      node.classList.add('is-dock-settled');
      if (typeof MutationObserver === 'function') {
        const obs = new MutationObserver(() => {
          if (node.classList.contains('hidden')) {
            node.classList.remove('is-dock-settled');
            settledDockNodes.delete(node);
            obs.disconnect();
          }
        });
        obs.observe(node, { attributes: true, attributeFilter: ['class'] });
      }
    });
  }

  // Standalone MPA fallback: prevent double-fade when native @view-transition runs
  window.addEventListener('pagereveal', (e) => {
    if (e.viewTransition) {
      document.documentElement.classList.add('is-vt-reveal', 'is-vt-settled');
      e.viewTransition.finished.finally(() => {
        settleInitialDock();
        document.documentElement.classList.remove('is-vt-reveal');
      });
    }
  });

  const stageReadyPromises = [];
  let stageReadySent = false;
  let exitingToHub = false;
  let exitFromRelease = false;

  function waitForReady(promise) {
    if (promise && typeof promise.then === 'function') {
      stageReadyPromises.push(promise.catch(() => {}));
    }
  }

  function markStageLive() {
    settleInitialDock();
    document.documentElement.classList.add('is-stage-live');
  }

  function signalEmbeddedGameReady() {
    if (!IS_EMBEDDED_GAME || stageReadySent) return;
    stageReadySent = true;

    const waitFonts = document.fonts && document.fonts.ready
      ? document.fonts.ready.catch(() => {})
      : Promise.resolve();
    const waitRegistered = () => Promise.all(stageReadyPromises.slice());
    const waitStageImages = () => {
      const imgs = Array.from(document.querySelectorAll('.stage-zone img'))
        .filter((img) => img.currentSrc || img.getAttribute('src'));
      return Promise.all(imgs.map((img) => {
        if (img.complete && img.naturalWidth > 0) {
          return typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve();
        }
        return new Promise((resolve) => {
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
        });
      }));
    };
    const cap = (p, ms) => Promise.race([p, new Promise((resolve) => setTimeout(resolve, ms))]);

    Promise.resolve()
      .then(() => cap(Promise.all([waitFonts, waitRegistered()]).then(waitStageImages), 450))
      .then(() => {
        settleInitialDock();
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            try {
              window.parent.postMessage({ type: 'eskari:game-ready' }, window.location.origin);
            } catch (_) {}
            const liveFallbackMs = (motionMs('--dur-stage-in') || 360) + 280;
            setTimeout(markStageLive, liveFallbackMs);
          });
        });
      });
  }

  if (IS_EMBEDDED_GAME) {
    let gameErrorSent = false;
    const reportGameError = (reason) => {
      if (gameErrorSent || exitingToHub) return;
      gameErrorSent = true;
      try {
        window.parent.postMessage({
          type: 'eskari:game-error',
          message: String(reason || 'error')
        }, window.location.origin);
      } catch (_) {}
    };
    window.addEventListener('error', (e) => {
      reportGameError(e.message || (e.error && e.error.message) || 'error');
    });
    window.addEventListener('unhandledrejection', (e) => {
      const r = e.reason;
      reportGameError((r && r.message) ? r.message : r);
    });

    window.addEventListener('message', (e) => {
      if (e.origin !== window.location.origin) return;
      if (e.data && e.data.type === 'eskari:stage-live') {
        markStageLive();
      }
    });
    if (document.readyState === 'complete') {
      signalEmbeddedGameReady();
    } else {
      window.addEventListener('load', signalEmbeddedGameReady, { once: true });
    }
  }

  function goHome(opts = {}) {
    const immediate = Boolean(opts.immediate || exitFromRelease);
    exitFromRelease = false;
    if (IS_EMBEDDED_GAME) {
      if (exitingToHub) return;
      exitingToHub = true;
      try {
        window.parent.postMessage({ type: 'eskari:exit-to-hub', immediate }, window.location.origin);
        return;
      } catch (_) {
        exitingToHub = false;
      }
    }
    window.location.assign(`${ROOT_BASE}index.html`);
  }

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

  const ICON_INFINITY = `
    <svg class="ui-ico ui-ico--infinity" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z"></path>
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
     UNIFIED TACTILE RISOGRAPH SURFACE ENGINE (ZERO SVG BORDER WARPING)
     ======================================================================== */
  const RisoShapes = (() => {
    const PATHS = {
      'bead-0': { vb: '0 0 28 28', d: 'M14.5,2.4 C21.2,2.2 25.8,6.8 25.6,13.8 C25.4,20.8 20.6,25.6 13.6,25.5 C6.8,25.4 2.4,20.5 2.5,13.6 C2.6,6.8 7.8,2.6 14.5,2.4 Z' },
      'bead-1': { vb: '0 0 28 28', d: 'M13.6,2.5 C20.6,2.8 25.7,7.6 25.5,14.5 C25.3,21.2 20.2,25.7 13.2,25.4 C6.5,25.1 2.2,20.1 2.6,13.2 C3,6.5 7.4,2.2 13.6,2.5 Z' },
      'bead-2': { vb: '0 0 28 28', d: 'M14.2,2.2 C21,2.5 25.5,7.2 25.7,14.2 C25.9,21 20.8,25.5 14,25.7 C7.2,25.9 2.5,20.8 2.3,14 C2.1,7.2 7.5,2 14.2,2.2 Z' },
      'bead-3': { vb: '0 0 28 28', d: 'M13.8,2.6 C20.8,2.2 25.6,7 25.4,13.8 C25.2,20.6 20.4,25.8 13.6,25.6 C6.8,25.4 2.3,20.4 2.5,13.6 C2.7,6.8 7.2,3 13.8,2.6 Z' },
      'bead-4': { vb: '0 0 28 28', d: 'M14.4,2.5 C21.1,2.7 25.8,7.4 25.5,14.3 C25.2,21.1 20.1,25.5 13.4,25.5 C6.7,25.5 2.4,20.3 2.4,13.5 C2.4,6.7 7.8,2.3 14.4,2.5 Z' }
    };

    function btn({ cls = '', attrs = '', inner = '', tag = 'button' }) {
      const typeAttr = tag === 'button' ? 'type="button"' : '';
      return `<${tag} ${typeAttr} class="riso-btn ${cls}" ${attrs}><span class="riso-face"><span class="riso-content">${inner}</span></span></${tag}>`;
    }

    function sheet({ cls = '', attrs = '', inner = '', rawInner = false }) {
      const body = rawInner ? inner : `<div class="riso-content">${inner}</div>`;
      return `<div class="riso-sheet ${cls}" ${attrs}><div class="riso-face">${body}</div></div>`;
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

    function egg() {
      const d = 'M14,3.4 C20.1,3.4 24.6,12.1 24.6,20.4 C24.6,27.5 20.3,31.2 14,31.2 C7.7,31.2 3.4,27.5 3.4,20.4 C3.4,12.1 7.9,3.4 14,3.4 Z';
      return `<span class="prog-egg" data-egg-stage="0" aria-hidden="true"><svg viewBox="0 0 28 34">
        <path class="egg-under" d="${d}" />
        <path class="egg-shell" d="${d}" />
        <ellipse class="egg-spot" cx="10.2" cy="12.2" rx="2.3" ry="2.8" transform="rotate(-14 10.2 12.2)" />
        <ellipse class="egg-spot" cx="18.6" cy="22.8" rx="2.7" ry="2.2" transform="rotate(16 18.6 22.8)" />
        <circle class="egg-spot" cx="9.8" cy="24.2" r="1.5" />
        <path class="egg-grain" d="${d}" />
        <path class="egg-crack-1" d="M17.2,8.4 L15.0,11.6 L17.3,13.9" />
        <path class="egg-crack-2" d="M5.4,18.2 L9.5,15.8 L13.4,18.8 L17.5,15.3 L22.6,17.8" />
        <path class="egg-stroke" d="${d}" />
        <circle class="egg-sparkle" cx="14" cy="0.6" r="1.65" />
        <circle class="egg-sparkle" cx="21.4" cy="3.2" r="1.25" />
        <circle class="egg-sparkle" cx="6.8" cy="3.4" r="1.2" />
      </svg></span>`;
    }

    function decorateBtn(node, _shape = 'pebble-0', innerHtml = null) {
      if (!node) return;
      if (node.classList.contains('riso-btn') && innerHtml === null) return;
      const content = innerHtml !== null ? innerHtml : node.innerHTML;
      node.classList.add('riso-btn');
      node.innerHTML = `<span class="riso-face"><span class="riso-content">${content}</span></span>`;
    }

    function decorateCardSurface(node) {
      if (!node) return;
      node.classList.add('riso-card-surface');
    }

    function setBtnContent(node, innerHtml) {
      if (!node) return;
      const slot = node.querySelector(':scope > .riso-face > .riso-content');
      if (slot) slot.innerHTML = innerHtml;
      else node.innerHTML = innerHtml;
    }

    return { PATHS, btn, sheet, bead, beatBead, egg, decorateBtn, decorateCardSurface, setBtnContent };
  })();

  /* ========================================================================
     SHARED GRAIN DEFS & UNIFIED GAME RISO CHROME (NO CORNER PAPER CUTOUTS)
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

  /* Kept as no-op export: bottom corner paper cutouts removed everywhere */
  function injectGroundAtmosphere() {}

  function enhanceGameChrome() {
    if (document.body.dataset.surface !== 'game') return;

    document.querySelectorAll('.stage-card, .compare-card').forEach((card) => {
      RisoShapes.decorateCardSurface(card);
    });

    document.querySelectorAll('.answer-dock button').forEach((btn) => {
      if (btn.classList.contains('riso-btn')) return;
      if (btn.classList.contains('num-btn')) return;
      if (btn.classList.contains('choice-tile')) return;
      if (btn.matches('.sym-btn, .btn-taputa, .btn-primary, .btn-brand, .btn-next, .btn-teacher, .btn-teacher-soft, .btn-secondary')) {
        RisoShapes.decorateBtn(btn);
      }
    });
  }

  function initAtmosphere() {
    injectGrainDefs();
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

  let pendingConfigTimer = 0;

  function flushPendingConfig() {
    if (!pendingConfigTimer) return;
    clearTimeout(pendingConfigTimer);
    pendingConfigTimer = 0;
    if (memoryConfig) {
      try {
        window.localStorage.setItem(CONFIG_KEY, JSON.stringify(memoryConfig));
      } catch (_) {}
    }
  }

  window.addEventListener('pagehide', flushPendingConfig);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushPendingConfig();
  });

  function loadConfig() {
    if (pendingConfigTimer && memoryConfig) {
      return validateConfig(memoryConfig);
    }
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

  function saveConfig(cfg, { deferStorage = false } = {}) {
    const validated = validateConfig(cfg);
    memoryConfig = validated;
    if (pendingConfigTimer) {
      clearTimeout(pendingConfigTimer);
      pendingConfigTimer = 0;
    }
    if (deferStorage) {
      pendingConfigTimer = setTimeout(() => {
        pendingConfigTimer = 0;
        try {
          window.localStorage.setItem(CONFIG_KEY, JSON.stringify(memoryConfig));
        } catch (_) {}
      }, 90);
    } else {
      try {
        window.localStorage.setItem(CONFIG_KEY, JSON.stringify(validated));
      } catch (_) {}
    }
    return validated;
  }

  function resetConfig() {
    return saveConfig(makeDefaultConfig());
  }

  function setLastGameId(gameId, opts = {}) {
    const cfg = loadConfig();
    if (getCatalog().some(g => g.id === gameId)) {
      cfg.lastGameId = gameId;
      saveConfig(cfg, opts);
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
    base.playMode = cfg.kidLocked ? 'player' : cfg.playMode;
    base.kidLocked = cfg.kidLocked;
    if (gameId === 'tavutus' && cfg.kidLocked) {
      base.round = '8';
    }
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
     PWA SERVICE WORKER REGISTRATION (HUB-ONLY, QUIET-MOMENT ACTIVATION)
     ======================================================================== */
  let hubStageActive = false;
  let waitingSW = null;
  let pendingReloadOnHubReturn = false;
  let reloadingForSWUpdate = false;
  const swReadyListeners = new Set();

  function isOfflineControlled() {
    return Boolean('serviceWorker' in navigator && navigator.serviceWorker.controller);
  }

  function notifySwReadyListeners() {
    const controlled = isOfflineControlled();
    for (const fn of swReadyListeners) {
      try { fn(controlled); } catch (_) {}
    }
  }

  function maybeActivateWaitingSW() {
    if (hubStageActive) return;
    if (pendingReloadOnHubReturn && !reloadingForSWUpdate) {
      reloadingForSWUpdate = true;
      window.location.reload();
      return;
    }
    if (waitingSW) {
      const worker = waitingSW;
      waitingSW = null;
      try {
        worker.postMessage({ type: 'SKIP_WAITING' });
      } catch (_) {}
    }
  }

  function setHubStageActive(active) {
    hubStageActive = Boolean(active);
    if (!hubStageActive) {
      maybeActivateWaitingSW();
    }
  }

  function registerSW(swPath = './sw.js') {
    if (IS_EMBEDDED_GAME) return;
    if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;

    let hadController = Boolean(navigator.serviceWorker.controller);

    const watchRegistration = (reg) => {
      if (!reg) return;
      const trackWaiting = (worker) => {
        if (!worker) return;
        waitingSW = worker;
        maybeActivateWaitingSW();
      };
      if (reg.waiting && navigator.serviceWorker.controller) {
        trackWaiting(reg.waiting);
      }
      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            trackWaiting(installing);
          }
        });
      });
    };

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      notifySwReadyListeners();
      if (!hadController) {
        hadController = true;
        return;
      }
      if (reloadingForSWUpdate) return;
      if (hubStageActive) {
        pendingReloadOnHubReturn = true;
      } else {
        reloadingForSWUpdate = true;
        window.location.reload();
      }
    });

    window.addEventListener('load', () => {
      navigator.serviceWorker.register(swPath).then((reg) => {
        watchRegistration(reg);
        notifySwReadyListeners();
      }).catch(() => {});
      if (navigator.storage && typeof navigator.storage.persist === 'function') {
        navigator.storage.persist().catch(() => {});
      }
    });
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
      pressIn: motionMs('--dur-press-in') || 85,
      fast: motionMs('--dur-fast') || 210,
      quick: motionMs('--dur-quick') || 310,
      settle: motionMs('--dur-settle') || 410,
      stageOut: motionMs('--dur-stage-out') || 250,
      stageIn: motionMs('--dur-stage-in') || 360,
      motion: motionVal,
      riseMd: 10 * motionVal,
      easeOut: cs.getPropertyValue('--ease-out').trim() || 'cubic-bezier(0.22, 1, 0.36, 1)',
      easeIn: cs.getPropertyValue('--ease-stage-out').trim() || 'cubic-bezier(0.4, 0, 0.2, 1)'
    };
    return tokenCache;
  }
  if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', () => { tokenCache = null; });
  }

  /* ========================================================================
     OVERLAPPED FADE-THROUGH CONTENT SWAP (Smooth Turn Changes, Zero Blink)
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

    const host = node.offsetParent;
    if (!host) return null;

    const nodeRect = node.getBoundingClientRect();
    const hostRect = host.getBoundingClientRect();

    const ghost = node.cloneNode(true);
    ghost.removeAttribute('id');
    ghost.querySelectorAll('[id]').forEach((n) => {
      if (!n.closest('svg')) n.removeAttribute('id');
    });
    ghost.classList.add('swap-ghost');
    const card = node.closest('.stage-card, .compare-card');
    if (card) {
      if (card.classList.contains('state-correct')) ghost.classList.add('from-correct');
      if (card.classList.contains('state-retry')) ghost.classList.add('from-retry');
      if (card.classList.contains('state-teacher-focus')) ghost.classList.add('from-teacher-focus');
    }
    ghost.setAttribute('aria-hidden', 'true');
    ghost.inert = true;
    Object.assign(ghost.style, {
      position: 'absolute',
      left: `${nodeRect.left - hostRect.left - (parseFloat(getComputedStyle(host).borderLeftWidth) || 0)}px`,
      top: `${nodeRect.top - hostRect.top - (parseFloat(getComputedStyle(host).borderTopWidth) || 0)}px`,
      right: 'auto',
      bottom: 'auto',
      width: `${nodeRect.width}px`,
      height: `${nodeRect.height}px`,
      margin: '0',
      pointerEvents: 'none',
      transform: 'none',
      translate: 'none',
      zIndex: '2',
      willChange: 'transform, opacity'
    });
    ghost.dataset.fromOpacity = String(fromOpacity);
    host.appendChild(ghost);
    return ghost;
  }

  const dockDelayTimers = new WeakMap();

  function syncDockSwapDelay(nodes, overlapDelay, inDur) {
    if (!nodes.length || overlapDelay <= 0) return;
    const screen = nodes[0].closest && nodes[0].closest('.game-screen');
    const dock = (screen && screen.querySelector('.answer-dock')) || document.querySelector('.answer-dock');
    if (!dock) return;
    const prevTimer = dockDelayTimers.get(dock);
    if (prevTimer) clearTimeout(prevTimer);
    dock.style.setProperty('--dock-enter-delay', `${overlapDelay}ms`);
    const cleanup = setTimeout(() => {
      dockDelayTimers.delete(dock);
      dock.style.removeProperty('--dock-enter-delay');
    }, overlapDelay + inDur + 30);
    dockDelayTimers.set(dock, cleanup);
  }

  function beginSwap(target, { animate = true } = {}) {
    const nodes = (Array.isArray(target) ? target : [target]).filter(Boolean);
    const started = performance.now();
    const t = motionTokens();
    const outDur = t.fast;
    const entries = nodes.map((node) => {
      clearSwapNode(node);
      if (!animate || t.motion === 0) return { node, state: null };
      const ghost = makeGhost(node);
      if (!ghost) return { node, state: null };
      const parsedFrom = parseFloat(ghost.dataset.fromOpacity);
      const fromOpacity = Number.isFinite(parsedFrom) ? parsedFrom : 1;
      const ghostAnim = typeof ghost.animate === 'function'
        ? ghost.animate(
            [
              { opacity: fromOpacity, transform: 'translate3d(0, 0, 0)' },
              { opacity: 0, transform: `translate3d(0, -${Math.round(t.riseMd * 0.35)}px, 0)` }
            ],
            { duration: outDur, easing: t.easeIn, fill: 'forwards' }
          )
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

    if (animate && t.motion !== 0 && entries.some((entry) => entry.state)) {
      syncDockSwapDelay(nodes, Math.round(outDur * 0.42), t.quick);
    }

    let committed = false;
    return {
      commit() {
        if (committed) return;
        committed = true;
        const tk = motionTokens();
        const inDur = tk.quick;
        for (const { node, state } of entries) {
          if (!state || swapStates.get(node) !== state) continue;
          const overlapDelay = Math.max(0, Math.round(outDur * 0.42) - (performance.now() - started));
          const isHiddenNow = node.classList.contains('hidden') || node.getClientRects().length === 0;
          node.style.removeProperty('opacity');
          if (!isHiddenNow && typeof node.animate === 'function') {
            state.reveal = node.animate(
              [
                { opacity: 0, transform: `translate3d(0, ${Math.round(tk.riseMd * 0.7)}px, 0)` },
                { opacity: 1, transform: 'translate3d(0, 0, 0)' }
              ],
              { duration: inDur, delay: overlapDelay, easing: tk.easeOut, fill: 'backwards' }
            );
            state.reveal.finished.then(() => {
              if (swapStates.get(node) === state) swapStates.delete(node);
            }, () => {});
          }
          state.timer = setTimeout(() => {
            state.blocking = false;
            node.style.removeProperty('pointer-events');
            if (!state.reveal && swapStates.get(node) === state) {
              swapStates.delete(node);
            }
          }, overlapDelay + 16);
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
     0ms POINTERDOWN FAST TAP, GLOBAL GHOST-CLICK SHIELD & ADVANCE GATE
     ======================================================================== */
  const GHOST_CLICK_WINDOW_MS = 550;
  const RELEASE_SLOP_PX = 28;
  let lastTouchTime = -Infinity;

  const markGlobalTouch = (e) => {
    if (e && e.pointerType === 'touch') {
      lastTouchTime = performance.now();
    }
  };
  window.addEventListener('pointerdown', markGlobalTouch, { capture: true, passive: true });
  window.addEventListener('pointerup', markGlobalTouch, { capture: true, passive: true });

  function isValidPointerDown(e) {
    if (!e) return false;
    if (e.pointerType === 'touch') return true;
    return e.isPrimary !== false && e.button === 0;
  }

  function isGhostClick(e) {
    if (e && e.detail === 0) return false;
    return performance.now() - lastTouchTime < GHOST_CLICK_WINDOW_MS;
  }

  function createAdvanceGate(delayMs = 450) {
    let readyAt = Infinity;
    return {
      arm(customMs) {
        const ms = typeof customMs === 'number' ? customMs : delayMs;
        readyAt = performance.now() + ms;
      },
      reset() {
        readyAt = Infinity;
      },
      ready() {
        return performance.now() >= readyAt;
      }
    };
  }

  function bindFastTap(node, handler, opts = {}) {
    if (!node) return;
    const guard = typeof opts.guard === 'function' ? opts.guard : null;
    const fireOnUp = opts.on === 'up';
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
      return ev.clientX >= rect.left - RELEASE_SLOP_PX && ev.clientX <= rect.right + RELEASE_SLOP_PX
        && ev.clientY >= rect.top - RELEASE_SLOP_PX && ev.clientY <= rect.bottom + RELEASE_SLOP_PX;
    };

    node.addEventListener('pointerdown', (e) => {
      if (!isStageLive()) return;
      if (!isValidPointerDown(e)) return;
      if (activePointerId !== null) return;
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
        const tk = motionTokens();
        const minHold = tk.motion === 0 ? 0 : Math.max(tk.pressIn + 25, 110);
        scheduleUnpress(fireOnUp && !inside ? 0 : Math.max(0, minHold - (releaseNow - pressStart)));
        if (inside) {
          if (!isStageLive()) return;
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
      if (!isStageLive()) return;
      const isKeyboardClick = e.detail === 0;
      if (!isKeyboardClick && (activePointerId !== null || performance.now() - lastTouchTime < GHOST_CLICK_WINDOW_MS)) return;
      if (node.disabled || (guard && !guard())) return;
      clearTimeout(pressTimer);
      node.classList.add('pressed');
      handler(e);
      const tk = motionTokens();
      scheduleUnpress(tk.motion === 0 ? 0 : Math.max(tk.pressIn + 35, 125));
    });
  }

  /* ========================================================================
     OPTION B MONOCHROME FJORD PETROL PROGRESS BEADS + FINISH-LINE DINO EGG
     ======================================================================== */
  function renderProgressDots(container, { completed, total, openEnded = false }) {
    if (!container) return;
    if (openEnded || total <= 0) {
      container.classList.add('hidden');
      return;
    }

    container.classList.remove('hidden');
    container.classList.add('progress-beads');

    let eggEl = container.querySelector(':scope > .prog-egg');
    if (!eggEl) {
      const tpl = document.createElement('template');
      tpl.innerHTML = RisoShapes.egg();
      eggEl = tpl.content.firstElementChild;
      container.appendChild(eggEl);
    }

    let beads = container.querySelectorAll(':scope > .prog-bead');
    while (beads.length < total) {
      const idx = beads.length;
      const tpl = document.createElement('template');
      tpl.innerHTML = RisoShapes.bead(idx);
      container.insertBefore(tpl.content.firstElementChild, eggEl);
      beads = container.querySelectorAll(':scope > .prog-bead');
    }
    while (beads.length > total) {
      beads[beads.length - 1].remove();
      beads = container.querySelectorAll(':scope > .prog-bead');
    }

    for (let i = 0; i < total; i++) {
      const bead = beads[i];
      bead.classList.toggle('done', i < completed);
      bead.classList.toggle('current', i === completed);
    }

    // Finish-line Dino Egg progression: quiet -> hairline crack (2 left) -> full crack (1 left) -> hatched
    const remaining = Math.max(0, total - completed);
    let stage = 0;
    if (completed >= total) stage = 3;
    else if (remaining === 1) stage = 2;
    else if (remaining === 2) stage = 1;

    const prevStage = Number(eggEl.dataset.eggStage) || 0;
    eggEl.dataset.eggStage = String(stage);
    eggEl.classList.toggle('is-cracking-1', stage === 1);
    eggEl.classList.toggle('is-cracking-2', stage === 2);
    eggEl.classList.toggle('is-hatched', stage === 3);

    if (stage > prevStage && (stage === 1 || stage === 2)) {
      eggEl.classList.remove('is-egg-rock');
      void eggEl.offsetWidth;
      eggEl.classList.add('is-egg-rock');
    } else if (stage === 0) {
      eggEl.classList.remove('is-egg-rock');
    }
  }

  /* ========================================================================
     HOST STAGE CARD RESOLVER (Supports Single .stage-card & Vertailu 2-Card Stage)
     ======================================================================== */
  function resolveInCardHost() {
    const stageCard = document.querySelector('.stage-card:not(.compare-overlay-card)');
    if (stageCard) {
      RisoShapes.decorateCardSurface(stageCard, 'sheet-wide');
      return { host: stageCard, isCompare: false };
    }
    const stageZone = document.querySelector('.stage-zone');
    if (!stageZone) return { host: null, isCompare: false };

    let overlayCard = stageZone.querySelector(':scope > .compare-overlay-card');
    if (!overlayCard) {
      overlayCard = document.createElement('div');
      overlayCard.className = 'stage-card compare-overlay-card';
      RisoShapes.decorateCardSurface(overlayCard, 'sheet-wide');
      stageZone.appendChild(overlayCard);
    }
    return { host: overlayCard, isCompare: true };
  }

  /* ========================================================================
     TOPBAR MUTED UTILITY PEBBLES & ZERO-POPUP IN-CARD EXIT CONTROLS
     ======================================================================== */
  function decorateTopbarTool(btn, iconHtml, shape = 'pebble-1') {
    if (!btn) return;
    btn.classList.add('icon-pebble');
    RisoShapes.decorateBtn(btn, shape, iconHtml);
  }

  const overlayCloseCleanups = new WeakMap();

  function clearOverlayClosing(host) {
    if (!host) return;
    const prev = overlayCloseCleanups.get(host);
    if (prev) {
      prev();
      overlayCloseCleanups.delete(host);
    }
    host.classList.remove('is-overlay-closing');
  }

  function markOverlayClosing(host) {
    if (!host) return;
    clearOverlayClosing(host);
    const tk = motionTokens();
    if (tk.motion === 0) return;

    host.classList.add('is-overlay-closing');
    const cleanup = () => {
      clearTimeout(timer);
      host.removeEventListener('transitionend', onEnd);
      host.classList.remove('is-overlay-closing');
      if (overlayCloseCleanups.get(host) === cleanup) {
        overlayCloseCleanups.delete(host);
      }
    };
    const onEnd = (e) => {
      if (e.target && e.target.parentElement === host && !e.target.classList.contains('in-card-overlay') && e.propertyName === 'opacity') {
        cleanup();
      }
    };
    const fallbackMs = tk.quick + (motionMs('--dur-cross-delay') || 210) + 60;
    const timer = setTimeout(cleanup, fallbackMs);
    host.addEventListener('transitionend', onEnd);
    overlayCloseCleanups.set(host, cleanup);
  }

  function wireExitModal({ triggerBtn, modal, onConfirm }) {
    if (!triggerBtn) return null;
    decorateTopbarTool(triggerBtn, ICON_HOME, 'pebble-3');
    triggerBtn.setAttribute('aria-label', 'Päävalikko');
    if (modal) modal.classList.add('hidden');

    const { host, isCompare } = resolveInCardHost();
    const gameScreen = document.querySelector('.game-screen');
    if (!host) return null;

    const exitLayer = document.createElement('div');
    exitLayer.className = 'in-card-overlay in-card-exit';
    exitLayer.setAttribute('role', 'region');
    exitLayer.setAttribute('aria-label', 'Päävalikko');
    exitLayer.setAttribute('aria-hidden', 'true');
    exitLayer.inert = true;
    exitLayer.innerHTML = `
      <div class="in-card-exit-actions">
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
      </div>`;
    host.appendChild(exitLayer);

    const cancelBtn = exitLayer.querySelector('[data-exit-act="cancel"]');
    const confirmBtn = exitLayer.querySelector('[data-exit-act="confirm"]');
    let isOpen = false;

    const confirmExit = () => {
      if (typeof onConfirm === 'function') {
        onConfirm();
      } else {
        goHome();
      }
    };

    const open = () => {
      if (exitingToHub) return;
      // If round already ended (in-card End is showing ⌂), tapping topbar ⌂ goes straight home
      if (gameScreen && gameScreen.classList.contains('is-round-ended')) {
        confirmExit();
        return;
      }
      if (isOpen) {
        close();
        return;
      }
      isOpen = true;
      clearOverlayClosing(host);
      host.classList.add('is-exit-open');
      if (isCompare) host.classList.add('is-visible');
      if (gameScreen) gameScreen.classList.add('is-exit-active');
      if (modal) modal.classList.remove('hidden');
      exitLayer.setAttribute('aria-hidden', 'false');
      exitLayer.inert = false;
    };

    const close = ({ immediate = false } = {}) => {
      if (!isOpen || exitingToHub) return;
      isOpen = false;
      if (immediate) clearOverlayClosing(host);
      else markOverlayClosing(host);
      host.classList.remove('is-exit-open');
      if (isCompare && !host.classList.contains('is-end-open')) {
        host.classList.remove('is-visible');
      }
      if (gameScreen) gameScreen.classList.remove('is-exit-active');
      if (modal) modal.classList.add('hidden');
      exitLayer.setAttribute('aria-hidden', 'true');
      exitLayer.inert = true;
    };

    bindFastTap(triggerBtn, open);
    bindFastTap(cancelBtn, () => close(), { on: 'up' });
    bindFastTap(confirmBtn, () => {
      if (exitingToHub) return;
      exitFromRelease = true;
      confirmExit();
    }, { on: 'up' });

    return { open, close };
  }

  /* ========================================================================
     ZERO-POPUP IN-CARD T-REX END SCREEN (Auto Kaikki Kerran -> Free Play)
     ======================================================================== */
  function pickNextCelebration() {
    if (END_CELEBRATIONS.length <= 1) {
      lastCelebrationIdx = 0;
      return END_CELEBRATIONS[0];
    }
    let idx = (lastCelebrationIdx + 1) % END_CELEBRATIONS.length;
    lastCelebrationIdx = idx;
    return END_CELEBRATIONS[idx];
  }

  function createEndScreen({ container, gameId, onReplay, compactMascot = false, hasGallery = false }) {
    if (container) container.classList.add('hidden');

    const { host, isCompare } = resolveInCardHost();
    const gameScreen = document.querySelector('.game-screen');
    if (!host) return { show: () => {}, hide: () => {}, canReplay: () => false, isReady: () => false, galleryGrid: null };

    const initialCel = END_CELEBRATIONS[0];
    const mascotCls = compactMascot ? 'end-mascot end-mascot--compact' : 'end-mascot';
    const gallerySlot = hasGallery ? '<div id="gallery-grid" class="gallery-grid" role="list"></div>' : '';

    const endLayer = document.createElement('div');
    endLayer.className = `in-card-overlay in-card-end${hasGallery ? ' has-gallery' : ''}`;
    endLayer.setAttribute('role', 'region');
    endLayer.setAttribute('aria-label', 'Kierros valmis');
    endLayer.setAttribute('aria-hidden', 'true');
    endLayer.inert = true;
    endLayer.innerHTML = `
      <div class="${mascotCls} end-mascot--flipbook" data-frames="${initialCel.frames}" style="--celebrate-frames:${initialCel.frames};aspect-ratio:${initialCel.ratio}" aria-hidden="true">
        <img class="end-mascot-strip" src="${initialCel.url}" alt="" decoding="async" draggable="false" />
      </div>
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
      </div>`;
    host.appendChild(endLayer);

    const mascotBox = endLayer.querySelector('.end-mascot--flipbook');
    const mascotStrip = endLayer.querySelector('.end-mascot-strip');
    const btnReplay = endLayer.querySelector('[data-end-act="replay"]');
    const btnHome = endLayer.querySelector('[data-end-act="home"]');
    const endGate = createAdvanceGate(450);

    bindFastTap(btnReplay, () => {
      if (!endGate.ready()) return;
      if (typeof onReplay === 'function') onReplay();
    }, { on: 'up', guard: () => endGate.ready() });

    bindFastTap(btnHome, () => {
      if (!endGate.ready()) return;
      exitFromRelease = true;
      goHome();
    }, { on: 'up', guard: () => endGate.ready() });

    function show() {
      const cel = pickNextCelebration();
      if (mascotBox && mascotStrip && cel) {
        mascotBox.dataset.frames = String(cel.frames);
        mascotBox.style.setProperty('--celebrate-frames', String(cel.frames));
        mascotBox.style.aspectRatio = cel.ratio;
        if (mascotStrip.getAttribute('src') !== cel.url) {
          mascotStrip.setAttribute('src', cel.url);
        }
      }

      const cfg = loadConfig();
      const visibleGames = getVisibleGames(cfg);
      const played = cfg.kidLocked ? markGamePlayed(gameId) : loadPlayed();
      const playedSet = new Set(played.playedIds);

      const allVisiblePlayed = visibleGames.length >= 2 && visibleGames.every(g => playedSet.has(g.id));
      const isEachOncePhase = cfg.kidLocked && visibleGames.length >= 2 && !allVisiblePlayed;
      const justFinishedStation = cfg.kidLocked && allVisiblePlayed && !played.stationCelebrated;

      if (isEachOncePhase) {
        btnReplay.classList.add('hidden');
        btnHome.classList.add('is-primary');
        btnHome.classList.remove('is-neutral');
      } else if (justFinishedStation) {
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

      clearOverlayClosing(host);
      host.classList.remove('is-exit-open');
      host.classList.add('is-end-open');
      if (isCompare) host.classList.add('is-visible');
      if (gameScreen) {
        gameScreen.classList.remove('is-exit-active');
        gameScreen.classList.add('is-round-ended');
        if (hasGallery) gameScreen.classList.add('is-end-gallery');
      }
      if (container) container.classList.remove('hidden');
      endLayer.setAttribute('aria-hidden', 'false');
      endLayer.inert = false;
      endGate.arm();
    }

    function hide() {
      const wasOpen = host.classList.contains('is-end-open');
      endGate.reset();
      if (wasOpen) markOverlayClosing(host);
      host.classList.remove('is-end-open');
      if (isCompare && !host.classList.contains('is-exit-open')) {
        host.classList.remove('is-visible');
      }
      if (gameScreen) {
        gameScreen.classList.remove('is-round-ended', 'is-end-gallery');
      }
      if (container) container.classList.add('hidden');
      endLayer.setAttribute('aria-hidden', 'true');
      endLayer.inert = true;
    }

    function canReplay() {
      return !btnReplay.classList.contains('hidden');
    }

    function isReady() {
      return endGate.ready();
    }

    return { show, hide, canReplay, isReady, galleryGrid: endLayer.querySelector('#gallery-grid') };
  }

  /* ========================================================================
     PERSISTENT ZERO-POPUP ESKARIPELIT HUB (GPU-ONLY TRANSITIONS + STAGE HOST)
     ======================================================================== */
  const WORDMARK_PATH = 'M33.3 66.7Q29.9 66.7 28.4 65.7Q27 64.6 26.7 63Q26.4 61.4 26.4 59.7L26.4 20.4Q26.4 16.4 27.9 15Q29.5 13.5 33.5 13.5L61.4 13.5Q63.1 13.5 64.6 13.8Q66.2 14.1 67.2 15.5Q68.3 17 68.3 20.5Q68.3 23.9 67.2 25.3Q66.2 26.8 64.6 27.1Q63 27.4 61.3 27.4L40.3 27.4L40.3 34.2L54.4 34.2Q56.1 34.2 57.5 34.5Q58.8 34.7 59.7 35.9Q60.5 37.1 60.5 40.2Q60.5 43 59.7 44.3Q58.8 45.6 57.4 45.8Q56 46 54.2 46L40.3 46L40.3 52.8L61.4 52.8Q63.1 52.8 64.6 53.1Q66.2 53.4 67.2 54.8Q68.3 56.3 68.3 59.8Q68.3 63.2 67.2 64.6Q66.2 66.1 64.6 66.4Q63 66.7 61.3 66.7L33.3 66.7ZM91.1 67.4Q86.4 67.4 83.2 66.3Q80 65.2 77.9 63.6Q75.9 62 74.8 60.8Q73.7 59.5 73.5 59.2Q72 57.3 71.6 55.7Q71.3 54.2 72.1 52.7Q72.9 51.2 74.8 49.4Q76.6 47.7 78.2 47.5Q79.9 47.3 81.5 48.2Q83.2 49.1 84.7 50.9Q86.5 52.9 87.8 53.7Q89.1 54.4 90.8 54.4Q92.8 54.4 94.1 53.9Q95.4 53.4 96 52.4Q96.6 51.3 96.6 49.7Q96.6 48.4 95.3 47.8Q94 47 91.9 46.5Q89.9 45.9 87.3 45.3Q84.7 44.6 82.2 43.6Q80.7 43 79.2 42.1Q77.8 41.1 76.5 40Q75.3 38.8 74.3 37.2Q73.4 35.5 72.9 33.5Q72.4 31.4 72.4 28.8Q72.4 24.2 74.7 20.6Q77.1 16.9 81.1 14.8Q85.2 12.6 90.4 12.6Q94.1 12.6 96.8 13.3Q99.4 13.9 101.1 14.7Q102.8 15.5 103.8 16.3Q104.7 17 104.9 17.2Q107.4 19.5 107.6 21.2Q107.9 22.8 105.8 25.8Q103.5 29.1 101.3 29.5Q99.1 29.9 96.2 28.1Q95.6 27.6 95 27.1Q94.4 26.5 93.3 26.1Q92.4 25.6 90.3 25.6Q89.5 25.6 88.8 25.9Q88 26.2 87.5 26.6Q87 27 86.6 27.6Q86.3 28.2 86.3 28.9Q86.3 30.5 87.5 31.4Q88.7 32.3 90.7 32.7Q92.7 33.2 95.2 33.6Q97.6 34.1 100.1 34.8Q102.2 35.5 104.1 36.6Q106 37.7 107.4 39.3Q108.9 41 109.7 43.5Q110.6 45.9 110.6 49.5Q110.6 54.4 108.7 57.9Q106.8 61.4 103.8 63.5Q100.8 65.5 97.4 66.5Q94 67.4 91.1 67.4ZM122.8 66.7Q119.3 66.7 117.9 65.7Q116.5 64.6 116.1 63Q115.8 61.4 115.8 59.7L115.8 20.4Q115.8 18.7 116.1 17.1Q116.5 15.5 117.9 14.5Q119.3 13.5 122.8 13.5Q126.3 13.5 127.7 14.5Q129.1 15.5 129.4 17.1Q129.8 18.7 129.8 20.5L129.8 31L143 15.8Q144.7 13.9 146.2 13.2Q147.8 12.4 149.4 12.9Q151 13.3 152.9 15.2Q156 18 156 20.1Q156.1 22.2 153.5 25L138.6 40.2L153.6 55.1Q156.4 57.9 156.2 60.2Q156 62.4 152.9 65Q150.7 66.8 149.1 67.3Q147.5 67.7 146.1 66.9Q144.7 66.2 143.1 64.2L129.8 49.1L129.8 59.8Q129.8 61.4 129.4 63Q129.1 64.6 127.7 65.7Q126.3 66.7 122.8 66.7ZM211.8 57Q212.9 59.3 213 60.9Q213 62.5 212 63.7Q210.9 64.9 208.6 66.2Q204.9 67.9 202.9 67.2Q201 66.6 199.2 62.9L186.3 36.4L173.5 63Q171.7 66.5 169.7 67.1Q167.8 67.8 164.2 66.1Q161.8 64.9 160.7 63.7Q159.6 62.5 159.7 60.9Q159.8 59.3 160.9 57L180 17.5Q180.9 15.7 182.6 14.6Q184.5 13.5 186.4 13.5Q187.7 13.5 188.9 14Q190.1 14.5 191.1 15.4Q192.1 16.3 192.7 17.6L211.8 57ZM174.3 55.7L180.1 43.8L192.6 43.8L198.4 55.7L174.3 55.7ZM224.1 66.6Q220.6 66.6 219.2 65.6Q217.8 64.6 217.5 63Q217.2 61.3 217.2 59.6L217.2 20.4Q217.2 18.7 217.5 17.1Q217.8 15.5 219.2 14.5Q220.6 13.5 224.1 13.5L239.4 13.5Q242.3 13.5 245.7 14.7Q249 15.8 252 18.3Q254.9 20.7 256.8 24.4Q258.7 28 258.7 33Q258.7 36.5 257.7 39.6Q256.7 42.6 254.6 45.1Q252.6 47.5 249.8 49.4Q246.9 51.3 243.3 52.3L231.1 52.3L231.1 59.7Q231.1 61.4 230.8 63Q230.5 64.6 229 65.6Q227.6 66.6 224.1 66.6ZM255.9 64.8Q252.5 67.4 250.5 66.8Q248.5 66.4 246.3 63.3L232.3 44.3L248.1 42.4L257.5 55.1Q259 57.3 259.4 58.8Q259.9 60.3 259 61.7Q258.2 63 255.9 64.8ZM231.1 38.5L239.4 38.5Q240.1 38.5 241 38.3Q242 38 242.8 37.3Q243.7 36.7 244.2 35.6Q244.8 34.5 244.8 32.9Q244.8 31.3 244.1 30.1Q243.3 28.8 242 28.2Q240.8 27.4 239.3 27.4L231.1 27.4L231.1 38.5ZM270.6 66.7Q267.2 66.7 265.7 65.7Q264.3 64.6 264 63Q263.7 61.4 263.7 59.7L263.7 20.4Q263.7 18.7 264 17.1Q264.3 15.5 265.7 14.5Q267.2 13.5 270.7 13.5Q274.2 13.5 275.5 14.5Q277 15.5 277.3 17.1Q277.6 18.7 277.6 20.5L277.6 59.8Q277.6 61.4 277.3 63Q277 64.6 275.5 65.7Q274.1 66.7 270.6 66.7ZM290.4 66.6Q287 66.6 285.6 65.6Q284.1 64.6 283.8 63Q283.5 61.3 283.5 59.6L283.5 20.4Q283.5 18.7 283.8 17.1Q284.1 15.5 285.6 14.5Q287 13.5 290.5 13.5L305.6 13.5Q308.5 13.5 311.8 14.7Q315.2 15.8 318.2 18.3Q321.2 20.7 323.1 24.4Q325 28 325 33Q325 38 323.1 41.6Q321.2 45.3 318.2 47.7Q315.2 50 311.8 51.3Q308.5 52.4 305.5 52.4L297.4 52.4L297.4 59.7Q297.4 61.4 297.1 63Q296.8 64.6 295.4 65.6Q293.9 66.6 290.4 66.6ZM297.4 38.5L305.6 38.5Q306.6 38.5 307.9 38Q309.2 37.5 310.2 36.3Q311.2 35.1 311.2 32.9Q311.2 31.3 310.4 30.1Q309.6 28.8 308.4 28.2Q307.1 27.4 305.5 27.4L297.4 27.4L297.4 38.5ZM337 66.7Q333.6 66.7 332.1 65.7Q330.7 64.6 330.4 63Q330.1 61.4 330.1 59.7L330.1 20.4Q330.1 16.4 331.6 15Q333.2 13.5 337.2 13.5L365 13.5Q366.8 13.5 368.3 13.8Q369.9 14.1 370.9 15.5Q372 17 372 20.5Q372 23.9 370.9 25.3Q369.9 26.8 368.3 27.1Q366.7 27.4 365 27.4L344 27.4L344 34.2L358.1 34.2Q359.8 34.2 361.2 34.5Q362.5 34.7 363.4 35.9Q364.2 37.1 364.2 40.2Q364.2 43 363.4 44.3Q362.5 45.6 361.1 45.8Q359.7 46 357.9 46L344 46L344 52.8L365 52.8Q366.8 52.8 368.3 53.1Q369.9 53.4 370.9 54.8Q372 56.3 372 59.8Q372 63.2 370.9 64.6Q369.9 66.1 368.3 66.4Q366.7 66.7 365 66.7L337 66.7ZM384.9 66.7Q381.5 66.7 380 65.7Q378.6 64.6 378.3 63Q378 61.4 378 59.7L378 20.4Q378 18.7 378.3 17.1Q378.6 15.5 380 14.5Q381.5 13.5 385 13.5Q388.5 13.5 389.8 14.5Q391.3 15.5 391.6 17.1Q391.9 18.7 391.9 20.5L391.9 54.8L410.4 54.8Q411.9 54.8 413.2 55.1Q414.5 55.3 415.4 56.6Q416.3 57.8 416.3 60.8Q416.3 63.6 415.4 64.9Q414.4 66.2 413.1 66.4Q411.8 66.7 410.3 66.7L384.9 66.7ZM427.6 66.7Q424.2 66.7 422.7 65.7Q421.3 64.6 421 63Q420.7 61.4 420.7 59.7L420.7 20.4Q420.7 18.7 421 17.1Q421.3 15.5 422.7 14.5Q424.2 13.5 427.7 13.5Q431.2 13.5 432.5 14.5Q434 15.5 434.3 17.1Q434.6 18.7 434.6 20.5L434.6 59.8Q434.6 61.4 434.3 63Q434 64.6 432.5 65.7Q431.1 66.7 427.6 66.7ZM479.6 13.4Q481 13.4 482.3 13.6Q483.6 13.9 484.4 15.1Q485.4 16.3 485.4 19.3Q485.4 22.1 484.4 23.4Q483.6 24.7 482.2 24.9Q480.9 25.1 479.5 25.1L469 25.1L469 59.9Q469 61.6 468.7 63.2Q468.4 64.7 467 65.7Q465.6 66.7 462.1 66.7Q458.8 66.7 457.3 65.7Q455.9 64.6 455.6 63.1Q455.3 61.5 455.3 59.8L455.3 25.1L444.8 25.1Q443.4 25.1 442 24.9Q440.7 24.6 439.8 23.4Q439 22.1 439 19.2Q439 16.3 439.8 15.1Q440.7 13.9 442.1 13.6Q443.5 13.4 444.8 13.4L479.6 13.4Z';

  function renderWordmarkSvg() {
    return `<svg class="hub-wordmark-svg" viewBox="14 8 486 64" role="img" aria-label="ESKARIPELIT">
      <path d="${WORDMARK_PATH}" fill="var(--wordmark-shadow)" transform="translate(4 4.5)" />
      <path d="${WORDMARK_PATH}" fill="url(#petrol-grain-pat)" stroke="var(--wordmark-stroke)" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke fill" />
    </svg>`;
  }

  function initHub() {
    const screenRoot = document.getElementById('hub-root');
    const overlayRoot = document.getElementById('asetukset-root');
    const stageHost = document.getElementById('game-stage-host');
    if (!screenRoot) return;
    if (overlayRoot) overlayRoot.innerHTML = '';

    if (window.location.hash && window.location.hash.startsWith('#peli=')) {
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch (_) {}
    }

    let hubMode = loadConfig().playMode === 'teacher' ? 'taulu' : 'teacher';
    let modeDrawerOpen = false;
    let openSetupGameId = null;
    let setupOpenRaf = 0;
    let setupOpenTimer = 0;
    let initialEntranceDone = false;
    let activeStage = null;
    let ignoringPopstate = false;
    let hubPebbleUnlockAt = 0;
    let kidPrepIdleTimer = 0;
    const pebbleAnims = new WeakMap();

    const HOLD_DURATION_MS = 2000;
    const LOCK_SLOP_PX = 32;
    const STAGE_READY_TIMEOUT_MS = 2500;
    const HUB_PEBBLE_COOLDOWN_MS = 450;
    const KID_PREP_IDLE_MS = 60 * 1000;
    const catalog = getCatalog();

    const MODE_META = {
      teacher: { label: 'Opettaja' },
      taulu: { label: 'Taulu' },
      'kid-prep': { label: 'Lapsitila' }
    };

    /* Mount persistent Hub DOM ONCE — never nuked on mode/toggle/setup changes! */
    const holdRingHtml = `<svg class="lock-hold-ring" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="24" /></svg>`;

    const triggerIconsHtml = `
      <span class="hub-mode-trigger-stack" aria-hidden="true">
        <span class="hub-mode-trigger-ico" data-trigger-ico="teacher">${ICON_TEACHER}</span>
        <span class="hub-mode-trigger-ico" data-trigger-ico="taulu">${ICON_TAULU}</span>
        <span class="hub-mode-trigger-ico" data-trigger-ico="kid-prep">${ICON_KID}</span>
      </span>`;

    const pebblesHtml = catalog.map((g, idx) => RisoShapes.btn({
      cls: `hub-stamp tint-${g.tint}`,
      attrs: `data-hub-act="pebble" data-game="${g.id}" style="--stagger-i:${idx}" aria-label="${g.title}" title="${g.title}"`,
      inner: `
        <div class="hub-stamp-art" aria-hidden="true">${window.EskariHubIcons.render(g.id)}</div>
        <span class="played-stamp hidden" data-stamp-for="${g.id}" aria-hidden="true">${ICON_CHECK}</span>
        <span class="kid-toggle-badge" data-hub-toggle="${g.id}" role="checkbox" aria-checked="true" aria-label="${g.title}: mukana">${ICON_CHECK}</span>`
    })).join('');

    screenRoot.innerHTML = `
      <main id="hub-screen" class="screen hub-screen">
        <div id="hub-offline-chip" class="hub-offline-chip" role="status" aria-hidden="true">
          <span>Offline valmis</span>${ICON_CHECK}
        </div>
        <div class="hub-top-corner">
          <div id="hub-mode-bar" class="hub-mode-bar" role="group" aria-label="Tila">
            <div id="hub-mode-drawer" class="hub-mode-drawer" aria-hidden="true">
              ${RisoShapes.btn({
                cls: 'hub-mode-ico',
                attrs: 'data-mode-btn="teacher" aria-label="Opettaja" title="Opettaja"',
                inner: ICON_TEACHER
              })}
              ${RisoShapes.btn({
                cls: 'hub-mode-ico',
                attrs: 'data-mode-btn="taulu" aria-label="Taulu" title="Taulu"',
                inner: ICON_TAULU
              })}
              ${RisoShapes.btn({
                cls: 'hub-mode-ico',
                attrs: 'data-mode-btn="kid-prep" aria-label="Lapsitila" title="Lapsitila"',
                inner: ICON_KID
              })}
            </div>
            ${RisoShapes.btn({
              cls: 'hub-mode-ico hub-mode-trigger',
              attrs: 'id="btn-hub-mode-toggle" aria-expanded="false" aria-label="Vaihda tilaa" title="Vaihda tilaa"',
              inner: triggerIconsHtml
            })}
          </div>
          ${RisoShapes.btn({
            cls: 'hub-lock-btn',
            attrs: 'id="btn-hub-lock" aria-label="Avaa opettajatila (pidä pohjassa)" title="Pidä pohjassa avataksesi"',
            inner: `${ICON_LOCK}${holdRingHtml}`
          })}
        </div>

        <div id="hub-inner" class="hub-inner" data-wide="false">
          <header class="hub-masthead">
            <div id="hub-mascot-stage" class="masthead-mascot-stage">
              <svg class="masthead-puddle" viewBox="0 0 240 200" aria-hidden="true">
                <path d="M26,124 C18,86 48,46 102,38 C158,30 214,62 220,112 C226,158 184,186 120,186 C62,186 33,158 26,124 Z" fill="var(--mist-puddle-back)" transform="translate(7 7)" />
                <path d="M22,122 C16,82 48,42 106,36 C164,30 214,66 218,116 C222,162 180,184 116,184 C58,184 28,158 22,122 Z" fill="var(--mist-puddle-front)" style="mix-blend-mode:multiply" />
                <path d="M22,122 C16,82 48,42 106,36 C164,30 214,66 218,116 C222,162 180,184 116,184 C58,184 28,158 22,122 Z" fill="url(#riso-grain-pat)" opacity="0.72" />
              </svg>
              <div class="masthead-mascot-wrap">
                <img class="masthead-mascot-img" src="${MASCOT_TREX_URL}" alt="Eskaripelit" decoding="sync" draggable="false" />
                <svg class="masthead-blink-overlay" viewBox="0 0 592 640" aria-hidden="true">
                  <circle class="blink-patch" cx="247" cy="104" r="31" />
                  <circle class="blink-grain" cx="247" cy="104" r="31" />
                  <path class="blink-line" d="M225 105 Q246 114 268 111" />
                  <circle class="blink-patch" cx="367" cy="150" r="32" />
                  <circle class="blink-grain" cx="367" cy="150" r="32" />
                  <path class="blink-line" d="M344 148 Q366 158 388 157" />
                </svg>
              </div>
            </div>
            <div class="hub-wordmark-wrap">
              ${renderWordmarkSvg()}
            </div>
          </header>

          <section id="hub-tray" class="hub-tray" aria-label="Pelivalikko">
            <div class="hub-tray-setup-bg" aria-hidden="true"></div>
            <div id="hub-tray-pebbles" class="hub-tray-pebbles">
              <nav id="hub-grid" class="hub-grid" aria-label="Valitse peli">
                ${pebblesHtml}
              </nav>
              <div id="hub-tray-footer" class="hub-tray-footer" aria-hidden="true">
                ${RisoShapes.btn({
                  cls: 'hub-nollaa-btn hidden',
                  attrs: 'id="btn-hub-nollaa" aria-label="Nollaa pelatut leimat"',
                  inner: `<span>Nollaa</span>${ICON_CHECK}`
                })}
                ${RisoShapes.btn({
                  cls: 'hub-valmis-btn',
                  attrs: 'id="btn-hub-valmis"',
                  inner: `${ICON_CHECK}<span>Valmis</span>`
                })}
              </div>
            </div>

            <div id="hub-tray-setup" class="hub-tray-setup" role="region" aria-label="Pelin asetukset" aria-hidden="true">
              <div class="setup-head">
                <div class="setup-title-wrap">
                  <div id="setup-thumb" class="setup-thumb" aria-hidden="true"></div>
                  <h2 id="setup-title" class="setup-title"></h2>
                  <span id="setup-mode-tag" class="setup-mode-tag hidden">Taulu</span>
                </div>
                ${RisoShapes.btn({
                  cls: 'setup-close-btn',
                  attrs: 'id="btn-setup-close" aria-label="Sulje"',
                  inner: ICON_CLOSE
                })}
              </div>
              <div id="setup-groups" class="setup-groups"></div>
              <div class="setup-footer">
                ${RisoShapes.btn({
                  cls: 'setup-launch-btn',
                  attrs: 'id="btn-setup-primary"',
                  inner: `${ICON_PLAY}<span>Aloita</span>`
                })}
              </div>
            </div>
          </section>
        </div>
      </main>`;

    const hubScreen = document.getElementById('hub-screen');
    const hubOfflineChip = document.getElementById('hub-offline-chip');
    const hubInner = document.getElementById('hub-inner');
    const hubModeBar = document.getElementById('hub-mode-bar');
    const hubModeDrawer = document.getElementById('hub-mode-drawer');
    const btnModeToggle = document.getElementById('btn-hub-mode-toggle');
    const hubMascotStage = document.getElementById('hub-mascot-stage');
    const hubTray = document.getElementById('hub-tray');
    const hubTrayPebbles = document.getElementById('hub-tray-pebbles');
    const hubGrid = document.getElementById('hub-grid');
    const hubTrayFooter = document.getElementById('hub-tray-footer');
    const hubTraySetup = document.getElementById('hub-tray-setup');
    const btnValmis = document.getElementById('btn-hub-valmis');
    const btnNollaa = document.getElementById('btn-hub-nollaa');
    const btnLock = document.getElementById('btn-hub-lock');
    const setupThumb = document.getElementById('setup-thumb');
    const setupTitle = document.getElementById('setup-title');
    const setupModeTag = document.getElementById('setup-mode-tag');
    const setupGroups = document.getElementById('setup-groups');
    const btnSetupClose = document.getElementById('btn-setup-close');
    const btnSetupPrimary = document.getElementById('btn-setup-primary');

    function syncOfflineChip() {
      const ready = isOfflineControlled();
      const visible = ready && !loadConfig().kidLocked && !activeStage;
      hubScreen.classList.toggle('is-offline-ready', ready);
      if (hubOfflineChip) {
        hubOfflineChip.setAttribute('aria-hidden', String(!visible));
      }
    }
    swReadyListeners.add(syncOfflineChip);
    syncOfflineChip();

    hubModeDrawer.inert = true;
    hubTrayFooter.inert = true;
    hubTraySetup.inert = true;
    if (stageHost) stageHost.inert = true;

    const pebbleNodes = Array.from(screenRoot.querySelectorAll('[data-hub-act="pebble"]'));
    const triggerIcoNodes = Array.from(btnModeToggle.querySelectorAll('[data-trigger-ico]'));
    const drawerModeBtns = Array.from(hubModeDrawer.querySelectorAll('[data-mode-btn]'));

    let renderedSetupGameId = null;
    let modeDrawerCloseTimer = 0;

    function clearKidPrepIdleTimer() {
      if (kidPrepIdleTimer) {
        clearTimeout(kidPrepIdleTimer);
        kidPrepIdleTimer = 0;
      }
    }

    function syncKidPrepIdleTimer() {
      clearKidPrepIdleTimer();
      const cfg = loadConfig();
      if (cfg.kidLocked || hubMode !== 'kid-prep' || activeStage) return;
      kidPrepIdleTimer = setTimeout(() => {
        kidPrepIdleTimer = 0;
        const latest = loadConfig();
        if (latest.kidLocked || hubMode !== 'kid-prep' || activeStage) return;
        setModeDrawerOpen(false);
        closeBlobSetup();
        latest.kidLocked = true;
        saveConfig(latest, { deferStorage: true });
        syncHubState({ animateFlip: true });
      }, KID_PREP_IDLE_MS);
    }

    function syncModeDrawerVisibility() {
      for (const btn of drawerModeBtns) {
        const isCurrent = btn.dataset.modeBtn === hubMode;
        btn.classList.toggle('is-drawer-hidden', isCurrent);
        btn.setAttribute('aria-pressed', 'false');
      }
    }

    function setModeDrawerOpen(open) {
      const nextOpen = Boolean(open);
      clearTimeout(modeDrawerCloseTimer);
      modeDrawerCloseTimer = 0;
      if (nextOpen) {
        syncModeDrawerVisibility();
      }
      modeDrawerOpen = nextOpen;
      const isLocked = loadConfig().kidLocked;
      hubModeBar.classList.toggle('is-expanded', modeDrawerOpen);
      hubModeDrawer.setAttribute('aria-hidden', String(!modeDrawerOpen));
      hubModeDrawer.inert = !modeDrawerOpen || isLocked;
      btnModeToggle.setAttribute('aria-expanded', String(modeDrawerOpen));
      if (!nextOpen) {
        const tk = motionTokens();
        if (tk.motion === 0) {
          syncModeDrawerVisibility();
        } else {
          modeDrawerCloseTimer = setTimeout(() => {
            modeDrawerCloseTimer = 0;
            if (!modeDrawerOpen) syncModeDrawerVisibility();
          }, tk.quick + 40);
        }
      }
    }

    /* GPU-Only FLIP for Pebble Layout Changes (Lock <-> Unlock with Curated Subsets) */
    function animatePebbleFlip(mutate) {
      const tk = motionTokens();
      const canAnimate = tk.motion !== 0 && typeof Element.prototype.animate === 'function';
      const beforeRects = new Map();

      if (canAnimate) {
        for (const btn of pebbleNodes) {
          const prevAnim = pebbleAnims.get(btn);
          if (prevAnim) {
            prevAnim.cancel();
            pebbleAnims.delete(btn);
          }
          if (!btn.classList.contains('is-hidden-game')) {
            beforeRects.set(btn, btn.getBoundingClientRect());
          }
        }
      }

      mutate();

      if (!canAnimate) return;

      for (const btn of pebbleNodes) {
        if (btn.classList.contains('is-hidden-game')) continue;
        const after = btn.getBoundingClientRect();
        if (after.width <= 0 || after.height <= 0) continue;

        const before = beforeRects.get(btn);
        let anim = null;
        if (before && before.width > 0 && before.height > 0) {
          const dx = before.left - after.left;
          const dy = before.top - after.top;
          const sx = before.width / after.width;
          const sy = before.height / after.height;
          if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5 || Math.abs(sx - 1) > 0.01 || Math.abs(sy - 1) > 0.01) {
            anim = btn.animate(
              [
                { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})` },
                { transform: 'translate3d(0, 0, 0) scale(1, 1)' }
              ],
              { duration: tk.settle, easing: tk.easeOut }
            );
          }
        } else {
          anim = btn.animate(
            [
              { opacity: 0, transform: 'scale(0.86)' },
              { opacity: 1, transform: 'scale(1)' }
            ],
            { duration: tk.quick, easing: tk.easeOut }
          );
        }

        if (anim) {
          pebbleAnims.set(btn, anim);
          anim.finished.then(() => {
            if (pebbleAnims.get(btn) === anim) pebbleAnims.delete(btn);
          }, () => {
            if (pebbleAnims.get(btn) === anim) pebbleAnims.delete(btn);
          });
        }
      }
    }

    function mountSetupGroups(gameId) {
      const game = catalog.find(g => g.id === gameId);
      if (!game) return;
      renderedSetupGameId = gameId;

      const html = (game.groups || []).map((grp) => {
        if (grp.type === 'kuvat') {
          const colsCls = grp.cols === 4 ? 'kuvat-grid kuvat-grid--4' : 'kuvat-grid kuvat-grid--5';
          const tiles = grp.opts.map((opt) => RisoShapes.btn({
            cls: 'kuva-tile',
            attrs: `data-opt-act="toggle-kuva" data-game="${game.id}" data-key="${grp.key}" data-val="${opt.id}" aria-pressed="false"`,
            inner: `<span class="kuva-check" aria-hidden="true">${ICON_CHECK}</span>${FORMAT_ICONS[opt.id] || ''}<span>${opt.label}</span>`
          })).join('');
          return `<div class="setup-group" data-group-key="${grp.key}"><div class="setup-group-label">${grp.label}</div><div class="${colsCls}">${tiles}</div></div>`;
        }

        const pills = grp.opts.map((opt) => {
          const ariaLbl = opt.ariaLabel ? `aria-label="${opt.ariaLabel}"` : '';
          const inner = opt.icon === 'infinity' ? ICON_INFINITY : opt.l;
          return RisoShapes.btn({
            cls: 'seg-pill',
            attrs: `data-opt-act="set-opt" data-game="${game.id}" data-key="${grp.key}" data-val="${opt.v}" aria-pressed="false" ${ariaLbl}`,
            inner
          });
        }).join('');
        return `<div class="setup-group" data-group-key="${grp.key}"><div class="setup-group-label">${grp.label}</div><div class="seg-row">${pills}</div></div>`;
      }).join('');

      setupGroups.innerHTML = html;
      wireSetupGroupButtons();
    }

    function syncSetupGroups(gameId) {
      const cfg = loadConfig();
      const game = catalog.find(g => g.id === gameId);
      if (!game) return;
      const selCfg = cfg.games[game.id] || {};

      for (const grp of game.groups || []) {
        const groupEl = setupGroups.querySelector(`[data-group-key="${grp.key}"]`);
        if (!groupEl) continue;
        const visible = typeof grp.visibleWhen === 'function' ? grp.visibleWhen(selCfg) : true;
        groupEl.classList.toggle('hidden', !visible);

        if (grp.type === 'kuvat') {
          const forced = typeof grp.forcedWhen === 'function' ? grp.forcedWhen(selCfg) : null;
          const activeSet = new Set(forced || selCfg[grp.key] || []);
          groupEl.querySelectorAll('[data-opt-act="toggle-kuva"]').forEach((btn) => {
            const val = btn.dataset.val;
            const lockedOut = typeof grp.disabledWhen === 'function' && grp.disabledWhen(selCfg, val);
            const on = activeSet.has(val);
            btn.classList.toggle('is-active', on);
            btn.classList.toggle('is-locked', lockedOut);
            btn.disabled = lockedOut;
            btn.setAttribute('aria-pressed', String(on));
          });
        } else {
          groupEl.querySelectorAll('[data-opt-act="set-opt"]').forEach((btn) => {
            const val = btn.dataset.val;
            const isDisabled = typeof grp.disabledWhen === 'function' && grp.disabledWhen(selCfg, val);
            const isActive = !isDisabled && selCfg[grp.key] === val;
            btn.classList.toggle('is-active', isActive);
            btn.disabled = isDisabled;
            btn.setAttribute('aria-pressed', String(isActive));
          });
        }
      }
    }

    function renderSetupGroups(gameId) {
      if (renderedSetupGameId !== gameId) {
        mountSetupGroups(gameId);
      }
      syncSetupGroups(gameId);
    }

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
          syncSetupGroups(gid);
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
          syncSetupGroups(gid);
        });
      });
    }

    function openBlobSetup(gameId) {
      const game = catalog.find(g => g.id === gameId);
      if (!game) return;
      setModeDrawerOpen(false);
      openSetupGameId = gameId;
      setLastGameId(gameId, { deferStorage: true });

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

      // Build/sync setup controls while still invisible (opacity: 0), then reveal cleanly after tactile press beat
      renderSetupGroups(gameId);

      clearTimeout(setupOpenTimer);
      setupOpenTimer = 0;
      if (setupOpenRaf) {
        cancelAnimationFrame(setupOpenRaf);
        setupOpenRaf = 0;
      }
      const tk = motionTokens();
      const beat = tk.motion === 0 ? 0 : Math.min(60, tk.pressIn);
      const revealSetup = () => {
        setupOpenRaf = requestAnimationFrame(() => {
          setupOpenRaf = 0;
          if (openSetupGameId !== gameId) return;
          hubTray.classList.add('is-setup-open');
          hubTraySetup.setAttribute('aria-hidden', 'false');
          hubTraySetup.inert = false;
          hubTrayPebbles.inert = true;
          hubTrayFooter.inert = true;
        });
      };
      if (beat > 0) {
        setupOpenTimer = setTimeout(() => {
          setupOpenTimer = 0;
          if (openSetupGameId !== gameId) return;
          revealSetup();
        }, beat);
      } else {
        revealSetup();
      }
    }

    function closeBlobSetup({ immediate = false } = {}) {
      if (setupOpenTimer) {
        clearTimeout(setupOpenTimer);
        setupOpenTimer = 0;
      }
      if (setupOpenRaf) {
        cancelAnimationFrame(setupOpenRaf);
        setupOpenRaf = 0;
      }
      if (!openSetupGameId && !hubTray.classList.contains('is-setup-open')) return;
      openSetupGameId = null;
      if (immediate) {
        hubTray.classList.add('is-instant-snap');
      }
      hubTray.classList.remove('is-setup-open');
      hubTraySetup.setAttribute('aria-hidden', 'true');
      hubTraySetup.inert = true;
      hubTrayPebbles.inert = false;
      const cfg = loadConfig();
      const isKidPrep = !cfg.kidLocked && hubMode === 'kid-prep';
      hubTrayFooter.inert = !isKidPrep;
      if (immediate) {
        void hubTray.offsetWidth;
        hubTray.classList.remove('is-instant-snap');
      }
    }

    /* Seamless Isolated-Iframe Game Stage Host (Zero-Flash Hub <-> Game Transitions) */
    function finalizeStageTeardown(stage) {
      if (!stage) return;
      clearTimeout(stage.hubExitTimer);
      clearTimeout(stage.setupSnapTimer);
      clearTimeout(stage.revealTimer);
      clearTimeout(stage.fallbackTimer);
      clearTimeout(stage.liveTimer);
      clearTimeout(stage.exitBeatTimer);
      clearTimeout(stage.hubInTimer);
      clearTimeout(stage.celebTimer);
      clearTimeout(stage.cleanupTimer);
      if (stage.frame && stage.frame.isConnected) {
        try {
          stage.frame.src = 'about:blank';
        } catch (_) {}
        stage.frame.remove();
      }
      stage.frame = null;
      if (activeStage === stage) {
        stageHost.classList.remove('is-visible', 'is-mounted', 'is-fallback');
        stageHost.setAttribute('aria-hidden', 'true');
        stageHost.inert = true;
        stageHost.textContent = '';
        hubScreen.inert = false;
        activeStage = null;
        hubPebbleUnlockAt = performance.now() + HUB_PEBBLE_COOLDOWN_MS;
        syncKidPrepIdleTimer();
        syncOfflineChip();
        setHubStageActive(false);
      }
    }

    function showStageFallback(stage) {
      if (!stage || stage !== activeStage || stage.closing || stage.errored) return;
      stage.errored = true;
      clearTimeout(stage.hubExitTimer);
      clearTimeout(stage.setupSnapTimer);
      clearTimeout(stage.revealTimer);
      clearTimeout(stage.fallbackTimer);
      clearTimeout(stage.liveTimer);

      if (stage.frame && stage.frame.isConnected) {
        try {
          stage.frame.src = 'about:blank';
        } catch (_) {}
        stage.frame.remove();
      }
      stage.frame = null;

      closeBlobSetup({ immediate: true });
      hubScreen.classList.add('is-game-active');
      hubScreen.inert = true;

      const overlay = document.createElement('div');
      overlay.className = 'stage-fallback-overlay';
      overlay.setAttribute('role', 'region');
      overlay.setAttribute('aria-label', 'Palaa päävalikkoon');
      overlay.innerHTML = `
        <div class="stage-fallback-card riso-card-surface">
          <img class="stage-fallback-mascot" src="${MASCOT_TREX_URL}" alt="Eskaripelit" decoding="async" draggable="false" />
          ${RisoShapes.btn({
            cls: 'end-icon-btn is-primary',
            attrs: 'data-fallback-act="home" aria-label="Päävalikko"',
            inner: ICON_HOME
          })}
        </div>`;

      const btnFallbackHome = overlay.querySelector('[data-fallback-act="home"]');
      bindFastTap(btnFallbackHome, () => {
        closeGameStage({ fromPopstate: false, immediate: true });
      }, { on: 'up' });

      stageHost.textContent = '';
      stageHost.appendChild(overlay);
      stage.revealed = true;
      stageHost.classList.add('is-mounted', 'is-visible', 'is-fallback');
      stageHost.setAttribute('aria-hidden', 'false');
      stageHost.inert = false;
    }

    function revealActiveStage(stage) {
      if (!stage || stage !== activeStage || stage.revealed || stage.closing || stage.errored) return;
      const tk = motionTokens();
      const minElapsed = tk.motion === 0 ? 0 : stage.pressBeat + tk.stageOut;
      const remaining = Math.max(0, minElapsed - (performance.now() - stage.launchedAt));
      clearTimeout(stage.revealTimer);
      stage.revealTimer = setTimeout(() => {
        if (!stage || stage !== activeStage || stage.revealed || stage.closing || stage.errored) return;
        stage.revealed = true;
        clearTimeout(stage.fallbackTimer);
        requestAnimationFrame(() => {
          if (!stage || stage !== activeStage || stage.closing || stage.errored) return;
          stageHost.classList.add('is-visible');
          stageHost.setAttribute('aria-hidden', 'false');
          stageHost.inert = false;
          try {
            if (stage.frame && stage.frame.contentWindow) {
              stage.frame.contentWindow.focus();
            }
          } catch (_) {}
          const inMs = motionTokens().stageIn;
          stage.liveTimer = setTimeout(() => {
            if (!stage || stage !== activeStage || stage.closing || stage.errored) return;
            try {
              if (stage.frame && stage.frame.contentWindow) {
                stage.frame.contentWindow.postMessage({ type: 'eskari:stage-live' }, window.location.origin);
              }
            } catch (_) {}
          }, inMs);
        });
      }, remaining);
    }

    function goToGame(gameId, { fromPopstate = false } = {}) {
      const game = catalog.find(g => g.id === gameId);
      if (!game) return;
      setLastGameId(gameId);
      flushPendingConfig();

      if (!stageHost || !window.location.protocol.startsWith('http')) {
        window.location.assign(`./games/${gameId}/index.html`);
        return;
      }
      if (activeStage) {
        if (activeStage.closing) {
          finalizeStageTeardown(activeStage);
        } else {
          return;
        }
      }

      clearKidPrepIdleTimer();
      setModeDrawerOpen(false);

      const frame = document.createElement('iframe');
      frame.className = 'game-stage-frame';
      frame.title = game.title;
      frame.setAttribute('allow', 'autoplay');
      frame.src = `./games/${gameId}/index.html`;

      stageHost.textContent = '';
      stageHost.appendChild(frame);
      stageHost.classList.add('is-mounted');
      stageHost.classList.remove('is-visible', 'is-fallback');
      stageHost.setAttribute('aria-hidden', 'true');
      stageHost.inert = true;

      const tk = motionTokens();
      const pressBeat = (tk.motion === 0 || fromPopstate) ? 0 : tk.pressIn;

      const stage = {
        gameId,
        frame,
        launchedAt: performance.now(),
        pressBeat,
        ready: false,
        revealed: false,
        errored: false,
        closing: false,
        hubExitTimer: 0,
        setupSnapTimer: 0,
        revealTimer: 0,
        fallbackTimer: 0,
        liveTimer: 0,
        exitBeatTimer: 0,
        hubInTimer: 0,
        celebTimer: 0,
        cleanupTimer: 0
      };
      activeStage = stage;
      setHubStageActive(true);
      syncOfflineChip();

      if (!fromPopstate) {
        try {
          window.history.pushState({ eskariGame: gameId }, '', `#peli=${encodeURIComponent(gameId)}`);
        } catch (_) {}
      }

      // Let the tactile press land cleanly before Hub glides out on the GPU
      stage.hubExitTimer = setTimeout(() => {
        if (activeStage === stage && !stage.closing) {
          hubScreen.classList.add('is-game-active');
          hubScreen.inert = true;
        }
      }, pressBeat);

      // Once Hub is completely invisible behind the game, snap any open setup card closed cleanly
      stage.setupSnapTimer = setTimeout(() => {
        if (activeStage === stage && !stage.closing) {
          closeBlobSetup({ immediate: true });
        }
      }, pressBeat + (tk.motion === 0 ? 0 : tk.stageOut + 40));

      frame.addEventListener('error', () => {
        if (activeStage === stage && !stage.closing) {
          showStageFallback(stage);
        }
      }, { once: true });

      // Never blindly reveal an unready iframe; show friendly T-Rex fallback on readiness timeout
      stage.fallbackTimer = setTimeout(() => {
        if (activeStage === stage && !stage.ready && !stage.closing) {
          showStageFallback(stage);
        }
      }, STAGE_READY_TIMEOUT_MS);
    }

    function closeGameStage({ fromPopstate = false, immediate = false } = {}) {
      const stage = activeStage;
      if (!stage || stage.closing) return;
      stage.closing = true;
      hubPebbleUnlockAt = performance.now() + HUB_PEBBLE_COOLDOWN_MS;
      clearTimeout(stage.hubExitTimer);
      clearTimeout(stage.setupSnapTimer);
      clearTimeout(stage.revealTimer);
      clearTimeout(stage.fallbackTimer);
      clearTimeout(stage.liveTimer);

      const tk = motionTokens();
      const reduced = tk.motion === 0;
      const exitBeat = (reduced || fromPopstate || immediate || !stage.revealed) ? 0 : tk.pressIn;

      const beginExit = () => {
        if (activeStage !== stage) return;

        // Snap-close any open setup & refresh Hub state cleanly while Hub is still at opacity: 0
        closeBlobSetup({ immediate: true });
        const celebration = bootHubState({ fromBfcache: true, deferCelebration: true });

        stageHost.classList.remove('is-visible');
        stageHost.setAttribute('aria-hidden', 'true');
        stageHost.inert = true;

        const hubInDelay = (reduced || !stage.revealed) ? 0 : tk.stageOut;
        const celebDelay = reduced ? 0 : hubInDelay + Math.round(tk.stageIn * 0.55);
        const teardownDelay = (reduced || !stage.revealed) ? 0 : tk.stageOut + 120;

        stage.hubInTimer = setTimeout(() => {
          hubScreen.classList.remove('is-game-active');
          hubScreen.inert = false;
          hubPebbleUnlockAt = Math.max(hubPebbleUnlockAt, performance.now() + HUB_PEBBLE_COOLDOWN_MS);
        }, hubInDelay);

        if (celebration && (celebration.justPlayedId || celebration.stationCompleteHop)) {
          stage.celebTimer = setTimeout(() => {
            triggerCelebration(celebration);
          }, celebDelay);
        }

        stage.cleanupTimer = setTimeout(() => {
          finalizeStageTeardown(stage);
        }, teardownDelay);
      };

      if (exitBeat > 0) {
        stage.exitBeatTimer = setTimeout(beginExit, exitBeat);
      } else {
        beginExit();
      }

      if (!fromPopstate) {
        if (window.history.state && window.history.state.eskariGame) {
          ignoringPopstate = true;
          window.history.back();
          setTimeout(() => { ignoringPopstate = false; }, 400);
        } else if (window.location.hash && window.location.hash.startsWith('#peli=')) {
          try {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          } catch (_) {}
        }
      }
    }

    window.addEventListener('message', (e) => {
      if (e.origin !== window.location.origin) return;
      if (!activeStage || !activeStage.frame || e.source !== activeStage.frame.contentWindow) return;
      const msg = e.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'eskari:game-ready') {
        if (activeStage.errored) return;
        clearTimeout(activeStage.fallbackTimer);
        activeStage.ready = true;
        revealActiveStage(activeStage);
      } else if (msg.type === 'eskari:game-error') {
        showStageFallback(activeStage);
      } else if (msg.type === 'eskari:exit-to-hub') {
        closeGameStage({ fromPopstate: false, immediate: Boolean(msg.immediate) });
      }
    });

    window.addEventListener('popstate', (e) => {
      if (ignoringPopstate) {
        ignoringPopstate = false;
        return;
      }
      const nextGame = e.state && e.state.eskariGame;
      if (activeStage && !nextGame) {
        closeGameStage({ fromPopstate: true });
      } else if (!activeStage && nextGame) {
        goToGame(nextGame, { fromPopstate: true });
      }
    });

    function triggerCelebration({ justPlayedId = null, stationCompleteHop = false } = {}) {
      if (justPlayedId) {
        const stamp = screenRoot.querySelector(`[data-stamp-for="${justPlayedId}"]`);
        if (stamp && !stamp.classList.contains('hidden')) {
          stamp.classList.remove('is-stamp-in');
          void stamp.offsetWidth;
          stamp.classList.add('is-stamp-in');
        }
      }
      if (stationCompleteHop) {
        hubMascotStage.classList.remove('is-station-hop');
        void hubMascotStage.offsetWidth;
        hubMascotStage.classList.add('is-station-hop');
      }
    }

    /* Update existing Hub DOM in place — ZERO full-page rebuild, ZERO innerHTML churn, ZERO layout height jump! */
    function syncHubState({ animateEntrance = false, justPlayedId = null, stationCompleteHop = false, animateFlip = false } = {}) {
      const applySync = () => {
        const cfg = loadConfig();
        const played = loadPlayed();
        const hiddenSet = new Set(cfg.hiddenIds);
        const visibleGames = getVisibleGames(cfg);
        const playedSet = new Set(played.playedIds);

        const isLocked = cfg.kidLocked;
        const isKidPrep = !isLocked && hubMode === 'kid-prep';
        const isTaulu = !isLocked && hubMode === 'taulu';

        const allVisiblePlayed = visibleGames.length >= 2 && visibleGames.every(g => playedSet.has(g.id));
        const enforceEachOnce = isLocked && visibleGames.length >= 2 && !allVisiblePlayed;
        const shownCount = isLocked ? visibleGames.length : catalog.length;
        const shownCols = shownCount > 6 ? Math.ceil(shownCount / 2) : 3;

        hubScreen.classList.toggle('is-kid-locked', isLocked);
        hubScreen.classList.toggle('is-kid-prep', isKidPrep);
        hubScreen.classList.toggle('is-taulu-mode', isTaulu);

        hubTray.classList.toggle('is-kid-prep', isKidPrep);
        hubTray.classList.toggle('is-taulu', isTaulu);

        // Keep compact 3-col tray for <= 6 games; expand row width ONLY for 7+ games
        hubInner.dataset.wide = shownCount > 6 ? 'true' : 'false';
        hubInner.style.setProperty('--hub-cols', String(shownCols));
        hubGrid.dataset.count = String(shownCount);

        hubTrayFooter.setAttribute('aria-hidden', String(!isKidPrep));
        hubTrayFooter.inert = !isKidPrep || Boolean(openSetupGameId);
        hubTraySetup.inert = !openSetupGameId;
        hubTrayPebbles.inert = Boolean(openSetupGameId);
        hubModeBar.setAttribute('aria-hidden', String(isLocked));
        hubModeBar.inert = isLocked;
        hubModeDrawer.inert = !modeDrawerOpen || isLocked;
        btnLock.setAttribute('aria-hidden', String(!isLocked));
        btnLock.inert = !isLocked;
        btnNollaa.classList.toggle('hidden', played.playedIds.length === 0);

        if (isLocked) setModeDrawerOpen(false);
        syncKidPrepIdleTimer();
        syncOfflineChip();

        // Subdued lock-weight mode trigger: toggle pre-mounted stacked icons (zero innerHTML rewrite)
        const activeMeta = MODE_META[hubMode] || MODE_META.teacher;
        for (const ico of triggerIcoNodes) {
          ico.classList.toggle('is-shown', ico.dataset.triggerIco === hubMode);
        }
        btnModeToggle.setAttribute('aria-label', `${activeMeta.label} (vaihda tilaa)`);
        btnModeToggle.setAttribute('title', `${activeMeta.label} – vaihda tilaa`);

        // Never swap drawer buttons while drawer is visibly fading closed
        if (!modeDrawerOpen && !modeDrawerCloseTimer) {
          syncModeDrawerVisibility();
        }

        // Mascot celebration hop
        hubMascotStage.classList.remove('is-station-hop');
        if (stationCompleteHop) {
          void hubMascotStage.offsetWidth;
          hubMascotStage.classList.add('is-station-hop');
        }

        // Patch each pebble in place (zero innerHTML rewrite)
        for (const btn of pebbleNodes) {
          const gid = btn.dataset.game;
          const game = catalog.find(g => g.id === gid);
          const isIncluded = !hiddenSet.has(gid);
          const isPlayed = (isLocked || isKidPrep) && playedSet.has(gid);
          const isJustPlayed = isLocked && justPlayedId === gid && isPlayed;
          const isRested = enforceEachOnce && isPlayed;
          const disableOff = isIncluded && visibleGames.length <= 1;

          btn.classList.toggle('is-hidden-game', isLocked && !isIncluded);
          btn.classList.toggle('is-excluded', isKidPrep && !isIncluded);
          btn.classList.toggle('is-rested', isRested);
          if (animateEntrance) {
            btn.classList.add('is-entering');
            btn.addEventListener('animationend', () => {
              btn.classList.remove('is-entering');
            }, { once: true });
          } else {
            btn.classList.remove('is-entering');
          }

          const ariaState = isKidPrep
            ? (isIncluded ? ' (mukana)' : ' (piilotettu)')
            : (isPlayed ? ' (pelattu)' : '');
          if (game) btn.setAttribute('aria-label', `${game.title}${ariaState}`);

          const stamp = btn.querySelector(`[data-stamp-for="${gid}"]`);
          if (stamp) {
            const showStamp = isPlayed && !isKidPrep;
            stamp.classList.toggle('hidden', !showStamp);
            stamp.classList.toggle('is-stamp-in', Boolean(showStamp && isJustPlayed));
          }

          const toggle = btn.querySelector(`[data-hub-toggle="${gid}"]`);
          if (toggle) {
            toggle.classList.toggle('is-on', isIncluded);
            toggle.classList.toggle('is-locked-on', disableOff);
            toggle.setAttribute('aria-checked', String(isIncluded));
            if (game) toggle.setAttribute('aria-label', `${game.title}: ${isIncluded ? 'mukana' : 'piilotettu'}`);
          }
        }
      };

      if (animateFlip) animatePebbleFlip(applySync);
      else applySync();
    }

    /* Wire persistent Hub events ONCE */
    const touchKidPrepActivity = () => {
      if (!activeStage && hubMode === 'kid-prep' && !loadConfig().kidLocked) {
        syncKidPrepIdleTimer();
      }
    };
    hubScreen.addEventListener('pointerdown', touchKidPrepActivity, { capture: true, passive: true });
    window.addEventListener('keydown', touchKidPrepActivity, { passive: true });

    bindFastTap(btnSetupClose, () => closeBlobSetup());
    bindFastTap(btnSetupPrimary, () => {
      if (!openSetupGameId) return;
      if (hubMode === 'kid-prep') closeBlobSetup();
      else goToGame(openSetupGameId);
    });

    // Clicking outside collapses mode drawer and/or folds open setup card
    const hubTopCorner = screenRoot.querySelector('.hub-top-corner');
    hubScreen.addEventListener('pointerdown', (e) => {
      if (!isValidPointerDown(e)) return;
      const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
      const inCorner = (hubTopCorner && path.includes(hubTopCorner)) || Boolean(e.target && e.target.closest && e.target.closest('.hub-top-corner'));
      const inTray = path.includes(hubTray) || Boolean(e.target && e.target.closest && e.target.closest('#hub-tray'));

      if (modeDrawerOpen && !inCorner) {
        setModeDrawerOpen(false);
      }
      if (openSetupGameId && !inTray && !inCorner) {
        closeBlobSetup();
      }
    });

    // Active mode button toggles collapsible drawer
    bindFastTap(btnModeToggle, () => {
      if (loadConfig().kidLocked) return;
      setModeDrawerOpen(!modeDrawerOpen);
    });

    // Drawer mode buttons switch mode & immediately collapse drawer
    drawerModeBtns.forEach((btn) => {
      bindFastTap(btn, () => {
        const next = btn.dataset.modeBtn;
        setModeDrawerOpen(false);
        if (next === hubMode) return;
        hubMode = next;
        const cfg = loadConfig();
        if (next === 'taulu') {
          cfg.playMode = 'teacher';
          saveConfig(cfg, { deferStorage: true });
        } else if (next === 'teacher') {
          cfg.playMode = 'player';
          saveConfig(cfg, { deferStorage: true });
        }
        closeBlobSetup();
        syncHubState();
      });
    });

    // Compact bottom-right Valmis & Nollaa ✓ inside tray
    bindFastTap(btnValmis, () => {
      setModeDrawerOpen(false);
      closeBlobSetup({ immediate: true });
      const cfg = loadConfig();
      cfg.kidLocked = true;
      saveConfig(cfg, { deferStorage: true });
      syncHubState({ animateFlip: true });
    });

    bindFastTap(btnNollaa, () => {
      clearPlayed();
      syncHubState();
    });

    // Corner toggle badges on pebbles (Lapsitila prep)
    screenRoot.querySelectorAll('[data-hub-toggle]').forEach((badge) => {
      badge.addEventListener('pointerdown', (e) => {
        if (!isValidPointerDown(e)) return;
        if (hubMode !== 'kid-prep' || loadConfig().kidLocked) return;
        e.preventDefault();
        e.stopPropagation();
        lastTouchTime = performance.now();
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
        saveConfig(cfg, { deferStorage: true });
        syncHubState();
      });
    });

    // Pebble clicks: 1-tap launch in Locked Kid Mode (or wiggle if rested), in-place blob setup otherwise
    pebbleNodes.forEach((btn) => {
      const gameId = btn.dataset.game;
      bindFastTap(btn, (e) => {
        if (e && e.target && e.target.closest('[data-hub-toggle]')) return;
        const cfg = loadConfig();
        if (cfg.kidLocked) {
          const played = loadPlayed();
          const visibleGames = getVisibleGames(cfg);
          const playedSet = new Set(played.playedIds);
          const allVisiblePlayed = visibleGames.length >= 2 && visibleGames.every(g => playedSet.has(g.id));
          const enforceEachOnce = visibleGames.length >= 2 && !allVisiblePlayed;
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
      }, { guard: () => !activeStage && performance.now() >= hubPebbleUnlockAt });
    });

    // Hold-to-unlock 🔒 padlock (Option A: unlocks directly into Lapsitila prep, zero-reflow GPU FLIP)
    (() => {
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
        btnLock.classList.remove('is-holding', 'pressed');
      };

      const unlockToKidPrep = () => {
        cancelHold();
        const cfg = loadConfig();
        cfg.kidLocked = false;
        saveConfig(cfg, { deferStorage: true });
        hubMode = 'kid-prep';
        syncHubState({ animateFlip: true });
      };

      const insideLock = (ev) => {
        const r = btnLock.getBoundingClientRect();
        return ev.clientX >= r.left - LOCK_SLOP_PX && ev.clientX <= r.right + LOCK_SLOP_PX
          && ev.clientY >= r.top - LOCK_SLOP_PX && ev.clientY <= r.bottom + LOCK_SLOP_PX;
      };

      btnLock.addEventListener('pointerdown', (e) => {
        if (!isValidPointerDown(e)) return;
        if (activeId !== null) return;
        e.preventDefault();
        lastTouchTime = performance.now();
        cancelHold();
        activeId = e.pointerId;
        btnLock.classList.add('pressed', 'is-holding');

        const onMove = (ev) => {
          if (ev.pointerId !== activeId) return;
          if (!insideLock(ev)) cancelHold();
        };
        const onEnd = (ev) => {
          if (ev.type !== 'blur' && ev.pointerId !== activeId) return;
          lastTouchTime = performance.now();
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
    })();

    function bootHubState({ fromBfcache = false, deferCelebration = false } = {}) {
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

      const allVisiblePlayed = cfg.kidLocked && visibleIds.length >= 2 && visibleIds.every(id => playedSet.has(id));
      let stationCompleteHop = false;
      if (allVisiblePlayed && !played.stationCelebrated) {
        stationCompleteHop = true;
        played.stationCelebrated = true;
        savePlayed(played);
      }

      const shouldAnimate = !initialEntranceDone && !fromBfcache;
      initialEntranceDone = true;
      syncHubState({
        animateEntrance: shouldAnimate,
        justPlayedId: deferCelebration ? null : justPlayedId,
        stationCompleteHop: deferCelebration ? false : stationCompleteHop
      });
      return { justPlayedId, stationCompleteHop };
    }

    window.addEventListener('pageshow', (e) => {
      if (e.persisted) bootHubState({ fromBfcache: true });
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (activeStage && activeStage.errored) {
          e.preventDefault();
          closeGameStage({ fromPopstate: false, immediate: true });
        } else if (!activeStage && openSetupGameId) {
          e.preventDefault();
          closeBlobSetup();
        }
      }
    });

    /* Calm, natural Hub T-Rex eye-blink scheduler (pauses when hidden, playing, or reduced-motion) */
    (() => {
      let blinkWaitTimer = 0;
      let blinkHoldTimer = 0;

      const clearBlinkTimers = () => {
        clearTimeout(blinkWaitTimer);
        clearTimeout(blinkHoldTimer);
        blinkWaitTimer = 0;
        blinkHoldTimer = 0;
        hubMascotStage.classList.remove('is-blinking');
      };

      const scheduleNextBlink = (delayMs) => {
        clearTimeout(blinkWaitTimer);
        if (document.hidden || prefersReducedMotion()) return;
        const wait = typeof delayMs === 'number'
          ? delayMs
          : (4600 + Math.round(Math.random() * 3400));
        blinkWaitTimer = setTimeout(() => {
          blinkWaitTimer = 0;
          if (document.hidden || prefersReducedMotion()) return;
          if (activeStage || openSetupGameId) {
            scheduleNextBlink(3200);
            return;
          }
          const holdMs = Math.max(110, motionMs('--dur-blink') || 150);
          hubMascotStage.classList.add('is-blinking');
          blinkHoldTimer = setTimeout(() => {
            blinkHoldTimer = 0;
            hubMascotStage.classList.remove('is-blinking');
            // Occasional natural double-blink (~16%)
            if (Math.random() < 0.16 && !document.hidden && !activeStage && !openSetupGameId) {
              blinkWaitTimer = setTimeout(() => {
                blinkWaitTimer = 0;
                if (document.hidden || prefersReducedMotion() || activeStage || openSetupGameId) {
                  scheduleNextBlink();
                  return;
                }
                hubMascotStage.classList.add('is-blinking');
                blinkHoldTimer = setTimeout(() => {
                  blinkHoldTimer = 0;
                  hubMascotStage.classList.remove('is-blinking');
                  scheduleNextBlink();
                }, Math.round(holdMs * 0.85));
              }, 210);
            } else {
              scheduleNextBlink();
            }
          }, holdMs);
        }, wait);
      };

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) clearBlinkTimers();
        else scheduleNextBlink(2600);
      });

      if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
        reducedMotionQuery.addEventListener('change', () => {
          if (prefersReducedMotion()) clearBlinkTimers();
          else scheduleNextBlink(2600);
        });
      }

      scheduleNextBlink(3400);
    })();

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
    ICON_INFINITY,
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
    isStageLive,
    isValidPointerDown,
    isGhostClick,
    createAdvanceGate,
    waitForReady,
    goHome,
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
