import type { PowerKind } from "./items";
import { type Pace, T } from "./tuning";

/**
 * Hikaye bölümleri.
 *
 * Bir bölüm, hedefe ulaşınca biter; süre ya da mesafe sınırı yoktur. Tek kaybetme
 * yolu canların bitmesidir ve kalan can sayısı kazanılan yıldızdır. Böylece
 * "yıldızı kaçırdım" her zaman "nerede çarptım" demektir.
 *
 * Yeni bölüm eklerken `npm test`: her bölüm üç ip uzunluğunda da bitirilebilmeli.
 */
export type GoalKind = "drops" | "gates" | "perfects" | "smashes" | "lanterns";

export interface PowerPlan {
  /** İlk güç kaçıncı kapıdan önce (0'dan başlar), sonra kaç kapıda bir. */
  first: number;
  every: number;
  /** Sırayla döner. */
  kinds: readonly PowerKind[];
}

export interface Level {
  /** 0'dan başlayan genel sıra; kayıttaki yıldız dizisinin indeksi. */
  index: number;
  world: number;
  goal: GoalKind;
  count: number;
  seed: number;
  pace: Pace;
  powers: PowerPlan | null;
  /** Yan rüzgârın kaydırması (DB); 0 = rüzgârsız. */
  wind: number;
  /** Gece: fenersiz ışık yarıçapı (DB); 0 = gündüz. */
  dark: number;
}

export const LEVELS_PER_WORLD = 12;
export const HEARTS = 3;

/** [hedef, sayı, hız, boşluk, en çok sapma, salınım, güçler, rüzgâr, gece ışığı] */
type Row = readonly [GoalKind, number, number, number, number, number, PowerPlan | null, number?, number?];

const plan = (first: number, every: number, ...kinds: PowerKind[]): PowerPlan => ({ first, every, kinds });

/** Sabah Bahçesi: ısınma. Sırayla damla, kapı, kalkan, isabet, Dev Tugi, kayan kapı. */
const GARDEN: readonly Row[] = [
  ["drops", 12, 340, 400, 230, 0, null],
  ["gates", 12, 365, 390, 270, 0, null],
  ["drops", 20, 385, 380, 300, 0, plan(3, 9, "shield")],
  ["perfects", 6, 380, 380, 260, 0, null],
  ["smashes", 4, 405, 375, 320, 0, plan(2, 7, "giant")],
  ["drops", 26, 420, 368, 330, 0, plan(5, 10, "giant")],
  ["gates", 20, 435, 362, 340, 0, plan(4, 9, "shield")],
  ["perfects", 9, 425, 365, 310, 0, plan(5, 9, "shield")],
  ["smashes", 9, 445, 358, 350, 0, plan(2, 7, "giant")],
  ["drops", 30, 440, 360, 310, 40, plan(4, 8, "shield", "giant")],
  ["gates", 24, 460, 352, 330, 45, plan(4, 8, "giant", "shield")],
  ["drops", 36, 475, 346, 340, 50, plan(3, 8, "giant", "shield")],
];

/** Altın Çarşı: rüzgâr. İlk bölüm rüzgârsız (mıknatısla tanışma), sonra giderek sertleşir. */
const BAZAAR: readonly Row[] = [
  ["drops", 24, 400, 375, 310, 0, plan(3, 8, "magnet")],
  ["gates", 14, 390, 380, 260, 0, null, 95],
  ["drops", 28, 415, 370, 300, 0, plan(3, 8, "magnet"), 125],
  ["perfects", 8, 400, 372, 270, 0, plan(4, 8, "slow")],
  ["gates", 20, 430, 364, 310, 0, plan(4, 9, "shield"), 145],
  ["smashes", 8, 440, 362, 330, 0, plan(2, 7, "giant"), 150],
  ["drops", 34, 450, 357, 320, 0, plan(3, 8, "magnet", "shield"), 155],
  ["perfects", 10, 425, 366, 270, 0, plan(3, 8, "slow", "shield"), 110],
  ["gates", 26, 460, 352, 320, 50, plan(4, 8, "shield", "giant")],
  ["smashes", 12, 465, 352, 330, 0, plan(2, 7, "giant"), 165],
  ["drops", 40, 470, 350, 320, 0, plan(3, 7, "magnet", "giant"), 170],
  ["gates", 30, 475, 348, 310, 35, plan(4, 7, "shield", "slow", "giant"), 160],
];

/** Fener Vadisi: karanlık. Fenerler ışığı büyütür; sonda rüzgâr da eklenir. */
const VALLEY: readonly Row[] = [
  ["lanterns", 4, 380, 378, 230, 0, plan(1, 3, "lantern"), 0, 540],
  ["gates", 16, 395, 374, 260, 0, plan(2, 4, "lantern"), 0, 500],
  ["drops", 30, 410, 370, 280, 0, plan(2, 4, "lantern", "lantern", "magnet"), 0, 480],
  ["perfects", 8, 400, 372, 240, 0, plan(2, 4, "lantern"), 0, 480],
  ["gates", 22, 430, 362, 290, 0, plan(2, 4, "lantern", "shield"), 0, 460],
  ["smashes", 9, 435, 362, 300, 0, plan(2, 4, "giant", "lantern"), 0, 460],
  ["lanterns", 6, 430, 362, 290, 0, plan(1, 3, "lantern", "lantern", "shield"), 0, 450],
  ["drops", 38, 450, 356, 300, 0, plan(2, 3, "lantern", "magnet", "shield"), 0, 440],
  ["gates", 25, 435, 360, 280, 30, plan(2, 4, "lantern", "shield"), 0, 440],
  ["drops", 36, 430, 360, 270, 0, plan(2, 4, "lantern", "magnet"), 120, 460],
  ["smashes", 13, 465, 352, 310, 0, plan(2, 3, "giant", "lantern"), 0, 430],
  ["gates", 32, 460, 352, 290, 0, plan(2, 3, "lantern", "shield", "lantern", "giant"), 120, 440],
];

const WORLDS: ReadonlyArray<readonly Row[]> = [GARDEN, BAZAAR, VALLEY];

export const LEVELS: readonly Level[] = WORLDS.flatMap((rows, world) =>
  rows.map(([goal, count, speed, gap, swing, amp, powers, wind = 0, dark = 0], i): Level => ({
    index: world * LEVELS_PER_WORLD + i,
    world,
    goal,
    count,
    seed: 7001 + world * 100 + i,
    powers,
    wind,
    dark,
    pace: {
      // Bölüm içinde çok hafif hızlanma: sona doğru heyecan artsın.
      speed: (passed) => Math.min(speed + passed * 2, speed + 60),
      gap: () => Math.max(T.GAP_MIN, gap),
      amp: (passed) => (passed < 4 ? 0 : amp),
      swing,
    },
  })),
);

/** Oynanabilir dünya sayısı. Haritadaki diğer dünyalar "yakında" görünür. */
export const OPEN_WORLDS = WORLDS.length;

export interface StoryProgress {
  /** Bölüm başına en iyi yıldız (0 = bitirilmedi). */
  stars: number[];
  /** Görülen konuşma sahneleri. */
  seen: string[];
  /** Dünya başına onarılan parçalar (bit maskesi, isles.ts). */
  repairs: number[];
}

export function createStory(): StoryProgress {
  return { stars: [], seen: [], repairs: [] };
}

/** Kayıttan gelen veriyi doğrular; bozuk değerler oyunu kilitlemesin. */
export function readStory(raw: unknown): StoryProgress {
  const p = (raw ?? {}) as Partial<Record<keyof StoryProgress, unknown>>;
  const stars = Array.isArray(p.stars) ? p.stars : [];
  const repairs = Array.isArray(p.repairs) ? p.repairs : [];
  return {
    stars: Array.from(stars, (n) => (typeof n === "number" && n > 0 ? Math.min(HEARTS, Math.floor(n)) : 0)),
    seen: Array.isArray(p.seen) ? p.seen.filter((s): s is string => typeof s === "string") : [],
    repairs: Array.from(repairs, (n) => (typeof n === "number" && n > 0 ? Math.floor(n) & 31 : 0)),
  };
}

export function starsOf(p: StoryProgress, index: number): number {
  return p.stars[index] ?? 0;
}

export function levelOpen(p: StoryProgress, index: number): boolean {
  return index < LEVELS.length && (index === 0 || starsOf(p, index - 1) > 0);
}

/** Sıradaki bitirilmemiş bölüm; hepsi bittiyse sonuncusu. */
export function currentLevel(p: StoryProgress): number {
  const i = LEVELS.findIndex((l) => starsOf(p, l.index) === 0);
  return i < 0 ? LEVELS.length - 1 : i;
}

export function worldStars(p: StoryProgress, world: number): number {
  let sum = 0;
  for (let i = 0; i < LEVELS_PER_WORLD; i++) sum += starsOf(p, world * LEVELS_PER_WORLD + i);
  return sum;
}

/** Sonucu işler; daha kötü sonuç eski yıldızı düşürmez. */
export function recordStars(p: StoryProgress, index: number, stars: number): void {
  while (p.stars.length <= index) p.stars.push(0);
  p.stars[index] = Math.max(p.stars[index]!, stars);
}

// ------------------------------------------------------------ konuşma sahneleri

export type Speaker = "mina" | "tugi" | "gumbur";

export interface Scene {
  id: SceneId;
  /** Hangi bölümden önce / sonra oynar. */
  before?: number;
  after?: number;
  /** Bölüme bağlı değil: bu dünyanın adası tamamen onarılınca oynar. */
  restored?: number;
  /** Konuşma sırası; metinler i18n'de (`scenes`, aynı uzunlukta). */
  speakers: readonly Speaker[];
  /** Gümbür bu sahnede mutlu mu? */
  happy?: boolean;
}

export type SceneId = "start" | "shield" | "taunt" | "giant" | "gardenEnd" | "gardenFixed"
  | "bazaarStart" | "wind" | "bazaarTaunt" | "bazaarEnd" | "bazaarFixed"
  | "valleyStart" | "valleyTaunt" | "valleyWind" | "valleyEnd" | "valleyFixed";

export const SCENES: readonly Scene[] = [
  { id: "start", before: 0, speakers: ["mina", "gumbur", "tugi", "mina"] },
  { id: "shield", before: 2, speakers: ["tugi", "mina"] },
  { id: "giant", before: 4, speakers: ["mina", "tugi"] },
  { id: "taunt", before: 9, speakers: ["gumbur", "tugi", "gumbur"] },
  { id: "gardenFixed", restored: 0, speakers: ["mina", "tugi", "gumbur"] },
  { id: "gardenEnd", after: 11, speakers: ["mina", "gumbur", "tugi", "mina"] },
  { id: "bazaarStart", before: 12, speakers: ["mina", "gumbur", "tugi"] },
  { id: "wind", before: 13, speakers: ["gumbur", "tugi", "mina"] },
  { id: "bazaarTaunt", before: 20, speakers: ["gumbur", "tugi", "gumbur"] },
  { id: "bazaarEnd", after: 23, speakers: ["mina", "gumbur", "tugi", "gumbur"] },
  { id: "bazaarFixed", restored: 1, speakers: ["mina", "tugi", "gumbur"] },
  { id: "valleyStart", before: 24, speakers: ["mina", "gumbur", "tugi", "mina"] },
  { id: "valleyTaunt", before: 29, speakers: ["gumbur", "tugi", "gumbur"] },
  { id: "valleyWind", before: 33, speakers: ["gumbur", "mina"] },
  { id: "valleyEnd", after: 35, speakers: ["mina", "gumbur", "tugi", "gumbur"] },
  { id: "valleyFixed", restored: 2, speakers: ["mina", "tugi", "gumbur"] },
];

/** Sahnenin geçtiği dünya (arka plan için). */
export function sceneWorld(s: Scene): number {
  return s.restored ?? Math.floor((s.before ?? s.after ?? 0) / LEVELS_PER_WORLD);
}

export function sceneFor(p: StoryProgress, when: "before" | "after", index: number): Scene | null {
  return SCENES.find((s) => s[when] === index && !p.seen.includes(s.id)) ?? null;
}
