import type { Night } from "../game/night";
import { T, WORLD_W } from "../game/tuning";
import type { G } from "./art";

/** Karanlık örtü. Kapıların üstüne, balonun ve güçlerin altına çizilir. */
export function drawNight(g: G, n: Night, bx: number, by: number, h: number, alpha: number, nowMs: number): void {
  if (!n.active || alpha <= 0) return;
  // Hafif titreme: ışık fener gibi yaşasın, okunurluğu değiştirmesin.
  const r = n.radius * (1 + Math.sin(nowMs / 130) * 0.006 + Math.sin(nowMs / 57) * 0.004);

  g.save();
  g.globalAlpha = alpha;
  g.translate(bx, by);
  g.scale(T.LIGHT_WIDE, 1);
  const x = -(WORLD_W + 200) / T.LIGHT_WIDE;
  const box = [x, -h - 100, -2 * x, 2 * h + 200] as const;

  const warm = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.8);
  warm.addColorStop(0, "rgba(255,214,110,.34)");
  warm.addColorStop(1, "rgba(255,190,90,0)");
  g.fillStyle = warm;
  g.fillRect(...box);

  const dark = g.createRadialGradient(0, 0, r * 0.76, 0, 0, r * 1.14);
  dark.addColorStop(0, "rgba(22,8,62,0)");
  dark.addColorStop(0.5, "rgba(22,8,62,.55)");
  dark.addColorStop(1, "rgba(22,8,62,.955)");
  g.fillStyle = dark;
  g.fillRect(...box);
  g.restore();
}
