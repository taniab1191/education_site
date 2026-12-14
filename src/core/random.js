/**
 * Невеликий детермінований генератор випадкових чисел (mulberry32).
 * Детермінованість потрібна для тестів: той самий seed → те саме завдання.
 */
export function createRng(seed = Date.now() ^ (Math.random() * 0x7fffffff)) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** Ціле число в межах [min, max] включно. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    chance(p) {
      return next() < p;
    },
  };
}
