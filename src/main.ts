// CSS'i JS'ten import etmek zorunlu: index.html'de <link rel="stylesheet"> ile
// vermek geliştirme modunda ÇALIŞMAZ — Vite, CSS'i HMR için JS modülüne çevirip
// text/javascript olarak sunar, tarayıcı da onu stylesheet olarak uygulamayı
// reddeder. Üretim build'i sorunsuz görünür, hata sadece dev'de ortaya çıkar.
import "./style.css";

import { createInput } from "./core/input";
import { createLoop } from "./core/loop";
import {
  BADGES,
  type BadgeDef,
  type BadgeGroup,
  type RunTrack,
  createRunTrack,
  evaluateBadges,
} from "./game/badges";
import { dailySeed, dayKey, randomSeed } from "./game/daily";
import {
  HEARTS,
  LEVELS,
  LEVELS_PER_WORLD,
  type Level,
  OPEN_WORLDS,
  SCENES,
  type Scene,
  currentLevel,
  levelOpen,
  recordStars,
  sceneFor,
  sceneWorld,
  starsOf,
  worldStars,
} from "./game/levels";
import { REPAIRS, canRepairAny, isFixed, isleDone, repair, starBalance } from "./game/isles";
import { chestProgress, chestReady, openChest } from "./game/chest";
import type { Score } from "./game/scoring";
import { SKINS, isUnlocked, skinById } from "./game/skins";
import { type RopeMode, T, WORLD_W, applyRope } from "./game/tuning";
import { World } from "./game/world";
import type { DeathCause, Mode } from "./game/world";
import {
  type Lang,
  badgeHint,
  badgeName,
  bandName,
  formatDay,
  getLang,
  onLangChange,
  setLang,
  skinName,
  t,
} from "./i18n";
import { ads } from "./platform/ads";
import { Audio } from "./platform/audio";
import { Haptics } from "./platform/haptics";
import { load, save } from "./platform/storage";
import { chest, goalIcon, star, tugi } from "./render/art";
import { BANDS, bandIndex } from "./render/bands";
import { MAP_POINTS } from "./render/stage";

const canvas = must<HTMLCanvasElement>("stage");
const g = canvas.getContext("2d", { alpha: false });
if (!g) throw new Error("Canvas 2D bağlamı alınamadı.");

const overlay = must<HTMLDivElement>("overlay");
const viewMain = must<HTMLDivElement>("view-main");
const tChest = must<HTMLButtonElement>("t-chest");
const viewChest = must<HTMLDivElement>("view-chest");
const chestTitle = must<HTMLHeadingElement>("chest-title");
const chestArt = must<HTMLCanvasElement>("chest-art");
const chestText = must<HTMLParagraphElement>("chest-text");
const chestPieces = must<HTMLParagraphElement>("chest-pieces");
const chestOpen = must<HTMLButtonElement>("chest-open");
const viewBadges = must<HTMLDivElement>("view-badges");
const viewStats = must<HTMLDivElement>("view-stats");
const ovTitle = must<HTMLHeadingElement>("ov-title");
const ovText = must<HTMLParagraphElement>("ov-text");
const ovStats = must<HTMLElement>("ov-stats");
const ovPrimary = must<HTMLButtonElement>("ov-primary");
const ovEndless = must<HTMLButtonElement>("ov-endless");
const viewMap = must<HTMLDivElement>("view-map");
const mapTitle = must<HTMLHeadingElement>("map-title");
const mapStars = must<HTMLParagraphElement>("map-stars");
const mapNodes = must<HTMLDivElement>("map-nodes");
const mapSoon = must<HTMLDivElement>("map-soon");
const mapBack = must<HTMLButtonElement>("map-back");
const mapPrev = must<HTMLButtonElement>("map-prev");
const mapNext = must<HTMLButtonElement>("map-next");
const mapIsle = must<HTMLButtonElement>("map-isle");
const viewIsle = must<HTMLDivElement>("view-isle");
const isleBack = must<HTMLButtonElement>("isle-back");
const isleTitle = must<HTMLHeadingElement>("isle-title");
const isleStars = must<HTMLParagraphElement>("isle-stars");
const isleGap = must<HTMLDivElement>("isle-gap");
const isleNote = must<HTMLParagraphElement>("isle-note");
const isleParts = must<HTMLDivElement>("isle-parts");
const lvIsle = must<HTMLButtonElement>("lv-isle");
const viewLevel = must<HTMLDivElement>("view-level");
const lvTitle = must<HTMLHeadingElement>("lv-title");
const lvStars = must<HTMLCanvasElement>("lv-stars");
const lvIcon = must<HTMLCanvasElement>("lv-icon");
const lvGoal = must<HTMLParagraphElement>("lv-goal");
const lvNote = must<HTMLParagraphElement>("lv-note");
const lvPrimary = must<HTMLButtonElement>("lv-primary");
const lvRetry = must<HTMLButtonElement>("lv-retry");
const lvMap = must<HTMLButtonElement>("lv-map");
const viewTalk = must<HTMLDivElement>("view-talk");
const talkBox = must<HTMLDivElement>("talk-box");
const talkName = must<HTMLParagraphElement>("talk-name");
const talkText = must<HTMLParagraphElement>("talk-text");
const talkSkip = must<HTMLButtonElement>("talk-skip");
const talkNext = must<HTMLButtonElement>("talk-next");
const ovDaily = must<HTMLButtonElement>("ov-daily");
const ovBadges = must<HTMLButtonElement>("ov-badges");
const ovStatsBtn = must<HTMLButtonElement>("ov-statsbtn");
const ovRevive = must<HTMLButtonElement>("ov-revive");
const ovSecondary = must<HTMLButtonElement>("ov-secondary");
const pauseBtn = must<HTMLButtonElement>("pause");
const soundBtn = must<HTMLButtonElement>("t-sound");
const hapticBtn = must<HTMLButtonElement>("t-haptic");
const langLabel = must<HTMLParagraphElement>("lang-label");
const langSelect = must<HTMLDivElement>("lang-select");
const settingsBtn = must<HTMLButtonElement>("t-settings");
const toast = must<HTMLDivElement>("toast");
const badgeList = must<HTMLDivElement>("badge-list");
const badgeCount = must<HTMLSpanElement>("badge-count");
const badgesTitle = must<HTMLSpanElement>("badges-title");
const balloonsTitle = must<HTMLHeadingElement>("balloons-title");
const statsTitle = must<HTMLHeadingElement>("stats-title");
const viewSettings = must<HTMLDivElement>("view-settings");
const settingsTitle = must<HTMLHeadingElement>("settings-title");
const settingsText = must<HTMLParagraphElement>("settings-text");
const settingsPrivacyBtn = must<HTMLButtonElement>("settings-privacy");
const safeProbe = must<HTMLDivElement>("safe-probe");
const ropeRow = must<HTMLDivElement>("rope-row");
const ropeLabel = must<HTMLParagraphElement>("rope-label");
const ropeSelect = must<HTMLDivElement>("rope-select");
const shakeLabel = must<HTMLParagraphElement>("shake-label");
const shakeSelect = must<HTMLDivElement>("shake-select");
const stageGap = must<HTMLDivElement>("stage-gap");
const skinList = must<HTMLDivElement>("skin-list");
const statList = must<HTMLElement>("stat-list");

const state = load();
const unlocked = new Set(state.badges);

setLang(state.lang);
applyRope(state.rope); // seçili ip uzunluğunu fiziğe uygula

const audio = new Audio();
const haptics = new Haptics();
audio.setEnabled(state.sound);
haptics.setEnabled(state.haptics);

const input = createInput(canvas);

// Reklamları native'de başlat (web/standalone'da sessizce no-op). GDPR onayı
// eklenti tarafından içeride istenir.
// iOS'ta ATT istemi AppDelegate'in uygulama-aktif akışında yerel olarak
// gösterilir. Küçük gecikme, reklam SDK'sını bu istemden sonra başlatır.
window.setTimeout(() => void ads.init(), 500);

// Koşu istatistikleri ölüm ANINDA değil, koşu KESİNLEŞİNCE (tekrar dene / menü)
// yazılır. Aksi halde "devam et" ile süren tek bir oyun birden çok kez sayılırdı.
let runCommitted = false;
let gamesSinceInterstitial = 0;
let lastInterstitialAt = 0;

// Açık tip şart: getBest kapanışı world'ü kendi başlatıcısı içinde okuyor.
const world: World = new World(
  input,
  audio,
  haptics,
  {
    onDeath: (cause, score, run, isRecord) => {
      if (world.level) finishLevel(world.level, 0);
      else showGameOver(cause, score, run, isRecord);
    },
    onBadges: unlockBadges,
    onWin: finishLevel,
  },
  (): number => (world.mode === "daily" ? state.dailyBest : state.best),
  () => state.stats,
  () => unlocked,
);
world.skin = skinById(state.skin);
world.motion = state.shake;

/** Cihaz pikseli / dünya birimi. Render dönüşümü mutlak olduğu için DPR bunun içindedir. */
let scale = 0;
let lastW = 0;
let lastH = 0;
let lastSafeTop = -1;

/**
 * Canvas boyutunu her karede CSS boyutuyla karşılaştırır, değiştiyse günceller.
 *
 * ResizeObserver veya tek seferlik boot çağrısı yeterli değil: ikisi de düzenin
 * ne zaman ölçüldüğüne bağlı ve gizli/arka plandaki sekmede teslim edilmiyor —
 * bu durumda canvas varsayılan 300×150'de takılı kalıyor. Karede yapılan
 * karşılaştırma hiçbir zamanlamaya bağlı değil ve boyut değişmediğinde bedava.
 */
function syncSize(): void {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (w === 0 || h === 0) return;

  // Safe-area, ekran boyutu değişmeden de değişebilir (yön değişimi, iOS'ta
  // gecikmeli uygulama), o yüzden boyutla birlikte o da karşılaştırılır.
  const safeTopPx = safeProbe.getBoundingClientRect().height;
  if (w === lastW && h === lastH && safeTopPx === lastSafeTop) return;

  lastW = w;
  lastH = h;
  lastSafeTop = safeTopPx;

  const dpr = Math.min(window.devicePixelRatio || 1, T.DPR_MAX);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  scale = canvas.width / WORLD_W;

  // Üst safe-area payını dünya birimine çevir; HUD bu kadar aşağıdan başlar,
  // yoksa skor çentiğin / Dynamic Island'ın altında kalıyor (iOS).
  const safeTopDb = (safeTopPx / w) * WORLD_W;

  // Genişlik her zaman 1080 DB; yükseklik cihaz oranına göre uzar.
  world.resize(WORLD_W * (h / w), safeTopDb);
}

/** Menüdeki boşluğu dünya birimine çevirir; karakterler tam oraya çizilir. */
function measureStage(): void {
  const gap = stageGap.getBoundingClientRect();
  if (gap.height === 0) return; // başka bir görünüm açık
  const top = canvas.getBoundingClientRect().top;
  const k = WORLD_W / canvas.clientWidth;
  world.menuStage.top = (gap.top - top) * k;
  world.menuStage.bottom = (gap.bottom - top) * k;
}

function measureIsle(): void {
  const gap = isleGap.getBoundingClientRect();
  if (gap.height === 0) return;
  const top = canvas.getBoundingClientRect().top;
  const k = WORLD_W / canvas.clientWidth;
  world.isleView.top = (gap.top - top) * k;
  world.isleView.bottom = (gap.bottom - top) * k;
}

/** Karakterler konuşma kutusunun hemen üstünde durur. */
function measureTalk(): void {
  const box = talkBox.getBoundingClientRect();
  if (box.height === 0) return;
  world.talkView.bottom =
    (box.top - canvas.getBoundingClientRect().top - 14) * (WORLD_W / canvas.clientWidth);
}

const loop = createLoop(
  (dt) => world.step(dt),
  (alpha, now) => {
    syncSize();
    if (world.phase === "menu") measureStage();
    else if (world.phase === "talk") measureTalk();
    else if (world.phase === "isle") measureIsle();
    if (scale > 0) world.render(g!, alpha, now, scale);
  },
);

// ------------------------------------------------------------------ rozetler

/**
 * Rozet açılışı akışı bölmez: ekranın üstünde 2 saniyelik bir şerit kayar,
 * oyun akmaya devam eder. 25–60 saniyelik bir oturumda oyunu durdurmak pahalıdır.
 */
function unlockBadges(fresh: BadgeDef[]): void {
  for (const def of fresh) {
    unlocked.add(def.id);

    const item = document.createElement("div");
    item.className = "toast__item";
    item.innerHTML = `${escapeHtml(badgeName(def.id))} <span>${escapeHtml(t().badgeToast)}</span>`;
    toast.append(item);
    window.setTimeout(() => item.remove(), 2700);
  }

  state.badges = [...unlocked];
  save(state);
  haptics.fire("medium");
}

function clearToasts(): void {
  toast.replaceChildren();
}

/** Kısa, akışı bölmeyen kullanıcı bildirimi. */
function showToast(message: string): void {
  const item = document.createElement("div");
  item.className = "toast__item";
  item.textContent = message;
  toast.append(item);
  window.setTimeout(() => item.remove(), 2700);
}

// -------------------------------------------------------------------- ekranlar

type View = "chest" | "map" | "isle" | "level" | "talk" | "main" | "badges" | "stats" | "settings";

/** view-main üzerindeki geçerli ekranı dile göre yeniden boyar (dil değişince). */
let repaint: () => void = () => {};

function showView(v: View): void {
  viewMain.hidden = v !== "main";
  // Ana menü sahnenin üstünde açık durur; diğer her ekran karartılmış kart olur.
  overlay.classList.toggle("overlay--menu", v === "main" && world.phase === "menu");
  overlay.classList.toggle("overlay--clear", v === "map" || v === "isle" || v === "talk");
  viewMap.hidden = v !== "map";
  viewIsle.hidden = v !== "isle";
  viewLevel.hidden = v !== "level";
  viewTalk.hidden = v !== "talk";
  viewChest.hidden = v !== "chest";
  viewBadges.hidden = v !== "badges";
  viewStats.hidden = v !== "stats";
  viewSettings.hidden = v !== "settings";
}

function showMenu(): void {
  world.enterMenu();
  world.friends = state.story.seen.includes("finale");
  clearToasts();
  overlay.hidden = false;
  pauseBtn.hidden = true;
  showView("main");
  repaint = paintMenu;
  paintMenu();
}

function showSettings(): void {
  showView("settings");
  settingsTitle.textContent = t().settings;
  settingsText.textContent = "";
  settingsPrivacyBtn.textContent = t().privacy;
  renderLang();
  renderShake();
}

/** Ekran sarsıntısı Açık/Kapalı. */
function renderShake(): void {
  shakeLabel.textContent = t().shake;
  shakeSelect.replaceChildren();
  for (const on of [true, false]) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "rope-opt";
    btn.textContent = on ? t().on : t().off;
    btn.setAttribute("aria-pressed", String(state.shake === on));
    btn.addEventListener("click", () => {
      state.shake = on;
      world.motion = on;
      save(state);
      audio.click();
      renderShake();
    });
    shakeSelect.append(btn);
  }
}

/** Dil seçici (Türkçe / English). Ayarlar ekranında. */
function renderLang(): void {
  langLabel.textContent = t().language;
  const opts: Array<[Lang, string]> = [
    ["tr", "Türkçe"],
    ["en", "English"],
  ];
  langSelect.replaceChildren();
  for (const [code, name] of opts) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "rope-opt";
    btn.textContent = name;
    btn.setAttribute("aria-pressed", String(getLang() === code));
    btn.addEventListener("click", () => {
      if (getLang() === code) return;
      state.lang = code;
      save(state);
      audio.click();
      setLang(code); // dinleyiciler → applyChrome + repaint
      renderLang();
    });
    langSelect.append(btn);
  }
}

/** İp uzunluğu seçici (Kısa/Orta/Uzun). Seçim fiziğe uygulanır ve kaydedilir. */
function renderRope(): void {
  ropeLabel.textContent = t().ropeLabel;
  const opts: Array<[RopeMode, string]> = [
    ["short", t().ropeShort],
    ["medium", t().ropeMedium],
    ["long", t().ropeLong],
  ];
  ropeSelect.replaceChildren();
  for (const [mode, name] of opts) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "rope-opt";
    btn.textContent = name;
    btn.setAttribute("aria-pressed", String(state.rope === mode));
    btn.addEventListener("click", () => {
      if (state.rope === mode) return;
      state.rope = mode;
      applyRope(mode); // T.ROPE_LEN/K_TAUT/C_TAUT'u değiştirir; fizik canlı okur
      save(state);
      audio.click();
      renderRope();
    });
    ropeSelect.append(btn);
  }
}

function paintMenu(): void {
  ovTitle.textContent = "Tugloon";
  ovText.textContent = state.onboarded ? t().taglineReturn : t().taglineFirst;

  ovStats.hidden = state.best === 0;
  if (state.best > 0) {
    ovStats.innerHTML =
      statCell(t().record, state.best, true) +
      statCell(t().bestCombo, state.bestCombo) +
      statCell(t().badge, `${unlocked.size}/${BADGES.length}`);
  }

  ovPrimary.textContent = t().story;
  ovEndless.hidden = false;
  ovEndless.textContent = t().endless;
  ovRevive.hidden = true;
  // İp seçimi yalnızca ana menüde: oyun sonu / duraklat ekranlarında yer kaplamasın.
  ropeRow.hidden = false;
  renderRope();
  ovDaily.hidden = false;
  ovDaily.textContent = dailyLabel();
  ovBadges.hidden = false;
  ovBadges.textContent = t().badges;
  ovStatsBtn.hidden = false;
  ovStatsBtn.textContent = t().stats;
  ovSecondary.hidden = true;
  toggles(true);
  tChest.hidden = false;
  tChest.textContent = t().chest;
  tChest.classList.toggle("is-ready", chestGoal() !== null && chestReady(state.chest, dayKey()));
}

function dailyLabel(): string {
  const today = dayKey();
  return state.dailyDay === today && state.dailyBest > 0
    ? `${t().daily} · ${state.dailyBest}`
    : t().daily;
}

function startRun(mode: Mode): void {
  audio.unlock();
  audio.resume();
  clearToasts();
  runCommitted = false;

  const today = dayKey();
  if (mode === "daily" && state.dailyDay !== today) {
    state.dailyDay = today;
    state.dailyBest = 0;
    save(state);
  }

  world.start({
    mode,
    seed: mode === "daily" ? dailySeed(today) : randomSeed(),
  });
  enterPlay();
}

/** Katmanı kapatıp oyunu öne alır. */
function enterPlay(): void {
  overlay.hidden = true;
  pauseBtn.hidden = false;
  toggles(false);
  canvas.focus();
}

// --------------------------------------------------------------------- hikaye

let shownWorld = 0;

/** Haritayı açar. Dünya verilmezse sıradaki bölümün dünyası. */
function openMap(world_ = LEVELS[currentLevel(state.story)]!.world): void {
  world.enterScene("map");
  clearToasts();
  overlay.hidden = false;
  pauseBtn.hidden = true;
  shownWorld = world_;
  showView("map");
  repaint = paintMap;
  paintMap();
}

function paintMap(): void {
  const open = shownWorld < OPEN_WORLDS;
  const got = worldStars(state.story, shownWorld);
  const max = LEVELS_PER_WORLD * HEARTS;
  const here = currentLevel(state.story);

  world.mapView = {
    world: shownWorld,
    open,
    here: LEVELS[here]!.world === shownWorld ? here % LEVELS_PER_WORLD : null,
    vivid: open ? 0.4 + (0.6 * got) / max : 0.35,
    fixed: state.story.repairs[shownWorld] ?? 0,
  };

  mapBack.textContent = t().menu;
  mapTitle.textContent = bandName(shownWorld);
  mapStars.textContent = open ? `★ ${got}/${max}` : t().soon;
  mapPrev.hidden = shownWorld === 0;
  mapNext.hidden = shownWorld === BANDS.length - 1;
  mapPrev.setAttribute("aria-label", t().prevWorld);
  mapNext.setAttribute("aria-label", t().nextWorld);
  mapSoon.hidden = open;
  mapSoon.textContent = t().soonText;
  // Bir dünyaya gelmeden adası onarılamaz.
  mapIsle.hidden = !open || !levelOpen(state.story, shownWorld * LEVELS_PER_WORLD);
  mapIsle.textContent = isleDone(state.story, shownWorld) ? t().seeIsle : t().repairIsle;
  // Yıldız yetiyorsa altın renkte ve hareketli: gidilecek yer belli olsun.
  mapIsle.classList.toggle("is-ready", open && canRepairAny(state.story, shownWorld));
  mapNodes.replaceChildren();
  if (!open) return;

  MAP_POINTS.forEach(([x, y], i) => {
    const index = shownWorld * LEVELS_PER_WORLD + i;
    const stars = starsOf(state.story, index);
    const unlocked_ = levelOpen(state.story, index);
    const node = document.createElement("button");
    node.type = "button";
    node.className = `node ${stars > 0 ? "is-done" : unlocked_ ? "is-here" : "is-locked"}`;
    node.style.left = `${x * 100}%`;
    node.style.top = `${y * 100}%`;
    node.textContent = String(index + 1);
    node.setAttribute(
      "aria-label",
      `${t().level(index + 1)}, ${unlocked_ ? t().starsLabel(stars) : t().levelLocked}`,
    );
    if (stars > 0) {
      const c = document.createElement("canvas");
      c.width = 192;
      c.height = 72;
      drawStars(c, stars);
      node.append(c);
    }
    node.addEventListener("click", () => {
      audio.unlock();
      audio.click();
      if (unlocked_) showLevel(LEVELS[index]!);
      else {
        clearToasts();
        showToast(t().levelLocked);
      }
    });
    mapNodes.append(node);
  });
}

/** Ada onarım ekranı. */
function openIsle(w: number): void {
  if (isleDone(state.story, w) && isleScenePending(w)) {
    // Son onarımdan sonra sahne gelmeden çıkılmış: hediye kaçmasın.
    finishIsle(w);
    return;
  }
  world.enterScene("isle");
  shownWorld = w;
  overlay.hidden = false;
  pauseBtn.hidden = true;
  clearToasts();
  world.isleView.world = w;
  world.isleView.fixed = state.story.repairs[w] ?? 0;
  world.isleView.fresh = null;
  world.isleView.done = isleDone(state.story, w);
  let note = world.isleView.done ? t().repairDone : t().repairHint;
  let busy = false;

  const paint = (): void => {
    const have = starBalance(state.story);
    const parts = REPAIRS[w]!;
    const count = parts.filter((_, i) => isFixed(state.story, w, i)).length;
    world.mapView.world = w;
    world.mapView.vivid = 0.4 + (0.6 * count) / parts.length;

    isleBack.textContent = t().map;
    isleTitle.textContent = bandName(w);
    isleStars.textContent = `★ ${have}`;
    isleNote.textContent = note;
    isleParts.replaceChildren();
    parts.forEach((r, i) => {
      const done = isFixed(state.story, w, i);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `part ${done ? "is-done" : r.cost <= have ? "is-ready" : "is-short"}`;
      const name = t().partName[r.id];
      btn.innerHTML = `<b>${escapeHtml(name)}</b><span>${done ? "✓" : `★ ${r.cost}`}</span>`;
      btn.setAttribute("aria-label", `${name}, ${done ? t().fixedLabel : t().costLabel(r.cost)}`);
      btn.disabled = done;
      btn.addEventListener("click", () => {
        audio.unlock();
        if (busy) return;
        const lacking = r.cost - starBalance(state.story);
        if (!repair(state.story, w, i)) {
          audio.click();
          note = t().repairShort(lacking);
          paint();
          return;
        }
        save(state);
        const all = isleDone(state.story, w);
        note = all ? t().repairDone : `${name} ${t().fixedLabel}!`;
        world.celebrateRepair(i, all);
        paint();
        if (all) {
          busy = true;
          window.setTimeout(() => {
            // Bu arada haritaya dönüldüyse sahne, adaya tekrar girince oynar.
            if (world.phase === "isle" && isleScenePending(w)) finishIsle(w);
          }, 2600);
        }
      });
      isleParts.append(btn);
    });
  };
  showView("isle");
  repaint = paint;
  paint();
}

function isleScenePending(w: number): boolean {
  const scene = SCENES.find((s) => s.restored === w);
  return scene !== undefined && !state.story.seen.includes(scene.id);
}

/** Ada bitti: kısa sahne, sonra kostüm hediyesi. */
function finishIsle(w: number): void {
  const gift = SKINS.find((s) => s.island === w);
  const show = (): void => {
    if (gift) {
      state.skin = gift.id;
      world.skin = gift;
      save(state);
    }
    openIsle(w);
    if (gift) showToast(t().newCostume(skinName(gift.id)));
  };
  const scene = SCENES.find((s) => s.restored === w);
  if (scene) {
    // Kostüm sahnede üstünde olsun: metin ondan söz ediyor.
    if (gift) world.skin = gift;
    showTalk(scene, show);
  } else show();
}

/** Üç yıldızı tuvale çizer; ortadaki hafif büyük ve yukarıdadır. */
function drawStars(c: HTMLCanvasElement, n: number): void {
  const ctx = c.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, c.width, c.height);
  const u = c.height;
  for (const i of [0, 2, 1]) {
    const on = i < n;
    star(
      ctx, c.width / 2 + (i - 1) * u * 0.82, u * (i === 1 ? 0.46 : 0.58), u * (i === 1 ? 0.38 : 0.31),
      on ? "#ffd02e" : "#4d2391", on ? "#e08a00" : "#34107a",
    );
  }
}

/** Bölüm kartındaki uyarı: tek tehlikede ne yapılacağı, birden fazlaysa listesi. */
function dangerHint(level: Level): string {
  const list = (["wind", "dark", "bolts", "birds"] as const).filter((k) => level[k] > 0);
  if (list.length > 1) return t().mixHint(list.map((k) => t().dangerName[k]));
  switch (list[0]) {
    case "wind": return t().windHint;
    case "dark": return t().nightHint;
    case "bolts": return t().boltHint;
    case "birds": return t().birdHint;
    default: return t().heartsHint;
  }
}

/** Bölüm kartı. `result` verilirse sonuç (0 = kaybetti), yoksa başlangıç kartı. */
function showLevel(level: Level, result: number | null = null): void {
  overlay.hidden = false;
  showView("level");
  const n = level.index + 1;
  const done = world.progress;

  repaint = () => {
    const best = starsOf(state.story, level.index);
    const next = LEVELS[level.index + 1];
    const won = result !== null && result > 0;

    lvTitle.textContent = won ? t().levelWon : result === 0 ? t().levelLost : t().level(n);
    drawStars(lvStars, result ?? best);
    lvStars.setAttribute("aria-label", t().starsLabel(result ?? best));
    const ctx = lvIcon.getContext("2d");
    if (ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, 128, 128);
      ctx.translate(64, 64);
      ctx.scale(1.12, 1.12);
      goalIcon(ctx, level.goal, world.skin);
    }
    lvGoal.textContent = t().goalText[level.goal](level.count);
    lvNote.textContent = won
      ? t().winText[(result as 1 | 2 | 3) - 1]!
      : result === 0
        ? t().almost(Math.min(done, level.count), level.count)
        : dangerHint(level);

    lvPrimary.textContent = won ? (next ? t().next : t().go) : result === 0 ? t().retry : t().play;
    lvPrimary.onclick = () => {
      audio.unlock();
      audio.click();
      if (won) afterWin(level);
      else void replay(level, result !== null);
    };
    lvIsle.hidden = !(won && canRepairAny(state.story, level.world));
    lvIsle.textContent = t().repairIsle;
    lvIsle.onclick = () => {
      audio.click();
      openIsle(level.world);
    };
    lvRetry.hidden = !won;
    lvRetry.textContent = t().retry;
    lvRetry.onclick = () => {
      audio.click();
      void replay(level, true);
    };
    lvMap.textContent = t().map;
    lvMap.onclick = () => {
      audio.click();
      openMap(level.world);
    };
  };
  repaint();
  lvPrimary.focus({ preventScroll: true });
}

/** Kazanınca: varsa kapanış sahnesi, sonra sıradaki bölümün kartı ya da harita. */
function afterWin(level: Level): void {
  const go = (): void => {
    const next = LEVELS[level.index + 1];
    openMap(next?.world ?? level.world);
    if (next) showLevel(next);
  };
  const scene = sceneFor(state.story, "after", level.index);
  if (scene) showTalk(scene, go);
  else go();
}

async function replay(level: Level, afterRun: boolean): Promise<void> {
  if (afterRun) await maybeShowInterstitial();
  const scene = sceneFor(state.story, "before", level.index);
  if (scene) showTalk(scene, () => startLevel(level));
  else startLevel(level);
}

function startLevel(level: Level): void {
  audio.unlock();
  audio.resume();
  clearToasts();
  runCommitted = false;
  world.start({ mode: "story", seed: level.seed, level });
  enterPlay();
}

/** Bölüm bitti. Yıldız hemen kaydedilir; kart kısa kutlamadan sonra gelir. */
function finishLevel(level: Level, stars: number): void {
  pauseBtn.hidden = true;
  if (stars > 0) recordStars(state.story, level.index, stars);
  commitRun(); // kaydı da yazar
  window.setTimeout(() => showLevel(level, stars), stars > 0 ? T.WIN_TIME * 1000 : 800);
}

/** Konuşma sahnesi. Bitince ya da geçilince `then` çalışır ve bir daha gösterilmez. */
function showTalk(scene: Scene, then: () => void): void {
  world.talkView.world = sceneWorld(scene);
  world.enterScene("talk");
  overlay.hidden = false;
  pauseBtn.hidden = true;
  let line = 0;

  const finish = (): void => {
    if (!state.story.seen.includes(scene.id)) state.story.seen.push(scene.id);
    save(state);
    then();
  };
  repaint = () => {
    const who = scene.speakers[line]!;
    world.talkView.speaker = who;
    world.talkView.happy = scene.happy === true || state.story.seen.includes("finale");
    talkBox.dataset.who = who;
    talkName.textContent = t().speakers[who];
    talkText.textContent = t().scenes[scene.id][line] ?? "";
    talkSkip.textContent = t().skip;
    talkNext.textContent = t().go;
  };
  talkNext.onclick = () => {
    audio.unlock();
    audio.click();
    line++;
    if (line < scene.speakers.length) repaint();
    else finish();
  };
  talkSkip.onclick = () => {
    audio.click();
    finish();
  };
  showView("talk");
  repaint();
  talkNext.focus({ preventScroll: true });
}

// ------------------------------------------------------------- günlük sandık

/** Sandıktan çıkan kostümler, açılış sırasıyla. */
const CHEST_SKINS = SKINS.filter((s) => s.chests !== undefined);
const CHEST_GOALS = CHEST_SKINS.map((s) => s.chests!);

function chestGoal(): ReturnType<typeof chestProgress> {
  return chestProgress(state.chest.count, CHEST_GOALS);
}

/** @param gift Az önce tamamlanan kostüm (varsa sandığın üstünde gösterilir). */
function drawChest(open: number, gift: (typeof SKINS)[number] | null): void {
  const g = chestArt.getContext("2d");
  if (!g) return;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, chestArt.width, chestArt.height);
  if (open === 0) {
    chest(g, 260, 235, 2.4, 0);
    return;
  }
  chest(g, 260, 310, 1.75, open);
  if (gift) tugi(g, 260, 130, 82, gift, { mood: "happy" });
  else star(g, 260, 130, 62);
}

function showChest(): void {
  showView("chest");
  let opened = false;
  let gift: (typeof SKINS)[number] | null = null;

  repaint = () => {
    const goal = chestGoal();
    const ready = goal !== null && chestReady(state.chest, dayKey());
    chestTitle.textContent = t().chestTitle;
    chestText.textContent = gift
      ? t().newCostume(skinName(gift.id))
      : goal === null
        ? t().chestAll
        : ready
          ? t().chestReady
          : state.chest.opened === dayKey() ? t().chestTomorrow : t().chestLocked;
    chestPieces.textContent = goal
      ? t().chestPieces(skinName(CHEST_SKINS[goal.index]!.id), goal.have, goal.need)
      : "";
    chestOpen.hidden = !ready;
    chestOpen.textContent = t().chestOpen;
    drawChest(opened ? 1 : 0, gift);
  };
  chestOpen.onclick = () => {
    audio.unlock();
    if (!openChest(state.chest, dayKey())) return;
    opened = true;
    gift = CHEST_SKINS.find((s) => s.chests === state.chest.count) ?? null;
    if (gift) {
      state.skin = gift.id;
      world.skin = gift;
    }
    save(state);
    audio.win();
    haptics.fire("medium");
    // Sınıfı yeniden takmak animasyonu baştan başlatır.
    chestArt.classList.remove("is-open");
    void chestArt.offsetWidth;
    chestArt.classList.add("is-open");
    repaint();
  };
  chestArt.classList.remove("is-open");
  repaint();
}

tChest.addEventListener("click", () => {
  audio.unlock();
  audio.click();
  showChest();
});

ovEndless.addEventListener("click", () => {
  audio.unlock();
  audio.click();
  startRun("endless");
});
mapIsle.addEventListener("click", () => {
  audio.unlock();
  audio.click();
  openIsle(shownWorld);
});
isleBack.addEventListener("click", () => {
  audio.click();
  openMap(world.isleView.world);
});
mapBack.addEventListener("click", () => {
  audio.click();
  showMenu();
});
for (const [btn, step] of [[mapPrev, -1], [mapNext, 1]] as const) {
  btn.addEventListener("click", () => {
    audio.click();
    shownWorld += step;
    paintMap();
  });
}

/**
 * Koşuyu kesinleştirir: istatistik/rekor yazar, kümülatif rozetleri değerlendirir.
 * Koşu başına EN FAZLA bir kez çalışır — "devam et" ile süren oyun tek sayılır.
 * Oyuncu ölümden sonra tekrar/menü seçtiğinde ya da uygulama kapandığında çağrılır.
 */
function commitRun(): void {
  if (runCommitted) return;
  runCommitted = true;

  const score = world.score;
  const run = world.run;
  const daily = world.mode === "daily";

  state.stats.games++;
  state.stats.totalBarriers += run.passed;
  state.stats.totalPerfects += run.perfects;
  state.stats.totalDrops += world.drops;
  state.stats.longestCombo = Math.max(state.stats.longestCombo, run.bestCombo);
  // Hikaye bölümleri kendi yıldızını yazar; rekor ve gökyüzü sonsuz moda aittir.
  const story = world.level !== null;
  if (!story) state.stats.bestBand = Math.max(state.stats.bestBand, bandIndex(run.passed));

  if (story) {
    /* rekor yok */
  } else if (daily) {
    state.dailyBest = Math.max(state.dailyBest, score.points);
  } else {
    state.best = Math.max(state.best, score.points);
  }
  if (!story) state.bestCombo = Math.max(state.bestCombo, score.bestCombo);
  if (!state.onboarded) state.onboarded = true;
  state.chest.played = dayKey();
  save(state);

  // Kümülatif rozetler (100 oyun, 1000 bariyer) ancak sayaçlar artınca tetiklenir.
  const fresh = evaluateBadges(story ? createRunTrack() : run, state.stats, unlocked);
  if (fresh.length > 0) unlockBadges(fresh);

  gamesSinceInterstitial++;
}

/** Geçiş reklamını yalnızca gating koşulları sağlanırsa gösterir. */
async function maybeShowInterstitial(): Promise<void> {
  if (!ads.available) return;
  if (state.stats.games < T.ADS_MIN_GAMES) return;
  if (gamesSinceInterstitial < T.ADS_INTERSTITIAL_EVERY) return;
  const now = Date.now();
  if (now - lastInterstitialAt < T.ADS_MIN_INTERVAL_MS) return;

  lastInterstitialAt = now;
  gamesSinceInterstitial = 0;
  await ads.showInterstitial();
}

function showGameOver(cause: DeathCause, score: Score, _run: RunTrack, isRecord: boolean): void {
  const daily = world.mode === "daily";
  pauseBtn.hidden = true;

  // Çizim ayrı: istatistik yazımı artık commitRun'da (tekrar/menü kararında).
  const paint = (): void => {
    overlay.hidden = false;
    showView("main");
    clearToasts();

    ovTitle.textContent = isRecord ? t().newRecord : t().gameOver;
    ovText.textContent = daily
      ? `${t().daily} · ${formatDay(state.dailyDay)}`
      : cause === "wall"
        ? t().hitWall
        : t().hitBarrier;

    ovStats.hidden = false;
    ovStats.innerHTML =
      statCell(t().score, score.points, isRecord) +
      // Rekor ancak koşu kesinleşince yazılır; ekranda bu koşu da hesaba katılır.
      statCell(
        daily ? t().today : t().record,
        Math.max(score.points, daily ? state.dailyBest : state.best),
      ) +
      statCell(t().combo, score.bestCombo);

    // Ödüllü "devam et": yalnızca skor değerse ve reklam hazırsa önerilir.
    ovRevive.hidden = !(world.canRevive && ads.available);
    ovRevive.textContent = t().reviveButton;

    ovPrimary.textContent = t().retry;
    ropeRow.hidden = true;
    ovEndless.hidden = true;
    ovDaily.hidden = true;
    ovBadges.hidden = true;
    ovStatsBtn.hidden = true;
    ovSecondary.hidden = false;
    ovSecondary.textContent = t().menu;
    toggles(true);
  };

  repaint = paint;
  // 0.8 s sonuç animasyonu, sonra tek dokunuşla tekrar (GDD §9).
  window.setTimeout(paint, 800);
}

function showPause(): void {
  world.pause();
  overlay.hidden = false;
  showView("main");
  pauseBtn.hidden = true;
  repaint = paintPause;
  paintPause();
}

function paintPause(): void {
  ovTitle.textContent = t().paused;
  ovText.textContent = "";
  ovStats.hidden = true;
  ovPrimary.textContent = t().resume;
  ovRevive.hidden = true;
  ropeRow.hidden = true;
  ovEndless.hidden = true;
  ovDaily.hidden = true;
  ovBadges.hidden = true;
  ovStatsBtn.hidden = true;
  ovSecondary.hidden = false;
  ovSecondary.textContent = world.level ? t().map : t().menu;
  toggles(true);
}

function statCell(label: string, value: number | string, record = false): string {
  return `<div><dt>${escapeHtml(label)}</dt><dd${record ? ' class="is-record"' : ""}>${escapeHtml(String(value))}</dd></div>`;
}

function toggles(visible: boolean): void {
  soundBtn.hidden = !visible;
  hapticBtn.hidden = !visible;
  settingsBtn.hidden = !visible;
  soundBtn.textContent = t().sound;
  hapticBtn.textContent = t().vibration;
  soundBtn.setAttribute("aria-pressed", String(state.sound));
  hapticBtn.setAttribute("aria-pressed", String(state.haptics));
}

// ------------------------------------------------------------- alt ekranlar

function renderBadges(): void {
  badgesTitle.textContent = t().badges;
  balloonsTitle.textContent = t().balloons;
  badgeCount.textContent = `${unlocked.size}/${BADGES.length}`;
  badgeList.replaceChildren();

  const groups: BadgeGroup[] = ["irtifa", "ustalik", "cesaret", "yolculuk"];
  for (const group of groups) {
    const label = document.createElement("p");
    label.className = "group-label";
    label.textContent = t().groups[group];
    badgeList.append(label);

    for (const def of BADGES.filter((b) => b.group === group)) {
      const has = unlocked.has(def.id);
      const row = document.createElement("div");
      row.className = `badge-row ${has ? "is-unlocked" : "is-locked"}`;
      row.innerHTML =
        `<div class="badge-row__mark">${has ? "✓" : "·"}</div>` +
        `<div class="badge-row__name">${escapeHtml(badgeName(def.id))}</div>` +
        `<div class="badge-row__hint">${escapeHtml(badgeHint(def.id))}</div>`;
      badgeList.append(row);
    }
  }

  renderSkins();
}

function renderSkins(): void {
  skinList.replaceChildren();

  for (const skin of SKINS) {
    const open = isUnlocked(skin, unlocked.size, (w) => isleDone(state.story, w), state.chest.count);
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "skin-cell";
    cell.disabled = !open;
    cell.setAttribute("aria-pressed", String(state.skin === skin.id));
    cell.innerHTML =
      `<canvas class="skin-cell__ball" width="128" height="144" aria-hidden="true"></canvas>` +
      `<span class="skin-cell__name">${escapeHtml(skinName(skin.id))}</span>` +
      `<span class="skin-cell__req">${open ? t().open : skin.chests !== undefined ? t().needChests(skin.chests) : skin.island !== undefined ? t().needIsland(bandName(skin.island)) : t().needBadges(skin.need)}</span>`;

    const face = cell.querySelector("canvas")?.getContext("2d");
    if (face) tugi(face, 64, 64, 52, skin);

    cell.addEventListener("click", () => {
      if (!open) return;
      state.skin = skin.id;
      world.skin = skin;
      save(state);
      audio.click();
      renderSkins();
    });

    skinList.append(cell);
  }
}

function renderStats(): void {
  statsTitle.textContent = t().statistics;
  const s = state.stats;
  const rate = s.totalBarriers > 0 ? Math.round((s.totalPerfects / s.totalBarriers) * 100) : 0;

  const rows: Array<[string, number | string]> = [
    [t().storyStars, `${LEVELS.reduce((n, l) => n + starsOf(state.story, l.index), 0)}/${LEVELS.length * HEARTS}`],
    [t().totalGames, s.games],
    [t().totalBarriers, s.totalBarriers],
    [t().totalDrops, s.totalDrops],
    [t().recordScore, state.best],
    [t().longestCombo, s.longestCombo],
    [t().perfectRate, t().percent(rate)],
    [t().highestSky, bandName(s.bestBand)],
    [t().badge, `${unlocked.size}/${BADGES.length}`],
  ];

  statList.innerHTML = rows
    .map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(String(v))}</dd></div>`)
    .join("");
}

// -------------------------------------------------------------------- olaylar

ovPrimary.addEventListener("click", () => {
  audio.unlock();
  audio.click();
  if (world.phase === "paused") {
    overlay.hidden = true;
    pauseBtn.hidden = false;
    world.resume();
    loop.resync();
    canvas.focus();
    return;
  }

  if (world.phase === "menu") {
    openMap();
    return;
  }

  const wasDead = world.phase === "dead";
  const mode = wasDead ? world.mode : "endless";
  if (wasDead) commitRun();

  // Geçiş reklamı (gösterilecekse) tekrar başlamadan önce; genelde no-op ve anlık.
  void (async () => {
    if (wasDead) await maybeShowInterstitial();
    startRun(mode);
  })();
});

ovRevive.addEventListener("click", () => {
  audio.unlock();
  audio.click();
  ovRevive.disabled = true;
  void (async () => {
    const rewarded = await ads.showRewarded();
    ovRevive.disabled = false;
    if (rewarded !== "rewarded") {
      showToast(rewarded === "unavailable" ? t().adNotReady : t().adNotCompleted);
      return;
    }
    overlay.hidden = true;
    pauseBtn.hidden = false;
    toggles(false);
    world.revive();
    loop.resync();
    canvas.focus();
  })();
});

ovDaily.addEventListener("click", () => {
  audio.unlock();
  audio.click();
  startRun("daily");
});

ovBadges.addEventListener("click", () => {
  audio.click();
  renderBadges();
  showView("badges");
});

ovStatsBtn.addEventListener("click", () => {
  audio.click();
  renderStats();
  showView("stats");
});

// Gizlilik politikası ana menüyü kalabalıklaştırmadan ayarlardan erişilebilir.
settingsPrivacyBtn.addEventListener("click", () => {
  window.open("https://tahacimen.github.io/Tugloon/privacy.html", "_blank", "noopener,noreferrer");
});

for (const btn of document.querySelectorAll<HTMLButtonElement>("[data-back]")) {
  btn.addEventListener("click", () => {
    audio.click();
    showView("main");
  });
}

ovSecondary.addEventListener("click", () => {
  audio.click();
  // Oyun sonundan menüye dönerken koşuyu kesinleştir (tekrar seçilmediyse).
  if (world.phase === "dead") commitRun();
  // Hikayede duraklatınca haritaya dönülür; yarım kalan bölüm sayılmaz.
  if (world.phase === "paused" && world.level) openMap(world.level.world);
  else showMenu();
});

pauseBtn.addEventListener("click", () => {
  audio.click();
  showPause();
});

soundBtn.addEventListener("click", () => {
  state.sound = !state.sound;
  audio.setEnabled(state.sound);
  save(state);
  toggles(true);
  if (state.sound) audio.click();
});

hapticBtn.addEventListener("click", () => {
  state.haptics = !state.haptics;
  haptics.setEnabled(state.haptics);
  save(state);
  toggles(true);
  haptics.fire("selection");
});

settingsBtn.addEventListener("click", () => {
  showSettings();
});

// Dil değişince: sabit etiketler, geçerli ekran ve back butonları yeniden yazılır.
onLangChange(() => {
  document.documentElement.lang = getLang();
  applyChrome();
  repaint();
  // Açık olan alt ekranlar da yeni dile göre yeniden yazılır.
  if (!viewSettings.hidden) {
    settingsTitle.textContent = t().settings;
    settingsPrivacyBtn.textContent = t().privacy;
    renderLang();
    renderShake();
  }
  if (!viewBadges.hidden) renderBadges();
  if (!viewStats.hidden) renderStats();
});

/** Ekrandan bağımsız sabit metinler (back butonları, geri butonu vb.). */
function applyChrome(): void {
  for (const btn of document.querySelectorAll<HTMLButtonElement>("[data-back]")) {
    btn.textContent = t().back;
  }
  pauseBtn.setAttribute("aria-label", t().paused);
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (world.phase === "play") showPause();
    else audio.suspend();
    // Oyun sonu ekranındayken uygulama kapanırsa koşu istatistiği kaybolmasın.
    if (world.phase === "dead") commitRun();
  }
  loop.resync();
});

// ---------------------------------------------------------------- önyükleme
//
// Boyutlandırma render döngüsünde yapılıyor (syncSize) — burada ayrıca
// resize/orientationchange dinlemeye gerek yok.

document.documentElement.lang = getLang();
applyChrome();
showMenu();

// İlk kareyi senkron çiz. requestAnimationFrame arka plandaki bir sekmede hiç
// tetiklenmez; bu olmadan oyun sekmeye geçilene kadar siyah bir dikdörtgen
// olarak duruyor. Düzen henüz ölçülmemişse scale 0 kalır ve döngü devralır.
syncSize();
if (scale > 0) world.render(g, 0, performance.now(), scale);

loop.start();

function must<E extends HTMLElement>(id: string): E {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} bulunamadı`);
  return el as E;
}

function escapeHtml(s: string): string {
  return s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );
}
