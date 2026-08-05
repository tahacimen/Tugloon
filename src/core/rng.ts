/**
 * Tohumlanabilir PRNG (mulberry32). Math.random yerine bunu kullanıyoruz ki
 * bariyer dizileri tekrarlanabilir olsun — çözülebilirlik testi ve hata
 * ayıklama bunu gerektirir.
 */
export interface Rng {
  /** [0, 1) */
  next(): number;
  /** [min, max) */
  range(min: number, max: number): number;
  reseed(seed: number): void;
}

export function createRng(seed = Date.now() >>> 0): Rng {
  let s = seed >>> 0;

  const next = (): number => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    range: (min, max) => min + next() * (max - min),
    reseed: (nextSeed) => {
      s = nextSeed >>> 0;
    },
  };
}
