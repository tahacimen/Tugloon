/**
 * sim.ts'i esbuild ile bellekte paketleyip çalıştırır.
 * Ayrı bir test koşucusuna bağımlılık eklemeye değmez — vite zaten esbuild getiriyor.
 */
import { build } from "esbuild";

const entry = process.argv[2] === "probe" ? "tests/probe.ts" : "tests/sim.ts";

const result = await build({
  entryPoints: [entry],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "es2022",
  write: false,
});

const code = result.outputFiles[0].text;
await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
