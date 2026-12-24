/* eslint-disable */
// @ts-nocheck: a drawing tool, run only where src/lib/three/captain3d.ts exists (the looks foundations branch). See ../README.md.
import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { loadCaptain } from "../../../../src/lib/three/captain3d";
import { CAPTAIN_POSES } from "../../../../src/lib/three/captain3d.data";
const W = 1080, H = 720;
const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setSize(W, H); r.setClearColor(0, 0); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.0;
r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
document.body.append(r.domElement);
const s = new T.Scene();
const pm = new T.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.55;
const cam = new T.PerspectiveCamera(27, W / H, 0.1, 100); cam.position.set(9.4, 2.9, 0); cam.lookAt(0, 1.12, 0);
const key = new T.DirectionalLight("#fff1d6", 3.0); key.position.set(5, 6, 3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.camera.left = -4; key.shadow.camera.right = 4; key.shadow.camera.top = 4; key.shadow.camera.bottom = -4; key.shadow.radius = 6; s.add(key);
const rimA = new T.DirectionalLight("#49dcff", 5); rimA.position.set(-5, 3.5, -4); s.add(rimA);
const rimB = new T.DirectionalLight("#ffcf6b", 4.2); rimB.position.set(-5, 3.5, 4); s.add(rimB);
const fill = new T.PointLight("#dfe9ff", 4, 9); fill.position.set(1.0, 2.2, 0); s.add(fill);
// The stage: a dark slate disc, a lit cyan ring in its edge, a second fine ring.
const slate = (c: string, rough = 0.35, metal = 0.6) => new T.MeshPhysicalMaterial({ color: c, roughness: rough, metalness: metal, clearcoat: 0.6, clearcoatRoughness: 0.25 });
const lit = (c: string, k: number) => new T.MeshStandardMaterial({ color: "#000", emissive: c, emissiveIntensity: k });
const ROT = 2.05; // the seats' ring radius
const disc = new T.Mesh(new T.CylinderGeometry(2.52, 2.62, 0.16, 128), slate("#14203f")); disc.position.y = -0.08; disc.receiveShadow = true; s.add(disc);
const inner = new T.Mesh(new T.CylinderGeometry(1.15, 1.2, 0.1, 96), slate("#1c2c58", 0.3)); inner.position.y = 0.05; inner.receiveShadow = true; s.add(inner);
const ring = (R: number, t: number, y: number, c: string, k: number) => { const m = new T.Mesh(new T.TorusGeometry(R, t, 12, 160), lit(c, k)); m.rotation.x = Math.PI / 2; m.position.y = y; s.add(m); };
ring(2.6, 0.03, -0.02, "#22e4ff", 1.0); ring(1.18, 0.024, 0.1, "#22e4ff", 1.0);
// Sixteen seats: a glossy ball in a player's colour on a metal cup; the players' own wheel colours (tokens.css).
const COLOURS = (window as unknown as { __wheel: string[] }).__wheel;
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * Math.PI * 2 + Math.PI / 16, x = Math.cos(a) * ROT, z = Math.sin(a) * ROT;
  const cup = new T.Mesh(new T.CylinderGeometry(0.23, 0.27, 0.1, 40), slate("#5b6c9a", 0.25, 0.9)); cup.position.set(x, 0.05, z); cup.castShadow = cup.receiveShadow = true; s.add(cup);
  const c = new T.Color(COLOURS[i]!);
  const ball = new T.Mesh(new T.SphereGeometry(0.235, 48, 32), new T.MeshPhysicalMaterial({ color: c, roughness: 0.16, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.04, emissive: c, emissiveIntensity: 0.12 }));
  ball.position.set(x, 0.29, z); ball.castShadow = true; s.add(ball);
  const g = new T.Mesh(new T.TorusGeometry(0.255, 0.012, 8, 48), lit("#" + c.getHexString(), 1.0)); g.rotation.x = Math.PI / 2; g.position.set(x, 0.105, z); s.add(g);
}
const him = await loadCaptain({ glow: 1.25, air: 0.7 });
const q = new URLSearchParams(location.search);
him.root.position.y = 0.1; him.root.rotation.y = Number(q.get("turn") ?? 0); him.root.scale.setScalar(Number(q.get("size") ?? 1.08));
him.pose((CAPTAIN_POSES as any)[q.get("pose") ?? "ease"], 0.6);
s.add(him.root);
r.render(s, cam);
(window as any).__png = r.domElement.toDataURL("image/png");
