// Local stress test on rehearsed 200s. No altered log is used to qualify a course.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import {
  hoverGameFor,
  HOVER_DISC_X,
  HOVER_PILLAR_W,
  HOVER_TERMINAL,
  HOVER_GRAVITY,
  type HoverState,
} from "../../../src/lib/arcade/hover";
import { diagnosis } from "../survival/diagnosis";
import { type Course } from "./trials";
const records: (Course & { taps: number[] })[] = readFileSync(process.argv[2]!, "utf8")
  .trim()
  .split("\n")
  .map((x) => JSON.parse(x));
for (const c of records.filter((c) => c.expected)) {
  const { level, seed, taps } = c,
    game = hoverGameFor(15, level);
  const at = new Set(taps),
    states = [game.init(seed)];
  for (let t = 1; t <= 3600; t++) states.push(game.step(states[t - 1]!, at.has(t)));
  assert.equal(game.score(states[3600]!), 200);
  const tests = [];
  for (const [i, t] of taps.entries()) {
    if (t > 3480) continue;
    const late = states[t]!.gates >= 22;
    for (const offset of [-2, -1, 1, 2]) {
      const moved = t + offset;
      if (moved < 1 || moved - (taps[i - 1] ?? -100) < 9 || (taps[i + 1] ?? 9999) - moved < 9)
        continue;
      const start = Math.min(t, moved) - 1,
        end = t + 120;
      // Adjust only the first later tap whose +/-3 tick window opens after the
      // 15 tick delay. Match a rehearsed pre-tap altitude using current motion.
      const index = taps.findIndex((k) => k >= Math.max(t, moved) + 19);
      const planned = taps[index] ?? Infinity;
      function fly(correct: boolean) {
        let s = states[start]!,
          replacement = planned;
        for (let u = start + 1; u <= end && !s.crashed; u++) {
          if (correct && u === planned - 3) {
            const prev = index === i + 1 ? moved : taps[index - 1]!;
            const next = taps[index + 1] ?? 9999;
            let y = s.y,
              v = s.vy,
              best = Infinity;
            for (let k = u; k <= planned + 3; k++) {
              const diff = Math.abs(y - states[planned - 1]!.y) + 128 * Math.abs(k - planned);
              if (k - prev >= 9 && next - k >= 9 && diff < best) {
                replacement = k;
                best = diff;
              }
              v = Math.min(HOVER_TERMINAL, v + HOVER_GRAVITY);
              y += v;
            }
          }
          s = game.step(
            s,
            u === moved || u === replacement || (u !== t && u !== planned && at.has(u)),
          );
        }
        return s;
      }
      const frozen = fly(false),
        adjusted = fly(true);
      tests.push({
        late,
        delta: Math.abs(offset),
        immediate: frozen.crashed && frozen.tick <= Math.max(t, moved) + 15,
        held: !frozen.crashed,
        recovered: !adjusted.crashed,
        saved: frozen.crashed && !adjusted.crashed,
        clean: !adjusted.crashed && adjusted.shieldBreaks! <= states[end]!.shieldBreaks!,
      });
    }
  }
  // Diagnosis sees all openings, including future motion. It is a generous
  // post-run bound. A blocked result means no clean route from that position.
  const delays = [15, 18, 21, 24].map((lag) => {
    let considered = 0,
      blocked = 0,
      forcedContact = 0,
      shortest = Infinity;
    for (let i = 22; i < 42; i++) {
      const p = states[0]!.pillars[i]!;
      const reveal = states.findIndex((s) => p.x0 - s.distance < 359.85 * 256);
      const enter = states.findIndex((s) => p.x0 - s.distance < HOVER_DISC_X + s.discR!);
      const start = reveal + 15;
      assert(start > 0 && states[start]!.gates === i);
      shortest = Math.min(shortest, enter - reveal - lag);
      let a = states[start]!;
      for (let j = 15; j < lag; j++) a = game.step(a, false);
      // For an optimistic bound on a *clean* crossing, look only at the
      // geometry. This diagnostic copy never advances in the game.
      const geometry = { ...a, shield: 0, invuln: 0, pickups: [] };
      const prefix = taps.filter((t) => t <= start);
      const branch = states.slice(0, start + 1);
      branch[start] = geometry;
      branch.push({ ...a, crashed: true });
      const path = diagnosis(branch, prefix);
      assert(path === "open" || path === "blocked");
      if (path === "blocked") forcedContact++;
      // Count a forced crash only when protection cannot intervene.
      if (a.shield || a.invuln) continue;
      branch[start] = a;
      const d = diagnosis(branch, prefix);
      if (d !== "blocked" && d !== "open") continue;
      considered++;
      if (d === "blocked") blocked++;
    }
    return { lag, considered, blocked, forcedContact, shortest };
  });
  const groups = [];
  for (const late of [false, true])
    for (const delta of [1, 2]) {
      const a = tests.filter((r) => r.late === late && r.delta === delta);
      groups.push({
        late,
        delta,
        n: a.length,
        held: a.filter((x) => x.held).length,
        recovered: a.filter((x) => x.recovered).length,
        saved: a.filter((x) => x.saved).length,
        immediate: a.filter((x) => x.immediate).length,
        clean: a.filter((x) => x.clean).length,
      });
    }
  console.log(JSON.stringify({ level, seed, current: c.current, delays, groups }));
}
