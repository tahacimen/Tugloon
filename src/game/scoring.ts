import type { Barrier } from "./barriers";
import { T, comboMultiplier } from "./tuning";

export interface Score {
  points: number;
  passed: number;
  combo: number;
  bestCombo: number;
}

export interface PassResult {
  perfect: boolean;
  /** Bu geçişten kazanılan toplam puan. */
  gained: number;
  /** Perfect ise geçerli çarpan, değilse 1. */
  multiplier: number;
}

export function createScore(): Score {
  return { points: 0, passed: 0, combo: 0, bestCombo: 0 };
}

export function resetScore(s: Score): void {
  s.points = 0;
  s.passed = 0;
  s.combo = 0;
  s.bestCombo = 0;
}

/**
 * Kırılarak geçilen bariyer (Dev Tugi, Roket): +1 puan, combo olduğu gibi kalır.
 * Nişan alınmadığı için perfect sayılmaz ama oyuncunun serisi de cezalandırılmaz.
 */
export function registerSmash(s: Score): void {
  s.passed++;
  s.points++;
}

/** Damla toplandı. @returns Kazanılan puan. */
export function registerDrop(s: Score, gold: boolean): number {
  const gained = gold ? T.GOLD_POINTS : T.DROP_POINTS;
  s.points += gained;
  return gained;
}

/**
 * Bir bariyer geçildiğinde çağrılır (GDD §6).
 *
 * Geçiş +1'dir. Balon gap merkezinin ±%22'si içindeyse "perfect": bonus puan
 * ve combo. Sadece +1 veren bir sistem ustalaşan oyuncuya hedef vermez —
 * perfect, aynı bariyerden farklı bir şey isteme sebebidir.
 */
export function registerPass(s: Score, balloonX: number, b: Barrier): PassResult {
  s.passed++;
  s.points++;

  const offset = Math.abs(balloonX - b.gapCenter);
  const perfect = offset < b.gapWidth * T.PERFECT_BAND;

  if (!perfect) {
    s.combo = 0;
    return { perfect: false, gained: 1, multiplier: 1 };
  }

  s.combo++;
  if (s.combo > s.bestCombo) s.bestCombo = s.combo;

  const multiplier = comboMultiplier(s.combo);
  s.points += multiplier;

  return { perfect: true, gained: 1 + multiplier, multiplier };
}
