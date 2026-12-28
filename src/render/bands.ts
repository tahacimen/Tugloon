import { T } from "../game/tuning";

export type RGB = readonly [number, number, number];

export interface Band {
  /** Gökyüzü gradyanı: üst, orta, alt. */
  sky: readonly [RGB, RGB, RGB];
  /** Gece miktarı (0–1): yıldızlar, ay ve gece bulutları. */
  stars: number;
  /** Kuzey ışığı şeritleri (0–1). */
  aurora: number;
}

// Bant adı burada tutulmaz — dile bağlı olduğu için i18n'dedir (`bandName`).
// Bantların sırası i18n'deki `bands` ve art.ts'teki `ISLANDS` ile aynı olmalıdır.

/** Beş dünya (GDD §7.3). */
export const BANDS: readonly Band[] = [
  { sky: [[22, 150, 255], [90, 209, 255], [255, 214, 240]], stars: 0, aurora: 0 },
  { sky: [[255, 96, 72], [255, 160, 66], [255, 226, 122]], stars: 0, aurora: 0 },
  { sky: [[90, 32, 201], [160, 59, 232], [255, 131, 207]], stars: 0.45, aurora: 0 },
  { sky: [[16, 31, 134], [42, 79, 214], [91, 182, 255]], stars: 1, aurora: 0 },
  { sky: [[11, 50, 122], [15, 140, 150], [150, 90, 245]], stars: 0.9, aurora: 1 },
];

/**
 * Her dünyada kullanılacak kapı renkleri (art.ts GATE_COLORS indeksleri).
 * Gökyüzüyle aynı tonda olan renk o dünyada kullanılmaz: turuncu gökte turuncu
 * kapı okunmaz.
 */
export const BAND_GATES: ReadonlyArray<readonly number[]> = [
  [0, 1, 2],
  [1, 3],
  [2, 3],
  [0, 2, 3],
  [0, 2],
];

/** Renkleri çalınmış gökyüzü. */
const FADED: readonly [RGB, RGB, RGB] = [[141, 147, 168], [169, 173, 189], [201, 198, 208]];

/** vivid: 0 = solgun, 1 = tam renkli. */
export function skyColor(band: Band, i: 0 | 1 | 2, vivid: number): string {
  return css(mixRGB(FADED[i], band.sky[i], vivid));
}

/** Geçilen bariyer sayısına karşılık gelen bant indeksi (kesirli değil). */
export function bandIndex(passed: number): number {
  return Math.min(BANDS.length - 1, Math.floor(passed / T.BAND_EVERY));
}

/** İki bant arasında yumuşak geçiş — anlık renk sıçraması olmaz. */
export function mixBands(mix: number): Band {
  const lo = Math.max(0, Math.min(BANDS.length - 1, Math.floor(mix)));
  const hi = Math.min(BANDS.length - 1, lo + 1);
  const t = mix - lo;
  const a = BANDS[lo]!;
  const b = BANDS[hi]!;

  return {
    sky: [
      mixRGB(a.sky[0], b.sky[0], t),
      mixRGB(a.sky[1], b.sky[1], t),
      mixRGB(a.sky[2], b.sky[2], t),
    ],
    stars: a.stars + (b.stars - a.stars) * t,
    aurora: a.aurora + (b.aurora - a.aurora) * t,
  };
}

export function mixRGB(a: RGB, b: RGB, t: number): RGB {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

export function css(c: RGB, alpha = 1): string {
  return alpha >= 1
    ? `rgb(${c[0]},${c[1]},${c[2]})`
    : `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
}
