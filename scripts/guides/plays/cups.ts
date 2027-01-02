import { cupsAnswerOf, cupsHeatOf, cupsShuffleMs, heatOpenMs, type CupsRound } from "../../../src/lib/duel/cups";
import { cupsTable, cupsTableX } from "../../../src/puzzles/cupsTable";
import type { StagedClip } from "../../../src/lib/demo/staged";
import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/**
 * Heat 1 in two clips that follow straight on, picked a quarter of a second after the cups stop; then the first heat whose
 * fake is on the charge's own cup. The stage runs on time under the guide's score too, so that heat starts on a cut of its
 * own, and "rest" (cups standing, waiting for a pick) is what the score uncovers first.
 */
export default (async (d, notes) => {
  const rounds = d.puzzle.rounds as CupsRound[];
  const heat = cupsHeatOf(d.puzzle)!;
  const clock = () =>
    d.page.evaluate(() => {
      const p = (window as never as { __sd: { props(): { phaseStartedAt: number } } }).__sd.props();
      return Date.now() - p.phaseStartedAt;
    });
  const until = async (ms: number) => d.wait(Math.max(0, ms - (await clock())));
  /** Where the charge is before move `m` of a round. */
  const at = (r: CupsRound, m: number) => cupsAnswerOf({ ...r, moves: r.moves.slice(0, m) });
  const fakeOf = (r: CupsRound) => r.moves.findIndex((m, i) => m[2] !== 0 && (m[0] === at(r, i) || m[1] === at(r, i)));
  const pick = (r: CupsRound) => d.tap(`[data-cups-cup="${cupsAnswerOf(r)}"]`, { fy: 0.6, after: 0 });
  // The recorder comes in part way through the round's first second, before anything has moved: the clip is set back to its start.
  await d.clip("show", () => until(3300));
  const opening = (d as unknown as { clips: StagedClip[] }).clips[0]!;
  const missed = opening.at ?? 0;
  if (missed > 1900) throw new Error("the first charge was already shown, record again");
  opening.at = 0;
  opening.ms += missed;
  // The next heat's charge comes up as soon as the pick has been shown.
  await d.clip("follow", async () => {
    await until(heatOpenMs(heat, 0) + 250);
    await pick(rounds[0]!);
    await until(heatOpenMs(heat, 0) + 250 + heat.resultMs);
  });
  const n = rounds.findIndex((r) => fakeOf(r) >= 0);
  const round = rounds[n]!;
  const k = fakeOf(round);
  const begins = heat.introMs + heat.heatMs * n;
  const open = heatOpenMs(heat, n);
  const fakeAt = open - cupsShuffleMs(round) + k * round.swapMs;
  d.log(`heat ${n + 1}, move ${k + 1} of ${round.moves.length} is a fake of ${round.moves[k]!.join("-")}, the charge in ${at(round, k)}; ends in ${cupsAnswerOf(round)}; ${begins} to ${open}`);
  await until(heatOpenMs(heat, n - 1) - 3200);
  await d.clip("rest", () => d.wait(400));
  await until(begins - 300);
  const [x, y] = await pageBox(d, ["[data-cups-table]"]);
  const box = (await d.page.locator("[data-cups-table]").boundingBox())!;
  const g = cupsTable(box.width, box.height, round.cups);
  const cup = (slot: number) => [x + (cupsTableX(g, slot) - g.cupW / 2) * g.k, y + (g.base - g.cupH) * g.k, g.cupW * g.k, (g.cupH + 16) * g.k];
  for (let i = 0; i < round.cups; i++) notes[`cup.${i}`] = cup(i);
  notes.start = cup(round.start);
  const [a, b] = round.moves[k]!;
  const [p, q] = [cup(Math.min(a, b)), cup(Math.max(a, b))];
  notes.fake = [p[0], p[1], q[0]! + q[2]! - p[0]!, p[3]];
  await until(begins);
  await d.clip("fake", async () => {
    const from = await clock();
    notes.fakeMs = [fakeAt - from, fakeAt - from + round.swapMs, open - from];
    await until(open + 380);
    await pick(round);
    await until(begins + heat.heatMs - 150);
  });
}) satisfies GuidePlay;
