/** Swerve's race on its own course: today's ship, rocks, nebula and planet, built in 3D so that the ship can roll, flip and turn any way. Metres. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as T from "three";
import type { Scene } from "../_rig/mech";
import { clamp, ease, type G, mix, rand } from "../_rig/kit";
import { header, load, type Run, say } from "../_rig/runs";
import { add, course, cross, dot, len, line, P, type Rock, type S, sub, unit, type V } from "./model";
import cuts from "./cuts.json";

interface Cut { id: string; who: string; seed: number; level?: "normal" | "expert"; from: number; secs: number; plain?: boolean }
let cut: Cut, run: Run, c: ReturnType<typeof course>, L: ReturnType<typeof line>;
const W = 390, Hh = 792, TOP = 52;
const tex = async (n: string) => { const t = await new T.TextureLoader().loadAsync(`/action/swerve/${n}.webp`); t.colorSpace = T.SRGBColorSpace; return t; };
const [nebula, planet, teal0, teal1, teal2, iron0, iron1, fire, burn] = await Promise.all(["nebula", "planet", "teal0", "teal1", "teal2", "iron0", "iron1", "fire0", "burn0"].map(tex)) as T.Texture[];
const canvas = document.createElement("canvas"), gl = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }), scene = new T.Scene(), cam = new T.PerspectiveCamera(74, W / Hh, 0.5, 4000);
gl.setPixelRatio(devicePixelRatio); gl.setSize(W, Hh, false); gl.outputColorSpace = T.SRGBColorSpace;
const FOG = "#241258"; scene.fog = new T.Fog(FOG, 120, 620);
const soft = (inner: string, outer: string) => { const q = document.createElement("canvas"); q.width = q.height = 128; const g = q.getContext("2d")!, f = g.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, inner); f.addColorStop(0.35, outer); f.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = f; g.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(q); t.colorSpace = T.SRGBColorSpace; return t; };
const GLOW = soft("rgba(255,255,255,1)", "rgba(120,200,255,.55)"), WHITE = soft("rgba(255,255,255,1)", "rgba(255,255,255,.5)");

/* The sky: today's nebula all the way round, stars, the ringed planet. */
const sky = new T.Group(); {
  nebula!.wrapS = nebula!.wrapT = T.MirroredRepeatWrapping; nebula!.repeat.set(8, 2);
  const dome = new T.Mesh(new T.SphereGeometry(1800, 48, 32), new T.MeshBasicMaterial({ map: nebula!, side: T.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -10; sky.add(dome);
  const R = rand(5), p: number[] = [], q: number[] = []; for (let i = 0; i < 2600; i++) { const u = R() * 2 - 1, a = R() * 6.283, r = Math.sqrt(1 - u * u); p.push(r * Math.cos(a) * 1700, u * 1700, r * Math.sin(a) * 1700); const b = 0.35 + R() * 0.65; q.push(b * 0.9, b * 0.86, b); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("color", new T.Float32BufferAttribute(q, 3)); const m = new T.Points(g, new T.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, fog: false, transparent: true, depthWrite: false })); m.renderOrder = -9; sky.add(m);
  for (const [x, y, z, s] of [[0.32, 0.36, 1, 620], [-1, 0.25, -0.2, 420], [1, -0.35, 0.3, 380]] as const) { const o = new T.Sprite(new T.SpriteMaterial({ map: planet!, fog: false, transparent: true, depthWrite: false })), d = unit([x, y, z]); o.position.set(-d[0] * 1500, d[1] * 1500, d[2] * 1500); const im = planet!.image as any; o.scale.set(s, (s * im.height) / im.width, 1); o.renderOrder = -8; sky.add(o); }
} scene.add(sky);
scene.add(new T.HemisphereLight("#cdbcff", "#2a1760", 1.7)); const sun = new T.DirectionalLight("#fff2dc", 3.2); scene.add(sun, sun.target);
/** The course's x runs right on the screen as it is flown into z, so the 3D world is mirrored in x. */
const v3 = (p: V) => new T.Vector3(-p[0], p[1], p[2]);

/* Today's rocks: the baked pictures laid round a real, uneven ball. */
const rockGeo = [0, 1, 2].map((k) => { const g = new T.IcosahedronGeometry(1, 12), p = g.getAttribute("position"), uv = new Float32Array(p.count * 2), n = new T.Vector3(), f = (x: number, y: number, z: number, s: number) => Math.sin(x * 2.3 * s + k) * Math.sin(y * 2.9 * s + k * 2) + Math.sin(z * 2.6 * s + k * 3) * Math.sin((x + y) * 1.9 * s); for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(p, i); uv[i * 2] = 0.5 + n.x * 0.485; uv[i * 2 + 1] = 0.5 + n.y * 0.485; const d = 1 + 0.045 * f(n.x, n.y, n.z, 1) + 0.02 * f(n.y, n.z, n.x, 2.6); p.setXYZ(i, n.x * d, n.y * d, n.z * d); } g.setAttribute("uv", new T.BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; });
const rockMat = (m: T.Texture) => new T.MeshBasicMaterial({ map: m, color: "#ffffff" }), TEAL = [teal0!, teal1!, teal2!].map(rockMat), IRON = [iron0!, iron1!].map(rockMat), rim = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: new T.Color("#7a5cff") }, a: { value: 0.55 } }, vertexShader: "varying vec3 n; varying vec3 e; varying float d; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); n = normalize(normalMatrix*normal); e = normalize(-p.xyz); d = -p.z; gl_Position = projectionMatrix*p; }", fragmentShader: "varying vec3 n; varying vec3 e; varying float d; uniform vec3 k; uniform float a; void main(){ float f = pow(1.-max(0.,dot(n,e)),2.4); float up = .45+.55*clamp(n.y*.6-n.x*.6+.4,0.,1.); gl_FragColor = vec4(k*f*up*a*(1.-smoothstep(120.,560.,d)),1.); }" });
let rocks = new T.Group(); scene.add(rocks);
function layRocks() {
  scene.remove(rocks); rocks = new T.Group(); const pts = L.posts.map((p) => p.p);
  c.rocks.forEach((r, i) => { let best = 1e9, at = 0; pts.forEach((p, j) => { const d = len(sub(p, r.p)); if (d < best) { best = d; at = j; } }); const back = v3(pts[Math.max(0, at - 1)]!), m = new T.Mesh(rockGeo[i % 3]!, (r.kind === "teal" ? TEAL : IRON)[i % (r.kind === "teal" ? 3 : 2)]!); m.position.copy(v3(r.p)); m.scale.setScalar(r.r); m.lookAt(back); m.rotateZ(((i * 1.7) % 1.2) - 0.6); const e = new T.Mesh(rockGeo[i % 3]!, rim); e.scale.setScalar(1.012); m.add(e); m.userData.rock = r; rocks.add(m); });
  // The way: small lights in pairs along every way through, and brackets at a slot (roll) or a ridge (flip).
  const dots: number[] = [], col: number[] = []; c.parts.forEach((part, i) => part.ways.forEach((w, wi) => { let a: V = i ? c.parts[i - 1]!.ways[0]!.posts.at(-1)!.p : [0, 0, 0]; for (const o of w.posts) { const n = Math.round(len(sub(o.p, a)) / 13), side = unit(cross([0, 1, 0], sub(o.p, a))); for (let k = 0; k < n; k++) for (const e of [-1, 1]) { const q = add(add(a, sub(o.p, a), k / n), side, e * 4.6); dots.push(-q[0], q[1] - 2.4, q[2]); const h = wi === 0 ? [0.45, 0.95, 1] : wi === 1 ? [1, 0.84, 0.4] : [1, 0.55, 0.85]; col.push(...h); } a = o.p; } }));
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(dots, 3)); g.setAttribute("color", new T.Float32BufferAttribute(col, 3)); const wm = new T.PointsMaterial({ map: WHITE, size: 2, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }); wm.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <logdepthbuf_vertex>", "gl_PointSize = clamp(gl_PointSize, 6.0, 26.0);\n#include <logdepthbuf_vertex>"); }; const way = new T.Points(g, wm); way.frustumCulled = false; rocks.add(way);
  c.parts.forEach((part, i) => part.ways.forEach((w) => w.posts.forEach((o, j) => { const pre = j ? w.posts[j - 1]!.p : i ? c.parts[i - 1]!.ways[0]!.posts.at(-1)!.p : ([0, 0, 0] as V), dir = sub(o.p, pre); if (o.kind === "slot" || o.kind === "ridge") { const k = o.kind === "slot", s = new T.Shape(); const w0 = k ? 2.7 : 13, h0 = k ? 7.5 : 4.4; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { const q = new T.Mesh(new T.BoxGeometry(1.1, 0.13, 0.13), new T.MeshBasicMaterial({ color: "#FFC83D", fog: false })), u = q.clone(); (u as any).geometry = new T.BoxGeometry(0.13, 1.6, 0.13); const h = new T.Object3D(); h.position.copy(v3(o.p)); h.lookAt(v3(add(o.p, dir))); q.position.set(x * w0 - x * 0.55, y * h0 + (k ? 0 : 3.5), 0); u.position.set(x * w0, y * h0 - y * 0.8 + (k ? 0 : 3.5), 0); h.add(q, u); rocks.add(h); } void s; } })));
  // The finish.
  const f = new T.Mesh(new T.TorusGeometry(16, 0.7, 10, 60), new T.MeshBasicMaterial({ color: "#FFC83D", fog: false })); f.position.copy(v3(pts.at(-1)!)); rocks.add(f); scene.add(rocks);
}

/* The ship: today's orange delta, 6.2 m across, its nose to +z. */
const ship = new T.Group(), hull = new T.Group(); ship.add(hull); scene.add(ship);
const skin = (() => { const q = document.createElement("canvas"); q.width = 1024; q.height = 1024; const g = q.getContext("2d")!, R = rand(9); const f = g.createLinearGradient(0, 0, 0, 1024); f.addColorStop(0, "#ffb63a"); f.addColorStop(0.6, "#f39a1c"); f.addColorStop(1, "#cf6f10"); g.fillStyle = f; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() > 0.5 ? "255,220,140" : "120,50,0"},${0.03 + R() * 0.07})`; g.fillRect(R() * 1024, R() * 1024, 4 + R() * 60, 2 + R() * 8); }
  // x: -3.4..3.4 m across, y: nose (0) to tail (1024) over 5.2 m.
  const X = (m: number) => 512 + m * 150, Y = (z: number) => (2.8 - z) * 197; g.strokeStyle = "#26140a"; g.lineCap = "round";
  const l = (w: number, ...p: number[]) => { for (const e of [-1, 1]) { g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? "lineTo" : "moveTo"](X(e * p[i]!), Y(p[i + 1]!)); g.stroke(); } };
  l(9, 0.32, 2.4, 0.5, 0.2, 0.42, -1.9); l(7, 1.15, 1.5, 1.15, -1.9); l(7, 1.95, 0.7, 1.95, -2); l(6, 2.6, 0, 2.6, -2.1); l(5, 0.5, 0.2, 1.15, 0.1, 1.95, -0.5, 2.6, -0.9, 3.2, -1.2); l(5, 0.5, -1, 1.15, -1.05, 1.95, -1.3, 2.6, -1.5); l(16, 0, 2.7, 1.6, 1.15, 3.1, -0.55);
  for (const e of [-1, 1]) { g.fillStyle = "#1c1008"; for (let i = 0; i < 5; i++) g.fillRect(X(e * 1.55) - 34, Y(-0.35 - i * 0.12), 68, 11); g.save(); g.translate(X(e * 2.28), Y(-0.75)); g.fillStyle = "#c23c14"; g.fillRect(-22, -20, 44, 40); g.fillStyle = "#1c1008"; g.fillRect(-22, -5, 44, 8); g.restore(); g.fillStyle = "#ffe08a"; g.fillRect(X(e * 3) - 10, Y(-1.6), 20, 40); }
  g.fillStyle = "#1a2440"; g.beginPath(); g.moveTo(X(-0.24), Y(0.3)); g.lineTo(X(0.24), Y(0.3)); g.lineTo(X(0.3), Y(-1.8)); g.lineTo(X(-0.3), Y(-1.8)); g.fill(); g.fillStyle = "#e9eef8"; for (let i = 0; i < 6; i++) g.fillRect(X(-0.17), Y(0.05 - i * 0.29), X(0.17) - X(-0.17), 24);
  const t = new T.CanvasTexture(q); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; })();
{ // the wing: a real aerofoil, thick at its middle, thin at its tips
  const U = 40, C = 16, half = 3.1, lead = (u: number) => 2.6 - 3.3 * Math.pow(Math.abs(u), 0.92), tail = (u: number) => -1.75 - 0.55 * Math.abs(u) + (Math.abs(u) < 0.3 ? 0.25 * (1 - Math.abs(u) / 0.3) : 0), pos: number[] = [], uv: number[] = [], ix: number[] = [];
  for (const top of [1, -1]) { const o = pos.length / 3; for (let i = 0; i <= U; i++) for (let j = 0; j <= C; j++) { const u = (i / U) * 2 - 1, k = j / C, z = mix(lead(u), tail(u), k), h = (0.62 * Math.pow(1 - Math.abs(u), 1.7) + 0.09) * Math.pow(Math.sin(Math.PI * clamp(k * 0.86 + 0.07)), 0.62); pos.push(u * half, h * (top > 0 ? 1 : 0.55) * top - 0.16 * Math.abs(u) ** 2, z); uv.push(0.5 + (u * half * 150) / 1024, 1 - ((2.8 - z) * 197) / 1024); } for (let i = 0; i < U; i++) for (let j = 0; j < C; j++) { const a = o + i * (C + 1) + j, b = a + C + 1; ix.push(...(top > 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); hull.add(new T.Mesh(g, new T.MeshPhongMaterial({ map: skin, shininess: 70, specular: "#6b5230", side: T.DoubleSide })));
  const navy = new T.MeshPhongMaterial({ color: "#1b2b52", shininess: 140, specular: "#9fc4ff" }), dome = new T.Mesh(new T.SphereGeometry(0.36, 24, 16), navy); dome.scale.set(1, 0.85, 2); dome.position.set(0, 0.42, 1.05); hull.add(dome);
  const tipm = new T.MeshPhongMaterial({ color: "#e9eef8", emissive: "#8fa8d8", emissiveIntensity: 0.5 }), nose = new T.Mesh(new T.SphereGeometry(0.13, 12, 8), tipm); nose.position.set(0, 0, 2.65); hull.add(nose);
  for (const e of [-1, 1]) { const pod = new T.Mesh(new T.CylinderGeometry(0.42, 0.5, 1.5, 24).rotateX(Math.PI / 2), navy); pod.position.set(e * 0.72, 0.16, -1.5); const ring = new T.Mesh(new T.TorusGeometry(0.47, 0.07, 10, 28), new T.MeshPhongMaterial({ color: "#5b6d96", shininess: 120 })); ring.position.set(e * 0.72, 0.16, -2.25); const fin = new T.Mesh(new T.BoxGeometry(0.07, 0.75, 0.7), new T.MeshPhongMaterial({ color: "#1a2440" })); fin.position.set(e * 1.95, 0.4, -1.4); const tip = new T.Mesh(new T.BoxGeometry(0.16, 0.16, 0.7), tipm); tip.position.set(e * 3.1, -0.16, -1.2); hull.add(pod, ring, fin, tip); }
}
const flameTex = (() => { const q = document.createElement("canvas"); q.width = 32; q.height = 256; const g = q.getContext("2d")!; for (let y = 0; y < 256; y++) { const k = y / 256, f = g.createLinearGradient(0, 0, 32, 0), a = Math.pow(1 - k, 1.4), h = 0.5 * (1 - k * 0.72); f.addColorStop(clamp(0.5 - h), "rgba(40,110,255,0)"); f.addColorStop(clamp(0.5 - h * 0.45), `rgba(70,160,255,${a * 0.85})`); f.addColorStop(0.5, `rgba(235,250,255,${a})`); f.addColorStop(clamp(0.5 + h * 0.45), `rgba(70,160,255,${a * 0.85})`); f.addColorStop(clamp(0.5 + h), "rgba(40,110,255,0)"); g.fillStyle = f; g.fillRect(0, y, 32, 1); } const t = new T.CanvasTexture(q); t.colorSpace = T.SRGBColorSpace; return t; })();
const flames: T.Object3D[] = [], cores: T.Mesh[] = [], halos: T.Sprite[] = []; for (const e of [-1, 1]) { const f = new T.Group(); for (const r of [0, Math.PI / 2]) { const m = new T.Mesh(new T.PlaneGeometry(1, 1).translate(0, -0.5, 0).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ map: flameTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); m.rotation.z = r; f.add(m); } f.position.set(e * 0.72, 0.16, -2.28); flames.push(f); const k = new T.Mesh(new T.CircleGeometry(0.4, 24).rotateY(Math.PI), new T.MeshBasicMaterial({ color: "#ffffff", fog: false })); k.position.set(e * 0.72, 0.16, -2.27); cores.push(k); const h = new T.Sprite(new T.SpriteMaterial({ map: GLOW, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); h.position.set(e * 0.72, 0.16, -2.5); halos.push(h); hull.add(f, k, h); }
const fx = new T.Group(); scene.add(fx); const R0 = rand(3), DUST = Array.from({ length: 260 }, () => [R0(), R0(), R0()] as V);

export const ready = async (id: string) => { cut = (cuts as Cut[]).find((q) => q.id === id)!; run = await load("swerve", cut.level ?? "normal", cut.who, cut.seed); c = course(cut.level ?? "normal"); const take = c.parts.map((p, i) => { if (run.take) return Math.min(p.ways.length - 1, run.take[i] ?? 0); if (p.ways.length < 2) return 0; const t0 = i ? run.splits[i - 1] ?? 0 : 0, t1 = run.splits[i] ?? run.states.length / 60, m = run.states[Math.round(((t0 + t1) / 2) * 60)]?.p as V; let b = 0, bd = 1e9; p.ways.forEach((w, k) => { const d = Math.min(...w.posts.map((o) => len(sub(o.p, m)))); if (d < bd) { bd = d; b = k; } }); return b; }); L = line(c, take); layRocks(); looks.clear(); };
const of = (t: number): S => run.states[clamp(Math.round((cut.from + t) * 60), 0, run.states.length - 1)];
/** Where the camera looks: the course the ship is really on, drawn toward the next places on the course; smooth, and never turned by the nose. */
const looks = new Map<number, V>();
function want(t: number): V { const s = of(t), vd = s.hold > 0 || len(s.v) < 4 ? s.n : unit(s.v), i = s.i, a = L.posts[i]!.p, b = L.posts[Math.min(L.posts.length - 1, i + 1)]!.p, da = len(sub(a, s.p)), near = clamp(1 - da / 85), to = unit(add(add([0, 0, 0], unit(sub(a, s.p)), 1 - near * 0.8), unit(sub(b, s.p)), near * 0.8 + 0.001)); return unit(add(add([0, 0, 0], vd, 0.42), to, 0.58)); }
function look(t: number): V { const k = Math.round(t * 60), g = looks.get(k); if (g) return g; let o: V = [0, 0, 0]; for (let i = 0; i < 44; i++) o = add(o, want((k - i) / 60), Math.exp(-i / 13)); o = unit(o); looks.set(k, o); return o; }
const frame = (d: V) => { const r = unit(cross([0, 1, 0], d)); return { r, u: unit(cross(d, r)) }; };
const crash = (t: number) => { let i = 0; while (i < 110 && of(t - i / 60).hold > 0) i++; return i / 60; };
const angle = (a: V, b: V) => Math.acos(clamp(dot(a, b), -1, 1));

function draw(t: number) {
  const s = of(t), d = look(t), F = frame(d), v = len(s.v), bst = ease(s.boost, 0, 0.25), down = s.hold > 0, ca = down ? crash(t) : 0;
  // Bank into the turn, from how the nose swings.
  const p0 = of(t - 0.14), p1 = of(t + 0.02), sw = sub(p1.n, p0.n), bank = down ? 0 : clamp(dot(sw, F.r) * 3.1, -1.05, 1.05), nose = s.n;
  const rk = s.roll > 0 ? 1 - s.roll / P.roll : 0, roll = s.roll > 0 ? (rk < 0.5 ? 2 * rk * rk : 1 - 2 * (1 - rk) ** 2) * 6.283 * s.rollDir : 0, fk = s.flip > 0 ? 1 - s.flip / P.flip : 0, flip = s.flip > 0 ? (fk * fk * (3 - 2 * fk)) * 6.283 : 0;
  const f = v3(nose).normalize(), up0 = v3(Math.abs(dot(nose, F.u)) > 0.97 ? add(F.u, d, -Math.sign(dot(nose, F.u))) : F.u), left = new T.Vector3().crossVectors(up0, f).normalize(), up = new T.Vector3().crossVectors(f, left);
  ship.position.copy(v3(s.p)); ship.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(left, up, f)); hull.rotation.set(-flip, 0, 0); hull.rotateZ(bank + roll);
  if (down) { const all = ca + s.hold, w = 1 - ease(ca, all - 0.3, all); hull.rotation.set(7 * (1 - Math.exp(-1.7 * ca)) * w, 5 * (1 - Math.exp(-1.7 * ca)) * w, 4 * ca * w); }
  // Flames: long when the engine burns, longer on a boost, none at all in a drift.
  const on = !down && s.on, kick = s.bite > 0 ? 1.5 : 1, fl = on ? (2.6 + 4.2 * bst) * kick * (0.92 + 0.08 * Math.sin(t * 95)) : 0; flames.forEach((q) => { q.visible = on; q.scale.set(0.95 + bst * 0.35, 0.95 + bst * 0.35, Math.max(0.01, fl)); }); cores.forEach((q) => (q.material as any).color.set(on ? "#ffffff" : down ? "#1a1020" : "#20406e")); halos.forEach((q) => { q.visible = on; q.scale.setScalar((2.1 + bst * 2) * kick); });
  // The camera: behind on the line it is flying, a little above; it leans a sixth of a roll and rises half of a flip.
  const hop = s.flip > 0 ? P.hop * Math.sin(Math.PI * fk) : 0, back = 17.5 + 3.5 * bst + clamp((v - 58) / 40) * 2, lean = bank * 0.22 + (s.roll > 0 ? Math.sin(Math.PI * rk) * 0.3 * s.rollDir : 0), centre = add(s.p, s.up, -hop * 0.5);
  const eye = add(add(centre, d, -back), F.u, 5.4), jolt = down && ca < 0.35 ? Math.sin(ca * 90) * (0.35 - ca) * 1.6 : 0; cam.position.copy(v3(add(eye, F.r, jolt)));
  cam.up.copy(v3(add(add([0, 0, 0], F.u, Math.cos(lean)), F.r, Math.sin(lean)))); cam.lookAt(v3(add(add(centre, d, 30), F.u, 2.6))); cam.fov = 72 + 9 * bst; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  const E: V = [-cam.position.x, cam.position.y, cam.position.z], es = sub(s.p, E), el = len(es); for (const m of rocks.children) { const r = m.userData.rock as Rock | undefined; if (!r) continue; const k = clamp(dot(sub(r.p, E), es) / (el * el), -0.2, 0.8); m.visible = len(sub(r.p, add(E, es, k))) > r.r * 1.06 + 0.6; }
  sky.position.copy(cam.position); sun.position.copy(ship.position).add(v3(add(add([0, 0, 0], F.u, 30), F.r, -22)).add(v3(d).multiplyScalar(-14))); sun.target.position.copy(ship.position);
  // Dust, streaming with the ship's real course (so a drift shows its true way).
  fx.traverse((o: any) => o !== fx && (o.geometry?.type !== "PlaneGeometry" && o.geometry?.dispose?.(), o.material?.dispose?.())); fx.clear();
  const seg: number[] = [], box = 90; for (const q of DUST) { const w = (k: number) => { const m = q[k]! * box - s.p[k]!; return s.p[k]! + (((m % box) + box) % box) - box / 2; }, a: V = add([w(0), w(1), w(2)], d, 22), b = add(a, s.v, -0.03 - bst * 0.03); seg.push(-a[0], a[1], a[2], -b[0], b[1], b[2]); }
  const dg = new T.BufferGeometry(); dg.setAttribute("position", new T.Float32BufferAttribute(seg, 3)); fx.add(new T.LineSegments(dg, new T.LineBasicMaterial({ color: "#cfc4ff", transparent: true, opacity: 0.42 + bst * 0.3, fog: false })));
  // The trail behind the wing tips shows the path it has really flown.
  for (const e of [-1, 1]) { const q: number[] = [], col: number[] = []; for (let i = 0; i < 40; i++) { const z = of(t - i / 60); if (z.hold > 0) break; const fr = frame(unit(add(z.v, [0, 0, 0.001]))), a = z.roll > 0 ? (1 - z.roll / P.roll) * 6.283 * z.rollDir : 0, w = add(add(z.p, fr.r, e * 2.9 * Math.cos(a)), fr.u, e * 2.9 * Math.sin(a) * -1), k = (1 - i / 40) * (z.on ? 0.55 : 0.95); q.push(-w[0], w[1], w[2]); col.push(k * (z.boost > 0 ? 1 : 0.5), k * 0.85, k); } if (q.length > 6) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(q, 3)); g.setAttribute("color", new T.Float32BufferAttribute(col, 3)); fx.add(new T.Line(g, new T.LineBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }))); } }
  const sprite = (m: T.Texture, p: V, size: number, a: number, addv = true, spin = 0) => { const o = new T.Sprite(new T.SpriteMaterial({ map: m, transparent: true, opacity: a, depthWrite: false, depthTest: !down, blending: addv ? T.AdditiveBlending : T.NormalBlending, fog: false, rotation: spin })); o.position.copy(v3(p)); o.scale.setScalar(size); fx.add(o); };
  // A close pass: light runs between the rock's skin and the ship.
  const age = s.t - s.hit; let near: Rock | null = null, nd = 99; for (const r of c.rocks) { const q = len(sub(r.p, s.p)) - r.r; if (q < nd) { nd = q; near = r; } }
  if (near && nd < P.wide + P.near + 1 && !down && v > 25) { const n = unit(sub(s.p, near.p)), on0 = add(near.p, n, near.r), a = 1 - clamp((nd - P.wide) / (P.near + 1)); for (let j = 0; j < 7; j++) sprite(WHITE, add(on0, sub(s.p, on0), j / 9), 1.1 + a * 0.9, 0.3 + a * 0.5); }
  if (down) { const a = ca; if (a < 0.7) for (let j = 0; j < 5; j++) sprite(fire!, add(add(s.p, F.r, Math.sin(j * 2.4) * 2.4 * a), F.u, Math.cos(j * 2.4) * 2.4 * a), 5 + 11 * a, clamp(1 - a / 0.7), true, j * 1.3 + a); for (let j = 0; j < 4; j++) sprite(burn!, add(add(s.p, F.r, Math.sin(j * 1.9 + a) * 3), F.u, 1.5 + j * 0.8 + a * 2), 5 + a * 5, 0.75 * (1 - ease(a, 0.2, 1.3)), false, j + a * 0.6); for (let j = 0; j < 26; j++) { const g = j * 2.4, r = 3 + ((j * 0.618) % 1) * 16 * a; sprite(WHITE, add(add(s.p, F.r, Math.cos(g) * r), F.u, Math.sin(g) * r), 0.5, clamp(1 - a / 0.9)); } }
  gl.render(scene, cam);
  return { s, v, age, bank, down, d };
}
const LX = 88, RX = 302, TY = 742;
function thumbs(g: G, t: number, q: ReturnType<typeof draw>) {
  const { s, d } = q, F = frame(d), k = g.c;
  // Left thumb: where the nose points. Right thumb: held, the engine burns; lifted, it drifts; a flick is a roll, a flip or the boost.
  k.save(); k.strokeStyle = "rgba(207,196,255,.4)"; k.lineWidth = 1.5; k.beginPath(); k.arc(LX, TY, 42, 0, 7); k.stroke();
  k.lineWidth = 6; k.lineCap = "round"; k.strokeStyle = "rgba(20,8,50,.6)"; k.beginPath(); k.arc(RX, TY, 42, 0, 7); k.stroke(); if (s.charge > 0.02) { k.strokeStyle = s.charge >= 0.3 ? "#FFC83D" : "#4fd8ff"; k.beginPath(); k.arc(RX, TY, 42, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.min(1, s.charge)); k.stroke(); } k.restore();
  let x = 0, y = 0; if (!q.down) { const o = of(t + 0.1).n; x = clamp(dot(o, F.r) * 1.15, -1, 1); y = clamp(-dot(o, F.u) * 1.15, -1, 1); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } }
  g.thumb(LX + x * 38, TY + y * 38, { down: !q.down });
  const since = (f: (z: S) => boolean) => { for (let i = 0; i < 16; i++) if (!f(of(t - i / 60))) return i / 60; return 9; }, fr = s.roll > 0 ? since((z) => z.roll > 0) : 9, ff = s.flip > 0 ? since((z) => z.flip > 0) : 9, fb = s.boost > 0 ? since((z) => z.boost > 0) : 9;
  const fly = (dx: number, dy: number, a: number) => { const m = ease(a, 0, 0.12); g.thumb(RX + dx * 44 * m, TY + dy * 44 * m, { down: a < 0.17, from: [[RX, TY]] }); };
  if (fr < 0.26) fly(s.rollDir, 0, fr); else if (ff < 0.26) fly(0, -1, ff); else if (fb < 0.26) fly(0, 1, fb); else g.thumb(RX, TY, { down: s.on && !q.down });
}
const NAMES: Record<number, string> = {};
void NAMES; void angle;
export default (cuts as Cut[]).map((q): Scene => ({
  id: q.id, secs: q.secs, stills: [], tick: () => 500,
  edit(_, t) { const s = of(t); header(s.t, (s.i ? L.dist[s.i - 1]! : 0) / L.len); say({ v: Math.round(len(s.v)), base: c.base, hold: s.hold, hit: s.t - s.hit, kind: s.what, clock: s.t }); },
  art(g, t) { const r = draw(t); g.c.drawImage(canvas, 0, TOP, W, Hh); if (r.down && crash(t) < 0.12) { g.c.fillStyle = `rgba(255,240,220,${0.6 * (1 - crash(t) / 0.12)})`; g.c.fillRect(0, TOP, W, Hh); } if (!cut.plain) thumbs(g, t, r); },
}));
