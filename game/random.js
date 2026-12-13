// Seeded randomness for the lagoon: one xorshift32 stream drives every
// gameplay draw (species, weight, bite timing, fight directions), so a
// seed always replays the same evening. Visuals use their own stream.

export function createSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  function nextState() {
    state ^= (state << 13) >>> 0;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= (state << 5) >>> 0;
    state >>>= 0;
    return state;
  }
  return {
    nextState,
    // Uniform in [0, 1): the fresh state over 2^32.
    nextFloat() {
      return nextState() / 4294967296;
    },
    // Inclusive integer range: floor(normalized * count) + lower.
    intRange(lower, upper) {
      const count = upper - lower + 1;
      return Math.floor(this.nextFloat() * count) + lower;
    },
    // Proportional pick: one draw, walked in table order.
    weightedIndex(weights) {
      let total = 0;
      for (const w of weights) total += w;
      if (total <= 0) return 0;
      let roll = Math.floor(this.nextFloat() * total);
      for (let i = 0; i < weights.length; i++) {
        if (roll < weights[i]) return i;
        roll -= weights[i];
      }
      return weights.length - 1;
    },
    peekState() {
      return state;
    },
  };
}

export function seedFromUrl(fallback = 20261213) {
  try {
    const raw = new URLSearchParams(location.search).get('seed');
    if (raw !== null) {
      const n = Number(raw);
      if (Number.isFinite(n)) return Math.floor(n);
    }
  } catch { /* headless import */ }
  return fallback;
}
