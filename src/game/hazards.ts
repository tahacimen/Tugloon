import { createRng } from "../core/rng";
import type { Barrier } from "./barriers";
import { T, WORLD_W } from "./tuning";

export type HazardKind = "bolt" | "bird";

/** İki kapının tam ortasındaki engel. */
export interface Hazard {
  kind: HazardKind;
  /** Balon hizasına geldiğinde bulunduğu X (DB). */
  x: number;
  /** Balon hizasına göre dikey konumu taşıyan dünya Y'si (DB). */
  y: number;
  /** Kuşun geldiği yön: +1 sağdan. Şimşekte kullanılmaz. */
  side: number;
  /** Şimşek: 0–1 uyarı, 1 = düştü. */
  charge: number;
  /** Şimşek düştükten sonra geçen süre (s). */
  since: number;
}

/**
 * Şimşek (4. dünya) ve renk kuşları (5. dünya).
 *
 * Hepsi iki kapının ORTASINDA olur, kapıyla aynı anda asla: oyuncu tek seferde
 * tek şeyden kaçar. Zamanlama saate değil mesafeye bağlıdır; kum saati ve hızlanma
 * uyarıyı bozmaz. Kendi üreteci vardır, kapı dizilişini etkilemez.
 */
export class HazardField {
  readonly list: Hazard[] = [];

  private rng = createRng();
  private bolts = 0;
  private birds = 0;
  private count = 0;
  private lastSerial = -1;
  private prevCenter = WORLD_W / 2;

  /** @param bolts,birds Kaç kapıda bir; 0 = yok. */
  reset(seed: number, bolts: number, birds: number): void {
    this.rng.reseed(seed ^ 0x2c1b3c6d);
    this.bolts = bolts;
    this.birds = birds;
    this.count = 0;
    this.lastSerial = -1;
    this.prevCenter = WORLD_W / 2;
    this.list.length = 0;
  }

  populate(barriers: readonly Barrier[], onAdd?: (h: Hazard) => void): void {
    if (this.bolts === 0 && this.birds === 0) return;
    for (const b of barriers) {
      if (b.serial <= this.lastSerial) continue;
      this.lastSerial = b.serial;
      const n = this.count++;
      const mid = (b.baseCenter + this.prevCenter) / 2;
      this.prevCenter = b.baseCenter;
      if (n < 3) continue; // ilk kapılar sakin

      // İkisi aynı yere denk gelirse şimşek kazanır.
      const bolt = this.bolts > 0 && n % this.bolts === 0;
      if (!bolt && !(this.birds > 0 && n % this.birds === 0)) continue;

      const coin = this.rng.next() < 0.5 ? -1 : 1;
      // Kuş geniş taraftan gelir ki uzaktan görünsün.
      const side = bolt || Math.abs(mid - WORLD_W / 2) < 90 ? coin : mid < WORLD_W / 2 ? 1 : -1;
      const off = bolt
        ? this.rng.range(T.BOLT_OFF_MIN, T.BOLT_OFF_MAX)
        : this.rng.range(T.BIRD_OFF_MIN, T.BIRD_OFF_MAX);
      const h: Hazard = {
        kind: bolt ? "bolt" : "bird",
        x: mid + side * off,
        y: b.y + T.THICKNESS / 2 + T.SPACING / 2,
        side,
        charge: 0,
        since: 0,
      };
      this.list.push(h);
      onAdd?.(h);
    }
  }

  /** @returns Bu adımda şimşek düştüyse true. */
  step(dy: number, dt: number, speed: number, balloonY: number, worldH: number): boolean {
    let struck = false;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const h = this.list[i]!;
      h.y += dy;
      if (h.kind === "bolt") {
        if (h.charge >= 1) {
          h.since += dt;
        } else {
          h.charge = Math.max(0, 1 - (balloonY - h.y) / (speed * T.BOLT_WARN));
          if (h.charge >= 1) struck = true;
        }
      }
      if (h.y > worldH + 200) this.list.splice(i, 1);
    }
    return struck;
  }

  hits(x: number, balloonY: number): boolean {
    for (const h of this.list) {
      if (h.kind === "bolt") {
        if (h.charge >= 1 && h.since < T.BOLT_TIME && Math.abs(x - h.x) < hazardReach("bolt")) return true;
      } else {
        const dx = x - birdX(h, balloonY);
        const dy = balloonY - h.y;
        const r = hazardReach("bird");
        if (dx * dx + dy * dy < r * r) return true;
      }
    }
    return false;
  }
}

/** Balon merkezinin tehlikeye girdiği yatay mesafe (DB). */
export function hazardReach(kind: HazardKind): number {
  return kind === "bolt" ? T.BOLT_HALF + T.HIT_R * 0.7 : T.BIRD_R + T.HIT_R;
}

/** Kuşun o anki X'i: yandan süzülür, balon hizasını `h.x`te geçer. */
export function birdX(h: Hazard, balloonY: number): number {
  return h.x + h.side * (balloonY - h.y) * T.BIRD_SLOPE;
}
