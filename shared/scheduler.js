/* Eskaripelit — Within-Session Expanding-Retrieval Scheduler (Zero PII)
 * Missed/assisted items quietly resurface at expanding lag (2 turns, then 4-5 turns)
 * rather than back-to-back. Every new round starts clean on shared classroom iPads.
 * Supports Finite 8 rounds (+ up to 3 review turns) and Tavutus open-ended 'Vapaa' mode.
 */
window.EskariScheduler = (() => {
  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  /**
   * Create a round queue with expanding retrieval for missed/assisted keys.
   *
   * @param {Object} opts
   * @param {Array<string|number>} opts.pool - Candidate item keys
   * @param {number} [opts.roundLength=8] - Base number of items in the round
   * @param {boolean} [opts.openEnded=false] - Endless stream (Tavutus ∞)
   * @param {boolean} [opts.preserveOrder=false] - Keep caller's stratified order for initial pass
   * @param {number} [opts.maxExtraTurns=3] - Safety cap on added review turns
   * @param {number} [opts.maxRequeuesPerKey=2] - Max expanding re-queues per key
   */
  function createSession({
    pool,
    roundLength = 8,
    openEnded = false,
    preserveOrder = false,
    maxExtraTurns = 3,
    maxRequeuesPerKey = 2
  }) {
    const uniquePool = Array.from(new Set(pool));
    const queue = [];

    function appendShuffledPass(useOriginalOrder = false) {
      let pass = useOriginalOrder ? uniquePool.slice() : shuffle(uniquePool);
      if (!useOriginalOrder && queue.length > 0 && pass.length > 1 && pass[0] === queue[queue.length - 1].key) {
        [pass[0], pass[1]] = [pass[1], pass[0]];
      }
      for (const key of pass) {
        queue.push({ key, isReview: false, reviewStage: 0 });
      }
    }

    if (openEnded) {
      appendShuffledPass(preserveOrder);
    } else {
      let firstPass = true;
      while (queue.length < roundLength) {
        let pass = (firstPass && preserveOrder) ? uniquePool.slice() : shuffle(uniquePool);
        firstPass = false;
        if (queue.length > 0 && pass.length > 1 && pass[0] === queue[queue.length - 1].key) {
          [pass[0], pass[1]] = [pass[1], pass[0]];
        }
        for (const key of pass) {
          if (queue.length < roundLength) {
            queue.push({ key, isReview: false, reviewStage: 0 });
          }
        }
      }
    }

    let cursor = 0;
    let extraAdded = 0;
    let cleanCount = 0;
    const requeueCounts = new Map();

    function current() {
      if (openEnded && cursor >= queue.length - 2) {
        appendShuffledPass(false);
      }
      return cursor < queue.length ? queue[cursor] : null;
    }

    function peekNext() {
      if (openEnded && cursor + 1 >= queue.length) {
        appendShuffledPass(false);
      }
      return cursor + 1 < queue.length ? queue[cursor + 1] : null;
    }

    function insertAtLag(entry, lag) {
      let targetIdx = Math.min(queue.length, cursor + 1 + lag);
      // Avoid immediate back-to-back duplicate of the same key if possible
      if (targetIdx > cursor + 1 && queue[targetIdx - 1] && queue[targetIdx - 1].key === entry.key) {
        targetIdx = Math.min(queue.length, targetIdx + 1);
      }
      if (queue[targetIdx] && queue[targetIdx].key === entry.key) {
        targetIdx = Math.min(queue.length, targetIdx + 1);
      }
      queue.splice(targetIdx, 0, entry);
    }

    function record({ correct, assisted = false }) {
      const item = current();
      if (!item) return;

      const clean = Boolean(correct) && !assisted;
      const remainingAfterCurrent = queue.length - 1 - cursor;

      if (clean) {
        cleanCount += 1;
        // §6 fix: skip reviewStage === 2 consolidation when < 2 other turns remain after cursor
        // so the same item never repeats immediately back-to-back at the end of a round.
        if (
          !openEnded
          && item.isReview
          && item.reviewStage === 1
          && extraAdded < maxExtraTurns
          && remainingAfterCurrent >= 2
        ) {
          const used = requeueCounts.get(item.key) || 0;
          if (used < maxRequeuesPerKey) {
            requeueCounts.set(item.key, used + 1);
            extraAdded += 1;
            insertAtLag({ key: item.key, isReview: true, reviewStage: 2 }, 4 + Math.floor(Math.random() * 2));
          }
        }
      } else if (!openEnded) {
        // Missed or assisted: re-queue at lag 2 (or lag 4 on 2nd miss) if at least 1 other turn separates it
        const used = requeueCounts.get(item.key) || 0;
        if (used < maxRequeuesPerKey && extraAdded < maxExtraTurns && remainingAfterCurrent >= 1) {
          requeueCounts.set(item.key, used + 1);
          extraAdded += 1;
          const lag = used === 0 ? 2 : 4;
          insertAtLag({ key: item.key, isReview: true, reviewStage: used + 1 }, lag);
        }
      }

      cursor += 1;
    }

    function isDone() {
      return !openEnded && cursor >= queue.length;
    }

    function progress() {
      return {
        completed: cursor,
        total: openEnded ? 0 : queue.length,
        baseLength: roundLength,
        openEnded,
        cleanCount
      };
    }

    return { current, peekNext, record, isDone, progress };
  }

  return { createSession };
})();
