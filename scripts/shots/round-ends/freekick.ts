/**
 * Top Bins' round ends by real play on freekickRev 10: flicks found kick by kick on the game's own sim, as the input log.
 * The win is all ten; the losses are the signed six goals, then a last kick saved, off the frame, or never taken as the
 * clock runs out. Mid-play is five kicks taken and the sixth to come, as the signed pictures.
 */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { fk10Pack } from "../../../src/lib/arcade/freekickV10";
import { FK8_AIM, FK8_INPUT_FLICK, FK8_INPUT_MODE, FK8_INPUT_RUN, FK8_OUT_GOAL, FK8_OUT_SAVED, FK8_OUT_WALL, FK8_OUT_WIDE, fk8Init, fk8IsOver, fk8LevelOf, fk8MeetTick, fk8Step, type Fk8State } from "../../../src/lib/arcade/freekickV8";
import { FK10_RUN, fk10Plan, type Fk10Flick } from "../../sports-controls/freekick-oracle";
import type { AuditInput, DriverCtx, FullPuzzle } from "../driver";
import type { Recipes } from "./recipe";

/** What a kick should come to: the oracle's goal, a miss of one kind, or never taken. */
type Want = "goal" | "saved" | "frame" | "wide" | "wall" | null;
const comes = (s: Fk8State, k: number, want: Want): boolean => {
  const out = s.outs[k];
  if (want === "goal") return out === FK8_OUT_GOAL;
  if (want === "saved") return out === FK8_OUT_SAVED;
  if (want === "wall") return out === FK8_OUT_WALL;
  return out === FK8_OUT_WIDE && (want === "frame") === Boolean(s.fly?.frame);
};

/** One kick from a state that is waiting for it, by the flick: its inputs, and the state as the next kick opens. */
function take(from: Fk8State, f: Fk10Flick): { events: ArcadeInputEvent[]; settled: Fk8State; next: Fk8State } {
  const events: ArcadeInputEvent[] = [], k = from.k;
  let s = from, ran = false, settled = from;
  while (!fk8IsOver(s) && s.k === k) {
    const t = s.tick + 1;
    let e: ArcadeInputEvent | null = null;
    if (s.phase === FK8_AIM && s.tick >= from.tick + 26) {
      if (s.mode !== f.mode) e = { t, k: FK8_INPUT_MODE, a: f.mode, b: 0, c: 0, d: 0 };
      else if (!ran && (f.mode === 0 || s.tick >= fk8MeetTick(s) - FK10_RUN)) (ran = true), (e = { t, k: FK8_INPUT_RUN, a: 1, b: 0, c: 0, d: 0 });
      else if (ran && s.tick >= (s.runAt ?? 0) + FK10_RUN) e = { t, k: FK8_INPUT_FLICK, a: f.a, b: f.b, c: fk10Pack(f.low, f.side), d: f.d };
    }
    if (e) events.push(e);
    s = fk8Step(s, e as never);
    if ((s.outs[k] ?? -1) >= 0 && settled === from) settled = s;
  }
  return { events, settled, next: s };
}

/** The run from a state on, a flick found for what each kick should come to, up to where the wants stop. */
export function freekickLog(from: Fk8State, wants: readonly Want[]): { events: ArcadeInputEvent[]; state: Fk8State } {
  const plan = fk10Plan(from.seed, from.level)!;
  const events: ArcadeInputEvent[] = [];
  let s = from;
  while (!fk8IsOver(s) && s.k < wants.length) {
    const want = wants[s.k] ?? null;
    if (want === null) {
      while (!fk8IsOver(s)) s = fk8Step(s, null);
      break;
    }
    const tries: Fk10Flick[] = [plan[s.k]!];
    for (const low of [20, 60, 100, -30]) for (const b of [3400, 2850, 4700, 2400, 6500]) for (let a = 0; a <= 7200; a += want === "frame" ? 40 : 120) tries.push({ mode: 0, a, b, low, side: 0, d: 0 }, { mode: 0, a: -a, b, low, side: 0, d: 0 });
    const got = tries.map((f) => () => take(s, f)).reduce<ReturnType<typeof take> | null>((hit, go) => {
      if (hit) return hit;
      const t = go();
      return comes(t.settled, s.k, want) ? t : null;
    }, null);
    if (!got) throw new Error(`no flick makes kick ${s.k + 1} ${want}`);
    events.push(...got.events);
    s = got.next;
  }
  return { events, state: s };
}

const G = "goal" as const;
export const FREEKICK_ENDS: Readonly<Record<string, readonly Want[]>> = {
  win: [G, G, G, G, G, G, G, G, G, G],
  "loss-save": [G, G, "wall", G, G, G, "saved", G, "wide", "saved"],
  "loss-woodwork": [G, G, "wall", G, G, G, "saved", G, "wide", "frame"],
  "loss-clock": [G, G, "wall", G, G, G, "saved", G, "wide", null],
};
const audit = (puzzle: FullPuzzle, wants: readonly Want[]): AuditInput => {
  const p = puzzle as unknown as { seed: number; level?: string; freekickRev: number };
  return { events: freekickLog(fk8Init(p.seed, fk8LevelOf(p.level), p.freekickRev), wants).events };
};

/** Five kicks on the deal on screen, then the sixth waiting. */
async function five({ page }: DriverCtx): Promise<void> {
  const live = () => page.evaluate(() => (window as unknown as { __DUELZ_FK8_STATE__?: Fk8State }).__DUELZ_FK8_STATE__ ?? null);
  const until = async (good: (s: Fk8State) => boolean): Promise<Fk8State> => {
    for (let i = 0; i < 3000; i++) {
      const s = await live();
      if (s && good(s)) return s;
      await page.waitForTimeout(40);
    }
    throw new Error("the run never got there");
  };
  // The log starts five seconds on: the page plays while it is worked out, and an input behind its tick is never applied.
  let from = await until((s) => s.phase === FK8_AIM);
  for (let i = 0; i < 300; i++) from = fk8Step(from, null);
  const { events } = freekickLog(from, [G, G, "wall", G, G]);
  await page.evaluate((log) => void ((window as unknown as { __DUELZ_AUDIT_INPUT__: AuditInput }).__DUELZ_AUDIT_INPUT__ = { events: log }), events);
  await until((s) => s.k === 5 && s.phase === FK8_AIM);
}

export default {
  easy: { level: "easy", play: five },
  expert: { level: "expert", play: five },
  win: { audit: (p) => audit(p, FREEKICK_ENDS["win"]!) },
  "loss-save": { audit: (p) => audit(p, FREEKICK_ENDS["loss-save"]!) },
  "loss-woodwork": { audit: (p) => audit(p, FREEKICK_ENDS["loss-woodwork"]!) },
  "loss-clock": { audit: (p) => audit(p, FREEKICK_ENDS["loss-clock"]!) },
} satisfies Recipes;
