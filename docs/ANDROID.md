# Android'e Derleme (Capacitor)

Oyun Capacitor ile Android'e paketlenir. Web tarafı bir WebView içinde çalışır;
native tarafta sadece haptik (titreşim) eklentisi var. Görsel/ses tamamen kod
olduğu için APK küçük kalır.

## Bir kez: ortam

Kurulu ve hazır olması gerekenler (bu makinede zaten var):

- **Android Studio** — `C:\Program Files\Android\Android Studio`
- **Android SDK** — `C:\Users\Taha.Cimen\AppData\Local\Android\Sdk`
  (platform android-36, build-tools 35/36 kurulu)
- **JDK** — Android Studio'nun kendi JBR'si (OpenJDK 21) kullanılır

SDK konumu [`android/local.properties`](../android/local.properties) dosyasında
yazılı; bu dosya makineye özeldir ve sürüm kontrolüne girmez.

> **İlk açılışta:** Capacitor projesi `compileSdk 34` ile gelir (AGP 8.2 ile
> uyumlu, kararlı). Android Studio bu platformu kurmanı isteyebilir — çıkan
> "Install missing SDK package" bağlantısına tıkla, tek seferlik indirir.

## Her değişiklikten sonra: senkron

Web kodunu değiştirdiğinde native projeye kopyalanması gerekir:

```bash
npm run android:sync
```

Bu, `npm run build` (tsc + vite) çalıştırıp çıktıyı `android/` içine kopyalar.
Kısaca: **her zaman `android:sync`, sonra Android Studio'da Run.**

## Çalıştırma / test

```bash
npm run android:open
```

Android Studio'da proje açılır. Sonra:

1. Üstten bir cihaz seç (USB'yle bağlı telefon ya da bir emülatör).
2. Yeşil **Run** (▶) düğmesine bas.

Studio, Gradle'ı ve JDK'yı kendi içinde yönetir — komut satırından `gradlew`
çalıştırmaya gerek yok (bu makinedeki JDK 21 ile eski Gradle sürümü komut
satırında uyumsuz; Studio bunu kendi hallediyor).

### Gerçek telefonda

- Telefonda **Geliştirici Seçenekleri → USB hata ayıklama** açık olmalı.
- USB ile bağla, Studio cihazı listeler, Run'a bas. APK yüklenir ve açılır.
- Titreşim (haptik) yalnızca gerçek cihazda hissedilir, emülatörde değil.

## APK dosyası üretme (paylaşmak için)

Android Studio'da: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
Biten APK: `android/app/build/outputs/apk/debug/app-debug.apk`.

Bu **debug** APK'dır; kendi cihazına kurup test etmek için yeterlidir, ama
Play Store'a yüklenemez.

## Uygulama ikonu ve açılış ekranı

İkon ve splash, oyunun kendi paletiyle koddan üretilir — mercan balon, ipin
ucundaki altın tutamaç, sabah gökyüzü (ikon) ve yıldızlı gece zemini (splash).

```bash
npm run ikonlar
```

Bu, [tools/ikonlar.mjs](../tools/ikonlar.mjs) ile `assets/` altına kaynak
PNG'leri çizer, sonra `@capacitor/assets` tüm Android yoğunluklarını
(`android/app/src/main/res/mipmap-*`, adaptif ikon, `drawable*/splash.png`)
türetir. Tasarımı değiştirmek için `tools/ikonlar.mjs` içindeki SVG'leri düzenle.

> Splash'in tam görünümü (özellikle Android 12+ sistem açılış ekranı) yalnızca
> gerçek cihazda net görülür — ilk çalıştırmada kontrol et.

## Play Store'a çıkarken (sonraki adım)

1. **targetSdk 35** gerekir (Google Play yeni uygulamalarda şart koşuyor).
   `android/variables.gradle` içinde `compileSdkVersion` ve `targetSdkVersion`
   35 yapılır; bu AGP'yi de güncellemeyi gerektirir (Studio'nun "AGP Upgrade
   Assistant"ı bunu güvenle yapar).
2. **İmzalı release** derlemesi: Studio → Build → Generate Signed Bundle / APK.
   Bir keystore oluşturulur (kaybetme — güncellemeler için gerekir).
3. **Uygulama kimliği** `com.tugloon.game`
   ([capacitor.config.ts](../capacitor.config.ts)). Yayından önce sabitle,
   sonradan değiştirmek yeni uygulama sayılır.
4. Uygulama adı, ikon ve açılış ekranı özelleştirilir (şu an Capacitor
   varsayılanları).

## Sorun giderme

| Belirti | Çözüm |
|---|---|
| "SDK location not found" | `android/local.properties` içindeki `sdk.dir` yolunu kontrol et |
| "Failed to find target android-34" | Studio'nun önerdiği SDK paketini kur (tek tık) |
| Gradle/JDK uyumsuzluk uyarısı | Studio'nun AGP Upgrade Assistant önerisini kabul et |
| Kod değişti ama uygulamada görünmüyor | `npm run android:sync` çalıştırmayı unuttun |
