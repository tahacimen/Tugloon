/**
 * Havuzlanmış parçacık sistemi (GDD §7.5).
 * Oyun döngüsünde tahsis yapılmaz: sabit kapasiteli dizi baştan ayrılır.
 */
export type ParticleKind = "ring" | "spark" | "shard" | "wisp";

interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  decay: number;
  alive: boolean;
}

const CAPACITY = 160;
const GRAVITY = 900;

export class Particles {
  private items: Particle[] = [];
  /** Düşük seviye cihazda otomatik azaltılır — oynanış asla feda edilmez. */
  budget = 1;

  constructor() {
    for (let i = 0; i < CAPACITY; i++) {
      this.items.push({
        kind: "spark",
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        r: 0,
        life: 0,
        decay: 1,
        alive: false,
      });
    }
  }

  clear(): void {
    for (const p of this.items) p.alive = false;
  }

  step(dt: number): void {
    for (const p of this.items) {
      if (!p.alive) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === "shard") p.vy += GRAVITY * dt;
      if (p.kind === "ring") p.r += 340 * dt;
      p.life -= dt * p.decay;
      if (p.life <= 0) p.alive = false;
    }
  }

  draw(g: CanvasRenderingContext2D): void {
    for (const p of this.items) {
      if (!p.alive) continue;
      const a = p.life > 1 ? 1 : p.life;
      switch (p.kind) {
        case "ring":
          g.strokeStyle = `rgba(255,201,60,${a * 0.75})`;
          g.lineWidth = 7 * a + 2;
          g.beginPath();
          g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          g.stroke();
          break;
        case "spark":
          g.fillStyle = `rgba(255,201,60,${a})`;
          g.beginPath();
          g.arc(p.x, p.y, p.r * a, 0, Math.PI * 2);
          g.fill();
          break;
        case "shard":
          g.fillStyle = `rgba(226,58,92,${a})`;
          g.beginPath();
          g.ellipse(p.x, p.y, p.r, p.r * 0.62, a * 5, 0, Math.PI * 2);
          g.fill();
          break;
        case "wisp":
          g.fillStyle = `rgba(255,255,255,${a * 0.35})`;
          g.beginPath();
          g.arc(p.x, p.y, p.r * (1.4 - a * 0.4), 0, Math.PI * 2);
          g.fill();
          break;
      }
    }
  }

  /** Perfect geçiş: genişleyen altın halka + kıvılcımlar. */
  perfect(x: number, y: number): void {
    this.emit("ring", x, y, 0, 0, 40, 1.9);
    const n = Math.round(8 * this.budget);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.emit("spark", x, y, Math.cos(a) * 200, Math.sin(a) * 200, 5, 1.25);
    }
  }

  /** Bariyere çarpma: balon patlar. */
  burst(x: number, y: number): void {
    const n = Math.round(14 * this.budget);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random();
      const sp = 240 + Math.random() * 420;
      this.emit("shard", x, y, Math.cos(a) * sp, Math.sin(a) * sp - 90, 6 + Math.random() * 12, 1.25);
    }
  }

  /** Duvara çarpma: yapışıp sönme — daha yavaş, hüzünlü. */
  deflate(x: number, y: number): void {
    const n = Math.round(9 * this.budget);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.emit("shard", x, y, Math.cos(a) * 90, Math.sin(a) * 90, 7 + Math.random() * 9, 0.85);
    }
  }

  /** Balonun altından sürekli yükselen küçük toz. */
  trail(x: number, y: number): void {
    this.emit("wisp", x + (Math.random() - 0.5) * 30, y, (Math.random() - 0.5) * 40, -70, 5 + Math.random() * 5, 1.6);
  }

  private emit(
    kind: ParticleKind,
    x: number,
    y: number,
    vx: number,
    vy: number,
    r: number,
    decay: number,
  ): void {
    for (const p of this.items) {
      if (p.alive) continue;
      p.kind = kind;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.r = r;
      p.life = 1;
      p.decay = decay;
      p.alive = true;
      return;
    }
    // Havuz doluysa sessizce düş — kare atlamaktansa parçacık atlamak iyidir.
  }
}
