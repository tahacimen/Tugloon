import type { PowerKind } from "../game/items";
import type { Skin } from "../game/skins";
import { WORLD_W } from "../game/tuning";
import { FONT, type G, INK, RAINBOW, at, box, candyText, drop, lin, powerIcon } from "./art";

/** Ekranda beliren kısa yazı: "Süper!", güç adı, dünya adı. */
export interface Shout {
  text: string;
  color: string;
  /** 1 → 0. */
  life: number;
  /** Yenisi gelince yukarı itilme (DB). */
  lift: number;
}

export interface HudState {
  /** Üst safe-area payı (DB). */
  top: number;
  points: number;
  multiplier: number;
  label: string;
  /** Renk çubuğu doluluğu (0–1). */
  vivid: number;
  /** Etkin güçler ve kalan oranları. */
  powers: Array<[PowerKind, number]>;
  skin: Skin;
}

export function drawHud(g: G, s: HudState, nowMs: number): void {
  const y = s.top + 34;

  // Renk çubuğu
  box(g, 34, y + 7, 350, 78, 39, "#1c0a4a40");
  box(g, 34, y, 350, 78, 39, "#fff");
  box(g, 108, y + 21, 252, 36, 18, "#ddd3f2");
  if (s.vivid > 0.02) {
    g.save();
    g.beginPath();
    g.rect(108, y, Math.max(20, 252 * s.vivid), 78);
    g.clip();
    box(g, 108, y + 21, 252, 36, 18, lin(g, 108, 0, 360, 0, ...RAINBOW));
    box(g, 120, y + 26, 228, 8, 4, "#fff7");
    g.restore();
  }
  drop(g, 72, y + 42, 19, s.vivid > 0.99 && Math.sin(nowMs / 120) > 0 ? "#ffd92e" : "#ff3d81");

  g.textAlign = "left";
  g.font = `600 34px ${FONT}`;
  g.lineJoin = "round";
  g.lineWidth = 9;
  g.strokeStyle = INK;
  g.strokeText(s.label, 48, y + 122);
  g.fillStyle = "#fff";
  g.fillText(s.label, 48, y + 122);

  // Skor
  g.textAlign = "center";
  candyText(g, String(s.points), WORLD_W / 2, y + 96, 116, "#fff");
  if (s.multiplier > 1) candyText(g, `×${s.multiplier}`, WORLD_W / 2, y + 166, 60, "#ffd92e");

  // Etkin güçler, kalan süre halkasıyla
  s.powers.forEach(([kind, left], i) => {
    const cx = 92;
    const cy = y + 206 + i * 122;
    at(g, cx, cy, 0.88, () => powerIcon(g, kind, s.skin));
    g.strokeStyle = INK;
    g.lineWidth = 9;
    g.lineCap = "round";
    g.beginPath();
    g.arc(cx, cy, 48, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
    g.stroke();
  });
}

export function drawShouts(g: G, shouts: readonly Shout[], y: number): void {
  g.textAlign = "center";
  for (const s of shouts) {
    const grow = Math.min(1, (1 - s.life) * 9);
    // Uzun yazı ekrana sığsın.
    const size = Math.min(124, 1500 / Math.max(1, s.text.length));
    g.globalAlpha = Math.min(1, s.life * 3.5);
    at(g, WORLD_W / 2, y - s.lift - (1 - s.life) * 70, Math.max(0.01, grow * (1 + Math.sin(grow * Math.PI) * 0.35)), () => {
      g.rotate(-0.06);
      candyText(g, s.text, 0, 0, size, s.color);
    });
  }
  g.globalAlpha = 1;
}
