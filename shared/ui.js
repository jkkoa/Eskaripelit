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
    const nodes = document.querySelectorAll('.answer-dock > :not(.hidden)');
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
    if (stageLiveCallbacks.length === 0) return;
    // The fade-in still has a moment left when input opens
    setTimeout(() => {
      for (const fn of stageLiveCallbacks.splice(0)) fn();
    }, motionMs('--dur-stage-in') || 360);
  }

  /* Background preparation (next pictures, sounds) waits until the game has finished opening:
     Safari has no requestIdleCallback, so "idle" work would otherwise land in the middle of the fade-in */
  const stageLiveCallbacks = [];

  function afterStageLive(fn) {
    if (isStageLive()) fn();
    else stageLiveCallbacks.push(fn);
  }

  let gameStarted = false;
  let onPreparedLaunch = null;

  /* The Hub loads a game out of sight before it is started, and removes this mark from its iframe at launch */
  function isPreparedAhead() {
    try {
      return Boolean(window.frameElement && window.frameElement.hasAttribute('data-prepared'));
    } catch (_) {
      return false;
    }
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
            gameStarted = true;
            try {
              window.parent.postMessage({ type: 'eskari:game-ready' }, window.location.origin);
            } catch (_) {}
            const liveFallbackMs = (motionMs('--dur-stage-out') || 180) + (motionMs('--dur-stage-in') || 360) + 280
              + 500; // the Hub's STAGE_WARM_MAX_MS
            const startLiveFallback = () => setTimeout(markStageLive, liveFallbackMs);
            // Prepared ahead by the Hub and not opened yet: the fallback counts from the real launch
            if (isPreparedAhead()) onPreparedLaunch = startLiveFallback;
            else startLiveFallback();
          });
        });
      });
  }

  if (IS_EMBEDDED_GAME) {
    let gameErrorSent = false;
    // Only a failed START is fatal. Once a round is running, a stray error must never close a child's game
    // (⌂ always works), and browser notices such as ResizeObserver loops or aborted promises are never fatal.
    const reportGameError = (reason) => {
      if (gameStarted || gameErrorSent || exitingToHub) return;
      if (/^ResizeObserver loop/.test(String(reason || ''))) return;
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
    // A script that failed to download does not bubble: catch it here so a dead game is never revealed
    window.addEventListener('error', (e) => {
      if (e.target instanceof HTMLScriptElement) reportGameError(`Script failed to load: ${e.target.src}`);
    }, true);
    window.addEventListener('unhandledrejection', (e) => {
      const r = e.reason;
      if (r && r.name === 'AbortError') return;
      reportGameError((r && r.message) ? r.message : r);
    });

    window.addEventListener('message', (e) => {
      if (e.origin !== window.location.origin) return;
      if (e.data && e.data.type === 'eskari:stage-live') {
        markStageLive();
      } else if (e.data && e.data.type === 'eskari:launch' && onPreparedLaunch) {
        onPreparedLaunch();
        onPreparedLaunch = null;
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


  const ICON_TEACHER = `
    <svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true">
      <polygon points="12 4.5 2.5 9.5 12 14.5 21.5 9.5 12 4.5"></polygon>
      <path d="M6.5 12v4.6c0 1.4 2.5 2.6 5.5 2.6s5.5-1.2 5.5-2.6V12"></path>
      <path d="M20.5 10.2v5.3"></path>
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
        <path class="bead-top" d="${s.d}" />
        <path class="bead-stroke" d="${s.d}" />
      </svg></span>`;
    }

    function beatBead(idx) {
      const s = PATHS[`bead-${idx % 5}`];
      return `<span class="beat-bead" aria-hidden="true"><svg viewBox="${s.vb}">
        <path d="${s.d}" fill="var(--brand)" />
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

    return { PATHS, btn, sheet, bead, beatBead, decorateBtn, decorateCardSurface, setBtnContent };
  })();

  /* ========================================================================
     UNIFIED GAME PAPER-CUTOUT CHROME (NO SOY-INK GRAIN OR CORNER CUTOUTS)
     ======================================================================== */
  function injectGrainDefs() {}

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
      if (btn.matches('.sym-btn, .btn-taputa, .btn-primary, .btn-brand, .btn-next, .btn-secondary')) {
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
    base.kidLocked = cfg.kidLocked;
    if (cfg.kidLocked && base.round === 'vapaa') {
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

  const HUB_QUIET_MS = 20 * 1000;
  const HUB_QUIET_RECHECK_MS = 5 * 1000;
  const SW_UPDATE_CHECK_MS = 60 * 60 * 1000;
  let hubIsResting = () => true;
  let lastHubActivityAt = -Infinity;
  let quietCheckTimer = 0;
  let pendingSWRegister = null;

  const noteHubActivity = () => { lastHubActivityAt = performance.now(); };

  // Quiet = no game, no open setup sheet / drawer / Lapsitila prep, and nobody touching the Hub right now
  function isHubQuiet() {
    if (hubStageActive || !hubIsResting()) return false;
    return document.hidden || performance.now() - lastHubActivityAt >= HUB_QUIET_MS;
  }

  function maybeActivateWaitingSW() {
    clearTimeout(quietCheckTimer);
    quietCheckTimer = 0;
    if (reloadingForSWUpdate || (!pendingReloadOnHubReturn && !waitingSW)) return;
    if (!isHubQuiet()) {
      quietCheckTimer = setTimeout(maybeActivateWaitingSW, HUB_QUIET_RECHECK_MS);
      return;
    }
    if (pendingReloadOnHubReturn) {
      reloadingForSWUpdate = true;
      window.location.reload();
      return;
    }
    const worker = waitingSW;
    waitingSW = null;
    try {
      worker.postMessage({ type: 'SKIP_WAITING' });
    } catch (_) {}
  }

  function setHubStageActive(active) {
    hubStageActive = Boolean(active);
    if (!hubStageActive) {
      noteHubActivity();
      flushPendingSWRegister();
      maybeActivateWaitingSW();
    }
  }

  function flushPendingSWRegister() {
    const register = pendingSWRegister;
    pendingSWRegister = null;
    if (register) register();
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
      if (!hadController) {
        hadController = true;
        return;
      }
      pendingReloadOnHubReturn = true;
      maybeActivateWaitingSW();
    });

    window.addEventListener('pointerdown', noteHubActivity, { capture: true, passive: true });
    window.addEventListener('keydown', noteHubActivity, { capture: true, passive: true });

    // Classroom iPads keep the app open for days: look for a new version when it returns to the foreground
    let registration = null;
    let lastUpdateCheckAt = Date.now();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        maybeActivateWaitingSW();
        return;
      }
      if (registration && Date.now() - lastUpdateCheckAt >= SW_UPDATE_CHECK_MS) {
        lastUpdateCheckAt = Date.now();
        whenNoGameOpens(() => registration.update().catch(() => {}), 4000);
      }
    });

    const register = () => {
      navigator.serviceWorker.register(swPath).then((reg) => {
        registration = reg;
        watchRegistration(reg);
      }).catch(() => {});
    };

    // Runs once no game is opening: right away in a resting Hub, otherwise after the game has opened
    const whenNoGameOpens = (fn, delayMs) => {
      pendingSWRegister = fn;
      setTimeout(() => {
        if (!hubStageActive) flushPendingSWRegister();
      }, delayMs);
    };

    window.addEventListener('load', () => {
      // First visit: a game tapped right away gets the whole connection before offline precaching starts.
      // Later visits: installing a new version re-reads every file, so leave time to open a game first.
      whenNoGameOpens(register, navigator.serviceWorker.controller ? 4000 : 1500);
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
      stageOut: motionMs('--dur-stage-out') || 180,
      stageIn: motionMs('--dur-stage-in') || 360,
      turnOut: motionMs('--dur-turn-out') || 210,
      turnIn: motionMs('--dur-turn-in') || 460,
      swapOut: motionMs('--dur-swap-out') || 150,
      morph: motionMs('--dur-morph') || 240,
      motion: motionVal,
      riseMd: 10 * motionVal,
      easeOut: cs.getPropertyValue('--ease-out').trim() || 'cubic-bezier(0.22, 1, 0.36, 1)',
      easeSoft: cs.getPropertyValue('--ease-soft').trim() || 'cubic-bezier(0.3, 0, 0.3, 1)',
      easeIn: cs.getPropertyValue('--ease-stage-out').trim() || 'cubic-bezier(0.4, 0, 0.2, 1)'
    };
    return tokenCache;
  }
  if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', () => { tokenCache = null; });
  }

  /* ========================================================================
     FADE-THROUGH CONTENT SWAP (old content fully out, then new content in)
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
    node.style.removeProperty('transition');
    node.style.removeProperty('pointer-events');
  }

  function clearSwap(target) {
    const nodes = (Array.isArray(target) ? target : [target]).filter(Boolean);
    for (const node of nodes) clearSwapNode(node);
  }

  /* A cloned <img> may paint empty until it is decoded again: decode it with the frame instead */
  function decodeCloneSync(ghost) {
    const imgs = ghost instanceof HTMLImageElement ? [ghost] : ghost.querySelectorAll('img');
    imgs.forEach((img) => { img.decoding = 'sync'; });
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
    decodeCloneSync(ghost);
    ghost.removeAttribute('id');
    ghost.querySelectorAll('[id]').forEach((n) => {
      if (!n.closest('svg')) n.removeAttribute('id');
    });
    ghost.classList.add('swap-ghost');
    const card = node.closest('.stage-card, .compare-card');
    if (card) {
      if (card.classList.contains('state-correct')) ghost.classList.add('from-correct');
      if (card.classList.contains('state-retry')) ghost.classList.add('from-retry');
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

  let dockDelayTimer = 0;

  function delayDockEntrance(dock, delayMs) {
    clearTimeout(dockDelayTimer);
    dock.style.setProperty('--dock-enter-delay', `${delayMs}ms`);
    dockDelayTimer = setTimeout(() => {
      dock.style.removeProperty('--dock-enter-delay');
    }, delayMs + motionTokens().turnIn + 30);
  }

  /* Games switch dock buttons by toggling .hidden, which alone would blink the old ones out in a single frame.
     This fades a copy of whatever just got hidden, and the new buttons enter once it is gone. */
  function initDockFade() {
    const dock = document.querySelector('.game-screen .answer-dock');
    if (!dock || typeof MutationObserver !== 'function' || typeof dock.animate !== 'function') return;

    const observer = new MutationObserver((records) => {
      const oldClass = new Map();
      for (const { target, oldValue } of records) {
        if (target.parentElement === dock && !oldClass.has(target)) oldClass.set(target, oldValue || '');
      }
      if (oldClass.size === 0) return;
      const tk = motionTokens();
      if (tk.motion === 0 || !isStageLive() || dock.getClientRects().length === 0) return;

      const isHidden = (n) => n.classList.contains('hidden');
      const wasHidden = (n) => (oldClass.has(n) ? oldClass.get(n).split(/\s+/).includes('hidden') : isHidden(n));
      const ghosts = [];

      for (const bar of Array.from(dock.children)) {
        if (bar.classList.contains('dock-ghost') || wasHidden(bar)) continue;
        if (!isHidden(bar)) continue;

        const ghost = bar.cloneNode(true);
        if (oldClass.has(bar)) ghost.className = oldClass.get(bar);
        ghost.classList.add('swap-ghost', 'dock-ghost');
        ghost.setAttribute('aria-hidden', 'true');
        ghost.inert = true;
        ghost.removeAttribute('id');
        ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
        ghosts.push(ghost);
      }
      if (ghosts.length === 0) return;

      delayDockEntrance(dock, tk.turnOut);
      for (const ghost of ghosts) {
        dock.appendChild(ghost);
        const remove = () => ghost.remove();
        ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: tk.turnOut, easing: tk.easeIn, fill: 'forwards' })
          .finished.then(remove, remove);
      }
    });
    observer.observe(dock, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
  }

  // After the first turn has been laid out, so setting up the game never fades anything
  if (document.readyState === 'complete') initDockFade();
  else window.addEventListener('load', initDockFade, { once: true });

  function beginSwap(target, { animate = true } = {}) {
    const nodes = (Array.isArray(target) ? target : [target]).filter(Boolean);
    const started = performance.now();
    const t = motionTokens();
    const outDur = t.turnOut;
    const entries = nodes.map((node) => {
      clearSwapNode(node);
      if (!animate || t.motion === 0) return { node, state: null };
      // No ghost when nothing was visible here: the new content still waits its turn and fades in with the rest
      const ghost = makeGhost(node);
      const parsedFrom = ghost ? parseFloat(ghost.dataset.fromOpacity) : 1;
      const fromOpacity = Number.isFinite(parsedFrom) ? parsedFrom : 1;
      const ghostAnim = ghost && typeof ghost.animate === 'function'
        ? ghost.animate(
            [
              { opacity: fromOpacity, transform: 'translate3d(0, 0, 0)' },
              { opacity: 0, transform: `translate3d(0, -${Math.round(t.riseMd * 0.35)}px, 0)` }
            ],
            { duration: outDur, easing: t.easeIn, fill: 'forwards' }
          )
        : null;
      // A CSS opacity transition on the node would show the new content early, on top of the old copy
      node.style.transition = 'none';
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
        const inDur = tk.turnIn;
        for (const { node, state } of entries) {
          if (!state || swapStates.get(node) !== state) continue;
          // Count from the old copy's own clock: on a slow frame it starts late, and the new content must wait for it
          const fadedFor = state.ghostAnim ? Number(state.ghostAnim.currentTime) || 0 : performance.now() - started;
          const enterDelay = Math.max(0, outDur - fadedFor);
          const isHiddenNow = node.classList.contains('hidden') || node.getClientRects().length === 0;
          node.style.removeProperty('opacity');
          if (!isHiddenNow && typeof node.animate === 'function') {
            state.reveal = node.animate(
              [
                { opacity: 0, transform: `translate3d(0, ${Math.round(tk.riseMd * 0.7)}px, 0)` },
                { opacity: 1, transform: 'translate3d(0, 0, 0)' }
              ],
              { duration: inDur, delay: enterDelay, easing: tk.easeSoft, fill: 'backwards' }
            );
            state.reveal.finished.then(() => {
              if (swapStates.get(node) === state) swapStates.delete(node);
            }, () => {});
          }
          state.timer = setTimeout(() => {
            state.blocking = false;
            node.style.removeProperty('transition');
            node.style.removeProperty('pointer-events');
            if (!state.reveal && swapStates.get(node) === state) {
              swapStates.delete(node);
            }
          }, enterDelay + 16);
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

  const CHOSEN_HOLD_MS = 240;

  /* Let the Sage "chosen" pop be seen before the dock swaps to → (shorter than every 450 ms advance gate) */
  function showChosenThen(btn, swapDock) {
    markChosen(btn);
    const hold = btn && motionTokens().motion !== 0 ? CHOSEN_HOLD_MS : 0;
    if (hold === 0) {
      swapDock();
      return;
    }
    setTimeout(() => {
      // A new turn has already reset the dock: never swap it back
      if (btn.isConnected && btn.classList.contains('is-chosen')) swapDock();
    }, hold);
  }

  /* Calm ochre retry state whose nudge replays on every miss, not only the first */
  function showRetry(card) {
    if (!card) return;
    if (!card.classList.contains('state-retry')) {
      card.classList.add('state-retry');
      return;
    }
    card.style.animation = 'none';
    void card.offsetWidth;
    card.style.removeProperty('animation');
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

    const hadBeads = container.children.length > 0;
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
      const wasDone = bead.classList.contains('done');
      const nowDone = i < completed;
      bead.classList.toggle('done', nowDone);
      bead.classList.toggle('current', i === completed);
      if (hadBeads && !wasDone && nowDone) {
        bead.classList.remove('is-just-done');
        void bead.offsetWidth;
        bead.classList.add('is-just-done');
      } else if (!nowDone) {
        bead.classList.remove('is-just-done');
      }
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
    host.classList.remove('is-overlay-closing', 'is-end-closing');
  }

  /* Resize the stage card smoothly around a layout change (its contents are faded out meanwhile) */
  function morphCard(card, applyLayout) {
    const tk = motionTokens();
    if (tk.motion === 0 || typeof card.animate !== 'function') {
      applyLayout();
      return;
    }
    const from = card.getBoundingClientRect();
    applyLayout();
    const to = card.getBoundingClientRect();
    if (from.width === 0 || to.width === 0) return;
    const dx = (from.left + from.right - to.left - to.right) / 2;
    const dy = (from.top + from.bottom - to.top - to.bottom) / 2;
    // left/top rather than transform: Safari runs transforms on another thread, out of step with width/height
    card.animate(
      [
        { width: `${from.width}px`, height: `${from.height}px`, maxWidth: 'none', flexShrink: 0, left: `${dx}px`, top: `${dy}px` },
        { width: `${to.width}px`, height: `${to.height}px`, maxWidth: 'none', flexShrink: 0, left: '0px', top: '0px' }
      ],
      { duration: tk.morph, easing: tk.easeOut }
    );
  }

  function markOverlayClosing(host, { delayMs = motionTokens().swapOut } = {}) {
    if (!host) return;
    clearOverlayClosing(host);
    const tk = motionTokens();
    if (tk.motion === 0) return;

    host.classList.add('is-overlay-closing');
    const cleanup = () => {
      clearTimeout(timer);
      host.removeEventListener('transitionend', onEnd);
      host.classList.remove('is-overlay-closing', 'is-end-closing');
      if (overlayCloseCleanups.get(host) === cleanup) {
        overlayCloseCleanups.delete(host);
      }
    };
    const onEnd = (e) => {
      if (e.target && e.target.parentElement === host && !e.target.classList.contains('in-card-overlay') && e.propertyName === 'opacity') {
        cleanup();
      }
    };
    const fallbackMs = tk.quick + delayMs + 60;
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
     ZERO-POPUP IN-CARD RISOGRAPH REWARD END SCREEN (Auto Each-Once -> Free Play)
     ======================================================================== */
  function renderEndRewardSvg() {
    const starPath = 'M110,43 C112.5,43 118.4,62.4 121.6,65.2 C124.8,68 145.6,69.8 147.6,72.8 C149.4,75.8 134.8,89.4 133.6,93.6 C132.4,97.8 136.4,117.4 133.4,120.2 C130.4,122.8 114.4,112.2 110,112.2 C105.6,112.2 89.6,122.8 86.6,120.2 C83.6,117.4 87.6,97.8 86.4,93.6 C85.2,89.4 70.6,75.8 72.4,72.8 C74.4,69.8 95.2,68 98.4,65.2 C101.6,62.4 107.5,43 110,43 Z';
    return `<svg class="end-reward-svg" viewBox="0 0 220 176" aria-hidden="true">
      <g class="reward-halo">
        <circle cx="110" cy="86" r="54" fill="var(--tile-sage)" />
      </g>
      <g class="reward-sunburst">
        <g class="sunburst-ray" style="--rx:8px;--ry:-11px;--ri:0">
          <line x1="137.0" y1="48.8" x2="148.8" y2="32.6" stroke="var(--cutout-coral)" stroke-width="4.5" stroke-linecap="round" />
        </g>
        <g class="sunburst-ray" style="--rx:13px;--ry:4px;--ri:1">
          <line x1="153.7" y1="100.2" x2="172.8" y2="106.4" stroke="var(--cutout-coral)" stroke-width="4.5" stroke-linecap="round" />
        </g>
        <g class="sunburst-ray" style="--rx:0px;--ry:14px;--ri:2">
          <line x1="110" y1="132" x2="110" y2="152" stroke="var(--cutout-coral)" stroke-width="4.5" stroke-linecap="round" />
        </g>
        <g class="sunburst-ray" style="--rx:-13px;--ry:4px;--ri:3">
          <line x1="66.3" y1="100.2" x2="47.2" y2="106.4" stroke="var(--cutout-coral)" stroke-width="4.5" stroke-linecap="round" />
        </g>
        <g class="sunburst-ray" style="--rx:-8px;--ry:-11px;--ri:4">
          <line x1="83.0" y1="48.8" x2="71.2" y2="32.6" stroke="var(--cutout-coral)" stroke-width="4.5" stroke-linecap="round" />
        </g>
        <g class="sunburst-ray" style="--rx:0px;--ry:-12px;--ri:1">
          <line x1="110" y1="34" x2="110" y2="22" stroke="var(--cutout-petrol)" stroke-width="3.4" stroke-linecap="round" opacity="0.65" />
        </g>
        <g class="sunburst-ray" style="--rx:11px;--ry:-4px;--ri:2">
          <line x1="159.5" y1="69.9" x2="170.9" y2="66.2" stroke="var(--cutout-petrol)" stroke-width="3.4" stroke-linecap="round" opacity="0.65" />
        </g>
        <g class="sunburst-ray" style="--rx:7px;--ry:10px;--ri:3">
          <line x1="140.6" y1="128.1" x2="147.6" y2="137.8" stroke="var(--cutout-petrol)" stroke-width="3.4" stroke-linecap="round" opacity="0.65" />
        </g>
        <g class="sunburst-ray" style="--rx:-7px;--ry:10px;--ri:4">
          <line x1="79.4" y1="128.1" x2="72.4" y2="137.8" stroke="var(--cutout-petrol)" stroke-width="3.4" stroke-linecap="round" opacity="0.65" />
        </g>
        <g class="sunburst-ray" style="--rx:-11px;--ry:-4px;--ri:0">
          <line x1="60.5" y1="69.9" x2="49.1" y2="66.2" stroke="var(--cutout-petrol)" stroke-width="3.4" stroke-linecap="round" opacity="0.65" />
        </g>
      </g>
      <g class="reward-star">
        <path d="${starPath}" fill="var(--ochre-deep)" transform="translate(0 4)" opacity="0.45" />
        <path d="${starPath}" fill="var(--cutout-yellow)" />
        <path d="M97,76 Q106,66 111,56" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" opacity="0.55" />
      </g>
    </svg>`;
  }

  function createEndScreen({ container, gameId, onReplay, compactMascot = false, hasGallery = false }) {
    if (container) container.classList.add('hidden');

    const { host, isCompare } = resolveInCardHost();
    const gameScreen = document.querySelector('.game-screen');
    if (!host) return { show: () => {}, hide: () => {}, canReplay: () => false, isReady: () => false, galleryGrid: null };

    const rewardCls = compactMascot ? 'end-reward end-reward--compact' : 'end-reward';
    const gallerySlot = hasGallery ? '<div id="gallery-grid" class="gallery-grid" role="list"></div>' : '';

    const endLayer = document.createElement('div');
    endLayer.className = `in-card-overlay in-card-end${hasGallery ? ' has-gallery' : ''}`;
    endLayer.setAttribute('role', 'region');
    endLayer.setAttribute('aria-label', 'Kierros valmis');
    endLayer.setAttribute('aria-hidden', 'true');
    endLayer.inert = true;
    endLayer.innerHTML = `
      <div class="${rewardCls}" aria-hidden="true">${renderEndRewardSvg()}</div>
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

    const rewardEl = endLayer.querySelector('.end-reward');
    const btnReplay = endLayer.querySelector('[data-end-act="replay"]');
    const btnHome = endLayer.querySelector('[data-end-act="home"]');
    const endGate = createAdvanceGate(450);
    let visualTimer = 0;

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
      host.classList.remove('is-end-exiting');
      host.classList.add('is-end-leaving');
      if (gameScreen) {
        gameScreen.classList.remove('is-exit-active');
        gameScreen.classList.add('is-round-ended');
      }
      if (container) container.classList.remove('hidden');
      endLayer.setAttribute('aria-hidden', 'false');
      endLayer.inert = false;
      const tk = motionTokens();
      afterFade(revealEnd);
      endGate.arm(tk.motion === 0 ? 450 : 450 + tk.swapOut);
    }

    /* Run once the current contents have faded out (right away under reduced motion) */
    function afterFade(fn) {
      clearTimeout(visualTimer);
      visualTimer = 0;
      const tk = motionTokens();
      if (tk.motion === 0) fn();
      else visualTimer = setTimeout(fn, tk.swapOut);
    }

    function setEndLayout(on) {
      if (!gameScreen) return;
      gameScreen.classList.toggle('is-end-layout', on);
      if (hasGallery) gameScreen.classList.toggle('is-end-gallery', on);
    }

    function revealEnd() {
      const apply = () => {
        host.classList.remove('is-end-leaving');
        host.classList.add('is-end-open');
        setEndLayout(true);
      };
      if (isCompare) {
        apply();
        host.classList.add('is-visible');
      } else {
        morphCard(host, apply);
      }
      if (rewardEl) {
        rewardEl.classList.remove('is-burst');
        void rewardEl.offsetWidth;
        rewardEl.classList.add('is-burst');
      }
    }

    function restoreStage() {
      const apply = () => {
        host.classList.remove('is-end-open', 'is-end-exiting');
        setEndLayout(false);
      };
      if (rewardEl) rewardEl.classList.remove('is-burst');
      if (isCompare) {
        apply();
        if (!host.classList.contains('is-exit-open')) host.classList.remove('is-visible');
        return;
      }
      const tk = motionTokens();
      const dock = gameScreen && gameScreen.querySelector('.answer-dock');
      if (dock && tk.motion !== 0) delayDockEntrance(dock, tk.morph);
      markOverlayClosing(host, { delayMs: tk.morph });
      if (tk.motion !== 0) host.classList.add('is-end-closing');
      morphCard(host, apply);
    }

    function hide() {
      const wasOpen = host.classList.contains('is-end-open');
      endGate.reset();
      clearTimeout(visualTimer);
      visualTimer = 0;
      host.classList.remove('is-end-leaving');
      if (gameScreen) gameScreen.classList.remove('is-round-ended');
      if (wasOpen) {
        host.classList.add('is-end-exiting');
        if (isCompare) host.classList.remove('is-visible');
        afterFade(restoreStage);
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
  function initHub() {
    const screenRoot = document.getElementById('hub-root');
    const stageHost = document.getElementById('game-stage-host');
    if (!screenRoot) return;

    if (window.location.hash && window.location.hash.startsWith('#peli=')) {
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch (_) {}
    }

    let hubMode = 'teacher';
    let modeDrawerOpen = false;
    let openSetupGameId = null;
    let setupOpenRaf = 0;
    let setupOpenTimer = 0;
    let setupSheetAnim = null;
    let setupSourceBtn = null;
    let setupOrigin = null;
    let initialEntranceDone = false;
    let activeStage = null;
    let ignoringPopstate = false;
    let hubPebbleUnlockAt = 0;
    let modeToggleUnlockAt = 0;
    let kidPrepIdleTimer = 0;
    const pebbleAnims = new WeakMap();
    hubIsResting = () => !activeStage && !openSetupGameId && !modeDrawerOpen && (hubMode !== 'kid-prep' || loadConfig().kidLocked);

    const HOLD_DURATION_MS = 2000;
    const LOCK_SLOP_PX = 32;
    const STAGE_READY_TIMEOUT_MS = 2500; // after the game document has loaded
    const STAGE_LOAD_TIMEOUT_MS = 20 * 1000; // slow network ceiling
    const STAGE_SLOW_CUE_MS = 1000; // later than a normal first open, or the Hub would dim and then fade right after
    const STAGE_LIVE_LEAD_MS = 120;
    const PREPARE_IDLE_MS = 1200; // after the Hub has appeared
    const PREPARE_RETURN_MS = 250;
    const PREPARE_AFTER_GAME_MS = 1500;
    const PREPARE_OPTION_MS = 350; // the teacher may tap several options in a row
    const STAGE_WARM_MAX_MS = 500; // never hold a ready game back longer than this
    const STAGE_SMOOTH_GAP_MS = 28;
    const STAGE_DOUBLE_TAP_GUARD_MS = 350; // the second tap of a double-tap must never land as an answer
    const HUB_PEBBLE_COOLDOWN_MS = 450;
    const MODE_TOGGLE_UNLOCK_GUARD_MS = 300;
    const KID_PREP_IDLE_MS = 60 * 1000;
    const catalog = getCatalog();

    const MODE_META = {
      teacher: { label: 'Opettaja' },
      'kid-prep': { label: 'Lapsitila' }
    };

    /* Mount persistent Hub DOM ONCE — never nuked on mode/toggle/setup changes! */
    const triggerIconsHtml = `
      <span class="hub-mode-trigger-stack" aria-hidden="true">
        <span class="hub-mode-trigger-ico" data-trigger-ico="teacher">${ICON_TEACHER}</span>
        <span class="hub-mode-trigger-ico" data-trigger-ico="kid-prep">${ICON_KID}</span>
      </span>`;

    const pebblesHtml = catalog.map((g, idx) => RisoShapes.btn({
      cls: `hub-stamp`,
      attrs: `data-hub-act="pebble" data-game="${g.id}" style="--stagger-i:${idx}" aria-label="${g.title}" title="${g.title}"`,
      inner: `
        <div class="hub-stamp-art" aria-hidden="true">${window.EskariHubIcons.render(g.id)}</div>
        <span class="hub-stamp-name" aria-hidden="true">${g.title}</span>
        <span class="played-stamp hidden" data-stamp-for="${g.id}" aria-hidden="true">${ICON_CHECK}</span>
        <span class="kid-toggle-badge" data-hub-toggle="${g.id}" role="checkbox" aria-checked="true" aria-label="${g.title}: mukana">${ICON_CHECK}</span>`
    })).join('');

    screenRoot.innerHTML = `
      <main id="hub-screen" class="screen hub-screen" aria-label="Eskaripelit">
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
            inner: ICON_LOCK
          })}
        </div>

        <div id="hub-stage" class="hub-stage">
          <div id="hub-grid-wrap" class="hub-grid-wrap">
            <nav id="hub-grid" class="hub-grid" aria-label="Valitse peli">
              ${pebblesHtml}
            </nav>
          </div>

          <div id="hub-setup-sheet" class="hub-setup-sheet" role="dialog" aria-modal="true" aria-labelledby="setup-title" aria-hidden="true">
            <div class="hub-setup-inner">
              <div class="setup-head">
                <div class="setup-title-wrap">
                  <div id="setup-thumb" class="setup-thumb" aria-hidden="true"></div>
                  <h2 id="setup-title" class="setup-title"></h2>
                </div>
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
          </div>
        </div>

        <div id="hub-prep-footer" class="hub-prep-footer" aria-hidden="true">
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
      </main>`;

    const hubScreen = document.getElementById('hub-screen');
    const hubModeBar = document.getElementById('hub-mode-bar');
    const hubModeDrawer = document.getElementById('hub-mode-drawer');
    const btnModeToggle = document.getElementById('btn-hub-mode-toggle');
    const hubStage = document.getElementById('hub-stage');
    const hubGridWrap = document.getElementById('hub-grid-wrap');
    const hubGrid = document.getElementById('hub-grid');
    const hubPrepFooter = document.getElementById('hub-prep-footer');
    const hubSetupSheet = document.getElementById('hub-setup-sheet');
    const btnValmis = document.getElementById('btn-hub-valmis');
    const btnNollaa = document.getElementById('btn-hub-nollaa');
    const btnLock = document.getElementById('btn-hub-lock');
    const setupThumb = document.getElementById('setup-thumb');
    const setupTitle = document.getElementById('setup-title');
    const setupGroups = document.getElementById('setup-groups');
    const btnSetupPrimary = document.getElementById('btn-setup-primary');

    hubModeDrawer.inert = true;
    hubPrepFooter.inert = true;
    hubSetupSheet.inert = true;
    if (stageHost) stageHost.inert = true;

    const pebbleNodes = Array.from(screenRoot.querySelectorAll('[data-hub-act="pebble"]'));
    const triggerIcoNodes = Array.from(btnModeToggle.querySelectorAll('[data-trigger-ico]'));
    const drawerModeBtns = Array.from(hubModeDrawer.querySelectorAll('[data-mode-btn]'));

    let renderedSetupGameId = null;
    let modeDrawerCloseTimer = 0;

    /* Same grid in both orientations. With all 12 games it is 4 × 3, so the literacy games fill the last row. */
    function computeHubGridLayout(count) {
      const n = Math.max(1, count);
      if (n <= 3) return { cols: n, rows: 1 };
      if (n === 4) return { cols: 2, rows: 2 };
      if (n <= 6) return { cols: 3, rows: 2 };
      if (n <= 8) return { cols: 4, rows: 2 };
      if (n <= 12) return { cols: 4, rows: 3 };
      return { cols: 5, rows: Math.ceil(n / 5) };
    }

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

    function renderSingleSetupGroup(game, grp) {
      const flexAttr = grp.pairFlex ? ` style="--pair-flex:${grp.pairFlex}"` : '';
      if (grp.type === 'kuvat') {
        const colsCls = grp.cols === 3 ? 'kuvat-grid kuvat-grid--3' : 'kuvat-grid kuvat-grid--4';
        const tiles = grp.opts.map((opt) => RisoShapes.btn({
          cls: 'kuva-tile',
          attrs: `data-opt-act="toggle-kuva" data-game="${game.id}" data-key="${grp.key}" data-val="${opt.id}" aria-pressed="false"`,
          inner: `<span class="kuva-check" aria-hidden="true">${ICON_CHECK}</span>${FORMAT_ICONS[opt.id] || ''}<span>${opt.label}</span>`
        })).join('');
        return `<div class="setup-group" data-group-key="${grp.key}"${flexAttr}><div class="setup-group-label">${grp.label}</div><div class="${colsCls}">${tiles}</div></div>`;
      }

      const pills = grp.opts.map((opt) => {
        const ariaLbl = opt.ariaLabel ? `aria-label="${opt.ariaLabel}"` : '';
        const inner = opt.icon === 'infinity' ? ICON_INFINITY : opt.l;
        return RisoShapes.btn({
          cls: opt.wide ? 'seg-pill seg-pill-wide' : 'seg-pill',
          attrs: `data-opt-act="set-opt" data-game="${game.id}" data-key="${grp.key}" data-val="${opt.v}" aria-pressed="false" ${ariaLbl}`,
          inner
        });
      }).join('');
      return `<div class="setup-group" data-group-key="${grp.key}"${flexAttr}><div class="setup-group-label">${grp.label}</div><div class="seg-row">${pills}</div></div>`;
    }

    function mountSetupGroups(gameId) {
      const game = catalog.find(g => g.id === gameId);
      if (!game) return;
      renderedSetupGameId = gameId;

      const groups = game.groups || [];
      const chunks = [];
      for (let i = 0; i < groups.length; i++) {
        const grp = groups[i];
        if (grp.pair) {
          const pairId = grp.pair;
          const paired = [grp];
          while (i + 1 < groups.length && groups[i + 1].pair === pairId) {
            i += 1;
            paired.push(groups[i]);
          }
          chunks.push(`<div class="setup-group-pair" data-pair="${pairId}">${paired.map(g => renderSingleSetupGroup(game, g)).join('')}</div>`);
        } else {
          chunks.push(renderSingleSetupGroup(game, grp));
        }
      }

      setupGroups.innerHTML = chunks.join('');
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

      setupGroups.querySelectorAll('.setup-group-pair').forEach((pairEl) => {
        const hasVisible = Boolean(pairEl.querySelector(':scope > .setup-group:not(.hidden)'));
        pairEl.classList.toggle('hidden', !hasVisible);
      });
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
          if (hubMode !== 'kid-prep') schedulePrepare(gid, PREPARE_OPTION_MS);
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
          if (hubMode !== 'kid-prep') schedulePrepare(gid, PREPARE_OPTION_MS);
        });
      });
    }

    let setupAnimGen = 0;

    function cancelSetupAnims() {
      if (setupSheetAnim) {
        setupSheetAnim.cancel();
        setupSheetAnim = null;
      }
    }

    /* Untransformed layout box of #hub-setup-sheet inside #hub-stage (immune to active WAAPI transforms) */
    function getSetupRestingRect() {
      const stageRect = hubStage.getBoundingClientRect();
      const left = stageRect.left + hubSetupSheet.offsetLeft;
      const top = stageRect.top + hubSetupSheet.offsetTop;
      const width = hubSetupSheet.offsetWidth;
      const height = hubSetupSheet.offsetHeight;
      return { left, top, right: left + width, bottom: top + height, width, height };
    }

    /* Calm uniform-scale directional origin offset from the tapped tile (zero border distortion) */
    function computeSetupOriginOffset(sourceBtn) {
      if (!sourceBtn) return { ox: 0, oy: 10 };
      const tileRect = sourceBtn.getBoundingClientRect();
      const sheet = getSetupRestingRect();
      if (tileRect.width <= 0 || tileRect.height <= 0 || sheet.width <= 0 || sheet.height <= 0) {
        return { ox: 0, oy: 10 };
      }
      const dx = (tileRect.left + tileRect.width / 2) - (sheet.left + sheet.width / 2);
      const dy = (tileRect.top + tileRect.height / 2) - (sheet.top + sheet.height / 2);
      const clamp = (v, max) => Math.max(-max, Math.min(max, v));
      const ox = clamp(dx * 0.18, 48);
      let oy = clamp(dy * 0.18, 34);
      if (Math.hypot(ox, oy) < 8) oy = 10;
      return { ox, oy };
    }

    function openBlobSetup(gameId) {
      const game = catalog.find(g => g.id === gameId);
      if (!game) return;
      setModeDrawerOpen(false);

      // If catching a previous setup sheet mid-close, cleanly clear it before updating contents
      if (!openSetupGameId && hubSetupSheet.classList.contains('is-open')) {
        hubSetupSheet.classList.remove('is-open');
        hubSetupSheet.setAttribute('aria-hidden', 'true');
        hubSetupSheet.inert = true;
        cancelSetupAnims();
      }

      setupAnimGen += 1;
      const gen = setupAnimGen;
      openSetupGameId = gameId;
      setLastGameId(gameId, { deferStorage: true });

      const isKidPrep = hubMode === 'kid-prep';

      hubSetupSheet.classList.toggle('is-kid-prep', isKidPrep);
      setupThumb.innerHTML = window.EskariHubIcons.render(game.id);
      setupTitle.textContent = game.title;

      RisoShapes.setBtnContent(
        btnSetupPrimary,
        isKidPrep ? `${ICON_CHECK}<span>OK</span>` : `${ICON_PLAY}<span>Aloita</span>`
      );

      // Build/sync setup controls while sheet is still hidden so offsetWidth/offsetHeight reflect final size
      renderSetupGroups(gameId);

      clearTimeout(setupOpenTimer);
      setupOpenTimer = 0;
      if (setupOpenRaf) {
        cancelAnimationFrame(setupOpenRaf);
        setupOpenRaf = 0;
      }

      const nextSource = pebbleNodes.find(b => b.dataset.game === gameId) || null;
      const tk = motionTokens();
      const beat = tk.motion === 0 ? 0 : Math.min(60, tk.pressIn);

      const revealSetup = () => {
        setupOpenRaf = requestAnimationFrame(() => {
          setupOpenRaf = 0;
          if (openSetupGameId !== gameId || setupAnimGen !== gen) return;

          cancelSetupAnims();
          setupSourceBtn = nextSource;

          const origin = computeSetupOriginOffset(setupSourceBtn);
          setupOrigin = origin;

          hubScreen.classList.add('is-setup-open');
          hubSetupSheet.classList.add('is-open');
          hubSetupSheet.setAttribute('aria-hidden', 'false');
          hubSetupSheet.inert = false;
          hubGridWrap.inert = true;
          hubPrepFooter.inert = true;

          if (tk.motion !== 0 && typeof hubSetupSheet.animate === 'function') {
            setupSheetAnim = hubSetupSheet.animate(
              [
                {
                  transform: `translate3d(${origin.ox.toFixed(1)}px, ${origin.oy.toFixed(1)}px, 0) scale(0.92)`,
                  opacity: 0
                },
                {
                  transform: 'translate3d(0, 0, 0) scale(1)',
                  opacity: 1
                }
              ],
              { duration: tk.quick, easing: tk.easeOut }
            );
            setupSheetAnim.finished.then(() => {
              if (setupAnimGen !== gen) return;
              setupSheetAnim = null;
              // Loading waits until the sheet has stopped moving
              if (!isKidPrep) schedulePrepare(gameId, 30);
            }, () => {
              if (setupAnimGen === gen) setupSheetAnim = null;
            });
          } else if (!isKidPrep) {
            schedulePrepare(gameId, 0);
          }
        });
      };

      if (beat > 0) {
        setupOpenTimer = setTimeout(() => {
          setupOpenTimer = 0;
          if (openSetupGameId !== gameId || setupAnimGen !== gen) return;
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
      if (!openSetupGameId && !hubSetupSheet.classList.contains('is-open') && !hubScreen.classList.contains('is-setup-open')) {
        return;
      }

      setupAnimGen += 1;
      const gen = setupAnimGen;
      const prevSource = setupSourceBtn;
      const prevOrigin = setupOrigin;
      const wasOpen = hubSetupSheet.classList.contains('is-open');
      openSetupGameId = null;

      // Capture live mid-flight transform/opacity if closing while open animation is still running
      let startTransform = 'translate3d(0, 0, 0) scale(1)';
      let startOpacity = 1;
      if (!immediate && wasOpen && setupSheetAnim) {
        const cs = getComputedStyle(hubSetupSheet);
        if (cs.transform && cs.transform !== 'none') startTransform = cs.transform;
        const op = parseFloat(cs.opacity);
        if (Number.isFinite(op)) startOpacity = op;
      }

      const hideSheetAndCleanup = () => {
        if (setupAnimGen !== gen) return;
        // Hide sheet BEFORE canceling WAAPI fill:forwards so opacity never flashes back to 1
        hubSetupSheet.classList.remove('is-open');
        hubSetupSheet.setAttribute('aria-hidden', 'true');
        hubSetupSheet.inert = true;
        cancelSetupAnims();
        hubScreen.classList.remove('is-setup-open');
        hubGridWrap.inert = false;
        const cfg = loadConfig();
        const isKidPrep = !cfg.kidLocked && hubMode === 'kid-prep';
        hubPrepFooter.inert = !isKidPrep;
        if (setupSourceBtn === prevSource) {
          setupSourceBtn = null;
          setupOrigin = null;
        }
      };

      const tk = motionTokens();
      if (immediate || !wasOpen || tk.motion === 0 || typeof hubSetupSheet.animate !== 'function') {
        if (immediate) hubScreen.classList.add('is-instant-snap');
        hideSheetAndCleanup();
        if (immediate) {
          void hubScreen.offsetWidth;
          hubScreen.classList.remove('is-instant-snap');
        }
        return;
      }

      cancelSetupAnims();

      const origin = (prevSource ? computeSetupOriginOffset(prevSource) : null) || prevOrigin || { ox: 0, oy: 10 };

      // Release grid immediately so all background tiles bloom back in lockstep with sheet glide
      hubScreen.classList.remove('is-setup-open');
      hubSetupSheet.inert = true;
      hubGridWrap.inert = false;
      const cfgNow = loadConfig();
      hubPrepFooter.inert = !(!cfgNow.kidLocked && hubMode === 'kid-prep');

      const sheetAnim = hubSetupSheet.animate(
        [
          { transform: startTransform, opacity: startOpacity },
          {
            transform: `translate3d(${(origin.ox * 0.85).toFixed(1)}px, ${(origin.oy * 0.85).toFixed(1)}px, 0) scale(0.93)`,
            opacity: 0
          }
        ],
        { duration: tk.fast, easing: tk.easeIn, fill: 'forwards' }
      );
      setupSheetAnim = sheetAnim;

      sheetAnim.finished.then(hideSheetAndCleanup, hideSheetAndCleanup);
    }

    /* Seamless Isolated-Iframe Game Stage Host (Zero-Flash Hub <-> Game Transitions) */
    function createGameFrame(game) {
      const frame = document.createElement('iframe');
      frame.className = 'game-stage-frame';
      frame.title = game.title;
      frame.setAttribute('allow', 'autoplay');
      frame.src = `./games/${game.id}/index.html`;
      return frame;
    }

    /* PREPARED GAME: the next game is loaded, started and drawn out of sight while its setup sheet is open, so
       "Aloita" only has to fade it in. After a long break an iPad reads everything from storage again, and
       doing that after the tap made every first game stutter. */
    let prepared = null; // { gameId, configKey, frame, loaded, ready }
    let prepareTimer = 0;

    const preparedConfigKey = (gameId) => JSON.stringify(getGameConfig(gameId));

    function dropPreparedGame() {
      clearTimeout(prepareTimer);
      if (!prepared) return;
      prepared.frame.remove();
      prepared = null;
      if (!activeStage) stageHost.classList.remove('is-mounted', 'is-warming');
    }

    function prepareGame(gameId) {
      const game = catalog.find(g => g.id === gameId);
      if (!game || activeStage || document.hidden || !window.location.protocol.startsWith('http')) return;
      const configKey = preparedConfigKey(gameId);
      if (!prepared || prepared.gameId !== gameId || prepared.configKey !== configKey) {
        dropPreparedGame();
        flushPendingConfig(); // the game reads its settings from storage as it loads
        const frame = createGameFrame(game);
        frame.setAttribute('data-prepared', '');
        const entry = { gameId, configKey, frame, loaded: false, ready: false };
        frame.addEventListener('load', () => { entry.loaded = true; }, { once: true });
        prepared = entry;
        stageHost.textContent = '';
        stageHost.appendChild(frame);
      }
      stageHost.classList.add('is-mounted', 'is-warming');
    }

    function schedulePrepare(gameId, delayMs) {
      clearTimeout(prepareTimer);
      prepareTimer = setTimeout(() => prepareGame(gameId), delayMs);
    }

    /* Nothing chosen yet: prepare the likeliest game, which also wakes up everything the games share */
    function scheduleLikelyGame(delayMs) {
      clearTimeout(prepareTimer);
      prepareTimer = setTimeout(() => {
        if (activeStage || openSetupGameId || hubMode === 'kid-prep') return;
        const cfg = loadConfig();
        const visible = getVisibleGames(cfg);
        const played = new Set(loadPlayed().playedIds);
        const likely = cfg.kidLocked
          ? visible.find(g => !played.has(g.id))
          : visible.find(g => g.id === cfg.lastGameId);
        prepareGame((likely || visible[0]).id);
      }, delayMs);
    }

    /* Hand the prepared game over to the launch, if it is this game with these settings */
    function takePreparedGame(gameId) {
      clearTimeout(prepareTimer);
      const entry = prepared;
      if (!entry || entry.gameId !== gameId || !entry.frame.isConnected || entry.configKey !== preparedConfigKey(gameId)) {
        dropPreparedGame();
        return null;
      }
      prepared = null;
      entry.frame.removeAttribute('data-prepared');
      try {
        entry.frame.contentWindow.postMessage({ type: 'eskari:launch' }, window.location.origin);
      } catch (_) {}
      return entry;
    }

    document.addEventListener('visibilitychange', () => {
      if (activeStage) return;
      // iPadOS clears the memory of apps in the background: prepare afresh on return
      if (document.hidden) dropPreparedGame();
      else if (openSetupGameId && hubMode !== 'kid-prep') schedulePrepare(openSetupGameId, PREPARE_RETURN_MS);
      else scheduleLikelyGame(PREPARE_RETURN_MS);
    });

    function finalizeStageTeardown(stage) {
      if (!stage) return;
      clearTimeout(stage.hubExitTimer);
      clearTimeout(stage.setupSnapTimer);
      clearTimeout(stage.slowCueTimer);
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
        stageHost.classList.remove('is-visible', 'is-mounted', 'is-fallback', 'is-warming');
        stageHost.setAttribute('aria-hidden', 'true');
        stageHost.inert = true;
        stageHost.textContent = '';
        hubScreen.inert = false;
        activeStage = null;
        hubPebbleUnlockAt = performance.now() + HUB_PEBBLE_COOLDOWN_MS;
        syncKidPrepIdleTimer();
        setHubStageActive(false);
        if (loadConfig().kidLocked) scheduleLikelyGame(PREPARE_AFTER_GAME_MS);
      }
    }

    function showStageFallback(stage) {
      if (!stage || stage !== activeStage || stage.closing || stage.errored) return;
      stage.errored = true;
      clearTimeout(stage.hubExitTimer);
      clearTimeout(stage.setupSnapTimer);
      clearTimeout(stage.slowCueTimer);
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
      hubScreen.classList.remove('is-launching');
      hubScreen.classList.add('is-game-active');
      hubScreen.inert = true;

      const overlay = document.createElement('div');
      overlay.className = 'stage-fallback-overlay';
      overlay.setAttribute('role', 'region');
      overlay.setAttribute('aria-label', 'Palaa päävalikkoon');
      overlay.innerHTML = `
        <div class="stage-fallback-card riso-card-surface">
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
      stageHost.classList.remove('is-warming');
      stageHost.appendChild(overlay);
      stage.revealed = true;
      stageHost.classList.add('is-mounted', 'is-visible', 'is-fallback');
      stageHost.setAttribute('aria-hidden', 'false');
      stageHost.inert = false;
    }

    /* The first draw of a game takes the longest, most of all one that has not been open for a while. Do it while
       nothing moves yet, and continue once frames come at an even pace again. */
    function warmStage(stage, onSmooth) {
      stageHost.classList.add('is-warming');
      stageHost.inert = false;
      hubScreen.inert = true;
      try {
        if (stage.frame && stage.frame.contentWindow) stage.frame.contentWindow.focus();
      } catch (_) {}
      const startedAt = performance.now();
      let last = startedAt;
      let smoothFrames = 0;
      const tick = () => {
        if (stage !== activeStage || stage.closing || stage.errored) return;
        const now = performance.now();
        smoothFrames = now - last <= STAGE_SMOOTH_GAP_MS ? smoothFrames + 1 : 0;
        last = now;
        if (smoothFrames >= 3 || now - startedAt >= STAGE_WARM_MAX_MS) onSmooth();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    function revealActiveStage(stage) {
      if (!stage || stage !== activeStage || stage.revealed || stage.closing || stage.errored) return;
      const tk = motionTokens();
      const minElapsed = tk.motion === 0 ? 0 : stage.pressBeat;
      clearTimeout(stage.revealTimer);
      clearTimeout(stage.slowCueTimer);
      const reveal = () => {
        if (!stage || stage !== activeStage || stage.revealed || stage.closing || stage.errored) return;
        stage.revealed = true;
        clearTimeout(stage.fallbackTimer);
        requestAnimationFrame(() => {
          if (!stage || stage !== activeStage || stage.closing || stage.errored) return;
          // Hub glides out and the game glides in together, only once the game is really there
          hubScreen.classList.add('is-game-active');
          stage.setupSnapTimer = setTimeout(() => {
            if (activeStage === stage && !stage.closing) {
              // Undo the slow-connection dimming only now: any earlier and the Hub would brighten while fading out
              hubScreen.classList.remove('is-launching');
              closeBlobSetup({ immediate: true });
            }
          }, tk.motion === 0 ? 0 : tk.stageOut + tk.stageIn + 60); // tidy the hidden Hub only after the fade-in
          stageHost.classList.remove('is-warming');
          stageHost.classList.add('is-visible');
          stageHost.setAttribute('aria-hidden', 'false');
          const inMs = Math.max(
            STAGE_LIVE_LEAD_MS + (tk.motion === 0 ? 0 : tk.stageOut),
            STAGE_DOUBLE_TAP_GUARD_MS - (performance.now() - stage.launchedAt)
          );
          stage.liveTimer = setTimeout(() => {
            if (!stage || stage !== activeStage || stage.closing || stage.errored) return;
            try {
              if (stage.frame && stage.frame.contentWindow) {
                stage.frame.contentWindow.postMessage({ type: 'eskari:stage-live' }, window.location.origin);
              }
            } catch (_) {}
            // Offline precaching starts only once the game has opened
            setTimeout(flushPendingSWRegister, tk.stageIn);
          }, inMs);
        });
      };
      warmStage(stage, () => {
        stage.revealTimer = setTimeout(reveal, Math.max(0, minElapsed - (performance.now() - stage.launchedAt)));
      });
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

      const preparedGame = takePreparedGame(gameId);
      const frame = preparedGame ? preparedGame.frame : createGameFrame(game);
      if (!preparedGame) {
        stageHost.textContent = '';
        stageHost.appendChild(frame);
      }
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
        slowCueTimer: 0,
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

      if (!fromPopstate) {
        try {
          window.history.pushState({ eskariGame: gameId }, '', `#peli=${encodeURIComponent(gameId)}`);
        } catch (_) {}
      }

      // Let the tactile press land, then ignore further Hub taps while the game loads behind it
      stage.hubExitTimer = setTimeout(() => {
        if (activeStage === stage && !stage.closing) hubScreen.inert = true;
      }, pressBeat);

      // Slow connection: dim the Hub calmly so the tap visibly registered, instead of showing an empty ground
      stage.slowCueTimer = setTimeout(() => {
        if (activeStage === stage && !stage.ready && !stage.closing && !stage.errored) {
          hubScreen.classList.add('is-launching');
        }
      }, STAGE_SLOW_CUE_MS);

      const failIfNotReady = () => {
        if (activeStage === stage && !stage.ready && !stage.closing) {
          showStageFallback(stage);
        }
      };

      frame.addEventListener('error', failIfNotReady, { once: true });

      // Still downloading is not a failure: the short readiness limit starts once the document has loaded
      frame.addEventListener('load', () => {
        if (activeStage !== stage || stage.ready || stage.closing || stage.errored) return;
        clearTimeout(stage.fallbackTimer);
        stage.fallbackTimer = setTimeout(failIfNotReady, STAGE_READY_TIMEOUT_MS);
      }, { once: true });
      const isLoaded = Boolean(preparedGame && preparedGame.loaded);
      stage.fallbackTimer = setTimeout(failIfNotReady, isLoaded ? STAGE_READY_TIMEOUT_MS : STAGE_LOAD_TIMEOUT_MS);
      if (preparedGame && preparedGame.ready) markStageReady(stage);
    }

    function markStageReady(stage) {
      clearTimeout(stage.fallbackTimer);
      stage.ready = true;
      revealActiveStage(stage);
    }

    function closeGameStage({ fromPopstate = false, immediate = false } = {}) {
      const stage = activeStage;
      if (!stage || stage.closing) return;
      stage.closing = true;
      hubPebbleUnlockAt = performance.now() + HUB_PEBBLE_COOLDOWN_MS;
      clearTimeout(stage.hubExitTimer);
      clearTimeout(stage.setupSnapTimer);
      clearTimeout(stage.slowCueTimer);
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
          hubScreen.classList.remove('is-game-active', 'is-launching');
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
      if (prepared && e.source === prepared.frame.contentWindow) {
        const type = e.data && e.data.type;
        if (type === 'eskari:game-ready') {
          prepared.ready = true;
        } else if (type === 'eskari:game-error') {
          dropPreparedGame(); // the launch then loads it afresh, with the usual recovery card
        }
        return;
      }
      if (!activeStage || !activeStage.frame || e.source !== activeStage.frame.contentWindow) return;
      const msg = e.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'eskari:game-ready') {
        if (activeStage.errored) return;
        markStageReady(activeStage);
      } else if (msg.type === 'eskari:game-error') {
        if (activeStage.ready) return;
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

    function triggerStationCelebrate() {
      if (hubGrid) {
        hubGrid.classList.remove('is-station-celebrate');
        void hubGrid.offsetWidth;
        hubGrid.classList.add('is-station-celebrate');
      }
      const stamps = Array.from(screenRoot.querySelectorAll('.played-stamp:not(.hidden)'));
      stamps.forEach((stamp, idx) => {
        stamp.style.setProperty('--wave-i', String(idx));
        stamp.classList.remove('is-stamp-in');
        void stamp.offsetWidth;
        stamp.classList.add('is-stamp-in');
      });
    }

    function triggerCelebration({ justPlayedId = null, stationCompleteHop = false } = {}) {
      if (stationCompleteHop) {
        triggerStationCelebrate();
        return;
      }
      if (justPlayedId) {
        const stamp = screenRoot.querySelector(`[data-stamp-for="${justPlayedId}"]`);
        if (stamp && !stamp.classList.contains('hidden')) {
          stamp.style.removeProperty('--wave-i');
          stamp.classList.remove('is-stamp-in');
          void stamp.offsetWidth;
          stamp.classList.add('is-stamp-in');
        }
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

        const allVisiblePlayed = visibleGames.length >= 2 && visibleGames.every(g => playedSet.has(g.id));
        const enforceEachOnce = isLocked && visibleGames.length >= 2 && !allVisiblePlayed;
        const shownCount = isLocked ? visibleGames.length : catalog.length;
        const layout = computeHubGridLayout(shownCount);

        hubScreen.classList.toggle('is-kid-locked', isLocked);
        hubScreen.classList.toggle('is-kid-prep', isKidPrep);

        hubStage.style.setProperty('--grid-cols', String(layout.cols));
        hubStage.style.setProperty('--grid-rows', String(layout.rows));
        hubStage.dataset.sizeTier = shownCount <= 4 ? 'compact' : 'grid';
        hubGrid.dataset.count = String(shownCount);
        hubGrid.dataset.sizeTier = shownCount <= 4 ? 'compact' : 'grid';

        hubPrepFooter.setAttribute('aria-hidden', String(!isKidPrep));
        hubPrepFooter.inert = !isKidPrep || Boolean(openSetupGameId);
        hubSetupSheet.inert = !openSetupGameId;
        hubGridWrap.inert = Boolean(openSetupGameId);
        hubModeBar.setAttribute('aria-hidden', String(isLocked));
        hubModeBar.inert = isLocked;
        hubModeDrawer.inert = !modeDrawerOpen || isLocked;
        btnLock.setAttribute('aria-hidden', String(!isLocked));
        btnLock.inert = !isLocked;
        btnNollaa.classList.toggle('hidden', played.playedIds.length === 0);

        if (isLocked) setModeDrawerOpen(false);
        syncKidPrepIdleTimer();

        // Active mode trigger: toggle pre-mounted stacked icons (zero innerHTML rewrite)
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

        // Station-complete celebration pulse on Hub grid
        if (hubGrid) {
          hubGrid.classList.remove('is-station-celebrate');
          if (stationCompleteHop) {
            void hubGrid.offsetWidth;
            hubGrid.classList.add('is-station-celebrate');
          }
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
            toggle.tabIndex = isKidPrep ? 0 : -1;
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

    bindFastTap(btnSetupPrimary, () => {
      if (!openSetupGameId) return;
      if (hubMode === 'kid-prep') closeBlobSetup();
      else goToGame(openSetupGameId);
    });

    // Clicking outside collapses mode drawer and/or zooms open setup sheet back to its tile
    const hubTopCorner = screenRoot.querySelector('.hub-top-corner');
    hubScreen.addEventListener('pointerdown', (e) => {
      if (!isValidPointerDown(e)) return;
      const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
      const inCorner = (hubTopCorner && path.includes(hubTopCorner)) || Boolean(e.target && e.target.closest && e.target.closest('.hub-top-corner'));
      const inSetup = path.includes(hubSetupSheet) || Boolean(e.target && e.target.closest && e.target.closest('#hub-setup-sheet'));
      const inPebble = Boolean(e.target && e.target.closest && e.target.closest('[data-hub-act="pebble"]'));

      if (modeDrawerOpen && !inCorner) {
        setModeDrawerOpen(false);
      }
      if (openSetupGameId && !inSetup && !inCorner && !inPebble) {
        closeBlobSetup();
      }
    });

    // Active mode button toggles collapsible drawer
    bindFastTap(btnModeToggle, () => {
      if (loadConfig().kidLocked) return;
      setModeDrawerOpen(!modeDrawerOpen);
    }, { guard: () => performance.now() >= modeToggleUnlockAt });

    // Drawer mode buttons switch mode & immediately collapse drawer
    drawerModeBtns.forEach((btn) => {
      bindFastTap(btn, () => {
        const next = btn.dataset.modeBtn;
        setModeDrawerOpen(false);
        if (next === hubMode) return;
        hubMode = next;
        closeBlobSetup();
        syncHubState();
      });
    });

    // Floating bottom-right Valmis & Nollaa ✓ in Lapsitila prep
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
      const toggleIncluded = () => {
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
      };
      const isPrep = () => hubMode === 'kid-prep' && !loadConfig().kidLocked;

      badge.addEventListener('pointerdown', (e) => {
        if (!isValidPointerDown(e) || !isPrep()) return;
        e.preventDefault();
        e.stopPropagation();
        lastTouchTime = performance.now();
        toggleIncluded();
      });

      // Space / Enter toggle the badge without also pressing the tile it sits on
      const onBadgeKey = (e) => {
        if ((e.code !== 'Space' && e.key !== 'Enter') || !isPrep()) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'keydown' && !e.repeat) {
          noteHubActivity();
          syncKidPrepIdleTimer();
          toggleIncluded();
        }
      };
      badge.addEventListener('keydown', onBadgeKey);
      badge.addEventListener('keyup', onBadgeKey);
    });

    // Pebble clicks: 1-tap launch in Locked Kid Mode (or wiggle if rested), tile-to-sheet setup otherwise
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

    // Stealth hold-to-unlock 🔒 padlock (zero progress ring; unlocks to Lapsitila prep with drawer open)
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
        btnLock.classList.remove('pressed');
      };

      const unlockToKidPrep = () => {
        cancelHold();
        modeToggleUnlockAt = performance.now() + MODE_TOGGLE_UNLOCK_GUARD_MS;
        const cfg = loadConfig();
        cfg.kidLocked = false;
        saveConfig(cfg, { deferStorage: true });
        hubMode = 'kid-prep';
        syncHubState({ animateFlip: true });
        setModeDrawerOpen(true);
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
        btnLock.classList.add('pressed');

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
        hubMode = 'teacher';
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

    bootHubState({ fromBfcache: false });
    scheduleLikelyGame(PREPARE_IDLE_MS);
  }

  return {
    ROOT_BASE,
    ICON_HOME,
    ICON_TEACHER,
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
    afterStageLive,
    goHome,
    swapContent,
    beginSwap,
    clearSwap,
    isSwapping,
    markChosen,
    showChosenThen,
    showRetry,
    bindFastTap,
    renderProgressDots,
    decorateTopbarTool,
    wireExitModal,
    createEndScreen,
    initHub
  };
})();
