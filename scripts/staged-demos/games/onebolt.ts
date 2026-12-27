import { obHall, type ObState } from "../../../src/lib/arcade/onebolt";
import { clearHall, type Line } from "../../onebolt-lib";
import type { Play, Pt } from "../lib";

/** How far the thumb leans from where it rests, page px: inside the stick's leash, so its middle stays put. */
const LEAN = 34;

/** The game's own prover plans each hall from where the bolt really is (onebolt-lib.ts); the thumb leans its headings. */
export default (async (d) => {
  const rest: Pt = await d.world(286, 640);
  let down = false;
  const press = async () => {
    if (!down) await d.press(rest);
    down = true;
  };
  const lift = async () => {
    if (down) await d.release();
    down = false;
  };
  const now = () => d.state<ObState>();
  /** The plan being flown: a hall's whole line, made again after each robot from where the bolt really is. */
  let line: Line | null = null;
  const fly = async (test: (s: ObState) => boolean) => {
    let s = await now();
    let had = -1;
    let asked = s.tick;
    while (!test(s) && !s.blast && !s.wait && !s.ended) {
      if (had !== s.wired.length) {
        had = s.wired.length;
        const from = { s: structuredClone(s), ev: [], last: { a: -1, b: -1 }, cost: 0 };
        const made = clearHall(from, 14) ?? clearHall(from, 70);
        if (!made && !line) throw new Error(`onebolt: no line from tick ${s.tick}`);
        line = made ?? line;
      }
      // A step can run two ticks: a move it went past is made now.
      const e = line!.ev.findLast((q) => q.t <= s.tick + 1 && q.t > asked);
      if (e) asked = e.t;
      if (e?.b === 1) {
        await press();
        const a = (e.a * Math.PI) / 512;
        await d.move([rest[0] + Math.cos(a) * LEAN, rest[1] + Math.sin(a) * LEAN]);
      } else if (e) await lift();
      await d.step();
      s = await now();
    }
    d.log(`tick ${s.tick}: ${s.wired.length} wired, ${s.bounces} bounces, ${s.tries} bolts lost, hall ${s.hall}`);
  };
  /** The hall blows and the next one opens. */
  const blown = async () => {
    await lift();
    line = null;
    await d.skipTo((s: ObState) => !s.blast, 200);
  };
  const half = async () => Math.ceil(obHall(await now()).bots.length / 2);

  const first = await half();
  await d.step(20);
  await d.clip("Hold and drag to bend the bolt", async () => {
    await press();
    await d.step(50);
    await fly((s) => s.wired.length >= first);
  });
  await d.clip("Wire them all and the hall blows", async () => {
    await fly(() => false);
    await blown();
    await d.step(20);
  });
  // The second hall's dome.
  await d.clip("Let go to strike through glass", async () => {
    await press();
    await d.step(30);
    await fly((s) => obHall(s).bots.every((b, i) => !b.dome || s.wired.includes(i)));
    await d.step(24);
  });
  await d.clip("Every robot tops up the charge", async () => {
    await fly(() => false);
    await blown();
    await d.step(20);
  });
  // Straight at the walls until the charge is gone.
  await d.clip("Walls drain it: empty, it dies", async () => {
    await press();
    await d.move([rest[0] + LEAN, rest[1]]);
    await d.step(30);
    await lift();
    await d.skipTo((s: ObState) => s.wait > 0, 400);
    await d.step(100);
  });
}) satisfies Play;
