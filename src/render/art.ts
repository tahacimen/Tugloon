/**
 * Ortak çizim takımı: karakterler, adalar, kapılar, simgeler.
 *
 * Hepsi kodla çizilir, görsel dosyası yoktur. Işık her yerde sol üstten gelir.
 * Koordinatlar yereldir; çağıran taraf konum ve ölçek verir.
 */
import type { Skin } from "../game/skins";
import type { PowerKind } from "../game/items";
import type { GoalKind } from "../game/levels";

export type G = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;

const TAU = Math.PI * 2;
export const RAINBOW = ["#ff3d5e", "#ff9320", "#ffd92e", "#3ddc68", "#2fb4ff", "#a955ff"] as const;
export const INK = "#2a1458";
export const FONT = "'Baloo 2', ui-rounded, 'Segoe UI', system-ui, sans-serif";

export function rainbow(i: number): string {
  return RAINBOW[((i % 6) + 6) % 6]!;
}

export function lin(g: G, x0: number, y0: number, x1: number, y1: number, ...c: string[]): CanvasGradient {
  const l = g.createLinearGradient(x0, y0, x1, y1);
  c.forEach((k, i) => l.addColorStop(i / (c.length - 1), k));
  return l;
}

function rad(g: G, x: number, y: number, r: number, ...c: string[]): CanvasGradient {
  const l = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.15);
  c.forEach((k, i) => l.addColorStop(i / (c.length - 1), k));
  return l;
}

export function oval(g: G, x: number, y: number, a: number, b: number, f: Paint, rot = 0): void {
  g.fillStyle = f;
  g.beginPath();
  g.ellipse(x, y, a, b, rot, 0, TAU);
  g.fill();
}

export function box(g: G, x: number, y: number, w: number, h: number, r: number, f: Paint): void {
  if (w <= 0) return;
  const q = Math.min(r, w / 2, h / 2);
  g.fillStyle = f;
  g.beginPath();
  g.moveTo(x + q, y);
  g.arcTo(x + w, y, x + w, y + h, q);
  g.arcTo(x + w, y + h, x, y + h, q);
  g.arcTo(x, y + h, x, y, q);
  g.arcTo(x, y, x + w, y, q);
  g.fill();
}

export function poly(g: G, f: Paint, ...p: number[]): void {
  g.fillStyle = f;
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!);
  g.closePath();
  g.fill();
}

function stroke(g: G, x: number, y: number, r: number, a: number, b: number, c: string, w: number): void {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = "round";
  g.beginPath();
  g.arc(x, y, r, a, b);
  g.stroke();
}

export function at(g: G, x: number, y: number, s: number, draw: () => void): void {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  draw();
  g.restore();
}

/** Mor dış çizgili, şeker gibi yazı. Oyundaki bütün büyük yazılar bunu kullanır. */
export function candyText(g: G, text: string, x: number, y: number, size: number, fill: string): void {
  g.font = `800 ${size}px ${FONT}`;
  g.lineJoin = "round";
  g.strokeStyle = "#4a1c9c";
  g.lineWidth = size * 0.24;
  g.strokeText(text, x, y);
  g.fillStyle = fill;
  g.fillText(text, x, y);
}

export function star(g: G, x: number, y: number, r: number, f = "#ffd02e", edge = "#e08a00"): void {
  const layer = (k: number, dy: number, c: string): void => {
    g.fillStyle = c;
    g.strokeStyle = c;
    g.lineJoin = "round";
    g.lineWidth = r * 0.28;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const q = (i % 2 ? 0.5 : 0.95) * r * k;
      g.lineTo(x + Math.cos(a) * q, y + dy + Math.sin(a) * q);
    }
    g.closePath();
    g.fill();
    g.stroke();
  };
  layer(1, r * 0.14, edge);
  layer(1, 0, f);
  layer(0.6, -r * 0.05, "#fff5");
}

export function cloud(g: G, x: number, y: number, s: number, top = "#fff", bottom = "#d3ecff"): void {
  const puffs = [[-95, 8, 48], [-42, -24, 62], [30, -34, 72], [92, 2, 52]] as const;
  at(g, x, y, s, () => {
    g.fillStyle = bottom;
    g.beginPath();
    for (const [a, b, r] of puffs) {
      g.moveTo(a + r, b);
      g.arc(a, b, r, 0, TAU);
    }
    g.rect(-95, 8, 190, 48);
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = top;
    g.beginPath();
    for (const [a, b, r] of puffs) {
      g.moveTo(a + r, b - 16);
      g.arc(a - 5, b - 16, r, 0, TAU);
    }
    g.fill();
    g.restore();
  });
}

export function drop(g: G, x: number, y: number, r: number, c: string): void {
  const shape = (k: number, f: string): void => {
    g.fillStyle = f;
    g.beginPath();
    g.moveTo(x, y - r * 1.5 * k);
    g.bezierCurveTo(x + r * 0.5 * k, y - r * 0.75 * k, x + r * k, y - r * 0.2 * k, x + r * k, y + r * 0.3 * k);
    g.arc(x, y + r * 0.3 * k, r * k, 0, Math.PI);
    g.bezierCurveTo(x - r * k, y - r * 0.2 * k, x - r * 0.5 * k, y - r * 0.75 * k, x, y - r * 1.5 * k);
    g.fill();
  };
  shape(1.2, "#fff");
  shape(1, c);
  oval(g, x + r * 0.2, y + r * 0.55, r * 0.55, r * 0.45, "#0002");
  oval(g, x - r * 0.38, y + r * 0.05, r * 0.18, r * 0.34, "#fffd", 0.3);
}

// ---------------------------------------------------------------- karakterler

export interface Pose {
  tilt?: number;
  /** Göz bebeği yönü, -1..1. */
  look?: number;
  mood?: "smile" | "happy" | "ouch";
}

/** Tugi: pilot gözlüklü balon. r = gövde yarıçapı. */
export function tugi(g: G, x: number, y: number, r: number, skin: Skin, pose: Pose = {}): void {
  const body = (): void => {
    g.beginPath();
    g.moveTo(0, -53);
    g.bezierCurveTo(36, -53, 51, -28, 49, -2);
    g.bezierCurveTo(47, 27, 21, 46, 0, 55);
    g.bezierCurveTo(-21, 46, -47, 27, -49, -2);
    g.bezierCurveTo(-51, -28, -36, -53, 0, -53);
  };
  const look = (pose.look ?? 0) * 4;

  at(g, x, y, r / 50, () => {
    g.rotate(pose.tilt ?? 0);
    if (skin.decor === "panda") {
      for (const k of [-1, 1]) oval(g, k * 34, -44, 16, 16, "#2a2438");
    } else if (skin.decor === "bee") {
      for (const k of [-1, 1]) {
        oval(g, k * 56, -4, 24, 14, "#ffffffc0", k * -0.5);
        oval(g, k * 52, 14, 17, 10, "#ffffff90", k * 0.35);
      }
    }
    poly(g, skin.knot, -9, 50, 9, 50, 14, 63, -14, 63);
    g.fillStyle = rad(g, 0, 0, 54, skin.inner, skin.mid, skin.outer);
    body();
    g.fill();

    g.save();
    body();
    g.clip();
    stroke(g, -4, -6, 48, 0.1, 1.5, "#ffffff40", 5);
    if (skin.decor === "strawberry") {
      for (const [a, b] of [[-36, 2], [-24, 27], [-8, 39], [10, 39], [25, 27], [38, 4], [0, 31]] as const) {
        oval(g, a, b, 2.6, 4.4, "#ffe36b");
      }
    } else if (skin.decor === "melon") {
      // Karpuz çizgileri: tepeden dibe, kenara doğru kavislenen zikzaklar.
      g.strokeStyle = "#0a6b34";
      g.lineWidth = 6;
      g.lineJoin = "round";
      for (const k of [-44, -23, 0, 23, 44]) {
        g.beginPath();
        for (let i = 0; i <= 12; i++) {
          const a = i / 12;
          g.lineTo(k * Math.sin(Math.PI * (0.08 + a * 0.84)) + (i % 2 ? 2.5 : -2.5), -54 + a * 110);
        }
        g.stroke();
      }
    } else if (skin.decor === "lantern") {
      // Kâğıt fener: yatay kaburgalar, altta ve üstte kırmızı kuşak.
      for (const y of [-14, 6, 24]) {
        g.strokeStyle = "#d9481cb0";
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(-52, y - 5);
        g.quadraticCurveTo(0, y + 9, 52, y - 5);
        g.stroke();
      }
      box(g, -40, -56, 80, 13, 2, "#d3123a");
      box(g, -40, 38, 80, 20, 2, "#d3123a");
      box(g, -40, 36, 80, 3.5, 0, "#ffd92e");
    } else if (skin.decor === "captain") {
      for (const y of [28, 41]) box(g, -52, y, 104, 6.5, 0, "#fff");
    } else if (skin.decor === "bee") {
      for (const y of [27, 43]) box(g, -52, y, 104, 9, 0, "#3a1e0a");
    } else if (skin.decor === "panda") {
      for (const k of [-1, 1]) oval(g, k * 18, 1, 16, 19, "#2a2438", k * 0.35);
    } else if (skin.decor === "rainbow") {
      for (let i = 0; i < 6; i++) box(g, -52, -54 + i * 18.5, 104, 19, 0, `${rainbow(i)}d0`);
    } else if (skin.decor === "crown") {
      for (const [x, y] of [[-34, 14], [33, 20], [-20, 34], [16, 40], [0, 28]] as const) star(g, x, y, 5);
    }
    box(g, -60, -34, 120, 9, 0, "#7a3a12");
    g.restore();
    if (skin.decor === "strawberry") {
      for (let i = -2; i < 3; i++) {
        poly(g, i % 2 ? "#27a844" : "#46d162", i * 7 - 7, -53, i * 7 + 7, -53, i * 14, -40 + Math.abs(i) * 2);
      }
      box(g, -3, -66, 6, 16, 3, "#27a844");
    } else if (skin.decor === "melon") {
      stroke(g, 7, -58, 7, Math.PI, TAU * 0.95, "#5a8a1f", 4.5);
      oval(g, -9, -55, 11, 5, "#46d162");
    } else if (skin.decor === "lantern") {
      stroke(g, 0, -57, 8, Math.PI, TAU, "#ffd92e", 4);
      for (const k of [-6, 0, 6]) box(g, k - 1.5, 62, 3, 15, 1, "#ffd92e");
    } else if (skin.decor === "captain") {
      oval(g, 0, -66, 33, 14, "#fff");
      box(g, -25, -64, 50, 15, 4, "#12308f");
      oval(g, 0, -48, 28, 5, "#0b1f63");
      star(g, 0, -58, 7);
    } else if (skin.decor === "crown") {
      poly(g, "#e08a00", -26, -46, -31, -78, -14, -64, 0, -86, 14, -64, 31, -78, 26, -46);
      poly(g, "#ffd92e", -23, -49, -27, -71, -13, -59, 0, -79, 13, -59, 27, -71, 23, -49);
      oval(g, 0, -57, 4.5, 5, "#ff3d81");
      for (const k of [-1, 1]) oval(g, k * 14, -54, 3, 3.5, "#2fc0ff");
    } else if (skin.decor === "bee") {
      for (const k of [-1, 1]) {
        g.strokeStyle = "#3a1e0a";
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(k * 7, -51);
        g.quadraticCurveTo(k * 9, -68, k * 19, -70);
        g.stroke();
        oval(g, k * 20, -70, 4.5, 4.5, "#3a1e0a");
      }
    }

    oval(g, -25, -36, 8, 12, skin.gloss, 0.75);
    for (const s of [-1, 1]) {
      // Gözlük
      oval(g, s * 15, -31, 15, 13, "#ffbd1f");
      oval(g, s * 15, -31, 11, 9.5, lin(g, 0, -40, 0, -20, "#dffbff", "#2fc0ff"));
      oval(g, s * 15 - 4, -34, 3, 3.6, "#fff");
      // Göz
      if (pose.mood === "happy") {
        stroke(g, s * 16, 2, 7, Math.PI, TAU, skin.decor === "panda" ? "#fff" : "#3a0d34", 4.5);
      } else {
        oval(g, s * 16, -1, 10.5, 13, "#fff");
        oval(g, s * 16 + look, 1, 6.6, 8.6, "#3a0d34");
        oval(g, s * 16 + look - 2.2, -2.4, 2.5, 3, "#fff");
      }
      oval(g, s * 30, 13, 7, 4.6, "#ffffff4d");
    }
    if (pose.mood === "ouch") {
      oval(g, 0, 20, 5, 7, "#6d0c30");
    } else {
      g.fillStyle = "#6d0c30";
      g.beginPath();
      g.arc(0, 13, 10, 0, Math.PI);
      g.closePath();
      g.fill();
      oval(g, 0, 20, 5.5, 3, "#ff8aa5");
    }
  });
}

/** Mina: ipin ucunu tutan çocuk. Eli yerel (54, -8) noktasındadır. */
export function mina(g: G, x: number, y: number, s: number): void {
  at(g, x, y, s, () => {
    oval(g, 0, 152, 52, 9, "#0002");
    box(g, -22, 92, 17, 56, 8, "#7a4bff");
    box(g, 6, 92, 17, 56, 8, "#6538e0");
    box(g, -28, 138, 26, 15, 7, "#ff3d81");
    box(g, 3, 138, 26, 15, 7, "#d91d62");
    g.strokeStyle = "#f0a878";
    g.lineWidth = 14;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(24, 46);
    g.quadraticCurveTo(52, 30, 54, -8);
    g.moveTo(-24, 48);
    g.quadraticCurveTo(-46, 66, -40, 88);
    g.stroke();
    g.fillStyle = lin(g, -34, 0, 34, 0, "#ffe04d", "#ffae12");
    g.beginPath();
    g.moveTo(-22, 32);
    g.lineTo(22, 32);
    g.quadraticCurveTo(30, 70, 42, 104);
    g.quadraticCurveTo(0, 116, -42, 104);
    g.quadraticCurveTo(-30, 70, -22, 32);
    g.fill();
    oval(g, -46, 6, 17, 24, "#5a2413", 0.3);
    oval(g, 46, 6, 17, 24, "#431709", -0.3);
    oval(g, 0, -12, 46, 45, "#6b2c17");
    oval(g, 0, -3, 38, 37, lin(g, -30, -30, 30, 30, "#ffd0a3", "#f3a877"));
    g.fillStyle = "#6b2c17";
    g.beginPath();
    g.moveTo(-41, -6);
    g.quadraticCurveTo(-30, -50, 4, -46);
    g.quadraticCurveTo(40, -44, 41, -6);
    g.quadraticCurveTo(22, -14, 8, -30);
    g.quadraticCurveTo(-10, -10, -41, -6);
    g.fill();
    oval(g, -40, -14, 9, 9, "#ff3d81");
    oval(g, 40, -14, 9, 9, "#ff3d81");
    for (const k of [-1, 1]) {
      oval(g, k * 14, 3, 6, 8, "#3a1530");
      oval(g, k * 14 - 2, 0, 2.2, 2.6, "#fff");
      oval(g, k * 24, 15, 7, 4, "#ff7d7d99");
    }
    g.fillStyle = "#a3203f";
    g.beginPath();
    g.arc(0, 14, 9, 0, Math.PI);
    g.closePath();
    g.fill();
  });
}

/** Gümbür: küskün fırtına bulutu. */
export function gumbur(g: G, x: number, y: number, s: number, happy = false): void {
  at(g, x, y, s, () => {
    if (!happy) {
      for (const k of [-60, 20, 80]) {
        poly(g, "#ffd92e", k, 50, k + 24, 50, k + 12, 76, k + 26, 76, k - 12, 122, k - 1, 88, k - 14, 88);
      }
    }
    cloud(g, 0, 0, 1.25, happy ? "#fff" : "#8d7bd8", happy ? "#ffc4e6" : "#4a3a96");
    if (!happy) {
      poly(g, "#241352", -62, -38, -14, -20, -16, -12, -62, -28);
      poly(g, "#241352", 62, -38, 14, -20, 16, -12, 62, -28);
    }
    for (const k of [-1, 1]) {
      if (happy) {
        stroke(g, k * 32, 0, 13, Math.PI, TAU, "#241352", 8);
      } else {
        oval(g, k * 34, -2, 17, 17, "#fff");
        oval(g, k * 31, 2, 9, 10, "#241352");
        oval(g, k * 31 - 3, -2, 3, 3, "#fff");
      }
      oval(g, k * 66, 20, 14, 8, happy ? "#ff7bb0" : "#c06be0");
    }
    stroke(g, 0, happy ? 14 : 42, 18, happy ? 0.2 : Math.PI * 1.15, happy ? Math.PI - 0.2 : Math.PI * 1.85, "#241352", 8);
  });
}

// --------------------------------------------------------------------- kapılar

/** Kapı renkleri: açık, orta, koyu. Bantlar buradan indeksle seçer. */
export const GATE_COLORS = [
  ["#ff9be0", "#e83fb4", "#9b1684"],
  ["#c9a1ff", "#8748f2", "#4a1cae"],
  ["#ffbf7a", "#ff7a2b", "#b83c05"],
  ["#7ff0e0", "#12c3b4", "#06786f"],
] as const;

/** Kapının tek kolu. Uç başlığının iç kenarı tam `x + w` ya da `x`'te biter. */
export function gateBeam(g: G, x: number, y: number, w: number, h: number, color: number, capLeft: boolean, gem: string): void {
  if (w <= 0) return;
  const [a, b, c] = GATE_COLORS[color]!;
  const r = h * 0.42;
  box(g, x, y + 9, w, h, r, "#1c0a4a33");
  box(g, x, y, w, h, r, c);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h * 0.84);
  g.clip();
  box(g, x, y, w, h * 0.84, r, lin(g, 0, y, 0, y + h, a, b));
  g.fillStyle = "#ffffff38";
  g.beginPath();
  for (let m = Math.ceil((x - 60) / 88) * 88; m < x + w; m += 88) {
    g.moveTo(m + 26, y);
    g.lineTo(m + 56, y);
    g.lineTo(m + 30, y + h);
    g.lineTo(m, y + h);
  }
  g.fill();
  g.restore();
  box(g, x + 18, y + h * 0.11, w - 36, h * 0.13, 6, "#ffffff8c");

  const cw = 46;
  const cx = capLeft ? x : x + w - cw;
  box(g, cx, y - 9, cw, h + 20, 20, "#c26a00");
  box(g, cx, y - 9, cw, h + 12, 20, lin(g, cx, 0, cx + cw, 0, "#fff0a0", "#ffc21a", "#f39a00"));
  oval(g, cx + cw / 2, y + h / 2 - 3, 12, 15, "#fff");
  oval(g, cx + cw / 2, y + h / 2 - 3, 9, 12, gem);
  oval(g, cx + cw / 2 - 3, y + h / 2 - 7, 2.5, 3.5, "#fffc");
}

// -------------------------------------------------------------------- simgeler

/** Güç simgesi, yarıçap 50. */
/** Kâğıt fener; merkez gövdenin ortası. */
const lantern = (g: G, x: number, y: number, s: number): void =>
  at(g, x, y, s, () => {
    stroke(g, 0, -20, 7, Math.PI, TAU, "#ffe9a0", 3);
    oval(g, 0, 0, 21, 22, "#ff9a1f");
    oval(g, 0, 0, 13, 21, "#ffc93a");
    oval(g, 0, 1, 7, 15, "#fff6b8");
    box(g, -11, -24, 22, 7, 3, "#d3123a");
    box(g, -11, 17, 22, 7, 3, "#d3123a");
    box(g, -1.5, 24, 3, 9, 1, "#ffd92e");
  });

export function powerIcon(g: G, kind: PowerKind, skin: Skin): void {
  const disc = (a: string, b: string, c: string): void => {
    oval(g, 0, 0, 50, 50, "#fff");
    oval(g, 0, 0, 43, 43, rad(g, 0, 0, 43, a, b, c));
  };
  switch (kind) {
    case "shield":
      disc("#c9fbff", "#2fc0ff", "#0a6fe0");
      g.fillStyle = "#fff";
      g.beginPath();
      g.moveTo(0, -28);
      g.quadraticCurveTo(14, -18, 25, -18);
      g.quadraticCurveTo(26, 14, 0, 29);
      g.quadraticCurveTo(-26, 14, -25, -18);
      g.quadraticCurveTo(-14, -18, 0, -28);
      g.fill();
      break;
    case "magnet":
      disc("#fff3a0", "#ffc21a", "#f08a00");
      g.lineCap = "butt";
      g.strokeStyle = "#f0204e";
      g.lineWidth = 15;
      g.beginPath();
      g.moveTo(-17, -22);
      g.lineTo(-17, 2);
      g.arc(0, 2, 17, Math.PI, 0, true);
      g.lineTo(17, -22);
      g.stroke();
      for (const s of [-1, 1]) box(g, s * 17 - 7.5, -25, 15, 12, 1, "#fff");
      break;
    case "slow":
      disc("#d9ffb8", "#58d64a", "#128a3a");
      poly(g, "#fff", -18, -22, 18, -22, 0, 0);
      poly(g, "#fff", 0, 0, 18, 22, -18, 22);
      poly(g, "#ff9320", -11, -14, 11, -14, 0, 0);
      poly(g, "#ff9320", 0, 10, 12, 20, -12, 20);
      box(g, -22, -29, 44, 9, 4, "#8a4a1c");
      box(g, -22, 20, 44, 9, 4, "#8a4a1c");
      break;
    case "rocket":
      disc("#ffc9f0", "#d94bff", "#7a14c8");
      g.save();
      g.rotate(0.5);
      poly(g, "#ffd92e", -9, 20, 9, 20, 0, 38);
      poly(g, "#ff3d5e", -20, 20, -8, 0, 8, 0, 20, 20);
      oval(g, 0, -4, 12, 27, "#fff");
      oval(g, 0, -9, 6, 6, "#2fb4ff");
      g.restore();
      break;
    case "lantern":
      oval(g, 0, 0, 82, 82, "#ffd95a26");
      oval(g, 0, 0, 64, 64, "#ffd95a40");
      disc("#7a4bff", "#4a1cae", "#2a0c78");
      lantern(g, 0, 0, 1);
      break;
    case "giant":
      disc("#fff0a0", "#ff8a2b", "#e0301e");
      tugi(g, 0, 1, 25, skin);
      for (const k of [-1, 1]) poly(g, "#fff", k * 38, 0, k * 28, -9, k * 28, 9);
      break;
  }
}

/** Can. Merkez (0,0), yaklaşık 60 geniş. */
export function heart(g: G, alive: boolean): void {
  for (const [k, c] of [[1.28, "#fff"], [1, alive ? "#ff2f5e" : "#b3abc9"]] as const) {
    at(g, 0, 0, k, () => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(0, 26);
      g.bezierCurveTo(-46, -4, -24, -36, 0, -13);
      g.bezierCurveTo(24, -36, 46, -4, 0, 26);
      g.fill();
    });
  }
  oval(g, -11, -10, 5, 6, "#fffb");
}

/** Bölüm hedefi simgesi, yarıçap 50. */
export function goalIcon(g: G, goal: GoalKind, skin: Skin): void {
  switch (goal) {
    case "drops":
      drop(g, 0, 6, 30, "#ff3d81");
      break;
    case "gates":
      // Üst üste iki kapı ve aralarından yukarı ok
      for (const [y, c] of [[-34, 0], [14, 1]] as const) {
        at(g, 0, y, 0.42, () => {
          gateBeam(g, -122, 0, 92, 58, c, false, "#2fb4ff");
          gateBeam(g, 30, 0, 92, 58, c, true, "#2fb4ff");
        });
      }
      poly(g, "#ff3d81", 0, -50, 13, -30, 5, -30, 5, 48, -5, 48, -5, -30, -13, -30);
      break;
    case "perfects":
      star(g, 0, 0, 40);
      break;
    case "lanterns":
      powerIcon(g, "lantern", skin);
      break;
    case "smashes":
      powerIcon(g, "giant", skin);
      break;
  }
}

// ---------------------------------------------------------------------- adalar

const tree = (g: G, x: number, y: number, s: number, a = "#5ee06b", b = "#129a4e"): void =>
  at(g, x, y, s, () => {
    box(g, -7, -40, 14, 44, 5, "#9a5524");
    oval(g, -2, -62, 38, 38, b);
    oval(g, -7, -69, 31, 30, a);
    oval(g, -16, -80, 9, 7, "#fff6");
    for (const [p, q] of [[8, -56], [-20, -56], [2, -82]] as const) oval(g, p, q, 5, 5, "#ff3d5e");
  });

/** Ada gövdesi: üst yüzey y=0'da. */
const rock = (g: G, a: string, b: string): void => {
  g.fillStyle = lin(g, -200, 0, 200, 0, "#c78cff", "#7a3fd0");
  g.beginPath();
  g.moveTo(-205, 6);
  g.bezierCurveTo(-180, 90, -120, 80, -95, 140);
  g.bezierCurveTo(-70, 190, -30, 170, -5, 235);
  g.bezierCurveTo(30, 180, 70, 190, 95, 125);
  g.bezierCurveTo(125, 80, 185, 85, 205, 6);
  g.fill();
  poly(g, "#5a27aa66", 10, 20, 205, 6, 170, 72, 110, 95, 80, 160, 20, 195);
  poly(g, "#ffffff30", -150, 40, -90, 40, -70, 110, -90, 130);
  oval(g, 0, 8, 212, 40, b);
  oval(g, 0, 0, 212, 38, a);
  oval(g, -60, -9, 110, 13, "#ffffff40");
};

const house = (g: G, x: number, y: number, s: number, wall: string, roof: string): void =>
  at(g, x, y, s, () => {
    box(g, -34, -54, 68, 56, 6, wall);
    box(g, 8, -54, 26, 56, 6, "#0001");
    poly(g, roof, -44, -50, 0, -96, 44, -50);
    poly(g, "#0002", 2, -50, 0, -96, 44, -50);
    box(g, -9, -28, 18, 30, 9, "#7a3a12");
    oval(g, -20, -32, 7, 8, "#fff3a0");
    oval(g, 20, -32, 7, 8, "#fff3a0");
  });

const mill = (g: G, x: number, y: number, s: number, turn = 0.4): void =>
  at(g, x, y, s, () => {
    poly(g, "#e8d4ff", -34, 0, -22, -104, 22, -104, 34, 0);
    poly(g, "#b795e8", 6, 0, 4, -104, 22, -104, 34, 0);
    poly(g, "#ff3d81", -32, -100, 0, -148, 32, -100);
    poly(g, "#c4094e", 4, -100, 0, -148, 32, -100);
    box(g, -11, -34, 22, 36, 11, "#7a3a12");
    oval(g, -6, -68, 9, 9, "#fff3a0");
    g.save();
    g.translate(0, -108);
    g.rotate(turn);
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      box(g, -3, 0, 6, 72, 2, "#8a4a1c");
      box(g, 3, 16, 20, 56, 4, i % 2 ? "#ffd02e" : "#fff");
    }
    g.restore();
    oval(g, 0, -108, 8, 8, "#ff9320");
  });

const flower = (g: G, x: number, y: number, c: string): void => {
  for (let i = 0; i < 5; i++) {
    oval(g, x + Math.cos((i * TAU) / 5) * 7, y + Math.sin((i * TAU) / 5) * 6, 5, 5, c);
  }
  oval(g, x, y, 4.5, 4.5, "#ffd92e");
};

/** Çarşı kulesi; tepesindeki yıldız hafifçe sallanır. */
const dome = (g: G, x: number, s: number, c: string, d: string, t: number): void =>
  at(g, x, 0, s, () => {
    box(g, -38, -70, 76, 74, 6, "#ffe9c4");
    box(g, 8, -70, 30, 74, 6, "#f2b978");
    oval(g, 0, -74, 42, 40, d);
    oval(g, -5, -78, 34, 33, c);
    box(g, -3, -136, 6, 28, 2, "#c26a00");
    star(g, Math.sin(t * 1.6) * 1.5, -140, 11 + Math.sin(t * 3) * 0.8);
    box(g, -14, -40, 28, 44, 14, "#8b2b52");
  });

/** Saray kulesi: üç yüzlü kristal. */
const crystal = (g: G, x: number, w: number, h: number, a: string, b: string): void => {
  poly(g, a, x - w, 0, x - w * 0.8, -h * 0.7, x, -h, x, 4);
  poly(g, b, x, 4, x, -h, x + w * 0.8, -h * 0.7, x + w, 0);
  poly(g, "#fff9", x - w * 0.35, -8, x - w * 0.3, -h * 0.62, x - w * 0.05, -h * 0.8, x - w * 0.05, -8);
};

/**
 * Onarılabilen adaların parçaları; sıra isles.ts'teki REPAIRS ile aynıdır.
 * t = saniye: onarılmış parçalar canlıdır (değirmen döner, su akar).
 */
export interface IslePart {
  /** Çizim sırası: küçük olan arkada. */
  z: number;
  /** Onarılınca yerden büyüyerek mi gelir (true), renklenerek mi (false)? */
  grows: boolean;
  /** Kutlama kıvılcımlarının çıkacağı yer. */
  at: readonly [number, number];
  draw(g: G, t: number): void;
}

export const ISLE_PARTS: ReadonlyArray<readonly IslePart[]> = [
  [
    {
      z: 1, grows: false, at: [0, 0],
      draw: (g) => {
        rock(g, "#7bea55", "#28b04b");
        [-170, -100, 0, 95, 170].forEach((x, i) => flower(g, x, 12 + (i % 2) * 8, rainbow(i)));
      },
    },
    {
      z: 2, grows: true, at: [-140, -70],
      draw: (g) => {
        tree(g, -140, -4, 1.15);
        tree(g, 138, 0, 1);
      },
    },
    {
      z: 3, grows: true, at: [-62, -50],
      draw: (g) => house(g, -62, 2, 1, "#fff3dc", "#ff7a2b"),
    },
    {
      z: 5, grows: false, at: [93, 90],
      draw: (g, t) => {
        // Çimenin ön kenarından kayanın önüne dökülür.
        oval(g, 93, 27, 34, 9, "#8cf1ff");
        box(g, 68, 26, 50, 152, 22, lin(g, 0, 26, 0, 178, "#8cf1ff", "#2fb4ff"));
        for (let i = 0; i < 3; i++) {
          box(g, 76 + i * 14, 40 + ((t * 60 + i * 31) % 84), 5, 34, 3, "#fffc");
        }
        for (let i = 0; i < 4; i++) {
          oval(g, 66 + i * 18, 176 + Math.sin(t * 5 + i * 2) * 3, 13, 10, "#fff");
        }
      },
    },
    {
      z: 4, grows: true, at: [44, -110],
      draw: (g, t) => mill(g, 40, 2, 1.05, 0.4 + t * 0.7),
    },
  ],
  // Altın Çarşı
  [
    {
      z: 1, grows: false, at: [0, 0],
      draw: (g) => {
        rock(g, "#ffd257", "#e88a14");
        // Meydan taşları
        for (const [x, y, w] of [[-120, 18, 22], [-70, 27, 18], [80, 26, 20], [130, 16, 24], [168, 4, 14]] as const) {
          oval(g, x, y, w, 5, "#f0a52c");
        }
      },
    },
    {
      z: 4, grows: true, at: [0, -20],
      draw: (g, t) => {
        for (const x of [-62, 60]) {
          box(g, x - 26, -20, 4, 34, 1, "#8a4a1c");
          box(g, x + 22, -20, 4, 34, 1, "#8a4a1c");
          for (let k = -2; k < 2; k++) {
            const wave = Math.sin(t * 2.4 + k) * 1.5;
            box(g, x + k * 15, -34, 15, 21 + wave, 3, k % 2 ? "#fff" : "#ff3d5e");
          }
          box(g, x - 30, 0, 60, 15, 4, "#a85a1f");
          ["#ff7a2b", "#43c93f", "#ffd02e", "#ff3d5e"].forEach((c, i) => oval(g, x - 19 + i * 13, -2, 7, 7, c));
        }
      },
    },
    {
      z: 5, grows: true, at: [0, -10],
      draw: (g, t) => {
        oval(g, 0, 26, 44, 13, "#c9dcf2");
        oval(g, 0, 21, 44, 13, "#f3f8ff");
        oval(g, 0, 20, 36, 9, "#2fb4ff");
        box(g, -5, -14, 10, 34, 3, "#dfeafa");
        oval(g, 0, -14, 17, 6, "#f3f8ff");
        oval(g, 0, -15, 12, 3.5, "#6fdcff");
        for (const s of [-1, 1]) {
          for (let i = 0; i < 4; i++) {
            const p = (t * 1.1 + i / 4 + (s > 0 ? 0.12 : 0)) % 1;
            oval(g, s * (3 + p * 24), -22 - Math.sin(p * Math.PI) * 15 + p * 40, 3.6, 5, "#a5efff");
          }
        }
      },
    },
    {
      z: 2, grows: true, at: [0, -90],
      draw: (g, t) => {
        dome(g, -115, 0.95, "#2fd3c4", "#0a8f8a", t);
        dome(g, 112, 1, "#ff5b9a", "#c4094e", t + 1);
      },
    },
    {
      z: 3, grows: true, at: [0, -140],
      draw: (g, t) => dome(g, 0, 1.35, "#ff9320", "#cf5400", t),
    },
  ],
  // Fener Vadisi
  [
    {
      z: 1, grows: false, at: [0, 0],
      draw: (g) => {
        rock(g, "#b46cff", "#6a2cd0");
        [-172, -112, -30, 20, 176].forEach((x, i) => flower(g, x, 14 + (i % 2) * 9, i % 2 ? "#fff" : "#ff8de0"));
      },
    },
    {
      z: 2, grows: true, at: [-135, -90],
      draw: (g) => {
        tree(g, -135, 0, 1.35, "#ff8de0", "#c23aa8");
        tree(g, 140, 0, 1.2, "#ff8de0", "#c23aa8");
      },
    },
    {
      z: 5, grows: false, at: [82, 20],
      draw: (g, t) => {
        oval(g, 82, 21, 56, 15, "#e7d4ff");
        oval(g, 82, 21, 48, 11.5, "#3f8dff");
        for (let i = 0; i < 2; i++) {
          // Suda genişleyen halkalar
          const p = (t * 0.4 + i / 2) % 1;
          g.strokeStyle = `rgba(255,255,255,${(0.6 * (1 - p)).toFixed(2)})`;
          g.lineWidth = 1.6;
          g.beginPath();
          g.ellipse(74, 21, 6 + p * 34, 2 + p * 8, 0, 0, TAU);
          g.stroke();
        }
        oval(g, 104, 19, 11, 4, "#43c93f");
        flower(g, 106, 14, "#ff8de0");
      },
    },
    {
      z: 4, grows: true, at: [0, -60],
      draw: (g, t) => {
        [-184, -82, 84, 186].forEach((x, i) => {
          const y = i % 3 ? 6 : 10;
          box(g, x - 2.5, y - 70, 5, 72, 2, "#4a1cae");
          const glow = 1 + Math.sin(t * 3 + i * 1.7) * 0.08;
          oval(g, x, y - 72, 34 * glow, 34 * glow, "#ffd95a38");
          lantern(g, x, y - 72, 0.72);
        });
        // Ateş böcekleri
        for (let i = 0; i < 6; i++) {
          const fx = -150 + i * 60 + Math.sin(t * 0.9 + i * 2) * 16;
          const fy = -118 - (i % 3) * 22 + Math.cos(t * 1.2 + i) * 12;
          oval(g, fx, fy, 7, 7, "#fff28a40");
          oval(g, fx, fy, 3, 3, "#fff28a");
        }
      },
    },
    {
      z: 3, grows: true, at: [0, -80],
      draw: (g) => house(g, 0, 2, 1.5, "#ffe4fb", "#5b2be0"),
    },
  ],
  // Yıldız Limanı
  [
    {
      z: 1, grows: false, at: [0, 0],
      draw: (g) => {
        rock(g, "#38c6d9", "#0d7fae");
        oval(g, -20, 2, 150, 22, "#ffe2a0");
        for (const [x, y, c] of [[-70, 14, "#ff7ab0"], [30, 17, "#fff"], [90, 10, "#ff9320"]] as const) star(g, x, y, 6, c, "#c26a00");
      },
    },
    {
      z: 6, grows: false, at: [-150, 20],
      draw: (g, t) => {
        [[-158, 22, 0.85, "#ffd02e"], [-88, 32, 0.6, "#ff5b9a"]].forEach(([x, y, s, c], i) =>
          at(g, x as number, (y as number) + Math.sin(t * 1.8 + i * 2) * 2.5, s as number, () => {
            g.rotate(Math.sin(t * 1.3 + i) * 0.05);
            poly(g, "#8a4a1c", -40, -10, 40, -10, 26, 14, -28, 14);
            poly(g, "#fff", -2, -14, -2, -74, 34, -18);
            poly(g, c as string, -6, -14, -6, -60, -30, -18);
          }),
        );
      },
    },
    {
      z: 3, grows: true, at: [-105, -50],
      draw: (g) => house(g, -105, 2, 1, "#d8f3ff", "#ff7a2b"),
    },
    {
      z: 5, grows: false, at: [130, 14],
      draw: (g, t) => {
        for (const x of [92, 128, 164, 196]) box(g, x, 8, 7, 38, 2, "#7a3a12");
        for (let i = 0; i < 9; i++) box(g, 80 + i * 14, 2, 12, 13, 2, i % 2 ? "#c98544" : "#b87233");
        // Martı
        const y = -8 + Math.sin(t * 2) * 1.5;
        oval(g, 178, y, 11, 7, "#fff");
        oval(g, 187, y - 7, 5.5, 5.5, "#fff");
        poly(g, "#ff9320", 191, y - 8, 199, y - 6, 191, y - 4);
        oval(g, 188.5, y - 8, 1.3, 1.6, "#241352");
        poly(g, "#9fb6d8", 170, y - 3, 184, y - 1, 166, y + 3);
      },
    },
    {
      z: 4, grows: true, at: [20, -110],
      draw: (g, t) => {
        at(g, 20, 2, 1.25, () => {
          // Dönen ışık: huzme daralıp genişleyerek yön değiştirir.
          const c = Math.cos(t * 0.9);
          const len = 150 * c;
          poly(g, "#fff3a060", 0, -144, len, -144 - 46, len, -144 + 46, 0, -130);
          poly(g, "#fff", -26, 0, -17, -118, 17, -118, 26, 0);
          poly(g, "#ff3d5e", -23, -36, -20, -70, 20, -70, 23, -36);
          poly(g, "#0b2a7a33", 4, 0, 3, -118, 17, -118, 26, 0);
          box(g, -22, -126, 44, 9, 4, "#26449c");
          box(g, -13, -150, 26, 26, 5, "#ffe45c");
          poly(g, "#ff3d5e", -20, -148, 0, -172, 20, -148);
          box(g, -8, -24, 16, 25, 8, "#7a3a12");
        });
      },
    },
  ],
  // Aurora Sarayı
  [
    {
      z: 1, grows: false, at: [0, 0],
      draw: (g) => {
        rock(g, "#4be8b4", "#109a90");
        [-165, -95, 60, 110, 170].forEach((x, i) => flower(g, x, 13 + (i % 2) * 9, i % 2 ? "#fff" : "#c5a8ff"));
      },
    },
    {
      z: 3, grows: true, at: [0, -50],
      draw: (g) => {
        crystal(g, -128, 28, 95, "#9bf6ff", "#3aa8ff");
        crystal(g, 132, 30, 110, "#ffc1f4", "#e04fd0");
        crystal(g, -168, 15, 48, "#ffc1f4", "#e04fd0");
        crystal(g, 172, 15, 52, "#9bf6ff", "#3aa8ff");
      },
    },
    {
      z: 2, grows: true, at: [0, -100],
      draw: (g) => {
        crystal(g, -62, 34, 150, "#c5a8ff", "#7a4bff");
        crystal(g, 66, 34, 160, "#8dffd9", "#17bfa5");
      },
    },
    {
      z: 0, grows: false, at: [0, -160],
      draw: (g, t) => {
        g.lineCap = "butt";
        g.lineWidth = 8;
        for (let i = 0; i < 6; i++) {
          g.strokeStyle = rainbow(i);
          g.globalAlpha *= 0.985 + Math.sin(t * 2 + i) * 0.015;
          g.beginPath();
          g.arc(0, 0, 182 - i * 8, Math.PI, TAU);
          g.stroke();
        }
      },
    },
    {
      z: 4, grows: true, at: [0, -130],
      draw: (g, t) => {
        crystal(g, 0, 46, 212, "#fff0a8", "#ff9fd6");
        star(g, 0, -216, 15 + Math.sin(t * 2.6) * 1.5);
        box(g, -15, -46, 30, 50, 15, "#5a1c8c");
        for (const [x, y] of [[-14, -92], [14, -92], [0, -130]] as const) oval(g, x, y, 6, 9, "#fffbd6");
      },
    },
  ],
];

const zOrder = (parts: readonly IslePart[]): IslePart[] => [...parts].sort((a, b) => a.z - b.z);

const grayParts: HTMLCanvasElement[][] = [];

/**
 * Onarım durumuna göre ada: yapılmamış parçalar gri, yapılmışlar renkli ve canlı.
 * @param fresh Yeni onarılan parça ve onarımdan beri geçen süre (s).
 */
export function drawIsle(
  g: G, world: number, fixed: number, t: number, fresh: { part: number; age: number } | null = null,
): void {
  // Ölçek 1.5: onarım ekranında büyütülünce bulanıklaşmasın.
  const parts = ISLE_PARTS[world]!;
  const gray = (grayParts[world] ??= parts.map((p) =>
    makeGray(690, 750, (c) => {
      c.translate(345, 378);
      c.scale(1.5, 1.5);
      p.draw(c, 0);
    }),
  ));
  for (const p of zOrder(parts)) {
    const i = parts.indexOf(p);
    const age = fresh?.part === i ? fresh.age : Infinity;
    if (!(fixed & (1 << i)) || age < 0.5) g.drawImage(gray[i]!, -230, -252, 460, 500);
    if (!(fixed & (1 << i))) continue;
    if (age > 1.2) {
      p.draw(g, t);
    } else if (p.grows) {
      // Yerden esneyerek büyür.
      const k = 1 - Math.exp(-age * 6) * Math.cos(age * 11);
      g.save();
      g.scale(1, Math.max(0.01, k));
      p.draw(g, t);
      g.restore();
    } else {
      g.globalAlpha = Math.min(1, age * 2);
      p.draw(g, t);
      g.globalAlpha = 1;
    }
  }
}

/** Bant başına bir ada. Sıra BANDS ile aynıdır. Merkez (0,0), kutu ±230 × -250..245. */
export const ISLANDS: ReadonlyArray<(g: G) => void> = ISLE_PARTS.map((parts) => (g) => {
  for (const p of zOrder(parts)) p.draw(g, 0);
});

/** Günlük sandık. open: 0 kapalı – 1 açık. Merkez gövdenin ortası, ±80. */
export function chest(g: G, x: number, y: number, s: number, open: number): void {
  at(g, x, y, s, () => {
    if (open > 0) {
      g.globalAlpha = open;
      poly(g, lin(g, 0, -20, 0, -150, "#fff3a0e0", "#fff3a000"), -60, -20, -110, -150, 110, -150, 60, -20);
      g.globalAlpha = 1;
    }
    at(g, 0, -18, 1, () => {
      g.translate(0, -open * 26);
      g.scale(1, 1 - open * 0.45);
      box(g, -74, -46, 148, 52, 24, "#7a3a12");
      box(g, -68, -41, 136, 46, 20, "#ff5b9a");
      box(g, -52, -44, 16, 50, 3, "#ffd02e");
      box(g, 36, -44, 16, 50, 3, "#ffd02e");
    });
    if (open > 0) box(g, -68, -24, 136, 14, 3, "#5a1c3c");
    box(g, -74, -16, 148, 76, 12, "#7a3a12");
    box(g, -68, -11, 136, 65, 9, "#f0246c");
    box(g, -52, -14, 16, 71, 3, "#ffd02e");
    box(g, 36, -14, 16, 71, 3, "#ffd02e");
    box(g, -17, -22, 34, 38, 8, "#e08a00");
    box(g, -14, -19, 28, 32, 6, "#ffd92e");
    oval(g, 0, -6, 4.5, 5, "#7a3a12");
    box(g, -2, -5, 4, 11, 1, "#7a3a12");
  });
}

// ------------------------------------------------------------------- sprite'lar

/** Renkli ve solgun kopya. Renk seviyesi ikisi arasında karıştırılarak çizilir. */
export interface Sprite {
  color: HTMLCanvasElement;
  gray: HTMLCanvasElement;
}

function offscreen(w: number, h: number): [HTMLCanvasElement, G] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D bağlamı alınamadı.");
  return [c, ctx];
}

/** Çizimi solgun renge çevirir (yerinde). */
function drain(g: G, w: number, h: number): void {
  const img = g.getImageData(0, 0, w, h);
  const p = img.data;
  for (let i = 0; i < p.length; i += 4) {
    const l = p[i]! * 0.35 + p[i + 1]! * 0.5 + p[i + 2]! * 0.15;
    p[i] = l * 0.72 + 45;
    p[i + 1] = l * 0.74 + 50;
    p[i + 2] = l * 0.76 + 68;
  }
  g.putImageData(img, 0, 0);
}

function makeGray(w: number, h: number, draw: (g: G) => void): HTMLCanvasElement {
  const [c, g] = offscreen(w, h);
  draw(g);
  drain(g, w, h);
  return c;
}

/** Karmaşık çizimleri bir kez belleğe alır; oyun döngüsünde sadece drawImage kalır. */
export function makeSprite(w: number, h: number, draw: (g: G) => void): Sprite {
  const [color, g] = offscreen(w, h);
  draw(g);
  return { color, gray: makeGray(w, h, draw) };
}

export function drawSprite(g: G, s: Sprite, x: number, y: number, w: number, vivid: number, alpha: number): void {
  const h = (w * s.color.height) / s.color.width;
  if (vivid > 0.98) {
    g.globalAlpha = alpha;
    g.drawImage(s.color, x, y, w, h);
  } else {
    g.globalAlpha = alpha;
    g.drawImage(s.gray, x, y, w, h);
    g.globalAlpha = alpha * vivid;
    g.drawImage(s.color, x, y, w, h);
  }
  g.globalAlpha = 1;
}
