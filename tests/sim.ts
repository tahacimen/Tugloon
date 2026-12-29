/**
 * Başsız oynanış simülasyonu — GDD §12 doğrulama listesinin çalıştırılabilir hali.
 *
 * Render ve DOM olmadan, gerçek fizik/üretim/çarpışma modülleriyle koşar.
 * `npm test` ile çalışır.
 */
import { createRng } from "../src/core/rng";
import {
  BADGES,
  FAST_PERFECT_SPEED,
  NEAR_WALL_DIST,
  createRunTrack,
  createStats,
  evaluateBadges,
  resetRunTrack,
} from "../src/game/badges";
import { createBalloon, hitsWall, resetBalloon, stepBalloon, wallGap } from "../src/game/balloon";
import { World } from "../src/game/world";
import { dailySeed, dayKey } from "../src/game/daily";
import { SKINS, isUnlocked } from "../src/game/skins";
import {
  type Lang,
  badgeHint,
  badgeName,
  bandName,
  formatDay,
  getLang,
  setLang,
  skinName,
  t,
} from "../src/i18n";
import { BANDS } from "../src/render/bands";
import { BarrierField } from "../src/game/barriers";
import {
  HEARTS,
  LEVELS,
  LEVELS_PER_WORLD,
  OPEN_WORLDS,
  type Level,
  SCENES,
  createStory,
  currentLevel,
  levelOpen,
  readStory,
  recordStars,
  sceneFor,
} from "../src/game/levels";
import { chestProgress, chestReady, createChest, openChest, readChest } from "../src/game/chest";
import { HazardField, hazardReach } from "../src/game/hazards";
import { Night } from "../src/game/night";
import { Wind } from "../src/game/wind";
import { REPAIRS, canRepairAny, isFixed, isleDone, repair, starBalance } from "../src/game/isles";
import { ISLE_PARTS } from "../src/render/art";
import { type Item, ItemField, POWERS } from "../src/game/items";
import { balloonHitsBarrier } from "../src/game/collision";
import { createScore, registerDrop, registerPass, resetScore } from "../src/game/scoring";
import {
  T,
  WORLD_W,
  applyRope,
  comboMultiplier,
  damping,
  gapWidth,
  period,
  reachFactor,
  scrollSpeed,
} from "../src/game/tuning";

// --------------------------------------------------------------- test kabuğu

let passed = 0;
const failures: string[] = [];

function check(name: string, ok: boolean, detail = ""): void {
  if (ok) {
    passed++;
    console.log(`  ok   ${name}${detail ? `  ${detail}` : ""}`);
  } else {
    failures.push(name);
    console.log(`  FAIL ${name}${detail ? `  ${detail}` : ""}`);
  }
}

function section(title: string): void {
  console.log(`\n${title}`);
}

const WORLD_H = WORLD_W * (812 / 375); // iPhone X oranı
const BALLOON_Y = WORLD_H * T.BALLOON_Y;

// ------------------------------------------------------------- 1. his sayıları

section("1. Ayar tutarlılığı");
{
  const z = damping();
  check("zeta hedef aralıkta (0.48–0.72)", z > 0.48 && z < 0.72, `ζ=${z.toFixed(3)}`);
  check("salınım periyodu makul (0.8–1.4 s)", period() > 0.8 && period() < 1.4, `${period().toFixed(2)} s`);
  check("çarpışma yarıçapı görselden küçük", T.HIT_R < T.BALLOON_R, `${T.HIT_R} < ${T.BALLOON_R}`);
  check("min boşluk balon çapından geniş", T.GAP_MIN > T.BALLOON_R * 2, `${T.GAP_MIN} > ${T.BALLOON_R * 2}`);
  check(
    "combo çarpanları artan",
    comboMultiplier(2) === 1 && comboMultiplier(3) === 2 && comboMultiplier(6) === 3 && comboMultiplier(10) === 5,
  );
}

// --------------------------------------------------- 2. fizik sayısal kararlılık

section("2. Fizik kararlılığı");
{
  const b = createBalloon();
  const rng = createRng(1234);
  let maxV = 0;
  let finite = true;

  // 60 saniye, rastgele ve ani parmak hareketleriyle.
  let handle = WORLD_W / 2;
  for (let i = 0; i < 60 * 120; i++) {
    if (i % 24 === 0) handle = rng.range(0, WORLD_W);
    stepBalloon(b, handle, i % 300 < 260, T.FIXED_DT);
    maxV = Math.max(maxV, Math.abs(b.vx));
    if (!Number.isFinite(b.x) || !Number.isFinite(b.vx)) finite = false;
  }

  check("60 s boyunca sayısal olarak sonlu", finite);
  check("hız tavanı hiç aşılmadı", maxV <= T.V_MAX + 1e-6, `max|vx|=${maxV.toFixed(1)}`);
}

// GDD §4.3: düşük FPS'te fizik aynı kalmalı. Accumulator ile aynı toplam süreyi
// farklı kare sürelerinde tüketip sonucu karşılaştırıyoruz.
{
  const simulate = (frameTime: number): number => {
    const b = createBalloon();
    let acc = 0;
    const total = 4; // saniye
    const frames = Math.round(total / frameTime);
    for (let f = 0; f < frames; f++) {
      acc += Math.min(frameTime, T.MAX_FRAME);
      while (acc >= T.FIXED_DT) {
        stepBalloon(b, WORLD_W * 0.8, true, T.FIXED_DT);
        acc -= T.FIXED_DT;
      }
    }
    return b.x;
  };

  const at60 = simulate(1 / 60);
  const at30 = simulate(1 / 30);
  const at144 = simulate(1 / 144);
  const spread = Math.max(at60, at30, at144) - Math.min(at60, at30, at144);

  check(
    "30/60/144 FPS aynı fizik sonucunu veriyor",
    spread < 1,
    `yayılım=${spread.toFixed(4)} DB`,
  );
}

// -------------------------------------------------- 3. üretim çözülebilirliği

section("3. Bariyer üretimi");
{
  const rng = createRng(99);
  const field = new BarrierField(rng);
  field.reset(WORLD_H);

  let violations = 0;
  let outOfBounds = 0;
  let maxRun = 0;
  let run = 0;
  let lastDir = 0;
  let generated = 0;

  // Kayan boşluklarla anlık gapCenter gezdiği için çözülebilirlik SABİT merkeze
  // (baseCenter) bakılarak kontrol edilir. Nesne kimliğiyle yeni bariyer yakalanır.
  let topRef = field.list[field.list.length - 1];
  let prevCenter = field.list[0]?.baseCenter ?? WORLD_W / 2;
  const score = createScore();

  for (let i = 0; i < 300 * 120; i++) {
    const crossed = field.advance(T.FIXED_DT, score.passed, BALLOON_Y, WORLD_H);
    if (crossed) score.passed++;

    const top = field.list[field.list.length - 1];
    if (top && top !== topRef) {
      topRef = top;
      generated++;

      const gw = gapWidth(score.passed);
      const lo = gw / 2 + T.EDGE_MARGIN;
      const hi = WORLD_W - gw / 2 - T.EDGE_MARGIN;
      // Spawn, amp payı çıkarılmış maxDelta kullanır → tam maxDelta üst sınırdır.
      const maxDelta = reachFactor() * (T.SPACING / scrollSpeed(score.passed)) * T.V_MAX;

      if (Math.abs(top.baseCenter - prevCenter) > maxDelta + 1) violations++;
      if (top.baseCenter < lo - 1 || top.baseCenter > hi + 1) outOfBounds++;

      const dir = top.baseCenter > prevCenter ? 1 : -1;
      run = dir === lastDir ? run + 1 : 1;
      lastDir = dir;
      maxRun = Math.max(maxRun, run);

      prevCenter = top.baseCenter;
    }
  }

  check("üretilen bariyer sayısı anlamlı", generated > 200, `${generated} adet`);
  check("çözülebilirlik kısıtı hiç ihlal edilmedi", violations === 0, `${violations} ihlal`);
  check("gap merkezi hep alan içinde", outOfBounds === 0, `${outOfBounds} taşma`);
  check("aynı yönde seri sınırlı", maxRun <= T.MAX_SAME_DIR + 1, `en uzun seri=${maxRun}`);
}

// ------------------------------------------------------- 4. bot ile oynanabilir

/**
 * Bot koşucusu.
 *
 * Mükemmel nişancı bir bot çözülebilirliği kanıtlamaz: gap merkezini birebir
 * hedefleyip her seferinde perfect alır ve skor layout'tan bağımsız hale gelir.
 * Bu yüzden bota insan kısıtları verildi:
 *   - REACTION: bariyeri gördükten sonra 180 ms tepki gecikmesi
 *   - LOOKAHEAD: bariyer bu mesafeye girmeden hedeflemeye başlamaz
 *   - aimSlop: nişan hatası, GÜVENLİK PAYININ (gapWidth/2 − HIT_R) oranı olarak
 *
 * Gürültü gap genişliğine değil güvenlik payına bağlanmalı: minimum gapte pay
 * yalnızca ±55 DB'dir, gap genişliğinin oranı olarak verilen bir gürültü botu
 * tanım gereği duvara sürer ve test anlamsızlaşır.
 */
const REACTION = 0.18;
const LOOKAHEAD = T.SPACING * 1.4;

function runBot(
  seed: number,
  aimSlop: number,
  goal: number,
): { score: number; passed: number; cause: string } {
  const rng = createRng(seed);
  const noise = createRng(seed * 7919 + 13);
  const field = new BarrierField(rng);
  const b = createBalloon();
  const score = createScore();
  resetBalloon(b);
  resetScore(score);
  field.reset(WORLD_H);

  let target = WORLD_W / 2;
  let aimError = 0;
  let reactionLeft = 0;
  let lockedOn: object | null = null;

  for (let i = 0; i < 600 * 120; i++) {
    let next: (typeof field.list)[number] | undefined;
    for (const bar of field.list) {
      if (!bar.scored) {
        next = bar;
        break;
      }
    }

    // Yeni bariyeri görünce tepki gecikmesi başlar (insan refleksi).
    if (next && next !== lockedOn && BALLOON_Y - next.y < LOOKAHEAD) {
      lockedOn = next;
      const margin = next.gapWidth / 2 - T.HIT_R;
      aimError = noise.range(-1, 1) * margin * aimSlop;
      reactionLeft = REACTION;
    }

    if (reactionLeft > 0) {
      reactionLeft -= T.FIXED_DT;
    } else if (next) {
      // Tepki verdikten SONRA hedefi sürekli takip et: boşluklar üst seviyede
      // sağa-sola kayıyor ve gerçek oyuncu da gözüyle takip eder. Tek seferlik
      // kilitleme bu mekaniği modellemez ve testi anlamsız kılar.
      target = next.gapCenter + aimError;
    }

    stepBalloon(b, target, true, T.FIXED_DT);
    if (hitsWall(b)) return { score: score.points, passed: score.passed, cause: "duvar" };

    const crossed = field.advance(T.FIXED_DT, score.passed, BALLOON_Y, WORLD_H);
    for (const bar of field.list) {
      if (balloonHitsBarrier(b.x, BALLOON_Y, bar)) {
        return { score: score.points, passed: score.passed, cause: "bariyer" };
      }
    }
    if (crossed) registerPass(score, b.x, crossed);

    if (score.passed >= goal) {
      return { score: score.points, passed: score.passed, cause: "hedefe ulaştı" };
    }
  }
  return { score: score.points, passed: score.passed, cause: "süre doldu" };
}

section("4. Ulaşılabilirlik (çözülebilirlik kanıtı)");
{
  // Nişan hatası SIFIR, tepki gecikmesi gerçekçi. Bu, "layout fiziksel olarak
  // geçilebilir mi?" sorusunu izole eder — nişan hatası eklemek zorluğu ölçer,
  // çözülebilirliği değil.
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
  const results = seeds.map((s) => runBot(s, 0, 150));
  const reached = results.filter((r) => r.cause === "hedefe ulaştı").length;

  for (const [i, r] of results.entries()) {
    if (r.cause !== "hedefe ulaştı") {
      console.log(`       tohum ${seeds[i]}: ${r.passed} bariyerde öldü (${r.cause})`);
    }
  }

  check("kusursuz nişanlı bot 8/8 tohumda 150 bariyeri geçti", reached === 8, `${reached}/8`);

  // HER İP MODU ayrı ayrı çözülebilir olmalı. Uzun ip = düşük K = yavaş yay:
  // varsayılan ipe göre kalibre edilen REACH_FACTOR uzun ipte yetersiz kalabilir
  // ve oyun oynanamaz hale gelir. Bu kontrol olmadan fark edilmez.
  for (const mode of ["short", "medium", "long"] as const) {
    applyRope(mode);
    const res = [1, 2, 3, 4, 5, 6].map((s) => runBot(s, 0, 120));
    const ok = res.filter((r) => r.cause === "hedefe ulaştı").length;
    const worst = Math.min(...res.map((r) => r.passed));
    check(
      `ip "${mode}" çözülebilir (6/6 tohum, 120 bariyer)`,
      ok === 6,
      `${ok}/6, en kötü ${worst} bariyer, ζ=${damping().toFixed(2)}`,
    );
  }
  // İp tutamacı ekranda kalmalı: balon %66'da, tutamaç ROPE_LEN altında.
  // Taşarsa oyuncu ipin ucunu göremez ve oyun oynanamaz hale gelir.
  for (const mode of ["short", "medium", "long"] as const) {
    applyRope(mode);
    const handleY = BALLOON_Y + T.ROPE_LEN;
    check(
      `ip "${mode}" tutamacı ekranda kalıyor`,
      handleY < WORLD_H - 40,
      `tutamaç ${Math.round(handleY)} / dünya ${Math.round(WORLD_H)} DB`,
    );
  }
  applyRope("medium"); // sonraki testler varsayılan iple koşsun

  // Tohum çeşitliliği doğrudan üretilen diziden ölçülür. Skordan ölçülemez:
  // kusursuz nişancı bot her bariyerde perfect alır ve skoru layout'tan
  // bağımsız hale gelir — bu bölümde tam da onu istiyoruz.
  const centersFor = (seed: number): string => {
    const field = new BarrierField(createRng(seed));
    field.reset(WORLD_H);
    const out: number[] = [];
    for (let i = 0; i < 200 * 120 && out.length < 20; i++) {
      const before = field.list[field.list.length - 1];
      field.advance(T.FIXED_DT, out.length, BALLOON_Y, WORLD_H);
      const after = field.list[field.list.length - 1];
      if (after && after !== before) out.push(Math.round(after.gapCenter));
    }
    return out.join(",");
  };

  const signatures = new Set(seeds.map(centersFor));
  check("tohumlar farklı bariyer dizileri üretiyor", signatures.size === 8, `${signatures.size}/8 benzersiz`);
  check("aynı tohum aynı diziyi üretiyor (tekrarlanabilir)", centersFor(3) === centersFor(3));
}

section("5. Zorluk sondajı (bilgi amaçlı)");
{
  // Bu bölüm geçme/kalma değil — nişan hatası arttıkça hayatta kalmanın nasıl
  // düştüğünü gösterir. Yay bilinçli olarak %11 aşımlıdır (ζ=0.57); naif bot
  // bunu telafi etmez, insan oyuncu öğrenir. Buradaki sayılar zorluk sinyalidir.
  for (const slop of [0.25, 0.45, 0.7]) {
    const runs = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => runBot(s, slop, 200).passed);
    runs.sort((a, z) => a - z);
    const median = (runs[3]! + runs[4]!) / 2;
    console.log(
      `       nişan hatası %${Math.round(slop * 100)} → ortanca ${median} bariyer  [${runs.join(", ")}]`,
    );
  }
  check("zorluk sondajı çalıştı", true);
}

// ------------------------------------------------------------------- 5. skor

section("6. Skorlama");
{
  const score = createScore();
  const bar = { y: 0, gapCenter: 540, gapWidth: 300, scored: false, active: true };

  const perfect = registerPass(score, 540, bar);
  check("tam merkez perfect sayıldı", perfect.perfect && perfect.gained === 2, `+${perfect.gained}`);

  const edge = registerPass(score, 540 + 300 * 0.21, bar);
  check("eşik içi (%21) hâlâ perfect", edge.perfect);

  const miss = registerPass(score, 540 + 300 * 0.3, bar);
  check("eşik dışı (%30) perfect değil", !miss.perfect && miss.gained === 1);
  check("combo sıfırlandı", score.combo === 0);

  resetScore(score);
  for (let i = 0; i < 10; i++) registerPass(score, 540, bar);
  check("10 perfect → çarpan ×5", comboMultiplier(score.combo) === 5, `combo=${score.combo}`);
  check("en iyi combo kaydedildi", score.bestCombo === 10);
}

// -------------------------------------------------------------------- 6. sonuç

section("7. Zorluk eğrisi");
{
  check("gap 31. bariyerde tabana oturuyor", gapWidth(31) === T.GAP_MIN, `${gapWidth(31)} DB`);
  check("gap tabandan aşağı inmiyor", gapWidth(500) === T.GAP_MIN);
  check("hız 64. bariyerde tavana ulaşıyor", scrollSpeed(64) === T.SPEED_MAX, `${scrollSpeed(64)} DB/s`);
  check(
    "gap daralması hızlanmadan önce bitiyor",
    scrollSpeed(31) < T.SPEED_MAX,
    `31. bariyerde ${scrollSpeed(31)} DB/s`,
  );
}

// ------------------------------------------------------------------ rozetler

section("8. Rozetler");
{
  const stats = createStats();
  const run = createRunTrack();

  // Her rozetin tetiklenebilir olduğunu tek tek kanıtla. Bir rozetin hiç
  // açılamadığını oyuncu şikâyet edince öğrenmek istemiyoruz.
  const trigger: Record<string, () => void> = {
    "altin-saat": () => (run.passed = 25),
    alacakaranlik: () => (run.passed = 50),
    "gece-ucusu": () => (run.passed = 75),
    aurora: () => (run.passed = 100),
    stratosfer: () => (run.passed = 150),
    maratoncu: () => (run.passed = 200),
    nisanci: () => (run.bestCombo = 3),
    "keskin-nisanci": () => (run.bestCombo = 10),
    kusursuz: () => (run.bestCombo = 20),
    "sarkac-ustasi": () => (run.fastPerfect = true),
    "serbest-birak": () => (run.releasedPass = true),
    "tek-nefes": () => (run.heldStreak = 25),
    "duvar-opucugu": () => (run.nearWallSurvived = true),
    sogukkanli: () => (run.minGapPerfectStreak = 3),
    "yuz-ucus": () => (stats.games = 100),
    "bin-bariyer": () => (stats.totalBarriers = 1000),
  };

  const ids = BADGES.map((b) => b.id);
  const covered = ids.filter((id) => id in trigger);
  check("her rozetin bir tetikleyicisi var", covered.length === ids.length, `${covered.length}/${ids.length}`);

  const unlockedSet = new Set<string>();
  let allFire = true;
  const never: string[] = [];

  for (const id of ids) {
    resetRunTrack(run);
    Object.assign(stats, createStats());
    trigger[id]?.();

    const fresh = evaluateBadges(run, stats, unlockedSet).map((b) => b.id);
    if (!fresh.includes(id)) {
      allFire = false;
      never.push(id);
    }
  }
  check("16 rozetin hepsi tetiklenebiliyor", allFire, never.length > 0 ? never.join(", ") : "");

  // Açılmış rozet tekrar bildirilmemeli — şerit her bariyerde yeniden çıkardı.
  resetRunTrack(run);
  Object.assign(stats, createStats());
  run.passed = 25;
  const already = new Set(["altin-saat"]);
  check(
    "açılmış rozet tekrar bildirilmiyor",
    evaluateBadges(run, stats, already).every((b) => b.id !== "altin-saat"),
  );

  // Eşiğin altında hiçbir şey açılmamalı.
  resetRunTrack(run);
  Object.assign(stats, createStats());
  run.passed = 24;
  run.bestCombo = 2;
  check("eşik altında rozet açılmıyor", evaluateBadges(run, stats, new Set()).length === 0);

  // Balon açılışları rozet sayısına bağlı.
  check(
    "balonlar rozet sayısıyla açılıyor",
    !isUnlocked(SKINS[1]!, 3) && isUnlocked(SKINS[1]!, 4) && isUnlocked(SKINS[4]!, 16),
  );
  check("son balon tam koleksiyon istiyor", SKINS[4]!.need === BADGES.length);
}

// -------------------------------------------------------------- günün koşusu

section("9. Günün Koşusu");
{
  const a = dailySeed("2026-07-22");
  const b = dailySeed("2026-07-22");
  const c = dailySeed("2026-07-23");

  check("aynı gün aynı tohum", a === b, `${a}`);
  check("farklı gün farklı tohum", a !== c);
  check("tohum 32 bit aralığında", a >= 0 && a <= 0xffffffff);

  // Aynı tohum aynı bariyer dizisini vermeli — "herkese aynı koşu" iddiası bu.
  const sequence = (seed: number): string => {
    const field = new BarrierField(createRng(seed));
    field.reset(WORLD_H);
    const out: number[] = [];
    let last = field.list[field.list.length - 1];
    for (let i = 0; i < 200 * 120 && out.length < 15; i++) {
      field.advance(T.FIXED_DT, out.length, BALLOON_Y, WORLD_H);
      const top = field.list[field.list.length - 1];
      if (top && top !== last) {
        out.push(Math.round(top.gapCenter));
        last = top;
      }
    }
    return out.join(",");
  };

  check("aynı tohum aynı bariyer dizisi", sequence(a) === sequence(b));
  check("farklı tohum farklı dizi", sequence(a) !== sequence(c));

  // Yerel tarih kullanılmalı: oyuncu kendi gününü yaşar, UTC'yi değil.
  check("gün anahtarı yerel tarihten", dayKey(new Date(2026, 6, 22)) === "2026-07-22");
}

// -------------------------------------------- 10. World entegrasyonu (rozetler)

section("10. World izleme alanları (gerçek oyun döngüsü)");
{
  /**
   * Yukarıdaki 8. bölüm sadece DEĞERLENDİRİCİYİ test ediyor: izleme alanlarını
   * elle doldurup koşulun tuttuğunu görüyor. Asıl risk World'ün o alanları hiç
   * doldurmaması — rozet "hiç açılmıyor" hatası tam buradan çıkar.
   *
   * World DOM'a dokunmadığı için (render hariç) sahte audio/haptics/input ile
   * gerçek oyun döngüsünde koşturulabilir.
   */
  const noop = (): void => {};
  const stubAudio = {
    unlock: noop, resume: noop, suspend: noop, setEnabled: noop, setWind: noop,
    pass: noop, perfect: noop, comboLost: noop, die: noop, record: noop, click: noop,
    drop: noop, power: noop, smash: noop, shieldBreak: noop, hurt: noop, win: noop, gust: noop, thunder: noop, gold: noop,
    enabled: false,
  } as unknown as ConstructorParameters<typeof World>[1];
  const stubHaptics = {
    enabled: false, setEnabled: noop, fire: noop,
  } as unknown as ConstructorParameters<typeof World>[2];

  interface Pilot {
    handleX: number;
    held: boolean;
  }

  const drive = (
    seed: number,
    pilot: (w: World, p: Pilot, step: number) => void,
    steps: number,
  ): { world: World; died: boolean } => {
    const p: Pilot = { handleX: WORLD_W / 2, held: true };
    const stubInput = {
      get handleX() { return p.handleX; },
      get held() { return p.held; },
      consumeTap: () => false,
      release: () => { p.held = false; },
      dispose: noop,
    } as unknown as ConstructorParameters<typeof World>[0];

    let died = false;
    const w = new World(
      stubInput,
      stubAudio,
      stubHaptics,
      { onDeath: () => { died = true; }, onBadges: noop },
      () => 0,
      () => createStats(),
      () => new Set<string>(),
    );
    w.resize(WORLD_H);
    w.start({ mode: "endless", seed });

    for (let i = 0; i < steps && !died; i++) {
      pilot(w, p, i);
      w.step(T.FIXED_DT);
    }
    return { world: w, died };
  };

  // --- Tek Nefes: parmak hiç kalkmadan uzun seri
  {
    const { world, died } = drive(
      11,
      (w, p) => {
        p.held = true;
        p.handleX = w.nextBarrier?.gapCenter ?? WORLD_W / 2;
      },
      120 * 240,
    );
    check(
      "heldStreak dolduruluyor (Tek Nefes)",
      !died && world.run.heldStreak >= 25,
      `streak=${world.run.heldStreak}, passed=${world.run.passed}`,
    );
    check("perfects sayılıyor", world.run.perfects > 0, `${world.run.perfects} perfect`);
    check("bestCombo World'den geliyor", world.run.bestCombo >= 3, `${world.run.bestCombo}`);
  }

  // --- Serbest Bırak: hizalandıktan sonra ipi bırak, bariyeri öyle geç
  {
    const { world } = drive(
      12,
      (w, p) => {
        const next = w.nextBarrier;
        if (!next) return;
        p.handleX = next.gapCenter;
        // Hizalandıysa ve bariyer yakınsa bırak — ip gevşer, balon süzülür.
        const aligned = Math.abs(w.balloonX - next.gapCenter) < 6;
        p.held = !(aligned && BALLOON_Y - next.y < 260);
      },
      120 * 120,
    );
    check(
      "releasedPass dolduruluyor (Serbest Bırak)",
      world.run.releasedPass,
      `passed=${world.run.passed}`,
    );
  }

  // --- Duvar Öpücüğü: bariyer uzakken duvara sokul, yaklaşınca boşluğa dön
  //
  // Bu rozetin ulaşılabilirliği geometriye bağlı: EDGE_MARGIN=40 ve HIT_R=40
  // olduğu için bariyer HİZASINDAYKEN duvara 20 DB'den yakın olmak imkânsızdır
  // (en dıştaki gap kenarı bile x=80'den öncesine izin vermez). Yani rozet
  // ancak bariyerler arasındaki serbest uçuşta kazanılabilir — tasarım böyle.
  {
    let minGap = Infinity;
    let won = false;
    for (const seed of [13, 21, 34, 55, 89]) {
      const { world, died } = drive(
        seed,
        (w, p) => {
          const next = w.nextBarrier;
          p.held = true;
          if (!next) return;
          const dist = BALLOON_Y - next.y;
          // Duvarı, sonraki boşluğa YAKIN olan taraftan seç — dönüş yolu kısalsın.
          const left = next.gapCenter < WORLD_W / 2;
          if (dist > 620) {
            // Kademeli in: kalan mesafenin yarısı kadar. Yayın %11 aşımı tek
            // hamlede duvara çarptırır.
            const step = Math.max(T.HIT_R + 30, w.balloonX - wallGap(w.balloonX) * 0.45);
            p.handleX = left ? step : WORLD_W - step;
          } else {
            p.handleX = next.gapCenter;
          }
          minGap = Math.min(minGap, wallGap(w.balloonX));
        },
        120 * 200,
      );
      if (world.run.nearWallSurvived) {
        won = true;
        break;
      }
      void died;
    }
    check(
      "nearWallSurvived dolduruluyor (Duvar Öpücüğü)",
      won,
      `en yakın duvar mesafesi=${minGap.toFixed(1)} DB, eşik=${NEAR_WALL_DIST}`,
    );
  }

  // --- Sarkaç Ustası: yüksek hızda perfect gerçekten olabiliyor mu?
  //
  // Pilot son ana kadar önceki hedefte bekler, sonra sprint atar: boşluğa
  // yüksek hızla girer. Tek tohumda tutmayabilir, soru "hiç mümkün mü".
  {
    let won = false;
    let longest = 0;
    outer: for (const seed of [14, 23, 42, 77, 101, 313]) {
      for (const trigger of [140, 200, 260]) {
        const { world } = drive(
          seed,
          (w, p) => {
            p.held = true;
            const next = w.nextBarrier;
            if (next && BALLOON_Y - next.y < trigger) p.handleX = next.gapCenter;
          },
          120 * 120,
        );
        longest = Math.max(longest, world.run.passed);
        if (world.run.fastPerfect) {
          won = true;
          break outer;
        }
      }
    }
    check(
      "fastPerfect ulaşılabilir (Sarkaç Ustası)",
      won,
      won ? `eşik ${FAST_PERFECT_SPEED} DB/s` : `en uzun koşu ${longest} bariyer`,
    );
  }
}

// ------------------------------------------------------------- 11. diller

section("11. Diller (TR / EN)");
{
  const langs: Lang[] = ["tr", "en"];

  // Her dilde her rozet/balon/bant için boş olmayan metin bulunmalı.
  let allText = true;
  const gaps: string[] = [];
  for (const lang of langs) {
    setLang(lang);
    for (const b of BADGES) {
      if (!badgeName(b.id) || badgeName(b.id) === b.id) gaps.push(`${lang}:name:${b.id}`);
      if (!badgeHint(b.id)) gaps.push(`${lang}:hint:${b.id}`);
    }
    for (const s of SKINS) {
      if (!skinName(s.id) || skinName(s.id) === s.id) gaps.push(`${lang}:skin:${s.id}`);
    }
    for (let i = 0; i < BANDS.length; i++) {
      if (!bandName(i)) gaps.push(`${lang}:band:${i}`);
    }
    if (!t().play || !t().daily || !t().badges) allText = false;
  }
  check("her rozet/balon/bant iki dilde de adlandırılmış", gaps.length === 0, gaps.slice(0, 5).join(", "));
  check("temel arayüz dizeleri iki dilde de dolu", allText);

  // Bant sayısı i18n ile renk verisi arasında hizalı olmalı.
  setLang("tr");
  check("bant adı sayısı renk verisiyle eşit", t().bands.length === BANDS.length, `${t().bands.length} vs ${BANDS.length}`);

  // İki dil gerçekten farklı metin üretmeli (kopyala-yapıştır kontrolü).
  setLang("tr");
  const trPlay = t().play;
  const trBadge = badgeName("aurora");
  const trDate = formatDay("2026-07-22");
  setLang("en");
  check("TR ve EN arayüz metni farklı", trPlay !== t().play, `${trPlay} / ${t().play}`);
  check("TR ve EN tarih biçimi farklı", trDate !== formatDay("2026-07-22"), `${trDate} / ${formatDay("2026-07-22")}`);
  // Aurora her iki dilde de "Aurora" — bu kasıtlı, hata değil.
  void trBadge;

  // setLang/getLang tutarlı.
  setLang("tr");
  check("setLang/getLang tutarlı", getLang() === "tr");
  setLang("en");
  check("dil değiştirilebiliyor", getLang() === "en");

  // Bilinmeyen kimlik kimliğe düşmeli, patlamamalı.
  check("bilinmeyen rozet kimliği güvenli", badgeName("yok-boyle-rozet") === "yok-boyle-rozet");
}

// -------------------------------------------- 12. Devam et (ödüllü revive)

section("12. Devam et — reklam ödülü mantığı");
{
  const noop = (): void => {};
  const stub = new Proxy({}, { get: () => noop }) as never;

  interface P { handleX: number; held: boolean; }

  const makeWorld = (): { w: World; p: P } => {
    const p: P = { handleX: WORLD_W / 2, held: true };
    const input = {
      get handleX() { return p.handleX; },
      get held() { return p.held; },
      consumeTap: () => false,
      release: () => { p.held = false; },
      dispose: noop,
    } as never;
    const w = new World(
      input, stub, stub,
      { onDeath: noop, onBadges: noop },
      () => 0,
      () => createStats(),
      () => new Set<string>(),
    );
    w.resize(WORLD_H);
    return { w, p };
  };

  const rammWall = (w: World, p: P, steps: number): boolean => {
    let died = false;
    for (let i = 0; i < steps && w.phase === "play"; i++) {
      p.held = true;
      p.handleX = 0; // sol duvara sür
      w.step(T.FIXED_DT);
    }
    if (w.phase === "dead") died = true;
    return died;
  };

  // Önce skor biriktir (merkezleri hedefle), sonra duvara sürüp öl.
  const { w, p } = makeWorld();
  w.start({ mode: "endless", seed: 7 });
  let s = 0;
  while (w.phase === "play" && w.score.passed < 8 && s < 120 * 120) {
    p.held = true;
    p.handleX = w.nextBarrier?.gapCenter ?? WORLD_W / 2;
    w.step(T.FIXED_DT);
    s++;
  }
  rammWall(w, p, 120 * 60);

  check(
    "bot skor biriktirip öldü",
    w.phase === "dead" && w.score.passed >= T.REVIVE_MIN_PASS,
    `phase=${w.phase}, passed=${w.score.passed}`,
  );
  check("ölünce devam önerilir (canRevive)", w.canRevive);

  const scoreBefore = w.score.points;
  const passedBefore = w.score.passed;
  w.revive();

  check("devam sonrası oyun sürüyor", w.phase === "play");
  check("skor ve ilerleme korundu", w.score.points === scoreBefore && w.score.passed === passedBefore);
  check("devam koşu başına bir kez: artık önerilmez", !w.canRevive);

  // Dokunulmazlık penceresi içinde duvara sürülse bile ölmemeli (150 adım < 1.6 s).
  let survived = true;
  for (let i = 0; i < 150; i++) {
    p.held = true; p.handleX = 0;
    w.step(T.FIXED_DT);
    if (w.phase === "dead") survived = false;
  }
  check("devam sonrası kısa dokunulmazlık koruyor", survived && w.phase === "play");

  // Dokunulmazlık bitince duvara sürünce ölür.
  const diedAgain = rammWall(w, p, 120 * 3);
  check("dokunulmazlık bitince ölür", diedAgain);
  check("ikinci ölümde devam yok", !w.canRevive);

  // Erken ölümde (skor eşiğin altında) devam önerilmez — reklam değmez.
  const early = makeWorld();
  early.w.start({ mode: "endless", seed: 3 });
  rammWall(early.w, early.p, 120 * 40);
  check(
    "erken ölümde (skor<eşik) devam önerilmez",
    early.w.phase === "dead" && early.w.score.passed < T.REVIVE_MIN_PASS && !early.w.canRevive,
    `passed=${early.w.score.passed}`,
  );

  // Reklam gating sabitleri makul aralıkta.
  check(
    "reklam gating sabitleri makul",
    T.ADS_MIN_GAMES >= 1 && T.ADS_INTERSTITIAL_EVERY >= 2 && T.ADS_MIN_INTERVAL_MS >= 30000,
    `min=${T.ADS_MIN_GAMES}, every=${T.ADS_INTERSTITIAL_EVERY}, gap=${T.ADS_MIN_INTERVAL_MS}ms`,
  );
}

// ------------------------------------------------------- 13. damlalar ve güçler

section("13. Damlalar ve güçler");
{
  const noop = (): void => {};
  const stub = new Proxy({}, { get: () => noop }) as never;
  const make = (seed: number): { w: World; p: { handleX: number; held: boolean } } => {
    const p = { handleX: WORLD_W / 2, held: true };
    const input = {
      get handleX() { return p.handleX; },
      get held() { return p.held; },
      consumeTap: () => false, release: noop, dispose: noop,
    } as never;
    const w = new World(
      input, stub, stub, { onDeath: noop, onBadges: noop },
      () => 0, () => createStats(), () => new Set<string>(),
    );
    w.resize(WORLD_H);
    w.start({ mode: "endless", seed });
    return { w, p };
  };

  // Aynı tohum → aynı yerleşim (Günün Koşusu iddiası güçler için de geçerli).
  const layout = (seed: number): string => {
    const field = new BarrierField(createRng(seed));
    const items = new ItemField();
    field.reset(WORLD_H);
    items.reset(seed);
    const out: string[] = [];
    let n = 0;
    for (let i = 0; i < 120 * 120 && n < 60; i++) {
      if (field.advance(T.FIXED_DT, n, BALLOON_Y, WORLD_H)) n++;
      const before = items.list.length;
      items.populate(field.list);
      for (const it of items.list.slice(before)) out.push(`${Math.round(it.x)}${it.power ?? ""}`);
      // Toplama yok: balon çok uzakta.
      items.advance(scrollSpeed(n) * T.FIXED_DT, T.FIXED_DT, -9999, BALLOON_Y, 1, false, WORLD_H, noop);
    }
    return out.join(",");
  };
  const a = layout(11);
  check("aynı tohum aynı damla/güç yerleşimi", a === layout(11) && a !== layout(12));
  check("beş gücün hepsi 60 kapıda çıkıyor", POWERS.every((k) => a.includes(k)));

  // Normal oynayan (kapıların ortasını hedefleyen) oyuncu damlaların çoğunu toplamalı.
  {
    const { w, p } = make(21);
    for (let i = 0; i < 120 * 60 && w.phase === "play" && w.score.passed < 40; i++) {
      p.handleX = w.nextBarrier?.gapCenter ?? WORLD_W / 2;
      w.step(T.FIXED_DT);
    }
    const rate = w.drops / (w.score.passed * 4);
    check("damlalar doğal yolun üstünde", rate > 0.6, `%${Math.round(rate * 100)} toplandı`);
  }

  // Dev Tugi ve Roket: kör gidişte kapılar kırılır, ölünmez, combo korunur.
  const blind = (kind: "giant" | "rocket" | null): World => {
    const { w, p } = make(5);
    p.handleX = 170; // kapıların ortasından uzak ama salınım duvara değdirmez
    for (let i = 0; i < 120 * 8 && w.phase === "play"; i++) {
      const next = w.nextBarrier;
      if (kind && next && next.y > BALLOON_Y - 700) {
        w.givePower(kind);
        kind = null;
      }
      w.step(T.FIXED_DT);
    }
    return w;
  };
  const none = blind(null).score.passed;
  const giant = blind("giant").score.passed;
  const rocket = blind("rocket").score.passed;
  check("Dev Tugi kapıları kırıyor", giant >= none + 3, `güçsüz ${none}, dev ${giant}`);
  check("Roket tam üç kapı kırıyor", rocket - none >= 3 && rocket - none <= 4, `güçsüz ${none}, roket ${rocket}`);

  {
    const { w, p } = make(5);
    w.givePower("shield");
    p.handleX = -400;
    let firstHit = -1;
    let died = -1;
    for (let i = 0; i < 120 * 8 && died < 0; i++) {
      w.step(T.FIXED_DT);
      if (firstHit < 0 && w.balloonX <= T.HIT_R + 1) firstHit = i;
      if (w.phase === "dead") died = i;
    }
    const secs = (died - firstHit) * T.FIXED_DT;
    check("kalkan tek çarpmayı yutar, ikincisi öldürür", firstHit >= 0 && secs >= T.POWER_GRACE - 0.05, `${secs.toFixed(2)} s sonra`);
  }

  // Dev Tugi biterken kapının içinde kalan oyuncu anında ölmemeli.
  {
    let instant = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const { w, p } = make(seed);
      w.givePower("giant");
      let since = -1;
      for (let i = 0; i < 120 * 12 && w.phase === "play"; i++) {
        p.handleX = w.nextBarrier?.gapCenter ?? WORLD_W / 2;
        w.step(T.FIXED_DT);
        since = i * T.FIXED_DT - T.GIANT_TIME;
      }
      if (w.phase === "dead" && since < T.POWER_GRACE) instant++;
    }
    check("dev hali bitince anında ölüm yok", instant === 0, `${instant}/20`);
  }

  // Kapı araları ve altın damla
  {
    const field = new BarrierField(createRng(4));
    field.reset(WORLD_H);
    const items = new ItemField();
    items.reset(4);
    let between = 0;
    let gold = 0;
    let gates = 0;
    let off = Infinity;
    let edge = Infinity;
    for (let i = 0; i < 120 * 60; i++) {
      if (field.advance(T.FIXED_DT, 0, WORLD_H * 0.66, WORLD_H)) gates++;
      const had = new Set(items.list);
      items.populate(field.list);
      for (const it of items.list) {
        if (had.has(it) || it.gate) continue;
        between++;
        if (it.gold) {
          gold++;
          edge = Math.min(edge, it.x, WORLD_W - it.x);
          // Aynı dizinin ilk ve son damlası düz yolu verir.
          const k = items.list.indexOf(it);
          off = Math.min(off, Math.abs(it.x - (items.list[k - 1]!.x + items.list[k + 1]!.x) / 2));
        }
      }
      items.advance(field.pace.speed(0) * T.FIXED_DT, T.FIXED_DT, -9999, 0, 1, false, WORLD_H, noop);
    }
    check("her kapı arasında üç eşya var", between % 3 === 0 && between >= gates * 3, `${between} eşya, ${gates} kapı`);
    check("altın damla yolun yanında, duvardan uzakta", gold > 10 && off >= T.GOLD_OFF_MIN - 1 && edge > 90, `${gold} altın`);

    const s = createScore();
    check(
      "damla 2, altın damla 10 puan",
      registerDrop(s, false) === 2 && registerDrop(s, true) === 10 && s.points === 12 && s.passed === 0,
    );
  }

  // Mıknatıs uzaktaki damlayı getirir.
  {
    const pull = (magnet: boolean): number => {
      const field = new ItemField();
      const drop: Item = { x: 300, y: 0, power: null, gold: false, color: 0, gate: null, off: 0 };
      field.list.push(drop);
      let got = 0;
      for (let i = 0; i < 480; i++) field.advance(4, T.FIXED_DT, 600, 900, T.REACH, magnet, WORLD_H, () => got++);
      return got;
    };
    check("mıknatıs uzaktaki damlayı çekiyor", pull(false) === 0 && pull(true) === 1);
  }

  // Arka plan artık bariyer dizisini etkilemiyor: farklı ekran, aynı kapılar.
  {
    const gaps = (h: number): string => {
      const { w, p } = make(9);
      w.resize(h);
      w.start({ mode: "daily", seed: 9 });
      const out: number[] = [];
      let last = -1;
      for (let i = 0; i < 120 * 40 && w.phase === "play" && out.length < 15; i++) {
        const n = w.nextBarrier as { y: number; baseCenter: number } | null;
        p.handleX = w.nextBarrier?.gapCenter ?? WORLD_W / 2;
        if (n && n.baseCenter !== last) out.push(Math.round((last = n.baseCenter)));
        w.step(T.FIXED_DT);
      }
      return out.slice(0, 4).join(",");
    };
    check("bulutlar kapı dizisini bozmuyor", gaps(1920) === gaps(1930));
  }
}

// ------------------------------------------------------------------ 14. hikaye

section("14. Hikaye bölümleri");
{
  const noop = (): void => {};
  const stub = new Proxy({}, { get: () => noop }) as never;

  interface Result { stars: number; time: number; progress: number; badges: number; rate: number }

  /**
   * slip: parmak kayması (DB, ±). Hata tohumlu, tekrarlanabilir.
   * heed: rüzgârın ne kadarını dengeliyor (1 = tam, 0 = rüzgârı hiç umursamıyor).
   */
  // chase: kapının ortasını değil sıradaki damlayı kovalar.
  const play = (level: Level, slip: number, seed = 1, heed = 1, maxSec = 180, chase = false): Result => {
    const p = { handleX: WORLD_W / 2, held: true };
    const input = {
      get handleX() { return p.handleX; },
      get held() { return p.held; },
      consumeTap: () => false, release: noop, dispose: noop,
    } as never;
    const out: Result = { stars: 0, time: 0, progress: 0, badges: 0, rate: 0 };
    const w = new World(
      input, stub, stub,
      { onDeath: noop, onBadges: () => out.badges++, onWin: (_l, s) => { out.stars = s; } },
      () => 0, () => createStats(), () => new Set<string>(),
    );
    w.resize(WORLD_H);
    w.start({ mode: "story", seed: level.seed, level });
    const rng = createRng(seed);
    let target: unknown = null;
    let miss = 0;
    let aim = WORLD_W / 2;
    let i = 0;
    for (; i < 120 * maxSec && w.phase === "play"; i++) {
      // Pilot yalnızca aydınlıktaki kapıyı görür; göremiyorsa parlayan fenere gider.
      const n = w.nextBarrier;
      const lamp = w.nextLantern;
      if (n && w.litAt(n.gapCenter, n.y + T.THICKNESS)) {
        if (n !== target) {
          target = n;
          miss = rng.range(-slip, slip);
        }
        aim = n.gapCenter;
      } else if (n && lamp && lamp.y > n.y) {
        aim = lamp.x;
      }
      if (chase) {
        // Damlayı kenarından yakalamak yeter; tam üstüne gitmez.
        const next = w.items.list
          .filter((it) => it.y < w.balloonY - 20 && it.y > w.balloonY - 330)
          .sort((a, b) => b.y - a.y)[0];
        if (next) aim = next.x - next.off * (next.gate ? 0.45 : 0.25);
      }
      let want = aim + miss;
      // Şimşek ve kuştan en yakın yana kaçar; rüzgârı umursamayan bunları da umursamaz.
      const z = w.nextHazard;
      // Önceki kapıdan çıkmadan kaçmaya başlamaz (kapı, tehlikenin 280 DB altındadır).
      if (heed > 0 && z && z.dist < 265) {
        const keep = z.reach + 38;
        if (Math.abs(want - z.x) < keep) {
          const near = want < z.x ? -1 : 1;
          const spot = z.x + near * keep;
          want = spot > 85 && spot < WORLD_W - 85 ? spot : z.x - near * keep;
        }
      }
      p.handleX = want - w.windPush * heed;
      w.step(T.FIXED_DT);
    }
    out.time = i * T.FIXED_DT;
    out.progress = w.progress;
    out.rate = w.drops / Math.max(1, w.score.passed * 4);
    return out;
  };

  check("her açık dünyada 12 bölüm", LEVELS.length === OPEN_WORLDS * LEVELS_PER_WORLD);
  check("bölüm sıraları kesintisiz", LEVELS.every((l, i) => l.index === i));

  const keepRope = { rope: T.ROPE_LEN, k: T.K_TAUT, c: T.C_TAUT };
  for (const rope of ["short", "medium", "long"] as const) {
    applyRope(rope);
    const bad = LEVELS.filter((l) => play(l, 0).stars !== HEARTS).map((l) => l.index + 1);
    check(`her bölüm üç yıldızla bitirilebilir (ip: ${rope})`, bad.length === 0, bad.join(", "));
  }

  // Dikkatsiz oyuncu da ilerleyebilmeli. ±150 DB = 390 pt ekranda ±54 pt, yani her
  // kapıda parmak eni kadar şaşan biri. 8 denemede en az iki kez bitirir.
  applyRope("medium");
  const rates = LEVELS.map((l) => {
    let wins = 0;
    for (let s = 1; s <= 8; s++) if (play(l, 150, s).stars > 0) wins++;
    return wins;
  });
  check("dikkatsiz oyuncu her bölümü geçebiliyor", rates.every((n) => n >= 2), rates.map((n) => `${n}/8`).join(" "));
  check("ilk bölümler dikkatsize de kolay", rates[0]! === 8 && rates[1]! >= 7);

  // Damla zorluğu: kolayda düz giden de toplar, zorda peşinden gitmek gerekir.
  {
    const base = LEVELS[1]!;
    const run = (hard: number, chase: boolean): Result[] =>
      [1, 2, 3, 4, 5, 6].map((s) =>
        play({ ...base, goal: "gates", count: 60, hard, seed: 900 + s }, 0, s, 1, 180, chase),
      );
    const mean = (r: Result[]): number => r.reduce((n, x) => n + x.rate, 0) / r.length;
    const easy = mean(run(0, false));
    const lazy = mean(run(1, false));
    const keen = run(1, true);
    check(
      "zor damlalar peşinden gideni ödüllendiriyor",
      keen.every((r) => r.stars > 0) && mean(keen) > lazy + 0.2 && lazy < easy - 0.15,
      `kolay düz %${(easy * 100).toFixed(0)}, zor düz %${(lazy * 100).toFixed(0)}, zor kovalayan %${(mean(keen) * 100).toFixed(0)}`,
    );
    const lost = LEVELS.filter((l) => play(l, 0, 1, 1, 180, true).stars === 0).map((l) => l.index + 1);
    check("damla kovalayan da her bölümü bitirebiliyor", lost.length === 0, lost.join(", "));
    const same = LEVELS.filter((l) => play(l, 0, 1, 1, 180, true).stars === HEARTS).length;
    check("kovalamak üç yıldıza engel değil", same >= LEVELS.length * 0.8, `${same}/${LEVELS.length} bölüm`);
  }

  const times = LEVELS.map((l) => play(l, 30).time);
  check(
    "bölüm süreleri 10–75 s",
    times.every((s) => s >= 10 && s <= 75),
    times.map((s) => s.toFixed(0)).join(" "),
  );

  // Rüzgâr
  const windy = LEVELS.filter((l) => l.wind > 0 && l.world === 1);
  check("rüzgâr yalnız 2. dünyadan itibaren", windy.length > 0 && LEVELS.every((l) => l.wind === 0 || l.world > 0));
  check(
    "rüzgârla tanışma bölümü, rüzgârı umursamayana da geçilebilir",
    [1, 2, 3, 4].every((s) => play(windy[0]!, 40, s, 0).stars > 0),
  );
  const tally = (heed: number): number =>
    windy.slice(1).reduce((n, l) => n + [1, 2, 3, 4].reduce((m, s) => m + play(l, 60, s, heed).stars, 0), 0);
  const [heeded, half, ignored] = [tally(1), tally(0.5), tally(0)];
  check(
    "rüzgârı dengeleyen belirgin fazla yıldız alıyor",
    heeded > half && half > ignored && ignored < heeded * 0.75,
    `tam ${heeded}, yarım ${half}, hiç ${ignored} / ${(windy.length - 1) * 12}`,
  );
  {
    const drift = (rope: "short" | "long"): number => {
      applyRope(rope);
      const b = createBalloon();
      const w = new Wind();
      w.reset(5, 100);
      let far = 0;
      for (let i = 0; i < 120 * 6; i++) {
        w.step(T.FIXED_DT);
        b.vx += w.push * T.K_TAUT * T.FIXED_DT;
        stepBalloon(b, WORLD_W / 2, true, T.FIXED_DT);
        far = Math.max(far, Math.abs(b.x - WORLD_W / 2));
      }
      return far;
    };
    const [a, b] = [drift("short"), drift("long")];
    check("rüzgâr her ipte aynı kadar iter", Math.abs(a - b) < 8 && a > 95 && a < 120, `${a.toFixed(0)} / ${b.toFixed(0)} DB`);
    applyRope("medium");

    const w = new Wind();
    w.reset(9, 100);
    let warned = 0;
    let least = Infinity;
    let flips = 0;
    let dir = w.dir;
    for (let i = 0; i < 120 * 120; i++) {
      const began = w.step(T.FIXED_DT);
      if (w.show > 0.1) warned += T.FIXED_DT;
      if (began) least = Math.min(least, warned);
      if (w.show < 0.05) warned = 0;
      if (w.dir !== dir) {
        flips++;
        dir = w.dir;
        if (Math.abs(w.push) > 2) least = -1;
      }
    }
    check("her esinti en az 0,9 s önceden belli", least >= 0.9 && least < Infinity, `${least.toFixed(2)} s`);
    check("rüzgâr iki yönden de esiyor", flips > 5);
  }

  // Gece
  const dark = LEVELS.filter((l) => l.dark > 0);
  check("gece 3. dünyadan itibaren", dark.length >= LEVELS_PER_WORLD && dark.every((l) => l.world >= 2));
  check(
    "her gece bölümünde fener var",
    dark.every((l) => l.powers?.kinds.includes("lantern")),
  );
  {
    // Aynı bölüm, fenersiz: ışık hiç büyümeyince daha zor olmalı.
    const sum = (strip: boolean): number =>
      dark.filter((l) => l.goal === "gates" && l.world === 2).reduce((n, l) => {
        const lv = strip ? { ...l, powers: null } : { ...l, powers: { ...l.powers!, kinds: ["lantern"] as const } };
        for (let s = 1; s <= 12; s++) n += play(lv, 130, s).stars;
        return n;
      }, 0);
    const [withLamp, without] = [sum(false), sum(true)];
    check("fener toplamak işe yarıyor", withLamp > without, `fenerli ${withLamp}, fenersiz ${without}`);

    const nt = new Night();
    nt.reset(450);
    for (let i = 0; i < 120 * 8; i++) nt.step(T.FIXED_DT);
    const dim = nt.radius;
    nt.light();
    for (let i = 0; i < 60; i++) nt.step(T.FIXED_DT);
    const lit = nt.radius;
    for (let i = 0; i < 120 * 12; i++) nt.step(T.FIXED_DT);
    check("ışık büyür, sonra tabana iner", dim < 460 && lit > 1200 && nt.radius < 460 && nt.radius >= 450);
    nt.reset(0);
    check("gündüz her yer görünür", nt.sees(5000, -5000));
  }
  check("fener sonsuz modda çıkmaz", !POWERS.includes("lantern"));

  // Şimşek ve kuşlar
  for (const [key, world, name] of [["bolts", 3, "şimşekten"], ["birds", 4, "kuştan"]] as const) {
    const set = LEVELS.filter((l) => l[key] > 0);
    check(`${name} kaçılan bölümler ${world + 1}. dünyadan itibaren`, set.length >= 8 && set.every((l) => l.world >= world));
    const only = set.filter((l) => l.wind === 0 && l.dark === 0 && l.world === world);
    const sum = (heed: number): number =>
      only.reduce((n, l) => n + [1, 2, 3, 4].reduce((m, s) => m + play(l, 50, s, heed).stars, 0), 0);
    const [dodge, blind] = [sum(1), sum(0)];
    check(`${name} kaçan daha çok yıldız alıyor`, dodge > blind * 1.2, `kaçan ${dodge}, kaçmayan ${blind} / ${only.length * 12}`);
  }
  {
    // Tehlike hiçbir zaman kapıyla aynı hizada değil ve her zaman kaçacak yer var.
    const rng = createRng(3);
    const field = new BarrierField(rng);
    field.pace = LEVELS[47]!.pace;
    field.reset(WORLD_H);
    const hz = new HazardField();
    hz.reset(3, 2, 3);
    const gi = new ItemField();
    gi.reset(3);
    let trap = Infinity;
    let near = Infinity;
    let room = Infinity;
    let warn = Infinity;
    let since = 0;
    let n = 0;
    const by = WORLD_H * T.BALLOON_Y;
    for (let i = 0; i < 120 * 120; i++) {
      field.advance(T.FIXED_DT, 0, by, WORLD_H);
      gi.populate(field.list);
      hz.populate(field.list, (h) => gi.steer(h.y, h.x, h.side));
      gi.advance(field.pace.speed(0) * T.FIXED_DT, T.FIXED_DT, -9999, 0, 1, false, WORLD_H, noop);
      for (const it of gi.list) {
        if (it.gate || it.power) continue;
        const h = hz.list.find((z) => Math.abs(z.y - it.y) < T.SPACING * 0.3);
        if (h) trap = Math.min(trap, Math.abs(h.x - it.x) - hazardReach(h.kind));
      }
      const struck = hz.step(field.pace.speed(0) * T.FIXED_DT, T.FIXED_DT, field.pace.speed(0), by, WORLD_H);
      const bolt = hz.list.find((h) => h.kind === "bolt" && h.charge > 0 && h.charge < 1);
      since = bolt ? since + T.FIXED_DT : struck ? since : 0;
      if (struck) {
        n++;
        warn = Math.min(warn, since);
        for (const b of field.list) near = Math.min(near, Math.abs(b.y + T.THICKNESS / 2 - by));
      }
      for (const h of hz.list) {
        const r = hazardReach(h.kind) + T.HIT_R;
        room = Math.min(room, Math.max(h.x - r, WORLD_W - h.x - r));
      }
    }
    check("şimşek kapı hizasında düşmüyor", n > 20 && near > 200, `en yakın kapı ${near.toFixed(0)} DB`);
    check("şimşek en az 1 s önceden belli", warn >= 1, `${warn.toFixed(2)} s`);
    check("şimşek ve kuşun yolunda damla yok", trap > 20 && trap < Infinity, `en az ${trap.toFixed(0)} DB pay`);
    check("tehlikenin yanında hep yer var", room > 250, `${room.toFixed(0)} DB`);
  }

  // Canlar: hep duvara süren oyuncu kaybeder; yıldız ve rozet almaz.
  {
    const p = { handleX: -600, held: true };
    const input = {
      get handleX() { return p.handleX; }, get held() { return p.held; },
      consumeTap: () => false, release: noop, dispose: noop,
    } as never;
    let deaths = 0;
    let wins = 0;
    const w = new World(
      input, stub, stub, { onDeath: () => deaths++, onBadges: noop, onWin: () => wins++ },
      () => 0, () => createStats(), () => new Set<string>(),
    );
    w.resize(WORLD_H);
    w.start({ mode: "story", seed: 1, level: LEVELS[6]! });
    const seen = new Set<number>([w.hearts]);
    for (let i = 0; i < 120 * 30 && w.phase === "play"; i++) {
      w.step(T.FIXED_DT);
      seen.add(w.hearts);
    }
    check("üç can sırayla gidiyor", [3, 2, 1, 0].every((h) => seen.has(h)) && deaths === 1 && wins === 0);
    check("hikayede reklamla devam yok", !w.canRevive);

    w.start({ mode: "endless", seed: 1 });
    for (let i = 0; i < 120 * 30 && w.phase === "play"; i++) w.step(T.FIXED_DT);
    check("sonsuz mod hâlâ tek canlı", deaths === 2 && w.level === null);
  }
  check("hikaye koşu rozeti vermez", LEVELS.every((l) => play(l, 0).badges === 0));

  // İlerleme kaydı
  const st = createStory();
  check("başta yalnız 1. bölüm açık", levelOpen(st, 0) && !levelOpen(st, 1) && currentLevel(st) === 0);
  recordStars(st, 0, 2);
  recordStars(st, 0, 1);
  check("kötü sonuç yıldız düşürmez, sıradaki açılır", st.stars[0] === 2 && levelOpen(st, 1) && !levelOpen(st, 2));
  check("son bölümden sonrası açılmaz", !levelOpen(readStory({ stars: Array(12).fill(3) }), LEVELS.length));
  const odd = readStory({ stars: [9, "x", -1, 2.7, null], seen: ["start", 4] });
  check(
    "bozuk kayıt güvenle okunuyor",
    odd.stars.join() === "3,0,0,2,0" && odd.seen.join() === "start" && readStory(undefined).stars.length === 0,
  );

  // Sahneler
  const keepLang = getLang();
  let scenesOk = true;
  for (const lang of ["tr", "en"] as Lang[]) {
    setLang(lang);
    for (const s of SCENES) if (t().scenes[s.id].length !== s.speakers.length) scenesOk = false;
  }
  setLang(keepLang);
  check("her konuşma satırının konuşanı var (TR + EN)", scenesOk);
  check(
    "sahne bir kez oynar",
    sceneFor(st, "before", 0)?.id === "start" &&
      sceneFor(readStory({ seen: ["start"] }), "before", 0) === null,
  );

  T.ROPE_LEN = keepRope.rope;
  T.K_TAUT = keepRope.k;
  T.C_TAUT = keepRope.c;
}

// ------------------------------------------------------------- 15. ada onarımı

section("15. Ada onarımı");
{
  const st = createStory();
  check("yıldızsız onarım olmaz", !repair(st, 0, 0) && !canRepairAny(st, 0) && starBalance(st) === 0);

  recordStars(st, 0, 3);
  check("yıldız yetince açılır", canRepairAny(st, 0) && repair(st, 0, 0) && isFixed(st, 0, 0));
  check("yıldız harcanır, bölümdeki yıldız kalır", starBalance(st) === 0 && st.stars[0] === 3);
  check("aynı parça iki kez alınmaz", !repair(st, 0, 0));
  check("her açık dünyanın adası var", REPAIRS.length === OPEN_WORLDS && SCENES.filter((s) => s.restored !== undefined).length === OPEN_WORLDS);
  check("olmayan parça/dünya güvenli", !repair(st, 0, 9) && !repair(st, 9, 0) && !isleDone(st, 9));

  const totals = REPAIRS.map((parts) => parts.reduce((n, r) => n + r.cost, 0));
  const total = totals[0]!;
  const max = LEVELS_PER_WORLD * HEARTS;
  check("adalar, yıldızların hepsi olmadan bitebilir", totals.every((n) => n <= max - 4), totals.join(", "));
  check("her bölümde iki yıldız tek başına yetmez", totals.every((n) => n > LEVELS_PER_WORLD * 2));

  for (let i = 0; i < LEVELS_PER_WORLD; i++) recordStars(st, i, 3);
  for (let i = 1; i < 5; i++) repair(st, 0, i);
  check("beş parça = ada tamam", isleDone(st, 0) && starBalance(st) === max - total);

  const back = readStory(JSON.parse(JSON.stringify(st)));
  check("onarım kaydedilip geri okunuyor", isleDone(back, 0) && starBalance(back) === max - total);
  const old = readStory({ stars: [3, 3], seen: [] });
  check("onarımsız eski kayıt bozulmuyor", starBalance(old) === 6 && !isFixed(old, 0, 0));
  check(
    "hileli/bozuk kayıtta bakiye eksiye düşmez",
    starBalance(readStory({ stars: [1], repairs: [255, "x"] })) === 0,
  );

  const berry = SKINS.find((s) => s.id === "cilek")!;
  check(
    "Çilek yalnızca ada bitince açılır",
    !isUnlocked(berry, BADGES.length) && isUnlocked(berry, 0, (w) => isleDone(st, w)),
  );
  check("her adanın bir kostümü var", REPAIRS.every((_, w) => SKINS.filter((s) => s.island === w).length === 1));
  check("her onarımın bir çizimi var", REPAIRS.every((r, w) => ISLE_PARTS[w]!.length === r.length));
}

// ----------------------------------------------------------- 16. günlük sandık

section("16. Günlük sandık");
{
  const c = createChest();
  check("oyun oynamadan açılmaz", !chestReady(c, "2026-01-01") && !openChest(c, "2026-01-01") && c.count === 0);
  c.played = "2026-01-01";
  check("oynayınca bir kez açılır", openChest(c, "2026-01-01") && !openChest(c, "2026-01-01") && c.count === 1);
  check("ertesi gün yine oynamak gerekir", !chestReady(c, "2026-01-02"));
  c.played = "2026-02-20";
  check("gün kaçırmak ilerlemeyi silmez", openChest(c, "2026-02-20") && c.count === 2);

  const goals = SKINS.filter((s) => s.chests !== undefined).map((s) => s.chests!);
  check("sandık kostümleri artan sırada", goals.length === 3 && goals.every((g, i) => i === 0 || g > goals[i - 1]!));
  const at = (n: number): string => JSON.stringify(chestProgress(n, goals));
  check(
    "parça sayacı doğru",
    at(0) === '{"index":0,"have":0,"need":3}' && at(3) === '{"index":1,"have":0,"need":5}' && at(15) === "null",
  );
  const bee = SKINS.find((s) => s.chests === 3)!;
  check("kostüm sandıkla açılır, rozetle değil", !isUnlocked(bee, 99) && !isUnlocked(bee, 0, () => true, 2) && isUnlocked(bee, 0, undefined, 3));
  check("bozuk sandık kaydı güvenli", readChest({ count: "x", opened: 5 }).count === 0 && readChest(null).opened === "");
}

console.log(
  `\n${failures.length === 0 ? "TÜMÜ GEÇTİ" : "BAŞARISIZ"} — ${passed} geçti, ${failures.length} kaldı`,
);
if (failures.length > 0) {
  console.log(failures.map((f) => `  - ${f}`).join("\n"));
  process.exitCode = 1;
}
