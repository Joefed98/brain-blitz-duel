/* Iron Wall's finishes, in the 3D look: the last heavy blows up, or the wall comes in. */
import { FR, HD, C, battle, tank, burning, charge, puff, V, scene, near, front, height, load, host, THREE } from "./bastion3.js";
import { rng, lerp } from "./kit.js";
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** The far kill and the two that fell since, all burnt out. */
async function wrecks(k = 1) { const f = await tank(...C[3], { burnt: 0.75 }); await burning(f.at([0, 1.5, 0]), 0.9, 3); const m = await tank(...C[2], { burnt: 0.8 }); await burning(m.at([0, 1.7, -0.6]), 0.8 * k, 5); const s = await tank("scout", -3.3, 16.2, 0.95, -0.95, { burnt: 0.85 }); await burning(s.at([0, 1.3, -0.4]), 0.62 * k, 9); }
/** Trails of fire thrown out from a point. */
async function sparks(p, n, len, seed = 2, k = 1) { const r = rng(seed); for (let i = 0; i < n; i++) { const a = r() * 6.283, e = r() * 1.25 + 0.1, l = len * (0.45 + 0.7 * r()), d = v3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e) * 0.7); const pts = []; for (let j = 0; j <= 14; j++) { const t = j / 14; pts.push(p.clone().addScaledVector(d, l * t).add(v3(0, -l * 0.30 * t * t, 0))); } const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, 20, 0.022 * k, 5), co = new Float32Array(g.attributes.position.count * 3); for (let q = 0; q < g.attributes.position.count; q++) { const t = Math.floor(q / 6) / 20, w = Math.pow(t, 1.8) * 3; co.set([w, w * 0.55, w * 0.16], q * 3); } g.setAttribute("color", new THREE.BufferAttribute(co, 3)); scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); } }
/** A large torn plate of armour. */
function plateBit(p, s, rot, col = "#4c4b3a") { const sh = new THREE.Shape(); [[-0.5, -0.42], [0.18, -0.5], [0.5, -0.12], [0.36, 0.46], [-0.12, 0.34], [-0.46, 0.5]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.26, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); const m = new THREE.Mesh(g, [new THREE.MeshStandardMaterial({ color: col, roughness: 0.7, metalness: 0.2 }), new THREE.MeshStandardMaterial({ color: "#33241a", emissive: "#ff5a14", emissiveIntensity: 1.3, roughness: 0.9 })]); m.scale.setScalar(s); m.position.copy(p); m.rotation.set(...rot); m.castShadow = true; scene.add(m); return m; }
const detach = (t) => { const T = t.T; t.g.updateMatrixWorld(true); scene.attach(T); return T; };
const charred = (o, k) => o.traverse((m) => { if (m.isMesh && m.material.color) { if (/lamp/.test(m.material.name)) { m.material.emissiveIntensity = 0; m.material.color.set("#2a2622"); return; } m.material.color.multiplyScalar(1 - k); m.material.roughness = 1; } });
/** A rolling fireball: hot at the core, sooty at the rim. */
async function fireball(p, R, seed = 1, k = 1) {
  const r = rng(seed); for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = R * (0.6 + 0.5 * r()); await puff(i % 2 ? "smoke1" : "smoke0", p.clone().add(v3(Math.cos(a) * d, Math.sin(a) * d * 0.8 + R * 0.35, -0.8)), R * (0.9 + r() * 0.6), { rot: r() * 6, a: 0.85, k: 0.55, tint: "#c08a66" }); }
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = R * 0.62 * Math.sqrt(r()); await puff(i % 2 ? "fire1" : "fire0", p.clone().add(v3(Math.cos(a) * d, Math.sin(a) * d * 0.85 + R * 0.1, 0.1 * i)), R * (1.0 + r() * 0.7), { rot: r() * 6, a: 0.92, k: 1.15 * k }); }
  await puff("soft", p, R * 5.5, { tint: "#ff7a24", add: true, a: 0.5, depth: false }); await puff("soft", p, R * 1.7, { tint: "#ffd27a", add: true, a: 0.75, k: 1.4, depth: false }); const l = new THREE.PointLight("#ff8a34", 260 * k, 26); l.position.copy(p).add(v3(0, 0.8, 1.8)); scene.add(l);
}
Object.assign(FR, {
  async "b-win-1"() {
    await HD({ score: 171, left: 0.12 });
    await battle({ shells: 0, gun: { yaw: 0.09, pitch: 0.03, recoil: 0.34 }, async field() {
      await wrecks(); const h = await tank(...C[0]), ring = h.at([0, 1.7, 0.4]), hit = h.at([-0.5, 1.75, 1.7]);
      for (const [p, a, s, q] of [[[-0.75, 2.8, -0.4], 0.2, 1.0, "burn0"], [[0.62, 2.7, -0.5], -0.25, 0.85, "burn1"]]) { const at = h.at(p); await puff(q, at.clone().add(v3(0, 1.25 * s, 0)), 1.5 * s, { rot: a, add: true, k: 1.5, h: 3.3 * s }); await puff("soft", at, 2.4 * s, { tint: "#ff7a24", add: true, a: 0.8 }); }
      await puff("fire0", hit, 1.8, { rot: 0.6, k: 1.2, depth: false }); await puff("soft", hit, 3.8, { tint: "#ff7a24", add: true, a: 0.5, depth: false }); await puff("soft", hit, 1.0, { tint: "#fff0c4", add: true, k: 1.8, depth: false }); await sparks(hit, 26, 3.4, 7);
      const rg = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.05, 8, 60), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff8a2a").multiplyScalar(2.2) })); rg.rotation.x = Math.PI / 2; rg.position.copy(ring); scene.add(rg); const l = new THREE.PointLight("#ff8a34", 90, 14); l.position.copy(hit).add(v3(0, 0.6, 1.2)); scene.add(l);
    }, async near() { const m = host.muzzle; await puff("fire1", m, 0.9, { rot: 1.2, k: 1.1, a: 0.9, sc: near }); await puff("soft", m, 1.7, { tint: "#ff8a34", add: true, a: 0.8, sc: near }); for (let i = 0; i < 5; i++) await puff(i % 2 ? "dust1" : "dust0", m.clone().add(v3((i - 2) * 0.3, 0.12 + 0.1 * i, 0.2)), 0.85, { rot: i * 1.7, a: 0.5, sc: near, tint: "#ffd9b0" }); } });
  },
  async "b-win-2"() {
    await HD({ score: 192, left: 0.12 });
    await battle({ shells: 0, bloom: 0.5, async field() {
      await wrecks(0.9); const h = await tank(...C[0]), T = detach(h); charred(h.g, 0.6); const c = h.at([0, 1.7, -0.1]);
      // The column: flame out of the open ring, going up after the turret.
      const r = rng(4); for (let i = 7; i >= 0; i--) await puff(i % 2 ? "smoke0" : "smoke1", c.clone().add(v3(-0.5 + r() * 1.0 - i * 0.12, 1.6 + i * 0.95, -1.2)), 2.8 + i * 0.35, { rot: r() * 6, a: 0.9, k: 0.6, tint: "#c98d68" });
      for (let i = 0; i < 7; i++) await puff(i % 2 ? "fire0" : "fire1", c.clone().add(v3((r() - 0.5) * 0.6, 0.5 + i * 0.72, -0.4)), 2.5 - i * 0.16, { rot: r() * 6, a: 0.95, k: 1.2 });
      await fireball(c, 1.75, 6);
      T.position.copy(c).add(v3(1.0, 6.0, 0.8)); T.rotation.set(0.75, 0.55, 0.95); charred(T, 0.25); T.updateMatrixWorld(true); const u = T.position.clone().add(v3(-0.25, -1.0, -0.4)); await puff("burn0", u, 2.0, { rot: 2.8, add: true, k: 1.4, h: 2.6 }); await puff("soft", u, 4.2, { tint: "#ff7a24", add: true, a: 0.6 }); const l = new THREE.PointLight("#ff8a34", 90, 9); l.position.copy(u).add(v3(-0.4, -0.6, 1.4)); scene.add(l);
      await sparks(c, 34, 6.5, 11, 1.4); plateBit(c.clone().add(v3(-3.1, 2.3, 2.0)), 1.2, [0.6, 0.5, 0.4]); plateBit(c.clone().add(v3(2.3, 1.3, 2.6)), 0.95, [1.2, -0.6, 0.9]); plateBit(c.clone().add(v3(-1.6, 4.4, 0.6)), 0.8, [0.2, 1.0, 2.1]);
    } });
  },
  async "b-win-3"() {
    await HD({ score: 192, left: 0.12 });
    await battle({ shells: 0, gun: { yaw: 0.09, pitch: 0.03 }, over: ["gold-flag"], async field() {
      await wrecks(0.62); const h = await tank(...C[0]), T = detach(h); charred(h.g, 0.72); charred(T, 0.66); const zz = height(-1.9, 11.6); T.position.copy(V(-1.75, 12.0, zz + 0.62)); T.rotation.set(0.12, 0.9, 2.72); T.updateMatrixWorld(true);
      const sh = new THREE.Mesh(new THREE.CircleGeometry(2.0, 40), new THREE.MeshBasicMaterial({ color: 0x120a06, transparent: true, opacity: 0.42, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.copy(V(-1.75, 12.0, zz + 0.03)); scene.add(sh);
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.05, 48), new THREE.MeshStandardMaterial({ color: "#0c0806", roughness: 1 })); h.g.add(hole); hole.position.set(0, 1.76, -0.25); const rim = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.045, 10, 60), new THREE.MeshStandardMaterial({ color: "#2a1a12", emissive: "#ff4a10", emissiveIntensity: 0.22 })); rim.rotation.x = Math.PI / 2; rim.position.copy(hole.position).add(v3(0, 0.03, 0)); h.g.add(rim); h.g.updateMatrixWorld(true);
      await burning(h.at([0, 1.6, -0.5]), 0.85, 14); plateBit(V(3.1, 11.6, height(3.1, 11.6) + 0.12), 1.0, [-1.5, 0.1, 0.4]).material[1].emissiveIntensity = 0;
    } });
  },
  async "b-loss-1"() {
    await HD({ score: 84, left: 0.31 });
    await battle({ shells: 1, wall: "gold-wall-broken", async field() {
      const f = await tank(...C[3], { burnt: 0.75 }); await burning(f.at([0, 1.5, 0]), 1.0, 3); await tank(...C[2]); await tank(...C[1]); const h = await tank(...C[0]), m = h.tAt([0, 0.36, 5.3]);
      for (const [a, w, q] of [[1.57, 2.6, "burn0"], [-1.57, 2.6, "burn1"]]) await puff(q, m.clone().add(v3(a > 0 ? -0.95 : 0.95, 0.05, 0)), 1.1, { rot: a, add: true, k: 1.6, h: w }); await puff("fire0", m, 1.7, { k: 1.25, depth: false }); await puff("soft", m, 4.6, { tint: "#ff7a24", add: true, a: 0.5, depth: false }); await puff("soft", m, 1.1, { tint: "#fff2cc", add: true, k: 2, depth: false }); const l = new THREE.PointLight("#ff8a34", 150, 16); l.position.copy(m).add(v3(0, 0.8, 0.8)); scene.add(l); await sparks(m, 14, 2.4, 3);
      for (let i = 0; i < 7; i++) { const s = i < 3 ? -1 : 1; await puff(i % 2 ? "dust1" : "dust0", h.at([s * (1.6 + (i % 3) * 0.7), 0.4, 2.2]), 1.9, { rot: i * 1.3, a: 0.7, tint: "#e8b98c" }); }
    }, async near() { // The strike itself, on our stones.
      const p = V(-0.95, 2.62, 3.75); for (let i = 0; i < 6; i++) await puff(i % 2 ? "dust1" : "dust0", p.clone().add(v3((i - 2.5) * 0.17, 0.18 + (i % 3) * 0.13, 0.1)), 0.62, { rot: i * 1.9, a: 0.92, sc: near, tint: "#ffe6c4", k: 2.6 }); await puff("fire1", p, 0.72, { sc: near, k: 1.2 }); await puff("soft", p, 1.9, { tint: "#ff8a34", add: true, a: 0.7, sc: near }); } });
  },
  async "b-loss-2"() {
    await HD({ score: 84, left: 0.31 });
    await battle({ wall: "gold-burst", gun: false, bloom: 0.5, async field() { const f = await tank(...C[3], { burnt: 0.75 }); await burning(f.at([0, 1.5, 0]), 1.0, 3); await tank(...C[2]); await tank(...C[1]); await tank(...C[0]); const p = V(-0.1, 4.6, 3.1); await fireball(p, 0.95, 5, 0.25); const r = rng(8); for (let i = 0; i < 16; i++) { const a = r() * 6.28; await puff(i % 2 ? "dust1" : "dust0", p.clone().add(v3(Math.cos(a) * 1.3, Math.sin(a) * 0.95, -0.2)), 1.5, { rot: r() * 6, a: 0.8, tint: "#efcfa4" }); } } });
  },
  async "b-loss-3"() {
    await HD({ score: 84, left: 0.31 });
    await battle({ wall: "gold-breach", gun: false, async field() {
      const f = await tank(...C[3], { burnt: 0.75 }); await burning(f.at([0, 1.5, 0]), 1.1, 3); await tank(...C[2]); await tank(...C[1]); const h = await tank(...C[0]); const m = h.tAt([0, 0.36, 5.05]); for (let i = 0; i < 4; i++) await puff(i % 2 ? "dust1" : "dust0", m.clone().add(v3(-0.1 - i * 0.16, 0.15 + i * 0.36, 0)), 0.55 + i * 0.25, { rot: i, a: 0.62 - i * 0.12, tint: "#f4dcc0" });
      for (let i = 0; i < 6; i++) await puff(i % 2 ? "dust1" : "dust0", V(-2.6 + i * 1.05, 6.5, 2.4 + (i % 2) * 0.35), 2.0, { rot: i * 1.4, a: 0.34, tint: "#f0cfa6" });
    } });
  },
});
void lerp; void load; void front; void charge;
