/* Iron Wall, look B: the tanks, gun, shells and fire live in the repo's 3D engine (src/lib/three/), over a valley whose light was baked in Blender. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { createHost } from "@/lib/three/host";
import { cameraMatrices } from "@/lib/three/projection";
import { W, H, SS, frame, world, canvas, header, rng, lerp, done } from "./kit.js";
import { sky, sight } from "./bastion-sky.js";
window.__DUELZ_3D_FULL__ = true;
const A = "./assets/bastion/", FX = "./assets/fx/", cv = document.createElement("canvas"); cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%"; world().append(cv);
const host = createHost(cv, () => {}), { renderer, scene, camera } = host, L = new THREE.TextureLoader(), G = new GLTFLoader(), V = (x, y, z) => new THREE.Vector3(x, z, -y);
const PI = Math.PI, rad = (d) => (d * PI) / 180, gd = await (await fetch(A + "ground.json")).json();
const height = (x, y) => { const u = ((x - gd.x0) / (gd.x1 - gd.x0)) * (gd.nx - 1), v = ((y - gd.y0) / (gd.y1 - gd.y0)) * (gd.ny - 1), i = Math.max(0, Math.min(gd.nx - 2, Math.floor(u))), j = Math.max(0, Math.min(gd.ny - 2, Math.floor(v))), a = u - i, b = v - j, z = (p, q) => gd.z[q * gd.nx + p]; return lerp(lerp(z(i, j), z(i + 1, j), a), lerp(z(i, j + 1), z(i + 1, j + 1), a), b); };
const tex = async (u) => { const t = await L.loadAsync(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
/** A plate: a baked layer that fills the lens. */
function plate(t, sc, order, k = 1) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: t }, k: { value: k } }, vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }", fragmentShader: "uniform sampler2D t; uniform float k; varying vec2 v; void main(){ vec4 c=texture2D(t,v); c.rgb*=k; float l=dot(c.rgb,vec3(.3,.6,.1)); c.rgb=mix(vec3(l),c.rgb,1.12); gl_FragColor=c; }" })); m.frustumCulled = false; m.renderOrder = order; sc.add(m); return m; }
const back = new THREE.Scene(), near = new THREE.Scene(), wall = new THREE.Scene(), front = new THREE.Scene();
const cache = {}; const fx = async (n) => (cache[n] ??= await tex(FX + n + ".webp"));
const soft = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 12; i++) r.addColorStop(i / 12, `rgba(255,255,255,${Math.pow(1 - i / 12, 2.2)})`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
/** A puff, flame or glow facing us. */
async function puff(n, p, size, { rot = 0, a = 1, add = false, tint = "#ffffff", k = 1, sc = scene, depth = true, h = null } = {}) { const t = n === "soft" ? soft : await fx(n), m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: new THREE.Color(tint).multiplyScalar(k), transparent: true, opacity: a, rotation: rot, depthWrite: false, depthTest: depth, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false })); m.position.copy(p); const r = n === "soft" ? 1 : t.image.height / t.image.width; m.scale.set(size, h ?? size * r, 1); sc.add(m); return m; }
const glb = {}; const load = async (n) => { glb[n] ??= G.loadAsync(A + n + ".glb"); return (await glb[n]).scene.clone(true); };
/** A tank on the road. burnt: how charred (0..1). */
async function tank(kind, x, y, a, t, { burnt = 0, turret = null, lamps = true } = {}) {
  const o = await load(kind), g = new THREE.Group(), f = 1.6, zf = height(x + Math.sin(a) * f, y - Math.cos(a) * f), zb = height(x - Math.sin(a) * f, y + Math.cos(a) * f); g.add(o); g.position.copy(V(x, y, (zf + zb) / 2 - 0.05)); g.rotation.order = "YXZ"; g.rotation.y = a; g.rotation.x = -Math.atan2(zf - zb, 2 * f);
  let T = null; o.traverse((m) => { if (m.name === "turret") T = m; if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.material = m.material.clone(); m.material.envMapIntensity = 1.0; if (/lamp/.test(m.material.name)) { m.material.emissiveIntensity = lamps && !burnt ? 2.2 : 0; if (burnt) m.material.color.set("#222"); } else if (burnt) { m.material.color.multiplyScalar(1 - 0.80 * burnt); m.material.roughness = 1; } });
  T.rotation.y = t; scene.add(g); g.updateMatrixWorld(true);
  const s = { heavy: [6.2, 9.4], medium: [5.0, 7.6], scout: [4.2, 6.2] }[kind], sh = new THREE.Mesh(new THREE.PlaneGeometry(s[0], s[1]), new THREE.MeshBasicMaterial({ map: soft, color: 0x000000, transparent: true, opacity: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false })); sh.rotation.x = -PI / 2; const h = new THREE.Group(); h.add(sh); h.position.copy(g.position); h.position.y += 0.05; h.rotation.copy(g.rotation); scene.add(h);
  return { g, T, at: (p) => g.localToWorld(new THREE.Vector3(...p)), tAt: (p) => T.localToWorld(new THREE.Vector3(...p)) };
}
async function burning(p, s = 1, seed = 1, { smoke = 1, fire = 1 } = {}) {
  const r = rng(seed), q = (dx, dy, dz) => p.clone().add(new THREE.Vector3(dx * s, dy * s, dz * s));
  for (let i = 6; i >= 0; i--) await puff(i % 2 ? "smoke1" : "smoke0", q(-0.3 - i * 0.42 - i * i * 0.03, 1.3 + i * 1.05, -0.2 * i), (1.5 + i * 0.62) * s, { rot: r() * 6, a: (0.86 - i * 0.10) * smoke, tint: i < 2 ? "#c9977a" : "#c7a48f", k: 0.62 + i * 0.05 });
  await puff("soft", q(0, 0.5, 0.2), 5.2 * s, { tint: "#ff7a28", add: true, a: 0.55 * fire }); await puff("burn0", q(0.05, 0.85, 0.2), 2.0 * s * fire, { rot: r() - 0.5, add: true, k: 1.25 }); await puff("burn1", q(-0.4, 0.55, 0.4), 1.25 * s * fire, { rot: r() - 0.5, add: true, k: 1.2 });
  const l = new THREE.PointLight("#ff7a2a", 40 * s * s * fire, 9 * s); l.position.copy(q(0, 1.2, 0.8)); scene.add(l);
}
export async function battle(o) {
  const p = rad(16.7), c = cameraMatrices({ eye: [0, 6.2, 0], target: [0, 6.2 - Math.sin(p) * 30, -Math.cos(p) * 30], up: [0, 1, 0], fovY: 60, near: 0.2, far: 900 }, W, H); host.setCamera(c); renderer.setPixelRatio(SS); renderer.setSize(W, H, false); renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const s = canvas(W, H, SS); sky(s, { mode: "gold", sun: { x: 74, y: 92 } }); const st = new THREE.CanvasTexture(s.canvas); st.colorSpace = THREE.SRGBColorSpace; plate(st, back, -20); plate(await tex(A + "gold-land.webp"), back, -19, 1.35);
  // Light: the low sun at the left, a sky to reflect.
  const e = canvas(512, 256, 1), gr = e.createLinearGradient(0, 0, 0, 256); for (const [k, q] of [[0, "#7f9ed6"], [0.40, "#e2bfa0"], [0.49, "#ffd9a8"], [0.52, "#6d5136"], [1, "#3a2a1c"]]) gr.addColorStop(k, q); e.fillStyle = gr; e.fillRect(0, 0, 512, 256); const sg = e.createRadialGradient(256 - 120, 100, 0, 256 - 120, 100, 90); sg.addColorStop(0, "rgba(255,240,205,1)"); sg.addColorStop(1, "rgba(255,190,110,0)"); e.fillStyle = sg; e.fillRect(0, 0, 512, 256);
  const et = new THREE.CanvasTexture(e.canvas); et.mapping = THREE.EquirectangularReflectionMapping; et.colorSpace = THREE.SRGBColorSpace; const env = new THREE.PMREMGenerator(renderer).fromEquirectangular(et).texture;
  for (const q of [scene, front]) { q.environment = env; q.environmentIntensity = o.env ?? 0.45; const k = new THREE.DirectionalLight("#ffb678", o.sun ?? 6.0); k.position.copy(V(-19, 13, 12)); k.target.position.copy(V(0, 15, 0)); if (q === front) { k.position.copy(V(-8, -3, 9)); k.target.position.copy(V(0, 3, 4)); k.intensity *= 1.15; } k.castShadow = true; k.shadow.mapSize.set(4096, 4096); const m = q === front ? 4 : 26; Object.assign(k.shadow.camera, { left: -m, right: m, top: m, bottom: -m, near: 0.5, far: 90 }); k.shadow.bias = -0.0006; k.shadow.normalBias = 0.03; k.shadow.radius = 3; q.add(k, k.target); const f = new THREE.DirectionalLight("#b9ccff", 0.55); f.position.set(6, 8, 10); q.add(f); const b = new THREE.DirectionalLight("#ff9a5c", q === scene ? 2.6 : 0.8); b.position.copy(V(-16, 46, 13)); b.target.position.copy(V(0, 14, 0)); q.add(b, b.target); }
  scene.fog = new THREE.Fog("#d9a27c", 30, 330);
  const G0 = new THREE.PlaneGeometry(1, 1, gd.nx - 1, gd.ny - 1), P = G0.attributes.position; for (let j = 0; j < gd.ny; j++) for (let i = 0; i < gd.nx; i++) { const x = lerp(gd.x0, gd.x1, i / (gd.nx - 1)), y = lerp(gd.y0, gd.y1, j / (gd.ny - 1)), v = V(x, y, gd.z[j * gd.nx + i] + 0.015); P.setXYZ(j * gd.nx + i, v.x, v.y, v.z); } G0.computeVertexNormals(); const sm = new THREE.ShadowMaterial({ opacity: 0.62, side: THREE.DoubleSide, color: "#20130c" }); const gm = new THREE.Mesh(G0, sm); gm.receiveShadow = true; gm.renderOrder = -10; scene.add(gm);
  await o.field();
  plate(await tex(A + (o.wall ?? "gold-wall") + ".webp"), wall, 0, 1.4); for (const x of o.over ?? []) plate(await tex(A + x + ".webp"), wall, 1, 1.4);
  if (o.gun !== false) {
    const g = await load("wallgun"), h = new THREE.Group(); h.add(g); h.scale.setScalar(0.7); h.rotation.order = "YXZ"; h.position.copy(V(-0.05, 1.52, 4.36)); h.rotation.y = -(o.gun?.yaw ?? 0.09); h.rotation.x = (o.gun?.pitch ?? 0.03) - 0.2; g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); g.position.z = (o.gun?.recoil ?? 0); front.add(h); h.updateMatrixWorld(true); host.muzzle = h.localToWorld(new THREE.Vector3(0, 0, -3.5));
    const n = o.shells ?? 3; for (let i = 0; i < 5; i++) { const x = 0.55 + (-0.29 + i * 0.195) * 0.6; const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.035, 28), new THREE.MeshStandardMaterial({ color: "#39423a", roughness: 0.5, metalness: 0.4 })); cup.position.copy(V(x, 2.34, 4.155)); front.add(cup); if (i >= n) continue; const k = await load("shell"); k.scale.setScalar(0.6); k.position.copy(V(x, 2.34, 4.14)); k.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.material = m.material.clone(); m.material.envMapIntensity = 3.2; if (/brass/.test(m.material.name)) { m.material.color.set("#e8a83a"); m.material.roughness = 0.28; m.material.metalness = 0.85; m.material.map = null; } } }); front.add(k); }
    const tr = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.18), new THREE.MeshStandardMaterial({ color: "#4a5448", roughness: 0.55, metalness: 0.35 })); tr.position.copy(V(0.61, 2.34, 4.13)); tr.castShadow = true; front.add(tr);
  }
  await o.near?.();
  const cp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType, samples: 4 })); cp.setPixelRatio(1); cp.setSize(W * SS, H * SS); cp.addPass(new RenderPass(back, camera)); for (const q of [scene, wall, front, near]) { const r = new RenderPass(q, camera); r.clear = false; r.clearDepth = true; cp.addPass(r); }
  cp.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), o.bloom ?? 0.35, 0.6, 0.93)); cp.addPass(new OutputPass()); cp.render();
  const u = canvas(); if (o.sight) sight(u, ...o.sight); const v = u.createRadialGradient(W / 2, H * 0.46, 260, W / 2, H * 0.5, 560); v.addColorStop(0, "rgba(20,8,4,0)"); v.addColorStop(1, "rgba(20,8,4,0.38)"); u.fillStyle = v; u.fillRect(0, 0, W, H); u.canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%"; world().append(u.canvas);
}
const HD = (o) => header({ id: "bastion", name: "Iron Wall", ...o });
const C = gd.cast;
/** The cannon charging: the barrel's mouth heating, air drawn in. */
async function charge(t, k = 1) { const m = t.tAt([0, globalThis.MY ?? 0.36, 5.0]); await puff("soft", m, 1.9 * k, { tint: "#ff3a0a", add: true, a: 0.55, depth: false }); await puff("soft", m, 0.8 * k, { tint: "#ff8a2a", add: true, a: 0.9, k: 1.4, depth: false }); await puff("soft", m, 0.34 * k, { tint: "#fff2cc", add: true, k: 1.8, depth: false }); const l = new THREE.PointLight("#ff6a20", 7 * k, 5); l.position.copy(m).add(new THREE.Vector3(0, -0.1, 0.5)); scene.add(l); }
const FR = {
  async b() {
    await HD({ score: 84, left: 0.52 });
    await battle({ shells: 3, sight: [225, 415], async field() { const h = await tank(...C[0]); await tank(...C[1]); const m = await tank(...C[2]); const k = await tank(...C[3], { burnt: 0.75 }); await burning(k.at([0, 1.5, 0]), 1.0, 3); await charge(h); void m; } });
  },
};
export { FR, HD, C, tank, burning, charge, puff, V, scene, near, front, wall, height, load, host, THREE };
