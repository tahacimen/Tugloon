import { T } from "../game/tuning";

/**
 * Sabit zaman adımlı oyun döngüsü (GDD §4.3).
 *
 * Yay fiziği değişken dt ile sayısal olarak patlar: 30 FPS'e düşen bir telefonda
 * balon ekrandan fırlar. Bu yüzden fizik her zaman FIXED_DT ile ilerler, render
 * ise artan zamanla interpolasyon yapar.
 */
export interface Loop {
  start(): void;
  stop(): void;
  /** Uzun bir duraklamadan sonra dt sıçramasını engeller. */
  resync(): void;
}

export function createLoop(
  step: (dt: number) => void,
  render: (alpha: number, nowMs: number) => void,
): Loop {
  let raf = 0;
  let last = 0;
  let acc = 0;

  const frame = (now: number): void => {
    raf = requestAnimationFrame(frame);

    if (last === 0) last = now;
    const frameTime = (now - last) / 1000;
    last = now;

    acc += Math.min(frameTime, T.MAX_FRAME);

    // Guard: aşırı yüklenmede döngüyü kilitlemeden bırak.
    let guard = 0;
    while (acc >= T.FIXED_DT && guard++ < 600) {
      step(T.FIXED_DT);
      acc -= T.FIXED_DT;
    }

    render(acc / T.FIXED_DT, now);
  };

  return {
    start() {
      if (raf) return;
      last = 0;
      acc = 0;
      raf = requestAnimationFrame(frame);
    },
    stop() {
      if (!raf) return;
      cancelAnimationFrame(raf);
      raf = 0;
    },
    resync() {
      last = 0;
      acc = 0;
    },
  };
}
