import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.tugloon.game",
  appName: "Tugloon",
  // Vite çıktısı. `cap sync` bu klasörü native projeye kopyalar.
  webDir: "dist",
  // Açılış anında beyaz parlama olmasın — oyunun gece zemini.
  backgroundColor: "#0b1424",
  android: {
    // WebView arka planı da aynı koyu zemin.
    backgroundColor: "#0b1424",
  },
};

export default config;
