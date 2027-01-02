import { replaySprint, type SprintInput, type SprintPuzzleData } from "../../../src/lib/duel/sprint";
import type { Pt } from "../../staged-demos/lib";
import type { GuidePlay } from "../record";

/** The even beat he settles on, just at the slow end of the fastest band. */
const BEAT = 178;

/** A start from the gun as the best runners make it: each beat a little quicker than the last, then an even one. */
export default (async (d, notes) => {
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

  await d.wait(200);
  await d.clip("rest", async () => d.wait(400));
  await until(deal.goMs - 500);
  await d.clip("beat", async () => {
    await until(deal.goMs + 130);
    const began = now();
    for (const want of [0, 300, 262, 230, 204]) await step(want);
    notes.even = now() - began;
    await hurdle(0);
    await land();
    await step();
    await hurdle(1);
    await land();
    await step();
    await hurdle(2);
    await land();
    await d.wait(500);
  });
  const r = replaySprint(deal, log, log[log.length - 1]!.t + 400);
  d.log(`cleared ${r.cleared}, stumbles ${r.stumbles}, top speed ${r.topSpeed}`, log.map((i, n) => `${i.k}${n ? i.t - log[n - 1]!.t : 0}`).join(" "));
  if (r.stumbles || r.mistimed || r.knocks) { d.log(JSON.stringify({ m: r.mistimed, k: r.knocks, h: r.hurdles, at: r.slipsMm, hs: deal.hurdles, pos: r.end.pos })); throw new Error("the start did not go as planned"); };
}) satisfies GuidePlay;
