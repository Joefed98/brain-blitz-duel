// Offline only. Rev 7 deals come with a route drawn using atomic taps. Read it
// as waypoints, then start again with an empty input log and live controls.
import {
  moonGameFor,
  moonDeal,
  moonRouteVisible,
  ninjaSurface,
  MODE_CLING,
  MODE_FLIGHT,
  SURF_MOSS,
  NINJA_INPUT_TAP,
  MOON_HUMAN_REACT_TICKS,
  MOON_HUMAN_LAND_TICKS,
  MOON_HUMAN_MOVE_TICKS,
  type MoonLevel,
  type MoonState,
  type MoonEvent,
} from "../src/lib/arcade/ricochetNinja";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";

const TAP_TICKS = 3;
type Game = ReturnType<typeof moonGameFor>;
type Goal = MoonEvent & { dj: number; end?: MoonState };
type Route = { s: MoonState; events: ArcadeInputEvent[]; cost: number };

export function onMoonVine(s: MoonState) {
  return (
    s.mode === MODE_CLING &&
    s.ledge < 0 &&
    ninjaSurface(s.tower.patches, s.wall, s.y >> 8) === SURF_MOSS
  );
}
function edge(t: number, a: number, b: 1 | -1): ArcadeInputEvent {
  return { t, k: NINJA_INPUT_TAP, a: a || 1, b, c: 0, d: 0 };
}

function waypoints(game: Game, init: MoonState, w: readonly MoonEvent[]) {
  const plans: Goal[] = [];
  let s = init,
    j = 0;
  while (!s.ended) {
    const e = w[j]?.t === s.tick + 1 ? w[j++] : null;
    if (e) {
      if (s.mode === MODE_FLIGHT) {
        const p = plans.at(-1)!;
        p.dj = e.t - p.t;
      } else plans.push({ ...e, dj: 0 });
    }
    const prev = s;
    s = game.step(s, e ? { ...e, k: NINJA_INPUT_TAP, b: 0, c: 0, d: 0 } : null);
    if (prev.mode === MODE_FLIGHT && s.mode !== MODE_FLIGHT) plans.at(-1)!.end = s;
  }
  return plans;
}

// Validate the actual trajectory, including the last gesture's lookahead.
// A paired tap is one decision. Its up edge is fixed when the press starts.
export function moonControlVisible(game: Game, init: MoonState, events: ArcadeInputEvent[]) {
  const xs = new Int16Array(game.runTicks + 1),
    ys = new Int32Array(game.runTicks + 1);
  let s = init,
    i = 0,
    rest = 0,
    nextPress = MOON_HUMAN_REACT_TICKS;
  while (true) {
    xs[s.tick] = s.x;
    ys[s.tick] = s.y >> 8;
    if (game.isOver(s)) break;
    const e = events[i]?.t === s.tick + 1 ? events[i++]! : null;
    if (e?.b === 1) {
      if (e.t < nextPress || (s.mode !== MODE_FLIGHT && e.t - rest < MOON_HUMAN_LAND_TICKS))
        return false;
      nextPress = e.t + MOON_HUMAN_MOVE_TICKS;
    }
    const was = s.mode;
    s = game.step(s, e);
    if (was !== s.mode && s.mode !== MODE_FLIGHT) rest = s.tick;
  }
  return (
    i === events.length &&
    game.score(s) === 200 &&
    moonRouteVisible(
      init.tower,
      events.filter((e) => e.b === 1),
      7,
      xs,
      ys,
      s.tick,
    )
  );
}

function search(game: Game, init: MoonState, plans: Goal[], width: number) {
  const { step } = game;
  let beam: Route[] = [{ s: init, events: [], cost: 0 }];
  for (const goal of plans) {
    if (!goal.end) break;
    const options = new Map<string, Route>();
    for (const node of beam) {
      const st = node.s,
        earliest = Math.max(
          MOON_HUMAN_REACT_TICKS,
          st.tick + MOON_HUMAN_LAND_TICKS,
          (node.events.at(-2)?.t ?? 0) + MOON_HUMAN_MOVE_TICKS,
        );
      // Try leaving early to compensate for the climb, or waiting to slide.
      const times = new Set(
        [
          earliest,
          goal.t,
          goal.t - TAP_TICKS,
          goal.t + 3,
          goal.t + 8,
          earliest + 4,
          goal.t - 8,
          ...(width >= 32 ? Array.from({ length: 16 }, (_, i) => earliest + i) : []),
        ].map((t) => Math.max(earliest, t)),
      );
      let wait = st;
      for (const t of [...times].sort((x, y) => x - y)) {
        while (wait.tick < t - 1 && !wait.ended) wait = step(wait, null);
        if (wait.ended || wait.hits > 0 || wait.mode !== st.mode) break;
        const first = edge(t, goal.a, 1),
          up = edge(t + TAP_TICKS, goal.a, -1);
        let start = step(wait, first);
        while (start.tick < up.t && !start.ended)
          start = step(start, start.tick + 1 === up.t ? up : null);
        if (start.hits || start.ended) continue;
        // Time the second jump from the actual launch (release on a vine).
        const launch = onMoonVine(wait) ? up.t : t;
        for (const delay of goal.dj
          ? [
              goal.dj,
              goal.dj - 2,
              goal.dj + 2,
              goal.dj - 1,
              goal.dj + 1,
              9,
              18,
              ...(width >= 32 ? [10, 11, 12, 13, 14, 15, 16, 17] : []),
            ]
          : width >= 32
            ? [0, 9, 12, 15, 18]
            : [0]) {
          if (goal.dj && delay < MOON_HUMAN_MOVE_TICKS) continue;
          const d = launch + delay;
          let end = start;
          const inputs = [first, up];
          while (!end.ended && end.mode === MODE_FLIGHT) {
            const tick = end.tick + 1;
            const e =
              delay && (tick === d || tick === d + TAP_TICKS)
                ? edge(tick, 1, tick === d ? 1 : -1)
                : null;
            if (e) inputs.push(e);
            end = step(end, e);
          }
          const target = goal.end;
          if (
            end.hits ||
            end.ended ||
            inputs.length % 2 ||
            end.mode !== target.mode ||
            end.wall !== target.wall ||
            end.ledge !== target.ledge ||
            end.scrolls < target.scrolls ||
            end.rides < target.rides
          )
            continue;
          const cost = Math.abs(end.y - target.y) / 256 + Math.abs(end.tick - target.tick) * 0.55;
          const key = [end.tick, Math.round(end.y / 256), end.x].join(":");
          if (!options.has(key))
            options.set(key, { s: end, events: node.events.concat(inputs), cost });
        }
      }
    }
    if (!options.size) break;
    beam = [...options.values()].sort((a, b) => a.cost - b.cost).slice(0, width);
    // A fallback tower can run under another seed’s Overcharge window.
    // Require the full 200 even without those bonus metres.
    for (const r of beam)
      if (game.score({ ...r.s, ocExtra: 0 }) === 200 && moonControlVisible(game, init, r.events))
        return r.events;
  }
  return null;
}

export function moonControlProof(seed: number, level: MoonLevel | null) {
  const game = moonGameFor(7, level),
    init = game.init(seed);
  const plans = waypoints(game, init, moonDeal(seed, 7, level).witness);
  for (const width of [1, 4, 12, 32]) {
    const events = search(game, init, plans, width);
    if (events) return events;
  }
  throw new Error(`No live proof for ${level ?? "normal"} seed ${seed}.`);
}
