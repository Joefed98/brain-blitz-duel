/** Cue Ball's three ideas on its own table. Places are the table's own px (across, down the table), heights in metres. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from "three";
import type { Scene, Three } from "../_rig/mech";
import { clamp, ease, keys, lin, mix, type G } from "../_rig/kit";
import { cameraMatrices } from "../../../../../../src/lib/three/projection";
import { pool3dPoint } from "../../../../../../src/lib/three/games/pool3dLayout";

type P = [number, number];
type F = (t: number) => number;
type K = [number, number][];
const R = 8.727, M = 1.27 / 326, BALL_Y = R * M, BASE = 900;
const POCKETS: P[] = [[28, 54], [362, 54], [25, 378], [365, 378], [28, 702], [362, 702]];
interface Ball { x: number; y: number; down?: number }
type Table = Record<number, Ball>;
type Play = (t: number) => Table;

/** A small table of its own for the pictures: balls that knock, cushions that give, pockets that take. */
function roll(start: Record<number, P>, hit: { id: number; v: P }, secs: number, slow = 62): Play {
  const HZ = 480, KEEP = 8, b = Object.entries(start).map(([id, p]) => ({ id: +id, x: p[0], y: p[1], vx: 0, vy: 0, down: -1 })), frames: any[] = [];
  Object.assign(b.find((q) => q.id === hit.id)!, { vx: hit.v[0], vy: hit.v[1] });
  for (let n = 0; n <= secs * HZ; n++) {
    if (n % KEEP === 0) frames.push(b.map((q) => ({ x: q.x, y: q.y, down: q.down })));
    for (const q of b) {
      if (q.down >= 0) continue; const v = Math.hypot(q.vx, q.vy), k = v > 0 ? Math.max(0, v - slow / HZ) / v : 0; q.vx *= k; q.vy *= k; q.x += q.vx / HZ; q.y += q.vy / HZ;
      if (POCKETS.some((p) => Math.hypot(p[0] - q.x, p[1] - q.y) < 15.5)) { q.down = n / HZ; continue; }
      if (POCKETS.some((p) => Math.hypot(p[0] - q.x, p[1] - q.y) < 25)) continue;
      if (q.x < 32 + R && q.vx < 0) q.vx *= -0.72; if (q.x > 358 - R && q.vx > 0) q.vx *= -0.72; if (q.y < 58 + R && q.vy < 0) q.vy *= -0.72; if (q.y > 698 - R && q.vy > 0) q.vy *= -0.72;
    }
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
      const p = b[i]!, q = b[j]!; if (p.down >= 0 || q.down >= 0) continue; const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d >= 2 * R || d < 1e-6) continue;
      const nx = dx / d, ny = dy / d, rel = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny, o = (2 * R - d) / 2; p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o;
      if (rel > 0) { const im = rel * 0.97; p.vx -= nx * im; p.vy -= ny * im; q.vx += nx * im; q.vy += ny * im; }
    }
  }
  return (t) => { const f = clamp(t, 0, secs - 0.02) * (HZ / KEEP), i = Math.floor(f), k = f - i, u = frames[i]!, v = frames[Math.min(i + 1, frames.length - 1)]!; return Object.fromEntries(b.map((q, n) => [q.id, { x: mix(u[n].x, v[n].x, k), y: mix(u[n].y, v[n].y, k), down: u[n].down }])); };
}

const edit = (play: Play, clock: F) => (s: any, t: number) => {
  const now = play(t), ids = s.balls.map((b: any) => b.id);
  s.set = 0; s.phase = 1; s.over = 0; s.shotTicks = 99; s.firstHit = 1; s.shotCue = 0; s.shotBlack = 0; s.zoneBall = -1; s.nextBall = -1; s.posTick = -999; s.topBack = 0; s.side = 0;
  let gone = 0;
  s.balls = [...new Set<number>([...ids, 9, 10, 11, 12])].map((id) => {
    const b = now[id]; if (!b) { if (id >= 1 && id <= 7) gone++; return { id, x: 28 * 256, y: 702 * 256, vx: 0, vy: 0, down: 1, downAt: s.tick - 999 }; }
    if (b.down !== undefined && b.down >= 0) { if (id >= 1 && id <= 7) gone++; return { id, x: b.x * 256, y: b.y * 256, vx: 0, vy: 0, down: 1, downAt: s.tick - Math.round((t - clock(b.down)) * 60) }; }
    return { id, x: b.x * 256, y: b.y * 256, vx: 0, vy: 0, down: 0 };
  });
  s.spotsDown = gone;
};
type View = [number, P, number, P, number, number];
/** The camera from place to place: [when, over this point, how high, looking at this point, how wide, how high it looks]. */
const camera = (vs: View[]): Scene["hooks"] => ({
  "pool3dLayout.pool3dCueCamera": (_o, a, t) => {
    const g = (f: (v: View) => number) => keys(t, vs.map((v) => [v[0], f(v)]) as K), p = (x: number, y: number, h: number) => pool3dPoint(x, y, h);
    return cameraMatrices({ eye: p(g((v) => v[1][0]), g((v) => v[1][1]), g((v) => v[2])), target: p(g((v) => v[3][0]), g((v) => v[3][1]), g((v) => v[5])), up: [0, 1, 0], fovY: g((v) => v[4]), near: 0.05, far: 40 }, a[0].w, a[0].h);
  },
  "pool.poolAimGuide": () => null,
});
const at = (x: number, y: number, h = BALL_Y) => new THREE.Vector3(...pool3dPoint(x, y, h));
/** The game's own cue: its tip `off` metres from the white's centre along `way` (from the white out along the stick). */
function cue(k: Three, white: P, way: THREE.Vector3, off: number, lift = new THREE.Vector3()) {
  const c = k.find((o) => o.type === "Group" && o.children.length === 4 && o.children.every((q: any) => q.isMesh && q.geometry.type === "CylinderGeometry") && Math.abs(o.children[3]!.position.z - 0.007) < 0.002)[0]; if (!c) return;
  const d = way.clone().normalize(), p = at(...white).add(lift).addScaledVector(d, off); c.visible = true; c.position.copy(p); c.lookAt(p.clone().add(d)); (c.children[0] as any).material.emissive.set("#a07a42").multiplyScalar(clamp(d.y) * 0.75); c.updateMatrixWorld(true);
}
/** The table as the pictures need it: no waiting halo under the white, and every ball at its own true size, as close views draw it. */
const tidy = (k: Three) => k.find((o: any) => o.isMesh).forEach((o: any) => { const p = o.geometry.parameters; if (o.geometry.type === "RingGeometry" && Math.abs(o.material.opacity - 0.28) < 0.281 && p.outerRadius / p.innerRadius > 1.5) o.visible = false; else if (o.geometry.type === "SphereGeometry" && p.radius > 0.025 && p.radius < 0.05 && o.material.clearcoat !== undefined) o.scale.setScalar(BALL_Y / p.radius); });
const flat = (dx: number, dy: number, up: number) => { const l = Math.hypot(dx, dy); return new THREE.Vector3((dx / l) * Math.cos(up), Math.sin(up), (dy / l) * Math.cos(up)); };
const line = (k: Three, a: P, b: P, colour: string, o: number, from = 0, to = 0, w = 0.0055) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, len = l - from - to; if (len < 1 || o <= 0.01) return;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len * M), new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: o, depthWrite: false, toneMapped: false })); m.rotation.set(-Math.PI / 2, 0, Math.atan2(-ux, -uy)); m.position.copy(at(a[0] + ux * (from + len / 2), a[1] + uy * (from + len / 2), 0.003)); m.renderOrder = 3; k.group.add(m);
};
const ring = (k: Three, p: P, r: number, o: number, colour = "#f2c75c", w = 1.6) => { if (o <= 0.01) return; const m = new THREE.Mesh(new THREE.RingGeometry(r * M, (r + w) * M, 48), new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: o, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.copy(at(p[0], p[1], 0.0028)); m.renderOrder = 3; k.group.add(m); };
/** Where the white has just been: a soft streak lying on the cloth, thinning to nothing. */
function tail(k: Three, where: (t: number) => P, t: number, since: number, long: number, o = 0.55, w = 5.4) {
  if (Math.hypot(where(t)[0] - where(since)[0], where(t)[1] - where(since)[1]) < 16) return; const N = 26, pos: number[] = [], col: number[] = [], ix: number[] = []; const pts = Array.from({ length: N + 1 }, (_, i) => where(t - (Math.min(long, t - since) * i) / N));
  for (let i = 0; i <= N; i++) { const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(N, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e9, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, u = 1 - i / N, h = w * u; for (const s of [-1, 1]) { pos.push(...at(pts[i]![0] + nx * h * s, pts[i]![1] + ny * h * s, 0.0025).toArray()); col.push(1, 1, 0.93, o * u * u); } if (i < N) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.renderOrder = 2; k.group.add(m);
}
/** The hall's own light at a pocket as a ball goes in. */
const lightAt = (g: G, p: P, a: number, size = 90) => { if (a < 0 || a > 0.9) return; const [x, y] = g.at3(...pool3dPoint(p[0], p[1], 0)); const k = Math.min(1, a / 0.08) * (1 - a / 0.9); g.glow(x, y, size, "#FFE3A0", 0.85 * k); };
const click = (g: G, p: P, a: number) => { if (a < 0 || a > 0.22) return; const [x, y] = g.at3(...pool3dPoint(p[0], p[1], BALL_Y)); g.glow(x, y, 20, "#FFFFFF", 0.7 * (1 - a / 0.22)); };

/* ---- A: the massé. ---- */
const SA = 1.75, CA = 3.15, W0: P = [178, 548], YEL: P = [328, 392], DROPA = 3.5;
const HOOK = new THREE.CatmullRomCurve3([[178, 548], [148, 500], [131, 450], [139, 402], [176, 374], [238, 373], [312, 398]].map(([x, y]) => new THREE.Vector3(x!, y!, 0)), false, "centripetal");
const whiteA = (t: number): P => {
  if (t < SA) return W0; if (t < CA) { const p = HOOK.getPointAt(clamp(lin(t, [[SA, 0], [2.2, 0.4], [2.6, 0.62], [CA, 1]]) )); return [p.x, p.y]; }
  const u = 1 - Math.exp(-(t - CA) * 2.6); return [312 + 14 * u, 398 + 44 * u];
};
const playA: Play = (t) => ({ 0: { x: whiteA(t)[0], y: whiteA(t)[1] }, 8: { x: 176, y: 446 }, 10: { x: 206, y: 457 }, 12: { x: 92, y: 250 }, 9: { x: 262, y: 205 }, 5: { x: 150, y: 160 }, 1: t < CA ? { x: YEL[0], y: YEL[1] } : { x: Math.min(354, YEL[0] + (t - CA) * 78), y: Math.max(382, YEL[1] - (t - CA) * 30), ...(t >= DROPA ? { down: DROPA } : {}) } });

/* ---- B: the plant. ---- */
const PK: P = [362, 54], B2: P = [312, 112], away = (a: P, b: P, d: number): P => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] - ((b[0] - a[0]) / l) * d, a[1] - ((b[1] - a[1]) / l) * d]; };
const G1 = away(B2, PK, 2 * R), B1: P = [252, 196], G0 = away(B1, G1, 2 * R), WB: P = [196, 350], SB = 2.25;
const vb = 470, lb = Math.hypot(G0[0] - WB[0], G0[1] - WB[1]);
const simB = roll({ 0: WB, 2: B1, 6: B2, 11: [120, 150], 8: [92, 300], 9: [330, 300], 4: [70, 90] }, { id: 0, v: [((G0[0] - WB[0]) / lb) * vb, ((G0[1] - WB[1]) / lb) * vb] }, 3);
const RATE_B = 0.62, playB: Play = (t) => simB(Math.max(0, t - SB) * RATE_B);

/* ---- C: pot and split. ---- */
const T5: P = [318, 408], PM: P = [365, 378], GC = away(T5, PM, 2 * R), WC: P = [236, 556], SC = 1.5, vc = 1250, lc = Math.hypot(GC[0] - WC[0], GC[1] - WC[1]);
const nC = [(PM[0] - T5[0]) / Math.hypot(PM[0] - T5[0], PM[1] - T5[1]), (PM[1] - T5[1]) / Math.hypot(PM[0] - T5[0], PM[1] - T5[1])], dC = [(GC[0] - WC[0]) / lc, (GC[1] - WC[1]) / lc], dot = nC[0]! * dC[0]! + nC[1]! * dC[1]!, tC = [dC[0]! - dot * nC[0]!, dC[1]! - dot * nC[1]!], tl = Math.hypot(tC[0]!, tC[1]!), way: P = [tC[0]! / tl, tC[1]! / tl], side: P = [-way[1], way[0]];
const pack = (r: number, c: number): P => { const d = 157 + r * R * 1.75, o = c * R * 2.02 - 1.5; return [GC[0] + way[0] * d + side[0] * o, GC[1] + way[1] * d + side[1] * o]; };
const simC = roll({ 0: WC, 5: T5, 9: pack(0, 0), 2: pack(1, -0.5), 8: pack(1, 0.5), 3: pack(2, -1), 11: pack(2, 0), 6: pack(2, 1) }, { id: 0, v: [dC[0]! * vc, dC[1]! * vc] }, 5, 80);
const clockC = (t: number) => (t < SC ? 0 : lin(t, [[SC, 0], [1.9, 0.15], [2.5, 0.4], [3.1, 0.75], [4.3, 1.68], [4.8, 2.1]])), backC = (q: number) => { let a = SC, b = 5; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (clockC(m) < q) a = m; else b = m; } return a; };
const playC: Play = (t) => simC(clockC(t));

const base = { settle: 40, tick: (t: number) => BASE + Math.round(t * 60) };
const HAND: P = [306, 640];
export default [
  {
    ...base, id: "a", secs: 4.6, stills: [0.25, 1.2, 1.79, 2.35, 2.9, 3.52], edit: edit(playA, (d) => d),
    hooks: camera([[0, [205, 735], 0.62, [190, 465], 50, 0], [0.45, [205, 735], 0.62, [190, 465], 50, 0], [1.2, [262, 668], 0.44, [178, 512], 50, 0.07], [1.75, [262, 668], 0.44, [178, 512], 50, 0.07], [2.3, [196, 660], 1.42, [212, 452], 52, 0], [2.85, [222, 640], 1.36, [234, 436], 52, 0], [3.4, [262, 505], 0.62, [335, 395], 46, 0], [4.6, [258, 512], 0.68, [332, 400], 46, 0]]),
    three(k, t) {
      tidy(k);
      const up = ease(t, 0.5, 1.15), el = mix(0.09, 1.16, up), s = t - SA, w = flat(mix(0.02, 0.62, up), 1, el), off = s < 0 ? mix(0.055, 0.12, ease(t, 1.3, 1.6)) - 0.075 * ease(t, 1.68, SA) : 0.045 + 0.5 * ease(s, 0.06, 0.4);
      if (s < 0.4) cue(k, W0, w, off, new THREE.Vector3(-0.012 * up - 1.1 * ease(s, 0.12, 0.38), 0, 0));
      line(k, W0, [176.6, 464], "#ffffff", 0.8 * (1 - ease(t, 0.35, 0.6)), 10, 0);
      if (t > SA) tail(k, whiteA, t, SA, 0.62, 0.6 * (1 - ease(t, CA, CA + 0.5)));
    },
    art(g, t) {
      const y = mix(HAND[1], 470, ease(t, 0.45, 1.1)); if (t < 0.4) g.thumb(...HAND, { down: t > 0.15 }); else if (t < 1.6) g.thumb(HAND[0], y, { down: true, from: t < 1.35 ? [HAND, [HAND[0], (HAND[1] + y) / 2]] : [] }); else if (t < 1.95) { const u = ease(t, 1.62, SA); g.thumb(HAND[0], mix(470, 600, u), { down: true, from: [[HAND[0], 470], [HAND[0], mix(470, 600, u * 0.5)]] }); }
      click(g, [W0[0], W0[1]], t - SA); click(g, [320, 395], t - CA); lightAt(g, PM, t - DROPA);
    },
  },
  {
    ...base, id: "b", secs: 4.5, stills: [0.35, 1.3, 2.05, 2.8, 3.16, 3.4], edit: edit(playB, (d) => SB + d / RATE_B),
    hooks: camera([[0, [158, 492], 0.98, [244, 236], 58, 0], [2.25, [158, 492], 0.98, [244, 236], 58, 0], [2.95, [205, 350], 0.8, [280, 165], 54, 0], [3.5, [240, 246], 0.6, [325, 104], 52, 0], [4.5, [232, 256], 0.64, [320, 108], 52, 0]]),
    three(k, t) {
      tidy(k);
      const now = playB(t), still = (id: number, p: P) => 1 - clamp((Math.hypot(now[id]!.x - p[0], now[id]!.y - p[1]) - 0.5) / 4), s1 = still(2, B1), s2 = still(6, B2), gold = "#f2c75c"; ring(k, B1, 12, ease(t, 0.3, 0.42) * s1); line(k, B1, G1, gold, 0.95 * ease(t, 0.75, 0.95) * s1, 14, 0, 0.007); ring(k, B2, 12, ease(t, 0.75, 0.87) * s2); line(k, B2, PK, gold, 0.95 * ease(t, 1.18, 1.36) * s2, 14, 15, 0.007); ring(k, [360, 56], 17, ease(t, 1.18, 1.3) * (t < 4 ? 1 : 0), gold, 2.4);
      if (t > 1.4 && t < SB) line(k, WB, G0, "#ffffff", 0.8, 11, 0);
      const s = t - SB, w = flat(WB[0] - G0[0], WB[1] - G0[1], 0.1), d = s < 0 ? 0.045 + 0.13 * ease(t, 1.55, 2.0) - 0.13 * ease(t, 2.12, SB) : 0.04 + 0.5 * ease(s, 0.08, 0.5); if (s < 0.45 && t > 1.35) cue(k, WB, w, d); if (s > 0) tail(k, (q) => { const b = playB(q)[0]!; return [b.x, b.y]; }, t, SB, 0.3, 0.45);
    },
    art(g, t) {
      const tap = (p: P, a: number) => { const u = t - a; if (u > -0.18 && u < 0.24) { const [x, y] = g.at3(...pool3dPoint(p[0], p[1], 0)); g.thumb(x + 3, y + 6, { down: u > -0.02 && u < 0.14 }); } };
      tap(B1, 0.3); tap(B2, 0.75); tap([358, 60], 1.2);
      if (t > 1.5 && t < SB + 0.08) { const y = mix(560, 660, ease(t, 1.55, 2.0)) - 100 * ease(t, 2.12, SB); g.thumb(150, y, { down: true, from: t > 1.7 && t < 2.1 ? [[150, 560], [150, (560 + y) / 2]] : [] }); }
      click(g, WB, t - SB); click(g, [(G0[0] + B1[0]) / 2, (G0[1] + B1[1]) / 2], t - SB - 0.52); click(g, [(G1[0] + B2[0]) / 2, (G1[1] + B2[1]) / 2], t - SB - 0.9); const d = playB(t)[6]!; if (d.down !== undefined && d.down >= 0) lightAt(g, PK, t - SB - d.down / RATE_B, 110);
    },
  },
  {
    ...base, id: "c", secs: 4.8, stills: [0.3, 1.25, 1.98, 2.52, 2.95, 4.28], edit: edit(playC, backC),
    hooks: camera([[0, [205, 720], 0.95, [246, 420], 60, 0], [1.5, [205, 720], 0.95, [246, 420], 60, 0], [2.1, [215, 610], 1.0, [255, 370], 56, 0], [2.6, [205, 470], 0.85, [218, 285], 54, 0], [3.2, [195, 470], 1.15, [205, 280], 56, 0], [4.2, [195, 560], 2.3, [195, 350], 56, 0], [4.8, [195, 560], 2.3, [195, 350], 56, 0]]),
    three(k, t) {
      tidy(k);
      const s = t - SC; if (s < 0) { line(k, WC, GC, "#ffffff", 0.8, 11, 0); line(k, T5, [357, 383], "#f2c75c", 0.95, 11, 0); line(k, GC, [GC[0] + way[0] * 132, GC[1] + way[1] * 132], "#ffffff", 0.38, 4, 0); }
      const w = flat(-dC[0]!, -dC[1]!, 0.1), d = s < 0 ? 0.045 + 0.14 * ease(t, 0.6, 1.15) - 0.14 * ease(t, 1.38, SC) : 0.04 + 0.6 * ease(s, 0.05, 0.4); if (s < 0.4) cue(k, WC, w, d); if (s > 0) tail(k, (q) => { const b = playC(q)[0]!; return [b.x, b.y]; }, t, SC, 0.34, 0.5 * (1 - ease(t, 2.7, 3.2)));
    },
    art(g, t) {
      const y = mix(580, 676, ease(t, 0.6, 1.15)) - 96 * ease(t, 1.38, SC); if (t < SC + 0.1) g.thumb(236, y, { down: t > 0.45, from: t > 0.75 && t < 1.36 ? [[236, 580], [236, (580 + y) / 2]] : [] });
      click(g, WC, t - SC); for (const id of [5, 2, 3, 6]) { const b = playC(t)[id]!; if (b.down !== undefined && b.down >= 0) lightAt(g, POCKETS.reduce((a, p) => (Math.hypot(p[0] - b.x, p[1] - b.y) < Math.hypot(a[0] - b.x, a[1] - b.y) ? p : a)), t - backC(b.down), 90); }
    },
  },
] satisfies Scene[];
