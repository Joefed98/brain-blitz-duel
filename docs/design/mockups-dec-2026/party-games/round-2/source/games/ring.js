// Ring Out, live: everyone on one floor, everyone shoving at once. The edge falls away and the shoved-out become fans.
import { T, V, std, lit, mesh, cell, face, shoot, sky, trail, shards, puff, wire, mix, rand, loadArt, canvasTex, decal } from "../world.js";
import * as H from "../hud.js";
import { ALL, FOUR, CAST, col } from "../cast.js";
export const game = { name: "Ring Out", colour: "#FF6BD6", motif: "M12 5C6.500 5 2 8 2 11.600s4.500 6.600 10 6.600 10-3 10-6.600S17.500 5 12 5Zm0 2.600c4 0 7.200 1.800 7.200 4s-3.200 4-7.200 4-7.200-1.800-7.200-4 3.200-4 7.200-4ZM18 17.500l3.500 4.500h-3L16 18.500Z" };
const N = 16, R0 = 4.5, R1 = 6.9;
const A = (i) => (i / N) * Math.PI * 2;
function wedge(a0, a1, r0, r1, d) { const s = new T.Shape(); s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 10 }); g.rotateX(-Math.PI / 2); return g; }
/** A fan: what you are once you're out. A ring on a hover pod, blowing a cone of wind at the floor. */
function fan(id, a, blow, r = 8.3) {
  const g = new T.Group(), c = col(id), f = new T.Group(); f.add(mesh(new T.TorusGeometry(0.62, 0.09, 12, 40), std(c, { roughness: 0.4 })));
  for (let i = 0; i < 5; i++) { const b = mesh(new T.BoxGeometry(0.2, 0.56, 0.03), std(mix(c, "#ffffff", 0.45))); b.position.set(Math.sin(i * 1.257) * 0.3, Math.cos(i * 1.257) * 0.3, 0); b.rotation.z = -i * 1.257; b.rotation.y = 0.5; f.add(b); }
  f.position.set(0, 0.75, 0.75); g.add(f); const me = cell(id, { halo: false, s: 0.8, yaw: 0, capTilt: 0.62 }); g.add(me);
  const pod = mesh(new T.CylinderGeometry(0.55, 0.3, 0.28, 24), std("#26305c", { metalness: 0.5, roughness: 0.35 }), 0, -0.12); g.add(pod); g.add(puff(V(0, -0.35, 0), 1.6, c, 0.7));
  const x = Math.cos(a) * r, z = Math.sin(a) * r; g.position.set(x, 0.05, z); g.rotation.y = face(-x, -z); me.children.at(-1).children[1].rotation.set(0.62, 0, 0); const yaw = g.rotation.y; me.children.at(-1).children[1].rotation.set(0, 0, 0); const cap = me.children.at(-1).children[1]; cap.quaternion.setFromEuler(new T.Euler(0, -yaw, 0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(0.62, 0, 0)));
  if (blow) for (let i = 0; i < 6; i++) { const w = (i - 2.5) * 0.17, L = 2.2 + ((i * 7) % 5) * 0.35, m = trail(V(w * 0.5, 0, 1.0), V(w * 3.2, 0, 1 + L), "#ffffff", 0.05, 0.75, 0.55); g.add(m); }
  return g;
}
export function arena(o) {
  const S = new T.Scene(), gone = o.gone ?? [], next = o.next ?? [];
  S.background = sky([[0, "#1b0b3b"], [0.5, "#4a1a66"], [1, "#160724"]], (g, w, h) => { const r = rand(4); for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, q = 60 + r() * 150, f = g.createRadialGradient(x, y, 0, x, y, q); f.addColorStop(0, `rgba(${r() > 0.5 ? "255,107,214" : "110,90,255"},.13)`); f.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = f; g.fillRect(0, 0, w, h); } for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(255,235,255,${r() * 0.7})`; g.fillRect(r() * w, r() * h, 1.6, 1.6); } });
  const hub = mesh(new T.CylinderGeometry(R0 - 0.05, R0 - 0.5, 1.5, 72), [std("#262e54"), std("#434d78", { roughness: 0.85 }), std("#111")], 0, -0.78); S.add(hub);
  for (const [r, w, c, k] of [[R0 - 0.35, 0.09, "#8fa6ff", 0.8], [2.6, 0.07, "#22305f", 1], [1.05, 0.07, "#8fa6ff", 0.6]]) { const m = decal(new T.RingGeometry(r, r + w, 96), c, 0.9, 0.012, k); S.add(m); }
  const b = new T.Shape([[19.8, .5], [7.2, 18.1], [13.3, 18.1], [8.4, 33.5], [20.8, 15.1], [15.2, 15.1]].map(([x, y]) => new T.Vector2((x - 14) * 0.042, -(y - 17) * 0.042))); S.add(decal(b, "#8fa6ff", 0.55, 0.012, 0.8));
  for (let i = 0; i < N; i++) {
    if (gone.includes(i)) continue; const crack = next.includes(i), fall = o.falling?.[i], m = mesh(wedge(A(i) + 0.012, A(i + 1) - 0.012, R0, R1, 0.75), [std(crack ? "#6b4a4e" : i % 2 ? "#56618c" : "#4a557e", { roughness: 0.85, emissive: "#ff5a1f", emissiveIntensity: crack ? 0.12 : 0 }), std(crack ? "#5a3340" : "#2a3157")]);
    m.position.y = -0.81; const g = new T.Group(), am = -(A(i) + A(i + 1)) / 2; g.add(m);
    if (crack || fall) { const r = rand(i * 17 + 3); for (let k = 0; k < 4; k++) { let u = R0 + 0.05, q = am + (r() - 0.5) * 0.3; const pts = [V(Math.cos(q) * u, 0.02, -Math.sin(q) * u * -1)]; pts[0].set(Math.cos(q) * u, 0.02, Math.sin(q) * u); while (u < R1 - 0.1) { u = Math.min(R1, u + 0.45); q = Math.min(am + 0.17, Math.max(am - 0.17, q + (r() - 0.5) * 0.12)); pts.push(V(Math.cos(q) * u, 0.02, Math.sin(q) * u)); } for (let j = 1; j < pts.length; j++) { const t = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, pts[j].distanceTo(pts[j - 1]), 5), lit("#ffb15a", 2)); t.position.copy(pts[j]).add(pts[j - 1]).multiplyScalar(0.5); t.quaternion.setFromUnitVectors(V(0, 1), pts[j].clone().sub(pts[j - 1]).normalize()); g.add(t); } } }
    if (fall) { g.position.y = -fall; g.position.x = Math.cos(am) * fall * 0.1; g.position.z = Math.sin(am) * fall * 0.1; g.rotation.x = Math.sin(am) * fall * 0.09; g.rotation.z = -Math.cos(am) * fall * 0.09; }
    S.add(g);
  }
  for (const [id, a, blow] of o.fans ?? []) S.add(fan(id, a, blow));
  const marks = {};
  for (const [id, x, z, e = {}] of o.players) { const look = e.look ?? [-x, -z + 1.5]; const c = cell(id, { yaw: face(...look), s: o.s ?? 1.6, ...e }); c.position.set(x, e.y ?? 0, z); S.add(c); marks[id] = V(x, e.y ?? 0, z + (o.s ?? 1.6) * 0.72); if (e.charge) { const h = decal(new T.RingGeometry(1.32, 1.5, 48, 1, 0, Math.PI * 2 * e.charge), "#ffffff", 0.95, 0.05, 1.5); h.position.x = x; h.position.z = z; S.add(h); } if (e.y !== undefined && e.y < 0) delete marks[id]; }
  for (const [a, b, id, w] of o.dash ?? []) S.add(trail(V(...a), V(...b), col(id), w ?? 0.62, 0.9));
  for (const [x, y, z, s = 1] of o.hits ?? []) { S.add(puff(V(x, y, z), 4 * s, "#fff1c2", 1)); S.add(puff(V(x, y, z), 2 * s, "#ffffff", 1)); S.add(shards(V(x, y - 0.4, z), 16, lit("#fff1c2", 1.6), 5, 1.7 * s, 0.11)); }
  return { S, marks };
}
const CAM = { at: [0, 15.2, 15.2], look: [0, -0.4, 0.55], fov: 31 };
async function tv(root, o) {
  await loadArt([...o.players.map((p) => p[0]), ...(o.fans ?? []).map((f) => f[0])]);
  const { S, marks } = arena(o), P = shoot(root, 1920, H.GH, S, { ...CAM, ...o.cam }, { key: { at: [-5, 14, 6], c: "#fff0fb", i: 1.9 }, hemi: { a: "#cbb8ff", b: "#40164f", i: 0.8 }, ...o.r });
  H.add(root, H.head(game, o.clock) + (o.names === false ? "" : Object.entries(marks).map(([id, v]) => H.tag(P(v), id)).join("")) + H.strip(o.strip) + (o.over?.(P) ?? ""));
}
const P1 = { game, score: 62, line: "Go 2 of 3", left: 0.52, say: "Wind up", btn: "Shove", bsub: "Hold, then let go", press: 1, pose: { lean: -0.16, dir: 0.6, arms: 0.3 } };
const TV = (o) => ({ kind: "tv", draw: (r) => tv(r, o) });
const g4 = [2, 3, 9, 13, 14];
const S4 = (p) => [["priya", 74], ["sam", 62], ["jo", 51], ["nkechi", 40]].map((r) => [...r, p?.[r[0]]]);
const big = { hits: [] };
export const frames = {
  // Four players: Sam winds up on Nkechi, who has a cracked stone behind them.
  "tv-4": TV({ clock: [21, 40], gone: g4, next: [6, 11], players: [["sam", -2.6, 0.7, { look: [1, 0.5], charge: 0.8, lean: -0.24, dir: face(1, 0.45) }], ["nkechi", 1.2, 2.9, { look: [-0.6, 1], lean: 0.12, dir: 1 }], ["priya", 3.5, -1.5, { look: [-0.6, 1], arms: 0.5 }], ["jo", -1.0, -3.0, { look: [0.7, 1] }]], strip: S4() }),
  // Sixteen: eleven on the floor, five fans round the rim.
  "tv-16": TV({ clock: [17, 40], names: false, s: 1.2, gone: [3, 8, 14], next: [1, 5, 11], fans: [["marcus", 2.95, 1], ["lu", 0.2, 1], ["dev", 3.5, 0], ["rowan", 5.55, 1], ["bilal", 0.95, 0]],
    players: [["sam", -2.9, 1.3, { look: [1, 0.4], charge: 0.6, lean: -0.2, dir: 1.2 }], ["priya", 3.1, -2.2, { look: [-1, 1] }], ["jo", -0.9, -3.1], ["nkechi", 0.9, 1.9, { look: [0.5, 1], lean: 0.2, dir: 0.5 }], ["ali", 2.5, 3.1, { look: [-1, 0.2], lean: 0.25, dir: 0.9, arms: 1 }], ["kit", -5.2, 0.5, { look: [1, 0.3], lean: -0.25, dir: 1.5, arms: 1 }], ["bart", -1.6, 3.8, { look: [1, 0.6] }], ["freya", 5.3, 0.4, { look: [-1, 0.5] }], ["hana", 1.2, -1.0, { look: [-0.4, 1] }], ["oskar", -3.2, -2.0, { look: [1, 0.8], charge: 0.4 }], ["tamsin", -0.9, 0.2, { look: [1, 1], lean: 0.2, dir: 1 }]],
    dash: [[[-0.9, 0, 1.0], [0.55, 0, 1.75], "tamsin", 0.4]], hits: [[1.75, 0.8, 2.55, 0.55]],
    strip: [["nkechi", 118], ["sam", 112], ["hana", 104], ["priya", 97], ["oskar", 96], ["ali", 90], ["tamsin", 88], ["jo", 81], ["freya", 80], ["kit", 74], ["bart", 70], ["dev", 61, 1], ["lu", 55, 1], ["rowan", 48, 1], ["marcus", 36, 1], ["bilal", 30, 1]] }),
  // The moment: Sam steps aside.
  "m1": TV({ clock: [9, 40], gone: [1, 2, 3, 9, 13, 14, 15], next: [6, 11], players: [["jo", -3.4, -1.0, { look: [1, 0.5], charge: 1, lean: -0.3, dir: face(1, 0.5) }], ["sam", 0.2, 0.9, { look: [1, 0.6] }], ["nkechi", 3.4, 2.4, { look: [-1, 0.2] }]], fans: [["priya", 5.5, 0, 7.9]], strip: S4({ priya: "A fan now" }) }),
  "m2": TV({ names: false, clock: [8, 40], gone: [1, 2, 3, 9, 13, 14, 15], next: [6, 11], players: [["jo", 1.0, 1.25, { look: [1, 0.5], lean: 0.5, dir: face(1, 0.5), arms: 1 }], ["sam", -1.5, -2.7, { look: [0.5, 1], lean: -0.3, dir: 3.1, arms: 1 }], ["nkechi", 3.4, 2.4, { look: [-1, -0.3], arms: 1 }]], dash: [[[-3.4, 0, -1.0], [0.7, 0, 1.1], "jo"], [[0.2, 0, 0.9], [-0.5, 0, -1.9], "sam", 0.4]], fans: [["priya", 5.5, 0, 7.9]], strip: S4({ priya: "A fan now" }) }),
  "m3": TV({ clock: [8, 40], gone: [1, 2, 3, 9, 13, 14, 15], next: [6, 11], players: [["jo", 2.7, 2.05, { look: [1, 0.4], lean: 0.45, dir: face(1, 0.4), arms: 1 }], ["nkechi", 4.6, 2.9, { look: [-1, -0.4], lean: 0.55, dir: face(1, 0.4), arms: 1 }], ["sam", -0.6, -2.4, { look: [0.8, 1] }]], dash: [[[-1.6, 0, 0.1], [2.3, 0, 1.85], "jo"]], hits: [[3.7, 1.2, 2.45, 1]], fans: [["priya", 5.5, 0, 7.9]], strip: S4({ priya: "A fan now" }), names: false }),
  "m4": TV({ clock: [7, 40], gone: [0, 1, 2, 3, 9, 13, 14, 15], next: [6, 11], names: false, players: [["jo", 6.7, 3.3, { y: -1.4, look: [-0.6, 1], lean: 0.9, dir: face(1, 0.4), arms: 1 }], ["nkechi", 8.7, 1.6, { y: -0.2, look: [-1, 0.6], lean: 1.4, dir: face(1, 0.2), arms: 1 }], ["sam", -0.6, -1.6, { look: [0.4, 1], arms: 1, up: 0 }]], fans: [["priya", 5.5, 0, 7.9]], strip: S4({ priya: "A fan now", jo: "Falling", nkechi: "Falling" }).map(([i, n, r]) => [i, i === "sam" ? 74 : n, r]).sort((a, b) => b[1] - a[1]) , over: () => H.shout("Two for one!", { top: 770, size: 124 }) }),
  "phone-375x667": { kind: "ph", w: 375, h: 667, draw: (r, w, h) => H.phone(r, w, h, P1) }, "phone-390x844": { kind: "ph", w: 390, h: 844, draw: (r, w, h) => H.phone(r, w, h, P1) },
  "phone-out": { kind: "ph", w: 390, h: 844, draw: (r, w, h) => H.phone(r, w, h, { game, id: "priya", score: 74, line: "Go 2 of 3", left: 0.2, say: "You’re a fan now", sub: "Blow someone off", btn: "Blow", bsub: "Hold it down", press: 1, stick: [-0.7, 0.1], drag: "Drag round the rim", pose: { arms: 1 } }) },
};
