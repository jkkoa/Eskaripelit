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
   * Order a pass so no two adjacent entries collide under sameGroup (best-effort when pool has >= 2 groups).
   */
  function shuffleAvoidingAdjacent(items, prevKey, sameGroup) {
    const base = shuffle(items);
    if (base.length <= 1) return base;

    // Fast rejection attempts first for uniform distribution
    for (let attempt = 0; attempt < 24; attempt++) {
      const cand = attempt === 0 ? base : shuffle(items);
      let ok = prevKey === undefined || !sameGroup(cand[0], prevKey);
      if (ok) {
        for (let i = 1; i < cand.length; i++) {
          if (sameGroup(cand[i], cand[i - 1])) {
            ok = false;
            break;
          }
        }
      }
      if (ok) return cand;
    }

    // Deterministic max-frequency greedy repair (mathematically optimal when max group count <= ceil(n/2))
    const remaining = base.slice();
    const out = [];
    let last = prevKey;
    while (remaining.length > 0) {
      const groupCounts = remaining.map((k) => remaining.filter(o => sameGroup(o, k)).length);
      let bestIdx = -1;
      let bestCount = -1;
      for (let i = 0; i < remaining.length; i++) {
        if (last !== undefined && sameGroup(remaining[i], last)) continue;
        if (groupCounts[i] > bestCount) {
          bestCount = groupCounts[i];
          bestIdx = i;
        }
      }
      if (bestIdx === -1) bestIdx = 0;
      const [picked] = remaining.splice(bestIdx, 1);
      out.push(picked);
      last = picked;
    }
    return out;
  }

  /**
   * Create a round queue with expanding retrieval for missed/assisted keys.
   *
   * @param {Object} opts
   * @param {Array<string|number>} opts.pool - Candidate item keys
   * @param {number} [opts.roundLength=8] - Base number of items in the round
   * @param {boolean} [opts.openEnded=false] - Endless stream (Tavutus Vapaa)
   * @param {boolean} [opts.preserveOrder=false] - Keep caller's stratified order for initial pass
   * @param {number} [opts.maxExtraTurns=3] - Safety cap on added review turns
   * @param {number} [opts.maxRequeuesPerKey=2] - Max expanding re-queues per key
   * @param {function} [opts.sameGroup] - Optional predicate (keyA, keyB) => boolean for adjacency checks
   */
  function createSession({
    pool,
    roundLength = 8,
    openEnded = false,
    preserveOrder = false,
    maxExtraTurns = 3,
    maxRequeuesPerKey = 2,
    sameGroup = (a, b) => a === b
  }) {
    const uniquePool = Array.from(new Set(pool));
    const queue = [];

    function appendShuffledPass(useOriginalOrder = false) {
      const prevKey = queue.length > 0 ? queue[queue.length - 1].key : undefined;
      const pass = useOriginalOrder
        ? uniquePool.slice()
        : shuffleAvoidingAdjacent(uniquePool, prevKey, sameGroup);
      for (const key of pass) {
        queue.push({ key, isReview: false, reviewStage: 0 });
      }
    }

    if (openEnded) {
      appendShuffledPass(preserveOrder);
    } else {
      let firstPass = true;
      while (queue.length < roundLength) {
        const prevKey = queue.length > 0 ? queue[queue.length - 1].key : undefined;
        const pass = (firstPass && preserveOrder)
          ? uniquePool.slice()
          : shuffleAvoidingAdjacent(uniquePool, prevKey, sameGroup);
        firstPass = false;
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

    /**
     * Find the nearest insertion index i in [cursor + 1, queue.length] to preferred = cursor + 1 + lag
     * where neither queue[i - 1] nor queue[i] matches entry.key (or sameGroup).
     * Returns true if inserted cleanly, false if no non-adjacent slot exists.
     */
    function insertAtLag(entry, lag) {
      const minIdx = cursor + 1;
      const maxIdx = queue.length;
      const preferred = Math.min(maxIdx, minIdx + lag);

      const isSafeAt = (idx) => {
        if (idx < minIdx || idx > maxIdx) return false;
        const prev = idx > 0 ? queue[idx - 1] : null;
        const next = idx < queue.length ? queue[idx] : null;
        if (prev && sameGroup(prev.key, entry.key)) return false;
        if (next && sameGroup(next.key, entry.key)) return false;
        return true;
      };

      const maxSpan = Math.max(preferred - minIdx, maxIdx - preferred);
      for (let delta = 0; delta <= maxSpan; delta++) {
        if (isSafeAt(preferred + delta)) {
          queue.splice(preferred + delta, 0, entry);
          return true;
        }
        if (delta > 0 && isSafeAt(preferred - delta)) {
          queue.splice(preferred - delta, 0, entry);
          return true;
        }
      }
      return false;
    }

    function record({ correct, assisted = false }) {
      const item = current();
      if (!item) return;

      const clean = Boolean(correct) && !assisted;
      const remainingAfterCurrent = queue.length - 1 - cursor;

      if (clean) {
        cleanCount += 1;
        // Skip reviewStage === 2 consolidation when < 2 other turns remain after cursor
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
            const inserted = insertAtLag(
              { key: item.key, isReview: true, reviewStage: 2 },
              4 + Math.floor(Math.random() * 2)
            );
            if (inserted) {
              requeueCounts.set(item.key, used + 1);
              extraAdded += 1;
            }
          }
        }
      } else if (!openEnded) {
        // Missed or assisted: re-queue at lag 2 (or lag 4 on 2nd miss) if at least 1 other turn separates it
        const used = requeueCounts.get(item.key) || 0;
        if (used < maxRequeuesPerKey && extraAdded < maxExtraTurns && remainingAfterCurrent >= 1) {
          const lag = used === 0 ? 2 : 4;
          const inserted = insertAtLag({ key: item.key, isReview: true, reviewStage: used + 1 }, lag);
          if (inserted) {
            requeueCounts.set(item.key, used + 1);
            extraAdded += 1;
          }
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
