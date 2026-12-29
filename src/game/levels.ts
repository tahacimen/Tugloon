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
  /** Kaç kapıda bir şimşek / kuş; 0 = yok. */
  bolts: number;
  birds: number;
  /** Damla yerleşiminin zorluğu (0–1). */
  hard: number;
}

export const LEVELS_PER_WORLD = 12;
export const HEARTS = 3;

type Extra = Partial<Pick<Level, "wind" | "dark" | "bolts" | "birds">>;

/** [hedef, sayı, hız, boşluk, en çok sapma, salınım, güçler, tehlikeler] */
type Row = readonly [GoalKind, number, number, number, number, number, PowerPlan | null, Extra?];

const plan = (first: number, every: number, ...kinds: PowerKind[]): PowerPlan => ({ first, every, kinds });

/** Sabah Bahçesi: ısınma. Sırayla damla, kapı, kalkan, isabet, Dev Tugi, kayan kapı. */
const GARDEN: readonly Row[] = [
  ["drops", 24, 340, 400, 230, 0, null],
  ["gates", 12, 365, 390, 270, 0, null],
  ["drops", 40, 385, 380, 300, 0, plan(3, 9, "shield")],
  ["perfects", 6, 380, 380, 260, 0, null],
  ["smashes", 4, 405, 375, 320, 0, plan(2, 7, "giant")],
  ["drops", 52, 420, 368, 330, 0, plan(5, 10, "giant")],
  ["gates", 20, 435, 362, 340, 0, plan(4, 9, "shield")],
  ["perfects", 9, 425, 365, 310, 0, plan(5, 9, "shield")],
  ["smashes", 9, 445, 358, 350, 0, plan(2, 7, "giant")],
  ["drops", 60, 440, 360, 310, 40, plan(4, 8, "shield", "giant")],
  ["gates", 24, 460, 352, 330, 45, plan(4, 8, "giant", "shield")],
  ["drops", 72, 475, 346, 340, 50, plan(3, 8, "giant", "shield")],
];

/** Altın Çarşı: rüzgâr. İlk bölüm rüzgârsız (mıknatısla tanışma), sonra giderek sertleşir. */
const BAZAAR: readonly Row[] = [
  ["drops", 48, 400, 375, 310, 0, plan(3, 8, "magnet")],
  ["gates", 14, 390, 380, 260, 0, null, { wind: 95 }],
  ["drops", 56, 415, 370, 300, 0, plan(3, 8, "magnet"), { wind: 125 }],
  ["perfects", 8, 400, 372, 270, 0, plan(4, 8, "slow")],
  ["gates", 20, 430, 364, 310, 0, plan(4, 9, "shield"), { wind: 145 }],
  ["smashes", 8, 440, 362, 330, 0, plan(2, 7, "giant"), { wind: 150 }],
  ["drops", 68, 450, 357, 320, 0, plan(3, 8, "magnet", "shield"), { wind: 155 }],
  ["perfects", 10, 425, 366, 270, 0, plan(3, 8, "slow", "shield"), { wind: 110 }],
  ["gates", 26, 460, 352, 320, 50, plan(4, 8, "shield", "giant")],
  ["smashes", 12, 465, 352, 330, 0, plan(2, 7, "giant"), { wind: 165 }],
  ["drops", 80, 470, 350, 320, 0, plan(3, 7, "magnet", "giant"), { wind: 170 }],
  ["gates", 30, 475, 348, 310, 35, plan(4, 7, "shield", "slow", "giant"), { wind: 160 }],
];

/** Fener Vadisi: karanlık. Fenerler ışığı büyütür; sonda rüzgâr da eklenir. */
const VALLEY: readonly Row[] = [
  ["lanterns", 4, 380, 378, 230, 0, plan(1, 3, "lantern"), { dark: 540 }],
  ["gates", 16, 395, 374, 260, 0, plan(2, 4, "lantern"), { dark: 500 }],
  ["drops", 60, 410, 370, 280, 0, plan(2, 4, "lantern", "lantern", "magnet"), { dark: 480 }],
  ["perfects", 8, 400, 372, 240, 0, plan(2, 4, "lantern"), { dark: 480 }],
  ["gates", 22, 430, 362, 290, 0, plan(2, 4, "lantern", "shield"), { dark: 460 }],
  ["smashes", 9, 435, 362, 300, 0, plan(2, 4, "giant", "lantern"), { dark: 460 }],
  ["lanterns", 6, 430, 362, 290, 0, plan(1, 3, "lantern", "lantern", "shield"), { dark: 450 }],
  ["drops", 76, 450, 356, 300, 0, plan(2, 3, "lantern", "magnet", "shield"), { dark: 440 }],
  ["gates", 25, 435, 360, 280, 30, plan(2, 4, "lantern", "shield"), { dark: 440 }],
  ["drops", 72, 430, 360, 270, 0, plan(2, 4, "lantern", "magnet"), { wind: 120, dark: 460 }],
  ["smashes", 13, 465, 352, 310, 0, plan(2, 3, "giant", "lantern"), { dark: 430 }],
  ["gates", 32, 460, 352, 290, 0, plan(2, 3, "lantern", "shield", "lantern", "giant"), { wind: 120, dark: 440 }],
];

/** Yıldız Limanı: şimşek. Ortadan sonra rüzgâr ve karanlıkla birleşir. */
const HARBOR: readonly Row[] = [
  ["drops", 52, 395, 376, 270, 0, plan(3, 8, "magnet"), { bolts: 4 }],
  ["gates", 18, 410, 372, 280, 0, plan(4, 8, "shield"), { bolts: 3 }],
  ["perfects", 9, 410, 370, 260, 0, plan(3, 7, "slow"), { bolts: 4 }],
  ["drops", 68, 430, 366, 290, 0, plan(3, 7, "magnet", "shield"), { bolts: 3 }],
  ["smashes", 10, 445, 360, 300, 0, plan(2, 6, "giant"), { bolts: 3 }],
  ["gates", 24, 445, 360, 290, 0, plan(4, 7, "shield"), { bolts: 2 }],
  ["drops", 76, 445, 360, 280, 0, plan(3, 7, "magnet", "shield"), { bolts: 3, wind: 110 }],
  ["lanterns", 6, 425, 364, 270, 0, plan(1, 3, "lantern", "lantern", "shield"), { bolts: 4, dark: 500 }],
  ["gates", 26, 455, 356, 290, 30, plan(3, 7, "shield", "giant"), { bolts: 3 }],
  ["perfects", 11, 425, 364, 250, 0, plan(3, 6, "slow", "shield"), { bolts: 3, wind: 90 }],
  ["smashes", 14, 465, 354, 300, 0, plan(2, 5, "giant", "shield"), { bolts: 2 }],
  ["gates", 32, 460, 354, 280, 0, plan(3, 6, "shield", "giant", "slow"), { bolts: 2, wind: 110 }],
];

/** Aurora Sarayı: kuşlar. Son bölümde o güne kadarki her şey bir arada. */
const PALACE: readonly Row[] = [
  ["drops", 56, 400, 375, 270, 0, plan(3, 8, "magnet"), { birds: 3 }],
  ["gates", 20, 420, 370, 280, 0, plan(4, 8, "shield"), { birds: 2 }],
  ["perfects", 10, 415, 370, 260, 0, plan(3, 7, "slow"), { birds: 3 }],
  ["drops", 76, 440, 362, 280, 0, plan(3, 7, "magnet", "shield"), { birds: 2, wind: 110 }],
  ["smashes", 12, 455, 357, 300, 0, plan(2, 6, "giant"), { birds: 2 }],
  ["lanterns", 7, 430, 363, 270, 0, plan(1, 3, "lantern", "lantern", "shield"), { birds: 3, dark: 500 }],
  ["gates", 28, 455, 356, 290, 30, plan(3, 7, "shield", "rocket"), { birds: 3 }],
  ["drops", 80, 435, 364, 265, 0, plan(3, 5, "magnet", "shield", "giant"), { birds: 4, bolts: 5 }],
  ["perfects", 12, 425, 365, 250, 0, plan(3, 6, "slow", "shield"), { birds: 3, wind: 100 }],
  ["gates", 30, 450, 357, 280, 0, plan(2, 3, "lantern", "shield"), { bolts: 4, dark: 480 }],
  ["smashes", 13, 455, 358, 285, 0, plan(2, 4, "giant", "shield"), { birds: 2, bolts: 3 }],
  ["gates", 36, 460, 354, 280, 0, plan(2, 3, "lantern", "shield", "giant", "slow"), { wind: 100, dark: 520, bolts: 5, birds: 4 }],
];

/** Damla zorluğunun dünya başındaki değeri; dünya boyunca HARD_RISE kadar artar. */
const HARD_START = [0, 0.3, 0.35, 0.45, 0.5];
const HARD_RISE = 0.5;

const WORLDS: ReadonlyArray<readonly Row[]> = [GARDEN, BAZAAR, VALLEY, HARBOR, PALACE];

export const LEVELS: readonly Level[] = WORLDS.flatMap((rows, world) =>
  rows.map(([goal, count, speed, gap, swing, amp, powers, extra], i): Level => ({
    index: world * LEVELS_PER_WORLD + i,
    world,
    goal,
    count,
    seed: 7001 + world * 100 + i,
    powers,
    wind: 0,
    dark: 0,
    bolts: 0,
    birds: 0,
    ...extra,
    // İlk iki bölüm düz: önce yolu öğretir.
    hard: world === 0 && i < 2 ? 0 : HARD_START[world]! + (HARD_RISE * i) / (LEVELS_PER_WORLD - 1),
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
  | "valleyStart" | "valleyTaunt" | "valleyWind" | "valleyEnd" | "valleyFixed"
  | "harborStart" | "harborTaunt" | "harborEnd" | "harborFixed"
  | "palaceStart" | "palaceFriends" | "palaceLast" | "finale" | "palaceFixed";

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
  { id: "harborStart", before: 36, speakers: ["mina", "gumbur", "tugi"] },
  { id: "harborTaunt", before: 41, speakers: ["gumbur", "tugi", "gumbur"] },
  { id: "harborEnd", after: 47, speakers: ["mina", "gumbur", "mina", "gumbur"] },
  { id: "harborFixed", restored: 3, speakers: ["mina", "tugi", "gumbur"] },
  { id: "palaceStart", before: 48, speakers: ["mina", "gumbur", "tugi"] },
  { id: "palaceFriends", before: 54, speakers: ["gumbur", "mina"] },
  { id: "palaceLast", before: 59, speakers: ["gumbur", "tugi", "mina"] },
  { id: "finale", after: 59, speakers: ["gumbur", "mina", "tugi", "gumbur"], happy: true },
  { id: "palaceFixed", restored: 4, speakers: ["mina", "tugi", "gumbur"], happy: true },
];

/** Sahnenin geçtiği dünya (arka plan için). */
export function sceneWorld(s: Scene): number {
  return s.restored ?? Math.floor((s.before ?? s.after ?? 0) / LEVELS_PER_WORLD);
}

export function sceneFor(p: StoryProgress, when: "before" | "after", index: number): Scene | null {
  return SCENES.find((s) => s[when] === index && !p.seen.includes(s.id)) ?? null;
}
