/**
 * Home Run's round ends by real play: an innings built pitch by pitch, each swing (or a pitch left alone) picked by playing
 * it on the game's own sim until it comes to what the picture needs. The win is runs and hits up to a last one over the
 * wall; the losses score a while, then end on a catch, on strike three, or with outs in hand as the clock runs out.
 */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { homerunGameFor, HOMERUN_REV_9, HOMERUN_SWING_TICKS, type HomerunState } from "../../../src/lib/arcade/homerun";
import { homerunInningsPlan, HR5_BALL, HR5_FOUL, HR5_HOMER, HR5_OUT_CAUGHT, HR5_SINGLE, HR5_STRIKE_CALLED, HR9_INPUT_START, HR9_INPUT_SWING, HR9_TRIAL, type Hr5Hit, type HrLevel } from "../../../src/lib/arcade/homerunInnings";
import type { AuditInput, DriverCtx, FullPuzzle } from "../driver";
import type { Recipes } from "./recipe";

type Want = (hit: Hr5Hit, before: HomerunState) => number;

/** Plays the innings, each pitch by the swing `want` likes best (the higher the better; 0 or less leaves the pitch). */
export function homerunLog(seed: number, level: HrLevel, want: Want): { events: ArcadeInputEvent[]; state: HomerunState } {
  const game = homerunGameFor(HOMERUN_REV_9, level);
  const plan = homerunInningsPlan(seed, `${level}9`);
  const events: ArcadeInputEvent[] = [];
  let s = game.init(seed);
  const play = (from: HomerunState, swing: { t: number; aim: number; speed: number } | null): HomerunState => {
    const n = from.inn!.hits.length;
    let x = from;
    while (!game.isOver(x) && x.inn!.hits.length === n) {
      const t = x.tick + 1;
      x = game.step(x, swing && t === swing.t ? { t, k: HR9_INPUT_START, a: swing.aim, b: 0, c: 0, d: 0 } : swing && t === swing.t + HR9_TRIAL.readTicks ? { t, k: HR9_INPUT_SWING, a: swing.aim, b: swing.speed, c: 0, d: 0 } : null);
    }
    return x;
  };
  while (!game.isOver(s)) {
    const p = plan.pitches[s.inn!.i]!;
    const meet = s.inn!.release + p.flight - HOMERUN_SWING_TICKS;
    let best = play(s, null);
    let bestSwing: { t: number; aim: number; speed: number } | null = null;
    let top = best.inn!.hits.length > s.inn!.hits.length ? want(best.inn!.hits.at(-1)!, s) : 0;
    for (const dt of [0, -2, 3, -6, 7])
      for (const speed of [2400, 550])
        for (let aim = -420; aim <= 420; aim += 60) {
          const swing = { t: meet + dt, aim, speed };
          const x = play(s, swing);
          if (x.inn!.hits.length === s.inn!.hits.length) continue;
          const v = want(x.inn!.hits.at(-1)!, s);
          if (v > top) [top, best, bestSwing] = [v, x, swing];
        }
    if (bestSwing)
      events.push(
        { t: bestSwing.t, k: HR9_INPUT_START, a: bestSwing.aim, b: 0, c: 0, d: 0 },
        { t: bestSwing.t + HR9_TRIAL.readTicks, k: HR9_INPUT_SWING, a: bestSwing.aim, b: bestSwing.speed, c: 0, d: 0 },
      );
    s = best;
  }
  return { events, state: s };
}

type Deal = { seed: number; level?: HrLevel };
const logFor = (puzzle: FullPuzzle, want: Want): AuditInput => {
  const p = puzzle as unknown as Deal;
  return { events: homerunLog(p.seed, p.level ?? "normal", want).events };
};
const runs = (s: HomerunState) => s.inn!.runs;
const hit = (h: Hr5Hit) => h.out >= HR5_SINGLE && h.out <= HR5_HOMER;

/** Hits (short ones first, so the bases fill) until the win is one swing away, then one over the wall. */
const winning: Want = (h, s) => {
  const near = runs(s) >= 6;
  return hit(h) ? (near ? (h.out === HR5_HOMER ? 100 + h.runs : 0) : h.out === HR5_SINGLE ? 60 : 0) : h.st < 0 && h.out === HR5_BALL ? 40 : 0;
};
/** Two or three runs, then only what ends it: `last` until there are three out. */
const losing = (score: number, last: (h: Hr5Hit) => boolean): Want => (h, s) => (runs(s) < score && s.inn!.outs === 0 ? (hit(h) ? 90 - Math.abs(h.out - HR5_SINGLE) * 10 : 0) : last(h) ? 80 : 0);

export const HOMERUN_ENDS: Readonly<Record<string, Want>> = {
  win: winning,
  "loss-catch": losing(3, (h) => h.out === HR5_OUT_CAUGHT && h.feet > 230),
  "loss-strikeout": losing(3, (h) => h.st < 0 && h.out === HR5_STRIKE_CALLED),
  // Fouled off again and again: never out, and the clock comes round.
  "loss-clock": losing(3, (h) => h.out === HR5_FOUL),
};

/** Two or three hits from the keys (Space as the ball arrives, ← held to pull it), then the next pitch on its way in. */
async function batting({ page }: DriverCtx): Promise<void> {
  const inn = () => page.evaluate(() => (window as unknown as { __DUELZ_HR_STATE__?: HomerunState }).__DUELZ_HR_STATE__ ?? null);
  const until = async (ok: (s: HomerunState) => boolean): Promise<HomerunState | null> => {
    for (let i = 0; i < 4000; i++) {
      const s = await inn();
      if (s?.inn && ok(s)) return s;
      await page.waitForTimeout(8);
    }
    return null;
  };
  await page.keyboard.down("ArrowLeft");
  for (let n = 0; ; n++) {
    const s = await until((x) => x.inn!.hits.length >= n && x.inn!.st < 0);
    if (!s?.inn) return;
    const p = homerunInningsPlan(s.seed, s.inn.level).pitches[s.inn.i]!;
    const arrive = s.inn.release + p.flight;
    if (s.inn.runs > 0 || n >= 6) {
      // The picture is taken with the ball two thirds of the way in: the page's frames stop there.
      const at = s.inn.release + Math.round(p.flight * 0.66);
      await page.evaluate(
        (tick) =>
          new Promise<void>((done) => {
            const w = window as unknown as { __DUELZ_HR_STATE__?: { tick: number } };
            const raf = window.requestAnimationFrame.bind(window);
            const look = () => {
              if ((w.__DUELZ_HR_STATE__?.tick ?? 0) < tick) return void raf(look);
              window.requestAnimationFrame = () => 0;
              done();
            };
            raf(look);
          }),
        at,
      );
      return;
    }
    if (!p.zone) {
      await until((x) => x.inn!.hits.length > n);
      continue;
    }
    await until((x) => x.tick >= arrive - HOMERUN_SWING_TICKS - 2);
    await page.keyboard.press("Space");
    await until((x) => x.inn!.hits.length > n);
  }
}

export default {
  easy: { level: "easy", play: batting },
  expert: { level: "expert", play: batting },
  ...(Object.fromEntries(Object.entries(HOMERUN_ENDS).map(([name, want]) => [name, { audit: (p: FullPuzzle) => logFor(p, want) }])) as Recipes),
} satisfies Recipes;
