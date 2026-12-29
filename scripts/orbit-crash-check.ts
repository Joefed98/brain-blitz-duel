/**
 * orbit-crash-check (stage 12 N2, 3 Dec 2026; ~2 min, no browser): Orbit's crash when nothing visible was hit. Display only:
 * the sim decides every slip exactly as before (no stamp). On today's deal (orbitRev 17, every level), with the skill-band
 * bot's runs through the real renderer (orbitRev3ArtGame) on a recording canvas:
 *
 *  1. Belts are drawn where they are: on frames whose camera has panned sideways, every belt rock the renderer draws sits
 *     within 2 px of a live belt's collision band (the sim's own orbitFlightBeltK geometry), and a belt in view draws rocks.
 *     The expansion's view drew them without the camera's x, so the rocket hit a belt drawn hundreds of px away.
 *  2. Every slip shows the word for its cause: an empty tank OUT OF FUEL, a lost flight OUT OF REACH, a tap at a
 *     figure-eight's crossing AT THE CROSSING, and CRASHED only when the flight really met a belt, a rock or a moon.
 *  3. A lost flight's rocket drifts on along its flight and fades for half a second (ORBIT_LOST_DRIFT_TICKS), still under
 *     reduced motion, and is drawn on screen.
 *  4. Every figure-eight's crossing is marked: the marked segments are exactly the path where a release crashes
 *     (innerLobe), and a figure-eight in view strokes them in ORBIT_CROSSING_COLOUR.
 *  5. Display only: stepping through the art game leaves every state exactly as the sim's own step does.
 *
 * `--shots=<dir>` saves the frames it judges (a panned belt, each slip's hold, the drift, a marked crossing).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";

const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8) ?? null;
if (shots) mkdirSync(shots, { recursive: true });
const shot = (name: string, c: { toBuffer(t: "image/png"): Buffer }) => shots && writeFileSync(`${shots}/${name}.png`, c.toBuffer("image/png"));

let clockMs = 10_000;
Object.defineProperty(globalThis, "performance", { configurable: true, value: { now: () => clockMs } });
const g = globalThis as Record<string, unknown>;
let reduce = false;
g.document = { head: { appendChild() {} }, createTextNode: () => ({}), getElementsByTagName: () => [], createElement: () => Object.assign(createCanvas(1, 1), { appendChild() {} }), fonts: { load: async () => [], check: () => true }, documentElement: { dataset: {}, classList: { contains: () => false } }, hidden: false, addEventListener() {} };
g.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
g.window = { matchMedia: (q: string) => ({ matches: q.includes("reduce") ? reduce : false, addEventListener() {}, removeEventListener() {} }), devicePixelRatio: 1, location: { pathname: "/", search: "", href: "http://localhost/" }, addEventListener() {}, removeEventListener() {} };
g.matchMedia = (g.window as { matchMedia: unknown }).matchMedia;
GlobalFonts.registerFromPath("public/fonts/archivo-var-latin.woff2", "Archivo");

const O = await import("../src/lib/arcade/orbit");
const R3 = await import("../src/lib/arcade/orbitRev3");
(await import("../src/lib/duel/dealEra")).setDealPin("orbitPreOvercharge", true); // orbitRev 17, the deal this check names; orbitRev 20 (the race, 22 Dec 2026) has its own courses and slips
const art = await import("../src/lib/arcade/orbit.renderer");
const cam = await import("../src/lib/arcade/orbitCamera");
const slips = await import("../src/lib/arcade/orbitSlips");
const { GAME_BY_TYPE } = await import("./arcade-skill-bands/games");
const { Human } = await import("./arcade-skill-bands/human");
const { bot } = await import("./arcade-skill-bands/bots/orbit");
const { dealAt } = await import("./level-tune");

type S = import("../src/lib/arcade/orbitRev3").OrbitRev3State;
type Ev = import("../src/lib/arcade/engine").ArcadeInputEvent;
const FP = 256;
const W = 450;
let failures = 0;
let passes = 0;
const ok = (cond: boolean, msg: string) => {
  if (cond) passes++;
  else {
    failures++;
    console.log(`FAIL ${msg}`);
  }
};
const section = (t: string) => console.log(`\n${t}`);

/** A canvas context that records belt rocks' positions, strokes in the crossing colour and every text drawn. */
function recorder(width: number, height: number) {
  const canvas = createCanvas(width, height);
  const real = canvas.getContext("2d");
  const rec = { rocks: [] as { x: number; y: number }[], fills: [] as { x: number; y: number; alpha: number }[], crossingStrokes: 0, texts: [] as string[] };
  let fill = "";
  let stroke = "";
  const BELT = new Set(["#756455", "#A29989", "#68645D"]);
  const ctx = new Proxy(real, {
    get(t, k) {
      if (k === "fill") return (...a: unknown[]) => {
        const m = t.getTransform();
        if (BELT.has(fill)) rec.rocks.push({ x: m.e, y: m.f });
        rec.fills.push({ x: m.e, y: m.f, alpha: t.globalAlpha });
        return (t.fill as (...x: unknown[]) => void).apply(t, a);
      };
      if (k === "stroke") return (...a: unknown[]) => {
        if (stroke === art.ORBIT_CROSSING_COLOUR) rec.crossingStrokes++;
        return (t.stroke as (...x: unknown[]) => void).apply(t, a);
      };
      if (k === "fillText") return (text: string, ...a: unknown[]) => {
        rec.texts.push(String(text));
        return (t.fillText as (...x: unknown[]) => void).call(t, text, ...a);
      };
      const v = Reflect.get(t, k, t);
      return typeof v === "function" ? v.bind(t) : v;
    },
    set(t, k, v) {
      if (k === "fillStyle") fill = typeof v === "string" ? v : "";
      if (k === "strokeStyle") stroke = typeof v === "string" ? v : "";
      return Reflect.set(t, k, v, t);
    },
  }) as unknown as CanvasRenderingContext2D;
  return { canvas, ctx, rec };
}

/** The view's transform for a frame, as drawOrbitRev3ArtWorld sets it. */
function viewOf(state: S, H: number) {
  const vw = cam.orbitViewW(state);
  const ahead = H - cam.orbitViewH(state);
  const scale = Math.min(W / vw, H / H);
  const framed = cam.orbitCamera(state);
  return { scale, ox: (W - vw * scale) / 2, oy: (H - H * scale) / 2, camX: framed.x, camY: framed.y - ahead, vw };
}

interface Run {
  level: string;
  states: S[];
  inputs: (Ev | null)[];
  H: number;
}
const spec = GAME_BY_TYPE.get("orbit")!;
/** One bot run on a dealt course, stepped through the art game (the observers see every tick, as on the phone). */
function play(level: "easy" | "normal" | "hard" | "expert", n: number, skill: "average" | "good" | "great"): Run {
  const puzzle = dealAt("orbit", level, n) as unknown as Record<string, unknown>;
  const seed = Number(puzzle.seed);
  const game = spec.gameForPuzzle!(puzzle as never);
  const out = bot({ game, seed, rev: Number(puzzle.orbitRev), human: new Human("orbit", seed, skill, null), fixes: true });
  const byTick = new Map((out.events ?? []).map((e: Ev & { t: number }) => [e.t, e as Ev]));
  cam.orbitCameraResetCache();
  let s = game.init(seed) as S;
  const states: S[] = [s];
  const inputs: (Ev | null)[] = [null];
  while (!game.isOver(s) && s.tick < game.runTicks) {
    const inp = byTick.get(s.tick + 1) ?? null;
    s = art.orbitRev3ArtGame.step(s, inp as never) as S;
    states.push(s);
    inputs.push(inp);
  }
  return { level, states, inputs, H: art.orbitDrawHFor(Number(puzzle.orbitRev)) };
}

/** The camera sees every state up to `to` in order; then states[from..to] are drawn in order; the last frame's record. */
function film(run: Run, to: number, from = Math.max(0, to - 20)) {
  cam.orbitCameraResetCache();
  for (let i = 0; i <= to; i++) cam.orbitCamera(run.states[i]!);
  let last = recorder(W, run.H);
  for (let i = from; i <= to; i++) {
    clockMs += 1000 / 60;
    last = recorder(W, run.H);
    art.orbitRev3ArtGame.draw(last.ctx, run.states[i]!, { width: W, height: run.H });
  }
  return last;
}

/** Draws one state (the camera must already have seen the run in order). */
function recorderDraw(run: Run, i: number) {
  const r = recorder(W, run.H);
  art.orbitRev3ArtGame.draw(r.ctx, run.states[i]!, { width: W, height: run.H });
  return r;
}

const runs: Run[] = [];
for (const [level, n, skill] of [
  ["normal", 0, "good"],
  ["hard", 0, "good"],
  ["hard", 2, "average"],
  ["expert", 1, "good"],
  ["expert", 3, "great"],
  ["easy", 1, "average"],
] as const) runs.push(play(level, n, skill));

section("1. Belts are drawn where they are");
{
  let framesWithBelt = 0;
  let rocksChecked = 0;
  for (const run of runs.filter((r) => r.level !== "easy")) {
    cam.orbitCameraResetCache();
    for (let i = 0; i < run.states.length; i++) cam.orbitCamera(run.states[i]!);
    for (let i = 60; i < run.states.length; i += 45) {
      const st = run.states[i]!;
      const v = viewOf(st, run.H);
      if (Math.abs(v.camX) < 20) continue;
      const { rec, canvas } = recorderDraw(run, i);
      // A belt span with a point in view.
      const inView = st.planets.some((p) => {
        const start = O.orbitBeltStart(p, st.tick);
        if (start < 0) return false;
        for (let k = 0; k <= 16; k++) {
          const o = O.orbitBeltOffset(p, (start + Math.trunc((O.ORBIT_BELT_SPAN * k) / 16)) & 65535);
          const x = (p.x + o.u) / FP - v.camX, y = (p.y + o.v) / FP - v.camY;
          if (x > 10 && x < v.vw - 10 && y > 10 && y < run.H - 10) return true;
        }
        return false;
      });
      if (inView) {
        framesWithBelt++;
        if (framesWithBelt === 1 || (run.level === "expert" && rec.rocks.length > 200)) shot(`belt-${run.level}-tick${st.tick}`, canvas);
        ok(rec.rocks.length > 0, `${run.level} tick ${st.tick}: a belt in view draws no rocks`);
      }
      for (const r of rec.rocks) {
        const wx = (r.x - v.ox) / v.scale + v.camX, wy = (r.y - v.oy) / v.scale + v.camY;
        rocksChecked++;
        const near = st.planets.some((p) => {
          const start = O.orbitBeltStart(p, st.tick);
          if (start < 0) return false;
          const dx = wx * FP - p.x, dy = wy * FP - p.y;
          const d = Math.hypot(dx, dy);
          if (Math.abs(d - O.orbitBeltRadius(p)) > O.ORBIT_BELT_HALF_WIDTH + 2 * FP) return false;
          // Inside the span, or within 2 px of one of its ends.
          const a = ((Math.round((Math.atan2(dy, dx) / (2 * Math.PI)) * 65536) - start) % 65536 + 65536) % 65536;
          if (a < O.ORBIT_BELT_SPAN) return true;
          const ends = [O.orbitBeltOffset(p, start), O.orbitBeltOffset(p, (start + O.ORBIT_BELT_SPAN) & 65535)];
          return ends.some((e) => Math.hypot(dx - e.u, dy - e.v) <= O.ORBIT_BELT_HALF_WIDTH + 2 * FP);
        });
        if (!near) {
          ok(false, `${run.level} tick ${st.tick}: a belt rock drawn at world (${wx.toFixed(0)}, ${wy.toFixed(0)}) is on no belt (camera x ${v.camX.toFixed(0)})`);
          break;
        }
      }
    }
  }
  ok(framesWithBelt >= 10, `frames with a belt in view and the camera panned: ${framesWithBelt} (want 10+)`);
  console.log(`  ${framesWithBelt} panned frames with a belt in view, ${rocksChecked} belt rocks within 2 px of their belt`);
}

section("2. Every slip shows the word for its cause");
type Found = { run: Run; i: number; cause: string };
const found: Found[] = [];
{
  let checked = 0;
  for (const run of runs) {
    for (let i = 1; i < run.states.length; i++) {
      const p = run.states[i - 1]!, s = run.states[i]!, inp = run.inputs[i]!;
      const slipped = (s.respawnTick === s.tick && p.respawnTick !== s.tick) || (s.ended === 2 && p.ended !== 2);
      if (!slipped) continue;
      checked++;
      // The cause, from the sim's own rules (independent of orbitSlips).
      let cause: string;
      if (s.dry === s.tick) cause = "dry";
      else if (s.lostTick === s.tick) cause = "lost";
      else if (p.flying === 0 && inp?.k === O.ORBIT_INPUT_TAP && !((p.hold ?? 0) > 0) && !((p.warp ?? 0) > 0) && O.innerLobe(p.planets[p.cur]!, p.angle)) cause = "crossing";
      else {
        const x1 = p.x + p.vx, y1 = p.y + p.vy;
        const belt = p.planets.some((pl) => O.orbitFlightBeltK(pl, p.x, p.y, x1, y1, s.tick) >= 0);
        const rock = p.xp ? R3.orbitXpSweep(p, p.x, p.y, x1, y1).crashK >= 0 : false;
        ok(p.flying > 0 && (belt || rock), `${run.level} tick ${s.tick}: a slip that is no empty tank, lost flight or crossing hit nothing`);
        cause = "crash";
      }
      ok(slips.orbitSlipCause(s) === cause, `${run.level} tick ${s.tick}: the screen's cause ${slips.orbitSlipCause(s)}, the sim's ${cause}`);
      found.push({ run, i, cause });
    }
  }
  // A tap at a figure-eight's crossing is rare in bot play: make one on a dealt course (a real state, a real tap).
  if (!found.some((f) => f.cause === "crossing")) {
    const run = runs.find((r) => r.states.some((s) => s.planets[s.cur]!.kind === O.ORBIT_EIGHT && s.flying === 0 && !(s.hold ?? 0) && !(s.warp ?? 0)))!;
    ok(Boolean(run), "a dealt run reaches a figure-eight");
    if (run) {
      let i = run.states.findIndex((s) => s.planets[s.cur]!.kind === O.ORBIT_EIGHT && s.flying === 0 && !(s.hold ?? 0) && !(s.warp ?? 0));
      let s = run.states[i]!;
      const states = run.states.slice(0, i + 1);
      const inputs = run.inputs.slice(0, i + 1);
      while (!O.innerLobe(s.planets[s.cur]!, s.angle)) {
        s = art.orbitRev3ArtGame.step(s, null) as S;
        states.push(s);
        inputs.push(null);
      }
      const tap: Ev = { t: s.tick + 1, k: O.ORBIT_INPUT_TAP, a: 0, b: 0, c: 0, d: 0 };
      s = art.orbitRev3ArtGame.step(s, tap as never) as S;
      states.push(s);
      inputs.push(tap);
      for (let k = 0; k < 30; k++) {
        s = art.orbitRev3ArtGame.step(s, null) as S;
        states.push(s);
        inputs.push(null);
      }
      const made: Run = { ...run, states, inputs };
      const tapAt = states.length - 31;
      i = states.findIndex((x, j) => j >= tapAt && x.respawnTick === x.tick && states[j - 1]!.respawnTick !== x.tick);
      ok(i > 0, "the crossing tap is a slip");
      ok(slips.orbitSlipCause(states[i]!) === "crossing", "the crossing tap's cause is the crossing");
      found.push({ run: made, i, cause: "crossing" });
    }
  }
  const words: Record<string, string> = { dry: "OUT OF FUEL", lost: "OUT OF REACH", crossing: "AT THE CROSSING", crash: "CRASHED" };
  for (const cause of ["dry", "lost", "crossing", "crash"]) {
    const f = found.find((x) => x.cause === cause && (x.run.states[x.i]!.hold ?? 0) > 0);
    ok(Boolean(f), `a slip caught by grace's hold with cause ${cause}`);
    if (!f) continue;
    const { rec, canvas } = film(f.run, Math.min(f.run.states.length - 1, f.i + 20));
    shot(`hold-${cause}`, canvas);
    ok(rec.texts.includes(words[cause]!), `${cause}: the hold says ${words[cause]} (drew ${JSON.stringify(rec.texts.filter((t) => /[A-Z]{4}/.test(t)))})`);
    for (const [other, w] of Object.entries(words)) if (other !== cause) ok(!rec.texts.includes(w), `${cause}: the hold does not say ${w}`);
  }
  console.log(`  ${checked} slips in ${runs.length} runs: ${["dry", "lost", "crossing", "crash"].map((c) => `${c} ${found.filter((f) => f.cause === c).length}`).join(", ")}`);
}

section("3. A lost flight's rocket drifts on and fades for half a second");
{
  const f = found.find((x) => x.cause === "lost");
  ok(Boolean(f), "a lost flight in the runs");
  if (f) {
    const at = f.run.states[f.i]!;
    const prev = f.run.states[f.i - 1]!;
    const d0 = slips.orbitLostDrift(at, false)!;
    ok(Boolean(d0) && Math.abs(d0.x - (prev.x + prev.vx) / FP) < 0.01 && Math.abs(d0.y - (prev.y + prev.vy) / FP) < 0.01 && d0.alpha === 1, "the drift starts where the flight was lost, fully drawn");
    const later = f.run.states[f.i + 15];
    if (later) {
      const d = slips.orbitLostDrift(later, false)!;
      ok(Boolean(d) && Math.abs(d.x - (prev.x + prev.vx + prev.vx * 15) / FP) < 0.01 && d.alpha > 0.4 && d.alpha < 0.6, "15 ticks on it has flown on along its flight, half faded");
      const still = slips.orbitLostDrift(later, true)!;
      ok(Boolean(still) && Math.abs(still.x - d0.x) < 0.01 && Math.abs(still.y - d0.y) < 0.01, "under reduced motion it stays where it was lost and fades");
      // Drawn on screen: the rocket's body is filled at the drift's place, at its fade.
      const withDrift = film(f.run, f.i + 15);
      shot("lost-drift-15-ticks", withDrift.canvas);
      const v = viewOf(later, f.run.H);
      const px = v.ox + (d.x - v.camX) * v.scale, py = v.oy + (d.y - v.camY) * v.scale;
      ok(px > 0 && px < W && py > 0 && py < f.run.H, `the drifting rocket is on screen (${px.toFixed(0)}, ${py.toFixed(0)})`);
      const body = withDrift.rec.fills.filter((q) => Math.hypot(q.x - px, q.y - py) < 1 && Math.abs(q.alpha - d.alpha) < 0.02);
      ok(body.length >= 3, `the drifting rocket is drawn there at its fade (${body.length} fills)`);
    }
    const end = f.run.states[f.i + slips.ORBIT_LOST_DRIFT_TICKS];
    if (end) ok(slips.orbitLostDrift(end, false) === null, `gone after ${slips.ORBIT_LOST_DRIFT_TICKS} ticks`);
  }
}

section("4. Every figure-eight's crossing is marked");
{
  let eights = 0;
  for (const run of runs) {
    for (const p of run.states[0]!.planets) {
      if (p.kind !== O.ORBIT_EIGHT) continue;
      eights++;
      const segs = slips.orbitCrossingSegments(p);
      const pts = segs.flat();
      ok(segs.length === 2, `a figure-eight's crossing is two path pieces (got ${segs.length})`);
      // Every marked point is on the path where a release crashes; every such path point is near a marked one.
      for (let phase = 0; phase < 65536; phase += 128) {
        const o = O.pathOffset(p, phase);
        const near = pts.some((q) => Math.hypot(q.u - o.u / FP, q.v - o.v / FP) <= 2);
        if (O.innerLobe(p, phase) && !near) {
          ok(false, `a crash point of the path at phase ${phase} is not marked`);
          break;
        }
      }
      for (const q of pts) {
        let onCrash = false;
        for (let phase = 0; phase < 65536 && !onCrash; phase += 64) {
          const o = O.pathOffset(p, phase);
          if (O.innerLobe(p, phase) && Math.hypot(q.u - o.u / FP, q.v - o.v / FP) <= 1) onCrash = true;
        }
        if (!onCrash) {
          ok(false, "a marked point is off the crash zone");
          break;
        }
      }
    }
  }
  ok(eights > 0, `figure-eights on the dealt courses: ${eights}`);
  // Drawn: a frame with a figure-eight in view strokes the crossing.
  const f = found.find((x) => x.cause === "crossing");
  if (f) {
    const { rec, canvas } = film(f.run, f.i - 1);
    shot("crossing-marked", canvas);
    ok(rec.crossingStrokes >= 2, `a figure-eight in view strokes its crossing (${rec.crossingStrokes} strokes)`);
  }
  console.log(`  ${eights} figure-eights checked`);
}

section("5. Display only: the art game's step is the sim's step");
{
  let ticks = 0;
  for (const run of runs.slice(0, 3)) {
    let s = run.states[0]!;
    for (let i = 1; i < run.states.length; i++) {
      s = R3.orbitRev3Game.step(s, run.inputs[i] as never) as S;
      ticks++;
      if (JSON.stringify(s) !== JSON.stringify(run.states[i])) {
        ok(false, `${run.level} tick ${s.tick}: the art step's state differs from the sim's`);
        break;
      }
    }
  }
  ok(ticks > 1000, `ticks compared: ${ticks}`);
}

console.log(`\n${failures ? "FAIL" : "PASS"}: ${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
