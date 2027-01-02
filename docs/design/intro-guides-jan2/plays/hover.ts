import { hkWrap, hoverSkimGameFor, type HoverSkimState } from "../../../../src/lib/arcade/hoverSkim";
import { hoverSkimBestRun } from "../../../../scripts/hoverSkim-proof";
import type { Pt } from "../../../../scripts/staged-demos/lib";
import type { GuidePlay } from "../tools/record";
import { msAt, worldBox } from "./kit";
import { SimRun } from "./simrun";

/** The deal's own best run, cut to its clearest skips, a clean roll and the finish; the controls are flown by hand first. */
export default (async (d, notes) => {
  const p = d.puzzle as { seed: number; raceBest: number };
  const sim = hoverSkimGameFor("normal", p.raceBest);
  const left: Pt = await d.world(82, 600);
  const right: Pt = await d.world(308, 600);
  const now = () => d.state<HoverSkimState>();
  let caught = false;
  const step = async (tick: number) => {
    for (let t = await d.tick(); t < tick; t = await d.tick()) {
      await d.step(caught && tick - t > 3 ? tick - t - 2 : 0.5);
      caught = true;
    }
  };

  // The controls: both, none, both, in long holds the eye can follow. Each hold is planned in the sim so the ship stays in clear air.
  await d.bothThumbs();
  await step(150);
  const from = await now();
  const plan: [act: number, ticks: number][] = [];
  const fly = (holds: [number, number][]) => {
    let s = from;
    const ys: number[] = [];
    let was = s.act;
    for (const [act, n] of holds)
      for (let i = 0; i < n; i++) {
        s = sim.step(s, act !== was ? { t: s.tick + 1, k: 10, a: act, b: 0, c: 0, d: 0 } : null);
        was = act;
        ys.push(s.y >> 8);
      }
    return { s, ys };
  };
  let best = -1e9;
  for (let wait = 30; wait <= 46; wait += 4)
    for (let a = 20; a <= 56; a += 4)
      for (let b = 24; b <= 64; b += 4)
        for (let c = 16; c <= 48; c += 4) {
          const holds: [number, number][] = [[0, wait], [3, a], [0, b], [3, c], [0, 24]];
          const { s, ys } = fly(holds);
          if (s.crashes || s.scrapes || s.skips) continue;
          const seen = ys.slice(wait);
          const worth = Math.min(Math.max(...seen) - Math.min(...seen), 260) - Math.abs(a - 40) - Math.abs(b - 44);
          if (worth > best) {
            best = worth;
            plan.splice(0, plan.length, ...holds);
          }
        }
  d.log(`by hand ${JSON.stringify(plan)}, worth ${best}`);
  const marks: number[] = [];
  await d.clip("control", async () => {
    const start = await d.tick();
    let t = start;
    for (const [act, n] of plan) {
      await d.thumbs(act & 1 ? left : null, act & 2 ? right : null);
      marks.push(msAt(t, start));
      t += n;
      await step(t);
    }
  });
  notes.control = marks;
  const end = await now();
  if (end.crashes || end.scrapes) throw new Error("the controls flew into something");

  // The deal's best run, from its start, in the sim alone.
  const { events } = hoverSkimBestRun(p.seed, "normal", p.raceBest);
  const base = await worldBox(d, 0, 0, 390, 776);
  const box = (x: number, y: number) => [Math.round(base[0] + (x * base[2]) / 390), Math.round(base[1] + (y * base[3]) / 776), 0, 0];
  const thumb = (at: Pt) => [at[0] / 390, (at[1] - 52) / 776] as const;
  return (log) => {
    const plan = new Map(events.map((e) => [e.t, e]));
    const run = new SimRun<HoverSkimState>(sim.init(p.seed), [], sim as never, 1);
    log.runs!.push("");
    for (const [name, a, b] of [["skip", 606, 752], ["roll", 2486, 2686], ["finish", 3440, 3640]] as const) {
      const go = (until: number, seen: () => void) => {
        while (run.s.tick < until && !sim.isOver(run.s)) {
          const e = plan.get(run.s.tick + 1) ?? null;
          const was = run.s.act;
          run.step(e);
          for (const [bit, at, which] of [[1, left, "touches"], [2, right, "second"]] as const)
            if ((run.s.act & bit) !== (was & bit)) run.touch(run.s.act & bit ? 0 : 2, ...thumb(at), which);
          seen();
        }
      };
      go(a, () => undefined);
      run.start(name);
      for (const [bit, at, which] of [[1, left, "touches"], [2, right, "second"]] as const) if (run.s.act & bit) run.touch(0, ...thumb(at), which);
      const pops: unknown[] = [];
      const way: number[][] = [];
      let popAt = run.s.popAt;
      go(b, () => {
        const s = run.s;
        way.push([msAt(s.tick, a), s.y >> 8, Math.round((hkWrap(s.a) * 360) / 65536)]);
        if (s.popAt !== popAt) {
          popAt = s.popAt;
          pops.push({ at: msAt(s.tick, a), pop: s.pop, box: box((s.popX - s.x) / 256 + 140, s.popY / 256), chain: s.chain });
        }
      });
      notes[name] = pops;
      notes[`${name}.way`] = way.filter((_, i) => i % 6 === 0);
      run.end(sim.isOver(run.s) ? 1500 : 0);
    }
    run.into(log, p.seed);
  };
}) satisfies GuidePlay;
