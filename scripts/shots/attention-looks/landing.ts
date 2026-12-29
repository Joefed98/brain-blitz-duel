/**
 * Landing Lights' scenes (scripts/shots/attention-looks.ts): the real stage on a real deal, set to the signed pictures'
 * moments through the per-frame probe the arcade checks use (lib/fx/arcade.ts), and one run flown with real drags.
 */
import { landingInit, landingAdvance, landingIsOver, LANDING_REV, LL_FP, LL_FUEL_TICKS, LL_H, LL_INPUT, LL_RUN_TICKS, LL_W, type LandingLevel, type LandingPlane, type LandingState } from "../../../src/lib/arcade/landing";
import { dealLanding } from "../../../src/lib/arcade/landingDeal";
import type { LandingPuzzleData } from "../../../src/lib/duel/landing";
import { landingPhoneRun } from "../../landing-run";
import type { Scene } from "../attention-looks";
import { openLooks, type BoxFigures, type Looks } from "./lib";

const puzzleOf = (level: LandingLevel, seed = 1): LandingPuzzleData => ({ type: "landing", landingRev: LANDING_REV, seed, ...(level !== "normal" ? { level } : {}), arrivals: dealLanding(seed, level, LANDING_REV).arrivals });

/** A plane at x, y heading `deg` (0 east, clockwise). */
const plane = (id: number, c: number, kind: number, x: number, y: number, deg: number, more: Partial<LandingPlane> = {}): LandingPlane => ({
  id, c, kind, x: x * LL_FP, y: y * LL_FP, vx: Math.round(Math.cos((deg * Math.PI) / 180) * 150), vy: Math.round(Math.sin((deg * Math.PI) / 180) * 150), path: [], ok: 0, fuel: -1, inside: 1, ...more,
});
const path = (...pts: number[]) => pts.map((v) => v * LL_FP);

async function put(l: Looks, state: Partial<LandingState>): Promise<void> {
  await l.page.evaluate((s) => {
    const w = window as unknown as { __arcadeProbe?: (state: object) => void };
    w.__arcadeProbe = (state) => {
      Object.assign(state, s);
      delete w.__arcadeProbe;
    };
  }, state as Record<string, unknown>);
  await l.run(34);
}

const scene = (level: LandingLevel, body: (l: Looks) => Promise<void>): Scene => async ({ size, out, dpr }) => {
  const l = await openLooks({ puzzle: puzzleOf(level) as never, size, agoMs: 0, out, dpr });
  await l.run(100);
  await body(l);
  await l.close();
};
const look = (level: LandingLevel, name: string, state: Partial<LandingState>) => scene(level, async (l) => {
  await put(l, { next: 0, arrivals: [[1_000, 400, 100, 200, 200, 3, 0, 0]], tick: 910, ...state } as Partial<LandingState>);
  await l.shot(`${level}-${name}`);
});

/** The signed Expert frame's traffic. */
const EXPERT = [
  plane(1, 0, 1, 72, 42, 30),
  plane(2, 0, 0, 128, 295, -20),
  plane(3, 1, 0, 183, 345, 155),
  plane(4, 4, 2, 214, 468, 190),
  plane(5, 2, 0, 48, 502, 83, { fuel: Math.round(LL_FUEL_TICKS * 0.26), path: path(55, 532, 66, 548, 84, 552, 110, 550) }),
  plane(6, 3, 1, 318, 176, -118),
  plane(7, 1, 0, 300, 612, 40),
];
const WARNS = [{ a: 2, b: 3, since: 800, counted: 1 }];
const EASY = [plane(1, 0, 0, 92, 78, 40), plane(2, 1, 0, 160, 340, 205), plane(3, 0, 0, 150, 130, 130, { path: path(110, 160, 60, 190, 50, 212, 80, 218) })];

const WIN: BoxFigures = { score: 200, parts: [["Landings", 120, 120], ["Survive", 50, 50], ["Clean", 30, 30]], line: "All 18 aircraft landed" };
const LOSS: BoxFigures = { score: 126, parts: [["Landings", 69, 120], ["Survive", 32, 50], ["Clean", 25, 30]], line: "15 aircraft landed" };
const LAST = [{ id: 40, c: 0, kind: 0, tick: LL_RUN_TICKS - 30, fuel: 0 }];
const wonAt = (level: LandingLevel): Partial<LandingState> => ({ tick: LL_RUN_TICKS, planes: [], pts: level === "easy" ? 18 : 38, landings: LAST });
const lostAt: Partial<LandingState> = {
  tick: 2_800, pts: 15, crash: { tick: 2_800, a: 2, b: 3, x: 155 * LL_FP, y: 150 * LL_FP },
  planes: [plane(2, 0, 0, 142, 140, 25, { path: path(110, 170, 70, 200, 60, 216, 80, 218) }), plane(3, 1, 0, 170, 162, 205), plane(4, 2, 0, 80, 480, 80)],
};
const end = (result: "win" | "loss", level: LandingLevel, atMs: number | "box" | "count" | "arrive" | "still", name: string) => scene(level, async (l) => {
  await put(l, result === "win" ? wonAt(level) : lostAt);
  const outcome = result === "win" ? ({ result } as const) : ({ result, cause: "collision" } as const);
  const ms = result === "win" ? 3_900 : 3_400;
  if (typeof atMs === "number") await l.moment("finish", outcome, ms, atMs);
  else if (atMs === "still") await l.moment("finish", outcome, ms, 0, true);
  else {
    await l.moment("box", outcome, Infinity, 0);
    await l.box(outcome, result === "win" ? WIN : LOSS, atMs === "box" ? 1 : 0.7);
  }
  await l.shot(`${result}-${name}`);
});

/** The planner's own run flown with real pointer events, to prove the touch lands where the finger is: the landings it made. */
const flown = (level: LandingLevel, toTick: number): Scene => async ({ size, out, dpr }) => {
  const seed = 1;
  const deal = dealLanding(seed, level, LANDING_REV);
  // The run is held at its first tick until the drags are ready to go.
  const before = () => {
    (window as unknown as { __arcadeProbe: (s: object) => void }).__arcadeProbe = (s) => Object.assign(s, { tick: 0, next: 0, planes: [] });
  };
  const l = await openLooks({ puzzle: puzzleOf(level, seed) as never, size, agoMs: 0, out, dpr, before });
  // The stage catches up the time the page took to load, twelve ticks a frame: let it, while held.
  await l.run(10_000);
  await l.page.evaluate(([events, W, H, kind]) => {
    // A made-up pointer can't be captured; the stage only needs the call to answer.
    Element.prototype.setPointerCapture = () => undefined;
    const canvas = document.querySelector<HTMLCanvasElement>("[data-game-arena] canvas")!;
    const box = canvas.getBoundingClientRect();
    const k = Math.min(box.width / W, box.height / H);
    const target = document.querySelector("[data-slot-touch]") ?? canvas;
    let i = 0;
    let down = false;
    const w = window as unknown as { __arcadeProbe?: (s: { tick: number }) => void; __seen?: unknown };
    w.__arcadeProbe = (s) => {
      w.__seen = s;
      while (i < events.length && events[i]!.t <= s.tick + 1) {
        const e = events[i++]!;
        if (e.k !== kind) continue;
        const type = e.c === 0 ? "pointerup" : down ? "pointermove" : "pointerdown";
        down = e.c === 1;
        target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, isPrimary: true, clientX: box.left + (box.width - W * k) / 2 + e.a * k, clientY: box.top + (box.height - H * k) / 2 + e.b * k }));
        if (type !== "pointermove") break;
      }
    };
  }, [deal.events, LL_W, LL_H, LL_INPUT] as const);
  for (let at = 0; at < (toTick / 60) * 1000; at += 1000) await l.run(1000);
  const seen = await l.page.evaluate(() => (window as unknown as { __seen: LandingState }).__seen);
  let s = landingInit(level, deal.arrivals, LANDING_REV);
  const events = new Map(deal.events.map((e) => [e.t, e]));
  while (!landingIsOver(s) && s.tick < seen.tick) s = landingAdvance(s, events.get(s.tick + 1) ?? null);
  console.log(`flown ${level} ${size.join("x")}: tick ${seen.tick}, ${seen.pts} landed with real drags (the planner's own: ${s.pts}), ${seen.close} close calls, ${seen.crash ? "touched" : "no touch"}`);
  await l.shot(`flown-${level}`);
  await l.close();
};

/** The answer reveal of the planner's run cut short, and the intro's still. */
const page = (view: "reveal" | "intro", level: LandingLevel): Scene => async ({ size, out, dpr }) => {
  const puzzle = puzzleOf(level);
  const answer = landingPhoneRun(puzzle, dealLanding(1, level, LANDING_REV).events, { stopAt: 2_700 }).answer;
  const l = await openLooks({ puzzle: puzzle as never, size, agoMs: 0, out, dpr, view, answer });
  await l.run(300);
  await l.shot(view);
  await l.close();
};

export const SCENES: Record<string, Scene> = {
  "easy": look("easy", "look", { planes: EASY, pts: 9, warns: [{ a: 1, b: 3, since: 850, counted: 0 }] }),
  "normal": look("normal", "look", { planes: EXPERT.filter((p) => p.c < 3 && p.kind === 0), pts: 9, warns: WARNS }),
  "hard": look("hard", "look", { planes: EXPERT.filter((p) => p.c < 3), pts: 12, warns: WARNS }),
  "expert": look("expert", "look", { planes: EXPERT, pts: 17, warns: WARNS }),
  "held": look("expert", "held", { planes: EXPERT, pts: 17, warns: [], held: 1, sel: 1, sx: 72, sy: 50, fx: 150, fy: 140 }),
  "flown-easy": flown("easy", 1_500),
  "flown-expert": flown("expert", 1_800),
  "win-start": end("win", "easy", 500, "start"),
  "win-peak": end("win", "easy", 1_500, "peak"),
  "win-follow": end("win", "easy", 2_500, "follow"),
  "win-settle": end("win", "easy", 3_900, "settle"),
  "win-expert": end("win", "expert", 1_700, "expert"),
  "win-still": end("win", "easy", "still", "still"),
  "loss-start": end("loss", "normal", 400, "start"),
  "loss-peak": end("loss", "normal", 1_300, "peak"),
  "loss-follow": end("loss", "normal", 2_200, "follow"),
  "loss-settle": end("loss", "normal", 3_400, "settle"),
  "win-count": end("win", "easy", "count", "count"),
  "reveal": page("reveal", "expert"),
  "intro": page("intro", "normal"),
  "win-box": end("win", "easy", "box", "box"),
  "loss-box": end("loss", "normal", "box", "box"),
};
