/**
 * Swerve's race (swerveRev 7): the example course flown by the master computer player (scripts/swerve-race/players.ts), whose moves come one at a
 * time as a person's do, with two real thumbs on the page. It plans a few seconds ahead from where the ship really is, and a clip is kept when
 * the plan holds one of the five moments that teach the race. The right thumb, the engine, is the finger the demo shows; the left one is a second
 * pointer, and the game's own nose stick shows where it is.
 */
import {
  svrClone,
  svrStep,
  SVR_BOOST,
  SVR_FLIP,
  SVR_ROLL_LEFT,
  type SvrState,
} from "../../../src/lib/arcade/swerveRace";
import { svrLevels } from "../../../src/lib/arcade/swerveRaceLevels";
import { fly, withHands } from "../../swerve-race/pilot";
import { PLAYERS, playerOf } from "../../swerve-race/players";
import type { Driver, Play } from "../lib";

type Ev = ReturnType<typeof fly>["events"][number];
interface Beat {
  from: number;
  to: number;
}
type Kind = "fly" | "burn" | "roll" | "flip" | "boost";
const SAY: Record<Kind, [say: string, place: number]> = {
  fly: ["Hold right to fly, left to point", 1],
  burn: ["Lift, swing the gold line, press", 2],
  roll: ["Flick sideways: roll through a gap", 3],
  flip: ["Flick up: flip over a ridge", 4],
  boost: ["Fly close, then flick down: boost", 5],
};
/** A clip must begin this soon in its plan (ticks): the page can be a tick out now and then, and the ship drifts off a long one. */
const NEAR = 200;
/** A metre a second, in the sim's units. */
const MSU = 65536 / 60;

/** The first of the wanted moments in a planned stretch, shown well and with nothing hit in it. */
function beat(
  start: SvrState,
  events: readonly Ev[],
  until: number,
  wanted: ReadonlySet<Kind>,
): [Kind, Beat] | null {
  const s = svrClone(start),
    all: [Kind, Beat][] = [],
    hits: number[] = [],
    /** Out near the dust, or as good as standing still: nothing to learn from. */
    poor: number[] = [],
    wide = svrLevels(start.svr)[start.level].wide * 0.85;
  let i = 0,
    was = svrClone(s),
    held = 0,
    trick = 0,
    burn: { from: SvrState; tick: number } | null = null;
  const put = (k: Kind, from: number, to: number): void => {
    if (wanted.has(k) && from > start.tick + 8 && from < start.tick + NEAR && to < until - 40)
      all.push([k, { from, to }]);
  };
  while (!s.done && s.tick < until) {
    svrStep(s, events[i]?.t === s.tick + 1 ? events[i++]! : null);
    held = s.engine && !s.burn && !s.rollT && !s.flipT && !s.boostT && !s.holdT ? held + 1 : 0;
    if (held === 100) put("fly", s.tick - 100, s.tick + 22);
    if (s.crashes > was.crashes) hits.push(s.tick);
    if (s.off / 256 > wide || s.speed < 20 * MSU) poor.push(s.tick);
    if (s.burns > was.burns) burn = { from: svrClone(was), tick: s.tick };
    if (burn && !s.burn && was.burn) {
      const o = burn.from,
        dot = (s.cx * o.cx + s.cy * o.cy + s.cz * o.cz) / 65536 / 65536;
      // Fifty-five degrees round or more, after a drift long enough to be seen.
      if (o.drift >= 30 && o.drift < 90 && dot < 0.574)
        put("burn", burn.tick - o.drift - 40, s.tick + 60);
      burn = null;
    }
    if ((s.rollT && !was.rollT) || (s.flipT && !was.flipT)) trick = s.tick;
    if (s.rolls > was.rolls && s.pay > 9.5 * MSU) put("roll", trick - 60, trick + 110);
    if (s.flips > was.flips && s.pay > 14 * MSU) put("flip", trick - 60, trick + 130);
    if (s.boosts > was.boosts && s.boostT >= 70) put("boost", s.tick - 90, s.tick + 115);
    was = svrClone(s);
  }
  const clear = all.filter(
    ([, b]) =>
      !hits.some((t) => t > b.from - 30 && t < b.to + 40) &&
      !poor.some((t) => t >= b.from && t <= b.to),
  );
  return clear.sort((a, b) => a[1].from - b[1].from)[0] ?? null;
}

const ENGINE = "[data-swerve-engine]",
  NOSE = "[data-swerve-nose]";
/** The stick's own numbers (src/puzzles/swerveRace.tsx). */
const STICK = 62,
  REST = 0.09;
/** How far ahead it plans (ticks), and how much of a plan with nothing to show is flown before the next. */
const AHEAD = 420,
  ON = 90;

export default (async (d: Driver) => {
  const { seed } = d.puzzle as { seed: number };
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
        document.querySelector(sel as string)!.dispatchEvent(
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
  let down = false;
  /** What the fingers do for a planned stretch, by the tick each thing lands on. */
  const hands = (start: SvrState, events: readonly Ev[]): Map<number, () => Promise<void>> => {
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
    let was = { a: start.sa, b: start.sb, e: start.engine, n: start.count };
    for (const e of events) {
      const on = e.c & 1,
        act = (e.c >> 1) & 7,
        n = e.c >> 4;
      if (e.a !== was.a || e.b !== was.b)
        add(e.t, async () => {
          const a = e.a / 32,
            b = -e.b / 32,
            m = Math.min(1, Math.hypot(a, b)),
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
          if (!down) await d.press(right);
          down = true;
          await d.move([right[0] + by[0] * 34, right[1] + by[1] * 34]);
        });
        // Still drifting: the thumb comes straight up again.
        if (!on)
          add(e.t + 3, async () => {
            if (down) {
              await d.release();
              down = false;
            }
          });
        else {
          add(e.t + 8, async () => {
            if (down) await d.move([right[0] + by[0] * 20, right[1] + by[1] * 20]);
          });
          add(e.t + 14, async () => {
            if (down) await d.move(right);
          });
        }
      }
      if (on !== was.e) {
        if (on)
          add(e.t - 2, async () => {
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
      }
      was = { a: e.a, b: e.b, e: on, n };
    }
    // A long step of the page's clock can run a tick over, and this ship never forgives a late touch: single steps before every one.
    for (const t of [...at.keys()])
      for (let k = 1; k <= 6; k++)
        if (t > k && !at.has(t - k)) at.set(t - k, async () => undefined);
    return at;
  };
  // One tick at a time: the page draws a frame every 16 ms, so a step of a whole tick can now and then hold two.
  const long = d.step.bind(d);
  d.step = async (n = 1) => {
    if (n !== 1) return long(n);
    const from = await d.tick();
    for (let i = 0; i < 12 && (await d.tick()) === from; i++) await d.page.clock.runFor(4);
  };
  await d.follow(new Map(), 20);
  await thumb("pointerdown", ...left);
  await d.press(right);
  down = true;
  const wanted = new Set<Kind>(["fly", "burn", "roll", "flip", "boost"]);
  for (let n = 1; wanted.size; n++) {
    const now = await d.state<SvrState>(),
      until = now.tick + AHEAD;
    let plan: readonly Ev[] = [],
      found: ReturnType<typeof beat> = null;
    // A few ways on from here, the first that has something to show: the master three times over, then the master without a burn,
    // who holds the engine long enough to show plain flying.
    const ways = [PLAYERS.master, PLAYERS.master, PLAYERS.master, playerOf("master-burn-tricks")];
    for (let k = 0; k < ways.length && !found; k++) {
      if (k === 3 && !wanted.has("fly")) break;
      plan = withHands(() => fly(seed, "normal", ways[k]!, n * 4 + k, { from: now, until })).events;
      found = beat(now, plan, until, k === 3 ? new Set<Kind>(["fly"]) : wanted);
    }
    const at = hands(now, plan);
    if (now.tick > 4900) throw new Error(`no good ${[...wanted].join(", ")} on this flight`);
    if (!found) {
      await d.follow(at, now.tick + ON);
      continue;
    }
    const [kind, b] = found,
      [say, place] = SAY[kind];
    await d.follow(at, b.from);
    const before = await d.state<SvrState>();
    await d.clip(say, () => d.follow(at, b.to), { place });
    const s = await d.state<SvrState>();
    const w = svrClone(now);
    for (let i = 0; w.tick < s.tick;) svrStep(w, plan[i]?.t === w.tick + 1 ? plan[i++]! : null);
    const miss = Math.round(Math.hypot(s.x - w.x, s.y - w.y, s.z - w.z) / 65536);
    d.log(
      `${kind}: ${miss} m off its plan, ticks ${before.tick} to ${s.tick}, hits ${s.crashes - before.crashes}`,
    );
    // A late touch somewhere, and the ship is not where the plan had it: kept only if it still shows what it says, in clear space.
    const turned =
        (s.cx * before.cx + s.cy * before.cy + s.cz * before.cz) / 65536 / 65536 < Math.SQRT1_2,
      strayed = s.off / 256 > svrLevels(s.svr)[s.level].wide * 0.85;
    if (s.crashes > before.crashes || strayed || (miss > 8 && !(kind === "burn" && turned))) {
      d.dropClip();
      continue;
    }
    const did = {
      fly: s.engine,
      burn: s.burns - before.burns,
      roll: s.rolls - before.rolls,
      flip: s.flips - before.flips,
      boost: s.boosts - before.boosts,
    };
    if (!did[kind]) throw new Error(`"${say}" does not show it`);
    wanted.delete(kind);
  }
}) satisfies Play;
