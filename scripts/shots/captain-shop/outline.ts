/** Export the actual visible triangles, in CSS pixels. No halo, lights or shadows have a solid surface. */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { Group, Mesh, Vector3 } from "three";
import { readProps } from "../../three-props";
import { captain3D } from "../../../src/lib/three/captain3d";
import { CAPTAIN_POSES, CAPTAIN_BIND } from "../../../src/lib/three/captain3d.data";
import { mixPose, type CaptainPose } from "../../../src/lib/three/captainPose";
import { cameraMatrices, project, type CameraMatrices } from "../../../src/lib/three/projection";
import { SkiCaptain } from "../../../src/lib/three/games/downhillCaptain";
import { DH3D, dh3dP, dh3dPlayPose, dh3dS } from "../../../src/lib/three/games/downhill3dLayout";
import { mtnHill, mtnFill } from "../../../src/lib/three/games/downhillMtnLayout";
import { dvHill } from "../../../src/lib/arcade/downhillView";
import { downhillPlanV3 } from "../../../src/lib/arcade/downhill";
import { DOWNHILL3_DEAL } from "../../../src/lib/duel/downhillDealV3.server";
import { CaptainRider } from "../../../src/lib/three/games/slipstreamRiders";
import { dayPose } from "../../../src/lib/three/games/slipstreamDayLayout";
import { stand } from "../../../src/lib/three/games/slipstreamDayView";
import { trackE } from "../../../src/lib/arcade/slipstreamView";
import { ss3dCrank } from "../../../src/lib/three/games/slipstream3dLayout";
import { SweepCaptain } from "../../../src/lib/three/games/minigolf3dCaptain";
import {
  mg3dViewDir,
  mg3dPose,
  mg3dSweepPose,
  mg3dUnits,
  mg3dSphere,
  MG3D_BALL_R,
} from "../../../src/lib/three/games/minigolf3dLayout";
import { minigolfGameFor, MINIGOLF_REV_CLUB } from "../../../src/lib/arcade/minigolf";
import { MINIGOLF_HOLES_BANK_V5 } from "../../../src/lib/duel/minigolfHolesBankV5.server";
import { caveEye, HALF } from "../../../src/lib/arcade/flipCave.renderer";

import { createCanvas } from "@napi-rs/canvas";
Object.assign(globalThis, { document: { createElement: () => createCanvas(1, 1) } });
const out = resolve(process.argv[2]!);
mkdirSync(out, { recursive: true });
const ref = "580bb7eefa3ff1f4bf2b941aaf76115231608e38";
for (const path of ["public/3d/captain/captain.glb", "src/lib/three/captain3d.data.ts"])
  writeFileSync(out + "/" + path.split("/").pop(), execFileSync("git", ["show", ref + ":" + path]));
// Read the signed ski pose as it was, including its original elbow poles.
const sports = execFileSync("git", ["show", ref + ":src/lib/three/games/sportsCaptainPose.ts"], {
  encoding: "utf8",
});
writeFileSync(
  out + "/sports.ts",
  sports
    .replace('"../captainPose"', JSON.stringify(resolve("src/lib/three/captainPose.ts")))
    .replace('"./athleteRig"', JSON.stringify(resolve("src/lib/three/games/athleteRig.ts"))),
);
const prior = await import(out + "/sports.ts");
const old = await import(out + "/captain3d.data.ts");
if (JSON.stringify(old.CAPTAIN_BIND) !== JSON.stringify(CAPTAIN_BIND))
  throw Error("different bind");
const poses: Record<string, CaptainPose>[] = [old.CAPTAIN_POSES, CAPTAIN_POSES];
const rigs = await Promise.all(
  [out + "/captain.glb", "public/3d/captain/captain.glb"].map(
    async (path) => (await readProps(path)).props,
  ),
);
const bikes = (await readProps("public/3d/slipstream/riders.glb")).props;
const plan = downhillPlanV3(DOWNHILL3_DEAL.normal[0]!, "normal");
const hill = mtnHill(dvHill(plan), dh3dS(plan.finish));
const picks = MINIGOLF_HOLES_BANK_V5.map((s) => s[0]!);
const golf = minigolfGameFor(
  picks.map((p) => p.pars[1]!),
  MINIGOLF_REV_CLUB,
  { holes: picks.map((p) => p.id), level: "normal" },
).init(1);
const hole = golf.course[0]!,
  tee = mg3dViewDir(hole, golf.x, golf.y),
  ball = mg3dUnits(golf.x, golf.y, MG3D_BALL_R);
const records: object[] = [];
function outline(root: Group, cam: CameraMatrices, save?: string) {
  root.updateMatrixWorld(true);
  const v = new Vector3(),
    tr: number[] = [];
  let l = Infinity,
    r = -Infinity,
    t = Infinity,
    b = -Infinity;
  root.traverseVisible((m) => {
    if (!(m instanceof Mesh)) return;

    const g = m.geometry,
      idx = g.index,
      points = new Map<number, number[]>();
    for (let i = 0; i < (idx?.count ?? g.attributes.position.count); i++) {
      const j = idx ? idx.getX(i) : i;
      let xy = points.get(j);
      if (!xy) {
        m.getVertexPosition(j, v);
        v.applyMatrix4(m.matrixWorld);
        const p = project(cam, [v.x, v.y, v.z]);

        l = Math.min(l, p.x);
        r = Math.max(r, p.x);
        t = Math.min(t, p.y);
        b = Math.max(b, p.y);
        xy = [p.x, p.y];
        points.set(j, xy);
      }
      if (save) tr.push(xy[0]!, xy[1]!);
    }
  });
  if (save) writeFileSync(out + "/" + save, new Uint8Array(new Float32Array(tr).buffer));
  return [l, t, r, b];
}
// CanvasTexture only supplies the sprites. Neither sprite contributes vertices to a mask.
for (const lite of [false, true])
  for (const W of [375, 390]) {
    const H = Math.round((W * 720) / 390);
    for (const [n, props] of rigs.entries()) {
      const p = poses[n]!;
      function record(
        game: string,
        key: string,
        model: Group,
        cam: CameraMatrices,
        save: boolean,
        details: object = {},
      ) {
        records.push({
          game,
          key,
          W,
          n,
          lite,
          box: outline(model, cam, save && !lite ? game + "-" + W + "-" + n : undefined),
          ...details,
        });
      }
      const ski = new SkiCaptain(props, lite);
      for (const tuck of [0, 1])
        for (const lean of [0, -1, 1]) {
          const s = 100;
          ski.pose({ tuck, lean, plant: 0, drive: 0, rest: 0 }, 0, 0.6);
          if (n === 0 && lean === 0)
            ski.him!.pose(prior.SKI_POSES[tuck ? "tuck" : "stand"].pose, 0);
          ski.position.set(...dh3dP(0, s, 0, hill));
          const cam = cameraMatrices(
            mtnFill(dh3dPlayPose(0, s, 0, { tuck, push: 0 }, W / H, hill), H, H),
            W,
            H,
          );
          const R = DH3D.skierR,
            edges = [];
          for (const x of [-R, R])
            for (const z of [s - R, s + R])
              for (const h of [0, 1.9]) edges.push(project(cam, dh3dP(x, z, h, hill)).x);
          ski.updateMatrixWorld(true);
          record("Downhill", tuck + "/" + lean, ski.him!.root, cam, !lean && !tuck, {
            R,
            disc: [Math.min(...edges), Math.max(...edges)],
          });
        }
      const rider = new CaptainRider(bikes, props, lite);
      rider.g.matrixAutoUpdate = false;
      for (const s of [20, 100])
        for (const lat of [0, 128, 256])
          for (const sprint of [0, 1]) {
            const e = trackE(lat),
              a = ss3dCrank(s);
            rider.pose(a, s / 0.335, sprint, 0, 1);
            stand(rider.g, s, e, Math.sin(a) * 0.07 * sprint);
            const cam = cameraMatrices(dayPose(s, e, W / H, { sprint, tow: 0, swoop: 0 }), W, H);
            rider.g.updateMatrixWorld(true);
            record(
              "Slipstream",
              [s, lat, sprint].join("/"),
              rider.him!.root,
              cam,
              s === 20 && !lat && !sprint,
              { lane: lat },
            );
          }
      const sweep = new SweepCaptain(lite),
        clubber = captain3D(props, { air: 0, lite });
      // Supply the local GLB in place of a browser network load. Only the player is compared.
      Object.assign(sweep, { him: clubber });
      for (const time of [0, 0.15, 0.35, 0.5, 0.6, 0.8, 0.9, 1, 1.1, 1.2]) {
        sweep.set(time, ball[0], ball[2], tee.x, tee.y);
        const cam = cameraMatrices(mg3dSweepPose(hole, W / H, time, mg3dPose(golf, W / H)), W, H);
        const sphere = mg3dSphere(ball, MG3D_BALL_R, 48).map((x) => project(cam, x).x);
        record("Golf", String(time), clubber.root, cam, time === 0.35, {
          ball: [Math.min(...sphere), Math.max(...sphere)],
          radius: MG3D_BALL_R,
        });
      }
      const him = captain3D(props, { air: 0, lite });
      him.root.rotation.y = Math.PI / 2;
      him.root.scale.setScalar(0.92);
      him.root.position.y = -HALF;
      const h = W === 375 ? 615 : 792,
        v = caveEye({} as CanvasRenderingContext2D, W, h, 0, 0);
      const cam = cameraMatrices(
        {
          eye: [0, v.ey, v.back],
          target: [0, v.ey, v.back - 1],
          up: [0, 1, 0],
          fovY: (2 * Math.atan(h / 2 / v.f) * 180) / Math.PI,
          near: 2,
          far: 130,
          centreDown: v.cy / h,
        },
        W,
        h,
      );
      for (let i = 0; i < 96; i++) {
        const k = Math.floor(i / 3) % 8;
        const stride = mixPose(p["roof" + k]!, p["roof" + ((k + 1) % 8)]!, (i % 3) / 3);
        him.pose(stride, i * 0.09);
        record("Roofbound", "run" + i, him.root, cam, i === 6);
      }
      for (const [base, key] of [
        ["ready", "set"],
        ["landed", "absorb"],
        ["tumble", "flail"],
        ["spent", "exhale"],
        ["skid", "brace"],
        ["push", "push"],
        ["roofkey", "roofkey"],
        ["tuck", "tuck"],
      ] as const)
        for (const t of [0, 0.25, 0.5, 0.75, 1]) {
          him.root.rotation.y = Math.PI / 2 - (base === "spent" ? 0.66 : 0);
          him.pose(mixPose(p[base]!, p[key] ?? p[base]!, t), t * 1.08);
          record("Roofbound", base + t, him.root, cam, false);
        }
    }
  }
writeFileSync(out + "/outline.json", JSON.stringify(records));
