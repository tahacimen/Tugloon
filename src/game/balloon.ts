import { T, WORLD_W } from "./tuning";

/**
 * Balon. Tek serbestlik derecesi var: X ekseni.
 * Y sabittir — dünya aşağı kayarak yükselme hissi verir (GDD §2).
 */
export interface Balloon {
  /** Dünya X'i (DB). */
  x: number;
  /** Yatay hız (DB/s). */
  vx: number;
  /** Bir önceki adımın X'i — render interpolasyonu için. */
  prevX: number;
}

export function createBalloon(): Balloon {
  return { x: WORLD_W / 2, vx: 0, prevX: WORLD_W / 2 };
}

export function resetBalloon(b: Balloon): void {
  b.x = WORLD_W / 2;
  b.vx = 0;
  b.prevX = b.x;
}

/**
 * Sönümlü yay entegrasyonu (GDD §4.1).
 *
 * Tutulurken ip gergindir ve balonu tutamaca çeker; bırakılınca ip gevşer ve
 * balon yalnızca sürüklenmeyle yavaşlar. Aradaki gecikme oyunun tamamıdır.
 */
export function stepBalloon(b: Balloon, handleX: number, held: boolean, dt: number): void {
  b.prevX = b.x;

  const ax = held ? T.K_TAUT * (handleX - b.x) - T.C_TAUT * b.vx : -T.C_FREE * b.vx;

  b.vx += ax * dt;
  if (b.vx > T.V_MAX) b.vx = T.V_MAX;
  else if (b.vx < -T.V_MAX) b.vx = -T.V_MAX;

  b.x += b.vx * dt;
}

/** Duvara temas etti mi? Sol/sağ kenar ölümcüldür (GDD §2). */
export function hitsWall(b: Balloon): boolean {
  return b.x <= T.HIT_R || b.x >= WORLD_W - T.HIT_R;
}

/** En yakın ölüm çizgisine kalan mesafe (DB). 0 = temas. */
export function wallGap(x: number): number {
  return Math.min(x - T.HIT_R, WORLD_W - T.HIT_R - x);
}

/** Ölümcül olmayan bağlamlarda (menü, öğretici) balonu alan içinde tut. */
export function confine(b: Balloon): void {
  if (b.x < T.HIT_R) {
    b.x = T.HIT_R;
    b.vx = 0;
  } else if (b.x > WORLD_W - T.HIT_R) {
    b.x = WORLD_W - T.HIT_R;
    b.vx = 0;
  }
}

/** Render için iki fizik adımı arasında konum interpolasyonu. */
export function balloonRenderX(b: Balloon, alpha: number): number {
  return b.prevX + (b.x - b.prevX) * alpha;
}
