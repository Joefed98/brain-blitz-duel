/**
 * vertigo-drag-check: Vertigo on vertigoRev 3 (23 Dec 2026; docs/gameplay/games/vertigo.md, docs/arcade-standard/vertigo.md
 * "vertigoRev 3"): drag from anywhere, its deal, and the ball. No browser.
 *
 *  1. The reader (vertigoDrag.ts): the old strip's rate; tap, flick, slow drift, repeat flicks, the second thumb.
 *  2. Rooms deal vertigoRev 3 from its proved deal; pinned, revs 2 and 1 exactly as before.
 *  3. The race's rules are rev 2's: the same log ends in the same state and score on both.
 *  4. The deal: 200 through the server's grade by drag and by tilt, each inside a person's pace, on a sample of every
 *     level (`--full`: every seed dealt), in the sim's one input kind with nothing repaired.
 *  5. The ball (vertigoBall.ts), drawn in 2D and 3D: across the road, where the sim judges it, within 2 px of the sim's box,
 *     and the same outline in both (a round thing seen from one side looks a little wider than its box; the most is printed);
 *     it rolls forward by the road it covers;
 *     squashed at take-off and landing only; its shadow stays on the deck as it hops, none over a gap; nothing jumps at a
 *     split or a rejoin; the sim's state is never written to.
 *
 *   bun scripts/vertigo-drag-check.ts [--full]
 */
import { createCanvas, Path2D as NapiPath2D } from "@napi-rs/canvas";
import {
  BoxGeometry,
  Color,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
} from "three";
import { checkInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  VERTIGO_REV,
  VERTIGO_REV_DEALT,
  VERTIGO_REV_DRAG,
  VERTIGO_REV_RACE,
  VG_RUN_TICKS,
  VG_AIR,
  VG_DART_HW,
  VG_INPUT,
  VG_LEVEL_ORDER,
  VG_RUN,
  VG_U,
  vertigoGameFor,
  vgDeal,
  vgInit,
  vgStep,
  type VgState,
} from "../src/lib/arcade/vertigo";
import {
  VG_BALL,
  vgBallMemory,
  vgBallPose,
  vgNoteBall,
  vgRoad,
} from "../src/lib/arcade/vertigoBall";
import { VgThumbs, vgDragRate, type VgAsked } from "../src/lib/arcade/vertigoDrag";
import { VG_DRAG, VG_TILT_STEP } from "../src/lib/arcade/vertigoSteer";
import { vgCamera, vgLayout, vgPt, vgScenePt, vgStateLayout } from "../src/lib/arcade/vertigoView";
import {
  generateVertigo,
  pinVertigoPreDrag,
  pinVertigoPreRace,
  pinVertigoPreRoll,
} from "../src/lib/duel/arcade.server";
import { replayVertigoRun } from "../src/lib/duel/vertigo";
import { VERTIGO_V2_DEAL } from "../src/lib/duel/vertigoDealV2.server";
import { VERTIGO_V3_DEAL } from "../src/lib/duel/vertigoDealV3.server";
import { applyToThreeCamera } from "../src/lib/three/host";
import { project, type CameraMatrices } from "../src/lib/three/projection";
import { VERTIGO_3D_BOUNDS } from "../src/lib/three/games/vertigo3d.data";
import { vertigoViewOn } from "../src/lib/three/games/vertigo3d";
import { THUMB, vertigoDragProof } from "./vertigo-drag-deal";

(globalThis as { Path2D?: unknown }).Path2D ??= NapiPath2D;
const { BALL_LIGHT, drawVertigo, vgNewView } = await import("../src/lib/arcade/vertigo.renderer");

const FULL = process.argv.includes("--full");
const SAMPLE = 5;
const failures: string[] = [];
let checks = 0;
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}

/* 1. The reader. */
{
  const W = 375;
  const fresh = () => {
    const asked: VgAsked = { a: 0, hop: false, boost: false };
    return { asked, th: new VgThumbs(asked) };
  };
  ok(
    vgDragRate(W) === 2800 / 351 && VG_DRAG.flickPx === 26 && VG_DRAG.flickMs === 150,
    "reader: the strip's own rate, and Joe's flick (26 px in 150 ms)",
  );
  {
    const { asked, th } = fresh();
    th.down(1, 30, 700, 0);
    for (let i = 1; i <= 10; i++) th.move(1, 30 + 10 * i, 700, i * 16, W);
    th.up(1, 170);
    ok(
      Math.abs(asked.a - 100 * vgDragRate(W)) < 1e-9 && !asked.hop && !asked.boost,
      "reader: 100 px across steers at the strip's rate, wherever it lands, and is neither a hop nor a boost",
    );
  }
  {
    const { asked, th } = fresh();
    th.down(1, 200, 100, 0);
    th.up(1, 90);
    ok(asked.hop && asked.a === 0 && !asked.boost, "reader: a tap hops");
    asked.hop = false;
    th.down(1, 200, 100, 1000);
    th.up(1, 1400);
    ok(!asked.hop, "reader: a long press is no tap");
    th.down(1, 200, 100, 2000);
    th.up(1, 2050, true);
    ok(!asked.hop, "reader: a touch the phone takes away is no tap");
  }
  const rise = (px: number, ms: number, steps = 6, dx = 0) => {
    const { asked, th } = fresh();
    th.down(1, 200, 600, 0);
    for (let i = 1; i <= steps; i++)
      th.move(1, 200 + (dx * i) / steps, 600 - (px * i) / steps, (ms * i) / steps, W);
    return { asked, th };
  };
  ok(
    rise(26, 140).asked.boost && !rise(25, 100).asked.boost,
    "reader: 26 px up inside 150 ms boosts, 25 px does not",
  );
  ok(!rise(120, 900, 60).asked.boost, "reader: a thumb drifting 120 px up over 0.9 s never boosts");
  ok(!rise(40, 100, 6, 60).asked.boost, "reader: a slide more across than up steers, no boost");
  {
    const { asked, th } = rise(60, 100);
    asked.boost = false;
    for (let i = 1; i <= 6; i++) th.move(1, 200, 540 - 10 * i, 100 + i * 16, W);
    ok(!asked.boost, "reader: one long flick is one boost");
    th.move(1, 200, 470, 800, W);
    for (let i = 1; i <= 6; i++) th.move(1, 200, 470 - 10 * i, 800 + i * 16, W);
    ok(asked.boost, "reader: after a rest the same thumb flicks again without lifting");
    asked.boost = false;
    th.up(1, 920);
    ok(!asked.hop, "reader: a flick's lift is no tap");
  }
  {
    const { asked, th } = fresh();
    th.down(1, 100, 700, 0);
    th.move(1, 150, 700, 100, W);
    const a = asked.a;
    th.down(2, 300, 300, 120);
    th.up(2, 200);
    ok(asked.hop && asked.a === a, "reader: a second thumb's tap hops while the first steers");
    th.down(3, 300, 300, 300);
    for (let i = 1; i <= 4; i++) th.move(3, 300 + 4 * i, 300 - 10 * i, 300 + i * 16, W);
    ok(asked.boost && asked.a === a, "reader: a second thumb's flick boosts and never steers");
    ok(!th.down(4, 10, 10, 400), "reader: a third touch is not followed");
    th.move(1, 160, 700, 420, W);
    ok(asked.a > a, "reader: the first thumb steers on throughout");
    th.up(1, 500);
    const b = asked.a;
    th.move(3, 326, 260, 520, W);
    ok(asked.a > b, "reader: with the first lifted, the thumb left steers");
    th.clear();
    th.move(3, 380, 260, 540, W);
    ok(
      Math.abs(asked.a - b - 10 * vgDragRate(W)) < 1e-9,
      "reader: cleared, no touch asks for anything",
    );
  }
}

/* 2. Rooms and pins. vertigoRev 4 (the rolling race) is dealt since 31 Dec 2026 (vertigo-roll-check); this section deals the era before it. */
ok(VERTIGO_REV_DEALT > 3 && VERTIGO_REV_DRAG === 3, "stamp: vertigoRev 3 is the drag, and a later one is dealt");
const roll = pinVertigoPreRoll(true);
for (const level of VG_LEVEL_ORDER) {
  const p = generateVertigo(level);
  ok(
    p.vertigoRev === 3 && VERTIGO_V3_DEAL[level].includes(p.seed),
    `rooms: ${level} deals vertigoRev 3 from its proved deal`,
  );
  ok(
    new Set(VERTIGO_V3_DEAL[level]).size === VERTIGO_V3_DEAL[level].length &&
      VERTIGO_V3_DEAL[level].length >= 200,
    `deal: ${level} has 200 or more different courses`,
  );
  ok(
    VERTIGO_V3_DEAL[level].every((s) => VERTIGO_V2_DEAL[level].includes(s)),
    `deal: ${level}'s courses are all ones the race proved`,
  );
}
{
  const was = pinVertigoPreDrag(true);
  const p = generateVertigo("hard");
  ok(
    p.vertigoRev === VERTIGO_REV_RACE && VERTIGO_V2_DEAL.hard.includes(p.seed),
    "rooms: with vertigoPreDrag pinned, vertigoRev 2 is dealt from its own deal",
  );
  pinVertigoPreDrag(was);
  const race = pinVertigoPreRace(true);
  ok(
    generateVertigo("hard").vertigoRev === VERTIGO_REV,
    "rooms: with vertigoPreRace pinned, vertigoRev 1 is dealt",
  );
  pinVertigoPreRace(race);
}
pinVertigoPreRoll(roll);

/* 3 and 4. The deal's proofs, and rev 2's own rules. */
const RUNS: {
  seed: number;
  level: (typeof VG_LEVEL_ORDER)[number];
  events: ArcadeInputEvent[];
  raw: string;
}[] = [];
for (const level of VG_LEVEL_ORDER) {
  const deal = VERTIGO_V3_DEAL[level];
  const seeds = FULL
    ? deal
    : Array.from({ length: SAMPLE }, (_, i) => deal[Math.floor((i * deal.length) / SAMPLE)]!);
  let most = 0;
  let lean = 0;
  for (const seed of seeds) {
    for (const by of ["drag", "tilt"] as const) {
      const p = vertigoDragProof(seed, level, by);
      ok(p.score === 200, `deal: ${level} seed ${seed} scores 200 by ${by} (${p.score})`);
      const log = checkInputEvents(p.events, VG_RUN_TICKS, vertigoGameFor(level, 3).inputRanges!);
      ok(
        log.ok && p.events.every((e) => e.k === VG_INPUT),
        `deal: ${level} seed ${seed}'s ${by} log is the one input kind, nothing in it repaired`,
      );
      for (const e of p.events) {
        if (by === "drag") most = Math.max(most, Math.abs(e.a));
        else lean = Math.max(lean, Math.abs(e.a));
      }
      if (by === "drag" && RUNS.filter((r) => r.level === level).length < 2)
        RUNS.push({ seed, level, events: p.events, raw: p.raw });
    }
  }
  ok(
    most <= Math.ceil(THUMB.px * vgDragRate(THUMB.width)) + 1,
    `deal: at ${level} the thumb never slides faster than ${THUMB.px} px a tick`,
  );
  ok(lean <= VG_TILT_STEP, `deal: at ${level} the tilt never steers past its own full step`);
}
for (const r of RUNS) {
  const a = replayVertigoRun(r.seed, r.raw, 2, r.level);
  const b = replayVertigoRun(r.seed, r.raw, 3, r.level);
  ok(
    JSON.stringify(a) === JSON.stringify(b),
    `rules: ${r.level} seed ${r.seed}: the same log ends the same on vertigoRev 2 and 3`,
  );
}

/* 5. The ball. */
const cu = (n: number) => n / VG_U;
const half = cu(VG_DART_HW);
function fakeProps() {
  const m = new Map();
  for (const [name, b] of Object.entries(VERTIGO_3D_BOUNDS)) {
    const material = new MeshStandardMaterial({ color: new Color("#888888") });
    material.name = name;
    m.set(name, {
      geometry: new BoxGeometry(
        b.max[0]! - b.min[0]!,
        b.max[1]! - b.min[1]!,
        b.max[2]! - b.min[2]!,
      ),
      material,
    });
  }
  return m;
}
/** A 2D canvas that remembers the last outline filled in the ball's light colour. */
function spyCanvas(w: number, h: number) {
  const real = createCanvas(w, h).getContext("2d") as unknown as CanvasRenderingContext2D;
  let path: number[] = [];
  const got = { xs: [] as number[] };
  const ctx = new Proxy(real, {
    get(t, k) {
      const v = Reflect.get(t, k) as unknown;
      if (typeof v !== "function") return v;
      return (...args: unknown[]) => {
        if (k === "beginPath") path = [];
        if (k === "moveTo" || k === "lineTo") path.push(args[0] as number);
        if (k === "fill" && String(t.fillStyle).toUpperCase() === BALL_LIGHT) got.xs = path.slice();
        return (v as (...a: unknown[]) => unknown).apply(t, args);
      };
    },
    set: (t, k, v) => Reflect.set(t, k, v),
  });
  return { ctx, got };
}
{
  ok(VG_BALL.r === half, "ball: its radius is the sim's half width");
  const size = { width: 390, height: 730 };
  let worst2 = 0;
  let worst3 = 0;
  let overhang = 0;
  let measured = 0;
  for (const run of RUNS) {
    const game = vertigoGameFor(run.level, 3);
    const L = vgLayout(vgDeal(run.seed, run.level, 3));
    const scene = new Scene();
    const camera = new PerspectiveCamera();
    const host = {
      renderer: null,
      scene,
      camera,
      lost: false,
      software: false,
      setCamera: (c: CameraMatrices) => applyToThreeCamera(camera, c),
      render: () => undefined,
      dispose: () => undefined,
    };
    let s: VgState = vgInit(run.seed, run.level, 3);
    const view3 = vertigoViewOn(host as never, fakeProps() as never, s);
    const ball = scene.getObjectByName("ball") as Mesh;
    const shadow = scene.getObjectByName("ball-shadow") as Mesh;
    const { ctx, got } = spyCanvas(size.width, size.height);
    const view = vgNewView();
    const m = vgBallMemory();
    let before: { road: number; roll: number; s: number; route: number } | null = null;
    let low = 0;
    let air = 0;
    let landed = -99;
    let written = false;
    const turn = { back: 0, off: 0, jump: 0, tall: 0, flat: [] as string[], lift: 0, over: 0 };
    const log = new Map(run.events.map((e) => [e.t, e]));
    while (!s.ended) {
      s = vgStep(s, log.get(s.tick + 1) ?? null);
      const text = s.tick % 40 === 0 ? JSON.stringify(s) : "";
      vgNoteBall(m, L, s);
      const pose = vgBallPose(L, s, m);
      if (s.phase === VG_RUN && !s.ended) {
        // It rolls forward by the road it covers: the turn is that length over its radius (more while it also slides across).
        const road = vgRoad(L, s, cu(s.s));
        if (before) {
          const step = road - before.road;
          const full = Math.PI * 2 * VG_BALL.panels;
          const by = (((pose.roll - before.roll) % full) + full) % full;
          if (step <= 0) turn.back++;
          if (
            by < step / VG_BALL.r - 1e-6 ||
            by > (Math.hypot(step, cu(200)) / VG_BALL.r) * 1.01 + 1e-6
          )
            turn.off++;
          // The road drawn is the course's own, to 2% (a route's length is fitted to the panels).
          if (Math.abs(step - cu(s.s - before.s)) > 0.12 * cu(s.s - before.s) + 1e-6) turn.jump++;
        }
        before = { road, roll: pose.roll, s: s.s, route: s.route ?? 0 };
        // Squashed only as it takes off and lands, and only ever shorter.
        if (air > 0 && s.air === 0) landed = s.tick;
        const early = s.air > 0 && s.air < VG_BALL.squashTicks + 2;
        const late = s.air === 0 && s.tick - landed < VG_BALL.squashTicks;
        if (pose.squash > 1 || pose.squash < 0.6) turn.tall++;
        if (pose.squash < 1 && !early && !late) turn.flat.push(`${s.tick}`);
        if ((s.air === 2 || s.tick === landed) && pose.squash > 0.8)
          turn.flat.push(`${s.tick} (none)`);
        if (s.air === 2) low++;
        air = s.air;
        // In the air it is that far above the deck, and its shadow is still on it.
        if (
          s.air === Math.floor(VG_AIR / 2) &&
          !(pose.height > 0.7 && pose.shadow !== null ? pose.shadow <= 0 : pose.shadow === null)
        )
          turn.lift++;
        const p = L.course.pieces[s.pi]!;
        if (p.kind === 4 && pose.shadow !== null) turn.over++;
      } else before = null;
      if (s.tick % 40 === 0) {
        drawVertigo(ctx, s, size, view);
        view3.draw(s, size, 1, 0);
        scene.updateMatrixWorld(true);
        written ||= JSON.stringify(s) !== text;
        if (s.phase === VG_RUN && !s.ended) {
          const cam = vgCamera(L, s, size.width, size.height);
          const LS = vgStateLayout(L, s);
          // The sim's half width round its place, facing the camera: its two sides on screen, whichever way the road and the camera lean.
          const lift = pose.height + VG_BALL.r * pose.squash;
          const o = vgScenePt(LS, cu(s.s), cu(s.u), lift);
          const ring = Array.from({ length: 72 }, (_, i) => {
            const [c, n] = [
              half * Math.cos((i * Math.PI) / 36),
              half * Math.sin((i * Math.PI) / 36),
            ];
            return project(
              cam,
              [0, 1, 2].map((k) => o[k]! + c * cam.view[4 * k]! + n * cam.view[4 * k + 1]!) as [
                number,
                number,
                number,
              ],
            ).x;
          });
          const box = [Math.min(...ring), Math.max(...ring)];
          // And straight across the road, where the sim judges it.
          const e = vgScenePt(LS, cu(s.s), cu(s.u) + 1, lift);
          const across = new Vector3(e[0] - o[0], e[1] - o[1], e[2] - o[2]).normalize();
          const c = project(
            cam,
            new Vector3().applyMatrix4(ball.matrixWorld).toArray() as [number, number, number],
          ).x;
          let lo = Infinity;
          let hi = -Infinity;
          let wide = 0;
          const pos = ball.geometry.getAttribute("position");
          for (let k = 0; k < pos.count; k++) {
            const v = new Vector3(pos.getX(k), pos.getY(k), pos.getZ(k)).applyMatrix4(
              ball.matrixWorld,
            );
            const x = project(cam, v.toArray() as [number, number, number]).x;
            wide = Math.max(wide, Math.abs(v.sub(new Vector3(...o)).dot(across)));
            lo = Math.min(lo, x);
            hi = Math.max(hi, x);
          }
          worst2 = Math.max(
            worst2,
            Math.abs(Math.min(...got.xs) - lo),
            Math.abs(Math.max(...got.xs) - hi),
          );
          overhang = Math.max(overhang, box[0]! - lo, hi - box[1]!);
          worst3 = Math.max(
            worst3,
            (Math.abs(wide - half) / half) * (box[1]! - box[0]!) * 0.5,
            Math.abs(c - project(cam, o).x),
          );
          if (shadow.visible !== (pose.shadow !== null)) turn.over++;
          measured++;
        }
      }
    }
    const at = `${run.level} seed ${run.seed}`;
    ok(
      !turn.back && !turn.off,
      `ball: ${at}: it rolls forward every tick by the road it covers (${turn.back} back, ${turn.off} off the rate)`,
    );
    ok(!turn.jump, `ball: ${at}: its roll never jumps, splits and rejoins included (${turn.jump})`);
    ok(
      low > 0 && !turn.tall && !turn.flat.length,
      `ball: ${at}: squashed as it takes off and lands, and only then (${turn.flat.slice(0, 4).join(", ")})`,
    );
    ok(
      !turn.lift && !turn.over,
      `ball: ${at}: its shadow stays on the deck as it hops, none over a gap (${turn.lift}, ${turn.over})`,
    );
    ok(!written, `ball: ${at}: drawing writes nothing to the sim's state`);
    ok(game.score(s) === 200, `ball: ${at}: the run drawn is the proved 200`);
    view3.dispose();
  }
  ok(
    measured > 100 && worst2 <= 2 && worst3 <= 2,
    `ball: across the road within 2 px of the sim's box, the same outline in 2D and 3D (${measured} frames, worst ${worst3.toFixed(2)} and ${worst2.toFixed(2)} px)`,
  );
  console.log(
    `the ball's outline looks at most ${overhang.toFixed(1)} px wider than the sim's box on one side (perspective), across the road ${worst3.toFixed(2)} px, 2D against 3D ${worst2.toFixed(2)} px`,
  );
  // Still, with reduced motion: the same place, never squashed.
  const s = { ...vgInit(1, "normal", 3), phase: VG_RUN, air: 1, s: 20000 };
  const L = vgLayout(vgDeal(1, "normal", 3));
  ok(
    vgBallPose(L, s, null, true).squash === 1 && vgBallPose(L, s, null).squash < 1,
    "ball: no squash with reduced motion",
  );
  ok(
    Math.abs(vgBallPose(L, vgInit(1, "normal", 3), null).centre[2] - vgPt(L, 0, 0)[2] - VG_BALL.r) <
      0.2,
    "ball: at rest it sits on the deck",
  );
}

if (failures.length) {
  for (const f of failures.slice(0, 25)) console.log(`FAIL ${f}`);
  console.log(`FAIL vertigo-drag-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS vertigo-drag-check: ${checks} checks${FULL ? " (every course dealt)" : ""}`);
