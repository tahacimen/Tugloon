import { Haptics as Cap, ImpactStyle, NotificationType } from "@capacitor/haptics";

/**
 * Haptik (GDD §8).
 *
 * Bu kontrol şemasında haptik beklenenden çok daha etkilidir: perfect geçişin
 * parmakta hissedilmesi, soyut bir "gap merkezinden geçtin" bilgisini somut
 * bir olaya çevirir.
 *
 * @capacitor/haptics kullanılır: native Android'de gerçek haptik motoru (ve
 * VIBRATE izni eklentiyle otomatik gelir), tarayıcıda ise navigator.vibrate'e
 * düşen web implementasyonu. Çağrılar asenkron; fire-and-forget kullanılır ve
 * hata (izin yok, desteklenmiyor) sessizce yutulur — oyunu asla durdurmaz.
 */
export type HapticKind = "light" | "medium" | "heavy" | "selection" | "error";

export class Haptics {
  enabled = true;

  setEnabled(on: boolean): void {
    this.enabled = on;
  }

  fire(kind: HapticKind): void {
    if (!this.enabled) return;
    // Hem senkron atmaya (eklenti kayıtlı değilse) hem de reddedilen söze
    // (izin yok / desteklenmiyor) karşı korunur — haptik oyunu asla durdurmaz.
    try {
      void this.run(kind).catch(() => {});
    } catch {
      /* sessizce geç */
    }
  }

  private run(kind: HapticKind): Promise<void> {
    switch (kind) {
      case "light":
        return Cap.impact({ style: ImpactStyle.Light });
      case "medium":
        return Cap.impact({ style: ImpactStyle.Medium });
      case "heavy":
        return Cap.impact({ style: ImpactStyle.Heavy });
      case "selection":
        return Cap.impact({ style: ImpactStyle.Light });
      case "error":
        return Cap.notification({ type: NotificationType.Error });
    }
  }
}
