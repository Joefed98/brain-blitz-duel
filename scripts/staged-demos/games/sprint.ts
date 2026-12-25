import type { Play, Pt } from "../lib";
import { replaySprint, SPRINT_STUMBLE_MS, type SprintInput, type SprintPuzzleData } from "../../../src/lib/duel/sprint";

/** Steps this far apart once he is up to speed: an even beat well under the fastest, so the thumbs can be followed. */
const BEAT = 210;

/**
 * One whole race in clips that follow straight on (the stage keeps no inputs, so a cut could not open part way). The
 * script reads the stage's own log after each touch, walks it as the stage does, and times each jump and the dip by where
 * he stands and by how long this machine takes to turn a press into a swipe.
 */
export default (async (d) => {
  const deal = d.puzzle as unknown as SprintPuzzleData;
  const from = (await d.page.evaluate(`window.__sd.props().phaseStartedAt`)) as number;
  const now = () => Date.now() - from;
  const pads = (await d.page.locator("[data-game-region] .sprint-pads").boundingBox())!;
  let log: SprintInput[] = [];
  await d.page.evaluate(`window.__sprintLog = () => {
    const el = document.querySelector("[data-game-region] .sprint-pads");
    const key = Object.keys(el).find((x) => x.startsWith("__reactFiber$"));
    for (let f = el[key]; f; f = f.return) {
      if (typeof f.type !== "function") continue;
      for (let h = f.memoizedState; h; h = h.next) if (h.memoizedState && Array.isArray(h.memoizedState.current)) return h.memoizedState.current.map((i) => ({ k: i.k, t: i.t }));
    }
    return null;
  }`);
  const read = async () => {
    log = (await d.page.evaluate(`window.__sprintLog()`)) as SprintInput[];
    return log[log.length - 1]!.t;
  };
  const at = (t = now()) => replaySprint(deal, log, Math.max(deal.goMs, t)).end;
  const until = async (t: number) => {
    const left = t - now();
    if (left > 1) await d.wait(left);
  };
  let side: "L" | "R" = "L";
  let last = -1;
  let gap = -1;
  const spot = (): Pt => [pads.x + pads.width * (side === "L" ? 0.24 : 0.76), pads.y + pads.height * 0.7];
  const fresh = () => ([last, gap] = [-1, -1]);
  /** Holds to the beat (`want` ms after the last step); one that would come late waits until no gap is judged. */
  const beat = async (want = gap < 0 ? 270 : Math.max(BEAT, gap * 0.9)) => {
    if (last < 0) return;
    await until(last + want);
    if (gap >= 0 && now() - last > gap * 1.33) await until(last + 415);
  };
  const press = async () => {
    await d.press(spot());
    return read();
  };
  const step = async (want?: number) => {
    await beat(want);
    const t = await press();
    if (last >= 0) gap = t - last <= 400 ? t - last : -1;
    last = t;
    await d.wait(60);
    await d.release();
    side = side === "L" ? "R" : "L";
  };
  /** From the press to the moment the finger has moved far enough to count, on this machine. */
  let lag = 40;
  const swipe = async (dir: "J" | "D") => {
    const p = spot();
    const t = now();
    await d.press(p);
    const by = dir === "J" ? -1 : 1;
    await d.move([p[0], p[1] + by * 30]);
    lag = (lag * 2 + (await read()) - t) / 3;
    if (log[log.length - 1]!.k !== dir) throw new Error("the swipe did not count");
    for (const px of [56, 82, 104, 118]) {
      await d.move([p[0], p[1] + by * px]);
      await d.wait(20);
    }
    await d.release();
    side = side === "L" ? "R" : "L";
  };
  /** Runs until a swipe begun now lands at `to` mm: the steps left are spaced to end there. */
  const arrive = async (to: number) => {
    for (;;) {
      if (last < 0) {
        await step();
        continue;
      }
      const s = at();
      const left = now() + ((to - s.pos) / Math.max(s.v, 1_500)) * 1_000 - lag - last;
      const n = Math.max(1, Math.round(left / BEAT));
      const most = gap < 0 ? 330 : gap * 1.22;
      const want = Math.max(gap < 0 ? 150 : gap * 0.78, Math.min(most, left / n));
      if (n > 1) await step(want);
      else return until(last + want);
    }
  };
  /** Jumps hurdle `k` and is still in the air when it returns. */
  const hurdle = async (k: number) => {
    await arrive(deal.hurdles[k]! - 1_650);
    await swipe("J");
    fresh();
  };
  const land = async () => until(at().airUntil + 25);

  await until(deal.goMs - 1_100);
  await d.clip("Tap left, right to run", async () => {
    await until(deal.goMs + 120);
    while (at().pos < 6_000) await step();
  });
  await d.clip("Swipe up on gold to jump", async () => {
    for (const k of [0, 1, 2]) {
      await hurdle(k);
      if (k < 2) await land();
    }
  });
  await d.clip("Same thumb twice, you trip", async () => {
    await land();
    await step();
    await step();
    side = side === "L" ? "R" : "L";
    await beat();
    const t = await press();
    await d.wait(60);
    await d.release();
    side = side === "L" ? "R" : "L";
    fresh();
    await until(t + SPRINT_STUMBLE_MS + 60);
    await hurdle(3);
    await land();
    await hurdle(4);
  });
  await d.clip("Swipe up on gold to jump", async () => {
    for (let k = 5; k < deal.hurdles.length; k++) {
      await land();
      await hurdle(k);
    }
  });
  await d.clip("Swipe down at the line", async () => {
    await land();
    await arrive(98_800);
    await swipe("D");
    await d.wait(2_600);
  });
  await read();
  const r = replaySprint(deal, log);
  d.log(`race ${r.raceMs} ms, cleared ${r.cleared}/${deal.hurdles.length}, stumbles ${r.stumbles}, mistimed ${r.mistimed}, bad dips ${r.badDips}, dip ${JSON.stringify(r.dip)}`);
  if (r.stumbles !== 1 || r.mistimed || r.knocks || r.badDips || !r.dip) throw new Error("the race did not go as planned");
}) satisfies Play;
