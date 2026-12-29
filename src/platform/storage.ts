import { type Stats, createStats } from "../game/badges";
import { DEFAULT_SKIN } from "../game/skins";
import { type ChestState, createChest, readChest } from "../game/chest";
import { type StoryProgress, createStory, readStory } from "../game/levels";
import type { RopeMode } from "../game/tuning";
import { type Lang, detectLang } from "../i18n";

/**
 * Kalıcı kayıt. Şimdilik localStorage; Capacitor'a geçince
 * @capacitor/preferences ile değiştirilecek — çağrı yüzeyi aynı kalsın diye
 * senkron bir arayüz arkasına saklandı.
 */
export interface SaveData {
  best: number;
  bestCombo: number;
  sound: boolean;
  haptics: boolean;
  /** Ekran sarsıntısı ve yakınlaşma. */
  shake: boolean;
  /** Öğretici gösterildi mi? */
  onboarded: boolean;
  /** Açılmış rozet kimlikleri. */
  badges: string[];
  /** Seçili balon kimliği. */
  skin: string;
  stats: Stats;
  /** Günün Koşusu: hangi gün ve o günün en iyisi. */
  dailyDay: string;
  dailyBest: number;
  /** Arayüz dili. İlk açılışta cihaz dilinden türetilir. */
  lang: Lang;
  /** İp uzunluğu / kontrol hissi. */
  rope: RopeMode;
  story: StoryProgress;
  chest: ChestState;
}

const KEY = "tugloon.save.v2";
const LEGACY_KEY = "tugloon.save.v1";

function defaults(): SaveData {
  return {
    best: 0,
    bestCombo: 0,
    sound: true,
    haptics: true,
    shake: !prefersCalm(),
    onboarded: false,
    badges: [],
    skin: DEFAULT_SKIN.id,
    stats: createStats(),
    dailyDay: "",
    dailyBest: 0,
    lang: detectLang(),
    rope: "medium",
    story: createStory(),
    chest: createChest(),
  };
}

export function load(): SaveData {
  const base = defaults();

  const raw = read(KEY) ?? read(LEGACY_KEY);
  if (!raw) return base;

  const p = raw as Partial<SaveData> & { stats?: Partial<Stats> };

  return {
    best: num(p.best, base.best),
    bestCombo: num(p.bestCombo, base.bestCombo),
    sound: p.sound !== false,
    haptics: p.haptics !== false,
    shake: typeof p.shake === "boolean" ? p.shake : base.shake,
    onboarded: p.onboarded === true,
    badges: Array.isArray(p.badges) ? p.badges.filter((b) => typeof b === "string") : [],
    skin: typeof p.skin === "string" ? p.skin : base.skin,
    stats: {
      games: num(p.stats?.games, 0),
      totalBarriers: num(p.stats?.totalBarriers, 0),
      totalPerfects: num(p.stats?.totalPerfects, 0),
      longestCombo: num(p.stats?.longestCombo, 0),
      bestBand: num(p.stats?.bestBand, 0),
      totalDrops: num(p.stats?.totalDrops, 0),
    },
    dailyDay: typeof p.dailyDay === "string" ? p.dailyDay : "",
    dailyBest: num(p.dailyBest, 0),
    lang: p.lang === "tr" || p.lang === "en" ? p.lang : detectLang(),
    rope: p.rope === "short" || p.rope === "long" ? p.rope : "medium",
    story: readStory(p.story),
    chest: readChest(p.chest),
  };
}

export function save(data: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* özel mod / kota dolu — kayıt kaybı oyunu durdurmaz */
  }
}

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

/** Cihazda "hareketi azalt" açıksa sarsıntı kapalı başlar. */
function prefersCalm(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function num(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}
