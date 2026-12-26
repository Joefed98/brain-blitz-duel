// Off Balance: one round plate on a point. Everybody's weight tips it. No contact between players at all.
import { T, V, std, lit, mesh, cell, face, sky, trail, puff, shards, mix, rand, decal, canvasTex } from "../world.js";
import * as H from "../hud.js"; import { col } from "../cast.js";
export const game = { name: "Off Balance", colour: "#52E0FF", motif: "M2.500 9.200 21 4.600l.7 2.900L13.400 9.600 17.500 21h-11l3.700-10.600-7 1.700ZM17.500 1.500a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z" };
const R = 6.4;
const top = () => canvasTex(1024, 1024, (g, w) => { const m = w / 2; g.fillStyle = "#7f8fb8"; g.fillRect(0, 0, w, w); for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? "#7283b0" : "#8292bd"; g.beginPath(); g.moveTo(m, m); g.arc(m, m, m, (i * Math.PI) / 6, ((i + 1) * Math.PI) / 6); g.fill(); }
  for (let i = 0; i < 48; i++) { g.fillStyle = i % 2 ? "#e8404f" : "#d5dbe8"; g.beginPath(); g.arc(m, m, m, (i * Math.PI) / 24, ((i + 1) * Math.PI) / 24); g.arc(m, m, m * 0.92, ((i + 1) * Math.PI) / 24, (i * Math.PI) / 24, true); g.fill(); }
  g.strokeStyle = "#aebbdc"; g.lineWidth = 6; for (const k of [0.62, 0.3]) { g.beginPath(); g.arc(m, m, m * k, 0, 7); g.stroke(); } g.fillStyle = "#aebbdc"; g.beginPath(); g.arc(m, m, 26, 0, 7); g.fill(); });
export function scene(o) {
  const S = new T.Scene(), marks = {}, r = rand(9);
  S.background = sky([[0, "#2f86d8"], [0.55, "#8fd0f4"], [0.8, "#ffe3c2"], [1, "#ffd0b0"]]);
  for (let i = 0; i < 60; i++) S.add(puff(V((r() - 0.5) * 80, -24 - r() * 5, -34 + r() * 22), 11 + r() * 10, i % 3 ? "#ffffff" : "#ffe3d0", 0.8, false));
  S.add(mesh(new T.ConeGeometry(1.15, 2.6, 40), std("#ff5a6a", { roughness: 0.4 }), 0, -1.75), mesh(new T.CylinderGeometry(0.42, 0.8, 16, 28), std("#e9eefb", { roughness: 0.4 }), 0, -10.6));
  for (let i = 0; i < 7; i++) S.add(mesh(new T.CylinderGeometry(0.47 + i * 0.045, 0.49 + i * 0.045, 0.7, 28), std("#ff5a6a"), 0, -4.2 - i * 1.9));
  const [tx, tz] = o.tilt ?? [0, 0], pl = new T.Group(); pl.rotation.set(tz, 0, -tx); S.add(pl);
  pl.add(mesh(new T.CylinderGeometry(R, R - 0.25, 0.5, 96), [std("#9aa9c9"), std("#ffffff", { map: top(), roughness: 0.7 }), std("#6e7ea3")], 0, -0.26));
  pl.children[0].geometry.rotateY(Math.PI / 2);
  pl.updateMatrixWorld(true);
  const w = (x, y, z) => pl.localToWorld(V(x, y, z));
  for (const [id, x, z, e = {}] of o.players) { const s = e.s ?? o.s ?? 1.55, c = cell(id, { yaw: face(...(e.look ?? [-x * 0.4, 1])), s, ...e }); c.position.set(x, e.y ?? 0, z); if (e.world) { c.position.copy(V(...e.world)); S.add(c); } else { pl.add(c); marks[id] = w(x, e.y ?? 0, z + s * 0.72); }
    if (e.stomp) for (const [k, a] of [[1.35, 1], [2.1, 0.6], [2.9, 0.3]]) { const m = decal(new T.RingGeometry(k, k + 0.16, 56), col(id), a, 0.04 + k * 0.004, 1.2); m.position.x = x; m.position.z = z; pl.add(m); }
    if (e.slide) pl.add(trail(V(x - e.slide[0], 0, z - e.slide[1]), V(x, 0, z), col(id), 0.5, 0.8)); }
  if (o.ball) { const [x, z, dx = 0, dz = 0] = o.ball, b = mesh(new T.SphereGeometry(1.05, 40, 28), std("#39435f", { metalness: 0.85, roughness: 0.22 }), x, 1.05, z), band = mesh(new T.TorusGeometry(1.06, 0.07, 10, 48), std("#ff5a6a"), x, 1.05, z); band.rotation.set(0.5, 0.7, 0); pl.add(b, band); if (dx || dz) pl.add(trail(V(x - dx, 0, z - dz), V(x, 0, z), "#ff4d5e", 0.95, 0.65)); }
  // Out: you ride a one-tonne block and drop it.
  for (const [id, x, z, y = 3.4, land] of o.blocks ?? []) { const g = new T.Group(), c = cell(id, { halo: false, s: 1.05, yaw: 0.1 }); c.position.y = 0.62; const b = mesh(new T.BoxGeometry(1.35, 1.2, 1.35), std(col(id), { roughness: 0.5 })); g.add(b, c); for (const q of [-1, 1]) g.add(mesh(new T.BoxGeometry(1.42, 0.12, 1.42), std(mix(col(id), "#0a1024", 0.45)), 0, q * 0.42)); g.position.set(x, land ? 0.6 : y, z); pl.add(g); const t = decal(new T.RingGeometry(0.85, 1.05, 40), col(id), 1, 0.05, 1.1), i = decal(new T.CircleGeometry(0.85, 40), col(id), 0.35, 0.045, 1); for (const m of [t, i]) { m.position.x = x; m.position.z = z; pl.add(m); } if (land) for (const [k, a] of [[1.5, 0.9], [2.3, 0.5]]) { const m = decal(new T.RingGeometry(k, k + 0.18, 56), col(id), a, 0.05, 1.2); m.position.x = x; m.position.z = z; pl.add(m); } }
  for (const [x, y, z, s] of o.hits ?? []) { const p = w(x, y, z); S.add(puff(p, 4 * s, "#ffffff", 1), shards(p, 14, std("#ffffff"), 5, 1.8 * s, 0.14)); }
  return { S, marks };
}
export const CAM = { at: [0, 13.6, 17.4], look: [0, 0.0, 0.1], fov: 31 }, LIGHT = { key: { at: [-7, 14, 8], c: "#fff3df", i: 1.7 }, hemi: { a: "#e7f5ff", b: "#ffc9a3", i: 0.85 }, bloom: [0.25, 0.4, 1.1] };
const TV = (o) => ({ o, kind: "tv", draw: async (r) => { await H.art(o); await H.tv(r, game, o, scene(o), CAM, LIGHT); } });
const pts = { sam: 88, jo: 81, nkechi: 66, priya: 42 };
export const frames = {
  "tv-4": TV({ clock: [26, 50], tilt: [0.2, 0.06], players: [["sam", -2.8, 0.6, { look: [-1, 0.6], lean: 0.22, dir: face(-1, 0.3), arms: 1 }], ["jo", 1.2, -2.4, { look: [-1, 0.8], lean: 0.2, dir: -1.4 }], ["nkechi", 4.5, 1.6, { look: [-1, 0.5], lean: 0.35, dir: -1.3, arms: 1, slide: [-1.2, 0.2] }]], ball: [1.7, 2.6, -2.4, -0.4], blocks: [["priya", 3.4, -2.9, 2.5]], strip: H.four(pts, { priya: "On a block" }) }),
  "tv-16": TV({ clock: [31, 50], names: false, s: 1.12, tilt: [-0.17, 0.1], ball: [-2.2, 2.7, 2.6, -1.4],
    players: [["sam", -4.9, 0.4, { look: [1, 0.4], arms: 1, slide: [1.2, -0.2] }], ["priya", -3.9, -1.6, { look: [1, 0.5] }], ["jo", -4.3, 2.4, { look: [1, 0.2], arms: 1 }], ["nkechi", -1.7, 4.6, { look: [0.6, 0.6] }], ["ali", 1.5, 2.2, { look: [1, 0.4], lean: 0.2, dir: 1.3 }], ["kit", 3.1, 0.3, { look: [1, 0.4], lean: 0.2, dir: 1.3 }], ["bart", 4.6, 2.4, { stomp: 1, look: [0.2, 1], squash: 0.8 }], ["freya", 1.0, -0.6, { look: [1, 0.3], lean: 0.2, dir: 1.3 }], ["rowan", -1.7, -0.5, { look: [1, 0.3], lean: 0.2, dir: 1.3 }], ["hana", 0.8, -4.4, { look: [1, 0.3] }], ["bilal", 3.9, -1.6, { look: [0.3, 1] }], ["oskar", -1.0, -2.6, { look: [1, 0.3] }]],
    blocks: [["tamsin", 2.7, -3.3, 1.5], ["dev", 0.9, 5.2, 1.5], ["lu", -2.4, -3.4, 1.4], ["marcus", 6.0, 0.2, 2.2]],
    strip: [["bart", 121], ["kit", 117], ["bilal", 110], ["ali", 104], ["sam", 99], ["hana", 96], ["freya", 92], ["priya", 90], ["rowan", 84], ["jo", 83], ["oskar", 77], ["nkechi", 71], ["dev", 58, 1], ["lu", 44, 1], ["tamsin", 39, 1], ["marcus", 31, 1]] }),
  "m1": TV({ clock: [19, 50], tilt: [0.05, 0.02], ball: [-4.2, 0.4], players: [["nkechi", 4.9, 0.3, { look: [-1, 0.6] }], ["sam", -0.6, 4.4, { look: [1, 0.2], lean: 0.3, dir: 1.3, slide: [2, -0.2] }], ["jo", 1.7, 0.1, { look: [1, 0.2], lean: 0.3, dir: 1.4, slide: [2, 0] }], ["priya", 0.2, -3.6, { look: [1, 0.3], lean: 0.3, dir: 1.3, slide: [2, 0] }]], strip: H.four({ sam: 95, jo: 88, nkechi: 73, priya: 70 }) }),
  "m2": TV({ clock: [18, 50], tilt: [0.27, 0.03], ball: [-3.4, 0.4], names: false, players: [["nkechi", 5.7, 0.4, { look: [-1, 0.6], arms: 1, lean: 0.4, dir: 1.5 }], ["sam", 3.3, 2.9, { stomp: 1, squash: 0.75, look: [0.6, 1] }], ["jo", 3.0, -0.4, { stomp: 1, squash: 0.75, look: [0.8, 1] }], ["priya", 3.4, -3.2, { stomp: 1, squash: 0.75, look: [0.8, 1] }]], strip: H.four({ sam: 95, jo: 88, nkechi: 73, priya: 70 }) }),
  "m3": TV({ clock: [17, 50], tilt: [0.34, 0.03], ball: [0.1, -0.2, 3.4, -0.3], names: false, players: [["nkechi", 0, 0, { world: [8.2, -3.3, 1.2], look: [-1, 0.8], arms: 1, lean: 1.2, dir: 1.4, halo: false }], ["sam", 2.4, 3.0, { look: [-1, 0.5], lean: 0.4, dir: -1.3 }], ["jo", 2.7, -0.2, { look: [-1, 0.5], arms: 1 }], ["priya", 1.7, -3.2, { look: [-1, 0.4], lean: 0.4, dir: -1.3 }]], strip: H.four({ sam: 105, jo: 98, priya: 80, nkechi: 73 }, { nkechi: "Off" }) }),
  "m4": TV({ clock: [16, 50], tilt: [0.3, 0.02], ball: [4.0, 0.1, 3.6, 0], names: false, players: [["jo", 0, 0, { world: [7.4, 1.8, 0.6], look: [-1, 0.9], arms: 1, lean: -0.9, dir: -1.2, halo: false, spin: 0.4 }], ["sam", 0.2, 2.4, { look: [1, 0.6], arms: 1 }], ["priya", -0.4, -3.1, { look: [1, 0.6], arms: 1 }]], hits: [[4.8, 1.8, 0.2, 0.9]], strip: H.four({ sam: 106, priya: 81, jo: 98, nkechi: 73 }, { nkechi: "On a block", jo: "Off" }), over: () => H.shout("You forgot the ball!", { top: 770, size: 118 }) }),
  ...H.phones({ game, score: 88, line: "Go 1 of 2", left: 0.52, say: "Uphill!", btn: "Stomp", bsub: "Twice your weight", stick: [-0.8, 0.2], pose: { arms: 1, lean: 0.12, dir: -1 } }, { game, id: "priya", score: 42, line: "Go 1 of 2", left: 0.52, say: "You’re the weight", sub: "Drop it on the low side", btn: "Drop", stick: [0.5, -0.5], drag: "Drag to aim", pose: { arms: 1 } }),
};
