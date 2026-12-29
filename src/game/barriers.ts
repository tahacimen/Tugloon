import type { Rng } from "../core/rng";
import { ENDLESS, type Pace, T, WORLD_W, reachFactor } from "./tuning";

/** Yatay bulut şeridi. Gap dışındaki her yer katıdır. */
export interface Barrier {
  /** Şeridin üst kenarının dünya Y'si (DB). */
  y: number;
  /** Boşluk merkezinin ANLIK X'i (DB) — salınımla değişir. Çarpışma bunu kullanır. */
  gapCenter: number;
  /** Salınımın etrafında döndüğü sabit merkez (DB). */
  baseCenter: number;
  /** Salınım genliği (DB). 0 = sabit boşluk. */
  amp: number;
  /** Salınım faz kayması (rad). */
  phase: number;
  /** Doğduğundan beri geçen süre (s) — salınım hesabı için. */
  age: number;
  /** Boşluk genişliği (DB). */
  gapWidth: number;
  /** Skoru sayıldı mı? */
  scored: boolean;
  /** Balon tarafından kırıldı mı? Kırık kapı çarpmaz ve çizilmez. */
  broken: boolean;
  /** Üretim sırası — renk seçimi için, ömrü boyunca değişmez. */
  serial: number;
  /** Damlası/gücü yerleştirildi mi? (ItemField) */
  stocked: boolean;
  /** Havuzda boşta mı? */
  active: boolean;
}

/**
 * Bariyer üreteci — havuzlanmış, çözülebilirlik garantili.
 *
 * Oyun döngüsünde tahsis yapılmaz: diziler bir kez ayrılır, nesneler yeniden
 * kullanılır (GDD §10).
 */
export class BarrierField {
  /** Aktif bariyerler, en alttakinden en üsttekine sıralı. */
  readonly list: Barrier[] = [];
  /** reset() öncesinde atanır. */
  pace: Pace = ENDLESS;

  private pool: Barrier[] = [];
  private lastDir = 0;
  private dirRun = 0;
  private serial = 0;

  constructor(private rng: Rng) {}

  reset(worldH: number): void {
    for (const b of this.list) {
      b.active = false;
      this.pool.push(b);
    }
    this.list.length = 0;
    this.lastDir = 0;
    this.dirRun = 0;

    // İlk bariyer, GRACE süresi kadar yukarıdan girsin (GDD §5.5).
    const firstY = -this.pace.speed(0) * T.GRACE;
    const visible = Math.ceil(worldH / T.SPACING) + 2;
    for (let i = 0; i < visible; i++) {
      this.spawn(firstY - i * T.SPACING, 0);
    }
  }

  /**
   * Dünyayı dt kadar aşağı kaydırır.
   * @returns Bu adımda balon hizasını geçen bariyer (varsa) — skorlama için.
   */
  advance(dt: number, passed: number, balloonY: number, worldH: number): Barrier | null {
    const speed = this.pace.speed(passed);
    let crossed: Barrier | null = null;

    for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i]!;
      b.y += speed * dt;

      // Kayan boşluk: merkez, temel etrafında sağa-sola salınır (yüksek seviye).
      if (b.amp > 0) {
        const lo = b.gapWidth / 2 + T.EDGE_MARGIN;
        const hi = WORLD_W - b.gapWidth / 2 - T.EDGE_MARGIN;
        b.age += dt;
        b.gapCenter = clamp(
          b.baseCenter + b.amp * Math.sin(T.MOVE_FREQ * b.age + b.phase),
          lo,
          hi,
        );
      }

      // Skor anı = şeridin MERKEZİ balon hizasını geçtiğinde (GDD §6).
      // Üst kenar kullanılırsa çarpışma penceresi hâlâ açıktır ve
      // "puan aldı, hemen öldü" durumu oluşur.
      if (!b.scored && b.y + T.THICKNESS / 2 > balloonY) {
        b.scored = true;
        crossed = b;
      }

      if (b.y > worldH + T.THICKNESS * 4) {
        b.active = false;
        this.pool.push(b);
        this.list.splice(i, 1);
      }
    }

    // En üstteki bariyer yeterince alçaldıysa yenisini üret.
    const top = this.list.length > 0 ? this.list[this.list.length - 1]!.y : 0;
    if (top > -T.SPACING) {
      this.spawn(top - T.SPACING, passed);
    }

    return crossed;
  }

  /**
   * Yeni bariyer üretir.
   *
   * Çözülebilirlik kısıtı (GDD §5.3): ardışık gap merkezleri arası mesafe,
   * sonraki bariyere kalan sürede sarkacın kat edebileceği mesafeyle sınırlıdır.
   * Kısıt olmadan üretilen diziler fiziksel olarak geçilemez olabilir.
   */
  private spawn(y: number, passed: number): void {
    const gw = this.pace.gap(passed);
    const lo = gw / 2 + T.EDGE_MARGIN;
    const hi = WORLD_W - gw / 2 - T.EDGE_MARGIN;

    // Kısıt, salınan anlık merkeze değil sabit temele göre kurulur.
    const prev = this.list.length > 0 ? this.list[this.list.length - 1]!.baseCenter : WORLD_W / 2;

    const timeToNext = T.SPACING / this.pace.speed(passed);
    const amp = this.pace.amp(passed);
    // Salınım için pay bırak: temeller daha yakın olsun ki kayan boşluklar da
    // ulaşılabilir kalsın (çözülebilirlik korunur).
    const maxDelta = Math.min(
      this.pace.swing,
      Math.max(60, reachFactor() * timeToNext * T.V_MAX - amp),
    );

    let center = this.rng.range(
      Math.max(lo, prev - maxDelta),
      Math.min(hi, prev + maxDelta),
    );

    // Aynı yönde çok uzun seri, oyuncuyu duvara sıkıştırır.
    const dir = center > prev ? 1 : -1;
    if (dir === this.lastDir) {
      this.dirRun++;
    } else {
      this.lastDir = dir;
      this.dirRun = 1;
    }
    if (this.dirRun > T.MAX_SAME_DIR) {
      center = clamp(prev - dir * this.rng.range(60, maxDelta * 0.6), lo, hi);
      this.lastDir = -dir;
      this.dirRun = 1;
    }

    const b =
      this.pool.pop() ??
      ({
        y: 0, gapCenter: 0, baseCenter: 0, amp: 0, phase: 0, age: 0,
        gapWidth: 0, scored: false, broken: false, stocked: false, serial: 0, active: false,
      } as Barrier);
    const c = clamp(center, lo, hi);
    b.y = y;
    b.baseCenter = c;
    b.gapCenter = c;
    b.amp = amp;
    b.phase = this.rng.range(0, Math.PI * 2);
    b.age = 0;
    b.gapWidth = gw;
    b.scored = false;
    b.broken = false;
    b.stocked = false;
    b.serial = this.serial++;
    b.active = true;
    this.list.push(b);
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
