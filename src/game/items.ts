import type { Barrier } from "./barriers";
import { createRng } from "../core/rng";
import type { PowerPlan } from "./levels";
import { T, WORLD_W } from "./tuning";

export type PowerKind = "shield" | "magnet" | "slow" | "rocket" | "giant" | "lantern";
/** Sonsuz modda çıkan güçler. Fener yalnızca gece bölümlerinde vardır. */
export const POWERS: readonly PowerKind[] = ["giant", "shield", "magnet", "slow", "rocket"];

/** Havada duran toplanabilir: renk damlası ya da güç. */
export interface Item {
  x: number;
  y: number;
  /** null = renk damlası. */
  power: PowerKind | null;
  /** Gökkuşağı renk indeksi (yalnızca damla). */
  color: number;
  /** Kayan kapının içindeki damla kapıyla birlikte salınır. */
  gate: Barrier | null;
}

/**
 * Damla ve güç yerleştirici.
 *
 * Kendi PRNG'si vardır: Günün Koşusu'nda herkes aynı güçleri aynı yerde görür ve
 * bariyer dizisi bundan etkilenmez. Damlalar kapının boşluğuna ve iki kapının
 * tam ortasına konur; yani oyuncunun zaten geçeceği yolu gösterirler.
 */
export class ItemField {
  readonly list: Item[] = [];

  private rng = createRng();
  private plan: PowerPlan | null | undefined;
  private count = 0;
  private nextPower = 0;
  private powerIndex = 0;
  private prevCenter = WORLD_W / 2;

  /** @param plan Hikaye bölümünün güç planı; null = güç yok, verilmezse sonsuz mod. */
  reset(seed: number, plan?: PowerPlan | null): void {
    this.plan = plan;
    this.rng.reseed(seed ^ 0x5bd1e995);
    this.count = 0;
    this.powerIndex = 0;
    this.nextPower = T.POWER_FIRST;
    this.clear();
  }

  /** Ekrandakileri siler ama sırayı korur (devam et). */
  clear(): void {
    this.list.length = 0;
    this.prevCenter = WORLD_W / 2;
  }

  /** Henüz işlenmemiş bariyerlere damla/güç yerleştirir. */
  populate(barriers: readonly Barrier[]): void {
    for (const b of barriers) {
      if (b.stocked) continue;
      b.stocked = true;
      const n = this.count++;
      const midY = b.y + T.THICKNESS / 2;

      this.list.push({ x: b.gapCenter, y: midY, power: null, color: n * 2, gate: b });

      let power: PowerKind | null = null;
      if (this.plan !== undefined) {
        const p = this.plan;
        if (p && n >= p.first && (n - p.first) % p.every === 0) {
          power = p.kinds[((n - p.first) / p.every) % p.kinds.length]!;
        }
      } else if (n === this.nextPower) {
        // İlk beş güç sabit sırayla tanıtılır, sonrası rastgele.
        power =
          POWERS[this.powerIndex] ?? POWERS[Math.floor(this.rng.next() * POWERS.length)]!;
        this.powerIndex++;
        this.nextPower = n + Math.round(this.rng.range(T.POWER_EVERY_MIN, T.POWER_EVERY_MAX));
      }
      this.list.push({
        x: (b.baseCenter + this.prevCenter) / 2,
        y: midY + T.SPACING / 2,
        power,
        color: n * 2 + 1,
        gate: null,
      });
      this.prevCenter = b.baseCenter;
    }
  }

  /**
   * Kaydırır, mıknatısı uygular, toplananları `onTake` ile bildirir.
   * @param dy Bu adımdaki kayma (DB) — bariyerlerle birebir aynı olmalı.
   */
  advance(
    dy: number, dt: number, x: number, y: number, reach: number, magnet: boolean,
    worldH: number, onTake: (item: Item) => void,
  ): void {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const it = this.list[i]!;
      it.y += dy;
      if (it.gate) it.x = it.gate.gapCenter;

      let dx = x - it.x;
      let ey = y - it.y;
      if (magnet && !it.power && dx * dx + ey * ey < T.MAGNET_R * T.MAGNET_R) {
        const pull = Math.min(1, dt * 10);
        it.gate = null;
        it.x += dx * pull;
        it.y += ey * pull;
        dx = x - it.x;
        ey = y - it.y;
      }

      const r = it.power ? reach + 20 : reach;
      if (dx * dx + ey * ey < r * r) {
        this.list.splice(i, 1);
        onTake(it);
      } else if (it.y > worldH + 80) {
        this.list.splice(i, 1);
      }
    }
  }
}
