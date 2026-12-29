import { type Hazard, birdX } from "../game/hazards";
import { T } from "../game/tuning";
import { type G, at, box, cloud, lin, oval, poly, rainbow } from "./art";

export function drawHazard(g: G, h: Hazard, balloonY: number, worldH: number, nowMs: number): void {
  if (h.kind === "bolt") drawBolt(g, h, worldH, nowMs);
  else drawBird(g, birdX(h, balloonY), h.y, -h.side, nowMs, h.x);
}

/** Şimşek: önce parlayan sütun ve bulut, sonra zikzak. Tam ekran çakma yok (ışığa duyarlılık). */
function drawBolt(g: G, h: Hazard, worldH: number, nowMs: number): void {
  if (h.charge <= 0) return;
  const w = T.BOLT_HALF;
  const top = 215;
  const hot = h.charge >= 1;
  const fade = hot ? Math.max(0, 1 - h.since / (T.BOLT_TIME + 0.2)) : 1;
  if (fade <= 0) return;

  const pulse = 0.5 + 0.5 * Math.sin(nowMs / (hot ? 40 : 170 - h.charge * 80));
  g.globalAlpha = fade * (hot ? 0.75 : 0.34 + h.charge * 0.22 + pulse * 0.12);
  g.fillStyle = lin(g, 0, top, 0, worldH, "#ffe45c", "#ffc21a");
  g.fillRect(h.x - w, top, w * 2, worldH - top);

  g.globalAlpha = fade * (0.55 + pulse * 0.45);
  g.strokeStyle = "#ffffff";
  g.lineWidth = 7;
  g.setLineDash([34, 26]);
  g.lineDashOffset = -nowMs / 6;
  g.beginPath();
  for (const s of [-w, w]) {
    g.moveTo(h.x + s, top);
    g.lineTo(h.x + s, worldH);
  }
  g.stroke();
  g.setLineDash([]);

  if (hot) {
    g.globalAlpha = fade;
    g.lineJoin = "round";
    for (const [color, width] of [["#ff9320", 34], ["#ffffff", 16]] as const) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(h.x, top);
      for (let y = top + 90, i = 0; y < worldH + 90; y += 90, i++) {
        g.lineTo(h.x + (i % 2 ? -1 : 1) * (24 + ((i * 31) % 26)), y);
      }
      g.stroke();
    }
  }
  g.globalAlpha = fade * Math.min(1, h.charge * 4);
  cloud(g, h.x, top - 10, 0.95 + pulse * 0.05, "#8d7bd8", "#4a3a96");
  g.globalAlpha = 1;
}

/** Renk kuşu: gökkuşağı kuyruklu. */
function drawBird(g: G, x: number, y: number, dir: number, nowMs: number, seed: number): void {
  if (y < -150) return;
  const flap = Math.sin(nowMs / 95 + seed);
  at(g, x, y + Math.sin(nowMs / 260 + seed) * 5, 1.15, () => {
    g.scale(dir, 1);
    for (let i = 0; i < 6; i++) {
      box(g, -88 + (i % 2) * 8, -15 + i * 5, 62, 6, 3, rainbow(i));
    }
    oval(g, 0, 0, 40, 30, "#1b2a8c");
    oval(g, 0, -2, 36, 26, "#3f6bff");
    oval(g, 6, 9, 22, 14, "#dff1ff");
    oval(g, 28, -20, 21, 20, "#3f6bff");
    poly(g, "#ffb21a", 45, -26, 68, -16, 45, -10);
    oval(g, 34, -24, 8, 9, "#fff");
    oval(g, 36, -23, 4.5, 5.5, "#241352");
    poly(g, "#ff5b9a", 16, -38, 22, -56, 28, -40, 38, -52, 36, -36);
    poly(g, "#8fd0ff", 12, -8, -26, -6, -16, -8 - flap * 48);
    poly(g, "#1b2a8c", -26, -6, -16, -8 - flap * 48, -34, -4 - flap * 34);
  });
}
