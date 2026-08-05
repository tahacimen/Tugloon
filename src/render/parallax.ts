import type { Rng } from "../core/rng";
import { T, WORLD_W } from "../game/tuning";
import { type Band, css } from "./bands";

/**
 * Parallax bulut katmanları ve yıldız alanı (GDD §7.4).
 *
 * Ön katman (1.45×) balonun ÖNÜNDEN geçer; derinlik hissinin çoğunu tek başına
 * o verir, çünkü oyuncunun gözü balonu takip ederken önünden bir şeyin geçmesi
 * beynin mesafeyi anlamasının en hızlı yoludur.
 */
interface Cloud {
  x: number;
  y: number;
  r: number;
  layer: 0 | 1 | 2;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
}

const LAYER_COUNT = [7, 8, 6] as const;
const LAYER_RADIUS = [190, 120, 150] as const;
const LAYER_ALPHA = [0.25, 0.45, 0.3] as const;
const STAR_COUNT = 46;

export class Parallax {
  private clouds: Cloud[] = [];
  private stars: Star[] = [];

  constructor(private rng: Rng) {}

  reset(worldH: number): void {
    this.clouds.length = 0;
    for (let layer = 0; layer < 3; layer++) {
      for (let i = 0; i < LAYER_COUNT[layer]!; i++) {
        this.clouds.push({
          x: this.rng.range(0, WORLD_W),
          y: this.rng.range(-200, worldH + 200),
          r: LAYER_RADIUS[layer]! * this.rng.range(0.6, 1.4),
          layer: layer as 0 | 1 | 2,
        });
      }
    }

    this.stars.length = 0;
    for (let i = 0; i < STAR_COUNT; i++) {
      this.stars.push({
        x: this.rng.range(0, WORLD_W),
        y: this.rng.range(0, worldH),
        r: this.rng.range(2, 5.5),
        phase: this.rng.range(0, Math.PI * 2),
      });
    }
  }

  step(dt: number, scrollSpeed: number, worldH: number): void {
    for (const c of this.clouds) {
      c.y += scrollSpeed * T.PARALLAX[c.layer] * dt;
      if (c.y - c.r > worldH + 80) {
        c.y = -c.r - 80;
        c.x = this.rng.range(0, WORLD_W);
      }
    }
    for (const s of this.stars) {
      s.y += scrollSpeed * T.PARALLAX[0] * dt;
      if (s.y > worldH + 10) {
        s.y = -10;
        s.x = this.rng.range(0, WORLD_W);
      }
    }
  }

  drawStars(g: CanvasRenderingContext2D, band: Band, nowMs: number): void {
    if (band.stars < 0.02) return;
    for (const s of this.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(nowMs / 700 + s.phase);
      g.fillStyle = `rgba(255,255,255,${band.stars * twinkle * 0.9})`;
      g.beginPath();
      g.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      g.fill();
    }
  }

  drawLayer(g: CanvasRenderingContext2D, band: Band, layer: 0 | 1 | 2): void {
    g.fillStyle = css(band.puff, LAYER_ALPHA[layer]!);
    for (const c of this.clouds) {
      if (c.layer !== layer) continue;
      g.beginPath();
      g.ellipse(c.x, c.y, c.r, c.r * 0.42, 0, 0, Math.PI * 2);
      g.ellipse(c.x + c.r * 0.5, c.y - c.r * 0.14, c.r * 0.6, c.r * 0.3, 0, 0, Math.PI * 2);
      g.ellipse(c.x - c.r * 0.5, c.y + c.r * 0.08, c.r * 0.55, c.r * 0.26, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
}
