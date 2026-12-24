import { STORM_BOLT, STORM_LANES, STORM_TOP, stormClear, stormLive, stormWindowFrom, type StormPlan, type StormState } from "../../../src/lib/arcade/storm";
import type { Play, Pt } from "../lib";

/** The spark moves this much further than the thumb (storm.tsx). */
const STORM_DRAG_GAIN = 1.35;
/** The planner's grid: a place every GRID px, a choice every STEP ticks, at most two places on. */
const GRID = 26;
const STEP = 6;
const COLS = 14;
const ROWS = 26;
const NEAR: [dx: number, dy: number, len: number][] = [];
for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (dx * dx + dy * dy <= 5) NEAR.push([dx, dy, Math.hypot(dx, dy)]);
const px = (c: number) => 26 + (c % COLS) * GRID;
const py = (c: number) => STORM_TOP + 34 + Math.floor(c / COLS) * GRID;
const cellAt = (x: number, y: number) => Math.max(0, Math.min(ROWS - 1, Math.round((y - STORM_TOP - 34) / GRID))) * COLS + Math.max(0, Math.min(COLS - 1, Math.round((x - 26) / GRID)));

/** Whether a place is clear of every live threat on a tick, by `room` px. */
function clear(plan: StormPlan, tick: number, x: number, y: number, room: number): boolean {
  for (let i = stormWindowFrom(plan, tick); i < plan.threats.length; i++) {
    const th = plan.threats[i]!;
    if (th.t0 > tick) break;
    if (stormLive(th, tick) && stormClear(th, tick, Math.round(x * 256), Math.round(y * 256)) <= room * 256) return false;
  }
  return true;
}

/** The least moving that keeps clear from tick `t0` at `from` to tick `t1` at `to`: a place every STEP ticks. */
function way(plan: StormPlan, from: Pt, t0: number, to: Pt | null, t1: number, room: number): Pt[] {
  const n = Math.max(1, Math.round((t1 - t0) / STEP));
  const cost: Float64Array[] = [new Float64Array(COLS * ROWS).fill(Infinity)];
  const back: Int16Array[] = [new Int16Array(COLS * ROWS)];
  const first = cellAt(...from);
  cost[0]![first] = 0;
  for (let k = 1; k <= n; k++) {
    const was = cost[k - 1]!;
    const now = new Float64Array(COLS * ROWS).fill(Infinity);
    const by = new Int16Array(COLS * ROWS);
    for (let c = 0; c < was.length; c++) {
      if (!Number.isFinite(was[c]!)) continue;
      const cx = c % COLS;
      const cy = Math.floor(c / COLS);
      for (const [dx, dy, len] of NEAR) {
        if (cx + dx < 0 || cx + dx >= COLS || cy + dy < 0 || cy + dy >= ROWS) continue;
        const e = c + dx + dy * COLS;
        const v = was[c]! + (len ? len + 1.5 : 0);
        if (v >= now[e]!) continue;
        let ok = true;
        for (let i = 1; i <= STEP && ok; i++) ok = clear(plan, t0 + (k - 1) * STEP + i, px(c) + (dx * GRID * i) / STEP, py(c) + (dy * GRID * i) / STEP, room);
        if (!ok) continue;
        now[e] = v;
        by[e] = c;
      }
    }
    cost.push(now);
    back.push(by);
  }
  const last = cost[n]!;
  let end = to ? cellAt(...to) : 0;
  if (!to || !Number.isFinite(last[end]!)) {
    // The nearest place that can be held to.
    let best = Infinity;
    for (let c = 0; c < last.length; c++) {
      const v = last[c]! + (to ? Math.hypot(px(c) - to[0], py(c) - to[1]) * 5 : 0);
      if (v < best) [best, end] = [v, c];
    }
    if (!Number.isFinite(best)) throw new Error(`storm: no way through from tick ${t0} to ${t1}`);
  }
  const out: Pt[] = [];
  for (let k = n; k >= 1; k--) {
    out.unshift([px(end), py(end)]);
    end = back[k]![end]!;
  }
  return out;
}

export default (async (d) => {
  const plan = (await d.state<StormState>()).plan;
  const box = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const [ax, ay] = await d.world(0, 0);
  const [bx, by] = await d.world(100, 100);
  const unit: Pt = [(bx - ax) / 100 / STORM_DRAG_GAIN, (by - ay) / 100 / STORM_DRAG_GAIN];
  const low: Pt = [box.x + box.width * 0.62, box.y + box.height * 0.84];

  /** Keeps the spark clear until tick `until`, ending near `to`. The thumb drags low on the screen, lifting between moves. */
  let down = false;
  const press = async (p: Pt) => {
    await d.press(p);
    down = true;
  };
  const lift = async () => {
    if (down) await d.release();
    down = false;
  };
  const go = async (to: Pt | null, until: number, room = 9) => {
    const s = await d.state<StormState>();
    let at: Pt = [s.tx, s.ty];
    const t0 = s.tick;
    const steps = way(plan, at, t0, to, until, room);
    let base: Pt | null = null;
    let still = 0;
    for (let k = 0; k < steps.length; k++) {
      const next = steps[k]!;
      const begin = t0 + k * STEP;
      if (Math.hypot(next[0] - at[0], next[1] - at[1]) < 1) {
        // At rest: the thumb lifts once it has stopped a while.
        if (down && ++still > 3 && steps.slice(k, k + 5).every((p) => p[0] === at[0] && p[1] === at[1])) await lift();
        await pass(begin + STEP);
        continue;
      }
      still = 0;
      if (!down) {
        // The thumb lands where the drag to come has room, well below the spark.
        const run = steps.slice(k, k + 14);
        const dx = (Math.min(...run.map((p) => p[0])) + Math.max(...run.map((p) => p[0]))) / 2 - at[0];
        const dy = (Math.min(...run.map((p) => p[1])) + Math.max(...run.map((p) => p[1]))) / 2 - at[1];
        const land: Pt = [low[0] - dx * unit[0], Math.min(low[1] - dy * unit[1], box.y + box.height * 0.93)];
        await press(land);
        const now = await d.state<StormState>();
        base = [land[0] - now.tx * unit[0], land[1] - now.ty * unit[1]];
      }
      for (let i = 1; i <= STEP; i += 2) {
        const p: Pt = [at[0] + ((next[0] - at[0]) * (i + 1)) / STEP, at[1] + ((next[1] - at[1]) * (i + 1)) / STEP];
        if ((await d.tick()) < begin + i + 1) {
          await d.move([base![0] + p[0] * unit[0], base![1] + p[1] * unit[1]]);
          await pass(begin + i + 1);
        }
      }
      at = next;
    }
    await lift();
    await pass(until);
    const e = await d.state<StormState>();
    if (Math.hypot(e.tx - at[0], e.ty - at[1]) > 30) d.log(`off the plan at ${e.tick}: ${e.tx},${e.ty} not ${at}`);
  };
  const pass = async (t: number) => {
    const n = t - (await d.tick());
    if (n > 0) await d.step(n);
  };

  await pass(96);
  await d.clip("Drag anywhere to move", async () => {
    await go([195, 540], 134);
    await go([249, 489], 176);
    await go([249, 489], 330);
  });
  await d.clip("Red strikes, blue is safe", async () => {
    await go([249, 489], 384);
    await go([230, 715], 440);
    await go([230, 715], 480);
    await go([130, 600], 540, 6);
    await go([228, 600], 580);
    await go([228, 600], 640);
  });
  await go([300, 560], 945);
  await d.clip("Get inside the pocket", async () => {
    await go([300, 560], 966);
    await go([187, 367], 1014);
    await go([187, 367], 1206);
  });
  await go([200, 480], 3168);
  await d.clip("Go through the gap", async () => {
    await go([200, 480], 3190);
    await go([200, 184], 3240);
    await go([200, 184], 3360);
  });
  // The first strike a spark at rest under it would take, clear of everything else until then.
  let hit: { t: number; go: number; at: Pt } | null = null;
  for (const th of plan.threats) {
    if (hit || th.t0 < 3430 || (th.k !== STORM_BOLT && th.k !== STORM_LANES)) continue;
    for (let c = 0; c < COLS * ROWS && !hit; c++) {
      const at: Pt = [px(c), py(c)];
      if (at[1] > 620 || at[1] < 200 || at[0] < 60 || at[0] > 330) continue;
      let ok = true;
      for (let t = th.t0 - 24; t < th.go && ok; t++) ok = clear(plan, t, at[0], at[1], 14);
      if (ok && stormClear(th, th.go, at[0] * 256, at[1] * 256) < -10 * 256) hit = { t: th.t0, go: th.go, at };
    }
  }
  if (!hit) throw new Error("storm: no strike to take");
  await go(hit.at, hit.t - 20);
  await d.clip("A hit costs a life", async () => {
    await pass(hit!.go + 100);
  });
}) satisfies Play;
