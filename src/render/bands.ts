import { T } from "../game/tuning";

export type RGB = readonly [number, number, number];

export interface Band {
  /** Gökyüzü gradyanı: üst, orta, alt. */
  sky: readonly [RGB, RGB, RGB];
  /** Bariyer gövdesi. */
  barrier: RGB;
  /** Bariyer kenarındaki bulut pufları. */
  puff: RGB;
  /** Yıldız görünürlüğü (0–1). */
  stars: number;
}

// Bant adı burada tutulmaz — dile bağlı olduğu için i18n'dedir (`bandName`).
// Bantların sırası i18n'deki `bands` dizisiyle birebir aynı olmalıdır.

/**
 * İrtifa bantları (GDD §7.3).
 *
 * Bariyer rengi de banda bağlıdır — bu zorunludur: gökyüzü koyulaştıkça sabit
 * koyu bariyer okunamaz hale gelir. 3. banttan itibaren luminans tersine döner
 * (koyu gökyüzünde açık bariyer), kontrast her bantta ≥ 4.5:1 kalır.
 */
export const BANDS: readonly Band[] = [
  {
    sky: [
      [95, 201, 240],
      [166, 228, 247],
      [253, 231, 196],
    ],
    barrier: [30, 95, 115],
    puff: [255, 255, 255],
    stars: 0,
  },
  {
    sky: [
      [255, 154, 77],
      [247, 190, 126],
      [185, 139, 214],
    ],
    barrier: [42, 74, 107],
    puff: [255, 244, 230],
    stars: 0,
  },
  {
    sky: [
      [107, 78, 158],
      [62, 54, 114],
      [29, 35, 80],
    ],
    barrier: [196, 178, 228],
    puff: [255, 255, 255],
    stars: 0.4,
  },
  {
    sky: [
      [16, 26, 60],
      [10, 17, 40],
      [5, 7, 15],
    ],
    barrier: [159, 182, 224],
    puff: [226, 236, 255],
    stars: 1,
  },
  {
    sky: [
      [11, 42, 58],
      [30, 110, 98],
      [18, 48, 85],
    ],
    barrier: [191, 243, 216],
    puff: [240, 255, 248],
    stars: 0.8,
  },
];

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
    barrier: mixRGB(a.barrier, b.barrier, t),
    puff: mixRGB(a.puff, b.puff, t),
    stars: a.stars + (b.stars - a.stars) * t,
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
