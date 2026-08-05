# App Store Connect — Alan Alan Doldurma

Kopyala-yapıştır hazır. İngilizce (U.S.) dilinde. Karakter sınırları kontrol edildi.

## Metin alanları (Distribution → App Information / Version)

### Name (uygulama adı) — max 30
```
Tugloon
```

### Subtitle — max 30
```
Hold the string, climb the sky
```
(tam 30 karakter)

### Promotional Text — max 170
```
Take hold of the string, build perfect combos, and drift up through five living skies. One thumb, endless sky, one more run.
```

### Keywords — max 100 (virgülle ayır, boşluk israf; uygulama adını/"game" yazma)
```
balloon,swing,pendulum,arcade,one tap,reflex,rope,endless,sky,climb,skill,daily,combo,casual
```
(92 karakter)

### Description — max 4000
```
You don't steer the balloon — you hold the end of its string.

Tugloon is a one-thumb reflex game with a twist you feel in your fingers. Press and drag anywhere, and the balloon follows the string with a soft, swinging delay. Learning that delay is the whole game.

Slip through the gaps in drifting cloud bars. Hit a gap dead-center for a Perfect and stack your combo multiplier. Miss the wall by a hair, ride the swing, and keep climbing.

The higher you go, the more the sky changes — morning, golden hour, twilight, night under the stars, and the rare shimmering aurora. Each one paints the whole screen.

FEATURES
• Pendulum control: press, drag, swing — easy to try, hard to master
• Perfect passes and combo multipliers reward precision
• 5 living skies as you climb higher
• 16 badges to earn and 5 balloons to unlock
• Daily Run: the same course for everyone, every day
• English and Turkish
• Plays offline — no account needed

Take hold of the string and see how high you can climb.
```

### Support URL
```
https://tahacimen.github.io/Tugloon/support.html
```
(Bu sayfanın GERÇEKTEN yayında olması gerekir — aşağıya bak.)

### Marketing URL — opsiyonel, boş bırakabilirsin ya da:
```
https://tahacimen.github.io/Tugloon/
```

### Copyright
```
© 2026 Taha Çimen
```

## Sol menüdeki bölümler

### Category (App Information)
- **Primary:** Games → **Arcade**
- **Secondary:** Games → **Action** (istersen boş)

### Age Rating (App Information → Age Rating)
Tüm sorulara **None / No** → sonuç **4+**. Şiddet, korku, kumar, müstehcenlik,
kullanıcı etkileşimi, kısıtlanmamış web — hepsi yok.
- **"Does this app use the Advertising Identifier (IDFA)?"** çıkarsa → **Yes**
  (AdMob reklam kimliği kullanıyor).

### Pricing and Availability
- **Free**. Ülkeler: hepsi (istersen sınırla).

## App Privacy (SOL MENÜ → App Privacy) — DİKKAT: reklam var

Bu, Apple'ın "gizlilik etiketi" anketi. Reklam olduğu için **veri toplanıyor**
demen gerekir (yanlış beyan = ret). AdMob için Google'ın resmi Apple rehberine
göre işaretle: https://support.google.com/admob/answer/9755538

Pratik özet — **Data Collected: Yes**, şunları ekle:

| Data Type | Kategori | Amaç | Linked? | Tracking? |
|---|---|---|---|---|
| **Device ID** | Identifiers | Third-Party Advertising | Not linked | **Yes (Tracking)** |
| **Product Interaction** | Usage Data | Analytics / Advertising | Not linked | Yes |
| **Coarse Location** | Location | Advertising | Not linked | Yes |
| **Crash / Performance** | Diagnostics | App Functionality | Not linked | No |

- Oyun ilerlemesi (skor/rozet) yalnızca cihazda tutuluyor → **beyan etme** (toplama değil).
- **"Used to Track You"** = Yes olduğu için iOS'ta **App Tracking Transparency**
  izni istenmeli — bu kodda zaten var (`ads.ts` → `requestTrackingAuthorization`).

## App Review Information (gönderim sırasında)

- **Sign-in required:** No
- **Contact:** Taha Çimen · thcmn4444@gmail.com
- **Notes:**
```
Tugloon is a single-player arcade game. No login or account.
Ads are served via Google AdMob: an optional rewarded "continue" after
game over, and an occasional interstitial between runs. The game works
offline; only ads require a connection. Currently using AdMob test ad
units — real ad units will be enabled for the production release.
```

## Build

"Add Build" → build'i **Codemagic** App Store Connect'e (TestFlight'e) yükleyince
burada belirir. Görünmesi işlemden sonra birkaç dakika sürebilir; sonra bu
sürüme ekle.

## ⚠️ Yapman gereken: URL sayfalarını yayınla

Support URL ve gizlilik URL'i **gerçekten açılmalı**, yoksa Apple reddeder.
GitHub Pages ile `tahacimen.github.io/Tugloon/` altında şu üç sayfa lazım:

- `privacy.html` — gizlilik politikası (App Privacy'de de link istenir)
- `support.html` — basit bir destek/iletişim sayfası
- (opsiyonel) `index.html` — marketing

İstersen `GIZLILIK.md`'den `privacy.html` ve basit bir `support.html` üreteyim,
GitHub Pages'e koyman yeter.
