/**
 * vertigo-roll-check: Vertigo on vertigoRev 4, the rolling race (31 Dec 2026; docs/build-dec-2026/races-final-dec31.md,
 * docs/arcade-standard/vertigo.md "vertigoRev 4"). No browser.
 *
 *  1. The thumbs (vertigoRollThumbs.ts), the tilt and what the sim is sent.
 *  2. Rooms dealt vertigoRev 4 (since 2 Jan 2027 under the pin vertigoPreLevels; vertigo-levels-check has what is dealt now) on its 90 second clock from its proved deal; pinned, revs 3, 2 and 1 as before; and 144 rounds recorded
 *     on them before this race grade exactly as they did.
 *  3. The deal: every course dealt scores exactly 200 through the server's grade of the dealt puzzle, and no two courses are alike.
 *  4. The sim: whole numbers only, one input kind, the same state from the same log, a fall's cost, the score short of the gate.
 *  5. The ball: a kerb shot always gains; sharp corners after a jump are made at racing speed on back spin and on nothing else;
 *     over the edge and back the same push goes on taking it the same way round.
 *  6. The picture: the ball drawn within 2 px of the sim's, the camera without a jump, the other roads out of the way, the sim's
 *     state never written to.
 *
 *   bun scripts/vertigo-roll-check.ts [--full]   (section 5's corners and section 6 on more courses)
 */
import { inputRange } from "../src/lib/arcade/engine";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { vertigoKept } from "./vertigo-pre-roll-record";
import { sharpCorners } from "./vertigo-roll-sharp";
import { VERTIGO_REV_DEALT, VG_LEVEL_ORDER, type VgLevel } from "../src/lib/arcade/vertigo";
import {
  vertigoRollGameFor, VERTIGO_REV_ROLL, VR_BACK, VR_GAP, VR_HOLD, VR_INPUT, VR_RUN_TICKS, VR_SLAB, VR_U, vrCourseOf, vrInit, vrRoll, vrScore, vrStdParts, vrStep, vrUnder, type VrState,
} from "../src/lib/arcade/vertigoRoll";
import { vrCourse, VR_PAR_SPAN } from "../src/lib/arcade/vertigoRollCourse";
import { VR_STILL } from "../src/lib/arcade/vertigoRollStill.data";
import { vrAsked, VrThumbs, vrPush, vrTake, VR_THUMB } from "../src/lib/arcade/vertigoRollThumbs";
import { vrFrame, vrNewView, VR_R, vrSeam, vrShown } from "../src/lib/arcade/vertigoRollView";
import { vgTiltPush, VG_TILT_DEAD_DEG, VG_TILT_PUSH_DEG } from "../src/lib/arcade/vertigoSteer";
import { generateVertigo, pinVertigoPreDrag, pinVertigoPreRace, pinVertigoPreRoll } from "../src/lib/duel/arcade.server";
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { setDealPin } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { replayVertigoRollRun } from "../src/lib/duel/vertigo";
import { VERTIGO_V4_DEAL } from "../src/lib/duel/vertigoDealV4.server";
import { cameraMatrices } from "../src/lib/three/projection";
import { vertigoRollProof, vertigoRollProofs } from "./vertigo-roll-line";

const FULL = process.argv.includes("--full");
const failures: string[] = [];
let checks = 0;
const ok = (cond: boolean, label: string): void => {
  checks++;
  if (!cond) failures.push(label);
};
const uu = (n: number) => n / VR_U;

/* 1. The thumbs. */
{
  const fresh = () => { const asked = vrAsked(); return { asked, th: new VrThumbs(asked) }; };
  {
    const { asked, th } = fresh();
    th.down(1, 200, 400, 0);
    ok(asked.push === 0 && !asked.hop, "thumbs: one resting asks for nothing");
    th.move(1, 200 + VR_THUMB.full, 400, 100);
    ok(asked.push === 100, "thumbs: slid the whole way right, the whole push");
    th.move(1, 330, 400, 200);
    th.move(1, 330 - VR_THUMB.full, 400, 300);
    ok(asked.push === 0, "thumbs: slid past the whole push, it lets go as soon as it comes back");
    th.move(1, 200, 400, 400);
    ok(asked.push < 0, "thumbs: and pushes the other way");
    th.up(1, 500);
    ok(asked.push === 0 && !asked.hop, "thumbs: lifted, no push; a slide is no tap");
  }
  {
    const { asked, th } = fresh();
    th.down(1, 200, 400, 0);
    th.up(1, 90);
    ok(asked.hop, "thumbs: a lone tap hops");
    asked.hop = false;
    th.down(1, 200, 400, 200);
    th.move(1, 230, 400, 300);
    const push = asked.push;
    th.down(2, 300, 420, 400);
    ok(asked.hop && push > 0 && asked.push === push, "thumbs: a second thumb hops as it lands, the push kept");
    asked.hop = false;
    th.tick(true);
    th.move(2, 300, 460, 440);
    ok(asked.spin === 2, "thumbs: and swiped down makes it back spin");
    th.up(2, 480);
    ok(!asked.hop && asked.push === push, "thumbs: lifting it changes nothing");
  }
  for (const [dx, dy, spin, name] of [[0, -40, 1, "up: forward"], [0, 40, 2, "down: back"], [-40, 0, 3, "left"], [40, 0, 4, "right"]] as const) {
    const { asked, th } = fresh();
    th.down(1, 200, 400, 0);
    th.move(1, 220, 400, 50);
    const push = asked.push;
    th.tick(true);
    for (let i = 1; i <= 4; i++) th.move(1, 220 + (dx * i) / 4, 400 + (dy * i) / 4, 60 + i * 16);
    ok(asked.spin === spin, `thumbs: the steering thumb swiped in the air, ${name}`);
    ok(Math.abs(asked.push - push) <= 40 && asked.push >= 0 === push >= 0, `thumbs: and the swipe is hardly a push (${name})`);
    th.move(1, 220 + dx * 1.6, 400 + dy * 1.6, 200);
    const held = asked.push;
    th.move(1, 220 + dx * 2, 400 + dy * 2, 260);
    ok(asked.push === held, `thumbs: nothing more of it steers (${name})`);
    th.tick(false);
    ok(asked.push === 0, `thumbs: landed, the push starts afresh (${name})`);
  }
  {
    const { asked, th } = fresh();
    th.down(1, 200, 400, 0);
    for (let i = 1; i <= 6; i++) th.move(1, 200, 400 + i * 10, i * 16);
    ok(asked.spin === 0, "thumbs: a swipe on the ground is no spin");
    th.tick(true);
    for (let i = 1; i <= 6; i++) th.move(1, 200 + i * 6, 460, 200 + i * 60);
    ok(asked.spin === 0 && asked.push > 0, "thumbs: a slow slide in the air steers");
  }
  {
    // What the sim is sent: only what is new, one push, one hop, one spin; a spin asked a moment too soon waits for the air.
    const asked = vrAsked(), sent = { push: 0 }, ground = { air: 0, spin: 0, phase: 1 }, air = { air: 1, spin: 0, phase: 1 };
    ok(vrTake(asked, sent, ground) === null, "sent: nothing asked, nothing sent");
    asked.push = 40;
    ok(JSON.stringify(vrTake(asked, sent, ground)) === '{"a":40,"b":0,"c":0}' && vrTake(asked, sent, ground) === null, "sent: a push once");
    asked.spin = 2;
    asked.keep = VR_THUMB.early;
    ok(vrTake(asked, sent, ground) === null && vrTake(asked, sent, air)?.c === 2 && vrTake(asked, sent, air) === null, "sent: a spin asked just before the hop is given in the air, once");
    asked.spin = 1;
    asked.keep = VR_THUMB.early;
    for (let i = 0; i < 20; i++) vrTake(asked, sent, ground);
    ok(vrTake(asked, sent, air) === null, "sent: one asked long before is dropped");
  }
  ok(vrPush(VR_THUMB.dead) === 0 && vrPush(-500) === -100 && vrPush(500) === 100, "thumbs: a rest is no push, the most is 100");
  ok(vgTiltPush(VG_TILT_DEAD_DEG) === 0 && vgTiltPush(-VG_TILT_PUSH_DEG) === -100 && vgTiltPush(60) === 100 && vgTiltPush(Number.NaN) === 0, "tilt: level is no push, the most is 100");
}

/* 2. Rooms and pins. */
setDealPin("vertigoPreLevels", true); // This check keeps vertigoRev 4, dealt under its pin (2 Jan 2027, routine consequence of vertigoRev 5).
ok(VERTIGO_REV_DEALT === 5 && VERTIGO_REV_ROLL === 4, "stamp: rooms deal vertigoRev 5, the same race; pinned, vertigoRev 4"); // Changed 2 Jan 2027 (routine consequence of vertigoRev 5); before: VERTIGO_REV_DEALT === 4
for (const level of VG_LEVEL_ORDER) {
  const p = generateVertigo(level);
  ok(p.vertigoRev === 4 && p.timeLimitMs === 93_000 && VERTIGO_V4_DEAL[level].includes(p.seed), `rooms: ${level} deals vertigoRev 4 from its proved deal`);
  ok(new Set(VERTIGO_V4_DEAL[level]).size === VERTIGO_V4_DEAL[level].length && VERTIGO_V4_DEAL[level].length >= 100, `deal: ${level} has 100 or more different courses`);
}
for (const [pin, rev] of [[pinVertigoPreRoll, 3], [pinVertigoPreDrag, 2], [pinVertigoPreRace, 1]] as const) {
  const was = pin(true);
  const p = generateVertigo("normal");
  pin(was);
  ok(p.vertigoRev === rev && p.timeLimitMs === undefined && puzzleTimeLimitMs(p) === 48_000, `rooms: pinned, vertigoRev ${rev} as before, on its own clock`);
}

{
  // Rounds on the older stamps, recorded on the code before this race: the score, the verdict and every stored detail as they were.
  const { runs } = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/vertigo-pre-roll-legacy.json.gz", import.meta.url))).toString()) as { runs: { puzzle: PuzzleData & { vertigoRev?: number }; answer: string; graded: string }[] };
  for (const rev of [1, 2, 3]) {
    const mine = runs.filter((r) => r.puzzle.vertigoRev === rev), same = mine.filter((r) => JSON.stringify(vertigoKept(gradeAnswer(r.puzzle, r.answer, 0))) === r.graded).length;
    ok(mine.length === 48 && same === 48, `older rounds: ${same} of 48 recorded on vertigoRev ${rev} grade exactly as before`);
  }
}

/* 3. Every course dealt. */
const proofs = vertigoRollProofs();
for (const level of VG_LEVEL_ORDER) {
  let short = 0;
  const shapes = new Map<string, number>();
  VERTIGO_V4_DEAL[level].forEach((seed, i) => {
    const puzzle = { type: "vertigo", seed, vertigoRev: 4, timeLimitMs: 93_000, ...(level === "normal" ? {} : { level }) } as PuzzleData;
    if (gradeAnswer(puzzle, proofs[level][i]!, 93_000 - 70_000, 93_000).score !== 200) short++;
    // A course by its corners in order (the way each turns, and where), its mirror the same as itself.
    const c = vrCourse(seed, level), flip = Math.sign(c.pieces.find((p) => p.k)?.k ?? 1);
    const shape = `${flip * (seed / VR_PAR_SPAN & 1 ? -1 : 1) || 1}|${c.sections.map((q) => q.kind).join()}|${c.pieces.map((p) => `${Math.round((p.k * flip) / 400)}:${Math.round(uu(p.len))}`).join()}`;
    shapes.set(shape, (shapes.get(shape) ?? 0) + 1);
  });
  ok(proofs[level].length === VERTIGO_V4_DEAL[level].length && short === 0, `deal: every ${level} course scores 200 through the server's grade (${short} short)`);
  const draws = new Set(VERTIGO_V4_DEAL[level].map((s) => Math.floor(s / VR_PAR_SPAN)));
  ok(draws.size === VERTIGO_V4_DEAL[level].length, `deal: ${level} never deals one course twice`);
  ok([...shapes.values()].every((n) => n <= 2), `deal: no two ${level} courses are alike but for a mirror`);
}

/* 4. The sim. */
{
  const level: VgLevel = "hard", seed = VERTIGO_V4_DEAL[level][3]!, { events, raw } = vertigoRollProof(seed, level), by = new Map(events.map((e) => [e.t, e]));
  let s = vrInit(seed, level), whole = true;
  while (!s.ended) {
    s = vrStep(s, by.get(s.tick + 1) ?? null);
    if (!Object.values(s).every((v) => Number.isSafeInteger(v))) whole = false;
  }
  ok(whole, "sim: the state holds whole numbers only, on every tick of a run");
  const back = replayVertigoRollRun(seed, raw, level);
  ok(JSON.stringify(back.state) === JSON.stringify(s) && !back.flagged, "sim: the same log gives the same state on the server");
  ok(vertigoRollGameFor(level).inputRanges!.length === 1 && JSON.stringify(vertigoRollGameFor(level).inputRanges![0]) === JSON.stringify(inputRange(VR_INPUT, [-100, 100], [0, 1], [0, 4])), "sim: one input kind: a push, a hop, a spin");
  // The same run with nobody there from half way: no gate, and never 150.
  let q = vrInit(seed, level);
  while (!q.ended) q = vrStep(q, q.tick < 2200 ? by.get(q.tick + 1) ?? null : null);
  const parts = vrStdParts(q);
  ok(q.ended !== 1 && q.tick === VR_RUN_TICKS && vrScore(q) < 150 && parts[0]!.points > 0 && parts[1]!.points === 0, "score: short of the gate it is distance alone, under 150");
  // A race is never rolled home by falling: off the end of the road with no hop, the ball is back on the near side of the gap with
  // a run at it; hopped for and short of it, on the far side.
  let near = 0, far = 0, astray = 0, home = 0;
  for (const lv of VG_LEVEL_ORDER)
    VERTIGO_V4_DEAL[lv].slice(0, FULL ? 40 : 8).forEach((z, i) => {
      const line = new Map(vertigoRollProof(z, lv).events.map((e) => [e.t, e])), c = vrCourse(z, lv);
      for (const until of [0, 1200, 2200]) {
        let r = vrInit(z, lv);
        while (!r.ended) {
          const was = r;
          // Then nobody there, or a hop at every other gap's edge.
          const p = c.pieces[r.pi]!, edge = until === 0 && i % 2 === 1 && !r.air && c.pieces[p.nx[0]?.to ?? 0]!.kind === VR_GAP && p.len - r.at < VR_U / 2 && r.falls % 2 === 1;
          r = vrStep(r, r.tick < until ? line.get(r.tick + 1) ?? null : edge ? { t: r.tick + 1, k: VR_INPUT, a: 0, b: 1, c: 0, d: 0 } : null);
          if (r.falls === was.falls || c.pieces[r.fp]!.kind !== VR_GAP) continue;
          const back = c.pieces[r.pi]!.nx.some((n) => n.to === r.fp), on = c.pieces[r.fp]!.nx.some((n) => n.to === r.pi);
          if (!(was.own ? on : back)) astray++;
          else if (was.own) far++;
          else near++;
        }
        if (r.ended === 1) home++;
      }
    });
  ok(near > 100 && far > 10 && astray === 0, `falls: rolled off a gap, back on its near side (${near}); hopped and short of it, on its far side (${far})`);
  ok(home === 0, "falls: a ball let go from the start, or part way, is never home on the clock");
  ok(vrScore(s) === 200 && vrStdParts(s).map((p) => p.points).join() === "150,50", "score: the target time is 150 and 50");
  // Nobody touching it scores nothing.
  let z = vrInit(seed, level);
  while (!z.ended) z = vrStep(z, null);
  ok(vrScore(z) === 0, "score: an untouched run is 0");
}
{
  // Falls: over the open side again and again. All the speed goes, and the hold grows from half a second to one and a half.
  const holds: number[] = [];
  let stopped = true;
  for (const level of VG_LEVEL_ORDER) {
    let s = vrInit(VERTIGO_V4_DEAL[level][0]!, level);
    while (!s.ended && s.falls < 7) {
      const was = s.falls;
      s = vrStep(s, { t: s.tick + 1, k: VR_INPUT, a: Math.floor(s.tick / 40) % 2 ? 100 : -100, b: s.tick % 50 === 0 ? 1 : 0, c: 0, d: 0 });
      if (s.falls > was) {
        holds.push(s.falls * 1000 + s.hold);
        if (s.v !== 0) stopped = false;
      }
    }
  }
  ok(holds.length >= 6 && holds.every((h) => h % 1000 === VR_HOLD[Math.min(VR_HOLD.length, Math.floor(h / 1000)) - 1]), "falls: held half a second, growing to one and a half");
  ok(VR_HOLD[0] === 30 && VR_HOLD[VR_HOLD.length - 1] === 90 && stopped, "falls: all the speed is lost");
}

/* 5. The ball. */
{
  let shots = 0, least = Infinity, most = Infinity, turned = 0, trips = 0;
  for (const level of VG_LEVEL_ORDER)
    for (const seed of VERTIGO_V4_DEAL[level].slice(0, FULL ? 40 : 12)) {
      const by = new Map(vertigoRollProof(seed, level).events.map((e) => [e.t, e]));
      let s = vrInit(seed, level), side = 0;
      while (!s.ended) {
        const was = s;
        s = vrStep(s, by.get(s.tick + 1) ?? null);
        if (s.shots > was.shots) {
          shots++;
          least = Math.min(least, uu(s.evN) * 60);
          if (uu(was.v) * 60 < 5) most = Math.min(most, uu(s.evN) * 60);
        }
        if (s.unders > was.unders) trips++;
        // Going round the edge the way across is one unbroken measure: never a step, never a change of sign.
        if (was.phase === 1 && s.phase === 1 && s.pi === was.pi && Math.abs(uu(s.u - was.u)) > 0.2) turned++;
        side = s.u;
      }
      void side;
    }
  ok(shots > 200 && least >= 0 && most > 0.4, `kerbs: none of ${shots} kerb shots costs speed, and under 5 units a second each gives 0.4 of a unit or more (the least ${most.toFixed(2)})`);
  ok(trips > 10 && turned === 0, `edge: ${trips} trips underneath, the way across unbroken all the way round`);
}
{
  // The push over the edge: held right, the ball goes right off the top, round, and on across the underside the same way.
  const level: VgLevel = "normal", c = vrCourse(VERTIGO_V4_DEAL[level][0]!, level), pi = c.pieces.findIndex((p) => p.kind === VR_SLAB && p.len > 6 * VR_U);
  for (const e of [-1, 1]) {
    const s = vrInit(VERTIGO_V4_DEAL[level][0]!, level);
    Object.assign(s, { tick: 100, phase: 1, pi, at: (c.pieces[pi]!.walls ?? []).reduce((n, w) => Math.max(n, w.at), 0) + VR_U, u: 0, v: Math.round((6.4 * VR_U) / 60), st: 100 * e });
    let last = 0, one = true, under = false;
    for (let i = 0; i < 200 && s.phase === 1 && s.pi === pi && !under; i++) {
      vrRoll(c, s, 0, 0);
      if ((s.u - last) * e < 0) one = false;
      last = s.u;
      under = vrUnder(s.u, c.pieces[pi]!.hw);
    }
    ok(one && under && s.falls === 0, `edge: one push held ${e > 0 ? "right" : "left"} takes the ball over the edge and under, always the same way`);
  }
}
{
// The sharp corners after a jump (one way, then straight back), at the speeds the race brings (vertigo-roll-sharp.ts).
  let corners = 0, back = 0, other = 0;
  for (const level of VG_LEVEL_ORDER)
    for (const seed of VERTIGO_V4_DEAL[level].slice(0, FULL ? 8 : 2)) {
      const n = sharpCorners(seed, level, FULL ? 9 : 2);
      corners += n.corners; back += n.back; other += n.other;
    }
  ok(corners >= 40 && back === corners && other === 0, `back spin: of ${corners} runs into a sharp corner at racing speed ${back} can be made on it, ${other} by any other move`);
}

/* 6. The picture. */
{
  const W = 390, H = 730;
  let far = 0, jump = 0, held = 0, turn = 0, wrote = false, seen = 1, roads = 0;
  for (const level of VG_LEVEL_ORDER)
    for (const seed of VERTIGO_V4_DEAL[level].slice(0, FULL ? 12 : 3)) {
      const by = new Map(vertigoRollProof(seed, level).events.map((e) => [e.t, e])), m = vrNewView();
      let s = vrInit(seed, level), eye: readonly number[] | null = null, v: number[] | null = null, yaw = 0;
      while (!s.ended) {
        s = vrStep(s, by.get(s.tick + 1) ?? null);
        const was = JSON.stringify(s), f = vrFrame(s, m, W / H);
        if (JSON.stringify(s) !== was) wrote = true;
        const { eye: e, target: t } = f.cam, y = Math.atan2(t[0] - e[0], -(t[2] - e[2]));
        if (eye) {
          const d = y - yaw;
          turn = Math.max(turn, Math.abs(d - 2 * Math.PI * Math.round(d / (2 * Math.PI))) * 60 * 57.3);
          const now = [e[0] - eye[0]!, e[1] - eye[1]!, e[2] - eye[2]!];
          const kick = v ? Math.hypot(now[0]! - v[0]!, now[1]! - v[1]!, now[2]! - v[2]!) * 60 : 0;
          if (s.phase === 1) jump = Math.max(jump, kick);
          else held = Math.max(held, kick);
          v = now;
        }
        eye = [...e];
        yaw = y;
        if (s.phase !== 1) continue;
        // Where the ball touches the road, as drawn, against the sim's own place for it, on the screen (it gives a little as it lands).
        const touch = VR_R * (f.pose.squash - 1);
        const M = cameraMatrices({ ...f.cam, near: 0.05, far: 400 }, W, H);
        const on = (p: readonly number[]) => {
          const by4 = (a: ArrayLike<number>, q: number[]) => [0, 1, 2, 3].map((i) => a[i]! * q[0]! + a[4 + i]! * q[1]! + a[8 + i]! * q[2]! + a[12 + i]! * q[3]!);
          const q = by4(M.proj, by4(M.view, [p[0]!, p[1]!, p[2]!, 1]));
          return [((q[0]! / q[3]! + 1) * W) / 2, ((1 - q[1]! / q[3]!) * H) / 2] as const;
        };
        const a = on([f.pose.centre[0], f.pose.centre[2] - touch, -f.pose.centre[1]]), b = on([f.body.p[0], f.body.p[2], -f.body.p[1]]);
        far = Math.max(far, Math.hypot(a[0] - b[0], a[1] - b[1]));
        // Once down one of two or three roads the others are out of the way.
        const c = vrCourseOf(s), p = c.pieces[s.pi]!;
        if (p.way > 0) {
          // From four units down the road until five before the roads meet again.
          const mine = c.pieces.flatMap((q, i) => (q.sec === p.sec && q.way === p.way ? [i] : [])), before = mine.filter((i) => i < s.pi).reduce((n, i) => n + uu(c.pieces[i]!.len), uu(s.at)), after = mine.filter((i) => i >= s.pi).reduce((n, i) => n + uu(c.pieces[i]!.len), -uu(s.at));
          if (before > 4 && after > 5) c.pieces.forEach((q, i) => { if (q.sec === p.sec && q.way > 0 && q.way !== p.way) { seen = Math.min(seen, 1 - vrShown(c, s, i)); roads++; } });
        }
      }
    }
  ok(!wrote, "picture: drawing never writes to the sim's state");
  ok(far <= 2, `picture: the ball is drawn within 2 px of the sim's (${far.toFixed(2)} px at most)`);
  ok(turn < 130, `camera: never turns faster than 130 degrees a second (${turn.toFixed(0)})`);
  ok(jump < 7 && held < 20, `camera: its pace never changes by more than 7 units a second from one tick to the next in play, 20 as the ball falls (${jump.toFixed(2)}, ${held.toFixed(2)}), so it never cuts`);
  let seam = 0;
  for (const level of VG_LEVEL_ORDER) for (const seed of VERTIGO_V4_DEAL[level]) seam = Math.max(seam, vrSeam(vrCourse(seed, level)));
  ok(seam < 0.01, `roads: every road of every dealt course meets the next (${seam.toFixed(4)} units at most)`);
  ok(roads > 1000 && seen === 1, `levels: on one road the others are gone altogether (${(seen * 100).toFixed(0)}% at the least)`);
}
ok(VERTIGO_V4_DEAL.normal.includes(VR_STILL.seed) && VR_STILL.events.every((e, i) => { const q = vertigoRollProof(VR_STILL.seed, "normal").events[i]!; return q.t === e[0] && q.a === e[1] && q.b === e[2] && q.c === e[3]; }), "intro: its picture is a dealt course's own proved run");

if (failures.length) {
  console.log(`FAIL vertigo-roll-check: ${failures.length} of ${checks}`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`PASS vertigo-roll-check: ${checks} checks`);
