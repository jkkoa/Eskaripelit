/* Eskaripelit — Pre-Decoded Word Illustration Loader (Zero Image Pop-In)
 * Decodes .webp bitmaps in memory ahead of card transitions so cards appear
 * crisply with zero decode flicker on iPad and 65" Clevertouch, with a bounded
 * LRU cap so long ∞ sessions never hold all 60 decoded bitmaps in RAM.
 */
window.EskariArt = (() => {
  const MAX_DECODED_ENTRIES = 16;
  const decodedCache = new Map();
  const decodedUrls = new Set();
  const scheduleIdle = window.requestIdleCallback
    ? (cb) => window.requestIdleCallback(cb, { timeout: 1200 })
    : (cb) => setTimeout(() => cb({ timeRemaining: () => 12 }), 250);
  let idleInFlight = false;

  const WORDS_BASE = (() => {
    const src = document.currentScript && document.currentScript.src;
    return src ? new URL('../img/words/', src).href : '../../img/words/';
  })();

  function wordUrl(wordId, basePath = WORDS_BASE) {
    return `${basePath}${wordId}.webp`;
  }

  function isDecoded(wordId, basePath = WORDS_BASE) {
    return decodedUrls.has(wordUrl(wordId, basePath));
  }

  function touchCacheEntry(url, promise) {
    decodedCache.delete(url);
    decodedCache.set(url, promise);
    while (decodedCache.size > MAX_DECODED_ENTRIES) {
      const oldestUrl = decodedCache.keys().next().value;
      decodedCache.delete(oldestUrl);
      decodedUrls.delete(oldestUrl);
    }
  }

  function preloadOne(wordId, basePath = WORDS_BASE) {
    const url = wordUrl(wordId, basePath);
    if (decodedCache.has(url)) {
      const existing = decodedCache.get(url);
      touchCacheEntry(url, existing);
      return existing;
    }

    const promise = new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;

      const done = () => {
        if (decodedCache.get(url) === promise) {
          decodedUrls.add(url);
        }
        resolve({ url, img });
      };
      if (typeof img.decode === 'function') {
        img.decode().then(done).catch(done);
      } else {
        img.onload = done;
        img.onerror = done;
      }
    });

    touchCacheEntry(url, promise);
    return promise;
  }

  function preloadWords(words, basePath = WORDS_BASE) {
    const slice = words.slice(0, MAX_DECODED_ENTRIES);
    return Promise.all(slice.map(w => preloadOne(typeof w === 'string' ? w : w.id, basePath)));
  }

  function preloadIdle(words, basePath = WORDS_BASE) {
    if (idleInFlight) return;
    const budget = Math.max(0, MAX_DECODED_ENTRIES - decodedCache.size);
    if (budget <= 0) return;
    const ids = words
      .map(w => (typeof w === 'string' ? w : w.id))
      .filter(id => !isDecoded(id, basePath))
      .slice(0, budget);
    if (ids.length === 0) return;

    let i = 0;
    idleInFlight = true;
    function step(deadline) {
      if (deadline && typeof deadline.timeRemaining === 'function' && deadline.timeRemaining() < 8 && !deadline.didTimeout) {
        scheduleIdle(step);
        return;
      }
      while (i < ids.length && isDecoded(ids[i], basePath)) i += 1;
      if (i >= ids.length || decodedCache.size >= MAX_DECODED_ENTRIES) {
        idleInFlight = false;
        return;
      }
      const id = ids[i++];
      preloadOne(id, basePath).then(() => {
        if (i < ids.length && decodedCache.size < MAX_DECODED_ENTRIES) scheduleIdle(step);
        else idleInFlight = false;
      });
    }
    // The current picture loads right away; the rest can wait until the game has finished opening
    if (window.EskariUI) EskariUI.afterStageLive(() => scheduleIdle(step));
    else scheduleIdle(step);
  }

  return {
    MAX_DECODED_ENTRIES,
    wordUrl,
    isDecoded,
    preloadOne,
    preloadWords,
    preloadIdle
  };
})();
