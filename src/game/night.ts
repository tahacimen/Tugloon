import { T } from "./tuning";

/**
 * Gece (hikaye, 3. dünya): yalnızca Tugi'nin çevresi aydınlıktır.
 *
 * Aydınlık alan yatayda daha geniş bir elipstir; böylece sıradaki kapı görünür
 * olduğunda boşluğu da görünür. Daire olsaydı boşluk karanlıkta kalabilirdi.
 * Fener toplanınca ışık büyür, bir süre kalır, sonra yavaşça taban değere iner.
 */
export class Night {
  /** Aydınlık alanın dikey yarıçapı (DB). */
  radius = T.LIGHT_FULL;
  /** Fenerin tam ışıkta kalan süresi (s). */
  hold = 0;

  private base = 0;

  /** @param base Fenersiz ışık yarıçapı (DB); 0 = gündüz. */
  reset(base: number): void {
    this.base = base;
    this.radius = T.LIGHT_FULL;
    this.hold = 0;
  }

  get active(): boolean {
    return this.base > 0;
  }

  light(): void {
    this.hold = T.LANTERN_TIME;
  }

  step(dt: number): void {
    if (!this.active) return;
    this.hold = Math.max(0, this.hold - dt);
    const lit = this.hold > 0;
    const rate = lit ? T.LIGHT_UP : T.LIGHT_DOWN;
    this.radius += ((lit ? T.LIGHT_FULL : this.base) - this.radius) * Math.min(1, dt * rate);
  }

  /** Balona göre (dx, dy) noktası rahatça okunuyor mu? */
  sees(dx: number, dy: number): boolean {
    if (!this.active) return true;
    const x = dx / (this.radius * T.LIGHT_WIDE);
    const y = dy / this.radius;
    return x * x + y * y < T.LIGHT_CLEAR * T.LIGHT_CLEAR;
  }
}
