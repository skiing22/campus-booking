const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/** Returns a function that answers true at most `max` times in any 24 hours. */
export function createDailyLimit(max) {
  let times = [];
  return (now = Date.now()) => {
    times = times.filter((time) => now - time < ONE_DAY_MS);
    if (times.length >= max) return false;
    times.push(now);
    return true;
  };
}
