import type { Skin } from "../game/skins";
import { WORLD_W } from "../game/tuning";
import { type G, ISLANDS, at, gumbur, mina, rainbow, tugi } from "./art";

/**
 * Menü sahnesi: adasında duran Mina, elindeki ipin ucunda Tugi, uzakta Gümbür.
 *
 * Menü düğmelerinin üstünde kalan boşluğa sığacak şekilde ölçeklenir; boşluk
 * çok azsa (kısa ekran) sahne küçülür ama taşmaz.
 */
export function drawMenuStage(g: G, top: number, bottom: number, skin: Skin, nowMs: number): void {
  const H = 560;
  const s = Math.min(1.35, (bottom - top) / H);
  if (s < 0.25) return;
  const t = nowMs / 1000;

  at(g, WORLD_W / 2, bottom - 128 * s, s, () => {
    gumbur(g, 285, -330 + Math.sin(t * 0.9) * 12, 0.78);

    at(g, 0, 0, 1.25, () => ISLANDS[0]!(g));

    const bx = -60 + Math.sin(t * 1.1) * 22;
    const by = -345 + Math.sin(t * 1.7) * 10;
    // Mina'nın eli
    const hx = -150 + 54 * 1.05;
    const hy = -138 - 8 * 1.05;
    g.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const o = (i - 2.5) * 2.6;
      g.strokeStyle = rainbow(i);
      g.beginPath();
      g.moveTo(bx + o * 0.4, by + 92);
      g.quadraticCurveTo(bx + 24 + o, (by + hy) / 2 + 60, hx + o * 0.5, hy);
      g.stroke();
    }
    mina(g, -150, -138, 1.05);
    tugi(g, bx, by, 78, skin, { tilt: Math.sin(t * 1.1) * 0.09, look: Math.sin(t * 0.7) });
  });
}
