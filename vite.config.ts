import { defineConfig } from "vite";

export default defineConfig({
  // Capacitor WebView'ı dosyaları göreli yoldan yükler.
  base: "./",
  build: {
    target: "es2022",
    // Ses yok, görsel asset yok — her şey kod. Tek dosyaya yakın çıktı istiyoruz.
    assetsInlineLimit: 100_000,
  },
  server: {
    host: true,
    port: 5173,
  },
});
