# Tugloon — Oyun Tasarım Dokümanı (GDD)

> Sürüm 0.2 · 22 Temmuz 2026
> Bu doküman, `balon-oyunu-konsept.md` (v0.1) belgesinin çelişkileri giderilmiş ve
> sayısallaştırılmış halidir. v0.1 artık geçersizdir.

---

## 1. Tek Cümlelik Özet

Sürekli yükselen bir balonu, altına bağlı uzun bir ipin ucundan tutup sallayarak
daralan bulut şeritlerinin arasından geçirdiğin, tek parmakla oynanan bir refleks oyunu.

**Tür:** Casual arcade / endless survival
**Platform:** Android + iOS (portrait, tek el)
**Oturum süresi hedefi:** 25–60 saniye
**Ayırt edici unsur:** Kontrol doğrudan değil — *sarkaç gecikmeli*. Oyuncu balonu değil,
ipin ucunu kontrol eder. Bu gecikme oyunun tüm zorluğunu ve karakterini oluşturur.

---

## 2. Çözülen Çelişkiler (v0.1 → v0.2)

| # | v0.1'deki sorun | v0.2 kararı |
|---|---|---|
| 1 | "Balon Y'de sabit" + "üst/alt sınıra çarpma → ölüm" — mantıksal imkânsız | Balon Y'de **sabit**. Ölüm kaynakları: **sol/sağ duvar** ve **bariyer**. Üst/alt sınır yok. |
| 2 | Gökyüzü temasında yeşil çim bariyerler | Bariyerler artık **koyu turkuaz bulut şeritleri** — tematik olarak gökyüzüne ait |
| 3 | Piksel-art balon + yumuşak gradyan gökyüzü (stil çatışması) | Tek dil: **modern flat vector + gradyan + glow** |
| 4 | Ölçüler `px` cinsinden (cihaza göre bozulur) | Tüm ölçüler **sanal dünya birimi** (1080×1920) ve balon çapına oranlı |
| 5 | İp fiziği tanımsız | Sönümlü yay modeli, tüm katsayılar §4'te |
| 6 | Rastgele gap → geçilemez diziler üretebilir | **Çözülebilirlik kısıtı** formülü, §5.3 |
| 7 | Tek boyutlu zorluk eğrisi | Gap daralması + kayma hızı + gap sapması, üç eksenli, §5.4 |
| 8 | Skor sadece +1 | Combo + perfect-pass sistemi, §6 |

---

## 3. Koordinat Sistemi ve Ekran Düzeni

Tüm oyun mantığı **sanal dünya birimi (DB)** ile çalışır. Render aşamasında ekrana ölçeklenir.

```
Sanal tuval : 1080 × 1920 DB  (9:16)
Ölçekleme   : contain + dikey kırpma yerine "cover-x, extend-y"
              → Genişlik her zaman tam 1080 DB. Yükseklik cihaza göre 1700–2100 DB arası değişir.
              → Oynanış genişliğe bağlı olduğu için adalet korunur; uzun ekranlar
                sadece daha fazla gökyüzü görür.
Safe area   : Üst ve alt çentik/gesture bar CSS env() ile HUD'a uygulanır, oyun alanına değil.
```

### Dikey yerleşim

| Öğe | Konum | Gerekçe |
|---|---|---|
| Balon merkezi | Ekran yüksekliğinin **%66**'sı (üstten) | Yukarıda bariyeri görecek alan, aşağıda ip için yer |
| İp tutamacı (parmak) | Balonun ~260 DB altı ≈ **%80** | Başparmak erişim bölgesi; parmak balonu ve bariyeri **kapatmaz** |
| Skor HUD | Üst-orta, safe-area altı | |
| Duraklat butonu | Üst-sağ, 120×120 DB dokunma alanı | |

> **Kritik UX kararı:** İp uzunluğunun tek amacı estetik değil — parmağın ekranı
> kapatma (occlusion) problemini çözer. İp kısaltılırsa oynanabilirlik bozulur.

---

## 4. Fizik ve Kontrol

### 4.1 Model

Balonun **Y'si sabittir.** Tek serbestlik derecesi: **X ekseni.**
İp, tutamaç ile balon arasında **sönümlü yay** (damped spring) olarak modellenir.

```
Tutulurken (pointer down):
    ax = K_taut * (handleX - balloonX) - C_taut * vx

Bırakıldığında (pointer up):
    ax = -C_free * vx          // ip gevşer, balon süzülerek yavaşlar

Her adımda:
    vx = clamp(vx + ax * dt, -V_MAX, +V_MAX)
    balloonX += vx * dt
```

### 4.2 Katsayılar (ayarlanabilir — `tuning.ts`)

| Sabit | Değer | Birim | Not |
|---|---|---|---|
| `K_TAUT` | **34.0** | 1/s² | Yay sertliği |
| `C_TAUT` | **6.6** | 1/s | Sönümleme |
| `C_FREE` | **1.4** | 1/s | Bırakınca sürüklenme (yarılanma ~0.50 s) |
| `V_MAX` | **900** | DB/s | Yatay hız tavanı |
| `ROPE_LEN` | **260** | DB | Balon merkezi → tutamaç |
| `BALLOON_R` | **46** | DB | Görsel yarıçap |
| `HIT_R` | **40** | DB | Çarpışma yarıçapı (%87 — affedicilik payı) |

**Türetilen his değerleri** (bu ikisi "oyun nasıl hissettiriyor"u belirler, doğrudan ayarlanmaz):

```
ω  = √K_TAUT           = 5.83 rad/s   → salınım periyodu ≈ 1.08 s
ζ  = C_TAUT / (2√K)    = 0.57         → az sönümlü: %11 aşım, 1 net sallanma
```

> `ζ = 0.57` bilinçli seçimdir. `ζ ≥ 1` yaparsan gecikme kalır ama **sallanma kaybolur**
> ve oyun ruhsuzlaşır. `ζ < 0.4` yaparsan kontrol edilemez hale gelir.
> **Ayar yaparken tek başına `C_TAUT`'u değil, `ζ`'yi hedefleyerek değiştir.**

### 4.3 Sabit zaman adımı (ZORUNLU)

Yay fiziği değişken `dt` ile **sayısal olarak patlar** (30 FPS'e düşen bir telefonda
balon ekrandan fırlar). Accumulator deseni zorunludur:

```ts
const FIXED_DT = 1 / 120;        // saniye
const MAX_FRAME = 0.25;          // spiral-of-death koruması

accumulator += Math.min(frameTime, MAX_FRAME);
while (accumulator >= FIXED_DT) { step(FIXED_DT); accumulator -= FIXED_DT; }
const alpha = accumulator / FIXED_DT;   // render'da pozisyon interpolasyonu
```

### 4.4 Giriş (input) kuralları

- **Tutamaç konumu = parmağın X'i.** Y'si yok sayılır (Y zaten sabit).
- Parmak ekranın **herhangi bir yerine** basabilir — tutamaca isabet ettirmek gerekmez.
  İlk dokunuşta tutamaç parmağa **anında ışınlanır** (balon ışınlanmaz).
- Çoklu dokunuşta **ilk** pointer geçerli; o kalkarsa aktif ikinciye devredilir.
- `pointercancel` / uygulama arka plana alınma → **otomatik duraklat**.

---

## 5. Engeller ve Prosedürel Üretim

### 5.1 Bariyer anatomisi

```
┌──────────────┐        ┌─────────────────────┐
│  sol segment │  GAP   │    sağ segment      │
└──────────────┘        └─────────────────────┘
0                    gapC                    1080  (DB)
```

| Parametre | Değer |
|---|---|
| Kalınlık | 34 DB (görsel bulut puf'ları ile ~54 DB görünür, çarpışma 34) |
| Dikey aralık | 560 DB (sabit) |
| Başlangıç gap | 314 DB (= balon çapının 3.4 katı) |
| Minimum gap | 190 DB (= balon çapının 2.06 katı) |
| Daralma | Geçilen bariyer başına **−4 DB**, 31. bariyerde tabana oturur |

### 5.2 Kayma hızı

```
scrollSpeed = min(340 + 6 * geçilenBariyer, 720)      // DB/s
```
64. bariyerde tavana ulaşır. Gap daralması 31'de bittiği için zorluk **iki kademeli**
artar: önce alan daralır, sonra tempo hızlanır. Monotonluk kırılır.

### 5.3 Çözülebilirlik kısıtı (v0.1'de eksikti — oyun bozan hata)

Ardışık iki bariyerin gap merkezleri arası mesafe sınırsız olamaz; sarkaç gecikmesi
yüzünden geçilemez diziler oluşur. Her bariyerde:

```
tAvail   = 560 / scrollSpeed                  // sonraki bariyere kalan süre (s)
maxDelta = 0.55 * tAvail * V_MAX              // ulaşılabilir yatay mesafe

gapC_yeni ∈ [gapC_önceki - maxDelta, gapC_önceki + maxDelta]
            ∩ [gapW/2 + 40, 1080 - gapW/2 - 40]
```

`0.55` katsayısı, yayın hedefe oturma süresini ve reaksiyon payını hesaba katan
güvenlik marjıdır. (Ham `V_MAX` mesafesi teorik üst sınırdır, insan oyuncu ona ulaşamaz.)

**Ek kural — art arda aynı yön yasağı:** Aynı yönde 3'ten fazla ardışık kaydırma
üretilmez; yoksa oyuncu duvara sıkışır.

### 5.4 Zorluk eğrisi — üç eksen

| Bariyer | Gap (DB) | Hız (DB/s) | Hissiyat |
|---|---|---|---|
| 0–5 | 314 → 294 | 340 → 370 | Isınma, neredeyse ölünmez |
| 6–20 | 290 → 234 | 376 → 460 | Öğrenme, ilk ölümler |
| 21–31 | 230 → 190 | 466 → 526 | Alan daraldı, dikkat gerekiyor |
| 32–64 | 190 (sabit) | 532 → 720 | Tempo yükseliyor, refleks sınavı |
| 65+ | 190 | 720 | Dayanıklılık, skor yarışı |

### 5.5 Başlangıç toleransı (grace)

- İlk bariyer, oyun başladıktan **1.6 s** sonra ekrana girer.
- İlk oturumda (kalıcı bayrak) ilk 2 bariyerde ölüm yok — sadece nazik bir sarsıntı.

---

## 6. Skor ve Ödül Döngüsü

| Olay | Koşul | Puan |
|---|---|---|
| Geçiş | Bariyer geçildi | **+1** |
| Damla | Renk damlası toplandı | **+2** |
| Altın damla | Yolun yanındaki altın damla toplandı | **+10** |
| Perfect | Balon merkezi, gap merkezinin **±%22**'si içinde | **+1 bonus**, combo +1 |
| Combo kaybı | Perfect olmayan geçiş | combo → 0 |
| Combo çarpanı | 3 / 6 / 10 perfect | ×2 / ×3 / ×5 (sonraki perfect bonuslarına) |

**Skorlama anı:** Bariyerin **merkezi** balon hizasını geçtiğinde tetiklenir — en yakın
yaklaşma anı budur. Bariyerin *üstü* geçildiğinde tetiklenirse çarpışma penceresi hâlâ
açık olduğu için "puan aldı, hemen öldü" durumu oluşur ve oyuncu bunu hata olarak algılar.

**Neden:** Sadece "+1 geç" sistemi oyuncuya *hedef* vermez. Perfect-pass, ustalaşan
oyuncuya aynı bariyerden farklı bir şey isteme sebebi verir → tekrar oynanabilirlik.

**Geri bildirim:** Perfect'te → balonun etrafında halka dalgası, hafif haptik `light`,
yükselen ses tonu (combo arttıkça pentatonik dizide bir nota yukarı). Combo kaybında ses düşer.

---

## 7. Sanat Yönü

### 7.1 Stil

Modern flat vector. Keskin kenar yok, her şey yumuşak yuvarlatılmış. Doku yok,
gradyan ve glow var. Outline yok. Gölgeler tek yönlü, düşük opaklıklı, bulanık.

### 7.2 Renk paleti — "Sabah" (varsayılan)

| Rol | Hex | Kullanım |
|---|---|---|
| Gökyüzü üst | `#5FC9F0` | Dikey gradyanın tepesi |
| Gökyüzü orta | `#A6E4F7` | |
| Gökyüzü alt | `#FDE7C4` | Ufuk ısısı |
| Balon gövde | `#FF5A76` → `#E23A5C` | Radyal gradyan |
| Balon parlama | `#FFD1DA` %70 | Sol üst spekülar nokta |
| İp | `#3E4A63` %55 | Gevşekken düz, gerginken kesikli + hafif eğri |
| Bariyer gövde | `#2E7F94` → `#1E5F73` | Koyu turkuaz — açık gökyüzünde en yüksek okunabilirlik |
| Bariyer puf | `#FFFFFF` %85 | Kenarlardaki bulut yumruları |
| Vurgu / perfect | `#FFC93C` | Halka dalgası, combo yazısı |

> **Kontrast notu:** Bariyer/gökyüzü arası luminans farkı ≥ 4.5:1 tutulmalı.
> Renk körü oyuncular için ayırt edicilik **renge değil, koyuluk farkına** dayanır — bu
> yüzden koyu turkuaz seçildi, v0.1'deki yeşil değil.

### 7.3 İrtifa bantları — görsel ödül sistemi

Her **25 bariyerde** gökyüzü paleti bir sonraki banda **3 saniyede yumuşak geçiş** yapar.
Uygulama maliyeti neredeyse sıfır (iki palet arası lerp), algılanan değer çok yüksek.

| Bant | Bariyer | Tema | Gökyüzü |
|---|---|---|---|
| 1 | 0–24 | Sabah | Açık mavi → şeftali |
| 2 | 25–49 | Altın saat | Turuncu → lavanta |
| 3 | 50–74 | Alacakaranlık | Mor → lacivert (ilk yıldızlar belirir) |
| 4 | 75–99 | Gece | Lacivert → siyah, yıldız alanı + ay |
| 5 | 100+ | Aurora | Yeşil-mor dalgalı gökyüzü, en nadir görülen ödül |

> Bu, "ne kadar yükseldim?" sorusuna skordan daha güçlü cevap verir ve
> ekran görüntüsü paylaşımını tetikler. Aurora'yı gören oyuncu ekran görüntüsü alır.

### 7.3.1 Bariyer rengi banda bağlıdır (zorunlu)

Gökyüzü koyulaştıkça **sabit renkli bariyer okunamaz hale gelir.** Bu yüzden bariyer
rengi de banda bağlı bir tablodur; 3. banttan itibaren **luminans tersine döner**
(koyu gökyüzünde açık bariyer). Kontrast oranı her bantta ≥ 4.5:1 korunur.

| Bant | Gökyüzü | Bariyer | Bulut pufu |
|---|---|---|---|
| 1 Sabah | açık mavi | `#1E5F73` koyu turkuaz | `#FFFFFF` |
| 2 Altın saat | turuncu | `#2A4A6B` koyu mavi | `#FFF4E6` |
| 3 Alacakaranlık | mor | `#C4B2E4` açık lila | `#FFFFFF` |
| 4 Gece | siyaha yakın | `#9FB6E0` açık mavi | `#E2ECFF` |
| 5 Aurora | koyu turkuaz-yeşil | `#BFF3D8` açık nane | `#F0FFF8` |

Bant geçişinde bariyer rengi de gökyüzüyle birlikte lerp edilir — anlık renk sıçraması olmaz.

### 7.4 Parallax katmanları

| Katman | Hız çarpanı | İçerik |
|---|---|---|
| Uzak | 0.12× | Soluk büyük bulut kütleleri, %25 opaklık |
| Orta | 0.35× | Orta boy bulutlar, %45 opaklık |
| **Oyun** | **1.00×** | Bariyerler, balon, ip |
| Ön | 1.45× | Bulanık ince bulut tülleri, %30 opaklık, balonun **önünden** geçer |

Ön katman derinlik hissinin %80'ini tek başına verir — atlanmamalı.

### 7.5 Parçacık ve efektler

| Tetik | Efekt |
|---|---|
| Sürekli | Balonun altından 2–3 küçük kıvılcım/toz, yukarı doğru |
| Hızlı yatay hareket | Balonun arkasında hız çizgileri (opaklık ∝ \|vx\|) |
| Perfect geçiş | Genişleyen altın halka + 8 kıvılcım |
| Combo ≥ 3 | Balonun etrafında sürekli hafif altın aura |
| Ölüm (bariyer) | Balon patlar: 14 lastik parçası + beyaz flash 80 ms + ekran sarsıntısı 260 ms |
| Ölüm (duvar) | Balon duvara yapışıp söner, daha yavaş ve hüzünlü |

---

## 8. Ses ve Haptik

| Olay | Ses | Haptik |
|---|---|---|
| Geçiş | Yumuşak "whoosh" | — |
| Perfect | Pentatonik nota (combo ile yükselir) | `impactLight` |
| Combo kaybı | Alçalan yumuşak ton | — |
| Ölüm | Patlama + ani sessizlik | `notificationError` |
| Yeni rekor | Yükselen arpej | `impactMedium` |
| Buton | Klik | `selection` |

Arka plan: hafif rüzgâr ambiyansı, ses seviyesi `scrollSpeed`'e bağlı.
Müzik yok — kısa oturumlarda müzik yorucudur. Ambiyans + geri bildirim sesleri yeterli.

> Haptik bu kontrol şemasında beklenenden çok daha etkilidir; perfect geçişin
> parmakta hissedilmesi mekaniği "somut" yapar. Atlanmamalı.

---

## 9. Ekranlar ve Akış

```
   Açılış (logo, 1.2 s)
        ↓
   ┌─────────────┐
   │  ANA MENÜ   │  Balon zaten arka planda süzülüyor (canlı sahne, statik ekran değil)
   │  ▸ OYNA     │  Rekor · Ses aç/kapa · Titreşim aç/kapa
   └─────────────┘
        ↓  (ilk kez ise → ÖĞRETİCİ)
   ┌─────────────┐
   │   OYUN      │  ⏸ ile duraklat
   └─────────────┘
        ↓
   ┌─────────────┐
   │ OYUN SONU   │  Skor · Rekor · En yüksek combo · Ulaşılan bant
   │             │  ▸ TEKRAR DENE (tek dokunuş)  ▸ MENÜ  ▸ PAYLAŞ
   └─────────────┘
```

**Öğretici (ilk oturum, oyunun içinde, ayrı ekran değil):**
1. Zaman %35 hızda akar, "Basılı tut" yazısı + parmak ikonu yanıp söner.
2. Oyuncu basınca ip gerilir, "Sürükle" belirir, ilk gap çok geniştir.
3. İlk bariyer geçilince tam hıza geçilir, öğretici kapanır.
4. Öğretici **atlanabilir** olmalı (ekranın üstünde küçük "atla").

**Tekrar deneme sürtünmesi sıfır olmalı:** Ölüm → 0.8 s sonuç animasyonu → tek dokunuşla
yeniden başla. Ara ekran, reklam, geri sayım yok. Bu tür oyunlarda elde tutmanın
en büyük belirleyicisi budur.

---

## 10. Teknik Mimari

**Yığın:** TypeScript + HTML5 Canvas 2D + Vite → Capacitor (Android/iOS)
Oyun motoru **yok** — bu oyunun ihtiyacı ~1500 satır; Phaser'ın 1 MB'ı gereksiz yük.

```
src/
  main.ts               Bootstrap, canvas kurulumu, DPR ölçekleme
  core/
    loop.ts             Sabit timestep + interpolasyon
    input.ts            Pointer olayları → handleX
    state.ts            Sonlu durum makinesi (menu|tutorial|play|pause|dead)
    rng.ts              Tohumlanabilir PRNG (tekrarlanabilir test için)
  game/
    tuning.ts           TÜM sihirli sayılar burada, tek dosya
    balloon.ts          Yay fiziği
    barriers.ts         Üretim + havuz (pooling) + çözülebilirlik kısıtı
    collision.ts        Daire ↔ AABB
    scoring.ts          Skor, combo, perfect
  render/
    sky.ts              Gradyan + irtifa bandı lerp
    parallax.ts         Bulut katmanları
    entities.ts         Balon, ip, bariyerler
    particles.ts        Havuzlanmış parçacık sistemi
    hud.ts              Skor, combo, butonlar
  platform/
    audio.ts            WebAudio, tek AudioContext, önceden yüklü buffer
    haptics.ts          Capacitor Haptics + web fallback
    storage.ts          Capacitor Preferences (rekor, ayarlar, ilk oturum bayrağı)
```

**Performans kuralları:**
- Oyun döngüsünde **sıfır tahsis** (allocation) — parçacıklar ve bariyerler havuzlanır.
- `ctx.save()/restore()` yerine açık durum yönetimi (sıcak yolda maliyetli).
- Statik gradyanlar offscreen canvas'a bir kez çizilip cache'lenir.
- Hedef: **60 FPS**, düşük seviye cihazda düşerse parçacık sayısı otomatik azaltılır.
- DPR tavanı 2.0 (3× ekranlarda gereksiz piksel doldurmaktan kaçınılır).

---

## 11. MVP Kapsamı (v1.0)

**Dahil:** ✅ Fizik ve kontrol · ✅ Prosedürel bariyerler + çözülebilirlik · ✅ Skor/combo/perfect ·
✅ Rekor kaydı · ✅ 5 irtifa bandı · ✅ Parallax + parçacıklar · ✅ Ses + haptik ·
✅ Menü / öğretici / oyun sonu ekranları · ✅ Duraklat + arka plan yönetimi ·
✅ 16 rozet · ✅ 5 balon · ✅ İstatistikler · ✅ Günün Koşusu · ⬜ Android APK

**Hariç (v1.1+):** Rekor hayaleti · Liderlik tablosu · Reklam / IAP · iOS derlemesi

---

## 12. Doğrulama Kontrol Listesi

Oyun "bitti" sayılmadan önce:

- [ ] 30 FPS'e zorlanmış cihazda fizik aynı hissi veriyor (sabit timestep testi)
- [ ] 100 bariyerlik prosedürel dizi, bot ile %100 çözülebilir (çözülebilirlik testi)
- [ ] Küçük ekran (iPhone SE, 375×667 CSS px) ve tablette gap zorluğu aynı
- [ ] Uygulama arka plana alınıp dönünce oyun duraklamış ve fizik sıçramamış
- [ ] Ölümden yeniden başlangıca ≤ 1 dokunuş, ≤ 1 saniye
- [ ] Sesler kapalıyken oyun hâlâ okunabilir (haptik + görsel yeterli)
- [ ] Balon hiçbir durumda ekrandan çıkamıyor (V_MAX ve clamp doğrulaması)
- [ ] **16 rozetin her biri gerçek oyun döngüsünde kazanılabiliyor** (§14.1.1 —
      bu kontrol iki imkânsız rozeti yakaladı, atlanmamalı)

---

## 13. Açık Kararlar

1. **Bariyer görsel teması** — "koyu turkuaz bulut şeridi" önerildi. Alternatifler:
   uçurtma ipleri, kuş sürüsü, rüzgâr akıntısı bantları.
2. **Balon karakterine yüz eklensin mi?** Yüz, karakteri sevimli ve pazarlanabilir yapar;
   ama saf soyut estetiği bozar.
3. ~~**v1.1 skin ekonomisi**~~ — **karara bağlandı, §14.2.** Ne skor eşiği ne para birimi:
   balonlar rozet sayısıyla açılıyor.

---

## 14. Rozetler, Balonlar ve Günün Koşusu

### 14.1 Rozetler — 16 adet, 4 grup

**Tasarım kuralı:** rozet oyuncuya *yeni bir oynama sebebi* vermeli. "100 kere oyna"
tipi rozetler sabır ölçer, beceri değil. 16'nın 13'ü oyuncudan farklı bir şey
denemesini istiyor; 3'ü arka planda kendiliğinden dolduğu için sürtünme yaratmıyor.

| Grup | Rozet | Koşul |
|---|---|---|
| İrtifa | Altın Saat | Tek oyunda 25 bariyer |
| | Alacakaranlık | 50 bariyer |
| | Gece Uçuşu | 75 bariyer |
| | Aurora | 100 bariyer |
| | Stratosfer | 150 bariyer |
| Ustalık | Nişancı | Üst üste 3 perfect |
| | Keskin Nişancı | Üst üste 10 perfect |
| | Kusursuz | Üst üste 20 perfect |
| | **Sarkaç Ustası** | Perfect anında \|vx\| ≥ **320 DB/s** |
| Cesaret | Serbest Bırak | Parmak ekranda değilken bariyer geç |
| | Tek Nefes | Parmak kaldırmadan 25 bariyer |
| | **Duvar Öpücüğü** | Ölüm çizgisine **70 DB**'den yaklaş, sonra bir bariyer geç |
| | Soğukkanlı | En dar boşlukta 3 ardışık perfect |
| Yolculuk | Yüz Uçuş | Toplam 100 oyun |
| | Bin Bariyer | Toplam 1000 bariyer |
| | Maratoncu | Tek oyunda 200 bariyer |

**Öğreticide rozet verilmez** — ölümsüzken kazanılan rozet hak edilmiş sayılmaz.

### 14.1.1 İki eşik ölçümle düzeltildi

Bu bölüm, tahminle konan sayıların neden test edilmesi gerektiğinin kaydıdır.
Ölçüm betiği: `npm run probe`.

| Eşik | İlk değer | Ölçüm | Yeni değer |
|---|---|---|---|
| `FAST_PERFECT_SPEED` | 700 DB/s | 3848 perfect geçişte gözlenen **en yüksek hız 256 DB/s** | **320 DB/s** |
| `NEAR_WALL_DIST` | 20 DB | O pencereye yaklaşan her pilot duvara çarptı; güvenli en yakın ~70 DB | **70 DB** |

**Sarkaç Ustası neden imkânsızdı:** perfect, gap merkezinde olmak demektir — oraya
nişan alan yay yavaşlayarak yerleşir. Yüksek hızda merkezden geçmek ancak kasıtlı
geç tepki verip içinden savrulmakla olur. 320'de dikkatli oyuncunun perfect'lerinin
%0'ı, kasıtlı savrulanın %6.5'i eşiği geçiyor — kumar değil, öğrenilebilir bir teknik.

**Duvar Öpücüğü neden ölümcüldü:** yay bilinçli olarak %11 aşımlıdır (ζ=0.57).
20 DB'lik pencere ölüm çizgisine bitişik olduğu için her yaklaşma çarpmayla bitiyordu.
70 DB, balon çapının (92 DB) altında kaldığı için hâlâ anlamlı bir tehlike eşiği.

> **Geometrik kısıt:** bariyer hizasındayken duvara 40 DB'den fazla yaklaşılamaz
> (`EDGE_MARGIN` 40 + `HIT_R` 40 → gap kenarı x=80'den öncesine düşemez).
> Bu rozet tasarım gereği **bariyerler arasındaki serbest uçuşta** kazanılır.

### 14.2 Balonlar

Beş balon, hepsi prosedürel gradyan — tek bir görsel dosyası yok, paket boyutu
değişmiyor. **Dükkân, para birimi, enerji yok:** rozet biriktikçe açılırlar.

| Balon | Gereken rozet |
|---|---|
| Mercan | 0 (başlangıç) |
| Deniz | 4 |
| Lavanta | 8 |
| Altın | 12 |
| Aurora | 16 (tam koleksiyon) |

### 14.3 Günün Koşusu

Her gün herkese aynı bariyer dizisi. Sınırsız deneme, günün en iyisi kaydedilir.
Tohum yerel tarihten üretilir (`FNV-1a`) — oyuncu kendi gününü yaşar, UTC'yi değil.
Sunucu gerekmez; tohumlanabilir PRNG ilk günden mimaride olduğu için maliyeti ~60 satır.

### 14.4 Rozet bildirimi

Ekranın üstünde **2 saniyelik bir şerit** kayar, oyun akmaya devam eder.
25–60 saniyelik bir oturumda oyunu durdurmak pahalıdır; tekrar deneme sürtünmesi
elde tutmanın en büyük belirleyicisidir (§9).

### 14.5 Eklenmeyenler

| Öneri | Neden hayır |
|---|---|
| Kıl payı bonusu | **Perfect ile doğrudan çelişir.** Perfect merkezden geçmeyi ister, kıl payı kenardan; iki zıt hedef ikisini de anlamsızlaştırır. "Duvar Öpücüğü" bu hazzı tek seferlik veriyor. |
| Para birimi / dükkân | Araya giren her ekran tekrar deneme sürtünmesini artırır. Rozet zaten bir başarı ölçüsü; üstüne ekonomi katman ekler, derinlik eklemez. |
| Rekor hayaleti | Ertelendi. Mimari uygun (sabit timestep + tohumlu RNG → girdi kaydı birebir oynatılabilir) ama sadelikten çalıyor. |

### 14.6 Mimari

Rozet motoru (`src/game/badges.ts`) **saftır**: render, ses veya depolama çağırmaz,
sadece "şu rozetler açıldı" listesi döndürür. Böylece 16 rozetin hepsi başsız
simülasyonda test edilebilir — aksi halde bir rozetin hiç tetiklenmediğini ancak
oyuncu şikâyet edince öğrenirdik. (Nitekim iki tanesi tam olarak böyle yakalandı.)

`World` izleme alanlarını doldurur, `main.ts` kaydeder ve gösterir.

---

## Kayıp Renkler güncellemesi

Hikaye: fırtına bulutu Gümbür bayrama çağrılmadığı için gök adalarının renklerini
yutar. Mina'nın balonu Tugi renkleri geri toplar. §7.1'deki "outline yok, sade
vektör" yönünün yerini parlak, şekerleme renkli çizim alır.

**Damlalar.** Her kapının boşluğunda bir, iki kapının arasında üç eşya durur. Başta
düz yolu gösterirler. Zorlaştıkça dizi yay ya da S gibi kıvrılır, kapıdaki damla da
direğin yanına kayar: güvenli geçmek mi, damlayı almak mı? Sonsuz modda bu 4. kapıda
başlar, 45. kapıda en zora ulaşır; hikayede her dünya biraz daha zor başlar. Ortadaki bazen güç, üç kapıda bir de altın damladır. Altın, yolun
110–165 DB yanındadır: almak için bilerek sapmak gerekir. Şimşek ya da kuş varsa
damlalar onun güvenli yanına geçer, asla tuzak olmaz. Hikayede altın 3 damla sayılır.
Her yeni dünyaya solgun girilir; 32 damla renkleri tamamlar ve +5 puan verir.

**Güçler.** İlki 5. kapıda, sonra 8–12 kapıda bir. İlk beşi sabit sırayla tanıtılır.

| Güç | Etki |
|---|---|
| Dev Tugi | 5 s boyunca 2.3 kat büyür, kapıları kırar |
| Kalkan | Bir çarpmayı yutar |
| Mıknatıs | 8 s yakındaki damlaları çeker |
| Kum saati | 5 s dünya %60 hızda akar, balonun yayı değişmez |
| Roket | 2.2 kat hızla üç kapı kırar |

Kırılarak geçilen kapı +1 puandır; combo ne artar ne sıfırlanır. Güç bitince 1 s
dokunulmazlık vardır. Güç yerleşimi tohuma bağlıdır: Günün Koşusu herkeste aynıdır.

**Aksiyon.** Kapı kırılınca sarsıntı, 0.09 s ağır çekim, parçalar ve güçlü titreşim.
Sarsıntı Ayarlar'dan kapatılır; cihazda "hareketi azalt" açıksa kapalı başlar.

**Hikaye modu.** Harita, bölüm kartı, konuşma sahneleri. Bölüm hedefe ulaşınca biter
(damla, kapı, tam orta, kırma); süre sınırı yoktur. Üç can vardır ve kalan can =
yıldız. Reklamla devam ve koşu rozetleri hikayede yoktur; rekorlar etkilenmez.
Bölümler `levels.ts` içindedir. Test: her bölüm üç ip uzunluğunda üç yıldızla
bitirilebilir, dikkatsiz oyuncu (±150 DB şaşan) 8 denemede en az 2 kez geçer.
Beş dünyanın tamamı (60 bölüm) açık; hikaye 60. bölümden sonraki sahneyle biter.

**Rüzgâr (2. dünya, Altın Çarşı).** Gümbür kenardan belirir, 1 s uyarır, 2,6 s üfler.
Şiddet ivme değil kayma olarak verilir (95–170 DB), bu yüzden her ip uzunluğunda aynı
kadar iter. Oyuncu ipi Gümbür'e doğru çekerek dengeler; Dev Tugi ve roket etkilenmez.
Test: dengeleyen, umursamayandan belirgin fazla yıldız alır. Sonsuz modda rüzgâr yoktur.

**Gece (3. dünya, Fener Vadisi).** Yalnızca Tugi'nin çevresi aydınlıktır (taban
yarıçap 430–540 DB; iki kapı arası 560 DB). Aydınlık alan yatay elipstir: kapı
görünüyorsa boşluğu da görünür. Fener 3 s tam ışık verir, sonra yavaşça söner; güçler
ve fenerler karanlıkta da parlar. Yeni hedef: fener toplama. Testteki pilot yalnızca
aydınlıktaki kapıyı görür. 34. ve 36. bölümlerde rüzgâr da vardır.

**Şimşek (4. dünya) ve kuşlar (5. dünya).** İkisi de iki kapının ortasında olur,
kapıyla aynı anda asla. Şimşek sütunu 1,1 s parlar, sonra düşer; tam ekran çakma
yoktur (ışığa duyarlılık). Kuş yandan süzülür. Yolundan hiç sapmayan çarpabilir, hafif
kaçan kurtulur. 60. bölümde rüzgâr, karanlık, şimşek ve kuşlar bir aradadır.

**Günlük sandık.** O gün bir oyun bitirince açılır. Her sandık bir kostüm parçası:
Arı 3, Panda 8, Gökkuşağı 15. sandıkta. Seri yok, gün kaçırmak ilerlemeyi silmez;
şans, reklam ve satın alma da yok.

**Ada onarımı.** Haritadaki ada gri başlar; yıldızlar beş parçaya harcanır (bahçe 3,
ağaçlar 4, ev 6, şelale 8, değirmen 9 = 30 yıldız; dünyada 36 var). Sıra serbesttir.
Bakiye saklanmaz, "kazanılan − harcanan" diye hesaplanır. Ada bitince kısa bir sahne
oynar ve o adanın kostümü açılır (Çilek, Karpuz, Fener, Kaptan, Kral); bunlar rozetle açılmaz. Altın
Çarşı'nın parçaları: meydan 3, tezgâhlar 5, çeşme 6, kuleler 8, kubbe 10 = 32. Fener
Vadisi: çayır 3, ağaçlar 5, gölet 6, fenerler 8, konak 10 = 32. Yıldız Limanı: sahil 3, tekneler 5, ev 6,
iskele 8, fener 10. Aurora Sarayı: bahçe 3, kristaller 5, kuleler 6, gökkuşağı 8, saray 10.

**Sırada:** gerçek telefonda deneme ve zorluk ayarı. Sayısal ayarların hepsi `tuning.ts` içindedir.
