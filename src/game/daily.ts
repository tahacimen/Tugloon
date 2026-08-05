/**
 * Günün Koşusu — her gün herkese aynı bariyer dizisi.
 *
 * Tohumlanabilir PRNG ilk günden mimaride olduğu için bu neredeyse bedava:
 * tohumu tarihten üretmek yeterli, sunucu gerekmiyor. Sınırsız deneme,
 * günün en iyi skoru kaydedilir.
 */

/** Yerel tarihe göre gün kimliği (YYYY-MM-DD). UTC değil — oyuncu kendi gününü yaşar. */
export function dayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Gün kimliğinden deterministik tohum. Aynı gün → aynı dizi. */
export function dailySeed(key: string = dayKey()): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Sonsuz mod için her koşuda farklı tohum. */
export function randomSeed(): number {
  return (Math.random() * 0xffffffff) >>> 0;
}

// Tarih biçimlendirme dile bağlı olduğu için i18n'dedir (`formatDay`).
