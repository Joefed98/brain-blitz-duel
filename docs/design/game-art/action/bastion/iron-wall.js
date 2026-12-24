/* bastion-field.js's emplacement, able to run on across a wide screen. */
import { TAU, W, rng, lerp, clamp, smooth } from "./kit.js";
import { BAGS, CONC } from "./bastion-field.js";
/** The player's cover: cast concrete, two courses of sandbags along its lip, a stack of them either side. */
export function emplacement({ THREE, near, flat, many, box, top, mTop, xAt, Y, sc }) {
  const r = rng(19), geo = new THREE.CapsuleGeometry(0.115, 0.27, 7, 16).rotateZ(Math.PI / 2).scale(1, 0.82, 1.5), B = [], C = [], out = (x, s) => sc?.breach && Math.abs(x + Math.sin(s * 9) * 0.28) < 2.15;
  const bag = (x, y, z = 0) => out(x, y) || B.push({ p: [x, y, -Y + z + (r() - 0.5) * 0.05], s: [1 + (r() - 0.5) * 0.08, 1, 1], ry: (r() - 0.5) * 0.14, rz: (r() - 0.5) * 0.07 });
  for (let i = -9; i <= 9; i++) { bag(i * 0.49 + 0.1, top - 0.085, 0); bag(i * 0.49 + 0.34, top - 0.26, 0.10); }
  for (const s of [-1, 1]) { const xi = Math.abs(xAt(s < 0 ? 53 : 337, top)), rows = Math.max(2, Math.round((mTop - top) / 0.172)); for (let j = 0; j < rows; j++) for (let x = xi + 0.24 + (j % 2) * 0.22 + j * 0.03; x < 4.4; x += 0.49) bag(s * x, top + 0.075 + j * ((mTop - top - 0.09) / Math.max(1, rows - 1)) * 0.98, 0.02); }
  const w = 1.62, h = 0.78; for (let j = 0; j < 4; j++) for (let i = -4; i <= 4; i++) { const x = (i + (j % 2) * 0.5) * w, y = top - 0.35 - h / 2 - j * h; if (!out(x, y)) C.push({ p: [x, y, -Y], s: [w - 0.022, h - 0.022, 0.5] }); }
  if (new URLSearchParams(location.search).get("set") === "w") { // the wide field: the same cover, carried on past the first one's ends
    const N = 38, inr = 4.4; for (const s of [-1, 1]) { for (let i = 10; i <= N; i++) { bag(s * i * 0.49 + 0.1, top - 0.085, 0); bag(s * i * 0.49 + 0.34, top - 0.26, 0.10); } const xi = Math.abs(xAt(s < 0 ? 53 : 337, top)), rows = Math.max(2, Math.round((mTop - top) / 0.172)); for (let j = 0; j < rows; j++) for (let x = xi + 0.24 + (j % 2) * 0.22 + j * 0.03; x < N * 0.49; x += 0.49) if (x >= inr) bag(s * x, top + 0.075 + j * ((mTop - top - 0.09) / Math.max(1, rows - 1)) * 0.98, 0.02); }
    for (let j = 0; j < 4; j++) for (let i = -12; i <= 12; i++) if (Math.abs(i) > 4) { const x = (i + (j % 2) * 0.5) * w; C.push({ p: [x, top - 0.35 - h / 2 - j * h, -Y], s: [w - 0.022, h - 0.022, 0.5] }); } }
  near.add(many(geo, flat("#ffffff"), B, BAGS), many(box, flat("#ffffff"), C, CONC)); if (!sc?.breach) { const b = new THREE.Mesh(new THREE.BoxGeometry(40, 4, 0.36), flat("#3f3f3b")); b.position.set(0, top - 2.2, -Y); near.add(b);
    const P = [], bolt = []; for (const [x, y, q] of [[-1.72, -0.62, 0.13], [1.52, -0.80, 0.16], [2.05, -0.52, 0.09], [-2.4, -1.0, 0.12]]) P.push({ p: [x, top + y, -Y + 0.251], s: [q, q * 0.8, 1], rz: x }); const m = many(new THREE.CircleGeometry(1, 9), flat("#6a6962"), P); m.castShadow = false; near.add(m); void bolt; } }
