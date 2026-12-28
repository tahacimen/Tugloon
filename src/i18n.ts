/**
 * Diller (TR / EN).
 *
 * Görünen TÜM metin buradadır — başka hiçbir dosyada kullanıcıya gösterilen
 * dize olmamalı. Rozet, balon ve bant adları da burada; mantık dosyaları (badges,
 * skins, bands) yalnızca kimlik ve sayı tutar, metin tutmaz.
 *
 * Bu modül saftır (DOM'a dokunmaz); world ve main güvenle import edebilir.
 */

export type Lang = "tr" | "en";

const BADGE_IDS = [
  "altin-saat", "alacakaranlik", "gece-ucusu", "aurora", "stratosfer",
  "nisanci", "keskin-nisanci", "kusursuz", "sarkac-ustasi",
  "serbest-birak", "tek-nefes", "duvar-opucugu", "sogukkanli",
  "yuz-ucus", "bin-bariyer", "maratoncu",
] as const;
type BadgeId = (typeof BADGE_IDS)[number];

const SKIN_IDS = ["mercan", "deniz", "lavanta", "altin", "aurora"] as const;
type SkinId = (typeof SKIN_IDS)[number];

type PowerId = "shield" | "magnet" | "slow" | "rocket" | "giant";

interface Strings {
  // menü / butonlar
  play: string;
  retry: string;
  daily: string;
  badges: string;
  stats: string;
  menu: string;
  resume: string;
  back: string;
  sound: string;
  vibration: string;
  language: string;
  shake: string;
  on: string;
  off: string;
  settings: string;
  privacy: string;

  // ip uzunluğu
  ropeLabel: string;
  ropeShort: string;
  ropeMedium: string;
  ropeLong: string;

  // başlıklar / durumlar
  paused: string;
  newRecord: string;
  gameOver: string;
  hitWall: string;
  hitBarrier: string;
  taglineFirst: string;
  taglineReturn: string;

  // istatistik etiketleri
  record: string;
  bestCombo: string;
  badge: string;
  score: string;
  today: string;
  combo: string;
  balloons: string;
  statistics: string;
  totalGames: string;
  totalBarriers: string;
  recordScore: string;
  longestCombo: string;
  perfectRate: string;
  highestSky: string;

  // rozet / balon durumu
  open: string;
  needBadges: (n: number) => string;
  badgeToast: string;

  // ödüllü "devam et"
  reviveButton: string;
  adNotReady: string;
  adNotCompleted: string;

  // HUD (canvas)
  hold: string;
  drag: string;
  dailyRun: string;
  /** 3 / 6 / 10 combo. */
  cheers: readonly [string, string, string];
  colorsBack: string;
  totalDrops: string;
  powerName: Record<PowerId, string>;

  // gruplar, bantlar, rozetler, balonlar, aylar
  groups: Record<"irtifa" | "ustalik" | "cesaret" | "yolculuk", string>;
  bands: readonly string[];
  badgeName: Record<BadgeId, string>;
  badgeHint: Record<BadgeId, string>;
  skinName: Record<SkinId, string>;
  months: readonly string[];
  /** "22 Temmuz 2026" / "July 22, 2026" */
  formatDate: (day: number, monthName: string, year: number) => string;
  /** "%20" (TR) / "20%" (EN) */
  percent: (n: number) => string;
}

const TR: Strings = {
  play: "Oyna",
  retry: "Tekrar dene",
  daily: "Günün Koşusu",
  badges: "Rozetler",
  stats: "İstatistik",
  menu: "Menü",
  resume: "Devam et",
  back: "Geri",
  sound: "Ses",
  vibration: "Titreşim",
  language: "Dil",
  shake: "Ekran sarsıntısı",
  on: "Açık",
  off: "Kapalı",
  settings: "Ayarlar",
  privacy: "Gizlilik",

  ropeLabel: "İp uzunluğu",
  ropeShort: "Kısa",
  ropeMedium: "Orta",
  ropeLong: "Uzun",

  paused: "Duraklatıldı",
  newRecord: "Yeni rekor!",
  gameOver: "Bitti",
  hitWall: "Duvara çarptın.",
  hitBarrier: "Bariyere çarptın.",
  taglineFirst: "Gümbür renkleri yuttu! Tugi'yi ipinden çek, damlaları topla.",
  taglineReturn: "İpi çek, damlaları topla, renkleri geri getir.",

  record: "Rekor",
  bestCombo: "En iyi combo",
  badge: "Rozet",
  score: "Skor",
  today: "Bugün",
  combo: "Combo",
  balloons: "Balonlar",
  statistics: "İstatistikler",
  totalGames: "Toplam oyun",
  totalBarriers: "Toplam bariyer",
  recordScore: "Rekor skor",
  longestCombo: "En uzun combo",
  perfectRate: "Perfect oranı",
  highestSky: "En yüksek gökyüzü",

  open: "AÇIK",
  needBadges: (n) => `${n} ROZET`,
  badgeToast: "rozet",

  reviveButton: "Reklam izle, devam et",
  adNotReady: "Reklam şu an hazır değil. Biraz sonra tekrar dene.",
  adNotCompleted: "Devam etmek için reklamı tamamlamalısın.",

  hold: "Basılı tut",
  drag: "Sürükle",
  dailyRun: "Günün Koşusu",
  cheers: ["Süper!", "Harika!", "Efsane!"],
  colorsBack: "Renkler döndü!",
  totalDrops: "Toplanan damla",
  powerName: {
    shield: "Kalkan!",
    magnet: "Mıknatıs!",
    slow: "Kum saati!",
    rocket: "Roket!",
    giant: "Dev Tugi!",
  },

  groups: {
    irtifa: "İrtifa",
    ustalik: "Ustalık",
    cesaret: "Cesaret",
    yolculuk: "Yolculuk",
  },
  bands: ["Sabah Bahçesi", "Altın Çarşı", "Fener Vadisi", "Yıldız Limanı", "Aurora Sarayı"],
  badgeName: {
    "altin-saat": "Altın Saat",
    alacakaranlik: "Alacakaranlık",
    "gece-ucusu": "Gece Uçuşu",
    aurora: "Aurora",
    stratosfer: "Stratosfer",
    nisanci: "Nişancı",
    "keskin-nisanci": "Keskin Nişancı",
    kusursuz: "Kusursuz",
    "sarkac-ustasi": "Sarkaç Ustası",
    "serbest-birak": "Serbest Bırak",
    "tek-nefes": "Tek Nefes",
    "duvar-opucugu": "Duvar Öpücüğü",
    sogukkanli: "Soğukkanlı",
    "yuz-ucus": "Yüz Uçuş",
    "bin-bariyer": "Bin Bariyer",
    maratoncu: "Maratoncu",
  },
  badgeHint: {
    "altin-saat": "Tek oyunda 25 bariyer geç",
    alacakaranlik: "Tek oyunda 50 bariyer geç",
    "gece-ucusu": "Tek oyunda 75 bariyer geç",
    aurora: "Tek oyunda 100 bariyer geç",
    stratosfer: "Tek oyunda 150 bariyer geç",
    nisanci: "Üst üste 3 perfect",
    "keskin-nisanci": "Üst üste 10 perfect (×5 çarpan)",
    kusursuz: "Üst üste 20 perfect",
    "sarkac-ustasi": "Savrulurken, tam hızdayken merkezden geç",
    "serbest-birak": "Parmağın ekranda değilken bir bariyer geç",
    "tek-nefes": "Parmağını hiç kaldırmadan 25 bariyer geç",
    "duvar-opucugu": "Duvara bir balon boyundan yakın sokul ve kurtul",
    sogukkanli: "En dar boşlukta 3 ardışık perfect",
    "yuz-ucus": "Toplam 100 oyun oyna",
    "bin-bariyer": "Toplam 1000 bariyer geç",
    maratoncu: "Tek oyunda 200 bariyer geç",
  },
  skinName: {
    mercan: "Mercan",
    deniz: "Deniz",
    lavanta: "Lavanta",
    altin: "Altın",
    aurora: "Aurora",
  },
  months: [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
  ],
  formatDate: (day, month, year) => `${day} ${month} ${year}`,
  percent: (n) => `%${n}`,
};

const EN: Strings = {
  play: "Play",
  retry: "Retry",
  daily: "Daily Run",
  badges: "Badges",
  stats: "Stats",
  menu: "Menu",
  resume: "Resume",
  back: "Back",
  sound: "Sound",
  vibration: "Vibration",
  language: "Language",
  shake: "Screen shake",
  on: "On",
  off: "Off",
  settings: "Settings",
  privacy: "Privacy",

  ropeLabel: "Rope length",
  ropeShort: "Short",
  ropeMedium: "Medium",
  ropeLong: "Long",

  paused: "Paused",
  newRecord: "New record!",
  gameOver: "Game over",
  hitWall: "You hit the wall.",
  hitBarrier: "You hit a barrier.",
  taglineFirst: "Rumble swallowed the colors! Pull Tugi by the string and collect the drops.",
  taglineReturn: "Pull the string, grab the drops, bring the colors back.",

  record: "Best",
  bestCombo: "Best combo",
  badge: "Badges",
  score: "Score",
  today: "Today",
  combo: "Combo",
  balloons: "Balloons",
  statistics: "Statistics",
  totalGames: "Total games",
  totalBarriers: "Total barriers",
  recordScore: "Record score",
  longestCombo: "Longest combo",
  perfectRate: "Perfect rate",
  highestSky: "Highest sky",

  open: "OPEN",
  needBadges: (n) => `${n} BADGES`,
  badgeToast: "badge",

  reviveButton: "Watch ad, continue",
  adNotReady: "The ad is not ready yet. Please try again shortly.",
  adNotCompleted: "Complete the ad to continue.",

  hold: "Hold",
  drag: "Drag",
  dailyRun: "Daily Run",
  cheers: ["Super!", "Amazing!", "Legendary!"],
  colorsBack: "Colors are back!",
  totalDrops: "Drops collected",
  powerName: {
    shield: "Shield!",
    magnet: "Magnet!",
    slow: "Hourglass!",
    rocket: "Rocket!",
    giant: "Giant Tugi!",
  },

  groups: {
    irtifa: "Altitude",
    ustalik: "Mastery",
    cesaret: "Courage",
    yolculuk: "Journey",
  },
  bands: ["Morning Garden", "Golden Bazaar", "Lantern Valley", "Star Harbor", "Aurora Palace"],
  badgeName: {
    "altin-saat": "Golden Hour",
    alacakaranlik: "Twilight",
    "gece-ucusu": "Night Flight",
    aurora: "Aurora",
    stratosfer: "Stratosphere",
    nisanci: "Marksman",
    "keskin-nisanci": "Sharpshooter",
    kusursuz: "Flawless",
    "sarkac-ustasi": "Pendulum Master",
    "serbest-birak": "Let Go",
    "tek-nefes": "One Breath",
    "duvar-opucugu": "Wall Kiss",
    sogukkanli: "Cool Head",
    "yuz-ucus": "Hundred Flights",
    "bin-bariyer": "Thousand Barriers",
    maratoncu: "Marathoner",
  },
  badgeHint: {
    "altin-saat": "Pass 25 barriers in one game",
    alacakaranlik: "Pass 50 barriers in one game",
    "gece-ucusu": "Pass 75 barriers in one game",
    aurora: "Pass 100 barriers in one game",
    stratosfer: "Pass 150 barriers in one game",
    nisanci: "3 perfects in a row",
    "keskin-nisanci": "10 perfects in a row (×5 multiplier)",
    kusursuz: "20 perfects in a row",
    "sarkac-ustasi": "Pass through the center at full speed while swinging",
    "serbest-birak": "Pass a barrier with your finger off the screen",
    "tek-nefes": "Pass 25 barriers without lifting your finger",
    "duvar-opucugu": "Graze the wall within a balloon's width and survive",
    sogukkanli: "3 perfects in a row through the narrowest gap",
    "yuz-ucus": "Play 100 games total",
    "bin-bariyer": "Pass 1000 barriers total",
    maratoncu: "Pass 200 barriers in one game",
  },
  skinName: {
    mercan: "Coral",
    deniz: "Sea",
    lavanta: "Lavender",
    altin: "Gold",
    aurora: "Aurora",
  },
  months: [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ],
  formatDate: (day, month, year) => `${month} ${day}, ${year}`,
  percent: (n) => `${n}%`,
};

const DICT: Record<Lang, Strings> = { tr: TR, en: EN };

let current: Lang = detectLang();
const listeners: Array<() => void> = [];

/** Cihaz diline göre varsayılan. Türkçe değilse İngilizce. */
export function detectLang(): Lang {
  const nav = typeof navigator !== "undefined" ? navigator.language : "";
  return (nav || "").toLowerCase().startsWith("tr") ? "tr" : "en";
}

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  if (lang === current) return;
  current = lang;
  for (const fn of listeners) fn();
}

export function onLangChange(fn: () => void): void {
  listeners.push(fn);
}

/** Geçerli dilin dize tablosu. */
export function t(): Strings {
  return DICT[current];
}

export function bandName(index: number): string {
  const b = DICT[current].bands;
  return b[Math.max(0, Math.min(b.length - 1, index))]!;
}

// Kimlikler mantık dosyalarında `string` olduğu için erişimciler string alır ve
// bulunamazsa kimliğe düşer. Sözlükler ise güçlü tipli kalır: eksik bir dil
// anahtarı derleme zamanında yakalanır.
export function badgeName(id: string): string {
  return (DICT[current].badgeName as Record<string, string>)[id] ?? id;
}

export function badgeHint(id: string): string {
  return (DICT[current].badgeHint as Record<string, string>)[id] ?? "";
}

export function powerName(id: PowerId): string {
  return DICT[current].powerName[id];
}

export function skinName(id: string): string {
  return (DICT[current].skinName as Record<string, string>)[id] ?? id;
}

/** "22 Temmuz 2026" / "July 22, 2026" — gün anahtarından (YYYY-MM-DD). */
export function formatDay(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const s = DICT[current];
  const month = s.months[(m ?? 1) - 1] ?? String(m);
  return s.formatDate(d ?? 1, month, y ?? 0);
}
