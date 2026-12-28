import type { Input } from "../core/input";
import { createRng } from "../core/rng";
import { bandName, powerName, t } from "../i18n";
import { GATE_COLORS, rainbow } from "../render/art";
import { BAND_GATES, bandIndex, mixBands } from "../render/bands";
import { drawBalloon, drawBarrier, drawItem, drawPowerAura, drawRope } from "../render/entities";
import { type HudState, type Shout, drawHud, drawShouts } from "../render/hud";
import { Parallax } from "../render/parallax";
import { Particles } from "../render/particles";
import { drawMenuStage } from "../render/stage";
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
import { balloonHitsBarrier } from "./collision";
import { type Score, createScore, registerPass, registerSmash, resetScore } from "./scoring";
import { DEFAULT_SKIN, type Skin } from "./skins";
import { T, WORLD_W, comboMultiplier, scrollSpeed } from "./tuning";

export type Phase = "menu" | "play" | "paused" | "dead";
export type DeathCause = "barrier" | "wall";
export type Mode = "endless" | "daily";

export interface WorldEvents {
  onDeath(cause: DeathCause, score: Score, run: RunTrack, isRecord: boolean): void;
  /** Koşu sırasında rozet açıldı — akışı bölmeden şerit göster. */
  onBadges(badges: BadgeDef[]): void;
}

export interface StartOptions {
  mode: Mode;
  seed: number;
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
  /** Menüde karakterlerin duracağı boşluk (DB) — arayüzden ölçülür. */
  menuStage = { top: 300, bottom: 900 };
  /** Bu koşuda toplanan damla. */
  drops = 0;

  private balloon: Balloon = createBalloon();
  private rng = createRng();
  private field: BarrierField;
  private items = new ItemField();
  private parallax = new Parallax();
  private particles = new Particles();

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

  /** Menü sahnesi: bariyersiz, ölümsüz, sadece süzülen balon. */
  enterMenu(): void {
    this.resetRun();
    this.vivid = this.vividTarget = 1;
    this.phase = "menu";
    this.field.list.length = 0;
    this.items.clear();
  }

  start(opts: StartOptions): void {
    this.mode = opts.mode;
    this.rng.reseed(opts.seed);
    this.resetRun();
    this.items.reset(opts.seed);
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
    this.clearPowers();
    this.shouts.length = 0;
    this.drops = 0;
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

    stepBalloon(this.balloon, this.input.handleX, this.input.held, dt);

    if (this.phase === "menu") {
      confine(this.balloon);
      this.parallax.step(dt, T.SPEED_START * 0.35, this.worldH, 0);
      this.emitTrail(dt);
      return;
    }

    // --- oynanış
    this.stepPowers(dt);
    // Kum saati ve roket yalnızca dünyanın akışını değiştirir; balonun yayı aynı kalır.
    const factor =
      this.rocketGates > 0 ? T.ROCKET_FACTOR : this.slowLeft > 0 ? T.SLOW_FACTOR : 1;
    const worldDt = dt * factor;
    const speed = scrollSpeed(this.score.passed);
    this.audio.setWind(
      (speed - T.SPEED_START) / (T.SPEED_MAX - T.SPEED_START),
    );

    // Devam ettikten sonraki kısa dokunulmazlık.
    const immune = this.invuln > 0;

    if (hitsWall(this.balloon)) {
      confine(this.balloon);
      if (!immune && !this.smashing) {
        if (!this.spendShield()) {
          this.die("wall");
          return;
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
        if (this.spendShield()) {
          b.broken = true;
          break;
        }
        this.die("barrier");
        return;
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

    // Bant geçişi: üstel yaklaşma, ~3 s'de %95.
    this.bandMix += (this.bandTarget - this.bandMix) * Math.min(1, dt * T.BAND_LERP);
    this.vivid += (this.vividTarget - this.vivid) * Math.min(1, dt * 2.5);
  }

  // ---------------------------------------------------------- damla ve güçler

  /** Yeni dünyaya girildi mi? Girildiyse renkler solar ve adı duyurulur. */
  private enterBand(): void {
    const next = bandIndex(this.score.passed);
    if (next === this.bandTarget) return;
    this.bandTarget = next;
    this.vividTarget = T.VIVID_MIN;
    this.shout(bandName(next), "#ffffff");
  }

  private take = (it: Item): void => {
    if (it.power) {
      this.givePower(it.power);
      this.particles.pop(it.x, it.y, "#ffffff", 16);
      return;
    }
    this.drops++;
    this.particles.pop(it.x, it.y, rainbow(it.color), 7);
    this.sizeV += 1.1;
    this.audio.drop(this.drops);

    if (this.vividTarget < 1) {
      this.vividTarget += (1 - T.VIVID_MIN) / T.VIVID_DROPS;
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

  private smash(b: Barrier): void {
    b.broken = true;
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
    const band = mixBands(this.bandMix);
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

    this.parallax.draw(g, band, this.vivid, h, nowMs);

    if (this.phase === "menu") {
      this.particles.draw(g);
      drawMenuStage(g, this.menuStage.top, this.menuStage.bottom, this.skin, nowMs);
      g.setTransform(1, 0, 0, 1, 0, 0);
      return;
    }

    for (const b of this.field.list) {
      if (!b.broken) drawBarrier(g, b, this.gateColor(b.serial), rainbow(b.serial * 2 + 4));
    }
    for (const it of this.items.list) drawItem(g, it, this.skin, nowMs);

    if (this.phase !== "dead") {
      const bx = balloonRenderX(this.balloon, alpha);
      const r = T.VISUAL_R * this.size;
      drawRope(g, bx, this.balloonY, r, this.input.handleX, this.balloon.vx, this.input.held, this.vivid);
      drawPowerAura(g, bx, this.balloonY, r, nowMs, {
        combo: this.score.combo >= 3,
        shield: this.shield,
        magnet: this.magnetLeft > 0,
        rocket: this.rocketGates > 0,
      });
      // Dokunulmazlıkta balon yanıp söner — oyuncu korunduğunu görsün.
      if (this.invuln > 0) g.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(nowMs / 90));
      drawBalloon(g, bx, this.balloonY, r, this.skin, this.balloon.vx, this.smashing);
      g.globalAlpha = 1;
    }

    this.particles.draw(g);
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
    if (this.slowLeft > 0) powers.push(["slow", this.slowLeft / T.SLOW_TIME]);
    const sky = bandName(bandIndex(this.score.passed));
    return {
      top: this.safeTop,
      points: this.score.points,
      multiplier: comboMultiplier(this.score.combo),
      label: this.mode === "daily" ? t().dailyRun : sky,
      vivid: (this.vivid - T.VIVID_MIN) / (1 - T.VIVID_MIN),
      powers,
      skin: this.skin,
    };
  }
}
