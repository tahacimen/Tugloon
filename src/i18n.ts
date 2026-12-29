/**
 * Diller (TR / EN).
 *
 * Görünen TÜM metin buradadır — başka hiçbir dosyada kullanıcıya gösterilen
 * dize olmamalı. Rozet, balon ve bant adları da burada; mantık dosyaları (badges,
 * skins, bands) yalnızca kimlik ve sayı tutar, metin tutmaz.
 *
 * Bu modül saftır (DOM'a dokunmaz); world ve main güvenle import edebilir.
 */

import type { PartId } from "./game/isles";
import type { GoalKind, SceneId, Speaker } from "./game/levels";

export type Lang = "tr" | "en";

const BADGE_IDS = [
  "altin-saat", "alacakaranlik", "gece-ucusu", "aurora", "stratosfer",
  "nisanci", "keskin-nisanci", "kusursuz", "sarkac-ustasi",
  "serbest-birak", "tek-nefes", "duvar-opucugu", "sogukkanli",
  "yuz-ucus", "bin-bariyer", "maratoncu",
] as const;
type BadgeId = (typeof BADGE_IDS)[number];

const SKIN_IDS = ["mercan", "deniz", "lavanta", "altin", "aurora", "cilek", "karpuz", "fener"] as const;
type SkinId = (typeof SKIN_IDS)[number];

type PowerId = "shield" | "magnet" | "slow" | "rocket" | "giant" | "lantern";

interface Strings {
  // hikaye
  repairIsle: string;
  seeIsle: string;
  repairHint: string;
  repairShort: (n: number) => string;
  repairDone: string;
  fixedLabel: string;
  costLabel: (n: number) => string;
  partName: Record<PartId, string>;
  needIsland: (name: string) => string;
  newCostume: (name: string) => string;
  story: string;
  endless: string;
  map: string;
  next: string;
  skip: string;
  go: string;
  soon: string;
  soonText: string;
  prevWorld: string;
  nextWorld: string;
  level: (n: number) => string;
  levelLocked: string;
  goalText: Record<GoalKind, (n: number) => string>;
  heartsHint: string;
  windHint: string;
  nightHint: string;
  stormHint: string;
  levelWon: string;
  levelLost: string;
  almost: (done: number, count: number) => string;
  winText: readonly [string, string, string];
  starsLabel: (n: number) => string;
  storyStars: string;
  speakers: Record<Speaker, string>;
  scenes: Record<SceneId, readonly string[]>;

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
  repairIsle: "Adayı onar",
  seeIsle: "Adaya git",
  repairHint: "Bir parça seç, yıldızla onar.",
  repairShort: (n) => `${n} yıldız daha gerekiyor.`,
  repairDone: "Ada tamamen onarıldı!",
  fixedLabel: "onarıldı",
  costLabel: (n) => `${n} yıldız`,
  partName: { garden: "Bahçe", trees: "Ağaçlar", houses: "Ev", falls: "Şelale", mill: "Değirmen",
    square: "Meydan", stalls: "Tezgâhlar", fountain: "Çeşme", towers: "Kuleler", dome: "Kubbe",
    meadow: "Çayır", pond: "Gölet", lamps: "Fenerler", manor: "Konak",
  },
  needIsland: (name) => `${name} onarılınca`,
  newCostume: (name) => `Yeni kostüm: ${name}`,
  story: "Hikaye",
  endless: "Sonsuz",
  map: "Harita",
  next: "Sıradaki bölüm",
  skip: "Geç",
  go: "Devam",
  soon: "Yakında",
  soonText: "Bu dünya henüz hazırlanıyor.",
  prevWorld: "Önceki dünya",
  nextWorld: "Sonraki dünya",
  level: (n) => `Bölüm ${n}`,
  levelLocked: "Önce bir önceki bölümü bitir.",
  goalText: {
    drops: (n) => `${n} renk damlası topla`,
    gates: (n) => `${n} kapıdan geç`,
    perfects: (n) => `${n} kez kapının tam ortasından geç`,
    lanterns: (n) => `${n} fener topla`,
    smashes: (n) => `Dev Tugi ile ${n} kapı kır`,
  },
  nightHint: "Karanlık bölüm: her fener yolunu biraz aydınlatır.",
  stormHint: "Karanlık ve rüzgârlı: fenerleri topla, ipi Gümbür'e doğru çek.",
  windHint: "Rüzgârlı bölüm: Gümbür üfleyince ipi ona doğru çek.",
  heartsHint: "Kalan her can bir yıldız.",
  levelWon: "Bölüm tamam!",
  levelLost: "Canların bitti",
  almost: (done, count) => `Hedefin ${done}/${count} kadarını yaptın.`,
  winText: ["Bitirdin! Az çarparsan daha çok yıldız gelir.", "Çok iyi! Bir yıldız daha var.", "Kusursuz! Hiç çarpmadın."],
  starsLabel: (n) => `${n}/3 yıldız`,
  storyStars: "Hikaye yıldızı",
  speakers: { mina: "Mina", tugi: "Tugi", gumbur: "Gümbür" },
  scenes: {
    start: [
      "Bugün Gökada'nın bayramı! Tugi, hazır mısın?",
      "Bayram mı? Beni kimse çağırmadı! O zaman bütün renkler benim!",
      "Mina, her yer soluyor! Renkler damla damla dökülüyor!",
      "İpini sıkı tutuyorum Tugi. Damlaları birlikte toplayacağız!",
    ],
    shield: [
      "Şu mavi baloncuk ne?",
      "Kalkan! Onu alırsan bir çarpma canını yakmaz.",
    ],
    giant: [
      "Tugi, turuncu baloncuğu yakala. Seni kocaman yapacak!",
      "Kocaman mı? O zaman kapıları ben kırarım!",
    ],
    taunt: [
      "Hâlâ mı geliyorsunuz? Kapıları sallayayım da görün!",
      "Gümbür, neden bu kadar kızgınsın?",
      "Kızgın değilim! Sadece... boş ver. Geçemezsiniz işte!",
    ],
    gardenFixed: [
      "Bak Tugi, bahçe eskisinden de güzel oldu!",
      "Adalılar bana çilek kostümü dikmiş! Yakıştı mı?",
      "...Değirmeni ben de severdim. Yani, umurumda değil!",
    ],
    gardenEnd: [
      "Sabah Bahçesi yine rengârenk! Başardık!",
      "Hıh! Altın Çarşı'nın renkleri hâlâ bende.",
      "Mina, sesi biraz üzgün geliyordu, duydun mu?",
      "Duydum. Peşinden gidelim, belki konuşur.",
    ],
    bazaarStart: [
      "Altın Çarşı! Eskiden burada her tezgâh başka renkti.",
      "Şimdi hepsi gri! Çok da güzel oldu!",
      "Pek inanmış gibi söylemedi, değil mi Mina?",
    ],
    wind: [
      "Hâlâ mı peşimdesiniz? Bir üflersem uçarsınız! Fuuuu!",
      "Mina, beni yana itiyor!",
      "İpi Gümbür'e doğru çekeceğim, öyle dengede kalırsın.",
    ],
    bazaarTaunt: [
      "Neden geri dönmüyorsunuz? Kimse benim peşimden bu kadar gelmez!",
      "Belki de seni merak ediyoruzdur.",
      "...Üflüyorum işte! Gidin!",
    ],
    bazaarEnd: [
      "Çarşı ışıl ışıl! Bütün renkler yerine döndü!",
      "Her bayram burayı uzaktan izlerdim. Yağmur getirir diye kimse çağırmadı.",
      "Demek bu yüzden küstün...",
      "Küsmedim! Fener Vadisi'ne gidiyorum. Peşimden gelmeyin! ...Ya da gelin.",
    ],
    bazaarFixed: [
      "Çeşme akıyor, tezgâhlar açıldı! Çarşı geri geldi!",
      "Manav bana karpuz kostümü hediye etti! Nasıl olmuşum?",
      "...Bana da bir dilim ayırmışlar mıdır acaba?",
    ],
    valleyStart: [
      "Burası Fener Vadisi olmalı. Neden bu kadar karanlık?",
      "Fenerlerin ışığını da yuttum! Artık beni kimse bulamaz!",
      "Mina, burnumun ucundan ötesini göremiyorum!",
      "Birkaç fener hâlâ yanıyor. Topladıkça yolumuz aydınlanır.",
    ],
    valleyTaunt: [
      "Şey... Hâlâ orada mısınız?",
      "Buradayız! Yoksa karanlıktan korkuyor musun?",
      "Korkmuyorum! Sadece... çok uzaklaşmayın, olur mu?",
    ],
    valleyWind: [
      "Titremiyorum! Üflüyorum ben, üflüyorum!",
      "Hem rüzgâr hem karanlık. İpini sıkı tutuyorum Tugi!",
    ],
    valleyEnd: [
      "Bütün fenerler yandı! Vadi ışıl ışıl!",
      "Karanlıkta ilk kez biri beni aradı...",
      "Bizimle gel Gümbür! Bayram sensiz olmasın.",
      "Olmaz! Herkes bana kızgındır. Ben Yıldız Limanı'na gidiyorum!",
    ],
    valleyFixed: [
      "Konağın ışıkları yandı! Vadi yine sıcacık!",
      "Bana kâğıttan bir fener kostümü yaptılar! Parlıyor muyum?",
      "...Oradan bakınca güzel görünüyor. Artık o kadar karanlık değil.",
    ],
  },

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
    lantern: "Fener",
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
    cilek: "Çilek",
    karpuz: "Karpuz",
    fener: "Fener",
  },
  months: [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
  ],
  formatDate: (day, month, year) => `${day} ${month} ${year}`,
  percent: (n) => `%${n}`,
};

const EN: Strings = {
  repairIsle: "Fix the island",
  seeIsle: "Visit the island",
  repairHint: "Pick a part and fix it with stars.",
  repairShort: (n) => `You need ${n} more ${n === 1 ? "star" : "stars"}.`,
  repairDone: "The island is fully restored!",
  fixedLabel: "fixed",
  costLabel: (n) => `${n} stars`,
  partName: { garden: "Garden", trees: "Trees", houses: "House", falls: "Waterfall", mill: "Windmill",
    square: "Square", stalls: "Stalls", fountain: "Fountain", towers: "Towers", dome: "Dome",
    meadow: "Meadow", pond: "Pond", lamps: "Lanterns", manor: "Manor",
  },
  needIsland: (name) => `Restore ${name}`,
  newCostume: (name) => `New costume: ${name}`,
  story: "Story",
  endless: "Endless",
  map: "Map",
  next: "Next level",
  skip: "Skip",
  go: "Continue",
  soon: "Coming soon",
  soonText: "This world is still being built.",
  prevWorld: "Previous world",
  nextWorld: "Next world",
  level: (n) => `Level ${n}`,
  levelLocked: "Finish the previous level first.",
  goalText: {
    drops: (n) => `Collect ${n} color drops`,
    gates: (n) => `Pass ${n} gates`,
    perfects: (n) => `Pass through the exact center ${n} times`,
    lanterns: (n) => `Collect ${n} lanterns`,
    smashes: (n) => `Smash ${n} gates as Giant Tugi`,
  },
  nightHint: "Dark level: each lantern lights your way for a while.",
  stormHint: "Dark and windy: grab lanterns and pull the string toward Rumble.",
  windHint: "Windy level: when Rumble blows, pull the string toward him.",
  heartsHint: "Every heart you keep is a star.",
  levelWon: "Level complete!",
  levelLost: "Out of hearts",
  almost: (done, count) => `You got ${done} of ${count}.`,
  winText: ["You made it! Fewer bumps earn more stars.", "Great! One more star to get.", "Flawless! Not a single bump."],
  starsLabel: (n) => `${n} of 3 stars`,
  storyStars: "Story stars",
  speakers: { mina: "Mina", tugi: "Tugi", gumbur: "Rumble" },
  scenes: {
    start: [
      "Today is the Sky Isles festival! Ready, Tugi?",
      "A festival? Nobody invited me! Then all the colors are mine!",
      "Mina, everything is fading! The colors are falling as drops!",
      "I've got your string, Tugi. We'll collect them together!",
    ],
    shield: [
      "What's that blue bubble?",
      "A shield! Grab it and one bump won't hurt you.",
    ],
    giant: [
      "Tugi, catch the orange bubble. It makes you huge!",
      "Huge? Then I'll smash those gates myself!",
    ],
    taunt: [
      "Still coming? Let's see you pass when I shake the gates!",
      "Rumble, why are you so angry?",
      "I'm not angry! I'm just... never mind. You won't get past!",
    ],
    gardenFixed: [
      "Look, Tugi! The garden is even prettier than before!",
      "The islanders made me a strawberry costume! Does it suit me?",
      "...I used to like that windmill. I mean, I don't care!",
    ],
    gardenEnd: [
      "The Morning Garden is full of color again! We did it!",
      "Hmph! I still have the colors of the Golden Bazaar.",
      "Mina, he sounded a little sad. Did you hear it?",
      "I did. Let's follow him. Maybe he'll talk to us.",
    ],
    bazaarStart: [
      "The Golden Bazaar! Every stall here used to be a different color.",
      "Now they're all gray! Much nicer!",
      "He didn't sound very sure, did he, Mina?",
    ],
    wind: [
      "Still following me? One puff and you'll fly away! Whooosh!",
      "Mina, he's pushing me sideways!",
      "I'll pull the string toward Rumble. That will keep you steady.",
    ],
    bazaarTaunt: [
      "Why won't you turn back? Nobody ever follows me this far!",
      "Maybe we want to know how you are.",
      "...I'm blowing, see? Go away!",
    ],
    bazaarEnd: [
      "The bazaar is glowing! All the colors are back!",
      "I watched every festival here from far away. Nobody invites a rain cloud.",
      "So that's why you were upset...",
      "I wasn't upset! I'm off to Lantern Valley. Don't follow me! ...Or do.",
    ],
    bazaarFixed: [
      "The fountain is running and the stalls are open! The bazaar is back!",
      "The fruit seller gave me a watermelon costume! How do I look?",
      "...Do you think they saved a slice for me?",
    ],
    valleyStart: [
      "This must be Lantern Valley. Why is it so dark?",
      "I swallowed the lantern light too! Now nobody can find me!",
      "Mina, I can't see past the tip of my nose!",
      "A few lanterns are still lit. Each one we grab lights our way.",
    ],
    valleyTaunt: [
      "Um... Are you still there?",
      "We're here! Are you afraid of the dark?",
      "I am not! Just... don't go too far away, okay?",
    ],
    valleyWind: [
      "I'm not shivering! I'm blowing! Blowing!",
      "Wind and darkness together. I've got your string, Tugi!",
    ],
    valleyEnd: [
      "Every lantern is lit! The valley is glowing!",
      "Nobody ever came looking for me in the dark before...",
      "Come with us, Rumble! It's no festival without you.",
      "I can't! Everyone must be angry with me. I'm going to Star Harbor!",
    ],
    valleyFixed: [
      "The manor lights are on! The valley feels warm again!",
      "They made me a paper lantern costume! Am I glowing?",
      "...It looks nice from here. Not so dark anymore.",
    ],
  },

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
    lantern: "Lantern",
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
    cilek: "Strawberry",
    karpuz: "Watermelon",
    fener: "Lantern",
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
