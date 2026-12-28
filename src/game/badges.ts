/**
 * Rozet motoru (GDD §14).
 *
 * SAF tutulmalı: render, ses veya depolama çağırmaz — sadece "şu rozetler
 * açıldı" listesi döndürür. Böylece 16 rozetin hepsi başsız simülasyonda test
 * edilebilir; aksi halde bir rozetin hiç tetiklenmediğini ancak oyuncu şikâyet
 * edince öğrenirdik.
 */

export type BadgeGroup = "irtifa" | "ustalik" | "cesaret" | "yolculuk";

/** Tek bir koşu boyunca biriken izleme verisi. World doldurur. */
export interface RunTrack {
  passed: number;
  bestCombo: number;
  perfects: number;
  /** Yüksek hızda perfect alındı mı? */
  fastPerfect: boolean;
  /** Parmak ekranda değilken bariyer geçildi mi? */
  releasedPass: boolean;
  /** Parmağı hiç kaldırmadan geçilen en uzun bariyer serisi. */
  heldStreak: number;
  /** Duvara çok yaklaşıp sonrasında bariyer geçildi mi? */
  nearWallSurvived: boolean;
  /** Minimum boşlukta üst üste alınan en uzun perfect serisi. */
  minGapPerfectStreak: number;
}

/** Oyunlar arası birikimli sayaçlar. */
export interface Stats {
  games: number;
  totalBarriers: number;
  totalPerfects: number;
  longestCombo: number;
  bestBand: number;
  /** Toplanan renk damlası. */
  totalDrops: number;
}

/**
 * Rozet tanımı — yalnızca kimlik, grup ve koşul. Görünen ad/ipucu i18n'dedir
 * (`badgeName`/`badgeHint`, kimliğe göre), çünkü dile bağlıdır.
 */
export interface BadgeDef {
  id: string;
  group: BadgeGroup;
  met(run: RunTrack, stats: Stats): boolean;
}

/**
 * Sarkaç Ustası eşiği (DB/s).
 *
 * Tahminle değil ÖLÇÜMLE seçildi (`npm run probe`). İlk değer 700'dü ve rozet
 * matematiksel olarak imkânsızdı: perfect, gap merkezinde olmak demek — oraya
 * nişan alan yay yavaşlayarak yerleşir. 3848 perfect geçişte gözlenen en
 * yüksek hız 256 DB/s çıktı.
 *
 * 320'de: dikkatli oynayanın perfect'lerinin %0'ı, kasıtlı geç tepki verenin
 * %6.5'i geçiyor. Yani kumar değil, öğrenilebilir bir teknik ödüllendiriliyor.
 */
export const FAST_PERFECT_SPEED = 320;

/**
 * Duvar Öpücüğü eşiği (DB) — ölüm çizgisine kalan mesafe.
 *
 * İlk değer 20'ydi ve pratikte ölümcüldü: yay %11 aşımlı olduğu için 20 DB'lik
 * pencereye yaklaşan pilot duvara çarpıyordu. Ölçümde güvenle ulaşılan en yakın
 * mesafe ~70 DB. Balon çapı 92 DB olduğundan bu "bir balon boyundan yakın"
 * demektir — hâlâ anlamlı bir tehlike eşiği.
 *
 * Not: bariyer hizasındayken duvara 40 DB'den fazla yaklaşılamaz
 * (EDGE_MARGIN=40 + HIT_R=40 → gap kenarı x=80'den öncesine düşemez).
 * Bu rozet tasarım gereği bariyerler ARASINDAKİ serbest uçuşta kazanılır.
 */
export const NEAR_WALL_DIST = 70;

export const BADGES: readonly BadgeDef[] = [
  // ------------------------------------------------------------------ irtifa
  { id: "altin-saat", group: "irtifa", met: (r) => r.passed >= 25 },
  { id: "alacakaranlik", group: "irtifa", met: (r) => r.passed >= 50 },
  { id: "gece-ucusu", group: "irtifa", met: (r) => r.passed >= 75 },
  { id: "aurora", group: "irtifa", met: (r) => r.passed >= 100 },
  { id: "stratosfer", group: "irtifa", met: (r) => r.passed >= 150 },

  // ----------------------------------------------------------------- ustalik
  { id: "nisanci", group: "ustalik", met: (r) => r.bestCombo >= 3 },
  { id: "keskin-nisanci", group: "ustalik", met: (r) => r.bestCombo >= 10 },
  { id: "kusursuz", group: "ustalik", met: (r) => r.bestCombo >= 20 },
  { id: "sarkac-ustasi", group: "ustalik", met: (r) => r.fastPerfect },

  // ----------------------------------------------------------------- cesaret
  { id: "serbest-birak", group: "cesaret", met: (r) => r.releasedPass },
  { id: "tek-nefes", group: "cesaret", met: (r) => r.heldStreak >= 25 },
  { id: "duvar-opucugu", group: "cesaret", met: (r) => r.nearWallSurvived },
  { id: "sogukkanli", group: "cesaret", met: (r) => r.minGapPerfectStreak >= 3 },

  // ---------------------------------------------------------------- yolculuk
  { id: "yuz-ucus", group: "yolculuk", met: (_r, s) => s.games >= 100 },
  { id: "bin-bariyer", group: "yolculuk", met: (_r, s) => s.totalBarriers >= 1000 },
  { id: "maratoncu", group: "yolculuk", met: (r) => r.passed >= 200 },
];

export function createRunTrack(): RunTrack {
  return {
    passed: 0,
    bestCombo: 0,
    perfects: 0,
    fastPerfect: false,
    releasedPass: false,
    heldStreak: 0,
    nearWallSurvived: false,
    minGapPerfectStreak: 0,
  };
}

export function resetRunTrack(t: RunTrack): void {
  t.passed = 0;
  t.bestCombo = 0;
  t.perfects = 0;
  t.fastPerfect = false;
  t.releasedPass = false;
  t.heldStreak = 0;
  t.nearWallSurvived = false;
  t.minGapPerfectStreak = 0;
}

export function createStats(): Stats {
  return { games: 0, totalBarriers: 0, totalPerfects: 0, longestCombo: 0, bestBand: 0, totalDrops: 0 };
}

/**
 * Henüz açılmamış ama koşulu sağlanan rozetleri döndürür.
 * `unlocked` kümesini DEĞİŞTİRMEZ — çağıran taraf kaydeder.
 */
export function evaluateBadges(
  run: RunTrack,
  stats: Stats,
  unlocked: ReadonlySet<string>,
): BadgeDef[] {
  const fresh: BadgeDef[] = [];
  for (const def of BADGES) {
    if (unlocked.has(def.id)) continue;
    if (def.met(run, stats)) fresh.push(def);
  }
  return fresh;
}

export function badgeById(id: string): BadgeDef | undefined {
  return BADGES.find((b) => b.id === id);
}
