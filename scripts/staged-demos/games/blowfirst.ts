import {
  blowAdvance,
  blowBeatAt,
  blowLeft,
  blowStart,
  blowTap,
  type BlowFirstPuzzleData,
  type BlowState,
} from "../../../src/lib/duel/blowFirst";
import type { Play } from "../lib";

/** How long after a beat the thumb lands, and between two cuts on one beat, ms. */
const AFTER = 480;
const NEXT = 380;
/** Bombs cut early: [beat, socket]. The first pays 1, against the 3 of the wait in the second clip; the others clear the board. */
type Early = readonly (readonly [number, number])[];

/** The rules' own walk of the deal says what is due on each beat: every bomb is cut on its last one, every ring named. */
export default (async (d) => {
  const deal = d.puzzle as BlowFirstPuzzleData;
  let from = 0;
  let beat = 0;
  let s: BlowState;
  let early: Early = [];
  const begin = async (cuts: Early) => {
    early = cuts;
    from = (await d.page.evaluate(`window.__sd.props().phaseStartedAt`)) as number;
    beat = 0;
    s = blowStart(deal);
  };
  const now = () => Date.now() - from;
  const till = async (t: number) => {
    if (t > now()) await d.wait(t - now());
  };
  const cut = async (socket: number, t: number) => {
    await till(t);
    blowTap(deal, s, socket, now());
    await d.tap(`[data-blow-socket="${socket}"]`, { hold: 100, after: 0, fy: 0.84 });
  };
  /** Plays every beat whose cuts come before beat `until` (a share of a beat can be asked for); one bomb may be let blow. */
  const to = async (until: number, spare = -1) => {
    for (; beat + AFTER / 1000 < until; beat++) {
      let t = blowBeatAt(beat) + AFTER;
      blowAdvance(deal, s, t);
      const due: number[] = [];
      if (s.call && beat > s.call.beat) due.push(s.call.first);
      s.sockets.forEach((q, i) => {
        if (q.id >= 0 && !q.shut && i !== spare && beat && blowLeft(deal, q) === 1) due.push(i);
      });
      for (const [b, i] of early) if (b === beat) due.push(i);
      for (const i of due) {
        await cut(i, t);
        t += NEXT;
      }
    }
    await till(blowBeatAt(until));
  };
  const plate = (socket: number) => `[data-blow-socket="${socket}"] i[data-kind]`;
  await begin([[5, 0]]);
  await to(2.5);
  await d.clip("Tap the bomb that blows next", async () => {
    // What each loses a beat is what decides it, not which number is smaller.
    await d.light("pulse", [plate(0), plate(1)], 1_700, { delay: 500, pad: 3 });
    await to(6.85);
  });
  await to(15.7);
  await d.clip("Two ringed? Tap which blows first", () => to(18.4), { place: 3 });
  await to(19.95);
  await d.clip(
    "Wait for its last beat: it pays 3",
    async () => {
      await d.light("pulse", [plate(1)], 1_700, { delay: 300, pad: 3 });
      await to(22.97);
    },
    { place: 2 },
  );

  await d.open();
  await begin([[21, 1]]);
  await to(22.1);
  await d.clip("Orange climbs and blows at 100", async () => {
    await d.light("pulse", [plate(4)], 1_600, { delay: 200, pad: 3 });
    await to(24.95);
  });

  // On purpose: a bomb nobody cuts.
  await d.open();
  await begin([[20, 0]]);
  await to(20.95);
  await d.clip("Let one blow and a lamp goes out", async () => {
    await d.light("pulse", [plate(1)], 1_700, { delay: 200, pad: 3 });
    await to(24.35, 1);
  });
}) satisfies Play;
