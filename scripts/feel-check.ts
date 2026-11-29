/**
 * The game-feel kit, PR C1 (lane C, 29 Nov 2026): hit-stop and the new particles. Presentation only.
 *
 *  1. The pilot: five games (Joe's choice), every canvas feel rule names a pilot and a real moment kind, bursts fit
 *     the shared cap.
 *  2. Hit-stop timing: the sizes, half on reduced effects, none under reduced motion, the gap between holds.
 *  3. The arcade layer (real arcadeFx on @napi-rs/canvas): off a live board nothing is added (no feel particles, no
 *     hold, the world drawn every frame: replays, reveals, demos and checks draw as before); on a live board a pilot's
 *     mid-run moment adds its burst and never holds (Joe's review, 29 Nov 2026: play never looks frozen); the run's
 *     end, noted by the real arcadeFeedback, holds the picture (the world not drawn) for exactly its length and then
 *     draws again; a game outside the pilot gets nothing; never under reduced motion; drawing never changes state.
 *  4. The page-element pilot (Ascend): streaks per variant, the play-area test, only on a live pilot board, no hold.
 *
 *   bun scripts/feel-check.ts
 */
import assert from "node:assert/strict";
import { createCanvas } from "@napi-rs/canvas";

let reduce = false;
(globalThis as { window?: unknown }).window ??= {};
// The real arcadeFeedback announces its moments as window events; nothing listens here.
Object.assign(globalThis.window as object, { dispatchEvent: () => true, addEventListener() {}, removeEventListener() {} });
(globalThis.window as { matchMedia?: unknown }).matchMedia = () => ({
  get matches() {
    return reduce;
  },
  addEventListener() {},
  removeEventListener() {},
});

const fx = await import("../src/lib/arcade/arcadeFx.renderer");
const { ARCADE_FEEL, arcadeFeelRule } = await import("../src/lib/feel/arcadeFeel");
const { FEEL_PILOT_GAMES, isFeelPilot, domPilotOf, DOM_PILOT_AREAS } = await import("../src/lib/feel/pilot");
const H = await import("../src/lib/feel/hitStop");
const { forceFeelLive } = await import("../src/lib/feel/live");
const D = await import("../src/lib/feel/domFeel");
const R = await import("../src/lib/feel/runEnd");
const { arcadeFeedback } = await import("../src/lib/fx/arcade");

let failures = 0;
function check(ok: boolean, what: string): void {
  if (ok) console.log(`  ok  ${what}`);
  else {
    failures++;
    console.log(`FAIL  ${what}`);
  }
}
const section = (name: string) => console.log(`\n${name}`);

/* 1. the pilot */
section("1. the pilot");
check(JSON.stringify([...FEEL_PILOT_GAMES].sort()) === JSON.stringify(["breaker", "matchup", "numhunt", "skyline", "tripeaks"]), "five pilot games: Breaker, Gemstone, High Rise, Summit, Ascend");
const KINDS = ["pop", "perfect", "streak", "combo", "clear", "final"];
for (const [game, rules] of Object.entries(ARCADE_FEEL)) {
  check(isFeelPilot(game), `${game}: a pilot game`);
  for (const [kind, rule] of Object.entries(rules ?? {})) {
    check(KINDS.includes(kind), `${game}.${kind}: a real moment kind`);
    if (rule?.burst) check(rule.burst.n > 0 && rule.burst.n <= fx.FEEL_BURST_MAX, `${game}.${kind}: burst ${rule.burst.n} within ${fx.FEEL_BURST_MAX}`);
  }
}
check(Object.keys(DOM_PILOT_AREAS).every((g) => isFeelPilot(g) && !(g in ARCADE_FEEL)), "page-element pilots are pilots without a canvas rule");
check(arcadeFeelRule("rally", "clear") === null, "a game outside the pilot has no rule");

/* 2. hit-stop timing */
section("2. hit-stop timing");
check(H.hitStopMs("big", { still: false, lite: false }) === H.HIT_STOP_MS.big && H.HIT_STOP_MS.big <= 100, `big holds ${H.HIT_STOP_MS.big} ms (a few frames)`);
check(H.HIT_STOP_MS.huge > H.HIT_STOP_MS.big && H.HIT_STOP_MS.huge <= 150, `huge holds ${H.HIT_STOP_MS.huge} ms, longer but brief`);
check(H.hitStopMs("huge", { still: false, lite: true }) === Math.round(H.HIT_STOP_MS.huge / 2), "reduced effects: half");
check(H.hitStopMs("huge", { still: true, lite: false }) === 0, "reduced motion: no hold");
check(!H.hitStopMayStart(1000 + H.HIT_STOP_GAP_MS - 1, 1000) && H.hitStopMayStart(1000 + H.HIT_STOP_GAP_MS, 1000), "the gap between holds");

/* 3. the arcade layer */
section("3. the arcade layer");
let now = 10_000;
const restoreClock = fx.setArcadeFxClock(() => now);
fx.setArcadeFxHoldCanvas(() => createCanvas(1, 1) as unknown as HTMLCanvasElement);

type S = { tick: number; rows: number; walls: number };
const W = 120;
const HGT = 200;
const spec = (game: string): Parameters<typeof fx.arcadeFx<S>>[1] => ({
  game,
  world: "retro",
  width: W,
  height: HGT,
  // Effects stay in the lower half, so the top-left pixel shows the world (or the held frame) alone.
  clip: { x: 0, y: HGT / 2, w: W, h: HGT / 2 },
  events: [
    { kind: "clear", count: (s) => s.rows, label: () => "ROW CLEAR!" },
    { kind: "final", count: (s) => s.walls, label: () => "WALL CLEARED!" },
  ],
});

/**
 * Runs frames 16 ms apart; `shade` is the world colour drawn each frame (it changes, so a held frame shows). With
 * `endAt`, the game's real observer (arcadeFeedback) sees the run over from that frame, before it is drawn, as the
 * stages call it.
 */
function run(game: string, live: boolean, frames: (S & { shade: number })[], endAt = Infinity) {
  forceFeelLive(live);
  R.resetRunEndForTest();
  const feedback = arcadeFeedback({ game });
  const canvas = createCanvas(W, HGT);
  const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
  const out: { drew: boolean; pixel: number; holding: boolean; particles: number }[] = [];
  frames.forEach((f, i) => {
    feedback(f, i >= endAt);
    const before = JSON.stringify(f);
    let drew = false;
    fx.arcadeFx(ctx, spec(game), f, () => {
      drew = true;
      ctx.fillStyle = `rgb(${f.shade},0,0)`;
      ctx.fillRect(0, 0, W, HGT);
    });
    check(JSON.stringify(f) === before, `${game} tick ${f.tick}: drawing left the state alone`);
    const px = (ctx as unknown as { getImageData: (x: number, y: number, w: number, h: number) => { data: Uint8ClampedArray } }).getImageData(2, 2, 1, 1).data[0]!;
    out.push({ drew, pixel: px, holding: fx.arcadeFxHoldStats(ctx, game).holding, particles: fx.arcadeFxStats(ctx, game).particles });
    now += 16;
  });
  forceFeelLive(null);
  return out;
}
const frames = (rowsAt: number, wallAt = Infinity) =>
  Array.from({ length: 14 }, (_, i) => ({ tick: i + 1, rows: i >= rowsAt ? 1 : 0, walls: i >= wallAt ? 1 : 0, shade: 40 + i * 10 }));

const off = run("breaker", false, frames(2), 6);
check(off.every((f) => f.drew && !f.holding), "off a live board: the world is drawn every frame, no hold, even at the run's end");
const offParticles = off[2]!.particles;
const mid = run("breaker", true, frames(2));
check(mid.every((f) => f.drew && !f.holding), "live, mid-run: a row clear never holds the picture");
check(mid[2]!.particles > offParticles, `live, mid-run: the row clear adds its burst (${mid[2]!.particles} vs ${offParticles} particles)`);

const ended = run("breaker", true, frames(Infinity, 6), 6);
const expectHeld = Math.ceil(H.HIT_STOP_MS[R.RUN_END_HOLD] / 16);
const heldFrames = ended.slice(7).filter((f) => f.holding);
check(ended.slice(0, 6).every((f) => f.drew && !f.holding), "live: no hold before the run ends");
check(ended[6]!.drew && ended[6]!.holding, "the run's end: its frame is drawn and the hold starts");
check(heldFrames.length >= expectHeld - 1 && heldFrames.length <= expectHeld, `the run's end holds ${heldFrames.length} frames (${H.HIT_STOP_MS[R.RUN_END_HOLD]} ms at 16 ms)`);
check(heldFrames.every((f) => !f.drew && f.pixel === ended[6]!.pixel), "while held: the world is not drawn and the end frame shows");
const after = ended.slice(7 + heldFrames.length);
check(after.length > 0 && after.every((f) => f.drew && !f.holding), "after the hold: the world is drawn again");
check(ended.filter((f, i) => i > 6 && f.holding).length === heldFrames.length, "the run's end holds once");

const outsider = run("rally", true, frames(2), 6);
check(outsider.every((f) => f.drew && !f.holding) && outsider[2]!.particles === offParticles, "a game outside the pilot: nothing added, no hold at its end");

R.resetRunEndForTest();
R.noteRunEnd("breaker", 1000);
check(!R.takeRunEnd("breaker", 1000 + R.RUN_END_NOTE_MS + 1), "a stale run-end note is dropped");

reduce = true;
const calm = run("breaker", true, frames(2, 6), 6);
const calmOff = run("breaker", false, frames(2, 6), 6);
check(calm.every((f) => f.drew && !f.holding) && calm[2]!.particles === calmOff[2]!.particles, "reduced motion: no hold and no feel particles");
reduce = false;

/* 4. the page-element pilot */
section("4. the page-element pilot (Ascend)");
check(D.domComboStreaks("full") === D.DOM_COMBO_STREAKS && D.domComboStreaks("lite") === Math.ceil(D.DOM_COMBO_STREAKS / 2), "streaks: full, lite half");
check(D.domComboStreaks("reduced") === 0 && D.domComboStreaks("calm") === 0, "reduced motion and calm: none");

const { Window } = await import("happy-dom");
const win = new Window();
const doc = win.document;
doc.body.innerHTML = `<div data-game-stage><div data-game-arena data-ascend-art><button id="disc"></button></div></div><div data-game-stage><div data-game-arena><button id="other"></button></div></div>`;
const disc = doc.getElementById("disc") as unknown as HTMLElement;
const other = doc.getElementById("other") as unknown as HTMLElement;
check(domPilotOf(disc) === "numhunt" && domPilotOf(other) === null, "the play-area test: Ascend's arena only");
let burst = 0;
forceFeelLive(true);
check(D.domComboFeel(disc, "full", (_el, n) => (burst += n)) === D.DOM_COMBO_STREAKS && burst === D.DOM_COMBO_STREAKS, "live Ascend combo: streaks drawn through the kit");
burst = 0;
check(D.domComboFeel(other, "full", (_el, n) => (burst += n)) === null && burst === 0, "another game's combo: nothing");
forceFeelLive(false);
check(D.domComboFeel(disc, "full", (_el, n) => (burst += n)) === null && burst === 0, "off a live board (replay, reveal, demo): nothing");
forceFeelLive(null);
check(!("hold" in D) && !("DOM_HIT_STOP_FROM" in D), "no hold on a page-element combo");
await win.happyDOM.close();

restoreClock();
fx.setArcadeFxHoldCanvas(null);
console.log(failures ? `\nFAIL: ${failures} failed` : "\nfeel-check: all passed");
process.exit(failures ? 1 : 0);
