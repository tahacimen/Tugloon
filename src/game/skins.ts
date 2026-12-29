/**
 * Balon görünümleri. Hepsi prosedürel gradyan — tek bir görsel dosyası yok,
 * paket boyutu değişmez.
 *
 * Açılış rozet sayısına bağlı: dükkân, para birimi, enerji yok. Rozet zaten
 * bir başarı ölçüsü; üstüne ekonomi kurmak katman ekler, derinlik eklemez.
 */
export interface Skin {
  id: string;
  /** Açılması için gereken rozet sayısı. Görünen ad i18n'de (`skinName`, kimliğe göre). */
  need: number;
  /** Radyal gradyan durakları: iç, orta, dış. */
  inner: string;
  mid: string;
  outer: string;
  /** Düğüm ve spekülar nokta. */
  knot: string;
  gloss: string;
  /** Üstüne çizilen kostüm. */
  decor?: "strawberry" | "melon" | "lantern" | "captain" | "crown" | "bee" | "panda" | "rainbow";
  /** Rozet yerine bu dünyanın adası onarılınca açılır. */
  island?: number;
  /** Rozet yerine bu kadar günlük sandıkla açılır (artan sırada). */
  chests?: number;
}

export const SKINS: readonly Skin[] = [
  {
    id: "mercan",
    need: 0,
    inner: "#FF8FA3",
    mid: "#FF5A76",
    outer: "#D8304F",
    knot: "#D8304F",
    gloss: "rgba(255,209,218,.78)",
  },
  {
    id: "deniz",
    need: 4,
    inner: "#7FF0DC",
    mid: "#2ED9C3",
    outer: "#12897C",
    knot: "#12897C",
    gloss: "rgba(210,255,248,.78)",
  },
  {
    id: "lavanta",
    need: 8,
    inner: "#D3B8FF",
    mid: "#A67CE8",
    outer: "#6A3FB0",
    knot: "#6A3FB0",
    gloss: "rgba(240,228,255,.78)",
  },
  {
    id: "altin",
    need: 12,
    inner: "#FFF0B8",
    mid: "#FFC93C",
    outer: "#B67F05",
    knot: "#B67F05",
    gloss: "rgba(255,250,220,.85)",
  },
  {
    id: "aurora",
    need: 16,
    inner: "#BFF3D8",
    mid: "#4FD1A5",
    outer: "#6B7BE0",
    knot: "#5A4BB8",
    gloss: "rgba(235,255,246,.8)",
  },
  {
    id: "cilek",
    need: 0,
    inner: "#FF8D7D",
    mid: "#FF2B3A",
    outer: "#B80328",
    knot: "#B80328",
    gloss: "rgba(255,225,220,.85)",
    decor: "strawberry",
    island: 0,
  },
  {
    id: "karpuz",
    need: 0,
    inner: "#8CF070",
    mid: "#35C455",
    outer: "#0B7A3A",
    knot: "#0B7A3A",
    gloss: "rgba(235,255,225,.85)",
    decor: "melon",
    island: 1,
  },
  {
    id: "fener",
    need: 0,
    inner: "#FFF6B0",
    mid: "#FFA62E",
    outer: "#E5461C",
    knot: "#B3122E",
    gloss: "rgba(255,250,215,.85)",
    decor: "lantern",
    island: 2,
  },
  {
    id: "kaptan",
    need: 0,
    inner: "#8FC2FF",
    mid: "#2F6BEB",
    outer: "#12308F",
    knot: "#12308F",
    gloss: "rgba(225,240,255,.8)",
    decor: "captain",
    island: 3,
  },
  {
    id: "kral",
    need: 0,
    inner: "#FFD9FB",
    mid: "#C56BFF",
    outer: "#6A1FD0",
    knot: "#6A1FD0",
    gloss: "rgba(255,240,255,.85)",
    decor: "crown",
    island: 4,
  },
  {
    id: "ari",
    need: 0,
    inner: "#FFF3A0",
    mid: "#FFC91F",
    outer: "#E08A00",
    knot: "#3A1E0A",
    gloss: "rgba(255,252,225,.85)",
    decor: "bee",
    chests: 3,
  },
  {
    id: "panda",
    need: 0,
    inner: "#FFFFFF",
    mid: "#F1F3FA",
    outer: "#B9C0D6",
    knot: "#2A2438",
    gloss: "rgba(255,255,255,.9)",
    decor: "panda",
    chests: 8,
  },
  {
    id: "gokkusagi",
    need: 0,
    inner: "#FFFFFF",
    mid: "#FFE3F2",
    outer: "#E58AD0",
    knot: "#7A3FE0",
    gloss: "rgba(255,255,255,.85)",
    decor: "rainbow",
    chests: 15,
  },
];

export const DEFAULT_SKIN = SKINS[0]!;

export function skinById(id: string): Skin {
  return SKINS.find((s) => s.id === id) ?? DEFAULT_SKIN;
}

export function isUnlocked(
  skin: Skin,
  badgeCount: number,
  isleDone: (world: number) => boolean = () => false,
  chests = 0,
): boolean {
  if (skin.chests !== undefined) return chests >= skin.chests;
  if (skin.island !== undefined) return isleDone(skin.island);
  return badgeCount >= skin.need;
}
