import {
  SENDER_CORE,
  SENDER_INPUT_HOLD,
  SENDER_REV,
  senderAim,
  senderGameFor,
  type SenderState,
} from "../../../src/lib/arcade/sender";
import { hintsOf, senderOracleEvents } from "../../sender-oracle";
import type { Play } from "../lib";

/** The well opens this far above the thumb (src/puzzles/sender.tsx). */
const ABOVE = 70;

/** The game's own planner wins the example with a double return on the way (sender-oracle.ts); the thumb makes its holds. */
export default (async (d) => {
  const { seed } = d.puzzle as { seed: number };
  const { events } = senderOracleEvents(
    seed,
    "normal",
    40,
    51,
    60,
    SENDER_REV,
    hintsOf(seed, "normal"),
  );
  const sim = senderGameFor("normal", SENDER_REV);
  const said: { t: number; k: string; own?: number }[] = [];
  const at = new Map(events.map((e) => [e.t, e]));
  for (let s = sim.init(seed); !sim.isOver(s);) {
    s = sim.step(s, at.get(s.tick + 1) ?? null);
    said.push(...s.moments.filter((m) => m.t === s.tick));
  }
  const next = (k: string, from: number) =>
    said.find((m) => m.k === k && m.t > from)?.t ?? Infinity;
  // The first hold; then the double's, its lift and its end; then a plain one a wave later.
  const well1 = next("well", 0);
  const double = next("double", 0);
  const lift2 = said.findLast((m) => m.k === "lift" && m.t < double - 40)!.t;
  const well2 = said.findLast((m) => m.k === "well" && m.t < lift2)!.t;
  const well3 = next("well", next("wave", double));
  const [lift3, sunk3] = [next("lift", well3), next("sunk", well3)];
  if (double > 1200 || sunk3 > 1400)
    throw new Error(`sender: the planned run has no early double (${double}, ${sunk3})`);

  // The second time the held missile's line comes round to gold on that first hold: the first goes by unused, so the gold is seen
  // before the thumb lifts.
  const gold: { from: number; to: number }[] = [];
  for (let s = sim.init(seed); !sim.isOver(s) && s.tick < well1 + 160;) {
    s = sim.step(s, s.tick + 1 === well1 ? at.get(well1)! : null);
    const m = s.missiles.find((q) => q.caught && q.yours);
    if (!m || !senderAim(s.ships, m, "normal", SENDER_REV)?.home) continue;
    const last = gold.at(-1);
    if (last && last.to === s.tick - 1) last.to = s.tick;
    else gold.push({ from: s.tick, to: s.tick });
  }
  d.log(`gold on the first hold: ${gold.map((g) => `${g.from} to ${g.to}`).join(", ")}`);
  if (gold.length < 2)
    throw new Error("sender: the first missile's line comes round to gold only once");

  // The match is the last thing shown of this run: once it is let go of, the thumb stays away.
  const thumb = new Map(
    events
      .filter((e) => e.t <= lift3)
      .map(
        (e) =>
          [
            e.t,
            async () =>
              e.k === SENDER_INPUT_HOLD ? d.press(await d.world(e.a, e.b + ABOVE)) : d.release(),
          ] as const,
      ),
  );
  /** A tick at a time, each touch just before the tick it lands on (a step can run two: the one it went past is made then). */
  const play = async (touches: Map<number, () => Promise<void>>, until: number) => {
    for (let now = await d.tick(); now < until; now = await d.tick()) {
      for (const t of [...touches.keys()].filter((q) => q <= now + 1).sort((a, b) => a - b)) {
        if (t < now + 1) d.log(`tick ${t}'s touch is made on ${now + 1}`);
        await touches.get(t)!();
        touches.delete(t);
      }
      await d.step();
    }
  };
  const to = (tick: number) => play(thumb, tick);
  const same = async (what: string) => {
    const s = await d.state<SenderState>();
    d.log(
      `tick ${s.tick} after ${what}: ${s.returned} returned, ${s.sunk} sunk, domes ${s.domes.join("")}`,
    );
    if (s.sunk !== said.filter((m) => m.k === "sunk" && m.t <= s.tick).length)
      throw new Error(`sender: the round left the plan at ${what}`);
  };
  await to(well2 - 34);
  await d.clip("Fling two home for a double", () => to(double + 66), { place: 4 });
  await same("the double");
  await to(well3 - 34);
  await d.clip("Send it to the ship of its colour", () => to(sunk3 + 36), { place: 3 });
  await same("the match");
  // The start, in a new round of its own.
  await d.open();
  const hold = at.get(well1)!;
  const first = new Map([[well1, async () => d.press(await d.world(hold.a, hold.b + ABOVE))]]);
  await play(first, well1 - 44);
  await d.clip("Hold beside a missile to catch it", () => play(first, gold[0]!.from - 12), {
    place: 1,
  });
  await d.clip(
    "Lift as it points at its own ship",
    async () => {
      // Past the first gold, then up as soon as it is gold again.
      await play(first, gold[0]!.to + 6);
      await d.skipTo(
        (s: SenderState) =>
          s.missiles.some(
            (m) => m.caught && m.yours && senderAim(s.ships, m, "normal", SENDER_REV)?.home,
          ),
        90,
      );
      await d.release();
      if (!(await d.skipTo((s: SenderState) => s.returned > 0, 150)))
        throw new Error("sender: the first shot missed");
      await d.step(36);
    },
    { place: 2 },
  );
  // On purpose, in another: the well opened right on a missile.
  await d.open();
  await d.skipTo((s: SenderState) => (s.missiles[0]?.y ?? 0) > 250 * 256, 900);
  await d.clip(
    "On top of a missile, it blows up",
    async () => {
      await d.step(44);
      const m = (await d.state<SenderState>()).missiles[0]!;
      const a = (m.angle / 65536) * Math.PI * 2;
      await d.press(
        await d.world(
          m.x / 256 + (Math.cos(a) * m.speed) / 256,
          m.y / 256 + (Math.sin(a) * m.speed) / 256 + ABOVE,
        ),
      );
      await d.step(8);
      if (!(await d.state<SenderState>()).moments.some((q) => q.k === "burst"))
        throw new Error(`sender: the well missed the missile (${SENDER_CORE} px)`);
      await d.step(20);
      await d.release();
      await d.step(80);
    },
    { place: 5 },
  );
}) satisfies Play;
