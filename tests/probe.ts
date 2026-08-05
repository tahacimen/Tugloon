/**
 * Ölçüm betiği (test değil). Rozet eşiklerini tahminle değil, gerçek oynanış
 * verisiyle seçmek için kullanılır. `node tests/run.mjs probe` ile çalışır.
 */
import { World } from "../src/game/world";
import { T, WORLD_W } from "../src/game/tuning";
import { createStats } from "../src/game/badges";
import { wallGap } from "../src/game/balloon";

const WORLD_H = WORLD_W * (812 / 375);
const BALLOON_Y = WORLD_H * T.BALLOON_Y;

const noop = (): void => {};
const stub = new Proxy({}, { get: () => noop }) as never;

interface Pilot {
  handleX: number;
  held: boolean;
}

function drive(
  seed: number,
  pilot: (w: World, p: Pilot) => void,
  onStep: (w: World, prevPerfects: number, prevPassed: number) => void,
  steps: number,
): World {
  const p: Pilot = { handleX: WORLD_W / 2, held: true };
  const input = {
    get handleX() { return p.handleX; },
    get held() { return p.held; },
    consumeTap: () => false,
    release: () => { p.held = false; },
    dispose: noop,
  } as never;

  let died = false;
  const w = new World(
    input, stub, stub,
    { onDeath: () => { died = true; }, onBadges: noop },
    () => 0,
    () => createStats(),
    () => new Set<string>(),
  );
  w.resize(WORLD_H);
  w.start({ tutorial: false, mode: "endless", seed });

  for (let i = 0; i < steps && !died; i++) {
    pilot(w, p);
    const pp = w.run.perfects;
    const pa = w.run.passed;
    w.step(T.FIXED_DT);
    onStep(w, pp, pa);
  }
  return w;
}

// --------------------------------------- 1. Perfect anındaki hız dağılımı

console.log("\nPERFECT ANINDAKİ |vx| DAĞILIMI");
console.log("Yetkin oyuncu simülasyonu: 180 ms tepki gecikmesi, gap merkezini hedefler.\n");

const speeds: number[] = [];
const REACTION_STEPS = Math.round(0.18 / T.FIXED_DT);

for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
  let target = WORLD_W / 2;
  let pending = target;
  let delay = 0;
  let locked: object | null = null;

  drive(
    seed,
    (w, p) => {
      p.held = true;
      const next = w.nextBarrier;
      if (next && next !== locked && BALLOON_Y - next.y < T.SPACING * 1.4) {
        locked = next;
        pending = next.gapCenter;
        delay = REACTION_STEPS;
      }
      if (delay > 0 && --delay === 0) target = pending;
      p.handleX = target;
    },
    (w, prevPerfects) => {
      if (w.run.perfects > prevPerfects) speeds.push(Math.abs(w.balloonVx));
    },
    120 * 400,
  );
}

speeds.sort((a, b) => a - b);
const pct = (q: number): number => speeds[Math.floor(speeds.length * q)] ?? 0;

console.log(`  örneklem      ${speeds.length} perfect`);
console.log(`  ortanca       ${pct(0.5).toFixed(0)} DB/s`);
console.log(`  %75           ${pct(0.75).toFixed(0)} DB/s`);
console.log(`  %90           ${pct(0.9).toFixed(0)} DB/s`);
console.log(`  %99           ${pct(0.99).toFixed(0)} DB/s`);
console.log(`  en yüksek     ${(speeds[speeds.length - 1] ?? 0).toFixed(0)} DB/s`);
console.log(`  V_MAX         ${T.V_MAX} DB/s`);

for (const th of [400, 500, 600, 700, 800]) {
  const hit = speeds.filter((s) => s >= th).length;
  console.log(
    `  eşik ${th}   → perfect'lerin %${((hit / speeds.length) * 100).toFixed(1)}'i geçer`,
  );
}

// ------------------- 1b. Kasıtlı geç tepki: ne kadar hızlı perfect olur?

console.log("\nGEÇ TEPKİ PİLOTU (kasıtlı savrulma)");
const lateSpeeds: number[] = [];
for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 14, 23, 42, 77]) {
  for (const trigger of [140, 200, 260, 320]) {
    drive(
      seed,
      (w, p) => {
        p.held = true;
        const next = w.nextBarrier;
        if (next && BALLOON_Y - next.y < trigger) p.handleX = next.gapCenter;
      },
      (w, prevPerfects) => {
        if (w.run.perfects > prevPerfects) lateSpeeds.push(Math.abs(w.balloonVx));
      },
      120 * 120,
    );
  }
}
lateSpeeds.sort((a, b) => a - b);
const lp = (q: number): number => lateSpeeds[Math.floor(lateSpeeds.length * q)] ?? 0;
console.log(`  örneklem ${lateSpeeds.length} · ortanca ${lp(0.5).toFixed(0)} · %90 ${lp(0.9).toFixed(0)} · en yüksek ${(lateSpeeds[lateSpeeds.length - 1] ?? 0).toFixed(0)} DB/s`);
for (const th of [250, 300, 320, 400, 500]) {
  const hit = lateSpeeds.filter((s) => s >= th).length;
  console.log(`  eşik ${th} → %${((hit / lateSpeeds.length) * 100).toFixed(1)}`);
}

// --------------------------------- 2. Duvara ne kadar yaklaşılabiliyor?

console.log("\nDUVARA ULAŞILABİLEN EN YAKIN MESAFE");
console.log("Kademeli yaklaşan, ölmemeye çalışan pilot.\n");

let bestReach = Infinity;
for (const seed of [13, 21, 34, 55, 89, 144]) {
  let reach = Infinity;
  drive(
    seed,
    (w, p) => {
      p.held = true;
      const next = w.nextBarrier;
      if (!next) return;
      const dist = BALLOON_Y - next.y;
      const left = next.gapCenter < WORLD_W / 2;
      if (dist > 620) {
        const gap = wallGap(w.balloonX);
        // Aşımı hesaba katarak kademeli in: her adımda kalan mesafenin yarısı.
        const stepTo = Math.max(T.HIT_R + 8, w.balloonX - gap * 0.45);
        p.handleX = left ? stepTo : WORLD_W - stepTo;
      } else {
        p.handleX = next.gapCenter;
      }
    },
    (w) => {
      reach = Math.min(reach, wallGap(w.balloonX));
    },
    120 * 200,
  );
  bestReach = Math.min(bestReach, reach);
  console.log(`  tohum ${String(seed).padStart(3)} → ${reach.toFixed(1)} DB`);
}
console.log(`\n  en iyi: ${bestReach.toFixed(1)} DB`);
console.log(`  not: bariyer hizasındayken min duvar mesafesi ${T.EDGE_MARGIN} DB'dir`);
console.log(`       (EDGE_MARGIN=${T.EDGE_MARGIN}, HIT_R=${T.HIT_R} → gap kenarı x=80'den önce olamaz)`);
