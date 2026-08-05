/**
 * Oyunun TÜM sihirli sayıları. Başka hiçbir dosyada sabit oynanış değeri olmamalı.
 * Değerler GDD §4.2 / §5 ile birebir aynıdır ve prototipte doğrulanmıştır.
 *
 * Birim: DB (dünya birimi). Dünya 1080 DB genişliktedir; yükseklik cihaz oranına
 * göre 1700–2100 DB arası değişir. Oynanış genişliğe bağlı olduğu için her
 * cihazda zorluk aynıdır.
 */

/** Sanal dünya genişliği. Ölçekleme bunun üzerinden yapılır. */
export const WORLD_W = 1080;

export const T = {
  // ---------------------------------------------------------------- fizik
  /** Yay sertliği (1/s²). Yükseldikçe balon parmağa hızlı yetişir. */
  K_TAUT: 34.0,
  /** Tutulurken sönümleme (1/s). ζ = C_TAUT / (2·√K_TAUT) = 0.57 hedeflenir. */
  C_TAUT: 6.6,
  /** Bırakınca sürüklenme (1/s). Hız yarılanması ≈ 0.50 s. */
  C_FREE: 1.4,
  /** Yatay hız tavanı (DB/s). Bariyer çözülebilirlik kısıtı bundan türetilir. */
  V_MAX: 900,
  /** Balon merkezi → ip tutamacı (DB). Parmağın ekranı kapatmasını engeller. */
  ROPE_LEN: 260,
  /** Görsel yarıçap (DB). */
  BALLOON_R: 46,
  /** Çarpışma yarıçapı (DB). Görselin %87'si — bilinçli affedicilik payı. */
  HIT_R: 40,
  /** Balonun sabit dikey konumu (ekran yüksekliğinin oranı). */
  BALLOON_Y: 0.66,

  // ---------------------------------------------------------------- döngü
  /** Sabit fizik adımı (s). Değişken dt yay fiziğini patlatır. */
  FIXED_DT: 1 / 120,
  /** Kare süresi tavanı (s) — spiral-of-death koruması. */
  MAX_FRAME: 0.25,

  // ------------------------------------------------------------ bariyerler
  /** Bariyer kalınlığı (DB). Bulut pufları görsel, çarpışmaya dahil değil. */
  THICKNESS: 34,
  /** İki bariyer arası dikey mesafe (DB). Sabit; tempoyu hız belirler. */
  SPACING: 560,
  /** Başlangıç boşluğu (DB) = balon çapı × 3.4. */
  GAP_START: 314,
  /** Minimum boşluk (DB) = balon çapı × 2.06. */
  GAP_MIN: 190,
  /** Geçilen bariyer başına daralma (DB). 31. bariyerde tabana oturur. */
  GAP_STEP: 4,
  /** Gap merkezinin duvara minimum uzaklığı (DB). */
  EDGE_MARGIN: 40,
  /** Çözülebilirlik güvenlik marjı. Ham V_MAX teorik sınırdır, insan ulaşamaz. */
  REACH_FACTOR: 0.55,
  /** Aynı yönde izin verilen en fazla ardışık kaydırma. */
  MAX_SAME_DIR: 3,

  // ------------------------------------------------------------------- hız
  /** Başlangıç kayma hızı (DB/s). */
  SPEED_START: 340,
  /** Geçilen bariyer başına hızlanma (DB/s). */
  SPEED_STEP: 6,
  /** Kayma hızı tavanı (DB/s). 64. bariyerde ulaşılır. */
  SPEED_MAX: 720,

  // ----------------------------------------------------------------- skor
  /** Perfect eşiği: balon, gap genişliğinin bu oranı kadar merkeze yakınsa. */
  PERFECT_BAND: 0.22,
  /** Combo çarpanı eşikleri [perfect sayısı, çarpan]. */
  COMBO_TIERS: [
    [10, 5],
    [6, 3],
    [3, 2],
  ] as ReadonlyArray<readonly [number, number]>,

  // ------------------------------------------------------------- öğretici
  /** İlk bariyerin ekrana girmesi için tanınan süre (s). */
  GRACE: 1.6,
  /** Öğreticide zamanın akış hızı. */
  TUTORIAL_SPEED: 0.35,
  /** İlk oturumda ölümsüz geçilen bariyer sayısı. */
  TUTORIAL_BARRIERS: 2,

  // ---------------------------------------------------------------- görsel
  /** Kaç bariyerde bir irtifa bandı değişir. */
  BAND_EVERY: 25,
  /** Bant geçişinin üstel yaklaşma hızı (1/s) — ~3 s'de %95. */
  BAND_LERP: 1.0,
  /** Parallax katman hızları (uzak, orta, ön). */
  PARALLAX: [0.12, 0.35, 1.45] as const,
  /** Cihaz piksel oranı tavanı. 3× ekranlarda gereksiz piksel doldurulmaz. */
  DPR_MAX: 2,

  // ---------------------------------------------------------- reklam / devam
  /** Ödüllü "devam et" ancak bu kadar bariyer geçildiyse önerilir (yoksa değmez). */
  REVIVE_MIN_PASS: 5,
  /** Devam ettikten sonra dokunulmazlık süresi (s) — oyuncu toparlanır. */
  REVIVE_INVULN: 1.6,
  /** Geçiş reklamı: kaç bitmiş oyunda bir gösterilsin. */
  ADS_INTERSTITIAL_EVERY: 4,
  /** Bu kadar oyun oynanana dek hiç geçiş reklamı yok (ilk izlenim korunur). */
  ADS_MIN_GAMES: 3,
  /** İki geçiş reklamı arası en az süre (ms). */
  ADS_MIN_INTERVAL_MS: 60_000,
};

/** Sönüm oranı ζ — hissin tek özet sayısı. Ayar yaparken bunu hedefle. */
export function damping(): number {
  return T.C_TAUT / (2 * Math.sqrt(T.K_TAUT));
}

/** Salınım periyodu (s). */
export function period(): number {
  return (2 * Math.PI) / Math.sqrt(T.K_TAUT);
}

/** Geçilen bariyer sayısına göre boşluk genişliği (DB). */
export function gapWidth(passed: number): number {
  return Math.max(T.GAP_MIN, T.GAP_START - T.GAP_STEP * passed);
}

/** Geçilen bariyer sayısına göre kayma hızı (DB/s). */
export function scrollSpeed(passed: number): number {
  return Math.min(T.SPEED_START + T.SPEED_STEP * passed, T.SPEED_MAX);
}

/** Combo sayısına karşılık gelen puan çarpanı (combo yoksa 1). */
export function comboMultiplier(combo: number): number {
  for (const [need, mult] of T.COMBO_TIERS) {
    if (combo >= need) return mult;
  }
  return 1;
}
