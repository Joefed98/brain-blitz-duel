/* eslint-disable */
// @ts-nocheck: a drawing tool, not app code. See ../README.md. The stage and the three poses are the signed TV show mockups' own
// (docs/design/mockups-dec-2026/tv-show/source/{capshot,poses}.ts on PR 912's branch), over the app's Captain.
import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { loadCaptain } from "../../../../src/lib/three/captain3d";
import { CAPTAIN_POSES } from "../../../../src/lib/three/captain3d.data";
const base = CAPTAIN_POSES.ease;
const cape = { pts: [[-0.25, 0, 1.02], [-0.29, 0, 0.42]], phase: 0.4, twist: 0.3 };
const hipL = { at: [0.16, 0.3, 1.1], pole: [-0.35, 1, 0.05], dir: [0.35, -0.8, -0.45], up: [0.7, 0.5, 0.5], shape: "fist" };
const hand = (o: unknown, s: string) => ({ ...o, shape: s });
const POSES = {
  back: base,
  welcome: { ...base, cape, chest: [0, -5, 0], head: [0, -5, 0],
    handL: hand({ at: [0.3, 0.7, 1.36], pole: [-0.5, 0.3, -1], dir: [0.45, 0.8, 0.3], up: [0.2, 0.2, -1] }, "open"),
    handR: hand({ at: [0.3, -0.7, 1.36], pole: [-0.5, -0.3, -1], dir: [0.45, -0.8, 0.3], up: [0.2, -0.2, -1] }, "open") },
  listen: { ...base, cape, chest: [6, 6, -6], head: [14, 6, -12], handL: hipL,
    handR: hand({ at: [0.1, -0.3, 1.7], pole: [-0.2, -1, -0.3], dir: [-0.05, 0.35, 0.9], up: [0.2, -1, 0.2] }, "flat") },
};
const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setClearColor(0, 0); r.setSize(1500, 1500); document.body.append(r.domElement);
r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
const q = new URLSearchParams(location.search);
const scene = new T.Scene();
scene.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
const him = await loadCaptain({ air: 0.35 });
him.pose(POSES[q.get("pose")], 1);
him.root.rotation.y = -Math.PI / 2 + Number(q.get("yaw"));
scene.add(him.root);
const light = (col: string, i: number, x: number, y: number, z: number, s = false) => { const l = new T.DirectionalLight(col, i); l.position.set(x, y, z); if (s) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -2, right: 2, top: 3, bottom: -1 }); l.shadow.radius = 5; l.shadow.bias = -0.0006; } scene.add(l); };
light("#fff3d6", 3.4, 3, 5, 7, true); light("#cfe0ff", 1.2, -5, 2, 6); light("#9fc4ff", 5, -5, 5, -6); light("#9fc4ff", 3.4, 6, 4, -5);
const cam = new T.PerspectiveCamera(13, 1, 0.1, 60); cam.position.set(0, 1.25, 11.6); cam.lookAt(0, 1.13, 0);
r.render(scene, cam);
window.__png = r.domElement.toDataURL("image/png");
