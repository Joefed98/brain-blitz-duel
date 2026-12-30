/** Downhill's three ideas on its real mountain: the sim's own state set out, the game's own skier, gates and camera; metres down the hill (s) and across (x). */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Scene } from "../_rig/mech";
import { clamp, ease, keys, mix } from "../_rig/kit";
import * as T from "three";
import { Avalanche, bankAt, Cloud, GATES, hill, keep, lag, massAt, Ruts, Slab, wallAt, wayX } from "./snow";
import { __priv as POSES } from "@/lib/three/games/sportsCaptainPose";
import { SkiCaptain } from "@/lib/three/games/downhillCaptain";
import { loadProps } from "@/lib/three/loader";
import { CAPTAIN_3D_URL } from "@/lib/three/captain3d.data";

const BASE = 420;
type K = [number, number][];
interface Run {
  x: (u: number) => number; s: (u: number) => number; lean?: (u: number) => number; tuck?: (u: number) => number;
  /** How high his skis stand over the piste (m), and his extra roll and pitch. */
  lift?: (u: number) => number; roll?: (u: number) => number;
  cam: (u: number, x: number, s: number) => { eye: [number, number, number]; at: [number, number, number]; fov?: number; roll?: number };
}
/** The clip's second as the state's own tick tells it: the run-up frames before a still run on real time. */
let now = 0;
const edit = (r: Run) => (st: any) => {
  const u = (now = (st.tick - BASE) / 60), e = 0.03, x = r.x(u), s = r.s(u);
  Object.assign(st, {
    px: Math.round((x * 20 + 195) * 256), py: Math.round(s * 20 * 256), vx: ((r.x(u + e) - r.x(u - e)) / (2 * e)) * (5120 / 60), vy: ((r.s(u + e) - r.s(u - e)) / (2 * e)) * (5120 / 60),
    lean: Math.round(64 * clamp(r.lean?.(u) ?? 0, -1, 1)), tuck: (r.tuck?.(u) ?? 0) > 0.5 ? 1 : 0, flat: 0, beat: 0, ended: 0, pops: [], missed: 0, poles: 0, pmask: 0, pmaskHi: 0,
  });
  st.next = st.passed = GATES.filter((g) => g.s < s).length;
  st.gmask = (1 << st.next) - 1;
};
const hooks = (r: Run, more: Scene["hooks"] = {}): Scene["hooks"] => ({
  ...more,
  "downhillMtnLayout.mtnFill": (orig, [pose, a, b]) => {
    const c = r.cam(now, r.x(now), r.s(now));
    return { ...orig(pose, a, b), eye: c.eye, target: c.at, up: [Math.sin(c.roll ?? 0), Math.cos(c.roll ?? 0), 0], ...(c.fov ? { fovY: c.fov } : {}) };
  },
});
const skier = (find: any) => find((o: any) => o.constructor.name.includes("SkiCaptain"))[0];
const gateGroups = (find: any): any[] => find((o: any) => o.isGroup && o.children.length === 15 && o.children[14].geometry?.type === "PlaneGeometry");

/* A: ride the avalanche. */
const CUT = 1.05, LINE = 392;
const slab = new Slab(382, 407, LINE), wave = new Avalanche();
const A_S: K = [[0, 376], [0.6, 385], [1.05, 391.5], [1.6, 398.5], [2.2, 415], [3, 443], [3.8, 474], [4.6, 508], [5.2, 534]];
const mono = (k: K) => (t: number) => { // straight speeds between the keys, softened
  const at = (v: number) => { for (let i = 1; i < k.length; i++) if (v <= k[i]![0] || i === k.length - 1) return mix(k[i - 1]![1], k[i]![1], (v - k[i - 1]![0]) / (k[i]![0] - k[i - 1]![0])); return 0; };
  let v = 0; for (let i = -4; i <= 4; i++) v += at(t + i * 0.05); return v / 9;
};
const aS = mono(A_S), aX = (u: number) => keys(u, [[0, -8], [1.05, 4.2], [1.7, 5.6], [2.3, 2.6], [2.95, -6.2], [3.7, 1.2], [4.3, 1.6], [5, -5]]);
/** How far behind the front's lip he rides (m): he drops back into it, then works out ahead. */
const aBack = (u: number) => keys(u, [[1.9, 1.5], [2.55, 1.3], [3.05, 3.9], [3.6, 1.2], [4.2, 0.6], [4.8, -2.4]]);
const grown = (u: number) => ease(u, CUT + 0.45, CUT + 1.5) * (1 + 0.7 * ease(u, 3.3, 4.3));
const front = (u: number) => aS(u) + aBack(u);
const A: Run = {
  x: aX, s: aS,
  lean: (u) => keys(u, [[0, 0.25], [0.5, 0.95], [1.1, 1], [1.45, 0.1], [1.75, -0.5], [2.2, -1], [2.75, -0.85], [3.05, 0.4], [3.35, 1], [3.7, 0.3], [4, -0.1], [4.4, -0.7], [5, -0.6]]),
  tuck: (u) => (u > 3.75 && u < 4.2 ? 1 : 0),
  lift: (u) => Math.max(slab.rise(aX(u), Math.min(404, aS(u))) * (1 + 0.45 * ease(u, 1.3, 1.6)) * (1 - ease(u, 2, 2.6)), massAt(aX(u), aBack(u), u, grown(u), aS(u) - LINE) + 0.1 - 1.0 * ease(aBack(u), 1.8, 3.6), 0),
  cam: (u, x, s) => {
    const back = keys(u, [[0, 6.4], [1.2, 7.4], [2.4, 9.5], [3.2, 7.8], [4.25, -1.6]]), up = keys(u, [[0, 6], [1.2, 6.6], [2.4, 8], [3.2, 7.4], [3.75, 6.6], [4.25, 2.9]]), side = keys(u, [[1.4, 0], [2.4, 2], [3.05, -0.4], [4.25, -8]]), swing = ease(u, 3.35, 4.25), look = ease(u, 3.2, 3.85), ahead = mix(16, -0.3, look);
    return { eye: [x * mix(0.72, 1, swing) + side, hill.y(s - back) + up - 1.2, -(s - back)], at: [x * mix(0.85, 1, look) - side * mix(0.35, 0.02, look), hill.y(s + ahead) + keys(u, [[0, 1], [1.2, 0], [2.4, 1], [3.2, -0.5], [3.8, 1], [4.2, 1.9]]), -(s + ahead)], roll: keys(u, [[2, 0], [2.6, 0.05], [3.4, -0.05], [4.2, 0.02]]) };
  },
};

/* B: ruts. Run one cuts them (to CUTOVER), a white-out, then run two rides them past his own ghost. */
const OVER = 1.62, ruts = new Ruts();
const ONE = mono([[-1, 71], [0, 91], [1, 111], [2, 131]]), TWO = mono([[1, -0.6], [1.75, 0], [2.25, 6], [2.85, 20], [3.4, 37], [4, 58], [4.55, 81], [5.1, 107], [5.6, 130]]);
const GHOST = mono([[1, 3], [2.25, 11.5], [2.85, 23], [3.4, 37.5], [4, 54], [4.55, 70], [5.1, 86], [5.6, 101]]);
const bS = (u: number) => (u < OVER ? ONE(u) : TWO(u)), high = (u: number) => (u < OVER ? 0.1 : 0.95 * ease(TWO(u), 16, 30));
const up = (s: number, k: number) => ({ x: wayX(s) + bankAt(s) * k, h: wallAt(s, Math.abs(bankAt(s)) * k) });
const B: Run = {
  s: bS, x: (u) => up(bS(u), high(u)).x, lift: (u) => up(bS(u), high(u)).h - 0.02,
  lean: (u) => -clamp(bankAt(bS(u) + 1.5) * 1.5, -1, 1) * (u < OVER ? 1 : ease(TWO(u), 10, 24)),
  tuck: (u) => (u > OVER && Math.abs(bankAt(TWO(u))) < 0.22 && TWO(u) > 40 ? 1 : 0),
  cam: (u, x, s) => {
    if (u < OVER) return { eye: [x * 0.5 + 1.2, hill.y(s) + 11.2, -(s - 8.4)], at: [x * 0.7, hill.y(s + 6), -(s + 6)], roll: -0.03 };
    const k = ease(u, 2.1, 3.3), back = mix(7.5, 5.6, k), lead = 13;
    return { eye: [x * mix(1, 0.75, k) + wayX(s - back) * mix(0, 0.2, k), hill.y(s - back) + mix(5.2, 2.5, k), -(s - back)], at: [mix(0.4, x * 0.55 + wayX(s + lead) * 0.4, k), hill.y(s + lead) + mix(1.6, 1.3, k), -(s + lead)], roll: -0.09 * bankAt(s) * k, fov: mix(52, 62, k) };
  },
};
const ghost = new SkiCaptain(await loadProps(CAPTAIN_3D_URL), false);
ghost.traverse((o: any) => { if (!o.isMesh) return; o.castShadow = false; o.material = new T.MeshStandardMaterial({ color: "#3f78d8", emissive: "#5fa0ff", emissiveIntensity: 0.35, transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide }); }); // his own first run
keep(ghost);
const spray = new Cloud("#ffffff", 160);

/* C: block the pole. */
/** Each gate he takes on its inside pole: which side of the gate it is, and the boots' place past it. */
const HITS = [{ i: 6, side: 1 }, { i: 7, side: -1 }, { i: 8, side: 1 }].map((h) => ({ ...h, s: GATES[h.i]!.s, pole: GATES[h.i]!.x + h.side * 2.8 }));
const cS = mono([[-0.5, 246], [0, 257], [0.42, 265.4], [0.78, 268.4], [1.62, 289], [1.98, 292.2], [2.8, 314], [3.2, 317.4], [3.8, 331]]);
const near = (s: number) => HITS.map((h) => ({ h, k: Math.exp(-(((s - h.s + 0.3) / 3.6) ** 2)) })).sort((a, b) => b.k - a.k)[0]!;
const cX = (u: number) => { const s = cS(u), p: K = [[GATES[5]!.s + 8, 3.5], ...HITS.map((h) => [h.s, h.pole - h.side * 0.36] as [number, number]), [HITS[2]!.s + 23, 1.5]]; return keys(s, p); };
const C: Run = {
  s: cS, x: cX, tuck: (u) => (near(cS(u)).k < 0.4 ? 1 : 0), lean: (u) => { const q = near(cS(u)); return q.h.side * clamp(q.k * 1.7); },
  cam: (u, x, s) => {
    const side = keys(s, [[255, 0.6], [266, 1.25], [279, 0], [291, -1.25], [303, 0], [316, 1.35], [328, 0.4]]);
    // The last one from the snow below the gate, looking back up at him.
    const k = ease(s, 303, 313), back = mix(4.3, -4.4, k), ahead = mix(5, 0.2, ease(s, 302, 306.5)), wide = mix(side, 0.2, k) - 4.2 * Math.sin(Math.PI * k);
    return { eye: [x + wide, hill.y(s - back) + mix(2.15, 1.05, k), -(s - back)], at: [x + mix(side * 0.35, 0.35, k), hill.y(s + ahead) + mix(1.05, 0.75, k), -(s + ahead)], fov: 58, roll: side * 0.05 * (1 - k) };
  },
};
/** The game's own hard turn with the inside fist up and driven forward to meet the pole. */
const L = POSES.LEFT, BLOCK = POSES.ski({ ...L, chest: [-22, 40, 24], poles: [[[0.62, 1.02, 0.62], [0.98, 1.18, -0.42], [-0.5, 0.6, 0.6]], L.poles[1]], elbow: [[0.9, 0.2, 0.1], L.elbow[1]] }), BLOCKR = POSES.ski(POSES.mirror({ ...L, chest: [-22, 40, 24], poles: [[[0.62, 1.02, 0.62], [0.98, 1.18, -0.42], [-0.5, 0.6, 0.6]], L.poles[1]], elbow: [[0.9, 0.2, 0.1], L.elbow[1]] }));
/** How far over a flag is (radians): pushed down ahead of his fist and shin, then up again with a shiver. */
const FLAT = 1.3, since = (h: { s: number }, u: number) => { let v = u; while (v > -0.5 && cS(v) > h.s + 3) v -= 0.01; return u - v; };
const over = (h: { s: number }, u: number) => { const ahead = cS(u) + 0.62 - h.s; if (ahead <= 0) return 0; if (cS(u) <= h.s + 3) return Math.min(FLAT, Math.atan(ahead / 1.02) * 1.15); const t = since(h, u); return FLAT * Math.exp(-4.2 * t) * Math.cos(Math.max(0, t - 0.05) * 13); };

export default [
  {
    id: "a", secs: 4.8, stills: [0.35, 1.12, 1.75, 3.08, 3.87, 4.5], settle: 45, tick: (t) => BASE + t * 60, edit: edit(A), hooks: hooks(A),
    three({ group, camera, find }) {
      const u = now, x = aX(u), s = aS(u), big = grown(u), F = front(u) + lag(x, u);
      const cap = skier(find); cap.position.y += A.lift!(u);
      group.add(...slab.parts(aX(Math.min(u, CUT)), 30 * ease(u, 0.75, 1.3) ** 1.5, u - 1.3));
      if (big > 0) group.add(...wave.parts(F, u, big, s - LINE, ease(u, 1.7, 2.7) * (1 + 0.35 * ease(u, 3.3, 4.3)), camera.position.toArray(), [x, cap.position.y + 0.8, -s]));
      gateGroups(find).forEach((g, i) => { if (big > 0.2 && GATES[i] && F - lag(GATES[i]!.x, u) > GATES[i]!.s - 0.3) g.visible = false; });
    },
    art(g, t) {
      g.thumb(keys(t, [[0, 215], [0.5, 318], [1.2, 322], [1.75, 190], [2.2, 74], [2.8, 86], [3.35, 322], [3.75, 214], [4.4, 120], [5, 118]]), 762);
    },
  },
  {
    id: "b", secs: 5.3, stills: [0.6, 1.25, 2.1, 3, 3.62, 5.1], settle: 45, tick: (t) => BASE + t * 60, edit: edit(B), hooks: hooks(B),
    three({ group, find }) {
      const u = now, s = bS(u), cap = skier(find), b = bankAt(s);
      cap.position.y += B.lift!(u);
      group.add(...ruts.parts(u < OVER ? s - 0.4 : 1e4));
      if (u >= OVER) {
        const q = GHOST(u), p = up(q, 0.12), d = up(q + 0.5, 0.12), h = Math.atan2(d.x - p.x, 0.5), fall = Math.atan(hill.slope(q));
        ghost.pose({ lean: -clamp(bankAt(q + 1.5) * 1.5, -1, 1), tuck: 0, plant: 0, drive: 0, rest: 0 }, u, 0.6, fall * (Math.cos(h) - 0.6));
        ghost.rotation.set(-fall * 0.6, -h, 0, "YXZ"); ghost.position.set(p.x, hill.y(q) + p.h, -q);
        group.add(ghost);
      }
      // Snow torn off the wall's lip by his edges.
      const rows: number[][] = [];
      if (Math.abs(b) > 0.25) for (let i = 0; i < 110; i++) { const age = ((i * 0.618 + u * 2.4) % 1), a = s - 0.9 - age * 5, e = Math.sign(b), r = (i * 0.37) % 1; rows.push([wayX(a) + e * (high(u) + 0.75 + age * (1.7 + r * 1.7)), hill.y(a) + wallAt(a, 1.2) + age * (1.1 + r) - 1.3 * age * age, -a, 0.25 + age * 0.9, Math.abs(b) * 0.6 * (1 - age), i]); }
      group.add(spray.set(rows));
    },
    art(g, t) {
      const w = ease(t, OVER - 0.22, OVER - 0.03) * (1 - ease(t, OVER + 0.03, OVER + 0.28));
      if (w > 0) { g.c.fillStyle = `rgba(244,248,255,${w})`; g.c.fillRect(0, 0, g.W, g.H); }
      g.thumb(195 + 112 * clamp(B.lean!(t), -1, 1), 762, { down: t < OVER - 0.15 || t > OVER + 0.35 });
    },
  },
  {
    id: "c", secs: 3.6, stills: [0.2, 0.44, 0.62, 1.82, 2.62, 3], settle: 45, tick: (t) => BASE + t * 60, edit: edit(C),
    hooks: hooks(C, { "downhillCaptain.skierPose": (orig, a) => { const q = near(cS(now)); return POSES.mixSki(orig(...a), q.h.side < 0 ? BLOCK : BLOCKR, ease(q.k, 0.35, 0.95)); } }),
    three({ group, find }) {
      const u = now, gates = gateGroups(find), rows: number[][] = [];
      for (const h of HITS) {
        const g = gates[h.i], a = over(h, u), from = h.side < 0 ? 0 : 7, y = hill.y(h.s);
        // It goes over ahead of him and away from the course, each pole on its own foot, the cloth between them.
        const f = 0.62, d = new T.Vector3(h.side * 0.78 * Math.sin(a), Math.cos(a) - f * Math.sin(a) * hill.slope(h.s), -f * Math.sin(a)), dir = d.clone().normalize();
        for (const m of g.children.slice(from, from + 7)) {
          const o = (m.userData.at ??= [m.position.x, m.position.y - y]), at = new T.Vector3(o[0], y + 0.03, -h.s).addScaledVector(d, o[1]);
          if (m.isSprite || m.geometry.type === "SphereGeometry") { m.position.copy(at); continue; }
          if (m.geometry.type === "PlaneGeometry") { m.matrixAutoUpdate = false; m.matrix.makeBasis(new T.Vector3(1, 0, 0), d, new T.Vector3(1, 0, 0).cross(dir)).setPosition(at); m.matrixWorldNeedsUpdate = true; continue; }
          m.position.copy(at); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
        }
        // The snow it throws as it slaps down.
        const t = cS(u) - h.s; if (t > -0.4 && t < 9) for (let i = 0; i < 46; i++) { const r = (i * 0.618) % 1, q = (i * 0.377) % 1, age = clamp((t + 0.4) / 6); rows.push([h.pole + h.side * r * 0.9 + (q - 0.5) * age * 2.2, hill.y(h.s + r + 1) + 0.15 + age * (1.6 * q + 0.5) - age * age * 1.4, -(h.s + 0.4 + r * 1.3 + age * 1.6), 0.2 + age * 1.1, 0.8 * (1 - age), i]); }
      }
      group.add(spray.set(rows));
    },
    art(g, t) { g.thumb(195 + 118 * clamp(keys(cS(t), [[255, -0.5], [264, 1], [270, 0.9], [279, 0], [288, -1], [294, -0.9], [303, 0], [312, 1], [319, 0.9], [328, 0]]), -1, 1), 768); },
  },
] satisfies Scene[];
