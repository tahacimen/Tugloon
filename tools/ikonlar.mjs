/**
 * Uygulama ikonu ve açılış ekranı kaynaklarını üretir.
 *
 * Balon, gökyüzü ve gece teması oyunun kendi paletiyle (render/entities +
 * render/bands) birebir aynıdır — mağaza ikonu oyunla aynı dili konuşsun.
 *
 * Çıktı: assets/ altına @capacitor/assets'in beklediği PNG'ler. Sonra
 *   npx @capacitor/assets generate --android
 * tüm yoğunlukları (mipmap, splash) bunlardan türetir.
 *
 * SVG'ler sharp ile rasterleştirilir (SVG doğrudan girdi belirsizliğinden kaçınmak için).
 */
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(root, "assets");

/** Balon + ip + tutamaç. Oyunla aynı gradyan ve oranlar. */
function balloon(cx, cy, r, handleDX, handleDY) {
  const knot = `M ${cx - 0.17 * r} ${cy + 0.9 * r} L ${cx + 0.17 * r} ${cy + 0.9 * r} L ${cx} ${cy + 1.24 * r} Z`;
  const hx = cx + handleDX;
  const hy = cy + handleDY;
  return `
    <g>
      <path d="M ${cx} ${cy + r * 1.1} Q ${cx - 0.18 * r} ${cy + (handleDY) * 0.6} ${hx} ${hy}"
            fill="none" stroke="#3E4A63" stroke-opacity="0.55"
            stroke-width="${r * 0.05}" stroke-linecap="round"
            stroke-dasharray="${r * 0.16} ${r * 0.14}"/>
      <circle cx="${hx}" cy="${hy}" r="${r * 0.1}" fill="#FFC93C"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${r * 0.93}" ry="${r}" fill="url(#body)"/>
      <path d="${knot}" fill="#D8304F"/>
      <ellipse cx="${cx - 0.33 * r}" cy="${cy - 0.35 * r}" rx="${r * 0.2}" ry="${r * 0.32}"
               transform="rotate(-28 ${cx - 0.33 * r} ${cy - 0.35 * r})"
               fill="rgba(255,214,222,0.82)"/>
    </g>`;
}

const bodyGrad = `
  <radialGradient id="body" cx="38%" cy="33%" r="75%">
    <stop offset="0" stop-color="#FF8FA3"/>
    <stop offset="0.45" stop-color="#FF5A76"/>
    <stop offset="1" stop-color="#D8304F"/>
  </radialGradient>`;

const skyGrad = `
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#5FC9F0"/>
    <stop offset="0.55" stop-color="#A6E4F7"/>
    <stop offset="1" stop-color="#FDE7C4"/>
  </linearGradient>`;

function cloud(cx, cy, s, op) {
  return `<g fill="#ffffff" fill-opacity="${op}">
    <ellipse cx="${cx}" cy="${cy}" rx="${s}" ry="${s * 0.42}"/>
    <ellipse cx="${cx + s * 0.5}" cy="${cy - s * 0.14}" rx="${s * 0.6}" ry="${s * 0.3}"/>
    <ellipse cx="${cx - s * 0.5}" cy="${cy + s * 0.08}" rx="${s * 0.55}" ry="${s * 0.26}"/>
  </g>`;
}

// ------------------------------------------------------------------ ikonlar

const N = 1024;

// Adaptif arka plan: gökyüzü + yumuşak bulutlar.
const iconBackground = `
<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}" viewBox="0 0 ${N} ${N}">
  <defs>${skyGrad}</defs>
  <rect width="${N}" height="${N}" fill="url(#sky)"/>
  ${cloud(250, 300, 150, 0.35)}
  ${cloud(820, 720, 180, 0.3)}
  ${cloud(560, 880, 120, 0.28)}
</svg>`;

// Adaptif ön plan: yalnızca balon, merkez güvenli bölgede (şeffaf zemin).
const iconForeground = `
<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}" viewBox="0 0 ${N} ${N}">
  <defs>${bodyGrad}</defs>
  ${balloon(512, 452, 175, 46, 300)}
</svg>`;

// Tam kare ikon (legacy + round): gökyüzü + bulut + balon birlikte.
const iconOnly = `
<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}" viewBox="0 0 ${N} ${N}">
  <defs>${skyGrad}${bodyGrad}</defs>
  <rect width="${N}" height="${N}" fill="url(#sky)"/>
  ${cloud(230, 320, 140, 0.32)}
  ${cloud(830, 760, 170, 0.28)}
  ${balloon(512, 430, 185, 52, 320)}
</svg>`;

// -------------------------------------------------------------- açılış ekranı

const S = 2732;
const cx = S / 2;

// Gece teması (oyunun zemini) + balonun arkasında yumuşak parıltı.
const splash = `
<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
  <defs>
    ${bodyGrad}
    <linearGradient id="night" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#101A3C"/>
      <stop offset="0.55" stop-color="#0B1424"/>
      <stop offset="1" stop-color="#05070F"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="46%" r="34%">
      <stop offset="0" stop-color="#FF5A76" stop-opacity="0.28"/>
      <stop offset="1" stop-color="#FF5A76" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${S}" height="${S}" fill="url(#night)"/>
  <circle cx="${cx}" cy="${S * 0.46}" r="${S * 0.34}" fill="url(#glow)"/>
  ${starField()}
  ${balloon(cx, S * 0.46, 300, 84, 520)}
</svg>`;

function starField() {
  let s = "";
  let seed = 7;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 60; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 3 + rnd() * 6;
    // Balonun merkezindeki parlak bölgeye yıldız koyma.
    if (Math.hypot(x - cx, y - S * 0.46) < S * 0.2) continue;
    s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="#ffffff" fill-opacity="${(0.25 + rnd() * 0.5).toFixed(2)}"/>`;
  }
  return s;
}

// ------------------------------------------------- Play Console mağaza görselleri

const FW = 1024;
const FH = 500;

// Öne çıkan görsel (feature graphic). Play bunu mağaza sayfasının üstünde gösterir.
const feature = `
<svg xmlns="http://www.w3.org/2000/svg" width="${FW}" height="${FH}" viewBox="0 0 ${FW} ${FH}">
  <defs>${skyGrad}${bodyGrad}</defs>
  <rect width="${FW}" height="${FH}" fill="url(#sky)"/>
  ${cloud(120, 110, 110, 0.34)}
  ${cloud(880, 380, 130, 0.3)}
  ${cloud(640, 90, 80, 0.26)}
  ${balloon(250, 215, 125, 34, 205)}
  <text x="470" y="252" font-family="Segoe UI, Arial, Helvetica, sans-serif"
        font-size="108" font-weight="700" fill="#16263D" letter-spacing="-3">Tugloon</text>
  <text x="474" y="312" font-family="Segoe UI, Arial, Helvetica, sans-serif"
        font-size="34" font-weight="400" fill="#16263D" fill-opacity="0.72">İpin ucundan tut, salla, geç.</text>
</svg>`;

// ---------------------------------------------------------------------- yaz

async function render(svg, name, w, h = w) {
  const png = await sharp(Buffer.from(svg)).resize(w, h).png().toBuffer();
  await writeFile(resolve(outDir, name), png);
  console.log(`  ${name}  (${w}×${h})`);
}

await mkdir(outDir, { recursive: true });
console.log("Kaynaklar üretiliyor → assets/");
await render(iconBackground, "icon-background.png", N);
await render(iconForeground, "icon-foreground.png", N);
await render(iconOnly, "icon-only.png", N);
await render(splash, "splash.png", S);
await render(splash, "splash-dark.png", S);

// Play Console'a elle yüklenecek görseller (uygulamanın içine girmez).
const playDir = resolve(outDir, "play");
await mkdir(playDir, { recursive: true });

// Mağaza ikonu: 512×512, şeffaflık olmamalı → flatten.
const playIcon = await sharp(Buffer.from(iconOnly))
  .resize(512, 512)
  .flatten({ background: "#5FC9F0" })
  .png()
  .toBuffer();
await writeFile(resolve(playDir, "play-icon-512.png"), playIcon);
console.log("  play/play-icon-512.png  (512×512)");

const playFeature = await sharp(Buffer.from(feature))
  .resize(FW, FH)
  .flatten({ background: "#A6E4F7" })
  .png()
  .toBuffer();
await writeFile(resolve(playDir, "play-feature-1024x500.png"), playFeature);
console.log("  play/play-feature-1024x500.png  (1024×500)");

console.log("\nBitti.");
console.log("Uygulama ikonları için: npx @capacitor/assets generate --android");
console.log("Mağaza görselleri: assets/play/ (Play Console'a elle yüklenir)");
