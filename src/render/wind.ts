import type { Wind } from "../game/wind";
import { WORLD_W } from "../game/tuning";
import { type G, gumbur, oval } from "./art";

/** Gümbür'ün ekran kenarındaki yeri. */
function blowerAt(w: Wind, h: number, nowMs: number): readonly [number, number] {
  const edge = w.dir > 0 ? 0 : WORLD_W;
  return [edge - w.dir * (260 - w.show * 330), h * 0.24 + Math.sin(nowMs / 300) * 8];
}

/** Üfleyen Gümbür. Gece bölümlerinde karanlığın önüne de çizilir: yön ondan okunur. */
export function drawBlower(g: G, w: Wind, h: number, nowMs: number, alpha = 1): void {
  if (w.show < 0.02 || alpha <= 0) return;
  const [x, y] = blowerAt(w, h, nowMs);
  g.globalAlpha = Math.min(1, alpha);
  gumbur(g, x, y, 1.15 + w.blow * 0.1 * Math.sin(nowMs / 60));
  g.globalAlpha = 1;
}

/** Kapıların arkasında: kenardan üfleyen Gümbür ve esinti çizgileri. */
export function drawWind(g: G, w: Wind, h: number, nowMs: number): void {
  if (w.show < 0.02) return;
  const d = w.dir;
  const [x, y] = blowerAt(w, h, nowMs);
  drawBlower(g, w, h, nowMs);

  g.lineCap = "round";
  for (let i = 0; i < 10; i++) {
    // Her çizginin kendi hızı ve yeri var; düzenli desen oluşmasın.
    const v = 0.9 + ((i * 37) % 10) / 14;
    const span = WORLD_W + 700;
    const p = (nowMs * v + i * 397) % span;
    const sx = d > 0 ? p - 350 : WORLD_W + 350 - p;
    const sy = h * (0.12 + i * 0.08) + Math.sin(nowMs / 400 + i) * 14;
    const len = 190 + (i % 3) * 60;
    g.globalAlpha = w.blow * 0.75;
    g.strokeStyle = "#ffffff";
    g.lineWidth = 9 - (i % 3) * 2;
    g.beginPath();
    g.moveTo(sx - d * len, sy);
    g.quadraticCurveTo(sx - d * len * 0.4, sy - 22, sx, sy);
    // Ucunda küçük kıvrım
    if (i % 2 === 0) g.arc(sx, sy - 24, 24, Math.PI / 2, d > 0 ? -Math.PI * 0.8 : Math.PI * 1.8, d > 0);
    g.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const p = (nowMs / 420 + i / 3) % 1;
    g.globalAlpha = w.blow * (1 - p) * 0.8;
    oval(g, x + d * (150 + p * 260), y + 30, 22 + p * 34, 18 + p * 26, "#fff");
  }
  g.globalAlpha = 1;
}

/** Balonun yanında yön okları: göz zaten balonda, uyarı da orada olmalı. */
export function drawWindArrows(g: G, w: Wind, bx: number, by: number, r: number, nowMs: number): void {
  if (w.show < 0.05) return;
  g.lineCap = g.lineJoin = "round";
  for (let i = 0; i < 3; i++) {
    const x = bx - w.dir * (r + 150 - i * 44);
    // Duvar dibinde ekran dışına düşen ok çizilmez.
    if (x < 24 || x > WORLD_W - 24) continue;
    g.globalAlpha = w.show * (0.45 + 0.55 * Math.max(0, Math.sin(nowMs / 110 - i * 1.1)));
    for (const [color, width] of [["#3a1c8c", 24], ["#ffffff", 12]] as const) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(x - w.dir * 12, by - 28);
      g.lineTo(x + w.dir * 12, by);
      g.lineTo(x - w.dir * 12, by + 28);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
}
