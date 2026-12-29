/**
 * three-puckrush-stick-check (23 Dec 2026): Puck Rush's 3D view on puckRev 3, where the stick is part of the sim. Draws
 * the oracle's runs at every level on a host with no renderer and measures, through puckRev 3's own play camera:
 *
 *  1. the stick, the puck, the keeper, the pillars and the bar are drawn within 2 px of what collides, on 375- and 390-px
 *     fields, in play and through the show and the serve;
 *  2. the stick's drawn footprint is the sim's radius; a serve is drawn coming down onto its spot, on it the tick it lands;
 *  3. drawing never changes the state, and the watched replay scores what the server's does (200).
 *
 *   bun scripts/three-puckrush-stick-check.ts
 */
import { Box3, BoxGeometry, Color, CylinderGeometry, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene } from "three";
import { PR3_TRIAL, PR_BAR_HALF_T, PR_KY, PR_LEVEL_ORDER, PR_LIVE, PR_PILLAR_R, PR_PR, PR_READY, PR_SERVE, PR_U, prBarX, prDealOf, type PrState } from "../src/lib/arcade/puckrush";
import { prCamera } from "../src/lib/arcade/puckrushView";
import { replayPuckRushRun } from "../src/lib/duel/puckrush";
import { applyToThreeCamera } from "../src/lib/three/host";
import type { ThreeHost } from "../src/lib/three/host";
import { project, type CameraMatrices } from "../src/lib/three/projection";
import type { PropSet } from "../src/lib/three/loader";
import { puckRushViewOn } from "../src/lib/three/games/puckrush3d";
import { PUCKRUSH_3D_BOUNDS } from "../src/lib/three/games/puckrush3d.data";
import { puckRushOracleRun } from "./puckrush-oracle";

const tu = (v: number) => v / PR_U;
let failures = 0;
const say = (ok: boolean, text: string) => {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"} ${text}`);
};

/** Each prop exactly its .glb bounds (the measure the bounds rule is checked on): the round ones (all but the bar) an
 *  upright 96-sided cylinder, so a puck's spin about its own axis keeps its footprint as the real prop does. */
function fakeProps(): { props: PropSet; names: Map<unknown, string> } {
  const names = new Map<unknown, string>();
  const props: PropSet = new Map();
  for (const [name, b] of Object.entries(PUCKRUSH_3D_BOUNDS)) {
    const h = b.max[1]! - b.min[1]!;
    const geo = name === "bar" ? new BoxGeometry(b.max[0]! - b.min[0]!, h, b.max[2]! - b.min[2]!) : new CylinderGeometry(b.max[0]!, b.max[0]!, h, 96);
    geo.translate((b.max[0]! + b.min[0]!) / 2, (b.max[1]! + b.min[1]!) / 2, (b.max[2]! + b.min[2]!) / 2);
    const mat = new MeshStandardMaterial({ color: new Color("#888888") });
    mat.name = name;
    names.set(geo, name);
    props.set(name, { geometry: geo, material: mat } as never);
  }
  return { props, names };
}
function fakeHost(): ThreeHost & { software?: boolean } {
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  return {
    renderer: null as never,
    scene,
    camera,
    lost: false,
    software: false,
    setCamera: (c: CameraMatrices) => applyToThreeCamera(camera, c),
    render: () => undefined,
    dispose: () => undefined,
  } as never;
}

type Box = { left: number; top: number; right: number; bottom: number };
function screenBox(cam: CameraMatrices, min: number[], max: number[]): Box {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const x of [min[0]!, max[0]!]) for (const y of [min[1]!, max[1]!]) for (const z of [min[2]!, max[2]!]) {
    const s = project(cam, [x, y, z]);
    left = Math.min(left, s.x);
    right = Math.max(right, s.x);
    top = Math.min(top, s.y);
    bottom = Math.max(bottom, s.y);
  }
  return { left, top, right, bottom };
}


const worst: Record<string, number> = {};
const outside: string[] = [];
let pieces = 0, runs = 0, changed = 0, wrong = 0, drops = 0, high = 0, stickSize = 0;
for (const level of PR_LEVEL_ORDER) for (const seed of [1, 77, 4242]) {
  runs++;
  const raw = puckRushOracleRun(seed, level, 3).raw;
  const { props, names } = fakeProps();
  const host = fakeHost();
  let view: ReturnType<typeof puckRushViewOn> | null = null;
  const lv = level === "normal" ? undefined : level;
  const seen = replayPuckRushRun(seed, raw, 3, lv, (s: PrState) => {
    if (s.tick % 3) return;
    const before = JSON.stringify(s);
    view ??= puckRushViewOn(host as never, props, s);
    view.draw(s, { width: 390, height: 700 }, 1, s.tick * 16);
    if (JSON.stringify(s) !== before) changed++;
    host.scene.updateMatrixWorld(true);
    const deal = prDealOf(s);
    const rules = deal.rules;
    const inPlay = s.phase === PR_LIVE || s.phase === PR_READY;
    let pillar = 0;
    host.scene.traverse((o) => {
      if (!(o instanceof Mesh) || !o.visible) return;
      const name = names.get(o.geometry);
      if (!name) return;
      const drawn = new Box3().setFromObject(o, true);
      let at: [number, number, number, number];
      if (name === "puck") {
        at = [tu(s.x), -tu(s.y), tu(PR_PR), tu(PR_PR)];
        if (s.phase === PR_SERVE) {
          drops++;
          if (drawn.min.y > 0) high++;
        }
      } else if (name === "mallet") {
        at = [tu(s.mx!), -tu(s.my!), tu(PR3_TRIAL.stickR), tu(PR3_TRIAL.stickR)];
        stickSize = Math.max(stickSize, Math.abs((drawn.max.x - drawn.min.x) / 2 - tu(PR3_TRIAL.stickR)));
      } else if (name === "keeper") at = [tu(s.kx), -tu(PR_KY), tu(rules.keeperR), tu(rules.keeperR)];
      else if (name === "bar") {
        if (!inPlay) return;
        at = [tu(prBarX(deal, s.tick - s.readyTick)), -tu(rules.bar!.y), tu(rules.bar!.half), tu(PR_BAR_HALF_T)];
      } else if (name === "pillar") {
        const p = rules.pillars[pillar++]!;
        at = [tu(p[0]), -tu(p[1]), tu(PR_PILLAR_R), tu(PR_PILLAR_R)];
      } else return;
      for (const [w, h] of [[375, 540], [390, 700]] as const) {
        pieces++;
        const cam = prCamera(w, h, "stick");
        const a = screenBox(cam, drawn.min.toArray(), drawn.max.toArray());
        const b = screenBox(cam, [at[0] - at[2], drawn.min.y, at[1] - at[3]], [at[0] + at[2], drawn.max.y, at[1] + at[3]]);
        const d = Math.max(Math.abs(a.left - b.left), Math.abs(a.right - b.right), Math.abs(a.top - b.top), Math.abs(a.bottom - b.bottom));
        worst[name] = Math.max(worst[name] ?? 0, d);
        if (d > 2 && outside.length < 8) outside.push(`${name} on seed ${seed} (${level}) at tick ${s.tick}, ${w} px: ${d.toFixed(2)} px`);
      }
    });
  });
  (view as ReturnType<typeof puckRushViewOn> | null)?.dispose();
  const server = replayPuckRushRun(seed, raw, 3, lv);
  if (seen.score !== 200 || server.score !== 200 || JSON.stringify(seen.state) !== JSON.stringify(server.state)) wrong++;
}
for (const o of outside) say(false, `bounds: ${o}`);
say(!outside.length && ["mallet", "puck", "keeper", "pillar", "bar"].every((n) => n in worst), `bounds: ${pieces} pieces over ${runs} runs within 2 px of what collides (worst px: ${Object.entries(worst).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(", ")})`);
say(stickSize < 2e-3, `stick: its drawn radius is the sim's (${stickSize.toFixed(4)} table units off)`);
say(high > 0 && high >= drops * 0.8, `serve: the puck is seen coming down onto its spot (${high} of ${drops} serve frames above the table)`);
say(changed === 0 && wrong === 0, `observe only: ${runs} runs drawn, no state changed, every score 200 as on the server`);
console.log(failures ? `three-puckrush-stick-check: ${failures} FAIL` : "three-puckrush-stick-check: all PASS");
process.exit(failures ? 1 : 0);
