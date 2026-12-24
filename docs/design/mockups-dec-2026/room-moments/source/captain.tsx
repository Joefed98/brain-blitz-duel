/** Draws Captain Joulz (the shipped 3D model) with a clear background, for the stills the scenes use. */
import {
  ACESFilmicToneMapping,
  DirectionalLight,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Vector3,
  WebGLRenderer,
  type Mesh,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { loadCaptain } from "@/lib/three/captain3d";
import { HOST, landing } from "./poses";
const S = 1200;
const r = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setClearColor(0, 0);
r.setSize(S, S);
document.body.style.cssText = "margin:0;background:transparent";
document.body.append(r.domElement);
r.toneMapping = ACESFilmicToneMapping;
r.toneMappingExposure = 1.12;
r.shadowMap.enabled = true;
r.shadowMap.type = PCFSoftShadowMap;
const env = new PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
const c = await loadCaptain({ air: 0.35 } as never);
// The signed file's left open, flat and rest gloves carry mirrored normals: rebuilt for these pictures only.
c.root.traverse((o) => {
  const m = o as Mesh;
  if (!m.isMesh || !/glove_(open|flat|rest)_L/.test(m.name)) return;
  const g = m.geometry,
    P = g.attributes.position!,
    I = g.index,
    H = new Map<string, Vector3>();
  const K = (q: number) => [P.getX(q), P.getY(q), P.getZ(q)].map((x) => x.toFixed(4)).join();
  const V = (q: number) => new Vector3().fromBufferAttribute(P as never, q);
  for (let i = 0; i < (I ? I.count : P.count); i += 3) {
    const k = [0, 1, 2].map((j) => (I ? I.getX(i + j) : i + j));
    const [a, b, d] = k.map(V) as [Vector3, Vector3, Vector3];
    const f = b.clone().sub(a).cross(d.clone().sub(a));
    for (const q of k) H.set(K(q), (H.get(K(q)) ?? new Vector3()).add(f));
  }
  const N = g.attributes.normal!.clone();
  for (let q = 0; q < P.count; q++) {
    const v = H.get(K(q))?.clone().normalize();
    if (v) N.setXYZ(q, v.x, v.y, v.z);
  }
  g.setAttribute("normal", N);
});
const sc = new Scene();
sc.environment = env;
sc.add(c.root);
const lights = (
  [
    ["key", 3.4, 3, 5, 7],
    ["#cfe0ff", 1.2, -5, 2, 6],
    ["rim", 5, -5, 5, -6],
    ["rim", 3.4, 6, 4, -5],
  ] as const
).map(([col, i, x, y, z]) => {
  const l = new DirectionalLight("#fff", i);
  l.position.set(x, y, z);
  if (col === "key") {
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    Object.assign(l.shadow.camera, { left: -2, right: 2, top: 3, bottom: -1 });
    l.shadow.radius = 5;
    l.shadow.bias = -0.0006;
  }
  sc.add(l);
  return { l, col, i };
});
const cam = new PerspectiveCamera(16, 1, 0.1, 60);
cam.position.set(0, 1.25, 11.6);
cam.lookAt(0, 1.22, 0);
/** what: a pose name, or "land@<seconds>". dark: only the rims, for the lights-out picture. */
(window as never as { shot: unknown }).shot = (what: string, yaw: number, dark = false) => {
  const [n, at] = what.split("@");
  c.root.position.y = 0;
  if (n === "land") {
    const k = landing(Number(at));
    c.pose(k.pose, 1 + Number(at) * 2);
    c.root.position.y = k.lift;
  } else c.pose(HOST[n!]!, 1);
  c.root.rotation.y = -Math.PI / 2 + yaw;
  sc.environmentIntensity = dark ? 0.04 : 0.55;
  for (const { l, col, i } of lights) {
    l.color.set(col === "key" ? "#fff3d6" : col === "rim" ? (dark ? "#6f9cff" : "#9fc4ff") : col);
    l.intensity = col === "rim" ? i : dark ? i * 0.03 : i;
  }
  r.render(sc, cam);
  return r.domElement.toDataURL("image/png");
};
(window as never as { done: number }).done = 1;
