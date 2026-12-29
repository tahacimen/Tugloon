import { LEVELS, type StoryProgress, starsOf } from "./levels";

/**
 * Ada onarımı: hikayede kazanılan yıldızların harcandığı yer.
 *
 * Cüzdan ayrı tutulmaz; bakiye her zaman "kazanılan − harcanan" olarak hesaplanır.
 * Böylece eski bölümde yıldız artırmak bakiyeyi kendiliğinden büyütür ve kayıt
 * tutarsız hale gelemez.
 */
export type PartId = "garden" | "trees" | "houses" | "falls" | "mill"
  | "square" | "stalls" | "fountain" | "towers" | "dome"
  | "meadow" | "pond" | "lamps" | "manor"
  | "beach" | "boats" | "pier" | "beacon"
  | "crystals" | "rainbow" | "palace";

export interface Repair {
  id: PartId;
  cost: number;
}

/**
 * Dünya başına onarımlar; sıra art.ts'teki ISLE_PARTS ile aynıdır.
 * Toplam 30–32: dünyadaki 36 yıldızın hepsi gerekmez, birkaç bölümde eksik kalan da bitirir.
 */
export const REPAIRS: ReadonlyArray<readonly Repair[]> = [
  [
    { id: "garden", cost: 3 },
    { id: "trees", cost: 4 },
    { id: "houses", cost: 6 },
    { id: "falls", cost: 8 },
    { id: "mill", cost: 9 },
  ],
  [
    { id: "square", cost: 3 },
    { id: "stalls", cost: 5 },
    { id: "fountain", cost: 6 },
    { id: "towers", cost: 8 },
    { id: "dome", cost: 10 },
  ],
  [
    { id: "meadow", cost: 3 },
    { id: "trees", cost: 5 },
    { id: "pond", cost: 6 },
    { id: "lamps", cost: 8 },
    { id: "manor", cost: 10 },
  ],
  [
    { id: "beach", cost: 3 },
    { id: "boats", cost: 5 },
    { id: "houses", cost: 6 },
    { id: "pier", cost: 8 },
    { id: "beacon", cost: 10 },
  ],
  [
    { id: "garden", cost: 3 },
    { id: "crystals", cost: 5 },
    { id: "towers", cost: 6 },
    { id: "rainbow", cost: 8 },
    { id: "palace", cost: 10 },
  ],
];

export function isFixed(p: StoryProgress, world: number, part: number): boolean {
  return ((p.repairs[world] ?? 0) & (1 << part)) !== 0;
}

export function isleDone(p: StoryProgress, world: number): boolean {
  const parts = REPAIRS[world];
  return parts !== undefined && parts.every((_, i) => isFixed(p, world, i));
}

/** Harcanabilir yıldız. */
export function starBalance(p: StoryProgress): number {
  let n = 0;
  for (const l of LEVELS) n += starsOf(p, l.index);
  REPAIRS.forEach((parts, w) => parts.forEach((r, i) => {
    if (isFixed(p, w, i)) n -= r.cost;
  }));
  return Math.max(0, n);
}

/** Şu an parası yeten bir onarım var mı? */
export function canRepairAny(p: StoryProgress, world: number): boolean {
  const have = starBalance(p);
  return (REPAIRS[world] ?? []).some((r, i) => !isFixed(p, world, i) && r.cost <= have);
}

/** Onarımı yapar. Yıldız yetmiyorsa ya da zaten yapılmışsa false. */
export function repair(p: StoryProgress, world: number, part: number): boolean {
  const r = REPAIRS[world]?.[part];
  if (!r || isFixed(p, world, part) || r.cost > starBalance(p)) return false;
  while (p.repairs.length <= world) p.repairs.push(0);
  p.repairs[world] = p.repairs[world]! | (1 << part);
  return true;
}
