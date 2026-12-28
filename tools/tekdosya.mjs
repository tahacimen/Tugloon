/**
 * Tek dosyalık sürüm üretir: dist/Tugloon.html
 *
 * Oyunun hiç dış varlığı yok (grafikler canvas'a çiziliyor, sesler WebAudio ile
 * sentezleniyor), bu yüzden her şey tek bir HTML'e gömülebilir. Sunucu, Node
 * veya PATH gerektirmez — dosyaya çift tıklamak yeterli.
 *
 * ÖNEMLİ: format "iife" olmalı. file:// üzerinden ES modülleri CORS nedeniyle
 * engellenir; <script type="module"> ile açılan dosya sessizce çalışmaz.
 */
import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const result = await build({
  entryPoints: [resolve(root, "src/main.ts")],
  bundle: true,
  format: "iife",
  target: "es2020",
  minify: true,
  // Yazı tipi de tek dosyaya gömülür — file:// üzerinde ayrı dosya yok.
  loader: { ".woff2": "dataurl" },
  write: false,
  absWorkingDir: root,
  // CSS ayrı bir çıktı olarak üretildiği için outdir şart; write:false olduğu
  // için diske hiçbir şey yazılmaz, sadece çıktı yolları adlandırılır.
  outdir: "dist/.tekdosya",
});

let js = "";
let css = "";
for (const file of result.outputFiles) {
  if (file.path.endsWith(".css")) css += file.text;
  else js += file.text;
}

if (!js) throw new Error("esbuild JS üretmedi");

const html = await readFile(resolve(root, "index.html"), "utf8");

const out = html
  // Modül etiketini gömülü klasik betikle değiştir.
  .replace(
    /\s*<script type="module"[^>]*><\/script>/,
    `\n    <script>\n${js}\n    </script>`,
  )
  // Stili head'e göm.
  .replace("</head>", `  <style>\n${css}\n  </style>\n  </head>`);

if (out.includes('type="module"')) {
  throw new Error("modül etiketi kaldırılamadı — file:// üzerinde çalışmaz");
}
if (!out.includes("<style>")) {
  throw new Error("stil gömülemedi");
}

// dist/ değil standalone/ altına yazılır: `vite build` her çalıştığında dist'i
// boşaltır ve tek dosya çıktısını da silerdi. standalone/ ona dokunulmaz.
const outDir = resolve(root, "standalone");
await mkdir(outDir, { recursive: true });
const target = resolve(outDir, "Tugloon.html");
await writeFile(target, out, "utf8");

const kb = (Buffer.byteLength(out, "utf8") / 1024).toFixed(1);
console.log(`Tek dosya hazir: ${target}`);
console.log(`Boyut: ${kb} KB (JS ${(js.length / 1024).toFixed(1)} KB, CSS ${(css.length / 1024).toFixed(1)} KB)`);

// --------------------------------------------------------------- artifact
// Artifact yayını sayfayı kendi <!doctype>/<head>/<body> iskeletine sarar,
// bu yüzden sadece gövde içeriği + stil + betik verilir. Telefondan URL ile
// açıp gerçek cihazda test etmek için.

const bodyMatch = /<body>([\s\S]*)<\/body>/.exec(out);
if (!bodyMatch) throw new Error("body içeriği bulunamadı");

const body = bodyMatch[1].replace(/<script>[\s\S]*?<\/script>/, "").trim();

const artifact = `<title>Tugloon</title>

<style>
${css}

/* Artifact kabuğu sayfayı kaydırabilir; oyun sabit tam ekran kalmalı. */
html, body { margin: 0; height: 100%; overflow: hidden; background: #0b1424; }
</style>

${body}

<script>
${js}
</script>
`;

const artifactPath = resolve(outDir, "Tugloon.artifact.html");
await writeFile(artifactPath, artifact, "utf8");
console.log(`Artifact surumu:  ${artifactPath}`);
