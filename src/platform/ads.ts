import { Capacitor } from "@capacitor/core";
import {
  AdMob,
  AdmobConsentStatus,
  RewardAdPluginEvents,
} from "@capacitor-community/admob";

/**
 * AdMob reklamları (native Android/iOS). Strateji GDD §14.5 kararının tersi değil,
 * onun güncellemesi: oyuncu dostu monetizasyon.
 *
 *  - ÖDÜLLÜ "devam et": ölünce isteğe bağlı, skoru kaybetmeden devam (ana kazanç).
 *  - GEÇİŞ reklamı: yalnızca seyrek ve gecikmeli (main.ts gating'ler).
 *  - BANNER YOK: dikey düzende oyun alanını / başparmak bölgesini bozar.
 *
 * Web'de (tarayıcı, standalone HTML) tüm metotlar sessizce no-op'tur —
 * `Capacitor.isNativePlatform()` false döner. Böylece standalone sürüm bozulmaz.
 * Her hata yutulur; reklam sistemi oyunu ASLA durdurmaz.
 */

// Google'ın resmi TEST reklam birimleri. iOS ve Android kimlikleri farklıdır.
// Yayına çıkarken USE_TEST=false yap ve REAL_IDS'i kullan.
const TEST_IDS = {
  android: {
    interstitial: "ca-app-pub-3940256099942544/1033173712",
    rewarded: "ca-app-pub-3940256099942544/5224354917",
  },
  ios: {
    interstitial: "ca-app-pub-3940256099942544/4411468910",
    rewarded: "ca-app-pub-3940256099942544/1712485313",
  },
};

// Gerçek reklam birimi kimlikleri (AdMob konsolundan, platforma göre).
const REAL_IDS = {
  android: {
    interstitial: "ca-app-pub-8892489378986653/9712138360",
    rewarded: "ca-app-pub-8892489378986653/4855397509",
  },
  ios: {
    interstitial: "ca-app-pub-8892489378986653/2480515606",
    rewarded: "ca-app-pub-8892489378986653/1574628046",
  },
};

/** TestFlight doğrulaması için açık. App Store'a gönderilecek yapıda false olmalı. */
const USE_TEST = false;

export type RewardedResult = "rewarded" | "dismissed" | "unavailable";

class Ads {
  private readonly native = Capacitor.isNativePlatform();
  private ready = false;
  private readonly platform = Capacitor.getPlatform() === "ios" ? "ios" : "android";
  private ids = (USE_TEST ? TEST_IDS : REAL_IDS)[this.platform];
  private interstitialLoaded = false;
  private rewardedLoaded = false;

  /** Reklam gösterilebilir mi (native + başlatıldı). Web'de her zaman false. */
  get available(): boolean {
    return this.native && this.ready;
  }

  async init(): Promise<void> {
    if (!this.native) return;
    try {
      await AdMob.initialize({ initializeForTesting: USE_TEST });
      await this.requestTrackingAuthorization();
      const canLoadAds = await this.ensureConsent();
      if (!canLoadAds) return;
      this.ready = true;
      void this.loadInterstitial();
      void this.loadRewarded();
    } catch {
      this.ready = false;
    }
  }

  /**
   * iOS'ta kişiselleştirilmiş reklam/ölçüm için Apple'ın sistem izni gerekir.
   * Kullanıcı reddederse SDK yine izinsiz reklam akışıyla devam edebilir.
   */
  private async requestTrackingAuthorization(): Promise<void> {
    if (Capacitor.getPlatform() !== "ios") return;
    try {
      const status = await AdMob.trackingAuthorizationStatus();
      if (status.status === "notDetermined") {
        await AdMob.requestTrackingAuthorization();
      }
    } catch {
      // İzin penceresi gösterilemezse reklam sistemi oyunu engellemez.
    }
  }

  /**
   * Google kullanıcı izin yönetimi: Avrupa ve ABD eyalet mesajlarını işler.
   * İzin durumu kesinleşmeden reklam isteği gönderilmez.
   */
  private async ensureConsent(): Promise<boolean> {
    try {
      const info = await AdMob.requestConsentInfo();
      if (
        info.isConsentFormAvailable &&
        info.status === AdmobConsentStatus.REQUIRED
      ) {
        const result = await AdMob.showConsentForm();
        return (
          result.status === AdmobConsentStatus.OBTAINED ||
          result.status === AdmobConsentStatus.NOT_REQUIRED
        );
      }
      return (
        info.status === AdmobConsentStatus.OBTAINED ||
        info.status === AdmobConsentStatus.NOT_REQUIRED
      );
    } catch {
      return false;
    }
  }

  // ---------------------------------------------------------------- geçiş

  private async loadInterstitial(): Promise<void> {
    if (!this.ready || !this.ids.interstitial) return;
    try {
      await AdMob.prepareInterstitial({ adId: this.ids.interstitial, isTesting: USE_TEST });
      this.interstitialLoaded = true;
    } catch {
      this.interstitialLoaded = false;
    }
  }

  async showInterstitial(): Promise<void> {
    if (!this.available) return;
    try {
      if (!this.interstitialLoaded) await this.loadInterstitial();
      if (!this.interstitialLoaded) return;
      await AdMob.showInterstitial();
    } catch {
      /* göstermezse sorun değil */
    } finally {
      this.interstitialLoaded = false;
      void this.loadInterstitial(); // bir sonraki için önceden yükle
    }
  }

  // --------------------------------------------------------------- ödüllü

  private async loadRewarded(): Promise<void> {
    if (!this.ready || !this.ids.rewarded) return;
    try {
      await AdMob.prepareRewardVideoAd({ adId: this.ids.rewarded, isTesting: USE_TEST });
      this.rewardedLoaded = true;
    } catch {
      this.rewardedLoaded = false;
    }
  }

  /**
   * Ödüllü reklamı gösterir.
   * @returns oyuncunun ödül kazanıp kazanmadığı veya reklamın hiç hazır olup olmadığı.
   */
  async showRewarded(): Promise<RewardedResult> {
    if (!this.available) return "unavailable";

    let earned = false;
    let handle: { remove: () => Promise<void> } | null = null;
    try {
      if (!this.rewardedLoaded) await this.loadRewarded();
      if (!this.rewardedLoaded) return "unavailable";

      handle = await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
        earned = true;
      });

      const reward = await AdMob.showRewardVideoAd();
      if (reward && reward.amount > 0) earned = true;
    } catch {
      return "unavailable";
    } finally {
      if (handle) await handle.remove().catch(() => {});
      this.rewardedLoaded = false;
      void this.loadRewarded();
    }
    return earned ? "rewarded" : "dismissed";
  }
}

export const ads = new Ads();
