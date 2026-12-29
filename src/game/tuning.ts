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
  /** Yatay hız tavanı (DB/s). Bariyer çözülebilirlik kısıtı bundan türetilir.
   *  Extreme tempoda balon akışa yetişebilsin diye yüksek tutuldu. */
  V_MAX: 1450,
  /** Balon merkezi → ip tutamacı (DB). İp preset'iyle değişir (applyRope). */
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
  /**
   * Çözülebilirlik güvenlik marjı (REFERANS yay sertliğinde, REACH_REF_K).
   * Ham V_MAX teorik sınırdır — yay gecikmesi yüzünden insan o mesafeye yetişemez.
   *
   * DİKKAT: maxDelta = reachFactor() × (SPACING/hız) × V_MAX. V_MAX veya hız
   * değişince YENİDEN KALİBRE EDİLMELİ, yoksa üretim çözülemez olur.
   */
  REACH_FACTOR: 0.30,
  /** REACH_FACTOR'ün kalibre edildiği yay sertliği (kısa ip). */
  REACH_REF_K: 40,
  /** Aynı yönde izin verilen en fazla ardışık kaydırma. */
  MAX_SAME_DIR: 3,

  // ------------------------------------------------------------------- hız
  //  EXTREME tempo: hızlı başla, ilerledikçe çok hızlan. Çözülebilirlik kısıtı
  //  V_MAX'a bağlı ve göreli olduğu için mutlak hız artışı adaleti bozmaz.
  /** Başlangıç kayma hızı (DB/s). Eski 340'a göre belirgin hızlı açılış. */
  SPEED_START: 480,
  /** Geçilen bariyer başına hızlanma (DB/s). */
  SPEED_STEP: 7,
  /** Kayma hızı tavanı (DB/s). 64. bariyerde ulaşılır (480 + 7×64 = 928). */
  SPEED_MAX: 928,

  // ----------------------------------------------------------------- skor
  /** Perfect eşiği: balon, gap genişliğinin bu oranı kadar merkeze yakınsa. */
  PERFECT_BAND: 0.22,
  /** Combo çarpanı eşikleri [perfect sayısı, çarpan]. */
  COMBO_TIERS: [
    [10, 5],
    [6, 3],
    [3, 2],
  ] as ReadonlyArray<readonly [number, number]>,

  // ------------------------------------------------------------- başlangıç
  /** İlk bariyerin ekrana girmesi için tanınan süre (s) — ilk saniye hazırlık. */
  GRACE: 1.6,

  // ------------------------------------------------- oynayan (kayan) boşluklar
  /** Bu bariyerden sonra boşluklar sağa-sola salınmaya başlar. */
  MOVE_START: 40,
  /** Salınım genliği bu bariyerde tavana ulaşır. */
  MOVE_FULL: 90,
  /** Maksimum salınım genliği (DB) — boşluk merkezinin gidip geldiği yarı-mesafe.
   *  Fazlası (>100) yüksek hızla birleşince oyunu çözülemez yapıyor. */
  MOVE_MAX_AMP: 80,
  /** Salınım açısal hızı (rad/s). Düşük = yavaş, okunabilir sağ-sol. */
  MOVE_FREQ: 0.85,

  // ---------------------------------------------------------------- görsel
  /** Kaç bariyerde bir irtifa bandı değişir. */
  BAND_EVERY: 25,
  /** Bant geçişinin üstel yaklaşma hızı (1/s) — ~3 s'de %95. */
  BAND_LERP: 1.0,
  /** Parallax katman hızları (uzak, orta, ön). */
  PARALLAX: [0.12, 0.35, 1.45] as const,
  /** Cihaz piksel oranı tavanı. 3× ekranlarda gereksiz piksel doldurulmaz. */
  DPR_MAX: 2,

  // --------------------------------------------------------------- hikaye
  /** Can kaybından sonra dokunulmazlık (s). */
  HURT_INVULN: 1.6,
  /** Bölüm kazanılınca Tugi'nin yükselişi (s) — sonuç kartı bundan sonra gelir. */
  WIN_TIME: 1.5,

  // ----------------------------------------------------------- rüzgâr (hikaye)
  /** İlk uyarıya kadar, uyarı, esinti ve iki esinti arası süreler (s). */
  WIND_FIRST: 2.5,
  WIND_WARN: 1,
  WIND_BLOW: 2.6,
  WIND_CALM_MIN: 1.8,
  WIND_CALM_MAX: 3,
  /** İp bırakılmışken rüzgârın etkisi (tutarkene oranı). */
  WIND_FREE: 0.3,

  // ------------------------------------------------------------- gece (hikaye)
  /** Fener ışığının dikey yarıçapı (DB) — balondan ekranın tepesine kadar. */
  LIGHT_FULL: 1300,
  /** Aydınlık elipsin en/boy oranı. */
  LIGHT_WIDE: 1.55,
  /** Yarıçapın bu oranına kadar her şey rahat okunur. */
  LIGHT_CLEAR: 0.9,
  /** Işığın büyüme ve sönme hızı (1/s). */
  LIGHT_UP: 6,
  LIGHT_DOWN: 0.9,
  /** Fener kaç saniye tam ışık verir. */
  LANTERN_TIME: 3,

  // --------------------------------------------------- şimşek ve kuşlar (hikaye)
  /** Uyarıdan çakmaya kadar süre ve çakmanın tehlikeli kaldığı süre (s). */
  BOLT_WARN: 1.1,
  BOLT_TIME: 0.2,
  /** Sütunun yarı genişliği ve düz yoldan uzaklığı (DB). */
  BOLT_HALF: 100,
  BOLT_OFF_MIN: 70,
  BOLT_OFF_MAX: 130,
  /** Kuşun çarpışma yarıçapı, düz yoldan uzaklığı ve yatay eğimi. */
  BIRD_R: 34,
  BIRD_OFF_MIN: 60,
  BIRD_OFF_MAX: 115,
  BIRD_SLOPE: 0.45,

  // -------------------------------------------------------- damlalar ve güçler
  /** Balonun ÇİZİLEN yarıçapı (DB). Çarpışma HIT_R'dir; fark affedicilik payıdır. */
  VISUAL_R: 58,
  /** Damla toplama mesafesi (DB), balon merkezinden. */
  REACH: 96,
  /** Damlanın puanı; altın damlanın puanı ve kaç damla sayıldığı. */
  DROP_POINTS: 2,
  GOLD_POINTS: 10,
  GOLD_DROPS: 3,
  /** Altın damla kaç kapıda bir çıkar ve düz yoldan ne kadar yanda durur (DB). */
  GOLD_EVERY: 3,
  GOLD_OFF_MIN: 110,
  GOLD_OFF_MAX: 165,
  /** Zorluk 1 iken altının fazladan uzaklığı (DB). */
  GOLD_OFF_HARD: 60,
  /** Şimşek/kuş varsa altının ve sıradan damlanın ondan uzaklığı (DB). */
  GOLD_CLEAR: 240,
  DROP_CLEAR: 190,
  /** Kıvrılan dizinin düz yoldan sapması (DB): zorluk 0 → 1. */
  CURVE_MIN: 115,
  CURVE_MAX: 185,
  /** Kapı kenarındaki damlanın direğe uzaklığı (DB). */
  RIM_CLEAR: 66,
  /** Sonsuz modda zorluk bu kapıda başlar, bu kapıda en yükseğe çıkar. */
  HARD_FROM: 4,
  HARD_FULL: 45,
  /** İlk güç kaçıncı kapıdan önce çıkar, sonra kaç kapıda bir (en az / en çok). */
  POWER_FIRST: 4,
  POWER_EVERY_MIN: 8,
  POWER_EVERY_MAX: 12,
  /** Güç süreleri (s). Kalkan süresizdir, bir çarpmada biter. */
  GIANT_TIME: 5,
  MAGNET_TIME: 8,
  SLOW_TIME: 5,
  /** Kum saatinde dünya hızı çarpanı; balonun kendi hızı değişmez. */
  SLOW_FACTOR: 0.6,
  /** Roket kaç kapı kırar ve dünyayı kaç kat hızlandırır. */
  ROCKET_GATES: 3,
  ROCKET_FACTOR: 2.2,
  /** Dev Tugi'nin boy çarpanı. */
  GIANT_SIZE: 2.3,
  /** Mıknatıs menzili (DB). */
  MAGNET_R: 420,
  /** Güç bitince ya da kalkan kırılınca tanınan dokunulmazlık (s). */
  POWER_GRACE: 1,
  /** Yeni dünyaya solgun girilir; bu kadar damla renkleri tamamen geri getirir. */
  VIVID_MIN: 0.45,
  VIVID_DROPS: 32,
  /** Renkler tamamlanınca verilen puan. */
  VIVID_BONUS: 5,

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

// ---------------------------------------------------------------------- ip

export type RopeMode = "short" | "medium" | "long";

/**
 * İp uzunluğu preset'leri. Oyuncu başlangıçta seçer.
 *
 * İp yalnızca görsel değil hissi de değiştirir: kısa ip = yüksek yay sertliği
 * (K), balon parmağa çabuk yetişir, az sallanır → kolay kontrol. Uzun ip =
 * düşük K, daha yavaş ve daha çok sallanan sarkaç → zor ama daha "salland ırıcı".
 * Sönüm oranı ζ her preset'te 0.57 tutulur (C, √K ile ölçeklenir) — karakter aynı.
 */
/**
 * Uzunluk ve yay sertliği ters orantılı (gerçek sarkaçta ω = √(g/L)):
 * uzun ip → düşük K → yavaş, geniş salınım → belirgin şekilde zor.
 *
 * Üst sınır ekrandan gelir: tutamaç balonun ROPE_LEN altında ve balon ekranın
 * %66'sında (≈1267 DB). 520 DB'de tutamaç ≈1787 DB, dünya ≈1920 DB — sığıyor.
 */
export const ROPE_PRESETS: Record<RopeMode, { rope: number; k: number }> = {
  short: { rope: 260, k: 40 },
  medium: { rope: 380, k: 28 },
  // k=20 çözülebilirlik testinde 5/6 kaldı; 23 hem geçiyor hem hâlâ en zor mod.
  long: { rope: 520, k: 23 },
};

const ROPE_ZETA = 0.57;

/** Seçili ipi etkin fiziğe uygular (T.ROPE_LEN / K_TAUT / C_TAUT değişir). */
export function applyRope(mode: RopeMode): void {
  const p = ROPE_PRESETS[mode] ?? ROPE_PRESETS.medium;
  T.ROPE_LEN = p.rope;
  T.K_TAUT = p.k;
  T.C_TAUT = ROPE_ZETA * 2 * Math.sqrt(p.k);
}

/**
 * Etkin erişim katsayısı — seçili ipe göre ölçeklenir.
 *
 * Uzun ip = düşük K = yavaş yay: balon aynı sürede daha az mesafe kat eder.
 * Sabit bir katsayı kullanılırsa uzun ip ile üretilen diziler ULAŞILAMAZ olur
 * (test bunu 0/6 olarak yakaladı). Yayın doğal frekansı ω=√K ile ölçeklenir.
 */
export function reachFactor(): number {
  // Üs deneysel: √K (üs 0.5) yetersiz kaldı (uzun ip 0/6), doğrusal ölçekleme
  // gerekti. Değeri değiştirirsen sim.ts'teki "ip … çözülebilir" testini koş.
  return T.REACH_FACTOR * (T.K_TAUT / T.REACH_REF_K);
}

/**
 * Geçilen bariyer sayısına göre boşluk salınım genliği (DB). 0 = sabit.
 *
 * Genlik ipe göre de ölçeklenir: salınan bir hedefi takip etmek doğrudan yay
 * hızına bağlıdır ve yumuşak yay (uzun ip) faz gecikmesi yüzünden yetişemez.
 * Sabit genlik uzun ipte oyunu çözülemez yapıyordu (test 0/6 yakaladı).
 */
export function moveAmp(passed: number): number {
  if (passed < T.MOVE_START) return 0;
  const t = Math.min(1, (passed - T.MOVE_START) / (T.MOVE_FULL - T.MOVE_START));
  const ropeScale = Math.min(1, T.K_TAUT / T.REACH_REF_K);
  return T.MOVE_MAX_AMP * t * ropeScale;
}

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

/** Damla yerleşiminin zorluğu (0–1), sonsuz mod: kaçıncı kapı olduğuna göre. */
export function dropHardness(gate: number): number {
  return Math.max(0, Math.min(1, (gate - T.HARD_FROM) / (T.HARD_FULL - T.HARD_FROM)));
}

/** Combo sayısına karşılık gelen puan çarpanı (combo yoksa 1). */
export function comboMultiplier(combo: number): number {
  for (const [need, mult] of T.COMBO_TIERS) {
    if (combo >= need) return mult;
  }
  return 1;
}

/** Bir koşunun temposu. Sonsuz mod ve her hikaye bölümü kendi temposunu verir. */
export interface Pace {
  speed(passed: number): number;
  gap(passed: number): number;
  /** Boşluğun salınım genliği (DB). */
  amp(passed: number): number;
  /** Ardışık iki boşluk arası en çok yatay mesafe (DB). */
  swing: number;
}

export const ENDLESS: Pace = {
  speed: scrollSpeed,
  gap: gapWidth,
  amp: moveAmp,
  swing: Infinity,
};
