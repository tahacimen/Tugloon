import { createRng } from "../core/rng";
import { T } from "./tuning";

/**
 * Gümbür'ün üflediği yan rüzgâr (hikaye, 2. dünyadan itibaren).
 *
 * Şiddet, ivme değil KAYMA olarak verilir: ip tutulurken balonun tutamaçtan kaç DB
 * yana kayacağı. İvme yay sertliğiyle ölçeklendiği için her ip uzunluğunda aynı
 * kaymayı yapar; uzun ip seçen haksızlığa uğramaz.
 *
 * Her esinti önce haber verilir (WIND_WARN): sürpriz çarpma olmaz.
 */
export class Wind {
  /** Yön: +1 sağa, −1 sola iter. */
  dir = 1;
  /** O anki şiddet, 0–1 (yumuşak geçişli). */
  blow = 0;
  /** Uyarı/esinti görünürlüğü, 0–1: Gümbür'ün kenardan belirmesi. */
  show = 0;

  private strength = 0;
  private clock = 0;
  private stage: "calm" | "warn" | "blow" = "calm";
  private rng = createRng();
  private run = 0;

  reset(seed: number, strength: number): void {
    // Kendi üreteci: kapı dizilişini etkilemez.
    this.rng.reseed(seed ^ 0x51f15e);
    this.strength = strength;
    this.stage = "calm";
    this.clock = T.WIND_FIRST;
    this.blow = this.show = this.run = 0;
  }

  /** Balonun denge kayması (DB, işaretli). */
  get push(): number {
    return this.dir * this.blow * this.strength;
  }

  /** @returns Esinti tam bu adımda başladıysa true. */
  step(dt: number): boolean {
    if (this.strength === 0) return false;
    let started = false;
    this.clock -= dt;
    if (this.clock <= 0) {
      if (this.stage === "calm") {
        this.stage = "warn";
        this.clock = T.WIND_WARN;
        // Aynı yönden en çok iki kez üst üste.
        const next = this.rng.next() < 0.5 ? -1 : 1;
        this.run = next === this.dir ? this.run + 1 : 1;
        this.dir = this.run > 2 ? -next : next;
        if (this.run > 2) this.run = 1;
      } else if (this.stage === "warn") {
        this.stage = "blow";
        this.clock = T.WIND_BLOW;
        started = true;
      } else {
        this.stage = "calm";
        this.clock = this.rng.range(T.WIND_CALM_MIN, T.WIND_CALM_MAX);
      }
    }
    const ease = Math.min(1, dt * 5);
    this.blow += ((this.stage === "blow" ? 1 : 0) - this.blow) * ease;
    // Yön ancak rüzgâr tamamen dinince değişir; calm süresi buna yeter.
    this.show += ((this.stage === "calm" ? 0 : 1) - this.show) * ease;
    return started;
  }
}
