import type { Barrier } from "../game/barriers";
import type { Item } from "../game/items";
import type { Skin } from "../game/skins";
import { T, WORLD_W } from "../game/tuning";
import { type G, at, drop, gateBeam, oval, poly, powerIcon, rainbow, star, tugi } from "./art";
import { mixRGB, css } from "./bands";

/** Kapının çizilen kalınlığı. Çarpışma T.THICKNESS'tir; fark affedicilik payıdır. */
const GATE_H = 62;

/** Kapı: iki kol ve boşluğun iki yanında altın başlık. */
export function drawBarrier(g: G, b: Barrier, color: number, gem: string): void {
  const left = b.gapCenter - b.gapWidth / 2;
  const right = b.gapCenter + b.gapWidth / 2;
  const y = b.y + (T.THICKNESS - GATE_H) / 2;
  const over = 80;
  gateBeam(g, -over, y, left + over, GATE_H, color, false, gem);
  gateBeam(g, right, y, WORLD_W + over - right, GATE_H, color, true, gem);
}

export function drawItem(g: G, it: Item, skin: Skin, nowMs: number): void {
  if (it.y < -120) return;
  if (it.power) {
    at(g, it.x, it.y, 1.15 + Math.sin(nowMs / 170) * 0.07, () => powerIcon(g, it.power!, skin));
    return;
  }
  if (it.gold) {
    at(g, it.x, it.y, 1 + Math.sin(nowMs / 190) * 0.06, () => {
      // Dönen ışınlar: uzaktan da "değerli" okunsun.
      g.save();
      g.rotate(nowMs / 900);
      for (let i = 0; i < 8; i++) {
        g.rotate(Math.PI / 4);
        poly(g, "#fff3a08c", -9, -40, 9, -40, 0, -86);
      }
      g.restore();
      oval(g, 0, 0, 58, 58, "#ffe45c66");
      drop(g, 0, 4, 40, "#ffc21a");
      star(g, 0, 16, 17, "#fff6b8", "#e08a00");
    });
    return;
  }
  oval(g, it.x, it.y, 48, 48, "#ffffff40");
  drop(g, it.x, it.y + Math.sin(nowMs / 240 + it.color) * 5, 25, rainbow(it.color));
}

/** Gökkuşağı ipi: altı ince tel. Renkler solgunken ip de solgundur. */
export function drawRope(
  g: G, x: number, y: number, r: number, handleX: number, vx: number, held: boolean, vivid: number,
): void {
  const hy = y + T.ROPE_LEN;
  g.lineWidth = 4.5;
  g.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    const o = (i - 2.5) * 4;
    g.strokeStyle = fade(rainbow(i), vivid);
    g.beginPath();
    g.moveTo(x + o * 0.4, y + r * 1.2);
    g.quadraticCurveTo(x - vx * 0.09 + o, y + T.ROPE_LEN * 0.6, handleX + o, hy - 14);
    g.stroke();
  }
  const s = held ? 1 : 0.8;
  oval(g, handleX, hy + 6, 36 * s, 36 * s, "#c26a00");
  oval(g, handleX, hy, 36 * s, 36 * s, "#ffd02e");
  oval(g, handleX, hy, 24 * s, 24 * s, "#fff");
  oval(g, handleX, hy, 16 * s, 16 * s, held ? "#ff3d81" : "#a99bc9");
}

function fade(hex: string, vivid: number): string {
  if (vivid > 0.98) return hex;
  const n = parseInt(hex.slice(1), 16);
  return css(mixRGB([119, 125, 146], [n >> 16, (n >> 8) & 255, n & 255], vivid));
}

export function drawBalloon(
  g: G, x: number, y: number, r: number, skin: Skin, vx: number, mood: "smile" | "happy" | "ouch",
): void {
  const n = Math.max(-1, Math.min(1, vx / 700));
  tugi(g, x, y, r, skin, { tilt: n * 0.32, look: n, mood });
}

export interface Aura {
  combo: boolean;
  shield: boolean;
  magnet: boolean;
  rocket: boolean;
}

/** Balonun çevresindeki güç etkileri. */
export function drawPowerAura(g: G, x: number, y: number, r: number, nowMs: number, a: Aura): void {
  const ring = (radius: number, color: string, w: number, from = 0, to = Math.PI * 2): void => {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.beginPath();
    g.arc(x, y, radius, from, to);
    g.stroke();
  };
  if (a.combo) {
    oval(g, x, y, r * 1.75, r * 1.75, "rgba(255,216,70,.22)");
    oval(g, x, y, r * 1.4, r * 1.4, "rgba(255,226,110,.28)");
  }
  if (a.magnet) {
    for (const k of [0, 0.5]) {
      const p = (nowMs / 850 + k) % 1;
      ring(T.MAGNET_R * (1 - p * 0.75), `rgba(255,226,90,${p * 0.7})`, 8);
    }
  }
  if (a.rocket) {
    const f = 1 + Math.sin(nowMs / 30) * 0.15;
    for (const [w, h, c] of [[0.7, 3, "#ff3d5e"], [0.5, 2.3, "#ff9320"], [0.28, 1.6, "#fff3a0"]] as const) {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x - r * w, y + r * 0.7);
      g.quadraticCurveTo(x, y + r * 0.7 + r * h * f * 1.5, x + r * w, y + r * 0.7);
      g.fill();
    }
  }
  if (a.shield) {
    oval(g, x, y, r * 1.6, r * 1.6, "#8ff0ff44");
    ring(r * 1.6, "#e2fdff", 7);
    ring(r * 1.35, "#ffffff", 9, 3.5, 4.3);
  }
}
