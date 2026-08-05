import type { Barrier } from "../game/barriers";
import type { Skin } from "../game/skins";
import { T, WORLD_W } from "../game/tuning";
import { type Band, css } from "./bands";

/** Bulut şeridi: koyu gövde + kenarlarda beyaz pufları. Puflar çarpışmasızdır. */
export function drawBarrier(g: CanvasRenderingContext2D, b: Barrier, band: Band): void {
  const gapLeft = b.gapCenter - b.gapWidth / 2;
  const gapRight = b.gapCenter + b.gapWidth / 2;
  const midY = b.y + T.THICKNESS / 2;
  const overhang = 80;

  // Pufları önce çiz — gövdenin altında kalsınlar.
  g.fillStyle = css(band.puff, 0.85);
  drawPuffs(g, -overhang, gapLeft, midY);
  drawPuffs(g, gapRight, WORLD_W + overhang, midY);

  g.fillStyle = css(band.barrier);
  roundRect(g, -overhang, b.y, gapLeft + overhang, T.THICKNESS, T.THICKNESS / 2);
  roundRect(g, gapRight, b.y, WORLD_W + overhang - gapRight, T.THICKNESS, T.THICKNESS / 2);

  // Gap kenarlarını vurgula — oyuncunun nişan aldığı iki nokta.
  g.fillStyle = "rgba(255,255,255,.55)";
  g.beginPath();
  g.arc(gapLeft, midY, 7, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(gapRight, midY, 7, 0, Math.PI * 2);
  g.fill();
}

function drawPuffs(g: CanvasRenderingContext2D, x0: number, x1: number, y: number): void {
  for (let x = x0 + 34; x < x1; x += 62) {
    g.beginPath();
    g.arc(x, y, 26, 0, Math.PI * 2);
    g.fill();
  }
}

/** İp: gevşekken düz, gerginken kesikli. Hıza göre hafifçe geriye yaylanır. */
export function drawRope(
  g: CanvasRenderingContext2D,
  balloonX: number,
  balloonY: number,
  handleX: number,
  vx: number,
  held: boolean,
): void {
  const handleY = balloonY + T.ROPE_LEN;

  g.strokeStyle = "rgba(62,74,99,.55)";
  g.lineWidth = 5;
  g.lineCap = "round";
  g.setLineDash(held ? [16, 14] : []);
  g.beginPath();
  g.moveTo(balloonX, balloonY + T.BALLOON_R * 1.2);
  g.quadraticCurveTo(balloonX - vx * 0.09, balloonY + T.ROPE_LEN * 0.6, handleX, handleY);
  g.stroke();
  g.setLineDash([]);

  g.fillStyle = held ? "rgba(255,201,60,.95)" : "rgba(62,74,99,.55)";
  g.beginPath();
  g.arc(handleX, handleY, 15, 0, Math.PI * 2);
  g.fill();

  if (held) {
    g.strokeStyle = "rgba(255,201,60,.4)";
    g.lineWidth = 4;
    g.beginPath();
    g.arc(handleX, handleY, 34, 0, Math.PI * 2);
    g.stroke();
  }
}

export function drawBalloon(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  skin: Skin,
): void {
  const r = T.BALLOON_R;

  g.save();
  g.shadowColor = "rgba(20,30,50,.28)";
  g.shadowBlur = 26;
  g.shadowOffsetY = 10;
  const grd = g.createRadialGradient(x - r * 0.36, y - r * 0.4, r * 0.08, x, y, r * 1.18);
  grd.addColorStop(0, skin.inner);
  grd.addColorStop(0.45, skin.mid);
  grd.addColorStop(1, skin.outer);
  g.fillStyle = grd;
  g.beginPath();
  g.ellipse(x, y, r * 0.93, r, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // Düğüm
  g.fillStyle = skin.knot;
  g.beginPath();
  g.moveTo(x - r * 0.17, y + r * 0.9);
  g.lineTo(x + r * 0.17, y + r * 0.9);
  g.lineTo(x, y + r * 1.24);
  g.closePath();
  g.fill();

  // Spekülar nokta
  g.fillStyle = skin.gloss;
  g.beginPath();
  g.ellipse(x - r * 0.33, y - r * 0.35, r * 0.19, r * 0.3, -0.5, 0, Math.PI * 2);
  g.fill();
}

/** Combo ≥ 3 iken balonun etrafındaki altın aura. */
export function drawAura(g: CanvasRenderingContext2D, x: number, y: number): void {
  const outer = T.BALLOON_R * 2.6;
  const grd = g.createRadialGradient(x, y, T.BALLOON_R * 0.7, x, y, outer);
  grd.addColorStop(0, "rgba(255,201,60,.34)");
  grd.addColorStop(1, "rgba(255,201,60,0)");
  g.fillStyle = grd;
  g.beginPath();
  g.arc(x, y, outer, 0, Math.PI * 2);
  g.fill();
}

/** Hızlı yatay harekette balonun arkasında hız çizgileri. */
export function drawSpeedLines(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  vx: number,
): void {
  const n = Math.min(1, Math.abs(vx) / T.V_MAX);
  if (n <= 0.15) return;

  const dir = Math.sign(vx);
  g.strokeStyle = `rgba(255,255,255,${n * 0.4})`;
  g.lineWidth = 4;
  g.lineCap = "round";
  for (let i = -1; i <= 1; i++) {
    const yy = y + i * 26;
    g.beginPath();
    g.moveTo(x - dir * (T.BALLOON_R + 12), yy);
    g.lineTo(x - dir * (T.BALLOON_R + 12 + n * 110), yy);
    g.stroke();
  }
}

function roundRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  if (w <= 0) return;
  const rad = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
  g.fill();
}
