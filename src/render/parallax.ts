import { createRng } from "../core/rng";
import { T, WORLD_W } from "../game/tuning";
import { type G, ISLANDS, RAINBOW, type Sprite, cloud, drawSprite, lin, makeSprite, oval, star } from "./art";
import { type Band, skyColor } from "./bands";

/**
 * Arka plan: gökyüzü, güneş/ay, yıldızlar, gökkuşağı, yüzen adalar, bulutlar.
 *
 * Kendi PRNG'si vardır. Eskiden bariyer üretecininkini paylaşıyordu ve bulutların
 * ekrandan çıkma anı ekran yüksekliğine bağlı olduğu için Günün Koşusu farklı
 * telefonlarda farklı dizilere ayrılıyordu.
 */
interface Floater {
  /** -1 = bulut, 0..4 = ada. */
  kind: number;
  x: number;
  y: number;
  w: number;
  /** Kayma hızı çarpanı: büyük = yakın. */
  depth: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
}

interface Sprites {
  islands: Sprite[];
  day: Sprite;
  night: Sprite;
}

const STAR_COUNT = 40;

export class Parallax {
  private floaters: Floater[] = [];
  private stars: Star[] = [];
  private rng = createRng();
  private sprites: Sprites | null = null;

  /** @param band Bulunulan dünya: yakın adalar oradan seçilir. */
  reset(worldH: number, band = 0): void {
    const r = this.rng;
    const span = worldH + 700;
    this.floaters.length = 0;
    // Uzaktan yakına sıralı; çizim sırası budur.
    for (let i = 0; i < 3; i++) this.add(-1, r.range(-100, WORLD_W - 200), (i / 3) * span, r.range(200, 300), 0.1);
    this.add(band === 1 ? 0 : 1, 700, span * 0.12, 300, 0.12);
    this.add(band === 2 ? 0 : 2, 30, span * 0.55, 280, 0.12);
    this.add(band, -80, span * 0.34, 500, 0.2);
    this.add(band, 660, span * 0.78, 440, 0.2);
    for (let i = 0; i < 4; i++) this.add(-1, r.range(-150, WORLD_W - 150), ((i + 0.5) / 4) * span, r.range(300, 440), 0.35);

    this.stars.length = 0;
    for (let i = 0; i < STAR_COUNT; i++) {
      this.stars.push({
        x: r.range(0, WORLD_W), y: r.range(0, worldH), r: r.range(3, 8), phase: r.range(0, Math.PI * 2),
      });
    }
  }

  private add(kind: number, x: number, y: number, w: number, depth: number): void {
    this.floaters.push({ kind, x, y: y - 500, w, depth });
  }

  step(dt: number, scrollSpeed: number, worldH: number, band: number): void {
    for (const f of this.floaters) {
      f.y += scrollSpeed * f.depth * dt;
      if (f.y > worldH + 100) {
        f.y = -600;
        f.x = this.rng.range(-f.w * 0.3, WORLD_W - f.w * 0.7);
        // Yeni gelen adaların çoğu bulunulan dünyadan.
        if (f.kind >= 0) f.kind = this.rng.next() < 0.7 ? band : Math.floor(this.rng.next() * ISLANDS.length);
      }
    }
    for (const s of this.stars) {
      s.y += scrollSpeed * T.PARALLAX[0] * 0.5 * dt;
      if (s.y > worldH + 10) {
        s.y = -10;
        s.x = this.rng.range(0, WORLD_W);
      }
    }
  }

  draw(g: G, band: Band, vivid: number, h: number, nowMs: number, onlyClouds = false): void {
    const sp = (this.sprites ??= buildSprites());
    const night = band.stars;

    g.fillStyle = lin(g, 0, 0, 0, h, skyColor(band, 0, vivid), skyColor(band, 1, vivid), skyColor(band, 2, vivid));
    g.fillRect(-60, -60, WORLD_W + 120, h + 120);

    if (night > 0.02) {
      for (const s of this.stars) {
        g.globalAlpha = night * (0.55 + 0.45 * Math.sin(nowMs / 700 + s.phase));
        oval(g, s.x, s.y, s.r, s.r, "#fff");
      }
      g.globalAlpha = 1;
    }
    if (band.aurora > 0.02) drawAurora(g, band.aurora * vivid, h, nowMs);

    this.drawSun(g, night, vivid, h);
    if (vivid > 0.6 && !onlyClouds) drawRainbow(g, (vivid - 0.6) * 1.5, h);

    for (const f of this.floaters) {
      // Haritada kendi adası çizilir; arka adalar yolu karıştırmasın.
      if (onlyClouds && (f.kind >= 0 || f.w > 300)) continue;
      if (f.y > h || f.y < -560) continue;
      if (f.kind >= 0) {
        drawSprite(g, sp.islands[f.kind]!, f.x, f.y, f.w, vivid, 0.86);
      } else {
        // Gece bulutları koyudur; iki kopya geçiş sırasında karıştırılır.
        if (night < 0.98) drawSprite(g, sp.day, f.x, f.y, f.w, vivid, 0.92 * (1 - night));
        if (night > 0.02) drawSprite(g, sp.night, f.x, f.y, f.w, vivid, 0.85 * night);
      }
    }
  }

  private drawSun(g: G, night: number, vivid: number, h: number): void {
    const y = h * 0.17;
    for (const r of [210, 145]) oval(g, 200, y, r, r, "#ffffff1c");
    if (night < 0.98) {
      g.globalAlpha = 1 - night;
      oval(g, 200, y, 92, 92, vivid > 0.7 ? "#ffe45c" : "#e6dfb4");
    }
    if (night > 0.02) {
      g.globalAlpha = night;
      oval(g, 200, y, 86, 86, "#fff6d6");
      oval(g, 172, y - 22, 17, 15, "#ead9b0");
      oval(g, 226, y + 24, 22, 19, "#ead9b0");
      oval(g, 224, y - 36, 10, 9, "#ead9b0");
    }
    g.globalAlpha = 1;
  }
}

function drawRainbow(g: G, alpha: number, h: number): void {
  g.globalAlpha = Math.min(0.48, alpha);
  g.lineCap = "butt";
  g.lineWidth = 27;
  RAINBOW.forEach((c, i) => {
    g.strokeStyle = c;
    g.beginPath();
    g.arc(760, h * 0.46, 600 - i * 26, Math.PI, Math.PI * 2);
    g.stroke();
  });
  g.globalAlpha = 1;
}

function drawAurora(g: G, alpha: number, h: number, nowMs: number): void {
  const colors = ["#5dffc0", "#6fd8ff", "#d58bff"];
  colors.forEach((c, i) => {
    g.globalAlpha = alpha * 0.28;
    g.fillStyle = c;
    const y = h * (0.12 + i * 0.12);
    g.beginPath();
    for (let x = -60; x <= WORLD_W + 60; x += 60) {
      g.lineTo(x, y + Math.sin(x / 210 + nowMs / 2600 + i * 2) * 70);
    }
    for (let x = WORLD_W + 60; x >= -60; x -= 60) {
      g.lineTo(x, y + 190 + Math.sin(x / 260 + nowMs / 3100 + i) * 90);
    }
    g.fill();
  });
  g.globalAlpha = 1;
}

function buildSprites(): Sprites {
  return {
    islands: ISLANDS.map((draw) =>
      makeSprite(460, 500, (g) => {
        g.translate(230, 252);
        draw(g);
      }),
    ),
    day: makeSprite(420, 240, (g) => cloud(g, 210, 140, 1.25)),
    night: makeSprite(420, 240, (g) => {
      cloud(g, 210, 140, 1.25, "#9db4ff", "#6479dc");
      star(g, 300, 70, 9);
    }),
  };
}
