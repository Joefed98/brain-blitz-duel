import { cupsAnswerOf, cupsHeatOf, cupsPoses, cupsShuffleMs, heatOpenMs, type CupsRound } from "../../../src/lib/duel/cups";
import type { StagedClip, StagedLight } from "../../../src/lib/demo/staged";
import { cupsTable, cupsTableX } from "../../../src/puzzles/cupsTable";
import type { Play } from "../lib";

/**
 * Heats 1 and 2, straight through: the stage runs on time and keeps no picks. The recorder comes in part way through the
 * first charge's showing; nothing has been touched by then, so the first clip is set back to the round's very start.
 * The heats keep their own nine-second beat, whenever the pick comes.
 */
export default (async (d) => {
  const [one, two] = d.puzzle.rounds as [CupsRound, CupsRound];
  const heat = cupsHeatOf(d.puzzle)!;
  /** When a heat starts, and when its cups are down and start to swap. */
  const starts = (r: number) => heat.introMs + heat.heatMs * r;
  const swaps = (r: number) => heatOpenMs(heat, r) - cupsShuffleMs([one, two][r]!);
  const box = (await d.page.locator("[data-cups-table]").boundingBox())!;
  const region = (await d.page.locator("[data-game-region]").first().boundingBox())!;
  const clock = () =>
    d.page.evaluate(() => {
      const p = (window as never as { __sd: { props(): { phaseStartedAt: number } } }).__sd.props();
      return Date.now() - p.phaseStartedAt;
    });
  const until = async (ms: number) => d.wait(Math.max(0, ms - (await clock())));
  const inner = d as unknown as { lights: StagedLight[]; clipZero: number; clips: StagedClip[] };
  /** Lights an ellipse for `ms` from the moment the round's clock reads `at` (read in one go, however slow the machine). */
  const ring = async (spots: { at: number; ms: number; box: [number, number, number, number] }[]) => {
    const r = await d.page.evaluate(() => {
      const sd = (window as never as { __sd: { now(): number; props(): { phaseStartedAt: number } } }).__sd;
      return { page: sd.now(), round: Date.now() - sd.props().phaseStartedAt };
    });
    const f = (v: number) => Math.round(v * 1e4) / 1e4;
    for (const { at, ms, box: [x, y, w, h] } of spots) {
      inner.lights.push({ kind: "ring", t: Math.round(r.page + at - r.round - inner.clipZero), ms, round: true, at: [[f((x - region.x) / region.width), f((y - region.y) / region.height), f(w / region.width), f(h / region.height)]] });
    }
  };
  /** A soft ring at the foot of the charge's cup, wherever it goes: many short lights, laid down in one go. */
  const follow = async (round: CupsRound, movesAt: number, from: number, to: number) => {
    const g = cupsTable(box.width, box.height, round.cups);
    const w = g.cupW * g.k * 1.04;
    const spots: Parameters<typeof ring>[0] = [];
    for (let ms = from; ms < to; ms += 25) {
      const p = cupsPoses(round, Math.max(0, Math.min(ms, cupsShuffleMs(round) + 1)))[round.start]!;
      spots.push({ at: movesAt + ms - 50, ms: 100, box: [box.x + cupsTableX(g, p.slot) * g.k - w / 2, box.y + (g.base + (p.lift < 0 ? g.back : g.front) * p.lift) * g.k - 24, w, 40] });
    }
    await ring(spots);
  };
  const cup = (slot: number) => `[data-cups-cup="${slot}"]`;
  const settled = (): Promise<unknown> => d.page.waitForFunction(() => document.querySelector("[data-cups-dial]"), null, { polling: 16, timeout: 9_000 });

  if ((await clock()) > swaps(0) - 60) throw new Error("cups: the first charge was already hidden, record again");
  await d.clip("See which cup hides the charge", async () => {
    const g = cupsTable(box.width, box.height, one.cups);
    const w = g.cupW * g.k * 1.08;
    await ring([{ at: starts(0) + 80, ms: 1700, box: [box.x + cupsTableX(g, one.start) * g.k - w / 2, box.y + g.base * g.k - 40, w, 62] }]);
    await until(swaps(0));
  });
  const opening = inner.clips[0]!;
  const missed = opening.at ?? 0;
  opening.at = 0;
  opening.ms += missed;
  for (const light of opening.lights ?? []) light.t += missed;
  await d.clip("Keep your eyes on that cup", async () => {
    await follow(one, swaps(0), 60, cupsShuffleMs(one) + 350);
    await settled();
    await d.wait(400);
  });
  await d.clip("Tap it when they stop", async () => {
    await d.wait(500);
    await d.tap(cup(cupsAnswerOf(one)), { fy: 0.6, after: 0 });
    await until(starts(1));
  });
  await d.clip("Eight heats: get seven right", async () => {
    await settled();
    await d.wait(200);
  });
  await d.clip("A miss costs that heat only", async () => {
    await d.wait(400);
    await d.tap(cup((cupsAnswerOf(two) + 1) % 3), { fy: 0.6, after: 0 });
    await until(starts(2) + 500);
  });
}) satisfies Play;
