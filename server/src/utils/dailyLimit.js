const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/** Returns a function that answers true at most `max` times per key in any 24 hours. */
export function createDailyLimit(max) {
  const used = new Map();
  return (key, now = Date.now()) => {
    const times = (used.get(key) ?? []).filter((time) => now - time < ONE_DAY_MS);
    const allowed = times.length < max;
    if (allowed) times.push(now);
    used.set(key, times);
    return allowed;
  };
}
