import type { Barrier } from "./barriers";
import { T, WORLD_W } from "./tuning";

/**
 * Daire ↔ AABB çarpışması.
 *
 * Bir bariyer iki dikdörtgendir: gap'in solu ve sağı. Balon dairedir.
 * Tünelleme riski yok: en yüksek hızda (720 DB/s) sabit adım başına 6 DB
 * ilerlenir, çarpışma penceresi ise 57 DB'dir.
 */
export function balloonHitsBarrier(balloonX: number, balloonY: number, b: Barrier): boolean {
  if (b.broken) return false;
  const top = b.y;
  const bottom = b.y + T.THICKNESS;

  // Dikey olarak menzil dışıysa erken çık.
  const nearestY = balloonY < top ? top : balloonY > bottom ? bottom : balloonY;
  const dy = balloonY - nearestY;
  if (dy * dy >= T.HIT_R * T.HIT_R) return false;

  const gapLeft = b.gapCenter - b.gapWidth / 2;
  const gapRight = b.gapCenter + b.gapWidth / 2;

  return (
    boxHit(balloonX, dy, -WORLD_W, gapLeft) || boxHit(balloonX, dy, gapRight, WORLD_W * 2)
  );
}

function boxHit(px: number, dy: number, x0: number, x1: number): boolean {
  const nearestX = px < x0 ? x0 : px > x1 ? x1 : px;
  const dx = px - nearestX;
  return dx * dx + dy * dy < T.HIT_R * T.HIT_R;
}
