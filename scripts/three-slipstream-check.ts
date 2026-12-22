/**
 * three-slipstream-check (Dec 2026; no browser): Slipstream's 3D view (src/lib/three/games/slipstream3d.ts) against
 * the rules.
 *
 *  1. Projection: the engine's own projection (projection.ts `project`, what the HUD's words use) lands where three.js
 *     puts the same point through the same camera, to 1e-6 px.
 *  2. The sim's bounds as drawn (CLAUDE.md rule 3), through the 3D chase camera, on real runs of dealt races (6 Normal
 *     deals and 3 at each other level, ridden by the oracle's plans through the live sim), every 45 ticks, on a 375 × 692
 *     and a 390 × 720 world:
 *      - every slipstream wedge drawn is the sim's slipstream: from the rival back exactly lv.draftGap, across his
 *        lane's band split at the sim's lane line (lat 128), each drawn row within 2 px of the bound's edge at the same
 *        place, its two ends on the bound's ends; and the bound is the sim's (slipstreamDraftOf says yes at its back
 *        end and no a step behind it, in his lane, and no in the other lane);
 *      - the swoop's chevrons span exactly the dive window round each bend's exit: their bright band's ends are where
 *        slipstreamExitGap reaches lv.swoopPerfect and their dim bands' outer ends where it reaches lv.swoopGood, at
 *        every level, the drawn ends within 2 px of those places through the chase camera on the approach;
 *      - the cover ring sits on the boards behind the attacker's wheel (SS3D.ringBack), in his lane, whenever
 *        slipstreamOpenAttack is open, its centre within 2 px of that place on screen.
 *  3. Joe's rule: in play Captain Joulz (his whole drawn bike and body, every vertex) is 8–10 % of the screen's width at
 *     every sampled state of those runs, at both sizes; the min and max are printed.
 *  4. Observe only (rule 1): the view draws every 3rd state of each run (and its finish for 4 s) over a host with no
 *     renderer; every state is the same before and after each draw, and the server's replay of the run's log scores
 *     and ends as the live run did.
 *  5. The props: the .glb's bike parts have the bounds the run-time shapes they stand in for have.
 *  6. The switch: Slipstream has a view in THREE_VIEWS, and three.js is imported by none of the light modules.
 *
 *   bun scripts/three-slipstream-check.ts
 */
import { readFileSync } from "node:fs";
import { Mesh, PerspectiveCamera, Scene, Vector3, type Object3D } from "three";
import { rivalAt, slipstreamChecksum, slipstreamDraftOf, slipstreamExitGap, slipstreamGameFor, SLIPSTREAM_LEVELS, SS_DIST, SS_M, type SlipstreamState } from "../src/lib/arcade/slipstream";
import { slipstreamOpenAttack } from "../src/lib/arcade/slipstreamHud.renderer";
import { trackE } from "../src/lib/arcade/slipstreamView";
import { SLIPSTREAM_DEALS } from "../src/lib/duel/slipstreamDeal.server";
import type { Level } from "../src/lib/levels/levels";
import { THREE_VIEWS } from "../src/lib/three/gate";
import { applyToThreeCamera, type ThreeHost } from "../src/lib/three/host";
import { cameraMatrices, project, type CameraMatrices } from "../src/lib/three/projection";
import { slipstreamViewFor, type SlipstreamViewProbe } from "../src/lib/three/games/slipstream3d";
import { SLIPSTREAM_3D_BOUNDS } from "../src/lib/three/games/slipstream3d.data";
import { SS3D, SS3D_EXITS, ss3dChevronBands, ss3dDraftBound, ss3dFrame, ss3dP, ss3dPlayPose } from "../src/lib/three/games/slipstream3dLayout";
import { chevrons, SS3D_CHEVRON_UP, SS3D_DRAFT_UP } from "../src/lib/three/games/slipstream3dWorld";
import { ORACLE_PLANS, slipstreamEncodeAndReplay, slipstreamRideEvents } from "./slipstream-oracle";

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.log(`FAIL ${msg}`);
};
const pass = (msg: string) => console.log(`PASS ${msg}`);
const SIZES = [
  { width: 375, height: Math.round((375 * 720) / 390) },
  { width: 390, height: 720 },
] as const;
const TOL = 2;
const LEVELS: readonly Level[] = ["easy", "normal", "hard", "expert"];

const fakeHost = (): ThreeHost => {
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  return {
    renderer: null as never,
    scene,
    camera,
    lost: false,
    software: true,
    setCamera: (c) => applyToThreeCamera(camera, c),
    render: () => undefined,
    dispose: () => undefined,
  };
};
const onScreen = (q: { x: number; y: number; depth: number }, w: number, h: number) => q.depth > -1 && q.depth < 1 && q.x >= -w && q.x <= 2 * w && q.y >= -h && q.y <= 2 * h;

// ------------------------------------------------------------------------------------------------- 1. projection
{
  const cam = new PerspectiveCamera();
  let worst = 0;
  for (const size of SIZES)
    for (const [s, e] of [[10, 1.5], [90, 3.3], [160, 6.1]] as const) {
      const c = cameraMatrices(ss3dPlayPose(s, e, { swoop: 0, sprint: 0 }, size.width / size.height), size.width, size.height);
      applyToThreeCamera(cam, c);
      for (let i = 0; i < 40; i++) {
        const p = ss3dP(s + 2 + i * 0.9, (i % 7) * 0.9, (i % 5) * 0.6);
        const a = project(c, p);
        const v = new Vector3(...p).project(cam);
        worst = Math.max(worst, Math.abs(a.x - ((v.x + 1) / 2) * size.width), Math.abs(a.y - ((1 - v.y) / 2) * size.height));
      }
    }
  if (worst < 1e-6) pass(`projection: the engine's project() matches three.js's camera (worst ${worst.toExponential(1)} px)`);
  else fail(`projection: the engine's project() is ${worst} px from three.js's`);
}

// ------------------------------------------------------------------------------------------------- runs
interface Run {
  level: Level;
  /** 1, or 2 on the last run at each level (22 Dec 2026). */
  rev: number;
  seed: number;
  states: SlipstreamState[];
  final: SlipstreamState;
  events: ReturnType<typeof slipstreamRideEvents>["events"];
}
const plans = [ORACLE_PLANS[0]!, ORACLE_PLANS[200]!, ORACLE_PLANS[500]!].map((p, i) => ({ ...p, swoop: 1, cover: i === 2 ? 0 : 1 }));
const runs: Run[] = [];
for (const level of LEVELS) {
  // slipstreamRev 1's runs as before, then one more deal on slipstreamRev 2 (the same race and view).
  const old = level === "normal" ? 6 : 3;
  const seeds = SLIPSTREAM_DEALS[level].slice(0, old + 1);
  seeds.forEach((seed, k) => {
    const rev = k < old ? 1 : 2;
    const { events } = slipstreamRideEvents(seed, plans[k % plans.length]!, level, rev);
    const game = slipstreamGameFor(level, rev);
    const at = new Map(events.map((e) => [e.t, e]));
    let s = game.init(seed);
    const states: SlipstreamState[] = [s];
    while (!game.isOver(s)) {
      s = game.step(s, at.get(s.tick + 1) ?? null);
      states.push(s);
    }
    runs.push({ level, rev, seed, states, final: s, events });
  });
}
console.log(`  ${runs.length} runs ridden (${runs.map((r) => `${r.level[0]}${r.seed}`).join(" ")})`);

// ------------------------------------------------------------------------------------------------- 2 + 3. bounds and share
const meshVerts = (root: Object3D, cam: CameraMatrices, each: (q: { x: number; y: number; depth: number }) => void) => {
  root.updateWorldMatrix(true, true);
  const v = new Vector3();
  root.traverse((o) => {
    if (!(o instanceof Mesh) || !o.visible) return;
    const pos = o.geometry.attributes["position"]!;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      each(project(cam, [v.x, v.y, v.z]));
    }
  });
};
{
  let wedges = 0;
  let wedgeWorst = 0;
  let rings = 0;
  let ringWorst = 0;
  let ringBehind = true;
  let shares = 0;
  const share: Record<number, { min: number; max: number }> = {};
  const bad: string[] = [];
  for (const run of runs) {
    const lv = SLIPSTREAM_LEVELS[run.level];
    for (const size of SIZES) {
      const view = slipstreamViewFor(fakeHost(), null, run.states[0]!) as SlipstreamViewProbe;
      let now = 0;
      for (let t = 1; t < run.states.length; t += 45) {
        const st = run.states[t]!;
        if (st.ended) break;
        now += 50;
        view.draw(st, size, 1, now);
        const cam = view.cam!;
        // Captain's share of the width.
        let x0 = Infinity;
        let x1 = -Infinity;
        meshVerts(view.you, cam, (q) => {
          x0 = Math.min(x0, q.x);
          x1 = Math.max(x1, q.x);
        });
        const sh = (x1 - x0) / size.width;
        const m = (share[size.width] ??= { min: Infinity, max: -Infinity });
        m.min = Math.min(m.min, sh);
        m.max = Math.max(m.max, sh);
        shares++;
        if ((sh < 0.08 || sh > 0.1) && bad.length < 8) bad.push(`${run.level} ${run.seed} tick ${st.tick}: Captain ${(sh * 100).toFixed(2)} % of ${size.width} px`);
        // The slipstream wedges against the sim's bounds.
        for (let i = 0; i < 5; i++) {
          const d = view.drafts[i]!;
          if (!d.mesh.visible) continue;
          const o = rivalAt(st.rivals, i, st.tick);
          const b = ss3dDraftBound(o.pos / SS_M, o.lat, lv);
          const pos = d.mesh.geometry.attributes["position"]!;
          const rows = pos.count / 2 - 1;
          let worst = 0;
          let seen = false;
          for (let r = 0; r <= rows; r++) {
            const sAt = b.s1 - ((b.s1 - b.s0) * r) / rows;
            for (const [k, e] of [[0, b.e0], [1, b.e1]] as const) {
              const drawn = project(cam, [pos.getX(r * 2 + k), pos.getY(r * 2 + k), pos.getZ(r * 2 + k)]);
              const bound = project(cam, ss3dP(sAt, e, 0));
              if (!onScreen(drawn, size.width, size.height) || !onScreen(bound, size.width, size.height)) continue;
              seen = true;
              worst = Math.max(worst, Math.hypot(drawn.x - bound.x, drawn.y - bound.y));
            }
          }
          if (!seen) continue;
          wedges++;
          wedgeWorst = Math.max(wedgeWorst, worst);
          if (worst > TOL && bad.length < 8) bad.push(`${run.level} ${run.seed} tick ${st.tick}: #${i + 1}'s slipstream drawn ${worst.toFixed(2)} px off its bound at ${size.width} px`);
        }
        // The cover ring.
        const open = slipstreamOpenAttack(st);
        if (open) {
          const o = rivalAt(st.rivals, open.r, st.tick);
          const want = ss3dP(o.pos / SS_M - SS3D.ringBack, trackE(o.lat), 0.03);
          const p = view.ring.mesh.position;
          const q = project(cam, [p.x, p.y, p.z]);
          const w = project(cam, want);
          rings++;
          if (onScreen(q, size.width, size.height)) ringWorst = Math.max(ringWorst, Math.hypot(q.x - w.x, q.y - w.y));
          const at = ss3dP(o.pos / SS_M, trackE(o.lat), 0.03);
          const f = ss3dFrame(o.pos / SS_M, trackE(o.lat)).fwd;
          if (!view.ring.mesh.visible || (p.x - at[0]) * f[0] + (p.y - at[1]) * f[1] + (p.z - at[2]) * f[2] >= -1) ringBehind = false;
        }
      }
      view.dispose();
    }
  }
  if (wedges > 500 && wedgeWorst <= TOL) pass(`bounds: ${wedges} slipstream wedges through the chase camera at 375 and 390 px, each row within ${wedgeWorst.toFixed(3)} px of the sim's slipstream (allowed ${TOL})`);
  else fail(`bounds: slipstream wedges (${wedges} measured), worst ${wedgeWorst.toFixed(2)} px: ${bad.join("; ")}`);
  if (rings > 10 && ringWorst <= TOL && ringBehind) pass(`bounds: the cover ring drawn in ${rings} open windows, behind the attacker's wheel in his lane, its centre within ${ringWorst.toFixed(3)} px of ${SS3D.ringBack} m behind him`);
  else fail(`bounds: the cover ring (${rings} windows): worst ${ringWorst.toFixed(2)} px, always behind ${ringBehind}`);
  const fmt = (w: number) => `${(share[w]!.min * 100).toFixed(2)}–${(share[w]!.max * 100).toFixed(2)} %`;
  if (shares > 1000 && Object.values(share).every((m) => m.min >= 0.08 && m.max <= 0.1)) pass(`share: Captain Joulz is ${fmt(375)} of the width at 375 px and ${fmt(390)} at 390 px over ${shares} play states (Joe's 8–10 %)`);
  else fail(`share: Captain Joulz ${shares} states, 375 px ${share[375] ? fmt(375) : "-"}, 390 px ${share[390] ? fmt(390) : "-"}: ${bad.join("; ")}`);
}

// The slipstream's bound is the sim's: at its back end the sim says yes, a step behind and in the other lane no.
{
  let probes = 0;
  const bad: string[] = [];
  for (const run of runs) {
    const lv = SLIPSTREAM_LEVELS[run.level];
    for (let t = 200; t < run.states.length; t += 97) {
      const st = run.states[t]!;
      for (let i = 0; i < 5; i++) {
        const o = rivalAt(st.rivals, i, st.tick);
        if (o.pos >= SS_DIST) continue;
        const b = ss3dDraftBound(o.pos / SS_M, o.lat, lv);
        const back = Math.round(b.s0 * SS_M);
        const front = Math.round(b.s1 * SS_M);
        // Another rival's slipstream may be nearer: probe only where no other rival stands in it.
        const clear = [0, 1, 2, 3, 4].every((j) => j === i || rivalAt(st.rivals, j, st.tick).lat >= 128 !== o.lat >= 128 || rivalAt(st.rivals, j, st.tick).pos < back - 1 || rivalAt(st.rivals, j, st.tick).pos > front);
        if (!clear) continue;
        probes++;
        const lat = o.lat >= 128 ? 256 : 0;
        const inEnd = slipstreamDraftOf(st.rivals, lv, back, lat, st.tick) === i;
        const inFront = slipstreamDraftOf(st.rivals, lv, front, lat, st.tick) === i;
        const out = slipstreamDraftOf(st.rivals, lv, back - 1, lat, st.tick) !== i;
        const other = slipstreamDraftOf(st.rivals, lv, back, 256 - lat, st.tick) !== i;
        const split = Math.abs((o.lat >= 128 ? b.e0 : b.e1) - trackE(128)) < 1e-9;
        const lane = Math.abs((b.e0 + b.e1) / 2 - trackE(o.lat >= 128 ? 256 : 0)) < 1e-9;
        if (!(inEnd && inFront && out && other && split && lane) && bad.length < 6) bad.push(`${run.level} ${run.seed} t${st.tick} #${i + 1}: back ${inEnd} front ${inFront} behind ${!out} other-lane ${!other} split ${split} lane ${lane}`);
      }
    }
  }
  if (probes > 200 && bad.length === 0) pass(`bounds: the wedge's ${probes} probed slipstreams are the sim's (slipstreamDraftOf in at both ends, out a 1/256 m behind and in the other lane; the band split on the sim's lane line)`);
  else fail(`bounds: slipstream bounds vs the sim (${probes} probes): ${bad.join("; ")}`);
}

// The chevrons: the dive window's ends, by the sim, at every level, and through the camera on the approach.
{
  const bad: string[] = [];
  let worst = 0;
  let ends = 0;
  for (const level of LEVELS) {
    const lv = SLIPSTREAM_LEVELS[level];
    const scene = new Scene();
    const ch = chevrons(scene, lv);
    scene.updateMatrixWorld(true);
    for (const exit of SS3D_EXITS) {
      const want = ss3dChevronBands(exit, lv);
      const near = ch.bands.filter((b) => Math.abs((b.s0 + b.s1) / 2 - exit) < 20);
      const perfect = near.find((b) => b.perfect);
      const good = near.filter((b) => !b.perfect).sort((a, b) => a.s0 - b.s0);
      if (!perfect || good.length !== 2 || perfect.s0 !== want.perfect[0] || perfect.s1 !== want.perfect[1] || good[0]!.s0 !== want.good[0][0] || good[1]!.s1 !== want.good[1][1] || good[0]!.s1 !== perfect.s0 || good[1]!.s0 !== perfect.s1) {
        bad.push(`${level} exit ${exit}: bands ${JSON.stringify(near.map((b) => [b.s0, b.s1, b.perfect]))}`);
        continue;
      }
      // By the sim: the perfect ends are where the exit gap is swoopPerfect, the good ends where it is swoopGood.
      const gapAt = (s: number) => slipstreamExitGap(Math.round(s * SS_M));
      if (gapAt(perfect.s0) !== lv.swoopPerfect || gapAt(perfect.s1) !== lv.swoopPerfect || gapAt(good[0]!.s0) !== lv.swoopGood || gapAt(good[1]!.s1) !== lv.swoopGood) bad.push(`${level} exit ${exit}: gaps ${gapAt(perfect.s0)}/${gapAt(perfect.s1)}/${gapAt(good[0]!.s0)}/${gapAt(good[1]!.s1)}`);
      if (gapAt(good[0]!.s0) + 1 <= lv.swoopGood || slipstreamExitGap(Math.round(good[0]!.s0 * SS_M) - 1) <= lv.swoopGood) bad.push(`${level} exit ${exit}: the good window reaches past the drawn end`);
      // Through the chase camera riding high into the exit: each band's drawn end rows on the window's ends.
      for (const size of SIZES)
        for (const back of [14, 24]) {
          const cam = cameraMatrices(ss3dPlayPose(exit - back, 6.1, { swoop: 0, sprint: 0 }, size.width / size.height), size.width, size.height);
          for (const b of [perfect, ...good]) {
            const pos = b.mesh.geometry.attributes["position"]!;
            const rows = pos.count / 2 - 1;
            for (const [r, sAt] of [[0, b.s1], [rows, b.s0]] as const)
              for (const [k, e] of [[0, SS3D.chevE1], [1, SS3D.chevE0]] as const) {
                const drawn = project(cam, [pos.getX(r * 2 + k), pos.getY(r * 2 + k), pos.getZ(r * 2 + k)]);
                const at = project(cam, ss3dP(sAt, e, 0));
                if (!onScreen(drawn, size.width, size.height)) continue;
                ends++;
                worst = Math.max(worst, Math.hypot(drawn.x - at.x, drawn.y - at.y));
              }
          }
        }
    }
  }
  if (bad.length === 0 && ends > 50 && worst <= TOL) pass(`bounds: the chevrons span exactly the dive window at every level (bright to swoopPerfect, dim to swoopGood, by slipstreamExitGap); ${ends} drawn ends within ${worst.toFixed(3)} px through the camera`);
  else fail(`bounds: chevrons (${ends} ends, worst ${worst.toFixed(2)} px): ${bad.join("; ")}`);
  void SS3D_CHEVRON_UP;
  void SS3D_DRAFT_UP;
}

// ------------------------------------------------------------------------------------------------- 4. observe only
{
  const bad: string[] = [];
  let draws = 0;
  const snap = (s: SlipstreamState) => JSON.stringify({ ...s, rivals: null, lv: s.lv }) + slipstreamChecksum(s);
  for (const run of runs.filter((_, i) => i % 2 === 0)) {
    const view = slipstreamViewFor(fakeHost(), null, run.states[0]!);
    let now = 0;
    for (let t = 0; t < run.states.length; t += 3) {
      const s = run.states[t]!;
      const before = snap(s);
      const rp = s.rivals.pos[1234];
      now += 50;
      view.draw(s, SIZES[t % 2]!, 1, now);
      draws++;
      if ((snap(s) !== before || s.rivals.pos[1234] !== rp) && bad.length < 5) bad.push(`${run.level} ${run.seed}: the view changed the state at tick ${s.tick}`);
    }
    const before = snap(run.final);
    for (let i = 0; i < 40; i++) {
      now += 100;
      view.draw(run.final, SIZES[1], 1, now);
      draws++;
    }
    if (snap(run.final) !== before) bad.push(`${run.level} ${run.seed}: the finish changed the state`);
    view.dispose();
    const { result } = slipstreamEncodeAndReplay(run.seed, run.events, run.level, run.rev);
    const game = slipstreamGameFor(run.level, run.rev);
    if (result.score !== game.score(run.final) || result.state.tick !== run.final.tick || result.flagged) bad.push(`${run.level} ${run.seed}: server ${result.score} at ${result.state.tick}${result.flagged ? " flagged" : ""}, live ${game.score(run.final)} at ${run.final.tick}`);
  }
  if (bad.length === 0) pass(`observe only: ${Math.ceil(runs.length / 2)} runs drawn ${draws} times by the 3D view (and its finishes); no state changed, the server's replay scores and ends as the live run`);
  else fail(`observe only: ${bad.join("; ")}`);
}

// ------------------------------------------------------------------------------------------------- 5. props
{
  const near = (a: readonly number[], b: readonly number[]) => a.every((v, i) => Math.abs(v - b[i]!) < 2e-3);
  const B = SLIPSTREAM_3D_BOUNDS;
  const ok =
    near(B["disc"]!.max, [0.33, 0.33, 0.0175]) &&
    near(B["saddle"]!.min, [-0.3, 0.88, -0.05]) &&
    near(B["saddle"]!.max, [-0.04, 0.92, 0.05]) &&
    near(B["bars"]!.max.slice(2), [0.215]) &&
    near(B["tri"]!.max.slice(1, 2), [0.3]) &&
    near(B["helmet"]!.min, [-1, -1, -1]) &&
    near(B["helmet"]!.max, [1, 1, 1]) &&
    B["frame"]!.min[0]! > -0.52 && B["frame"]!.max[0]! < 0.55;
  if (ok) pass("props: the .glb's disc, saddle, bars, three-spoke, helmet and frame have the run-time shapes' bounds");
  else fail(`props: the .glb's bounds moved: ${JSON.stringify(B)}`);
}

// ------------------------------------------------------------------------------------------------- 6. the switch
{
  if ("slipstream" in THREE_VIEWS) pass("switch: Slipstream has a 3D view in THREE_VIEWS");
  else fail("switch: Slipstream has no 3D view in THREE_VIEWS");
  const light = [
    "src/lib/three/games/slipstream3dLayout.ts",
    "src/lib/arcade/slipstreamHud.renderer.ts",
    "src/lib/arcade/slipstream.renderer.ts",
    "src/lib/arcade/slipstreamView.ts",
    "src/lib/arcade/slipstream.ts",
    "src/puzzles/slipstream.tsx",
    "src/puzzles/slipstreamRunPicture.tsx",
  ];
  const heavy = light.filter((f) => {
    try {
      return /from "three"|import\("three"\)|from "three\//.test(readFileSync(f, "utf8"));
    } catch {
      return false;
    }
  });
  if (heavy.length === 0) pass("switch: the sim, the layout, the HUD, the 2D renderer and the stage never import three.js");
  else fail(`switch: three.js imported by ${heavy.join(", ")}`);
}

if (failures) {
  console.log(`FAIL three-slipstream-check: ${failures} failed`);
  process.exit(1);
}
console.log("PASS three-slipstream-check");
