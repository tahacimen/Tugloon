import type { Barrier } from "./barriers";
import { createRng } from "../core/rng";
import type { PowerPlan } from "./levels";
import { T, WORLD_W, dropHardness } from "./tuning";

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
  /** Kapıdaki damla için boşluğun ortasından, dizideki için düz yoldan sapma (DB). */
  off: number;
}

/** Duvar dibine damla konmaz. */
const inside = (x: number): number => Math.max(90, Math.min(WORLD_W - 90, x));

/**
 * Damla ve güç yerleştirici.
 *
 * Kendi PRNG'si vardır: Günün Koşusu'nda herkes aynı güçleri aynı yerde görür ve
 * bariyer dizisi bundan etkilenmez. Damlalar kapının boşluğuna ve iki kapının
 * arasına dizilir. Kolayken düz yolu gösterirler; zorlaştıkça dizi yay ya da S gibi
 * kıvrılır ve kapıdaki damla direğin yanına kayar: hepsini almak için aralarından
 * süzülmek gerekir. Altın damla hep yolun yanındadır.
 */
export class ItemField {
  readonly list: Item[] = [];

  private rng = createRng();
  private plan: PowerPlan | null | undefined;
  private count = 0;
  private nextPower = 0;
  private powerIndex = 0;
  private prevCenter = WORLD_W / 2;
  private hard: (gate: number) => number = dropHardness;

  /**
   * @param plan Hikaye bölümünün güç planı; null = güç yok, verilmezse sonsuz mod.
   * @param hard Bölümün damla zorluğu (0–1); verilmezse kapı sayısıyla artar.
   */
  reset(seed: number, plan?: PowerPlan | null, hard?: number): void {
    this.plan = plan;
    this.hard = hard === undefined ? dropHardness : () => hard;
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

      const hard = this.hard(n);
      const side = this.rng.next() < 0.5 ? -1 : 1;
      const rim =
        this.rng.next() < hard * 0.7
          ? side * Math.max(0, b.gapWidth / 2 - T.RIM_CLEAR) * (0.75 + 0.25 * hard)
          : 0;
      this.list.push({
        x: b.gapCenter + rim, y: midY, power: null, gold: false, color: n * 4, gate: b, off: rim,
      });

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
      // Dizinin biçimi: düz, yay ya da S. Güç ve altın varken düz kalır.
      const curl = this.rng.next();
      const arc = this.rng.next() < 0.5;
      const bend =
        power || gold || curl >= hard * 0.9
          ? 0
          : -side * (T.CURVE_MIN + (T.CURVE_MAX - T.CURVE_MIN) * hard);
      const shape = arc ? [0.7, 1, 0.7] : [0.8, 0, -0.8];
      for (let k = 1; k <= 3; k++) {
        const mid = k === 2;
        const base = b.baseCenter + ((this.prevCenter - b.baseCenter) * k) / 4;
        let off = bend * shape[k - 1]!;
        if (mid && gold) {
          // Geniş tarafa: duvar dibine çekmesin.
          off =
            (base < WORLD_W / 2 ? 1 : -1) *
            (this.rng.range(T.GOLD_OFF_MIN, T.GOLD_OFF_MAX) + hard * T.GOLD_OFF_HARD);
        }
        const x = inside(base + off);
        this.list.push({
          x,
          y: midY + (T.SPACING * k) / 4,
          power: mid ? power : null,
          gold: mid && gold,
          color: n * 4 + k,
          gate: null,
          off: x - base,
        });
      }
      this.prevCenter = b.baseCenter;
    }
  }

  /**
   * O aralıktaki damlaları tehlikenin güvenli yanına alır: damla hiçbir zaman
   * tuzak olmaz, tersine kaçış yönünü gösterir.
   */
  steer(y: number, x: number, side: number): void {
    for (const it of this.list) {
      if (it.gate || it.power || Math.abs(it.y - y) > T.SPACING * 0.3) continue;
      if (it.gold) {
        it.x = inside(x - side * T.GOLD_CLEAR);
        continue;
      }
      // Dizi güvenli yana doğru kıvrılır; ortadaki tehlikeden iyice uzak durur.
      const base = it.x - it.off;
      const clear = Math.abs(it.y - y) < 60 ? T.DROP_CLEAR : T.DROP_CLEAR * 0.87;
      const away = Math.max(Math.abs(it.off), clear - side * (x - base));
      it.x = inside(base - side * away);
      it.off = it.x - base;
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
      if (it.gate) it.x = it.gate.gapCenter + it.off;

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
