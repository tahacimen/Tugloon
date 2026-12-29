# Tugloon

Dikey balon oyunu. Balonu değil, altına bağlı **ipin ucunu** tutuyorsun — aradaki
sarkaç gecikmesi oyunun tamamı.

Türkçe ve İngilizce. Menüdeki **TR/EN** düğmesiyle anında değişir; seçim kaydedilir.
İlk açılışta cihaz diline göre gelir.

- Tasarım kararları ve gerekçeleri: [`docs/GDD.md`](docs/GDD.md)
- Android'e derleme: [`docs/ANDROID.md`](docs/ANDROID.md)
- Google Play'e yükleme: [`docs/PLAY-STORE.md`](docs/PLAY-STORE.md)
- AdMob ile para kazanma: [`docs/ADMOB.md`](docs/ADMOB.md)
- Gizlilik politikası: [`docs/GIZLILIK.md`](docs/GIZLILIK.md)

## Oynamak

**Masaüstündeki `Tugloon.html` dosyasına çift tıkla.** Hepsi bu — sunucu yok,
Node yok, kurulum yok.

Grafikler canvas'a çiziliyor, sesler WebAudio ile sentezleniyor. Tek dış dosya
yazı tipi (Baloo 2, OFL) ve o da gömülüyor; her şey tek bir küçük HTML.
Rekorlar ve rozetler `localStorage`'a kaydediliyor, `file://` üzerinde de çalışır.

Yeniden üretmek için:

```bash
npm run tekdosya   # standalone/Tugloon.html (+ Masaüstüne kopyalanır)
```

> **Neden dev sunucusu değil:** `npm run dev` geliştirme için doğru araç ama
> arka planda çalışan bir süreç gerektiriyor; bu makinede bilgisayar uykuya
> geçtiğinde ölüyor ve `npm` PATH'te olmadığı için elle yeniden başlatmak da
> kolay değil. Sadece oynamak için tek dosya sürümü kullan.

## Geliştirme

`baslat.cmd` dosyasına çift tıkla, sonra **http://localhost:5173** adresini aç.
Betik PATH'i kendi içinde ayarlar ve gerekiyorsa bağımlılıkları kurar.
Bu sürümde HMR var — kod değişince tarayıcı anında güncellenir.

Elle çalıştıracaksan: `node` ve `git` bu makinede PATH'te **değil**, önce ekle:

```powershell
$env:Path = "C:\Program Files\nodejs;C:\Program Files\Git\cmd;" + $env:Path
```

```bash
npm install
npm run dev            # http://localhost:5173
npm test               # başsız oynanış simülasyonu (144 kontrol)
npm run probe          # ölçüm betiği — eşik kalibrasyonu için
npm run build          # tsc --noEmit && vite build
npm run android:sync   # build + native projeye kopyala
npm run android:open   # Android Studio'da aç
```

## Mimari

Oyun motoru yok — TypeScript + Canvas 2D, Capacitor ile Android. Görsel ve
ses dosyası yok: her şey kodla çiziliyor ve sentezleniyor.

```
src/
  core/      loop (sabit timestep) · input · rng
  game/      tuning · balloon · barriers · collision · scoring · world
             items (damlalar, güçler) · levels (hikaye) · isles (ada onarımı) · wind (rüzgâr) · night (gece) · hazards (şimşek, kuş) · chest (günlük sandık) · badges · skins · daily
  render/    art (karakterler, adalar, kapılar) · bands · parallax
             entities · hud · stage (menü, harita, konuşma) · particles
  platform/  audio (WebAudio sentez) · haptics (Capacitor) · ads (AdMob) · storage
  i18n.ts    — TÜM görünen metin, TR + EN (mantık dosyaları metin tutmaz)
tests/       sim.ts   — GDD §12 doğrulama listesinin çalıştırılabilir hali
             probe.ts — oynanış ölçümü (test değil, kalibrasyon aracı)
tools/       tekdosya.mjs — tek dosyalık dağıtım üretir
android/     — Capacitor native proje (Android Studio'da açılır)
```

**Dil (`i18n.ts`):** Kullanıcıya gösterilen her dize buradadır. `badges`, `skins`,
`bands` gibi mantık dosyaları yalnızca kimlik ve sayı tutar; adlar dile bağlı
olduğu için i18n'dedir. İki dilin de eksiksiz olması TypeScript tarafından derleme
zamanında zorlanır — eksik bir anahtar derlemeyi durdurur.

`tekdosya.mjs` çıktısı **iife** formatındadır, ESM değil: `file://` üzerinden ES
modülleri CORS nedeniyle engellenir ve `<script type="module">` ile açılan dosya
sessizce çalışmaz. Betik bunu yayından önce doğrular.

**`src/game/tuning.ts` tek doğruluk kaynağıdır.** Oynanışı etkileyen hiçbir sabit
başka dosyada bulunmaz.

## Ayar yaparken

Hissi belirleyen tek sayı sönüm oranıdır:

```
ζ = C_TAUT / (2·√K_TAUT) = 0.57
```

`ζ ≥ 1` yaparsan gecikme kalır ama **sallanma kaybolur** ve oyun ruhsuzlaşır.
`ζ < 0.4` altında kontrol edilemez hale gelir. Tek tek sabitleri değil, ζ'yi hedefle.

## Testler

`npm test` render ve DOM olmadan gerçek fizik/üretim/çarpışma modülleriyle koşar:

| Bölüm | Ne kanıtlar |
|---|---|
| Fizik kararlılığı | 60 s rastgele girdide sonlu kalır; 30/60/144 FPS aynı sonucu verir |
| Bariyer üretimi | Çözülebilirlik kısıtı hiç ihlal edilmez, gap hep alan içinde |
| Ulaşılabilirlik | Kusursuz nişanlı bot, gerçekçi tepki gecikmesiyle 150 bariyeri geçer |
| Zorluk sondajı | Nişan hatası arttıkça hayatta kalma nasıl düşüyor (geçme/kalma değil, sinyal) |
| Rozetler | 16 rozetin hepsi tetiklenebiliyor; açılan tekrar bildirilmiyor |
| **World entegrasyonu** | İzleme alanları **gerçek oyun döngüsünde** doluyor |
| Günün Koşusu | Aynı gün aynı tohum → aynı bariyer dizisi |
| Diller | Her rozet/balon/bant iki dilde adlandırılmış; TR/EN metni farklı |
| Devam et (reklam) | Skoru korur, koşu başına bir kez, dokunulmazlık, düşük skorda önerilmez |

Ulaşılabilirlik testi bilinçli olarak **nişan hatasız** koşar: hata eklemek zorluğu
ölçer, çözülebilirliği değil. Yay %11 aşımlıdır; naif bot bunu telafi etmez,
insan oyuncu öğrenir.

**World entegrasyon testi atlanmamalı.** Rozet koşullarını elle doldurup test etmek
yetmez — asıl risk `World`'ün o alanları hiç doldurmamasıdır. Bu test tam olarak
iki imkânsız rozeti yakaladı (GDD §14.1.1): `Sarkaç Ustası` eşiği ulaşılabilir en
yüksek hızın üç katıydı, `Duvar Öpücüğü` penceresi ise ölüm çizgisine bitişikti ve
yaklaşan her pilot ölüyordu. İkisi de `npm run probe` ölçümüyle yeniden kalibre edildi.

## Tarayıcı tuzakları

Dördü de ilk çalıştırmada yakalandı ve hiçbiri üretim build'inde görünmüyordu —
sadece dev sunucusunda ya da geniş ekranda ortaya çıkıyorlardı.

| Sorun | Neden | Çözüm |
|---|---|---|
| Dev'de hiç stil yok | `<link rel="stylesheet" href="/src/style.css">` — Vite, CSS'i HMR için JS modülüne çevirip `text/javascript` sunar; tarayıcı stylesheet olarak uygulamayı reddeder | `main.ts` içinde `import "./style.css"` |
| Canvas 300×150'de takılı | `ResizeObserver` arka plandaki sekmede teslim edilmiyor | Boyut kontrolü render döngüsünde (`syncSize`) |
| Tutamaç ekran dışında | Geniş ekranda dünya 607 DB'ye düşüyor, tutamaç 661 DB'de kalıyor | `#frame` telefon oranını (9:16) korur |
| Açılışta siyah kare | İlk kare `requestAnimationFrame`'e bağlıydı | Boot'ta bir kare senkron çizilir |

## Durum

Çekirdek oynanış, öğretici, duraklat, skor/combo, 5 irtifa bandı, ses ve haptik
çalışıyor. Üstüne 16 rozet, 5 balon, istatistik ekranı, Günün Koşusu ve TR/EN dil
desteği eklendi. Capacitor Android projesi kuruldu, uygulama ikonu/açılış ekranı
ve Play mağaza görselleri üretildi, `targetSdk 35` + imzalı release yapılandırıldı.
AdMob ile monetizasyon (ödüllü "devam et" + hafif geçiş) **test kimlikleriyle**
kuruldu.

**Kalan:** imza anahtarını oluşturmak + AAB üretip Play'e yüklemek
([`docs/PLAY-STORE.md`](docs/PLAY-STORE.md)); AdMob hesabı açıp gerçek reklam
kimliklerini koymak ([`docs/ADMOB.md`](docs/ADMOB.md)).

Açık kararlar GDD §13'te — bariyer teması ve balonun yüzü.
