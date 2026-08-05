import { WORLD_W } from "../game/tuning";

/**
 * Tek parmak girişi (GDD §4.4).
 *
 * - Parmak ekranın herhangi bir yerine basabilir; tutamaç anında parmağa
 *   ışınlanır. Balon ışınlanmaz — aradaki yay onu gecikmeli çeker.
 * - Çoklu dokunuşta ilk pointer geçerlidir; kalkarsa giriş bırakılır.
 * - Klavye (ok tuşları) masaüstü ve erişilebilirlik için.
 */
export interface Input {
  /** Tutamacın dünya X'i (DB). */
  readonly handleX: number;
  /** Parmak basılı mı — ip gergin mi? */
  readonly held: boolean;
  /** Bu kare içinde yeni bir dokunuş başladı mı (tüketilir). */
  consumeTap(): boolean;
  /** Girişi zorla bırak (duraklat, arka plana alma, pointercancel). */
  release(): void;
  dispose(): void;
}

export function createInput(canvas: HTMLCanvasElement): Input {
  let handleX = WORLD_W / 2;
  let held = false;
  let tapped = false;
  let pointerId: number | null = null;

  const toWorld = (clientX: number): number => {
    const r = canvas.getBoundingClientRect();
    if (r.width === 0) return handleX;
    return ((clientX - r.left) / r.width) * WORLD_W;
  };

  const onDown = (e: PointerEvent): void => {
    if (pointerId !== null) return;
    pointerId = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* capture desteklenmiyorsa sorun değil */
    }
    handleX = toWorld(e.clientX);
    held = true;
    tapped = true;
    e.preventDefault();
  };

  const onMove = (e: PointerEvent): void => {
    if (e.pointerId !== pointerId) return;
    handleX = toWorld(e.clientX);
  };

  const onUp = (e: PointerEvent): void => {
    if (e.pointerId !== pointerId) return;
    pointerId = null;
    held = false;
  };

  const onKey = (e: KeyboardEvent): void => {
    const step = 110;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      handleX = clamp(handleX + (e.key === "ArrowLeft" ? -step : step), 40, WORLD_W - 40);
      held = true;
      tapped = true;
      e.preventDefault();
    } else if (e.key === " " || e.key === "Enter") {
      tapped = true;
      e.preventDefault();
    }
  };

  const onKeyUp = (e: KeyboardEvent): void => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") held = false;
  };

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("keydown", onKey);
  canvas.addEventListener("keyup", onKeyUp);

  return {
    get handleX() {
      return handleX;
    },
    get held() {
      return held;
    },
    consumeTap() {
      const t = tapped;
      tapped = false;
      return t;
    },
    release() {
      pointerId = null;
      held = false;
      tapped = false;
    },
    dispose() {
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("keydown", onKey);
      canvas.removeEventListener("keyup", onKeyUp);
    },
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
