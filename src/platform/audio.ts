/**
 * Ses (GDD §8) — tamamen WebAudio ile sentezlenir, tek bir ses dosyası yok.
 * Bu, paket boyutunu sıfır asset'te tutar ve combo notasını dinamik olarak
 * yükseltmemizi sağlar.
 *
 * Müzik yok, bilinçli olarak: 25–60 saniyelik oturumlarda döngüsel müzik
 * yorucudur ve ilk kapatılan şeydir. Yerine hıza bağlı rüzgâr ambiyansı var —
 * oyuncu hızlandığını duyar.
 */

/** Pentatonik dizi (A minör). Combo arttıkça bir nota yukarı çıkılır. */
const PENTATONIC = [440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];

export class Audio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  enabled = true;

  /** Tarayıcı politikası gereği ilk kullanıcı hareketinde çağrılmalı. */
  unlock(): void {
    if (this.ctx || !this.enabled) return;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;

    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startWind();
  }

  resume(): void {
    void this.ctx?.resume();
  }

  suspend(): void {
    void this.ctx?.suspend();
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (this.master) this.master.gain.value = on ? 0.5 : 0;
  }

  /** Rüzgâr ambiyansı: filtrelenmiş beyaz gürültü, hıza bağlı parlaklık. */
  private startWind(): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;

    const frames = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 420;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0.03;

    src.connect(filter).connect(gain).connect(this.master);
    src.start();

    this.windFilter = filter;
    this.windGain = gain;
  }

  /** speedNorm: 0 (başlangıç hızı) → 1 (tavan hız). */
  setWind(speedNorm: number): void {
    if (!this.ctx || !this.windGain || !this.windFilter) return;
    const now = this.ctx.currentTime;
    this.windGain.gain.setTargetAtTime(0.02 + speedNorm * 0.05, now, 0.4);
    this.windFilter.frequency.setTargetAtTime(380 + speedNorm * 620, now, 0.4);
  }

  /** Bariyer geçişi: yumuşak whoosh. */
  pass(): void {
    this.noise(0.18, 900, 2600, 0.06);
  }

  /** Perfect: combo ile yükselen pentatonik nota. */
  perfect(combo: number): void {
    const f = PENTATONIC[Math.min(PENTATONIC.length - 1, combo - 1)] ?? 440;
    this.tone(f, 0.22, "triangle", 0.16);
    this.tone(f * 2, 0.14, "sine", 0.06);
  }

  /** Renk damlası: her damlada bir nota yukarı, sonra başa döner. */
  drop(n: number): void {
    this.tone(PENTATONIC[n % PENTATONIC.length]! * 1.5, 0.12, "sine", 0.09);
  }

  /** Altın damla: parlak üç nota. */
  gold(): void {
    [0, 2, 4].forEach((i, n) => {
      window.setTimeout(() => this.tone(PENTATONIC[i]! * 2, 0.22, "triangle", 0.12), n * 60);
    });
  }

  /** Güç alındı: iki basamaklı yükseliş. */
  power(): void {
    this.tone(392, 0.3, "triangle", 0.12);
    window.setTimeout(() => this.tone(784, 0.35, "triangle", 0.12), 90);
  }

  /** Kapı kırıldı: tok gümbürtü. */
  smash(): void {
    this.noise(0.35, 1400, 90, 0.4);
    this.tone(62, 0.35, "sawtooth", 0.2);
  }

  /** Kalkan bir çarpmayı yuttu. */
  shieldBreak(): void {
    this.noise(0.2, 3000, 900, 0.14);
    this.tone(294, 0.25, "sine", 0.12);
  }

  /** Can gitti. */
  hurt(): void {
    this.noise(0.22, 900, 140, 0.26);
    this.tone(196, 0.25, "triangle", 0.14);
  }

  /** Şimşek düştü. */
  thunder(): void {
    this.noise(0.12, 5200, 1800, 0.16);
    this.noise(0.7, 420, 60, 0.3);
  }

  /** Gümbür üfledi. */
  gust(): void {
    this.noise(1.8, 260, 820, 0.2);
  }

  /** Bölüm kazanıldı: yükselen akor. */
  win(): void {
    [0, 2, 4, 5, 7].forEach((i, n) => {
      window.setTimeout(() => this.tone(PENTATONIC[i]!, 0.45, "triangle", 0.14), n * 100);
    });
  }

  /** Combo kaybı: alçalan yumuşak ton. */
  comboLost(): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.enabled) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(330, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.24);
    gain.gain.setValueAtTime(0.07, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.26);
    osc.connect(gain).connect(this.master);
    osc.start();
    osc.stop(ctx.currentTime + 0.28);
  }

  /** Ölüm: patlama + ani sessizlik. */
  die(): void {
    this.noise(0.4, 120, 900, 0.3);
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(0.004, this.ctx.currentTime, 0.08);
    }
  }

  /** Yeni rekor: yükselen arpej. */
  record(): void {
    [0, 2, 4, 6].forEach((i, n) => {
      window.setTimeout(() => this.tone(PENTATONIC[i]!, 0.3, "triangle", 0.13), n * 110);
    });
  }

  click(): void {
    this.tone(1200, 0.05, "square", 0.03);
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.enabled) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain).connect(this.master);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  }

  private noise(dur: number, f0: number, f1: number, vol: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.enabled) return;

    const frames = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(f0, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(f1, ctx.currentTime + dur);

    const gain = ctx.createGain();
    gain.gain.value = vol;

    src.connect(filter).connect(gain).connect(this.master);
    src.start();
  }
}
