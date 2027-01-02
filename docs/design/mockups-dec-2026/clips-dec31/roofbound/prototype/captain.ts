/** Cuts the Captain's sprites from the app's own model (src/lib/three/captain3d.ts): seen from behind and a little above, lit by lava. */
import { AmbientLight, Color, DirectionalLight, Group, HemisphereLight, OrthographicCamera, PerspectiveCamera, PMREMGenerator, PointLight, Scene, WebGLRenderer, ACESFilmicToneMapping } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { loadCaptain } from "@/lib/three/captain3d";
import { CAPTAIN_POSES as P } from "@/lib/three/captain3d.data";
import { mixPose } from "@/lib/three/captainPose";
const RUN = [P.roof0, P.roof1, P.roof2, P.roof3, P.roof4, P.roof5, P.roof6, P.roof7] as any[];
const N = 24;
export const NAMES = [...Array.from({ length: N }, (_, i) => `run${i}`), "push", "tuck0", "tuck1", "tuck2", "tuck3", "land0", "land1", "tumble0", "tumble1", "tumble2", "tumble3", "skid", "ready", "set"];
(window as any).cut = async (size: number, pitch: number) => {
  const cv = document.createElement("canvas"); cv.width = cv.height = size;
  const r = new WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setSize(size, size, false); r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = 0.8; r.setClearColor(0, 0);
  const scene = new Scene(); scene.environment = new PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.4;
  const him = await loadCaptain({ glow: 1, air: 0, shadow: false });
  const hip = new Group(), body = new Group(); him.root.rotation.y = Math.PI / 2; him.root.position.y = -1; hip.add(him.root); hip.position.y = 1; body.add(hip); scene.add(body);
  scene.add(new HemisphereLight("#ffd2a0", "#ff5a14", 0.55));
  const key = new DirectionalLight("#ffdcae", 0.9); key.position.set(-2, 5, 6); scene.add(key);
  const rimL = new DirectionalLight("#ff8a2a", 5); rimL.position.set(-5, 1.5, -4); scene.add(rimL);
  const rimR = new DirectionalLight("#ffb04a", 5); rimR.position.set(5, 2.5, -4); scene.add(rimR);
  const cam = new PerspectiveCamera(20, 1, 0.1, 60), d = 8.4; cam.position.set(0, 1.0 + d * Math.sin(pitch), d * Math.cos(pitch)); cam.lookAt(0, 1.0, 0);
  const out: Record<string, string> = {};
  for (const n of NAMES) {
    let p: any, sway = 0, spin = 0, m: any;
    if ((m = /^run(\d+)$/.exec(n))) { const b = (+m[1] / N) * 8, i = Math.floor(b); p = mixPose(RUN[i], RUN[(i + 1) % 8], b - i); sway = (+m[1] / N) * Math.PI * 2; }
    else if (n === "push") p = P.push; else if ((m = /^tuck(\d)$/.exec(n))) { p = P.tuck; spin = 0; hip.rotation.x = 0; sway = +m[1]; }
    else if (n === "land0") p = P.landed; else if (n === "land1") p = mixPose(P.landed, P.roof2, 0.5);
    else if ((m = /^tumble(\d)$/.exec(n))) { p = mixPose(P.tumble, P.flail, [0, 0.5, 1, 0.5][+m[1]]!); sway = +m[1]; }
    else p = (P as any)[n];
    him.pose(p, sway);
    hip.rotation.x = /^tuck/.test(n) ? -(+n.slice(4)) * (Math.PI / 2) : 0; // a somersault forward, a quarter a picture
    r.render(scene, cam); out[n] = cv.toDataURL("image/png");
  }
  return out;
};
