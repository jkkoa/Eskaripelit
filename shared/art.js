/* Eskaripelit — Pre-Decoded Word Illustration Loader (Zero Image Pop-In)
 * Decodes .webp bitmaps in memory ahead of card transitions so cards appear
 * crisply with zero decode flicker on iPad and 65" Clevertouch.
 */
window.EskariArt = (() => {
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

  function preloadOne(wordId, basePath = WORDS_BASE) {
    const url = wordUrl(wordId, basePath);
    if (decodedCache.has(url)) {
      return decodedCache.get(url);
    }

    const promise = new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;

      const done = () => {
        decodedUrls.add(url);
        resolve({ url, img });
      };
      if (typeof img.decode === 'function') {
        img.decode().then(done).catch(done);
      } else {
        img.onload = done;
        img.onerror = done;
      }
    });

    decodedCache.set(url, promise);
    return promise;
  }

  function preloadWords(words, basePath = WORDS_BASE) {
    return Promise.all(words.map(w => preloadOne(typeof w === 'string' ? w : w.id, basePath)));
  }

  function preloadIdle(words, basePath = WORDS_BASE) {
    if (idleInFlight) return;
    const ids = words.map(w => (typeof w === 'string' ? w : w.id));
    let i = 0;
    idleInFlight = true;
    function step(deadline) {
      if (deadline && typeof deadline.timeRemaining === 'function' && deadline.timeRemaining() < 8 && !deadline.didTimeout) {
        scheduleIdle(step);
        return;
      }
      while (i < ids.length && isDecoded(ids[i], basePath)) i += 1;
      if (i >= ids.length) {
        idleInFlight = false;
        return;
      }
      const id = ids[i++];
      preloadOne(id, basePath).then(() => {
        if (i < ids.length) scheduleIdle(step);
        else idleInFlight = false;
      });
    }
    scheduleIdle(step);
  }

  return {
    wordUrl,
    isDecoded,
    preloadOne,
    preloadWords,
    preloadIdle
  };
})();
