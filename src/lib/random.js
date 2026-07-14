export function createRandom(seed = 365) {
  let state = Number(seed) >>> 0;

  const next = () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };

  return {
    next,
    int(min, max) {
      return Math.floor(next() * (max - min + 1)) + min;
    },
    decimal(min, max, decimals = 2) {
      const value = min + next() * (max - min);
      return Number(value.toFixed(decimals));
    },
    bool(probability = 0.5) {
      return next() < probability;
    },
    pick(items) {
      return items[Math.floor(next() * items.length)];
    },
    dateBetween(start, end) {
      const startTime = start.getTime();
      const endTime = end.getTime();
      return new Date(startTime + next() * (endTime - startTime));
    }
  };
}
