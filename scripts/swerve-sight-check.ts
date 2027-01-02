/**
 * Swerve made readable (swerveRev 7, 2 Jan 2027; docs/arcade-standard/swerve.md "swerveRev 7").
 *  1. The line is true: with the thumbs held as they are, the ship flies down the drawn flight path to the millimetre; and the gold line is
 *     where the ship goes if the engine is pressed at that moment.
 *  2. Looking changes nothing: reading a state never writes to it, and a race read on every frame is the race that was not.
 *  3. Rock in front of the line, the next gap or the ship is thinned, never the rock the ship is going to hit, and nothing flickers.
 *  4. The gap: lit only while the path runs through its frame; its frame is the sim's own slot.
 *  5. A hit: the rock that was hit is red for the whole hold.
 *  6. The controls say what they are, always, in words of 10 px or more; swerveRev 6 draws none of it.
 *  7. Everything swerve-race-check asks of a race, asked of swerveRev 7 (its rooms, 200 on all 480 dealt courses, its feel and its skills).
 *
 *   bun scripts/swerve-sight-check.ts [--part=1/4]
 */
import {
  svrClone,
  svrInit,
  svrStep,
  SVR_RUN_TICKS,
  type SvrState,
} from "../src/lib/arcade/swerveRace";
import {
  SVR_LEVEL_NAMES,
  SVR_SLOT,
  svrCourse,
  svrLevels,
} from "../src/lib/arcade/swerveRaceCourse";
import {
  drawSvrOverlay,
  svrNewView,
  svrSee,
  type SvrView,
} from "../src/lib/arcade/swerveRace.renderer";
import {
  svrFlight,
  svrFrame,
  svrInTheWay,
  svrSight,
  SVR_SIGHT,
  SVR_THIN,
} from "../src/lib/arcade/swerveRace.sight";
import { SWERVE_V6_DEAL } from "../src/lib/duel/swerveDealV6.server";
import { SWERVE_V7_DEAL } from "../src/lib/duel/swerveDealV7.server";
import { proofRun } from "./swerve-race/proofs";

const [part, parts] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1")
  .split("/")
  .map(Number) as [number, number];
let checks = 0;
const failures: string[] = [];
const ok = (cond: boolean, label: string): void => {
  checks++;
  if (!cond) failures.push(label);
};
/** A canvas that only remembers the words it was asked to write, and how big. */
function paper(): { ctx: CanvasRenderingContext2D; words: [string, number][] } {
  const words: [string, number][] = [];
  const own: Record<string, unknown> = { font: "10px x" };
  const ctx = new Proxy(own, {
    get: (o, k: string) =>
      k === "fillText"
        ? (t: string) => words.push([t, Number(/([\d.]+)px/.exec(String(o["font"]))?.[1] ?? 0)])
        : k === "measureText"
          ? (t: string) => ({ width: t.length * 7 })
          : k in o
            ? o[k]
            : k.startsWith("create")
              ? () => ({ addColorStop: () => undefined })
              : () => undefined,
    set: (o, k: string, v) => ((o[k] = v), true),
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, words };
}
const SIZE = { width: 390, height: 729 };

for (const [n, level] of SVR_LEVEL_NAMES.entries()) {
  if (n % parts !== part - 1) continue;
  const [seed, best] = SWERVE_V7_DEAL[level][11]!,
    events = proofRun(level, seed, 7),
    c = svrCourse(seed, level, 7),
    s = svrInit(seed, level, best, 7),
    blind = svrInit(seed, level, best, 7),
    view: SvrView = svrNewView(false),
    slot = svrLevels(7)[level].slot / 100;
  let k = 0,
    off = 0,
    offBurn = 0,
    lines = 0,
    burns = 0,
    wrote = false,
    jump = 0,
    thinned = 0,
    thinHit = 0,
    badLit = 0,
    lit = 0,
    gates = 0,
    redLeast = 1,
    held = 0;
  const unnamed: number[] = [],
    small: string[] = [];
  let was = new Map<number, { show: number; red: number }>();
  while (!s.done && s.tick < SVR_RUN_TICKS) {
    const e = events[k]?.t === s.tick + 1 ? events[k++]! : null;
    svrStep(s, e);
    svrStep(blind, e);
    svrSee(view, s, s.tick * (1000 / 60));
    for (const [id, r] of view.read.rocks) {
      const o = was.get(id) ?? { show: 1, red: 0 };
      jump = Math.max(jump, Math.abs(r.show - o.show), s.holdT ? 0 : Math.abs(r.red - o.red));
    }
    was = new Map([...view.read.rocks].map(([id, r]) => [id, { show: r.show, red: r.red }]));
    if (s.holdT && s.holdT < s.holdN - 12) {
      held++;
      redLeast = Math.min(
        redLeast,
        Math.max(0, ...[...view.read.rocks.values()].map((r) => r.red)),
      );
    }
    if (s.tick % 7) continue;
    const before = JSON.stringify(s),
      look = svrSight(s);
    wrote ||= JSON.stringify(s) !== before;
    // 1. Really fly on with the thumbs as they are, and with the engine pressed.
    for (const [line, hands] of [
      [look.path, null],
      [look.burn, { a: 0, b: 0, c: 1 | (s.count << 4) }],
    ] as const) {
      if (!line) continue;
      const f = svrClone(s);
      let at = 0;
      const hits = f.crashes;
      for (let i = 1; i <= SVR_SIGHT.ahead && !f.done; i++) {
        svrStep(f, hands && i === 1 ? { t: f.tick + 1, k: 1, ...hands, d: 0 } : null);
        if (f.crashes > hits) {
          ok(
            line.hit?.in === i,
            `line: ${level}: the cross is where the ship is hit (tick ${s.tick}, ${line.hit?.in} against ${i})`,
          );
          break;
        }
        // A flip carries the drawn ship over its own way; the rest of the time it is where the sim has it.
        if (i % SVR_SIGHT.every === 0) {
          const p = line.pts[at++]!;
          if (f.flipT) continue;
          const d = Math.hypot(p[0] - f.x / 65536, p[1] - f.y / 65536, p[2] - f.z / 65536);
          if (hands) offBurn = Math.max(offBurn, d);
          else off = Math.max(off, d);
        }
      }
      if (hands) {
        burns++;
        ok(
          f.burns > s.burns,
          `line: ${level}: the gold line is drawn only when pressing makes a burn (tick ${s.tick})`,
        );
      } else lines++;
    }
    // 3. What is thinned.
    if (look.path) {
      const eye = view.shown!.eye,
        out = svrInTheWay(c, eye, view.shown!.p, look);
      thinned += out.size;
      if (look.path.hit && out.has(look.path.hit.rock)) thinHit++;
    }
    // 4. The gap.
    if (look.gate) {
      gates++;
      const g = look.gate,
        F = svrFrame(g.kind, svrLevels(7)[level].slot);
      if (g.lined) {
        lit++;
        // (Adrift with a burn on offer, the gap answers to the gold line.)
        const way = (look.burn ?? look.path!).pts,
          inside = way.some((p, i) => {
            const q = i ? way[i - 1] : [s.x / 65536, s.y / 65536, s.z / 65536];
            if (!q) return false;
            const along = (w: readonly number[]) =>
                (w[0]! - g.at[0]) * g.d[0] +
                (w[1]! - g.at[1]) * g.d[1] +
                (w[2]! - g.at[2]) * g.d[2],
              a = along(q),
              b = along(p);
            if (a > 0 || b < 0) return false;
            const t = a === b ? 0 : -a / (b - a),
              m = p.map((v, j) => q[j]! + (v - q[j]!) * t - g.at[j]!),
              x = m[0]! * g.r[0] + m[1]! * g.r[1] + m[2]! * g.r[2],
              y = m[0]! * g.u[0] + m[1]! * g.u[1] + m[2]! * g.u[2] - F.up;
            // A ridge is met under its frame: the flip is what lifts the ship into it.
            return (
              Math.abs(x) <= F.w &&
              (g.kind === SVR_SLOT ? Math.abs(y) <= F.h : Math.abs(y + F.up) <= F.up + F.h)
            );
          });
        if (!inside) badLit++;
      }
      if (g.kind === SVR_SLOT && Math.abs(F.w - slot) > 0.01) badLit++;
    }
    // 6. The words.
    if (s.tick % 63 === 0) {
      const { ctx, words } = paper();
      drawSvrOverlay(ctx, view, SIZE);
      if (!words.some(([t]) => t === "Nose") || !words.some(([t]) => t === "Engine"))
        unnamed.push(s.tick);
      small.push(...words.filter(([, px]) => px < 10).map(([t, px]) => `${t} at ${px}`));
    }
  }
  ok(
    lines > 300 && off < 0.02,
    `line: ${level}: the ship flies down the drawn path (${lines} paths, ${(off * 100).toFixed(1)} cm off at most)`,
  );
  ok(
    burns > 5 && offBurn < 0.02,
    `line: ${level}: the gold line is the turn the engine gives (${burns} lines, ${(offBurn * 100).toFixed(1)} cm off at most)`,
  );
  ok(!wrote, `looking: ${level}: a state read is a state unchanged`);
  ok(
    JSON.stringify(s) === JSON.stringify(blind),
    `looking: ${level}: a race read on every frame is the race that was not`,
  );
  ok(
    thinned > 50 && thinHit === 0,
    `in the way: ${level}: rock in front of the line is thinned (${thinned} times), the rock about to be hit never (${thinHit})`,
  );
  ok(
    jump < 0.25 && SVR_THIN > 0 && SVR_THIN <= 0.2,
    `in the way: ${level}: a rock fades and comes back, never in a blink (${jump.toFixed(2)} in a frame at most), and keeps a trace of itself`,
  );
  ok(
    gates > 50 && lit > 2 && badLit === 0,
    `the gap: ${level}: its frame is the sim's own, and lit only with the path inside it (${gates} seen, ${lit} lit, ${badLit} wrong)`,
  );
  ok(
    unnamed.length === 0,
    `controls: ${level}: "Nose" and "Engine" stand on the picture all race (missing at ${unnamed.slice(0, 3).join(", ")})`,
  );
  ok(
    small.length === 0,
    `controls: ${level}: no word under 10 px (${small.slice(0, 3).join(", ")})`,
  );

  // 5. A hit, made by hand: into the nearest rock.
  {
    const h = svrInit(seed, level, best, 7),
      v = svrNewView(false),
      rock = c.rocks[0]!;
    for (let i = 0; i < 60; i++) svrStep(h, null);
    svrSee(v, h, h.tick * (1000 / 60));
    Object.assign(h, { x: rock.x * 256, y: rock.y * 256, z: rock.z * 256, free: 0 });
    let least = 1;
    do {
      svrStep(h, null);
      svrSee(v, h, h.tick * (1000 / 60));
      if (h.holdT && h.holdN - h.holdT > 12)
        least = Math.min(least, Math.max(0, ...[...v.read.rocks.values()].map((r) => r.red)));
    } while (h.holdT);
    ok(
      h.crashes === 1 && least > 0.8,
      `a hit: ${level}: the rock that was hit stays red for the whole hold (${least.toFixed(2)} at least)`,
    );
  }
  if (held) ok(redLeast > 0.8, `a hit: ${level}: and in a race (${redLeast.toFixed(2)})`);

  // 6. swerveRev 6 draws none of it.
  {
    const [seed6, best6] = SWERVE_V6_DEAL[level][11]!,
      old = svrInit(seed6, level, best6, 6),
      v = svrNewView(false),
      { ctx, words } = paper();
    for (let i = 0; i < 200; i++) svrStep(old, null);
    svrSee(v, old, 0);
    drawSvrOverlay(ctx, v, SIZE);
    ok(
      v.read.sight === null && v.read.rocks.size === 0 && words.length > 0,
      `older rounds: ${level}: swerveRev 6 has no flight path and no thinned rock`,
    );
  }
  void (s satisfies SvrState);
  void svrFlight;
}

if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
  console.log(`FAIL swerve-sight-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS swerve-sight-check: ${checks} checks (part ${part} of ${parts})`);

/* 7. The race itself, by the same lines as swerveRev 6. */
process.argv.push("--rev=7");
await import("./swerve-race-check");
