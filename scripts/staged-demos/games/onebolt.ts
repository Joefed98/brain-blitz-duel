import { OB_INPUT, OB_LIFT, obHall, type ObState } from "../../../src/lib/arcade/onebolt";
import { clearHall2, type Line2 } from "../../onebolt2-lib";
import type { Play } from "../lib";

/** The game's own prover (onebolt2-lib.ts) draws each hall's line from where the bolt really is; the finger lays it. */
export default (async (d) => {
  let down = false;
  const lift = async () => {
    if (down) await d.release();
    down = false;
  };
  const now = () => d.state<ObState>();
  /** The line being drawn: a hall's whole line, made again after each strike or robot from where the bolt really is. */
  let line: Line2 | null = null;
  const at = { x: 0, y: 0 };
  const draw = async (test: (s: ObState) => boolean) => {
    let s = await now();
    let had = -1;
    let asked = s.tick;
    while (!test(s) && !s.blast && !s.wait && !s.ended) {
      if (!line || had !== s.wired.length) {
        had = s.wired.length;
        const from: Line2 = { s: structuredClone(s), ev: [], f: { ...at, down, t: s.tick }, cost: 0 };
        const made = clearHall2(from, 14) ?? clearHall2(from, 60);
        if (!made && !line) throw new Error(`onebolt: no line from tick ${s.tick}`);
        line = made ?? line;
      }
      // A step can run two ticks: a move it went past is made now.
      const e = line!.ev.findLast((q) => q.t <= s.tick + 1 && q.t > asked);
      if (e) {
        asked = e.t;
        at.x = e.a;
        at.y = e.b;
        const p = await d.world(e.a, e.b);
        if (e.k === OB_LIFT) await lift();
        else if (e.k === OB_INPUT) {
          if (down) await d.move(p);
          else await d.press(p);
          down = true;
        }
      }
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
  const half = Math.ceil(obHall(await now()).bots.length / 2);

  await d.clip("Draw a line: the bolt follows it", async () => {
    await d.step(24);
    await draw((s) => s.wired.length >= half);
  });
  await d.clip("Wire them all and the hall blows", async () => {
    await draw(() => false);
    await blown();
    await d.step(50);
  });
  // The second hall's dome.
  await d.clip("Let go to strike through glass", async () => {
    await d.step(20);
    await draw((s) => obHall(s).bots.every((b, i) => !b.dome || s.wired.includes(i)));
    await d.step(20);
  });
  await d.clip("Every robot tops up the charge", async () => {
    await draw(() => false);
    await blown();
    await d.step(50);
  });
  // A strike straight at the wall, and on until the charge is gone.
  await d.clip("Walls drain it: empty, it dies", async () => {
    const s = await now();
    const [x, y] = [s.x / 256, s.y / 256];
    await d.press(await d.world(x + 24, y - 6));
    await d.glide(await d.world(x + 90, y - 22), 260);
    await d.step(6);
    await d.release();
    await d.skipTo((q: ObState) => q.wait > 0, 500);
    await d.step(100);
  });
  const end = await now();
  if (end.tries !== 1) throw new Error(`off the plan: ${end.tries} bolts lost`);
}) satisfies Play;
