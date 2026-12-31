/**
 * Swerve's race (swerveRev 6): the example course's own proved run (scripts/fixtures/swerve-race-best.json.gz), flown with two real
 * thumbs on the page, and the five moments that teach it cut out of it. The right thumb, the engine, is the finger the demo shows; the left one is a
 * second pointer, and the game's own nose stick shows where it is.
 */
import {
  svrClone,
  svrInit,
  svrStep,
  SVR_BOOST,
  SVR_FLIP,
  SVR_ROLL_LEFT,
  type SvrState,
} from "../../../src/lib/arcade/swerveRace";
import { proofRun } from "../../swerve-race/proofs";
import type { Driver, Play } from "../lib";

interface Beat {
  tick: number;
  before: number;
  after: number;
  score: number;
}
/** Where in the run each thing is shown best: read from the sim, so another example finds its own. */
function beats(
  seed: number,
  best: number,
): { fly: Beat; burn: Beat; roll: Beat; flip: Beat; boost: Beat } {
  const s = svrInit(seed, "normal", best),
    ev = proofRun("normal", seed),
    keep: Record<string, Beat | null> = {
      fly: null,
      burn: null,
      roll: null,
      flip: null,
      boost: null,
    };
  const put = (k: string, tick: number, before: number, after: number, score: number): void => {
    if (tick - before > 40 && score > (keep[k]?.score ?? 0))
      keep[k] = { tick, before, after, score };
  };
  let i = 0,
    was = svrClone(s),
    held = 0,
    drift = 0,
    start: SvrState | null = null,
    startAt = 0,
    trick = 0;
  while (!s.done && s.tick < best) {
    svrStep(s, ev[i]?.t === s.tick + 1 ? ev[i++]! : null);
    held = s.engine && !s.burn && !s.rollT && !s.flipT && !s.boostT && !s.crashes ? held + 1 : 0;
    if (held === 170) put("fly", s.tick - 170, 0, 170, 1 + Math.abs(s.sa));
    if (s.burns > was.burns) {
      start = svrClone(was);
      startAt = s.tick;
      drift = was.drift;
    }
    if (start && !s.burn && was.burn) {
      const dot = (s.cx * start.cx + s.cy * start.cy + s.cz * start.cz) / 65536 / 65536;
      if (drift < 60) put("burn", startAt, drift + 36, s.tick - startAt + 60, 1 - dot);
      start = null;
    }
    if ((s.rollT && !was.rollT) || (s.flipT && !was.flipT)) trick = s.tick;
    if (s.rolls > was.rolls) put("roll", trick, 50, 110, s.pay);
    if (s.flips > was.flips) put("flip", trick, 50, 130, s.pay);
    if (s.boosts > was.boosts) put("boost", s.tick, 80, 110, s.boostT);
    was = svrClone(s);
  }
  for (const k of Object.keys(keep))
    if (!keep[k]) throw new Error(`the example's run shows no ${k}`);
  return keep as never;
}

const ENGINE = "[data-swerve-engine]",
  NOSE = "[data-swerve-nose]";
/** The stick's own numbers (src/puzzles/swerveRace.tsx). */
const STICK = 62,
  REST = 0.09;

export default (async (d: Driver) => {
  const { seed, best } = d.puzzle as { seed: number; best: number },
    events = proofRun("normal", seed),
    show = beats(seed, best);
  const engine = (await d.page.locator(`[data-game-region] ${ENGINE}`).boundingBox())!,
    nose = (await d.page.locator(`[data-game-region] ${NOSE}`).boundingBox())!;
  const right: [number, number] = [engine.x + engine.width - 84, engine.y + engine.height - 118],
    left: [number, number] = [nose.x + 84, nose.y + nose.height - 118];
  // The left thumb: a second pointer the page takes as it takes a touch.
  await d.page.evaluate(() => {
    Element.prototype.setPointerCapture = () => undefined;
  });
  const thumb = (type: string, x: number, y: number) =>
    d.page.evaluate(
      ([sel, t, cx, cy]) => {
        document
          .querySelector(sel as string)!
          .dispatchEvent(
            new PointerEvent(t as string, {
              pointerId: 77,
              pointerType: "touch",
              bubbles: true,
              cancelable: true,
              clientX: cx as number,
              clientY: cy as number,
            }),
          );
      },
      [NOSE, type, x, y] as const,
    );
  await thumb("pointerdown", ...left);
  let down = false,
    engineOn = 1,
    a = 0,
    b = 0;
  const at = new Map<number, () => Promise<void>>();
  const add = (t: number, f: () => Promise<void>): void => {
    const had = at.get(t);
    at.set(
      t,
      had
        ? async () => {
            await had();
            await f();
          }
        : f,
    );
  };
  // The engine starts lit; the thumb comes down on it at once.
  add(3, async () => {
    await d.press(right);
    down = true;
  });
  let was = { a: 0, b: 0, e: 1, n: 0 };
  for (const e of events) {
    const on = e.c & 1,
      act = (e.c >> 1) & 7,
      n = e.c >> 4;
    if (e.a !== was.a || e.b !== was.b)
      add(e.t, async () => {
        a = e.a / 32;
        b = -e.b / 32;
        const m = Math.min(1, Math.hypot(a, b)),
          l = m ? (m * (1 - REST) + REST) * STICK * 0.999 : 0,
          k = m ? l / Math.hypot(a, b) : 0;
        await thumb("pointermove", left[0] + a * k, left[1] + b * k);
      });
    if (n !== was.n) {
      const by: [number, number] =
        act === SVR_BOOST
          ? [0, 1]
          : act === SVR_FLIP
            ? [0, -1]
            : act === SVR_ROLL_LEFT
              ? [-1, 0]
              : [1, 0];
      add(e.t - 1, async () => {
        if (!down) {
          await d.press(right);
          down = true;
        }
        await d.move([right[0] + by[0] * 13, right[1] + by[1] * 13]);
      });
      add(e.t, async () => {
        await d.move([right[0] + by[0] * 34, right[1] + by[1] * 34]);
      });
      add(e.t + 8, async () => {
        if (down) await d.move([right[0] + by[0] * 20, right[1] + by[1] * 20]);
      });
      add(e.t + 14, async () => {
        if (down) await d.move(right);
      });
    }
    if (on !== was.e) {
      if (on)
        add(e.t - 3, async () => {
          if (!down) {
            await d.press(right);
            down = true;
          }
        });
      else
        add(e.t, async () => {
          if (down) {
            await d.release();
            down = false;
          }
        });
      engineOn = on;
    }
    was = { a: e.a, b: e.b, e: on, n };
  }
  d.log("engine at the end", engineOn, JSON.stringify(show));
  const want = (tick: number): SvrState => {
    const s = svrInit(seed, "normal", best);
    let i = 0;
    while (s.tick < tick) svrStep(s, events[i]?.t === s.tick + 1 ? events[i++]! : null);
    return s;
  };
  const list = [
    { ...show.fly, say: "Hold right to fly, left to point", place: 1 },
    { ...show.burn, say: "Lift, swing the nose, press: a burn", place: 2 },
    { ...show.roll, say: "Flick sideways: roll through a gap", place: 3 },
    { ...show.flip, say: "Flick up: flip over a ridge", place: 4 },
    { ...show.boost, say: "Close passes fill it. Flick down: boost", place: 5 },
  ].sort((p, q) => p.tick - p.before - (q.tick - q.before));
  let last = 0;
  for (const c of list) {
    const from = Math.max(last + 2, c.tick - c.before),
      to = c.tick + c.after;
    await d.follow(at, from);
    await d.clip(c.say, () => d.follow(at, to), { place: c.place });
    last = to;
    const s = await d.state<SvrState>(),
      w = want(s.tick);
    d.log(
      c.say,
      `ticks ${from} to ${s.tick}; ${s.x === w.x && s.z === w.z ? "on the proved run" : `off the proved run by ${Math.round(Math.hypot(s.x - w.x, s.y - w.y, s.z - w.z) / 65536)} m`}, hits ${s.crashes}`,
    );
    if (s.crashes) throw new Error(`the ship was hit in "${c.say}"`);
  }
}) satisfies Play;
