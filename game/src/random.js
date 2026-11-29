// Spanwright — deterministic random numbers (mulberry32). The same seed always
// deals the same clouds, boulders and spark bursts, so screenshots reproduce.
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickRandom(random, items) {
  return items[Math.floor(random() * items.length)];
}

export function rangeRandom(random, low, high) {
  return low + random() * (high - low);
}
