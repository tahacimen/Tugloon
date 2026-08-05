# Google Play'e Yükleme

Projenin Play tarafı hazır: `targetSdk 35`, imzalı release yapılandırması, mağaza
görselleri. Kalan adımlar aşağıda — **imza anahtarını sen oluşturacaksın**, çünkü
parolalar yalnızca sende kalmalı.

## Durum: neyi ben yaptım, neyi sen yapacaksın

| Hazır ✅ | Sende ⬜ |
|---|---|
| `targetSdk 35` (Play zorunluluğu) | Play Console hesabı (tek seferlik 25 $) |
| AGP 8.7.2 + Gradle 8.11.1 (JDK 21 uyumlu) | İmza anahtarı (keystore) oluşturma |
| Release imza yapılandırması (parolasız, dosyadan okur) | `keystore.properties` doldurma |
| Uygulama ikonu + açılış ekranı (tüm yoğunluklar) | AAB derleyip yükleme |
| Mağaza ikonu 512×512, öne çıkan görsel 1024×500 | Ekran görüntüleri (gerçek cihazdan) |
| Gizlilik politikası metni | Politikayı bir URL'de yayınlama |

---

## 1. İmza anahtarını oluştur (senin adımın)

Google Play'e yüklenen her uygulama imzalanmalıdır. **En kolay yol Android Studio:**

1. **Build → Generate Signed App Bundle / APK…**
2. **Android App Bundle** seç → Next
3. **Create new…** (yeni keystore)
4. Formu doldur:
   - **Key store path:** güvenli bir yer, örn. `C:\Users\<sen>\keys\tugloon-release.jks`
   - **Password:** güçlü bir parola belirle
   - **Alias:** `tugloon`
   - **Validity (years):** **25** veya üstü
   - Ad/kurum alanları: doldur (mağazada görünmez)
5. OK → devam.

> ### ⚠️ Bu dosyayı ve parolayı kaybetme
> Keystore'u kaybedersen uygulamayı **bir daha güncelleyemezsin** — Play farklı
> imzalı bir yüklemeyi kabul etmez, yeni uygulama olarak yayınlamak zorunda
> kalırsın. Yedeğini parola yöneticinde / harici diskte sakla.
>
> **Parolaları bana yazma.** Gerek yok: aşağıdaki dosyaya sen giriyorsun, kod
> onu okuyor.

## 2. `keystore.properties` dosyasını oluştur

`android/keystore.properties.example` dosyasını aynı klasöre
**`keystore.properties`** adıyla kopyala ve kendi bilgilerinle doldur:

```properties
storeFile=C:/Users/<sen>/keys/tugloon-release.jks
storePassword=<keystore parolan>
keyAlias=tugloon
keyPassword=<anahtar parolan>
```

Bu dosya `.gitignore`'dadır, sürüm kontrolüne girmez. Yoksa release imzası
atlanır (debug derlemeleri etkilenmez).

## 3. AAB üret

Play **APK değil, AAB** (Android App Bundle) ister.

**Android Studio:** Build → Generate Signed App Bundle / APK → **Android App
Bundle** → keystore bilgilerini seç → **release** → Finish.

Çıktı: `android/app/build/outputs/bundle/release/app-release.aab`

> Web kodunu değiştirdiysen önce `npm run android:sync` çalıştır, yoksa eski
> sürümü paketlersin.

## 4. Play Console'da uygulamayı oluştur

[play.google.com/console](https://play.google.com/console) → **Create app**

- **App name:** Tugloon
- **Default language:** Türkçe (veya İngilizce — oyun iki dilli)
- **App or game:** Game
- **Free or paid:** Free
- Beyanları onayla

## 5. Mağaza sayfası (Store listing)

| Alan | Ne koyacaksın |
|---|---|
| Kısa açıklama (80 karakter) | Aşağıda |
| Tam açıklama (4000) | Aşağıda |
| Uygulama ikonu 512×512 | `assets/play/play-icon-512.png` |
| Öne çıkan görsel 1024×500 | `assets/play/play-feature-1024x500.png` |
| Telefon ekran görüntüleri | **En az 2** — gerçek cihazdan çek (aşağıya bak) |

### Ekran görüntüleri

Bunlar **gerçek uygulamadan** olmalı (Play sahte görsel istemiyor, kural ihlali).
Emülatörde ya da telefonda oyunu aç:

- Emülatörde: emülatör araç çubuğundaki **fotoğraf makinesi** ikonu.
- Telefonda: normal ekran görüntüsü (Güç + Ses kısma).

Şunları çek: **oynanış** (balon + bariyer + skor), **rozet ekranı**, **irtifa
bandı değişimi** (altın saat / gece), **oyun sonu ekranı**.

### Hazır metinler

**Kısa açıklama:**
```
Balonu değil, ipin ucunu tutuyorsun. Aradaki gecikme oyunun tamamı.
```

**Tam açıklama:**
```
Tugloon, tek parmakla oynanan bir refleks oyunu.

Balonu doğrudan yönetmiyorsun — altına bağlı ipin ucundan tutuyorsun. Balon seni
sallanarak, gecikmeli takip ediyor. Bu gecikmeyi öğrenmek oyunun kendisi.

• Sarkaç kontrolü: dokun, sürükle, savrul
• Daralan bulut şeritlerinden geç, duvara çarpma
• Boşluğun tam ortasından geç: perfect ve combo çarpanı
• 5 gökyüzü: sabah, altın saat, alacakaranlık, gece ve nadir aurora
• 16 rozet, 5 balon
• Günün Koşusu: her gün herkese aynı diziliş
• Türkçe ve İngilizce

İsteğe bağlı ödüllü reklamlar ve seyrek geçiş reklamları içerir. Uygulama içi satın alma yoktur. Oyun internet olmadan da oynanır; internet yalnızca reklamlar için gerekir.
```

## 6. Zorunlu formlar

### Gizlilik politikası
Play bir **URL** ister. [`docs/GIZLILIK.md`](GIZLILIK.md) hazır — bir yerde
yayınla ve linkini gir. En kolayı: GitHub deposunda public yapıp dosyanın
bağlantısını vermek, ya da GitHub Gist.

### Data safety (Veri güvenliği) — DİKKAT: reklam var
Oyunun kendisi veri toplamıyor **ama Google AdMob topluyor**. Formda bunu
beyan etmelisin (yanlış beyan uygulamanın kaldırılmasına yol açar):

- *Does your app collect or share any of the required user data types?* → **Yes**
- Veri türü: **Device or other IDs** (reklam kimliği) → topluyor ve paylaşıyor
- Muhtemel ek: **Location → Approximate location** (AdMob IP tabanlı kullanır)
- **Purpose:** Advertising or marketing
- *Is data encrypted in transit?* → **Yes**
- *Can users request deletion?* → reklam kimliği cihaz ayarlarından sıfırlanır
- Oyun ilerlemesi (skor/rozet) yalnızca cihazda → bu "toplama" sayılmaz, beyan etme

> Kesin liste için Google'ın rehberine bak:
> [AdMob & Data safety](https://support.google.com/admob/answer/11150250).

### Content rating (İçerik derecelendirmesi)
Anketi doldur. Oyunda şiddet, kumar, kullanıcı etkileşimi, konum, satın alma
**yok** → en düşük derece (3+ / Everyone) çıkar. (Reklam içeriği ayrı sorulur.)

### Ads (Reklamlar)
Uygulamada **reklam VAR** → **"Yes, my app contains ads"** seç. Play, uygulama
sayfasında "Contains ads" rozeti gösterir.

### Diğer
- **Target audience:** Tugloon, **13+ genel oyuncu kitlesi** olarak konumlandırılır.
  Çocuklara (13 altı) hedeflenmez; mağaza formunda gerçek hedef kitleyi bu şekilde belirt.
- **App access:** giriş/şifre gerekmiyor → tüm içerik erişilebilir

## 7. Yayınla

1. **Testing → Internal testing** ile başla (kendine ve birkaç kişiye açık,
   onay hızlı). AAB'yi buraya yükle, telefonuna kurup gerçek koşullarda dene.
2. Sorun yoksa **Production → Create new release** → aynı AAB.
3. İlk incelemede yeni hesaplarda birkaç gün sürebilir.

---

## Sonraki güncellemelerde

Her yeni yüklemede **`versionCode` artmalı**:

`android/app/build.gradle` içinde
```gradle
versionCode 2          // 1 → 2 → 3 …
versionName "1.0.1"    // kullanıcıya görünen sürüm
```

Sonra: `npm run android:sync` → AAB üret → yükle.

## Doğrulanmadı — ilk derlemede kontrol et

Gradle derlemesini bu ortamda çalıştıramadım (kum havuzu ağ kısıtı), bu yüzden
**AGP/Gradle yükseltmesi cihazda test edilmedi.** Studio'da ilk açılışta:

- **`android-35` SDK platformu** indirilmesi istenebilir → kabul et.
- Gradle 8.11.1 ilk çalıştırmada indirilir (birkaç dakika).
- Sync hata verirse: **File → Sync Project with Gradle Files**, gerekirse
  Studio'nun **AGP Upgrade Assistant** önerisini kabul et.

Hata çıkarsa metnini paylaş, birlikte çözeriz.
