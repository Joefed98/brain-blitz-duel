// Round 2: the 3D kit every arena shares. Pictures only; no app code is imported. three.js is served from node_modules.
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { CAST, col, inkOf } from "./cast.js";
import { mix, rand } from "../../source/kit.js";
export { T, mix, rand };
export const V = (x, y = 0, z = 0) => new T.Vector3(x, y, z);
export const std = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0, ...o });
/** An unlit colour pushed past white, so the bloom catches it. */
export const lit = (c, k = 1.6, o = {}) => { const m = new T.MeshBasicMaterial({ color: c, ...o }); m.color.multiplyScalar(k); return m; };
export function canvasTex(w, h, draw, repeat) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); } return t; }
export const mesh = (geo, mat, x = 0, y = 0, z = 0, { cast = true, get = true } = {}) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = get; return m; };

const FRAME = { obsidian: ["#1d1b28", 0.8, 0.25], "neon-circuit": ["#39F3FF", 0, 0.4], diamond: ["#BFE6F5", 0.35, 0.3], silver: ["#C9D2E0", 0.9, 0.28], bronze: ["#B9763F", 0.9, 0.35], plain: ["#EEF2FF", 0, 0.5] };
const loader = new T.TextureLoader(), arts = {}, lids = {};
export async function loadArt(ids) { await Promise.all([...new Set(ids.map((i) => CAST[i].art).filter(Boolean))].map(async (a) => { const t = await loader.loadAsync(`assets/art/${a}.webp`); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.MirroredRepeatWrapping; t.repeat.set(2, 1); t.offset.set(0.62, 0); t.anisotropy = 8; arts[a] = t; })); }
const lidTex = (id) => (lids[id] ??= canvasTex(256, 256, (g) => { g.fillStyle = col(id); g.fillRect(0, 0, 256, 256); g.fillStyle = inkOf(id); const s = CAST[id].mark ?? CAST[id].name[0]; g.font = `900 ${s.length > 1 ? 138 : 188}px Archivo`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, 128, 140); }));
const G = {
  body: new T.LatheGeometry([[0, 0.1], [0.36, 0.1], [0.45, 0.18], [0.485, 0.34], [0.485, 0.66], [0.45, 0.76], [0.34, 0.8], [0.16, 0.81], [0.16, 0.86], [0, 0.86]].map(([x, y]) => new T.Vector2(x, y)), 40),
  band: new T.CylinderGeometry(0.497, 0.497, 0.24, 40, 1, true), lid: new T.CylinderGeometry(0.5, 0.5, 0.13, 48), face: new T.CircleGeometry(0.455, 48), rim: new T.TorusGeometry(0.49, 0.06, 14, 56),
  ball: new T.SphereGeometry(1, 24, 18), halo: new T.RingGeometry(0.62, 0.76, 48),
};
/** A player: a squat battery cell with a tilted cap. The cap is the player's own disc (colour and initial), its rim is their frame, the band round the middle is their card art. */
export function cell(id, { yaw = 0, lean = 0, dir = 0, up = 0, s = 1, squash = 1, halo = true, arms = 0, capTilt = 0.62, dead = 0, spin = 0, lift = 0 } = {}) {
  const p = CAST[id], c = dead ? mix(col(id), "#20263c", dead) : col(id), root = new T.Group(), b = new T.Group(), body = std(c, { roughness: 0.42 });
  b.add(mesh(G.body, body));
  b.add(mesh(G.band, p.art ? std("#ffffff", { map: arts[p.art], roughness: 0.4, emissive: "#ffffff", emissiveMap: arts[p.art], emissiveIntensity: 0.35 }) : std(mix(col(id), "#ffffff", 0.55)), 0, 0.33));
  for (const sx of [-1, 1]) {
    const e = mesh(G.ball, std("#ffffff", { roughness: 0.2, emissive: "#ffffff", emissiveIntensity: 0.12 }), sx * 0.165, 0.62, 0.425); e.scale.set(0.105, 0.135, 0.07); b.add(e);
    const q = mesh(G.ball, std("#070709", { roughness: 0.15 }), sx * 0.155, 0.615, 0.482); q.scale.set(0.05, 0.075, 0.03); b.add(q);
    const h = mesh(G.ball, std(mix(c, "#ffffff", 0.12), { roughness: 0.45 }), sx * (0.6 + arms * 0.04), 0.36 + arms * 0.62, 0.12 + (arms ? 0 : 0.06)); h.scale.setScalar(0.145); b.add(h);
    const f = mesh(G.ball, std("#141a30"), sx * 0.2, 0.075, 0.09); f.scale.set(0.15, 0.09, 0.21); b.add(f);
  }
  b.rotation.y = yaw;
  const cap = new T.Group(), [fc, fm, fr] = FRAME[p.frame ?? "plain"];
  const lid = mesh(G.lid, std(mix(c, "#0a1024", 0.25))), face = mesh(G.face, new T.MeshBasicMaterial({ map: lidTex(id), toneMapped: false, color: dead ? "#777f99" : "#ffffff" }), 0, 0.071), rim = mesh(G.rim, p.frame === "neon-circuit" ? lit(fc, 1.2) : std(fc, { metalness: fm, roughness: fr }), 0, 0.05);
  face.rotation.x = rim.rotation.x = -Math.PI / 2; cap.add(lid, face, rim); cap.position.y = 1.08; cap.rotation.x = capTilt;
  const tip = new T.Group(); tip.add(b, cap); tip.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash)); tip.position.y = lift;
  const ax = V(Math.sin(dir), 0, Math.cos(dir)); tip.quaternion.setFromAxisAngle(V(ax.z, 0, -ax.x), lean); if (spin) tip.rotateY(spin);
  if (halo) { const h = new T.Mesh(G.halo, lit(col(id), 1.05, { transparent: true, opacity: 0.95, side: T.DoubleSide })); h.rotation.x = -Math.PI / 2; h.position.y = 0.025; root.add(h); }
  root.add(tip); root.scale.setScalar(s); root.position.y = up; root.userData.id = id; return root;
}
/** Direction → yaw: a player looking along (x, z). */
export const face = (x, z) => Math.atan2(x, z);

/** A glowing tube through points. */
export function wire(pts, c, r = 0.05, k = 1.8, closed = false) { const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, closed, "centripetal"), Math.max(24, pts.length * 14), r, 8, closed), lit(c, k)); return m; }
export function jag(a, b, seed, amp = 0.4, n = 12) { const r = rand(seed), d = b.clone().sub(a), u = V(d.y, -d.x, 0).normalize(), w = V(0, 0, 1); return Array.from({ length: n + 1 }, (_, i) => a.clone().addScaledVector(d, i / n).addScaledVector(u, i && i < n ? (r() - 0.5) * 2 * amp : 0).addScaledVector(w, i && i < n ? (r() - 0.5) * amp : 0)); }
export function bolt(a, b, seed, r = 0.06, c = "#ffffff", k = 2.2, amp = 0.45) { const g = new T.Group(), p = jag(a, b, seed, amp); for (let i = 1; i < p.length; i++) { const m = new T.Mesh(new T.CylinderGeometry(r, r, p[i].distanceTo(p[i - 1]) + r, 6), lit(c, k)); m.position.copy(p[i]).add(p[i - 1]).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1), p[i].clone().sub(p[i - 1]).normalize()); g.add(m); } return g; }
const spriteTex = (() => { let t; return () => (t ??= canvasTex(128, 128, (g) => { const f = g.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, "rgba(255,255,255,1)"); f.addColorStop(0.3, "rgba(255,255,255,.5)"); f.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = f; g.fillRect(0, 0, 128, 128); })); })();
export function puff(p, size, c = "#ffffff", o = 0.8, add = true) { const s = new T.Sprite(new T.SpriteMaterial({ map: spriteTex(), color: c, opacity: add ? o * 0.6 : o, transparent: true, depthWrite: false, depthTest: !add, blending: add ? T.AdditiveBlending : T.NormalBlending })); s.position.copy(p); s.scale.setScalar(size); return s; }
/** Shards thrown out from a point. */
export function shards(p, n, c, seed, reach = 1.6, size = 0.14, up = 1.4) { const g = new T.Group(), r = rand(seed), geo = new T.TetrahedronGeometry(1); for (let i = 0; i < n; i++) { const a = r() * 6.283, d = reach * (0.3 + r() * 0.7), m = mesh(geo, Array.isArray(c) ? c[i % c.length] : c, p.x + Math.cos(a) * d, p.y + 0.1 + r() * up, p.z + Math.sin(a) * d); m.scale.setScalar(size * (0.5 + r())); m.rotation.set(r() * 6, r() * 6, r() * 6); g.add(m); } return g; }
/** A flat shape lying on the floor. */
export function decal(shape, c, o = 0.4, y = 0.03, k = 1) { const m = new T.Mesh(shape instanceof T.Shape ? new T.ShapeGeometry(shape, 48) : shape, lit(c, k, { transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; }
/** A curved arrow or streak behind something moving fast, on the floor. */
export function trail(a, b, c, w = 0.45, o = 0.75, y = 0.04) { const d = b.clone().sub(a), l = Math.hypot(d.x, d.z), n = [-d.z / l * w, d.x / l * w], g = new T.BufferGeometry(), C = new T.Color(c); g.setAttribute("position", new T.Float32BufferAttribute([a.x, y, a.z, b.x + n[0], y, b.z + n[1], b.x - n[0], y, b.z - n[1]], 3)); g.setAttribute("color", new T.Float32BufferAttribute([C.r, C.g, C.b, 0, C.r, C.g, C.b, o, C.r, C.g, C.b, o], 4)); return new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false })); }

export function sky(stops, extra) { return canvasTex(960, 472, (g, w, h) => { const f = g.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => f.addColorStop(o, c)); g.fillStyle = f; g.fillRect(0, 0, w, h); extra?.(g, w, h); }); }
/** Renders a scene to a canvas in `root`. cam: { at, look, fov }. Returns project(v) → [x, y] in frame pixels. */
export function shoot(root, w, h, scene, cam, { x = 0, y = 0, bloom = [0.4, 0.45, 1.05], exposure = 1, env = 0.35, clear = false, key = {}, hemi = {} } = {}) {
  const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: clear }); R.setPixelRatio(devicePixelRatio); R.setSize(w, h);
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = exposure;
  R.domElement.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px`; root.append(R.domElement);
  const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = env;
  const k = new T.DirectionalLight(key.c ?? "#ffffff", key.i ?? 1.7); k.position.set(...(key.at ?? [-6, 14, 7])); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); const q = key.size ?? 12; Object.assign(k.shadow.camera, { left: -q, right: q, top: q, bottom: -q, near: 0.5, far: 60 }); k.shadow.bias = -0.0006; k.shadow.normalBias = 0.03; k.shadow.radius = 5; scene.add(k);
  scene.add(new T.HemisphereLight(hemi.a ?? "#dfe6ff", hemi.b ?? "#1a2040", hemi.i ?? 0.7));
  const C = new T.PerspectiveCamera(cam.fov ?? 30, w / h, 0.1, 400); C.position.set(...cam.at); if (cam.up) C.up.set(...cam.up); C.lookAt(...cam.look); C.updateMatrixWorld(); if (cam.shift) C.setViewOffset(w, h, cam.shift[0], cam.shift[1], w, h);
  if (clear) R.render(scene, C);
  else { const rt = new T.WebGLRenderTarget(w * devicePixelRatio, h * devicePixelRatio, { type: T.HalfFloatType, samples: 4 }), fx = new EffectComposer(R, rt); fx.addPass(new RenderPass(scene, C)); if (bloom) fx.addPass(new UnrealBloomPass(new T.Vector2(w, h), ...bloom)); fx.addPass(new OutputPass()); fx.render(); }
  return (v) => { const p = v.clone().project(C); return [x + ((p.x + 1) / 2) * w, y + ((1 - p.y) / 2) * h]; };
}
