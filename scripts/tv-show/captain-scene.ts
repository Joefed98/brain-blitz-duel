/** The page scripts/tv-show/captain.ts opens: the app's own Captain, in the signed stances and light of the TV show (docs/live/tv-show.md). */
import { ACESFilmicToneMapping, DirectionalLight, PCFSoftShadowMap, PerspectiveCamera, PMREMGenerator, Scene, WebGLRenderer, type Texture } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { captain3D } from "@/lib/three/captain3d";
import { CAPTAIN_POSES } from "@/lib/three/captain3d.data";
import type { CaptainPose } from "@/lib/three/captainPose";
import { loadProps, type PropSet } from "@/lib/three/loader";

const SIDE = 1500;
const base = CAPTAIN_POSES.ease as CaptainPose;
const cape = { pts: [[-0.25, 0, 1.02], [-0.29, 0, 0.42]], phase: 0.4, twist: 0.3 };
const hipR = { at: [0.16, -0.3, 1.1], pole: [-0.35, -1, 0.05], dir: [0.35, 0.8, -0.45], up: [0.7, -0.5, 0.5], shape: "fist" };
const hipL = { at: [0.16, 0.3, 1.1], pole: [-0.35, 1, 0.05], dir: [0.35, -0.8, -0.45], up: [0.7, 0.5, 0.5], shape: "fist" };
const pose = (o: object) => ({ ...base, cape, ...o }) as unknown as CaptainPose;

/** Each still: his stance, and how far he is turned. */
const STILLS: Record<string, [CaptainPose, number]> = {
  back: [base, Math.PI - 0.15],
  count: [pose({ chest: [-4, -6, 4], head: [0, -10, 0], handR: { at: [0.1, -0.4, 2.1], pole: [-0.2, -1, 0.1], dir: [0.02, -0.06, 1], up: [-1, 0, 0], shape: "fist" }, handL: hipL }), 0.35],
  doubt: [pose({ chest: [0, 3, 0], head: [-10, 8, 14], handR: hipR, handL: hipL }), 0.45],
  cheer: [CAPTAIN_POSES.celebrate as CaptainPose, 0.3],
  applaud: [pose({ chest: [4, -2, 0], head: [8, 2, -4], handL: { at: [0.4, 0.09, 1.42], pole: [-0.3, 1, -0.6], dir: [0.5, -0.25, 0.8], up: [0.1, 1, 0.1], shape: "flat" }, handR: { at: [0.4, -0.07, 1.42], pole: [-0.3, -1, -0.6], dir: [0.5, 0.25, 0.8], up: [0.1, -1, 0.1], shape: "flat" } }), 0.45],
};

let renderer: WebGLRenderer;
let room: Texture;
let props: PropSet;
const page = window as unknown as { ready: () => Promise<void>; shot: (name: string) => void; done: boolean };
page.ready = async () => {
  renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setClearColor(0, 0);
  renderer.setSize(SIDE, SIDE);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  document.body.append(renderer.domElement);
  room = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  props = await loadProps("/3d/captain/captain.glb");
};
page.shot = (name) => {
  const [stance, turn] = STILLS[name]!;
  const scene = new Scene();
  scene.environment = room;
  scene.environmentIntensity = 0.55;
  const him = captain3D(props, { air: 0.35 } as never);
  him.pose(stance, 1);
  him.root.rotation.y = -Math.PI / 2 + turn;
  scene.add(him.root);
  const light = (colour: string, strength: number, x: number, y: number, z: number, shadow = false) => {
    const l = new DirectionalLight(colour, strength);
    l.position.set(x, y, z);
    if (shadow) {
      l.castShadow = true;
      l.shadow.mapSize.set(2048, 2048);
      Object.assign(l.shadow.camera, { left: -2, right: 2, top: 3, bottom: -1 });
      l.shadow.radius = 5;
      l.shadow.bias = -0.0006;
    }
    scene.add(l);
  };
  light("#fff3d6", 3.4, 3, 5, 7, true);
  light("#cfe0ff", 1.2, -5, 2, 6);
  light("#9fc4ff", 5, -5, 5, -6);
  light("#9fc4ff", 3.4, 6, 4, -5);
  const camera = new PerspectiveCamera(13, 1, 0.1, 60);
  camera.position.set(0, 1.25, 11.6);
  camera.lookAt(0, 1.13, 0);
  renderer.render(scene, camera);
};
page.done = true;
