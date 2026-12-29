import type { Skin } from "../game/skins";
import { WORLD_W } from "../game/tuning";
import type { Speaker } from "../game/levels";
import {
  type G, ISLANDS, type Sprite, at, cloud, drawSprite, gumbur, makeSprite, mina, rainbow, tugi,
} from "./art";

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

// --------------------------------------------------------------------- harita

/**
 * On iki bölümün ekrandaki yeri (0–1). Aşağıdan yukarı kıvrılan yol; canvas yolu,
 * arayüz ise düğmeleri aynı noktalara koyar.
 */
export const MAP_POINTS: ReadonlyArray<readonly [number, number]> = [
  [0.18, 0.89], [0.5, 0.905], [0.82, 0.88],
  [0.84, 0.77], [0.52, 0.785], [0.18, 0.77],
  [0.16, 0.655], [0.48, 0.67], [0.82, 0.655],
  [0.8, 0.54], [0.5, 0.555], [0.22, 0.535],
];

export interface MapView {
  world: number;
  /** Tugi'nin beklediği bölüm (dünya içi sıra) ya da null. */
  here: number | null;
  /** Adanın ve gökyüzünün renk seviyesi. */
  vivid: number;
}

let islandSprites: Sprite[] | null = null;

export function drawMap(g: G, h: number, v: MapView, skin: Skin, nowMs: number): void {
  islandSprites ??= ISLANDS.map((draw) =>
    makeSprite(690, 750, (c) => {
      c.translate(345, 378);
      c.scale(1.5, 1.5);
      draw(c);
    }),
  );
  const open = v.here !== null;
  const w = open ? Math.min(560, h * 0.27) : 880;
  const iy = (open ? 0.3 : 0.5) * h + Math.sin(nowMs / 1300) * 8;
  drawSprite(g, islandSprites[v.world]!, WORLD_W / 2 - w / 2, iy - w * 0.55, w, v.vivid, 1);
  if (!open) return;

  // Yol: beyaz noktalar, son noktadan adaya bağlanır.
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  MAP_POINTS.forEach(([x, y], i) => {
    const px = x * WORLD_W;
    const py = y * h;
    if (i === 0) return g.moveTo(px, py);
    const [qx, qy] = MAP_POINTS[i - 1]!;
    // Satır sonlarında dışa doğru dönen kıvrım.
    const turn = Math.abs(qy - y) > 0.08 ? (x > 0.5 ? 130 : -130) : 0;
    g.quadraticCurveTo(((qx + x) / 2) * WORLD_W + turn, ((qy + y) / 2) * h, px, py);
  });
  g.quadraticCurveTo(WORLD_W * 0.12, h * 0.44, WORLD_W * 0.38, h * 0.36);
  g.strokeStyle = "#1c0a4a33";
  g.lineWidth = 34;
  g.stroke();
  g.strokeStyle = "#ffffff";
  g.lineWidth = 15;
  g.setLineDash([0.1, 36]);
  g.stroke();
  g.setLineDash([]);

  const [tx, ty] = MAP_POINTS[v.here!]!;
  tugi(g, tx * WORLD_W, ty * h - 142 + Math.sin(nowMs / 260) * 9, 44, skin, { look: Math.sin(nowMs / 900) });
}

// ------------------------------------------------------------------- konuşma

export interface TalkView {
  speaker: Speaker;
  happy: boolean;
  /** Konuşma balonunun üst kenarı (DB) — karakterler üstünde durur. */
  bottom: number;
}

export function drawTalk(g: G, h: number, v: TalkView, skin: Skin, nowMs: number): void {
  const s = Math.min(1, v.bottom / 1350);
  const hop = (who: Speaker): number => (v.speaker === who ? -Math.abs(Math.sin(nowMs / 190)) * 22 : 0);
  const size = (who: Speaker): number => (v.speaker === who ? 1.1 : 0.94);
  const floor = Math.min(v.bottom, h);

  at(g, WORLD_W / 2, floor, s, () => {
    cloud(g, -330, 30, 1.9);
    cloud(g, 60, 60, 2.1);
    cloud(g, 400, 40, 1.8);
    gumbur(g, 235, -800 + Math.sin(nowMs / 700) * 14 + hop("gumbur"), 1.45 * size("gumbur"), v.happy);
    at(g, 0, 0, 1, () => {
      const my = -400 + hop("mina");
      const bx = 60 + Math.sin(nowMs / 900) * 12;
      const by = -480 + hop("tugi");
      g.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        const o = (i - 2.5) * 3.4;
        g.strokeStyle = rainbow(i);
        g.beginPath();
        g.moveTo(bx + o * 0.4, by + 145);
        g.quadraticCurveTo(bx - 20 + o, by + 330, -270 + 54 * 2.3 + o * 0.4, my - 8 * 2.3);
        g.stroke();
      }
      mina(g, -270, my, 2.3);
      tugi(g, bx, by, 125 * size("tugi"), skin, { tilt: Math.sin(nowMs / 900) * 0.08, look: v.speaker === "gumbur" ? 0.8 : -0.4 });
    });
  });
}
