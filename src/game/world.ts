import type { Input } from "../core/input";
import { createRng } from "../core/rng";
import { bandName, powerName, t } from "../i18n";
import { GATE_COLORS, ISLE_PARTS, rainbow } from "../render/art";
import { BAND_GATES, bandIndex, mixBands } from "../render/bands";
import { drawBalloon, drawBarrier, drawItem, drawPowerAura, drawRope } from "../render/entities";
import { type HudState, type Shout, drawHud, drawPopups, drawShouts } from "../render/hud";
import { Parallax } from "../render/parallax";
import { Particles } from "../render/particles";
import {
  type IsleView, type MapView, type TalkView, drawIsleScene, drawMap, drawMenuStage, drawTalk, islePlace,
} from "../render/stage";
import { drawHazard } from "../render/hazards";
import { drawNight } from "../render/night";
import { drawBlower, drawWind, drawWindArrows } from "../render/wind";
import type { Audio } from "../platform/audio";
import type { Haptics } from "../platform/haptics";
import {
  type Balloon,
  balloonRenderX,
  confine,
  createBalloon,
  hitsWall,
  resetBalloon,
  stepBalloon,
  wallGap,
} from "./balloon";
import {
  type BadgeDef,
  FAST_PERFECT_SPEED,
  NEAR_WALL_DIST,
  type RunTrack,
  type Stats,
  createRunTrack,
  evaluateBadges,
  resetRunTrack,
} from "./badges";
import { type Barrier, BarrierField } from "./barriers";
import { type Item, ItemField, type PowerKind } from "./items";
import { HEARTS, type Level } from "./levels";
import { balloonHitsBarrier } from "./collision";
import { type Score, createScore, registerDrop, registerPass, registerSmash, resetScore } from "./scoring";
import { DEFAULT_SKIN, type Skin } from "./skins";
import { type Hazard, HazardField, birdX, hazardReach } from "./hazards";
import { Night } from "./night";
import { Wind } from "./wind";
import { ENDLESS, T, WORLD_W, comboMultiplier } from "./tuning";

export type Phase = "menu" | "map" | "talk" | "isle" | "play" | "paused" | "dead" | "won";
export type DeathCause = "barrier" | "wall";
export type Mode = "endless" | "daily" | "story";

export interface WorldEvents {
  onDeath(cause: DeathCause, score: Score, run: RunTrack, isRecord: boolean): void;
  /** Koşu sırasında rozet açıldı — akışı bölmeden şerit göster. */
  onBadges(badges: BadgeDef[]): void;
  /** Hikaye bölümü bitti; yıldız = kalan can. */
  onWin?(level: Level, stars: number): void;
}

export interface StartOptions {
  mode: Mode;
  seed: number;
  /** Yalnızca `mode: "story"` için. */
  level?: Level;
}

/**
 * Oyun dünyası: durum makinesi + fizik + render orkestrasyonu.
 *
 * "menu" fazında balon canlıdır ama ölümsüzdür — menü statik bir ekran değil,
 * arka planda süzülen canlı bir sahnedir (GDD §9).
 */
export class World {
  phase: Phase = "menu";
  mode: Mode = "endless";
  readonly score: Score = createScore();
  readonly run: RunTrack = createRunTrack();
  skin: Skin = DEFAULT_SKIN;
  /** Ayarlardan kapatılabilir: ekran sarsıntısı, yakınlaşma ve vuruş anı. */
  motion = true;
  /** Hikaye bitti: Gümbür menüde artık gülüyor. */
  friends = false;
  /** Menüde karakterlerin duracağı boşluk (DB) — arayüzden ölçülür. */
  menuStage = { top: 300, bottom: 900 };
  /** Bu koşuda toplanan damla. */
  drops = 0;
  /** Oynanan hikaye bölümü; diğer modlarda null. */
  level: Level | null = null;
  /** Hikayede kalan can. */
  hearts = HEARTS;
  /** Toplanan fener sayısı. */
  lanterns = 0;
  /** Güçle kırılan kapı sayısı. */
  smashes = 0;
  /** Harita ve konuşma sahnelerinin çizim bilgisi — arayüz doldurur. */
  mapView: MapView = { world: 0, open: true, here: null, vivid: 1, fixed: 0 };
  isleView: IsleView = { world: 0, fixed: 0, fresh: null, done: false, top: 300, bottom: 1100 };
  talkView: TalkView = { world: 0, speaker: "mina", happy: false, bottom: 1400 };

  private balloon: Balloon = createBalloon();
  private rng = createRng();
  private field: BarrierField;
  private items = new ItemField();
  private parallax = new Parallax();
  private particles = new Particles();
  private wind = new Wind();
  private night = new Night();
  private hazards = new HazardField();

  private worldH = 1920;
  private balloonY = 1267;
  private bandMix = 0;
  private shake = 0;
  private flash = 0;
  private trailTimer = 0;

  // --- güçler
  private shield = false;
  private giantLeft = 0;
  private magnetLeft = 0;
  private slowLeft = 0;
  private rocketGates = 0;

  // --- görsel etki durumu
  /** Boy: sönümlü yay, büyürken ve küçülürken esner. */
  private size = 1;
  private sizeV = 0;
  /** Vuruş anı: kalan ağır çekim (s). */
  private hitStop = 0;
  private zoom = 0;
  /** Gökyüzünün renk seviyesi: hedef ve ekrandaki değer. */
  private vividTarget = 1;
  private vivid = 1;
  private shouts: Shout[] = [];
  /** Altın damlanın üstünde uçan "+10". */
  private popups: Array<{ x: number; y: number; text: string; life: number }> = [];
  /** Bölüm kazanılalı geçen süre (s). */
  private wonFor = 0;


  /** Parmak kaldırılmadan geçilen ardışık bariyer sayısı (Tek Nefes). */
  private heldRun = 0;
  /** Minimum boşlukta ardışık perfect sayısı (Soğukkanlı). */
  private minGapRun = 0;
  /** Duvara yaklaşıldı, henüz bariyer geçilerek "kurtulundu" sayılmadı. */
  private nearWallPending = false;
  /** Kalan dokunulmazlık süresi (s). Devam ettikten sonra kısa süre ölümsüz. */
  private invuln = 0;
  /** Bu koşuda ödüllü "devam et" kullanıldı mı? (koşu başına bir kez). */
  private revivedThisRun = false;

  constructor(
    private input: Input,
    private audio: Audio,
    private haptics: Haptics,
    private events: WorldEvents,
    private getBest: () => number,
    private getStats: () => Stats,
    private getUnlocked: () => ReadonlySet<string>,
  ) {
    this.field = new BarrierField(this.rng);
  }

  /** Üst safe-area payı (DB). Çentik/Dynamic Island altında kalmamak için HUD'u iter. */
  private safeTop = 0;

  resize(worldH: number, safeTopDb = 0): void {
    this.worldH = worldH;
    this.balloonY = worldH * T.BALLOON_Y;
    this.safeTop = safeTopDb;
  }

  /** Balonun dünya X'i. Başsız testler ve ileride hayalet kaydı için. */
  get balloonX(): number {
    return this.balloon.x;
  }

  /** Balonun yatay hızı (DB/s). */
  get balloonVx(): number {
    return this.balloon.vx;
  }

  /** Bir sonraki geçilmemiş bariyer — test botları ve ileride ipucu için. */
  get nextBarrier(): { y: number; gapCenter: number; gapWidth: number } | null {
    for (const b of this.field.list) {
      if (!b.scored) return b;
    }
    return null;
  }

  /** Rüzgârın o anki kaydırması (DB) — test botları için. */
  get windPush(): number {
    return this.smashing ? 0 : this.wind.push;
  }

  /** Bu nokta oyuncuya görünüyor mu? Gece bölümleri için — testler kullanır. */
  litAt(x: number, y: number): boolean {
    return this.night.sees(x - this.balloon.x, y - this.balloonY);
  }

  /** Balonun üstündeki en yakın fener — testler kullanır. */
  get nextLantern(): { x: number; y: number } | null {
    let best: Item | null = null;
    for (const it of this.items.list) {
      if (it.power === "lantern" && it.y < this.balloonY && (!best || it.y > best.y)) best = it;
    }
    return best;
  }

  /** Balonun üstündeki en yakın tehlike: geçeceği X, etki mesafesi, kalan yol — testler kullanır. */
  get nextHazard(): { x: number; reach: number; dist: number } | null {
    for (const h of this.hazards.list) {
      const dist = this.balloonY - h.y;
      if (dist > -60) return { x: birdX(h, h.y), reach: hazardReach(h.kind), dist };
    }
    return null;
  }

  /** Menü sahnesi: bariyersiz, ölümsüz, sadece süzülen balon. */
  enterMenu(): void {
    this.resetRun();
    this.vivid = this.vividTarget = 1;
    this.phase = "menu";
    this.field.list.length = 0;
    this.items.clear();
  }

  /** Oynanmayan sahneler: harita, konuşma, ada. */
  enterScene(phase: "map" | "talk" | "isle"): void {
    if (this.phase !== "map" && this.phase !== "talk" && this.phase !== "isle") this.enterMenu();
    if (phase === "talk") this.parallax.reset(this.worldH, this.talkView.world);
    this.phase = phase;
  }

  /** Ada ekranında bir parça onarıldı: parça belirir, kıvılcım ve hafif sarsıntı. */
  celebrateRepair(part: number, done: boolean): void {
    const v = this.isleView;
    v.fixed |= 1 << part;
    v.fresh = { part, age: 0 };
    v.done = done;
    const { x, y, s } = islePlace(v);
    const [px, py] = ISLE_PARTS[v.world]![part]!.at;
    for (let i = 0; i < 6; i++) this.particles.pop(x + px * s, y + py * s, rainbow(i), done ? 12 : 6);
    this.shake = 0.5;
    this.audio.win();
    this.haptics.fire("heavy");
  }

  start(opts: StartOptions): void {
    this.mode = opts.mode;
    this.level = opts.mode === "story" ? (opts.level ?? null) : null;
    this.field.pace = this.level?.pace ?? ENDLESS;
    this.rng.reseed(opts.seed);
    this.resetRun();
    if (this.level) {
      this.items.reset(opts.seed, this.level.powers, this.level.hard);
      this.bandMix = this.bandTarget = this.level.world;
      this.parallax.reset(this.worldH, this.level.world);
      this.wind.reset(opts.seed, this.level.wind);
      this.night.reset(this.level.dark);
      this.hazards.reset(opts.seed, this.level.bolts, this.level.birds);
    } else {
      this.items.reset(opts.seed);
    }
    // Öğretici yok: ilk oyundan itibaren tam hız + ölümcül (kullanıcı kararı).
    this.phase = "play";
  }

  private resetRun(): void {
    resetBalloon(this.balloon);
    resetScore(this.score);
    resetRunTrack(this.run);
    this.field.reset(this.worldH);
    this.parallax.reset(this.worldH);
    this.particles.clear();
    this.wind.reset(0, 0);
    this.night.reset(0);
    this.hazards.reset(0, 0, 0);
    this.clearPowers();
    this.shouts.length = 0;
    this.popups.length = 0;
    this.drops = 0;
    this.smashes = 0;
    this.lanterns = 0;
    this.hearts = HEARTS;
    this.wonFor = 0;
    this.vivid = this.vividTarget = T.VIVID_MIN;
    this.bandMix = 0;
    this.bandTarget = 0;
    this.shake = 0;
    this.flash = 0;
    this.heldRun = 0;
    this.minGapRun = 0;
    this.nearWallPending = false;
    this.invuln = 0;
    this.revivedThisRun = false;
  }

  private clearPowers(): void {
    this.shield = false;
    this.giantLeft = this.magnetLeft = this.slowLeft = this.rocketGates = 0;
    this.size = 1;
    this.sizeV = this.hitStop = this.zoom = 0;
  }

  /** Kapıları kıran bir güç etkin mi? */
  private get smashing(): boolean {
    return this.giantLeft > 0 || this.rocketGates > 0;
  }

  /** Ödüllü "devam et" önerilebilir mi? (öldü, henüz devam etmedi, skor değer). */
  get canRevive(): boolean {
    return (
      this.phase === "dead" &&
      !this.level &&
      !this.revivedThisRun &&
      this.score.passed >= T.REVIVE_MIN_PASS
    );
  }

  /**
   * Ödüllü reklam izlendikten sonra kaldığı yerden devam ettirir.
   *
   * Skor, koşu izleme ve irtifa bandı KORUNUR; sadece balon merkeze döner,
   * taze bariyerler (grace boşluğuyla) gelir ve kısa dokunulmazlık verilir.
   * Aynı bariyere yeniden doğup ölmeyi bu taze diziliş engeller.
   */
  revive(): void {
    if (this.phase !== "dead") return;
    resetBalloon(this.balloon);
    this.field.reset(this.worldH);
    this.items.clear();
    this.clearPowers();
    this.particles.clear();
    this.invuln = T.REVIVE_INVULN;
    this.revivedThisRun = true;
    this.shake = 0;
    this.flash = 0;
    this.heldRun = 0;
    this.minGapRun = 0;
    this.nearWallPending = false;
    this.phase = "play";
  }

  pause(): void {
    if (this.phase !== "play") return;
    this.phase = "paused";
    this.input.release();
    this.audio.suspend();
  }

  resume(): void {
    if (this.phase !== "paused") return;
    this.phase = "play";
    this.audio.resume();
  }

  // ------------------------------------------------------------------ step

  step(realDt: number): void {
    if (this.phase === "paused") return;

    // Vuruş anı: kapı kırılınca dünya bir an ağırlaşır.
    let dt = realDt;
    if (this.hitStop > 0) {
      this.hitStop -= realDt;
      dt *= 0.2;
    }

    this.particles.step(dt);
    this.stepShouts(realDt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - realDt * 2.4);
    this.zoom *= Math.exp(-realDt * 5);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 11);
    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt);

    if (this.phase === "dead") {
      // Ölümden sonra dünya durur; sadece parçacıklar yaşar.
      return;
    }

    if (this.phase === "won") {
      this.wonFor += dt;
      this.balloon.prevX = this.balloon.x;
      this.vivid += (1 - this.vivid) * Math.min(1, dt * 3);
      this.size += (1.6 - this.size) * Math.min(1, dt * 4);
      this.parallax.step(dt, T.SPEED_START, this.worldH, this.bandTarget);
      return;
    }

    stepBalloon(this.balloon, this.input.handleX, this.input.held, dt);

    if (this.phase !== "play") {
      // menü, harita, konuşma
      confine(this.balloon);
      this.parallax.step(
        dt, T.SPEED_START * 0.35, this.worldH, this.phase === "talk" ? this.talkView.world : 0,
      );
      if (this.phase === "isle") {
        if (this.isleView.fresh) this.isleView.fresh.age += dt;
      } else {
        this.emitTrail(dt);
      }
      return;
    }

    // --- oynanış
    this.stepPowers(dt);
    // Kum saati ve roket yalnızca dünyanın akışını değiştirir; balonun yayı aynı kalır.
    const factor =
      this.rocketGates > 0 ? T.ROCKET_FACTOR : this.slowLeft > 0 ? T.SLOW_FACTOR : 1;
    const worldDt = dt * factor;
    const speed = this.field.pace.speed(this.score.passed);
    this.night.step(dt);
    if (this.wind.step(dt)) this.audio.gust();
    // Dev Tugi ve roket ağırdır; rüzgâr itemez (windPush 0 döner).
    this.balloon.vx += this.windPush * T.K_TAUT * (this.input.held ? 1 : T.WIND_FREE) * dt;
    this.audio.setWind(
      Math.min(1, (speed - T.SPEED_START) / (T.SPEED_MAX - T.SPEED_START) + this.wind.blow * 0.7),
    );

    // Devam ettikten sonraki kısa dokunulmazlık.
    const immune = this.invuln > 0;

    if (hitsWall(this.balloon)) {
      confine(this.balloon);
      if (!immune && !this.smashing) {
        if (!this.spendShield()) {
          this.hit("wall");
          if (this.phase !== "play") return;
        }
      }
      this.shake = Math.max(this.shake, 0.35);
    }

    // Duvar Öpücüğü: ölüm çizgisine yaklaş, sonra bir bariyer geçerek kurtul.
    if (!this.smashing && wallGap(this.balloon.x) <= NEAR_WALL_DIST) this.nearWallPending = true;

    // Tek Nefes: parmak kalkınca seri sıfırlanır.
    if (!this.input.held) this.heldRun = 0;

    this.parallax.step(worldDt, speed, this.worldH, this.bandTarget);
    this.emitTrail(dt);

    const crossed = this.field.advance(worldDt, this.score.passed, this.balloonY, this.worldH);
    this.items.populate(this.field.list);
    this.items.advance(
      speed * worldDt, dt, this.balloon.x, this.balloonY,
      T.REACH + (this.size - 1) * T.VISUAL_R, this.magnetLeft > 0, this.worldH, this.take,
    );

    for (const b of this.field.list) {
      if (this.smashing) {
        const reach = T.VISUAL_R * this.size;
        if (!b.broken && !b.scored && b.y + T.THICKNESS > this.balloonY - reach && b.y < this.balloonY + reach) {
          this.smash(b);
        }
      } else if (balloonHitsBarrier(this.balloon.x, this.balloonY, b)) {
        if (immune) continue;
        if (!this.spendShield()) {
          this.hit("barrier");
          if (this.phase !== "play") return;
        }
        // Kalkan ya da can harcandı: aynı kapıya ikinci kez çarpılmasın.
        b.broken = true;
        break;
      }
    }

    this.hazards.populate(this.field.list, this.guideDrops);
    if (this.hazards.step(speed * worldDt, dt, speed, this.balloonY, this.worldH)) {
      this.audio.thunder();
      this.shake = Math.max(this.shake, 0.55);
    }
    // invuln, `immune` değil: bu adımda kapıya çarpıldıysa ikinci can gitmesin.
    if (this.invuln <= 0 && !this.smashing && this.hazards.hits(this.balloon.x, this.balloonY)) {
      if (!this.spendShield()) {
        this.hit("barrier");
        if (this.phase !== "play") return;
      }
    }

    if (crossed?.broken) {
      // Güçle geçildi: sayılır ama nişan/cesaret rozetlerine yazılmaz.
      registerSmash(this.score);
      this.run.passed = this.score.passed;
      this.enterBand();
      if (!immune) this.checkBadges();
    } else if (crossed) {
      const result = registerPass(this.score, this.balloon.x, crossed);
      if (result.perfect) {
        this.particles.perfect(this.balloon.x, this.balloonY);
        this.audio.perfect(this.score.combo);
        this.haptics.fire("light");
        const cheer = [3, 6, 10].indexOf(this.score.combo);
        if (cheer >= 0) {
          this.shout(t().cheers[cheer]!, "#ffffff");
          this.zoom = 0.8;
          this.shake = Math.max(this.shake, 0.3);
        }
      } else {
        this.audio.pass();
        if (this.score.passed > 1) this.audio.comboLost();
      }

      this.trackPass(crossed.gapWidth, result.perfect);
      this.enterBand();

      // Dokunulmazlık (devam) sırasında rozet verilmez — hak edilmiş sayılmaz.
      if (!immune) this.checkBadges();
    }

    if (this.level) {
      const done = this.progress / this.level.count;
      this.vividTarget = T.VIVID_MIN + (1 - T.VIVID_MIN) * Math.min(1, done);
      if (done >= 1) {
        this.win(this.level);
        return;
      }
    }

    // Bant geçişi: üstel yaklaşma, ~3 s'de %95.
    this.bandMix += (this.bandTarget - this.bandMix) * Math.min(1, dt * T.BAND_LERP);
    this.vivid += (this.vividTarget - this.vivid) * Math.min(1, dt * 2.5);
  }

  // ---------------------------------------------------------- damla ve güçler

  /** Yeni dünyaya girildi mi? Girildiyse renkler solar ve adı duyurulur. */
  private enterBand(): void {
    if (this.level) return; // bölüm tek dünyada geçer
    const next = bandIndex(this.score.passed);
    if (next === this.bandTarget) return;
    this.bandTarget = next;
    this.vividTarget = T.VIVID_MIN;
    this.shout(bandName(next), "#ffffff");
  }

  private guideDrops = (h: Hazard): void => this.items.steer(h.y, h.x, h.side);

  private take = (it: Item): void => {
    if (it.power) {
      this.givePower(it.power);
      this.particles.pop(it.x, it.y, "#ffffff", 16);
      return;
    }
    const worth = it.gold ? T.GOLD_DROPS : 1;
    const gained = registerDrop(this.score, it.gold);
    this.drops += worth;
    this.particles.pop(it.x, it.y, it.gold ? "#ffd92e" : rainbow(it.color), it.gold ? 22 : 6);
    this.sizeV += it.gold ? 2.2 : 0.7;
    if (it.gold) {
      // Hikayede puan görünmez; orada kaç damla sayıldığı yazar.
      this.popups.push({ x: it.x, y: it.y, text: `+${this.level ? worth : gained}`, life: 1 });
      this.haptics.fire("light");
      this.audio.gold();
    }
    this.audio.drop(this.drops);

    if (!this.level && this.vividTarget < 1) {
      this.vividTarget += (worth * (1 - T.VIVID_MIN)) / T.VIVID_DROPS;
      if (this.vividTarget > 0.999) {
        this.vividTarget = 1;
        this.score.points += T.VIVID_BONUS;
        this.shout(`${t().colorsBack} +${T.VIVID_BONUS}`, "#ffe04d");
        this.zoom = 1;
        this.haptics.fire("medium");
      }
    }
  };

  /** Gücü balona verir. Toplama ve testler kullanır. */
  givePower(kind: PowerKind): void {
    if (kind === "lantern") {
      // Sık gelir; yazı çıkarmaz, etkisi zaten ekranda görünür.
      this.lanterns++;
      this.night.light();
      this.audio.power();
      this.haptics.fire("medium");
      return;
    }
    if (kind === "shield") this.shield = true;
    else if (kind === "magnet") this.magnetLeft = T.MAGNET_TIME;
    else if (kind === "slow") this.slowLeft = T.SLOW_TIME;
    else if (kind === "rocket") this.rocketGates = T.ROCKET_GATES;
    else this.giantLeft = T.GIANT_TIME;

    if (kind === "giant" || kind === "rocket") this.shake = Math.max(this.shake, 0.6);
    this.shout(powerName(kind), "#ffe04d");
    this.audio.power();
    this.haptics.fire("medium");
  }

  private stepPowers(dt: number): void {
    this.magnetLeft = Math.max(0, this.magnetLeft - dt);
    this.slowLeft = Math.max(0, this.slowLeft - dt);
    if (this.giantLeft > 0) {
      this.giantLeft = Math.max(0, this.giantLeft - dt);
      if (this.giantLeft === 0) this.invuln = Math.max(this.invuln, T.POWER_GRACE);
    }
    const target = this.giantLeft > 0 ? T.GIANT_SIZE : 1;
    this.sizeV += ((target - this.size) * 190 - this.sizeV * 11) * dt;
    this.size = Math.max(0.7, this.size + this.sizeV * dt);
  }

  /** Bölüm hedefinde gelinen nokta. */
  get progress(): number {
    switch (this.level?.goal) {
      case "drops": return this.drops;
      case "gates": return this.score.passed;
      case "perfects": return this.run.perfects;
      case "smashes": return this.smashes;
      case "lanterns": return this.lanterns;
      default: return 0;
    }
  }

  private win(level: Level): void {
    this.phase = "won";
    this.shouts.length = 0;
    this.shout(t().colorsBack, "#ffe04d");
    this.shake = 0.5;
    for (let i = 0; i < 6; i++) {
      this.particles.pop(120 + i * 168, this.worldH * (0.25 + (i % 3) * 0.12), rainbow(i), 16);
    }
    this.audio.win();
    this.haptics.fire("heavy");
    this.input.release();
    this.events.onWin?.(level, this.hearts);
  }

  /** Korumasız çarpma: hikayede bir can götürür, diğer modlarda koşuyu bitirir. */
  private hit(cause: DeathCause): void {
    if (!this.level || this.hearts <= 1) {
      this.hearts = 0;
      this.die(cause);
      return;
    }
    this.hearts--;
    this.score.combo = 0;
    this.invuln = T.HURT_INVULN;
    this.shake = 0.9;
    this.sizeV -= 4;
    if (cause === "wall") this.balloon.vx = this.balloon.x < WORLD_W / 2 ? 700 : -700;
    this.particles.pop(this.balloon.x, this.balloonY, "#ff3d5e", 20);
    this.audio.hurt();
    this.haptics.fire("heavy");
  }

  private smash(b: Barrier): void {
    b.broken = true;
    this.smashes++;
    const [, color] = GATE_COLORS[this.gateColor(b.serial)]!;
    this.particles.smash(
      this.balloon.x, b.y + T.THICKNESS / 2, b.gapCenter - b.gapWidth / 2, b.gapCenter + b.gapWidth / 2, color,
    );
    this.shake = 1;
    if (this.motion) {
      this.zoom = 1;
      this.hitStop = 0.09;
    }
    this.sizeV -= 5;
    this.audio.smash();
    this.haptics.fire("heavy");

    if (this.rocketGates > 0 && --this.rocketGates === 0) {
      this.invuln = Math.max(this.invuln, T.POWER_GRACE);
    }
  }

  /** Kalkan varsa çarpmayı yutar. */
  private spendShield(): boolean {
    if (!this.shield) return false;
    this.shield = false;
    this.invuln = T.POWER_GRACE;
    this.shake = 0.8;
    this.particles.pop(this.balloon.x, this.balloonY, "#9ff3ff", 22);
    this.audio.shieldBreak();
    this.haptics.fire("heavy");
    return true;
  }

  private gateColor(i: number): number {
    const set = BAND_GATES[this.bandTarget]!;
    return set[i % set.length]!;
  }

  private shout(text: string, color: string): void {
    // Aynı anda en fazla iki yazı: üst üste binmesinler.
    if (this.shouts.length > 1) this.shouts.shift();
    for (const s of this.shouts) s.lift += 150;
    this.shouts.push({ text, color, life: 1, lift: 0 });
  }

  private stepShouts(dt: number): void {
    for (const s of this.shouts) s.life -= dt * 0.8;
    for (const p of this.popups) p.life -= dt * 1.1;
    while (this.popups.length > 0 && this.popups[0]!.life <= 0) this.popups.shift();
    while (this.shouts.length > 0 && this.shouts[0]!.life <= 0) this.shouts.shift();
  }

  private bandTarget = 0;

  /** Bir bariyer geçildiğinde rozet izleme verisini günceller. */
  private trackPass(gapWidth: number, perfect: boolean): void {
    const r = this.run;
    r.passed = this.score.passed;
    r.bestCombo = this.score.bestCombo;

    if (this.input.held) {
      this.heldRun++;
      if (this.heldRun > r.heldStreak) r.heldStreak = this.heldRun;
    } else {
      this.heldRun = 0;
      r.releasedPass = true;
    }

    if (this.nearWallPending) {
      r.nearWallSurvived = true;
      this.nearWallPending = false;
    }

    if (perfect) {
      r.perfects++;
      if (Math.abs(this.balloon.vx) >= FAST_PERFECT_SPEED) r.fastPerfect = true;
      if (gapWidth <= T.GAP_MIN) {
        this.minGapRun++;
        if (this.minGapRun > r.minGapPerfectStreak) r.minGapPerfectStreak = this.minGapRun;
      } else {
        this.minGapRun = 0;
      }
    } else {
      this.minGapRun = 0;
    }
  }

  private checkBadges(): void {
    // Hikayede üç can var; koşu rozetleri tek canlı modlarda kazanılır.
    if (this.level) return;
    const fresh = evaluateBadges(this.run, this.getStats(), this.getUnlocked());
    if (fresh.length > 0) this.events.onBadges(fresh);
  }

  private emitTrail(dt: number): void {
    this.trailTimer += dt;
    if (this.trailTimer < 0.09) return;
    this.trailTimer = 0;
    this.particles.trail(this.balloon.x, this.balloonY + T.VISUAL_R * this.size * 1.3);
  }

  private die(cause: DeathCause): void {
    this.phase = "dead";
    this.shake = 1;
    this.flash = cause === "barrier" ? 1 : 0.3;

    if (cause === "barrier") this.particles.burst(this.balloon.x, this.balloonY, this.skin.mid);
    else this.particles.deflate(this.balloon.x, this.balloonY, this.skin.mid);

    this.audio.die();
    this.haptics.fire("error");
    this.input.release();

    const isRecord = this.score.points > this.getBest();
    if (isRecord && this.score.points > 0) {
      this.audio.record();
      this.haptics.fire("medium");
    }

    // Koşu-içi rozetler zaten geçiş anında değerlendirildi (trackPass). Kümülatif
    // rozetler (100 oyun, 1000 bariyer) sayaçlar main.ts'te işlendikten SONRA,
    // koşu kesinleştiğinde değerlendirilir — devam edilirse oyun bitmiş sayılmaz.
    this.events.onDeath(cause, this.score, this.run, isRecord);
  }

  // ---------------------------------------------------------------- render

  /**
   * @param scale Cihaz pikseli / dünya birimi. Dönüşüm mutlak atandığı için
   *   DPR bu değerin içinde gelmelidir — ayrıca uygulanmaz.
   */
  render(g: CanvasRenderingContext2D, alpha: number, nowMs: number, scale: number): void {
    const onMap = this.phase === "map" || this.phase === "isle";
    const band = mixBands(
      onMap ? this.mapView.world : this.phase === "talk" ? this.talkView.world : this.bandMix,
    );
    const h = this.worldH;

    // Sarsıntı: düzgün salınım + hafif dönme. Kare hızından bağımsız olsun diye
    // rastgele değil zamana bağlı. Yakınlaştırma kenarların açılmasını örter.
    const q = this.motion ? this.shake * this.shake : 0;
    const z = scale * (1 + (this.motion ? this.zoom * 0.03 : 0) + q * 0.035);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.translate(
      (WORLD_W / 2 + Math.sin(nowMs / 17) * q * 22) * scale,
      (h / 2 + Math.sin(nowMs / 13 + 1) * q * 18) * scale,
    );
    g.rotate(Math.sin(nowMs / 23) * q * 0.013);
    g.scale(z, z);
    g.translate(-WORLD_W / 2, -h / 2);

    this.parallax.draw(g, band, onMap ? this.mapView.vivid : this.vivid, h, nowMs, onMap);

    if (this.phase === "menu") {
      this.particles.draw(g);
      drawMenuStage(g, this.menuStage.top, this.menuStage.bottom, this.skin, nowMs, this.friends);
      g.setTransform(1, 0, 0, 1, 0, 0);
      return;
    }

    if (this.phase === "isle") {
      drawIsleScene(g, this.isleView, this.skin, nowMs);
      this.particles.draw(g);
      g.setTransform(1, 0, 0, 1, 0, 0);
      return;
    }

    if (this.phase === "map" || this.phase === "talk") {
      if (this.phase === "map") drawMap(g, h, this.mapView, this.skin, nowMs);
      else drawTalk(g, h, this.talkView, this.skin, nowMs);
      g.setTransform(1, 0, 0, 1, 0, 0);
      return;
    }

    if (this.phase === "play" || this.phase === "paused") drawWind(g, this.wind, h, nowMs);
    for (const b of this.field.list) {
      if (this.phase !== "won" && !b.broken) drawBarrier(g, b, this.gateColor(b.serial), rainbow(b.serial * 2 + 4));
    }
    const night = this.night.active;
    if (this.phase !== "won") {
      for (const it of this.items.list) if (!night || !(it.power || it.gold)) drawItem(g, it, this.skin, nowMs);
    }
    if (night) {
      // Kazanınca gün ağarır.
      drawNight(g, this.night, balloonRenderX(this.balloon, alpha), this.balloonY, h, 1 - this.wonFor * 1.4, nowMs);
      // Işık açıkken Gümbür kapıların arkasında kalır, yolu örtmez.
      if (this.phase !== "won") drawBlower(g, this.wind, h, nowMs, (900 - this.night.radius) / 300);
      // Güçler ve fenerler karanlıkta da parlar: nereye gidileceği belli olsun.
      if (this.phase !== "won") for (const it of this.items.list) if (it.power || it.gold) drawItem(g, it, this.skin, nowMs);
    }

    if (this.phase !== "won") {
      for (const z of this.hazards.list) drawHazard(g, z, this.balloonY, h, nowMs);
    }

    if (this.phase !== "dead") {
      const bx = balloonRenderX(this.balloon, alpha);
      const r = T.VISUAL_R * this.size;
      // Kazanınca önce hafif çöker, sonra yukarı uçar.
      const w = this.wonFor;
      const by = this.balloonY + (w > 0 ? 160 * w - 1050 * w * w : 0);
      const handle = this.phase === "won" ? bx : this.input.handleX;
      const mood =
        this.phase === "won" || this.smashing ? "happy"
        : this.level && this.invuln > T.HURT_INVULN - 0.8 ? "ouch" : "smile";
      if (this.phase !== "won") drawWindArrows(g, this.wind, bx, by, r, nowMs);
      drawRope(g, bx, by, r, handle, this.balloon.vx, this.input.held, this.vivid);
      drawPowerAura(g, bx, by, r, nowMs, {
        combo: this.score.combo >= 3,
        shield: this.shield,
        magnet: this.magnetLeft > 0,
        rocket: this.rocketGates > 0,
      });
      // Dokunulmazlıkta balon yanıp söner — oyuncu korunduğunu görsün.
      if (this.invuln > 0) g.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(nowMs / 90));
      drawBalloon(g, bx, by, r, this.skin, this.balloon.vx, mood);
      g.globalAlpha = 1;
    }

    this.particles.draw(g);
    drawPopups(g, this.popups);
    drawShouts(g, this.shouts, this.balloonY - 470);

    if (this.phase === "play") {
      // Arayüz sarsılmaz: skor her an okunabilir kalır.
      g.setTransform(scale, 0, 0, scale, 0, 0);
      drawHud(g, this.hudState(), nowMs);
    }

    if (this.flash > 0) {
      g.setTransform(scale, 0, 0, scale, 0, 0);
      g.fillStyle = `rgba(255,255,255,${this.flash * 0.75})`;
      g.fillRect(0, 0, WORLD_W, h);
    }

    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  private hudState(): HudState {
    const powers: HudState["powers"] = [];
    if (this.shield) powers.push(["shield", 1]);
    if (this.giantLeft > 0) powers.push(["giant", this.giantLeft / T.GIANT_TIME]);
    if (this.rocketGates > 0) powers.push(["rocket", this.rocketGates / T.ROCKET_GATES]);
    if (this.magnetLeft > 0) powers.push(["magnet", this.magnetLeft / T.MAGNET_TIME]);
    if (this.night.hold > 0) powers.push(["lantern", this.night.hold / T.LANTERN_TIME]);
    if (this.slowLeft > 0) powers.push(["slow", this.slowLeft / T.SLOW_TIME]);
    const sky = bandName(bandIndex(this.score.passed));
    return {
      top: this.safeTop,
      points: this.score.points,
      multiplier: comboMultiplier(this.score.combo),
      label: this.level ? t().level(this.level.index + 1) : this.mode === "daily" ? t().dailyRun : sky,
      story: this.level
        ? { hearts: this.hearts, done: this.progress, count: this.level.count, goal: this.level.goal }
        : null,
      vivid: (this.vivid - T.VIVID_MIN) / (1 - T.VIVID_MIN),
      powers,
      skin: this.skin,
    };
  }
}
