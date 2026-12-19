/**
 * three-curling-check (the signed Sports redesign, Dec 2026; no browser): Curl Champ's 3D view (curlRev 5) against the
 * rules it must keep.
 *
 *  1. The bounds rule (CLAUDE.md rule 3): through every camera the view uses (aim, throw, house), on the world box a
 *     375 × 667 phone gives (333 × 615) and a 390 × 844 phone gives (390 × 720), every stone in play in the proven runs
 *     (10 Normal witnesses and 5 at each other level, every 5th tick, and the stone waiting in the hack) is drawn within
 *     2 px of its collision circle: the drawn stone's sides and its footprint match the circle (its top may rise above
 *     it on screen, nothing reaches below or beside it). The drawn stone's widest radius is the sim's STONE_R exactly
 *     (the gallery drew it 1.35 times larger) and its running band sits inside it.
 *  2. Observe only (rule 1): the layout's cameras read a state and never write it (byte-identical before and after for
 *     every state of every run checked), and the view's source never assigns to the state it is given.
 *  3. The switch and loading: Curl Champ's view is a dynamic import from the engine's gate, off by default
 *     (THREE_ENGINE_GAMES), drawn for curlRev 5 only (older stamps keep the 2D renderer), the layout module never imports
 *     three.js, and three.js is imported only under src/lib/three/.
 *
 *   bun scripts/three-curling-check.ts
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { THREE_ENGINE_GAMES } from "../src/config/threeConfig";
import { CURL_AIM, CURL_INPUT_THROW, HOG_NEAR, STONE_R, curlingGameFor, type CurlingState } from "../src/lib/arcade/curling";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { THREE_VIEWS } from "../src/lib/three/gate";
import { project } from "../src/lib/three/projection";
import { CURL3D_STONE_R, curl3dCamera, curl3dPoint, curl3dShot, curl3dStoneAt, curl3dStoneBoxes, curl3dStoneProfile, type Box } from "../src/lib/three/games/curling3dLayout";

let passed = 0;
const failures: string[] = [];
const ok = (cond: boolean, what: string) => {
  if (cond) passed++;
  else failures.push(what);
};

// ---------------------------------------------------------------- 1. the bounds rule
const BOXES: [number, number][] = [
  [333, 615],
  [390, 720],
];
const profile = curl3dStoneProfile();
ok(Math.abs(Math.max(...profile.map((p) => p[0])) - STONE_R / 100) < 1e-9, "the drawn stone's widest radius is the sim's STONE_R");
ok(CURL3D_STONE_R === STONE_R / 100, "the 3D stone radius is the sim's");
const view = readFileSync("src/lib/three/games/curling3d.ts", "utf8");
ok(/new CylinderGeometry\(r - 0\.0005, r - 0\.0005,/.test(view), "the running band sits inside the stone's radius");
ok(!/STONE_SCALE|setScalar\(1\.35\)/.test(view), "no stone is drawn scaled up");

const witnesses = (() => {
  const out: { seed: number; level: string | undefined; throws: number[][] }[] = [];
  const normal = JSON.parse(readFileSync("scripts/fixtures/curling-witness-v5.json", "utf8")) as { seed: number; throws: number[][] }[];
  for (const w of normal.slice(0, 10)) out.push({ ...w, level: undefined });
  const levels = JSON.parse(readFileSync("scripts/fixtures/curling-witness-levels-v5.json", "utf8")) as Record<string, { seed: number; throws: number[][] }[]>;
  for (const l of ["easy", "hard", "expert"]) for (const w of (levels[l] ?? []).slice(0, 5)) out.push({ ...w, level: l });
  return out;
})();

let worst = 0;
let measured = 0;
const shots = new Set<string>();
const within = (a: Box, b: Box, keys: (keyof Box)[]) => keys.every((k) => Math.abs(a[k] - b[k]) <= 2);
for (const w of witnesses) {
  const game = curlingGameFor(5, w.level);
  let s: CurlingState = game.init(w.seed);
  let k = 0;
  let startX = 0;
  while (!game.isOver(s)) {
    let ev: ArcadeInputEvent | null = null;
    if (s.phase === CURL_AIM && k < w.throws.length) {
      const t = w.throws[k++]!;
      startX = t[0]!;
      ev = { t: s.tick + 1, k: CURL_INPUT_THROW, a: t[1]!, b: t[2]!, c: t[3]! * 2 + t[4]!, d: t[0]! };
    }
    if (s.tick % 5 === 0 || ev) {
      const before = JSON.stringify(s);
      for (const [bw, bh] of BOXES) {
        const cam = curl3dCamera(s, bw, bh, startX);
        shots.add(curl3dShot(s));
        const centres: [string, ReturnType<typeof curl3dPoint>][] = [];
        for (let i = 0; i < s.x.length; i++) if (s.live[i]) centres.push([`stone ${i}`, curl3dStoneAt(s, i)]);
        if (s.phase === CURL_AIM) centres.push(["the waiting stone", curl3dPoint(startX, HOG_NEAR)]);
        for (const [name, c] of centres) {
          const q = project(cam, c);
          // Only stones in front of the camera and on the view.
          if (q.depth <= -1 || q.depth >= 1 || q.x < -50 || q.x > bw + 50 || q.y < -50 || q.y > bh + 50) continue;
          const b = curl3dStoneBoxes(cam, c);
          measured++;
          const off = Math.max(
            Math.abs(b.drawn.left - b.collision.left),
            Math.abs(b.drawn.right - b.collision.right),
            Math.max(0, b.drawn.bottom - b.collision.bottom),
            ...(["left", "right", "top", "bottom"] as const).map((key) => Math.abs(b.foot[key] - b.collision[key])),
          );
          worst = Math.max(worst, off);
          ok(within(b.drawn, b.collision, ["left", "right"]) && b.drawn.bottom <= b.collision.bottom + 2 && within(b.foot, b.collision, ["left", "right", "top", "bottom"]), `${w.seed} (${w.level ?? "normal"}) tick ${s.tick} ${curl3dShot(s)} ${bw}×${bh}: ${name} drawn ${off.toFixed(2)} px off its collision circle`);
        }
      }
      ok(JSON.stringify(s) === before, `${w.seed} tick ${s.tick}: the cameras leave the state untouched`);
    }
    s = game.step(s, ev);
  }
}
ok(shots.has("aim") && shots.has("throw") && shots.has("house"), `every camera measured (${[...shots].join(", ")})`);
ok(measured > 5000, `enough stones measured (${measured})`);

// ---------------------------------------------------------------- 2. observe only (the view's source)
{
  // The view reads `state` / `s` and never assigns into it (no `s.x[i] = …`, `state.tick = …`, `s.live.push(…)`).
  const writes = view.match(/\b(?:s|state)\.(?:\w+)(?:\[[^\]]*\])?\s*(?:[-+*/]?=(?!=)|\.push\(|\.splice\()/g) ?? [];
  ok(writes.length === 0, `the 3D view never writes to the state (${writes.join(" ; ") || "none"})`);
}

// ---------------------------------------------------------------- 3. the switch and loading
{
  ok(typeof THREE_VIEWS["curling"] === "function" && /curling: \(\) => import\("@\/lib\/three\/games\/curling3d"\)/.test(readFileSync("src/lib/three/gate.ts", "utf8")), "Curl Champ's view is a dynamic import from the engine's gate");
  ok(!THREE_ENGINE_GAMES.includes("curling"), "Curl Champ's 3D is off by default (THREE_ENGINE_GAMES)");
  const layout = readFileSync("src/lib/three/games/curling3dLayout.ts", "utf8");
  ok(!/from "three/.test(layout), "the layout module never imports three.js");
  const stage = readFileSync("src/puzzles/curling.tsx", "utf8");
  ok(/view3d=\{v5 \? "curling" : undefined\}/.test(stage), "the stage asks for the 3D view on curlRev 5 only");
  const m = await import("../src/lib/three/games/curling3d");
  const g4 = curlingGameFor(4).init(1);
  const g5 = curlingGameFor(5).init(1);
  ok(!m.threeView.supports(g4) && m.threeView.supports(g5), "the view supports curlRev 5 and not curlRev 4");
  const walk = (dir: string, out: string[] = []): string[] => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p, out);
      else if (/\.(ts|tsx)$/.test(name)) out.push(p);
    }
    return out;
  };
  const strays = walk("src").filter((f) => !f.startsWith(join("src", "lib", "three")) && /from "three(\/|")/.test(readFileSync(f, "utf8")));
  ok(strays.length === 0, `three.js is imported only under src/lib/three/ (${strays.join(", ") || "none outside"})`);
}


if (failures.length) {
  for (const f of failures.slice(0, 30)) console.log(`FAIL: ${f}`);
  console.log(`FAIL: ${failures.length} failed, ${passed} passed (three-curling-check)`);
  process.exit(1);
}
console.log(`PASS: ${passed} three-curling checks (${measured} stone placements, worst ${worst.toFixed(2)} px off)`);
