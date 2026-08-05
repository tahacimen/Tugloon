import type { Input } from "../core/input";
import { createRng } from "../core/rng";
import { bandName, t } from "../i18n";
import { bandIndex, css, mixBands } from "../render/bands";
import {
  drawAura,
  drawBalloon,
  drawBarrier,
  drawRope,
  drawSpeedLines,
} from "../render/entities";
import { Parallax } from "../render/parallax";
import { Particles } from "../render/particles";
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
import { BarrierField } from "./barriers";
import { balloonHitsBarrier } from "./collision";
import { type Score, createScore, registerPass, resetScore } from "./scoring";
import { DEFAULT_SKIN, type Skin } from "./skins";
import { T, WORLD_W, comboMultiplier, scrollSpeed } from "./tuning";

export type Phase = "menu" | "tutorial" | "play" | "paused" | "dead";
export type DeathCause = "barrier" | "wall";
export type Mode = "endless" | "daily";

export interface WorldEvents {
  onDeath(cause: DeathCause, score: Score, run: RunTrack, isRecord: boolean): void;
  /** Koşu sırasında rozet açıldı — akışı bölmeden şerit göster. */
  onBadges(badges: BadgeDef[]): void;
}

export interface StartOptions {
  tutorial: boolean;
  mode: Mode;
  seed: number;
}

/**
 * Oyun dünyası: durum makinesi + fizik + render orkestrasyonu.
 *
 * "menu" ve "tutorial" fazlarında balon canlıdır ama ölümsüzdür — menü statik
 * bir ekran değil, arka planda süzülen canlı bir sahnedir (GDD §9).
 */
export class World {
  phase: Phase = "menu";
  mode: Mode = "endless";
  readonly score: Score = createScore();
  readonly run: RunTrack = createRunTrack();
  skin: Skin = DEFAULT_SKIN;

  private balloon: Balloon = createBalloon();
  private rng = createRng();
  private field: BarrierField;
  private parallax: Parallax;
  private particles = new Particles();

  private worldH = 1920;
  private balloonY = 1267;
  private bandMix = 0;
  private shake = 0;
  private flash = 0;
  private trailTimer = 0;
  private tutorialCleared = 0;
  private deathX = WORLD_W / 2;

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

  /** Öğreticide zaman yavaşlar; oyuncunun ilk saniyesi öğrenmeye ayrılır. */
  private get timeScale(): number {
    return this.phase === "tutorial" ? T.TUTORIAL_SPEED : 1;
  }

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
    this.parallax = new Parallax(this.rng);
  }

  resize(worldH: number): void {
    this.worldH = worldH;
    this.balloonY = worldH * T.BALLOON_Y;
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
    this.phase = "menu";
    this.field.list.length = 0;
  }

  start(opts: StartOptions): void {
    this.mode = opts.mode;
    this.rng.reseed(opts.seed);
    this.resetRun();
    this.phase = opts.tutorial ? "tutorial" : "play";
  }

  private resetRun(): void {
    resetBalloon(this.balloon);
    resetScore(this.score);
    resetRunTrack(this.run);
    this.field.reset(this.worldH);
    this.parallax.reset(this.worldH);
    this.particles.clear();
    this.bandMix = 0;
    this.bandTarget = 0;
    this.shake = 0;
    this.flash = 0;
    this.tutorialCleared = 0;
    this.heldRun = 0;
    this.minGapRun = 0;
    this.nearWallPending = false;
    this.invuln = 0;
    this.revivedThisRun = false;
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
    this.parallax.step(0, 0, this.worldH); // durumu tazele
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
    if (this.phase !== "play" && this.phase !== "tutorial") return;
    this.pausedFrom = this.phase;
    this.phase = "paused";
    this.input.release();
    this.audio.suspend();
  }

  resume(): void {
    if (this.phase !== "paused") return;
    this.phase = this.pausedFrom;
    this.audio.resume();
  }

  private pausedFrom: "play" | "tutorial" = "play";

  // ------------------------------------------------------------------ step

  step(rawDt: number): void {
    const dt = rawDt * this.timeScale;

    this.particles.step(dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - rawDt * 3.6);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - rawDt * 11);
    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt);

    if (this.phase === "paused") return;

    if (this.phase === "dead") {
      // Ölümden sonra dünya durur; sadece parçacıklar yaşar.
      return;
    }

    stepBalloon(this.balloon, this.input.handleX, this.input.held, dt);

    if (this.phase === "menu") {
      confine(this.balloon);
      this.parallax.step(dt, T.SPEED_START * 0.6, this.worldH);
      this.emitTrail(dt);
      return;
    }

    // --- oynanış
    const speed = scrollSpeed(this.score.passed);
    this.audio.setWind(
      (speed - T.SPEED_START) / (T.SPEED_MAX - T.SPEED_START),
    );

    // Öğretici ölümsüzdür; devam sonrası kısa dokunulmazlık da öyle.
    const immune = this.phase === "tutorial" || this.invuln > 0;

    if (hitsWall(this.balloon)) {
      confine(this.balloon);
      if (!immune) {
        this.die("wall");
        return;
      }
      this.shake = Math.max(this.shake, 0.35);
    }

    // Duvar Öpücüğü: ölüm çizgisine yaklaş, sonra bir bariyer geçerek kurtul.
    if (wallGap(this.balloon.x) <= NEAR_WALL_DIST) this.nearWallPending = true;

    // Tek Nefes: parmak kalkınca seri sıfırlanır.
    if (!this.input.held) this.heldRun = 0;

    this.parallax.step(dt, speed, this.worldH);
    this.emitTrail(dt);

    const crossed = this.field.advance(dt, this.score.passed, this.balloonY, this.worldH);

    for (const b of this.field.list) {
      if (balloonHitsBarrier(this.balloon.x, this.balloonY, b)) {
        if (immune) continue;
        this.die("barrier");
        return;
      }
    }

    if (crossed) {
      const result = registerPass(this.score, this.balloon.x, crossed);
      if (result.perfect) {
        this.particles.perfect(this.balloon.x, this.balloonY);
        this.audio.perfect(this.score.combo);
        this.haptics.fire("light");
      } else {
        this.audio.pass();
        if (this.score.passed > 1) this.audio.comboLost();
      }

      this.trackPass(crossed.gapWidth, result.perfect);
      this.bandTarget = bandIndex(this.score.passed);

      if (this.phase === "tutorial") {
        this.tutorialCleared++;
        if (this.tutorialCleared >= T.TUTORIAL_BARRIERS) this.phase = "play";
      }

      // Öğreticide rozet verilmez — ölümsüzken kazanılan rozet hak edilmiş sayılmaz.
      if (!immune) this.checkBadges();
    }

    // Bant geçişi: üstel yaklaşma, ~3 s'de %95.
    this.bandMix += (this.bandTarget - this.bandMix) * Math.min(1, dt * T.BAND_LERP);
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
    this.particles.trail(this.balloon.x, this.balloonY + T.BALLOON_R * 1.3);
  }

  private die(cause: DeathCause): void {
    this.deathX = this.balloon.x;
    this.phase = "dead";
    this.shake = 1;
    this.flash = cause === "barrier" ? 1 : 0.3;

    if (cause === "barrier") this.particles.burst(this.balloon.x, this.balloonY);
    else this.particles.deflate(this.balloon.x, this.balloonY);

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

    let ox = 0;
    let oy = 0;
    if (this.shake > 0) {
      ox = (Math.random() - 0.5) * 26 * this.shake * scale;
      oy = (Math.random() - 0.5) * 26 * this.shake * scale;
    }
    g.setTransform(scale, 0, 0, scale, ox, oy);

    // Gökyüzü
    const grd = g.createLinearGradient(0, 0, 0, this.worldH);
    grd.addColorStop(0, css(band.sky[0]));
    grd.addColorStop(0.55, css(band.sky[1]));
    grd.addColorStop(1, css(band.sky[2]));
    g.fillStyle = grd;
    g.fillRect(-60, -60, WORLD_W + 120, this.worldH + 120);

    this.parallax.drawStars(g, band, nowMs);
    this.parallax.drawLayer(g, band, 0);
    this.parallax.drawLayer(g, band, 1);

    for (const b of this.field.list) drawBarrier(g, b, band);

    const bx = this.phase === "dead" ? this.deathX : balloonRenderX(this.balloon, alpha);

    if (this.phase !== "dead") {
      drawRope(g, bx, this.balloonY, this.input.handleX, this.balloon.vx, this.input.held);
      if (this.score.combo >= 3) drawAura(g, bx, this.balloonY);
      drawSpeedLines(g, bx, this.balloonY, this.balloon.vx);
      // Dokunulmazlıkta balon yanıp söner — oyuncu korunduğunu görsün.
      const blink = this.invuln > 0 ? 0.45 + 0.55 * Math.abs(Math.sin(nowMs / 90)) : 1;
      if (blink < 1) g.globalAlpha = blink;
      drawBalloon(g, bx, this.balloonY, this.skin);
      g.globalAlpha = 1;
    }

    this.particles.draw(g);
    this.parallax.drawLayer(g, band, 2);

    if (this.phase === "play" || this.phase === "tutorial") this.drawHud(g);

    if (this.flash > 0) {
      g.fillStyle = `rgba(255,255,255,${this.flash * 0.75})`;
      g.fillRect(-60, -60, WORLD_W + 120, this.worldH + 120);
    }

    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** HUD canvas'a çizilir; dünya birimiyle ölçeklendiği için her cihazda aynı. */
  private drawHud(g: CanvasRenderingContext2D): void {
    const top = 96;

    g.textAlign = "center";
    g.fillStyle = "rgba(255,255,255,.95)";
    g.font = "800 108px ui-rounded, 'Segoe UI', system-ui, sans-serif";
    g.shadowColor = "rgba(10,22,40,.4)";
    g.shadowBlur = 22;
    g.fillText(String(this.score.points), WORLD_W / 2, top);
    g.shadowBlur = 0;

    const mult = comboMultiplier(this.score.combo);
    if (mult > 1) {
      g.fillStyle = "#FFC93C";
      g.font = "700 40px ui-rounded, 'Segoe UI', system-ui, sans-serif";
      g.fillText(`${t().combo.toUpperCase()} ×${mult}`, WORLD_W / 2, top + 54);
    }

    g.textAlign = "left";
    g.fillStyle = "rgba(255,255,255,.7)";
    g.font = "500 30px ui-monospace, Consolas, monospace";
    const sky = bandName(bandIndex(this.score.passed)).toUpperCase();
    const label = this.mode === "daily" ? `${t().dailyRun} · ${sky}` : sky;
    g.fillText(label, 40, top - 40);

    if (this.phase === "tutorial") {
      g.textAlign = "center";
      g.fillStyle = "rgba(255,255,255,.92)";
      g.font = "700 44px ui-rounded, 'Segoe UI', system-ui, sans-serif";
      const msg = this.input.held ? t().drag : t().hold;
      g.fillText(msg, WORLD_W / 2, this.balloonY + T.ROPE_LEN + 130);
    }
  }
}
