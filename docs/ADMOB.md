# AdMob ile Para Kazanma

Oyun reklamlarla gelir üretecek şekilde kuruldu. **Şu an Google'ın TEST
kimlikleri** kullanılıyor — bu güvenlidir (gerçek para üretmez ama akışı
doğrular). Gerçek gelir için aşağıdaki adımları izle.

## Strateji (tasarımla uyumlu)

Oyunun altın kuralı "tekrar deneme sürtünmesi sıfır" olduğu için reklamlar
saldırgan değil:

| Reklam | Ne zaman | Neden böyle |
|---|---|---|
| **Ödüllü "Devam et"** | Ölünce, isteğe bağlı, koşu başına 1 kez | Ana kazanç. Oyuncu seçer → sürtünme yok, en yüksek eCPM |
| **Geçiş (interstitial)** | İlk 3 oyundan sonra, her 4 oyunda bir, en az 60 sn arayla | Seyrek ve gecikmeli; akışı en az bozar |
| **Banner** | Yok | Dikey düzende oyun alanını ve başparmak bölgesini bozardı |

Bu değerler [`src/game/tuning.ts`](../src/game/tuning.ts) (`ADS_*`, `REVIVE_*`)
ve gösterim koşulları [`src/main.ts`](../src/main.ts) içinde. Reklamı azaltmak
istersen `ADS_INTERSTITIAL_EVERY`'yi büyüt.

## Ne hazır, ne sende

| Hazır ✅ | Sende ⬜ |
|---|---|
| AdMob eklentisi + native yapılandırma | AdMob hesabı |
| Ödüllü "devam et" mekaniği (test edildi) | Uygulamayı AdMob'a kaydetme |
| Geçiş reklamı gating'i | Gerçek App ID + reklam birimi kimlikleri |
| GDPR/UMP onay isteği (kod tarafı) | AdMob konsolunda onay mesajı ayarı |
| Web/standalone'da güvenli no-op | Play Data safety'yi "reklam var" işaretleme |

## 1. AdMob hesabı ve uygulama

1. [admob.google.com](https://admob.google.com) → Google hesabınla gir.
2. **Apps → Add app → Android**. Uygulama henüz Play'de değilse "No" de,
   elle ekle. Uygulama adı: **Tugloon**.
3. Sana bir **App ID** verilir: `ca-app-pub-XXXXXXXX~YYYYYYYY` (tilde `~` içerir).

## 2. Reklam birimleri oluştur

AdMob konsolunda **Ad units → Add ad unit**, iki tane oluştur:

| Tür | Ad | Kimlik biçimi |
|---|---|---|
| **Rewarded** | tugloon-rewarded | `ca-app-pub-XXXX/AAAA` (bölü `/`) |
| **Interstitial** | tugloon-interstitial | `ca-app-pub-XXXX/BBBB` |

## 3. Kimlikleri projeye koy

**a) App ID** — [`android/app/src/main/AndroidManifest.xml`](../android/app/src/main/AndroidManifest.xml)
içindeki `com.google.android.gms.ads.APPLICATION_ID` değerini kendi App ID'nle
(`~` içeren) değiştir.

**b) Reklam birimleri** — [`src/platform/ads.ts`](../src/platform/ads.ts) dosyasında:

```ts
const REAL_IDS = {
  android: { interstitial: "ca-app-pub-XXXX/BBBB", rewarded: "ca-app-pub-XXXX/AAAA" },
  ios: { interstitial: "ca-app-pub-XXXX/DDDD", rewarded: "ca-app-pub-XXXX/CCCC" },
};
const USE_TEST = false;   // ← test yerine gerçek reklamlara geç
```

> **`USE_TEST = false` yapmadan gerçek reklam gösterme.** Kendi test cihazında
> gerçek reklama tıklamak hesabını askıya aldırır. Geliştirirken `true` bırak.

Sonra: `npm run android:sync` → yeniden derle.

## 4. GDPR / onay (Avrupa için)

Kod, açılışta onay durumunu soruyor (`AdMob.requestConsentInfo` →
gerekiyorsa form). Ama formun **içeriğini AdMob konsolunda** ayarlamalısın:

- **Privacy & messaging → GDPR** → bir mesaj oluştur ve yayınla.
- İstersen **App-ads.txt** ve **US eyaletleri (CCPA)** mesajlarını da ekle.

Bu ayar yapılmazsa AB kullanıcılarına onay çıkmaz ve reklam kişiselleştirilmez
(yine de gösterilir, ama daha düşük gelirle).

## 5. Play Data safety'yi güncelle

Reklam eklendiği için Play'deki veri beyanı **değişti**. Ayrıntı:
[`docs/PLAY-STORE.md`](PLAY-STORE.md) → "Data safety" ve "Ads" bölümleri.
Kısaca: veri toplama **Yes**, "Device or other IDs", amaç "Advertising",
ve uygulama "Contains ads" olarak işaretlenir. Gizlilik politikası da güncellendi
([`docs/GIZLILIK.md`](GIZLILIK.md)).

## 6. Test et

**Gerçek reklama ASLA tıklama** (test kimlikleri hariç). Doğrulaman gerekenler:

- Ölünce (skor ≥ 5) **"Reklam izle, devam et"** butonu çıkıyor mu?
- Butona basınca test reklamı açılıyor, izleyince **kaldığın yerden** devam
  ediyor mu (skor korunuyor, balon kısa süre yanıp sönüyor)?
- Birkaç oyun sonra ölüp tekrar dediğinde ara sıra **geçiş reklamı** çıkıyor mu?
- Reklamı yarıda kapatınca ödül verilmiyor (devam etmiyor) — doğru davranış.

Not: **ödüllü "devam et" mantığı** (skor koruma, koşu başına bir kez,
dokunulmazlık, düşük skorda önerilmeme) başsız testlerde doğrulandı
(`npm test` → bölüm 12). Doğrulanmayan tek şey, reklamın gerçek cihazda
**görsel olarak** açılması — onu sen test etmelisin.

## Gelir nereden gelir

- **Ödüllü** en çok kazandıran: yüksek eCPM + oyuncu isteyerek izliyor.
- **Geçiş** ek gelir ama seyrek tutuldu.
- İlk ödemeler için AdMob eşiği vardır (genelde 100 $), banka/vergi bilgisi
  AdMob → Payments'ta doldurulur.
