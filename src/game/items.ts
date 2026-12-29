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
  /** Altın damla: yolun biraz yanında durur, çok puan verir. */
  gold: boolean;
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
 * arasındaki düz yola dizilir; yani oyuncunun zaten geçeceği yolu gösterirler. Altın
 * damla ise yolun yanındadır: almak için bilerek sapmak gerekir.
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

      this.list.push({ x: b.gapCenter, y: midY, power: null, gold: false, color: n * 4, gate: b });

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
      // İki kapı arasında üçlü dizi; ortadaki güç ya da altın damla olabilir.
      const gold = !power && n % T.GOLD_EVERY === T.GOLD_EVERY - 1;
      for (let k = 1; k <= 3; k++) {
        const mid = k === 2;
        let x = b.baseCenter + ((this.prevCenter - b.baseCenter) * k) / 4;
        if (mid && gold) {
          // Geniş tarafa: duvar dibine çekmesin.
          x += (x < WORLD_W / 2 ? 1 : -1) * this.rng.range(T.GOLD_OFF_MIN, T.GOLD_OFF_MAX);
        }
        this.list.push({
          x,
          y: midY + (T.SPACING * k) / 4,
          power: mid ? power : null,
          gold: mid && gold,
          color: n * 4 + k,
          gate: null,
        });
      }
      this.prevCenter = b.baseCenter;
    }
  }

  /**
   * O hizadaki altın damlayı tehlikenin güvenli yanına alır: altın hiçbir zaman
   * tuzak olmaz, tersine kaçış yönünü gösterir.
   */
  steerGold(y: number, x: number, side: number): void {
    for (const it of this.list) {
      if (it.gold && Math.abs(it.y - y) < 60) {
        it.x = Math.max(90, Math.min(WORLD_W - 90, x - side * T.GOLD_CLEAR));
      }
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
