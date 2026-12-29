/**
 * Günlük sandık. O gün bir oyun bitirince açılır; her sandık bir kostüm parçasıdır.
 *
 * Seri (streak) bilinçli olarak yok: gün kaçırmak hiçbir şeyi sıfırlamaz. Satın alma,
 * reklam ya da şans da yok; kaçıncı sandıkta ne çıkacağı bellidir.
 */
export interface ChestState {
  /** Bugüne dek açılan sandık. */
  count: number;
  /** Son açılan günün kimliği (dayKey). */
  opened: string;
  /** En son oyun bitirilen gün. */
  played: string;
}

export function createChest(): ChestState {
  return { count: 0, opened: "", played: "" };
}

export function readChest(raw: unknown): ChestState {
  const p = (raw ?? {}) as Partial<Record<keyof ChestState, unknown>>;
  const n = p.count;
  return {
    count: typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0,
    opened: typeof p.opened === "string" ? p.opened : "",
    played: typeof p.played === "string" ? p.played : "",
  };
}

/** Bugün açılabilir mi? */
export function chestReady(c: ChestState, today: string): boolean {
  return c.played === today && c.opened !== today;
}

export function openChest(c: ChestState, today: string): boolean {
  if (!chestReady(c, today)) return false;
  c.count++;
  c.opened = today;
  return true;
}

/**
 * Üzerinde çalışılan kostüm: `goals` sandık sayıları (artan). Hepsi alındıysa null.
 * @returns index: hangi kostüm, have/need: bu kostümün parçaları.
 */
export function chestProgress(
  count: number, goals: readonly number[],
): { index: number; have: number; need: number } | null {
  const index = goals.findIndex((g) => count < g);
  if (index < 0) return null;
  const from = index > 0 ? goals[index - 1]! : 0;
  return { index, have: count - from, need: goals[index]! - from };
}
