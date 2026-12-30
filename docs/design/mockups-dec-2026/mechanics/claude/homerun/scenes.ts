/**
 * Home Run's three ideas in its own night park: its batter, pitcher, fielders, runners, balls and board, set where an idea needs them.
 * Metres: the plate at 0, 0, x toward first base, −z toward centre field.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as T from "three";
import { HOMERUN_ZONE_X0, HOMERUN_ZONE_X1, HOMERUN_ZONE_Y0, HOMERUN_ZONE_Y1 } from "../../../../../../src/lib/arcade/homerun";
import { HR7_BALL_R } from "../../../../../../src/lib/arcade/homerunInnings";
import { HOMERUN_PARK_DIR, HOMERUN_PARK_EYE, HOMERUN_PARK_ZONE, homerunParkAt, homerunParkPitch, homerunParkPt, homerunParkView } from "../../../../../../src/lib/arcade/homerunPark.renderer";
import type { Scene, Three } from "../_rig/mech";
import { clamp, ease, keys, lin, mix, rand, type G } from "../_rig/kit";

type V = [number, number, number];
interface Person { name: string; p: V; flip: boolean; turn?: number; slide?: number; bend?: number }
const V3 = (a: readonly number[]) => new T.Vector3(...(a as V));
const vmix = (a: readonly number[], b: readonly number[], k: number): V => [0, 1, 2].map((i) => mix(a[i]!, b[i]!, k)) as V;
const BALL = HR7_BALL_R * 0.0055, SWING = 6;
const CX = (HOMERUN_ZONE_X0 + HOMERUN_ZONE_X1) / 2, CY = (HOMERUN_ZONE_Y0 + HOMERUN_ZONE_Y1) / 2, QX = (HOMERUN_ZONE_X1 - HOMERUN_ZONE_X0) / 4, QY = (HOMERUN_ZONE_Y1 - HOMERUN_ZONE_Y0) / 4;
const MOUND: V = [0.02, 0.23, -14.1];
/** A pitch that crosses the plate this far from the zone's middle (in half zones, + to the right and down). */
const pitch = (x: number, y: number, kind: number, breakX: number, breakY: number, slot = 0): any => ({ kind, plateX: CX + x * QX * 2, plateY: CY + y * QY * 2, breakX, breakY, mph: 90, slot, flight: 50 });
const RGB: Record<number, string> = { 0: "255,255,255", 1: "255,122,122", 4: "126,226,255", 5: "250,214,120" };
const size = (at: readonly number[], least = 2.3) => Math.max(least, BALL * homerunParkPt(homerunParkView(), at as V).k);
/** A pitch on its way, `u` of the way in, with the game's own light behind it. */
function coming(p: any, u: number, t: number, long = 0.62): any {
  const px = (v: number) => { const at = homerunParkPitch(p, v); return { at, r: size(at, 0) }; }, from = Math.max(0, u - long), b = px(u), pts = Array.from({ length: 23 }, (_, i) => px(from + ((u - from) * i) / 22));
  return { at: b.at, dx: 0, dy: 0, r: b.r, spin: t * 25, ring: null, trails: [{ pts, rgb: "255,255,255", a: 0.34 }, { pts: pts.slice(9), rgb: RGB[p.kind], a: 0.62 }] };
}
/** A ball in the air along `path` (0 to 1), with a trail that begins at it. */
function flying(path: (k: number) => V, k: number, t: number, o: { tail?: number; least?: number; a?: number } = {}): any {
  const px = (v: number) => { const at = path(v); return { at, r: size(at, o.least ?? 2.3) }; }, from = Math.max(0, k - (o.tail ?? 0.45)), b = px(k);
  return { at: b.at, dx: 0, dy: 0, r: b.r, spin: t * 18, ring: null, trails: k > 0.01 && k < 1 ? [{ pts: Array.from({ length: 23 }, (_, i) => px(from + ((k - from) * i) / 22)), rgb: "255,250,244", a: o.a ?? 0.62 }] : [] };
}
const arc = (a: readonly number[], b: readonly number[], up: number) => (k: number): V => { const p = vmix(a, b, k); p[1] += up * 4 * k * (1 - k); return p; };
/** Not drawn: a ball high over the field is what brings the crowd to its feet. */
const cheer = (k: number): any => ({ at: [0, 2.6 + 6 * k, -4 - 24 * k], dx: 0, dy: 0, r: 0, spin: 0, ring: null, trails: [] });

/** The batter's pose and bat, by when he meets the ball (seconds). */
function bat(t: number, meet: number | null, low: boolean, waiting: boolean, hold = 0.12): any {
  if (meet === null || t < meet - SWING / 60) return { pose: waiting ? "bat-load" : "bat-stance", k: null, low };
  const g = (t - meet) * 60 + SWING, k = g > SWING ? Math.max(SWING, g - hold * 60) : g;
  return { pose: k < 1 ? "bat-load" : k < SWING - 1 ? "bat-drop" : k < SWING + 2 ? (low ? "bat-low" : "bat-swing") : k < SWING + 5 ? "bat-wrap" : "bat-follow", k: g > SWING && k < g ? null : k, low };
}
/** The pitcher, by when he lets go. */
const throwing = (t: number, go: number, low = false) => { const w = (t - go) * 60; return w < -39 ? "pit-set" : w < -18 ? "pit-lift" : w < -4 ? "pit-stride" : w < 12 ? (low ? "pit-low" : "pit-throw") : "pit-after"; };

interface Shot {
  score: (t: number) => { runs: number; onBase: number; outs: number; balls: number; strikes: number; bases: number; left: number };
  play: (t: number, v: any) => { people: Person[]; balls: any[]; batter: any; zone?: boolean | null; hit?: any; hand?: any; flashes?: any; hot?: number | null };
  view?: (t: number) => { eye: V; to: V };
  noBatter?: (t: number) => boolean;
  three?: (k: Three, t: number) => void;
}
let cast: Person[] = [];
const home: { eye: V; to: V } = { eye: [...HOMERUN_PARK_EYE] as V, to: [0, 1, 2].map((i) => HOMERUN_PARK_EYE[i]! + HOMERUN_PARK_DIR[i]!) as V };
const slid = new Map<T.BufferGeometry, T.BufferGeometry>();
/** A tired man: bent at the waist, his head down. */
function bentOf(g: T.BufferGeometry): T.BufferGeometry {
  const had = slid.get(g);
  if (had) return had;
  const n = g.clone(), p = g.getAttribute("position"), q = g.getAttribute("normal"), P = new Float32Array(p.count * 3), N = new Float32Array(p.count * 3), hip = 0.98;
  for (let i = 0; i < p.count; i++) {
    const a = 0.95 * ease(p.getY(i), hip - 0.1, hip + 0.28), c = Math.cos(a), s = Math.sin(a), Y = p.getY(i) - hip, Z = p.getZ(i);
    P.set([p.getX(i), hip + Y * c - Z * s, Y * s + Z * c - 0.12 * ease(p.getY(i), 0.3, hip)], i * 3); N.set([q.getX(i), q.getY(i) * c - q.getZ(i) * s, q.getY(i) * s + q.getZ(i) * c], i * 3);
  }
  n.setAttribute("position", new T.BufferAttribute(P, 3)); n.setAttribute("normal", new T.BufferAttribute(N, 3)); n.boundingSphere = null; slid.set(g, n);
  return n;
}
/** A runner laid into a slide: his legs out in front of him, his back low, one hand up. */
function slideOf(g: T.BufferGeometry): T.BufferGeometry {
  const had = slid.get(g);
  if (had) return had;
  const n = g.clone(), p = g.getAttribute("position"), q = g.getAttribute("normal"), P = new Float32Array(p.count * 3), N = new Float32Array(p.count * 3), hip = 0.86;
  const low: number[] = [];
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = q.getX(i), ny = q.getY(i), nz = q.getZ(i);
    const arm = Math.abs(x) > 0.4 && y > 0.52 ? 1 : 0, legs = (1 - ease(y, hip - 0.16, hip + 0.12)) * (1 - arm), knee = x > 0 ? 1 - ease(y, 0.36, 0.56) : 0;
    const turn = (a: number, py: number, pz: number) => { const c = Math.cos(a), s = Math.sin(a), Y = y - py, Z = z - pz; y = py + Y * c - Z * s; z = pz + Y * s + Z * c; [ny, nz] = [ny * c - nz * s, ny * s + nz * c]; };
    x *= mix(1, 0.5, legs);
    if (knee) turn(0.5 * knee, 0.48, 0.2);
    turn(mix(-1.25, -1.45, legs), hip, 0);
    void nx; P.set([x, y, z], i * 3); N.set([nx, ny, nz], i * 3); low.push(y);
  }
  const floor = low.sort((a, b) => a - b)[Math.round(low.length * 0.15)]!;
  for (let i = 0; i < p.count; i++) P[i * 3 + 1] = Math.max(0.02, P[i * 3 + 1]! - floor + 0.05);
  n.setAttribute("position", new T.BufferAttribute(P, 3)); n.setAttribute("normal", new T.BufferAttribute(N, 3));
  n.boundingSphere = null; slid.set(g, n);
  return n;
}
function scene(id: string, secs: number, stills: number[], o: Shot, art: Scene["art"]): Scene {
  const at = (t: number) => o.view?.(t) ?? home;
  return {
    id, secs, stills, settle: 26, tick: () => 4,
    edit: (s, t) => { const q = o.score(t); Object.assign(s.inn, { runs: q.runs, onBase: q.onBase, outs: q.outs, balls: q.balls, strikes: q.strikes, bases: q.bases, kept: [3] }); s.acted = 1; },
    hooks: {
      "homerunPark.homerunParkPlay": (f, a, t) => {
        const v = f(...a), q = o.score(t);
        Object.assign(v, { zone: null, hand: null, hit: null, flashes: null, blooms: [], spot: null, balls: [] });
        v.board = { b: q.balls, s: q.strikes, o: q.outs, bases: q.bases, runs: q.runs, full: 11, innings: { n: 2, left: q.left } };
        v.people = v.people.filter((p: any) => p.name.startsWith("fld"));
        const mine = o.play(t, v);
        v.gaps.hot = mine.hot ?? null; delete mine.hot;
        Object.assign(v, mine);
        cast = v.people;
        return v;
      },
      // The park's own lens, from wherever the view stands.
      "homerunPark.homerunParkPt": (f, a, t) => {
        const c = at(t);
        if (c === home) return f(...a);
        const [cam, p] = a, F = V3(c.to).sub(V3(c.eye)).normalize(), R = new T.Vector3(-F.z, 0, F.x).normalize(), U = new T.Vector3().crossVectors(R, F), d = V3(p).sub(V3(c.eye)), k = cam.f / Math.max(0.2, d.dot(F));
        return { x: cam.cx + d.dot(R) * k, y: cam.cy - d.dot(U) * k, k };
      },
    },
    three(k, t) {
      const c = at(t);
      if (c !== home) {
        const m = new T.Matrix4().lookAt(V3(c.eye), V3(c.to), new T.Vector3(0, 1, 0)).setPosition(V3(c.eye));
        k.camera.matrixWorld.copy(m); k.camera.matrix.copy(m); k.camera.matrixWorldInverse.copy(m).invert(); m.decompose(k.camera.position, k.camera.quaternion, k.camera.scale);
      }
      const meshes = k.find((q: any) => q.isMesh && q.visible && Array.isArray(q.material) && q.geometry.getAttribute("position")?.count > 500) as T.Mesh[];
      const man = (p: V) => meshes.find((m) => Math.abs(m.position.x - p[0]) + Math.abs(m.position.y - p[1]) + Math.abs(m.position.z - p[2]) < 0.002);
      const hitter = man([-0.98, 0, 0.12]);
      if (hitter && o.noBatter?.(t)) hitter.visible = false;
      for (const p of cast) {
        const m = p.turn !== undefined || p.slide || p.bend ? man(p.p) : undefined;
        if (!m) continue;
        if (p.turn !== undefined) m.rotation.y = p.turn;
        if (p.slide) m.geometry = slideOf(m.geometry);
        if (p.bend) m.geometry = bentOf(m.geometry);
        m.updateMatrixWorld(true);
      }
      o.three?.(k, t);
    },
    art,
  };
}
/** Light lying on the ground, as the lit gaps are. */
function lightStrip(k: Three, a: V, b: V, wide: number, colour: string, from: number, to: number, strength: number) {
  const n = 24, p: number[] = [], c: number[] = [], ix: number[] = [], A = V3(a), d = V3(b).sub(A), s = new T.Vector3(-d.z, 0, d.x).normalize(), ink = new T.Color(colour);
  for (let i = 0; i <= n; i++) { const u = mix(from, to, i / n), q = A.clone().addScaledVector(d, u), e = strength * Math.min(1, (i / n) * 4 + 0.1) * (0.55 + 0.45 * (i / n)); for (const [w, m] of [[-1, 0], [0, 1], [1, 0]] as const) { p.push(q.x + s.x * w * wide, 0.03, q.z + s.z * w * wide); c.push(ink.r * e * m, ink.g * e * m, ink.b * e * m); } if (i) for (const j of [0, 1]) { const o = i * 3 + j; ix.push(o - 3, o, o - 2, o, o + 1, o - 2); } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.setIndex(ix);
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
  m.renderOrder = 2; k.group.add(m);
}
/** Clay kicked up at a place on the ground. */
function dust(g: G, p: V, age: number, much = 1, seed = 3) {
  if (age < 0 || age > 1.3) return;
  const r = rand(seed), c = g.c;
  c.save();
  for (let i = 0; i < 26 * much; i++) {
    const a = r() * 6.28, v = 0.35 + r() * 0.9, out = v * (1 - Math.exp(-age * 3.2)), up = (0.1 + r() * 0.55) * (1 - Math.exp(-age * 4)) , [x, y, k] = g.at3(p[0] + Math.cos(a) * out, 0.05 + up, p[2] + Math.sin(a) * out), R = k * (0.1 + 0.28 * Math.min(1, age * 1.6) * (0.5 + r())), q = c.createRadialGradient(x, y, 0, x, y, R);
    const al = 0.25 * (1 - age / 1.3); q.addColorStop(0, `rgba(196,134,98,${al})`); q.addColorStop(1, "rgba(172,110,78,0)"); c.fillStyle = q; c.fillRect(x - R, y - R, R * 2, R * 2);
  }
  c.restore();
}

/* ---------------------------------------------------------------- a: send him */

const MEET = 0.42, GRAB = 1.72, THROW = 1.98, ROUND = 1.72, SENT = 1.66, DOWN = 2.86, SAFE = 3.12, TAG = 3.26;
const SECOND: V = [0, 0, -24.8], THIRD: V = [-12.4, 0, -12.4], FIRST: V = [12.4, 0, -12.4], LIE: V = [-19.5, 0, -31.5], PLATE: V = [-0.1, 0, 0.02], CATCH: V = [0.86, 0, -0.62];
const RUN = Math.PI / 4;
const pA = pitch(0.1, 0.1, 0, 0, 0), hitA = arc(homerunParkPitch(pA, 1), [LIE[0], 0.1, LIE[2]], 2.2);
const GLOVE: V = [0.42, 0.62, -0.42];
const throwIn = arc([LIE[0] + 0.5, 1.9, LIE[2] + 0.6], GLOVE, 1.5);
const runnerAt = (t: number): V => {
  if (t < ROUND) { const k = ease(t, MEET - 0.2, ROUND + 0.35) / ease(ROUND, MEET - 0.2, ROUND + 0.35); return vmix(SECOND, THIRD, k); }
  // The last strides into a slide, and it stops with a foot on the plate.
  const stop: V = [PLATE[0] - 0.62, 0, PLATE[2] - 0.62], k = lin(t, [[ROUND, 0], [DOWN, 0.86], [SAFE, 0.975], [SAFE + 0.16, 1]]);
  return vmix(THIRD, stop, k);
};
const viewA = (t: number) => {
  const k = ease(t, 0.62, 1.3), z = ease(t, 1.95, 2.95), eye = vmix([5.6, 3.3, 7.6], [0.95, 1.75, 6.3], z), to = vmix([-3.2, 1.5, -5.6], [-0.34, 1.3, -0.6], z);
  return k <= 0 ? home : { eye: vmix(home.eye, eye, k), to: vmix(vmix(home.eye, home.to, 1.2), to, k) };
};
const A: Shot = {
  score: (t) => ({ runs: t < SAFE ? 4 : 5, onBase: t < MEET ? 6 : 7, outs: 1, balls: 1, strikes: 1, bases: t < MEET ? 2 : t < ROUND ? 1 : 5, left: 14 }),
  view: viewA,
  noBatter: (t) => t > 0.74,
  play(t, v) {
    const legs = Math.floor(t * 11) % 2 ? "run-0" : "run-1", r = runnerAt(t), people: Person[] = v.people;
    people.push({ name: throwing(t, MEET - 0.8), p: MOUND, flip: false });
    people.push(t < DOWN ? { name: t < MEET - 0.1 ? "run-stand" : legs, p: t < MEET - 0.1 ? [-1.4, 0, -23.4] : r, flip: false, turn: t < MEET - 0.1 ? 0 : t < ROUND ? mix(-RUN, RUN, ease(t, ROUND - 0.22, ROUND)) : RUN } : { name: "run-stand", p: r, flip: false, turn: RUN - 0.1, slide: 1 });
    if (t > 0.74 && t < 1.9) people.push({ name: legs, p: vmix([-0.5, 0, -0.2], FIRST, (t - 0.74) / 1.3), flip: true, turn: Math.PI * 0.75 });
    // The man in left field: across to the ball, and a long throw home.
    const f = vmix([-14.5, 0, -33], LIE, ease(t, 0.5, GRAB));
    people.push({ name: t < GRAB - 0.05 ? (Math.floor(t * 9) % 2 ? "fld-run0" : "fld-run1") : t < THROW - 0.14 ? "pit-stride" : t < THROW + 0.3 ? "pit-throw" : "pit-after", p: f, flip: false, turn: t < GRAB - 0.05 ? -Math.PI / 2 : Math.atan2(-LIE[0], -LIE[2]) });
    // The catcher, up from his crouch behind the plate and out to meet the throw.
    if (t > 0.9) people.push({ name: "fld-ready", p: [CATCH[0], 0, CATCH[2]], flip: false, turn: mix(-2.35, -1.15, ease(t, TAG - 0.12, TAG + 0.1)) });
    const balls: any[] = [];
    if (t < MEET) balls.push(coming(pA, clamp((t + 0.34) / (MEET + 0.34)), t));
    else if (t < 1.25) balls.push(flying(hitA, 1 - (1 - (t - MEET) / 0.83) ** 1.6, t));
    else if (t < GRAB) balls.push({ ...flying(hitA, 1, t), at: [LIE[0], 0.08, LIE[2]] });
    else if (t > THROW && t < TAG - 0.04) balls.push(flying(throwIn, (t - THROW) / (TAG - 0.04 - THROW), t, { tail: 0.34, least: 4.4, a: 0.9 }));
    if (t > SAFE) balls.push(cheer(ease(t, SAFE, SAFE + 0.5)));
    return { people, balls, batter: bat(t, MEET, false, t > -1), zone: t < MEET ? true : null, hit: t >= MEET && t < MEET + 0.12 ? { at: homerunParkPitch(pA, 1), r: 58, a: 0.95 * (1 - (t - MEET) / 0.12) } : null };
  },
  three(k, t) {
    const show = ease(t, 1.2, 1.5) * (1 - ease(t, SAFE, SAFE + 0.4));
    if (show > 0) {
      lightStrip(k, THIRD, PLATE, 0.46, "#28d7f0", 0, 1, 0.3 * show * (t < SENT ? 1 : 0.5));
      if (t > SENT) lightStrip(k, THIRD, PLATE, 0.46, "#ffc24d", 0, ease(t, SENT, SENT + 0.35), 0.42 * show);
    }
  },
};

/* ----------------------------------------------------------------- b: sit on it */

const { hw: HW, hh: HH, y: ZY } = HOMERUN_PARK_ZONE;
const PICK = 0.62, GO_B = 1.12, MEET_B = 1.9, LAND_B = 3.0;
const pB = pitch(0.5, 0.5, 1, -26, 60), wallB = homerunParkAt(95, 392), overB: V = [wallB[0], 7.2, wallB[2]];
const hitB = arc(homerunParkPitch(pB, 1), overB, 4.6);
const B: Shot = {
  score: (t) => ({ runs: t < LAND_B - 0.1 ? 4 : 6, onBase: t < LAND_B - 0.1 ? 6 : 7, outs: 1, balls: 1, strikes: 1, bases: t < LAND_B - 0.1 ? 2 : 0, left: 12 }),
  play(t, v) {
    const people: Person[] = v.people, balls: any[] = [];
    people.push({ name: throwing(t, GO_B), p: MOUND, flip: false });
    if (t < MEET_B + 0.1) people.push({ name: "run-stand", p: [-1.5, 0, -23.3], flip: false });
    if (t >= GO_B && t < MEET_B) balls.push(coming(pB, (t - GO_B) / (MEET_B - GO_B), t));
    if (t >= MEET_B) { const k = clamp((t - MEET_B) / (LAND_B - MEET_B)); balls.push(flying(hitB, 1 - (1 - k) ** 1.45, t, { tail: 0.6 })); if (k > 0.4) balls.push(cheer(ease(t, 2.3, 2.8))); }
    return { people, balls, batter: bat(t, MEET_B, true, t > GO_B - 0.15, 0.3), zone: t < MEET_B ? t > 0.9 : null, hot: null, hit: t >= MEET_B && t < MEET_B + 0.14 ? { at: homerunParkPitch(pB, 1), r: 70, a: 0.95 * (1 - (t - MEET_B) / 0.14) } : null, hand: t > GO_B - 0.25 && t < GO_B + 0.08 ? { at: [-0.4, 1.86, -13.36], rgb: RGB[1], a: 0.75 } : null, flashes: t > LAND_B && t < LAND_B + 1.1 ? { at: overB, t: (t - LAND_B) * 60 } : null };
  },
};
/** The four sweet spots: the one you sit on opens, the rest close up. */
function spots(g: G, t: number) {
  const c = g.c, sit = ease(t, PICK - 0.12, PICK + 0.14), near = t > GO_B ? ease(t, GO_B + 0.3, MEET_B) : 0, gone = 1 - ease(t, MEET_B, MEET_B + 0.12);
  if (gone <= 0) return;
  for (const [i, sx, sy] of [[0, -1, 1], [1, 1, 1], [2, -1, -1], [3, 1, -1]] as const) {
    const mine = i === 3, [x, y, k] = g.at3((sx * HW) / 2, ZY + (sy * HH) / 2, 0), w = (HW * k) / 2 - 1.5, h = (HH * k) / 2 - 1.5, r = k * HW * (mine ? mix(0.2, 0.47, sit) : mix(0.2, 0.1, sit)), on = mine ? sit : 0;
    c.save(); c.globalAlpha = gone;
    if (on) { const q = c.createRadialGradient(x, y, 2, x, y, w * 1.35); q.addColorStop(0, `rgba(255,206,96,${0.42 * on + 0.25 * near})`); q.addColorStop(1, `rgba(255,170,40,${0.12 * on})`); c.fillStyle = q; c.fillRect(x - w, y - h, 2 * w, 2 * h); c.strokeStyle = `rgba(255,214,120,${0.75 * on})`; c.lineWidth = 1.6; c.strokeRect(x - w, y - h, 2 * w, 2 * h); }
    c.beginPath(); c.arc(x, y, r, 0, 7);
    c.strokeStyle = mine && sit > 0.4 ? "rgba(255,240,200,.98)" : `rgba(223,233,255,${mix(0.7, 0.4, sit)})`; c.lineWidth = mine ? mix(1.8, 2.8, sit) : 1.6;
    if (mine) { c.shadowColor = "rgba(255,190,70,.9)"; c.shadowBlur = 12 * sit; }
    c.stroke(); c.restore();
  }
}

/* --------------------------------------------------------------- c: foul it off */

const P1 = { p: pitch(0.92, 0.95, 4, -40, 20, 1), go: -0.12, meet: 0.5 }, P2 = { p: pitch(-0.9, -0.8, 1, 40, -20), go: 1.24, meet: 1.86 }, P3 = { p: pitch(0.05, 0, 0, 0, 0), go: 2.86, meet: 3.7 };
const foul1 = arc(homerunParkPitch(P1.p, 1), [9, 5, -9], 3.2), foul2 = arc(homerunParkPitch(P2.p, 1), [-9.5, 9, -12], 3);
const wallC = homerunParkAt(-70, 395), overC: V = [wallC[0], 7.6, wallC[2]], hitC = arc(homerunParkPitch(P3.p, 1), overC, 4.6), LAND_C = 4.62;
/** What is left in the pitcher's arm. */
const arm = (t: number) => keys(t, [[P1.meet + 0.1, 0.62], [P1.meet + 0.45, 0.36], [P2.meet + 0.1, 0.36], [P2.meet + 0.5, 0.15]]);
const C: Shot = {
  score: (t) => ({ runs: t < LAND_C - 0.12 ? 4 : 5, onBase: t < LAND_C - 0.12 ? 6 : 7, outs: 2, balls: 2, strikes: 2, bases: 0, left: Math.ceil(16 - t) }),
  play(t, v) {
    const people: Person[] = v.people, balls: any[] = [], q = t < 0.95 ? P1 : t < 2.25 ? P2 : P3, spent = (t > 1.98 && t < 2.5) || t > 4.25;
    people.push(spent ? { name: "pit-set", p: MOUND, flip: false, bend: 1 } : { name: throwing(t, q.go, !!q.p.slot), p: MOUND, flip: false });
    if (t >= q.go && t < q.meet) { const u = (t - q.go) / (q.meet - q.go), b = coming(q.p, u, t, q === P3 ? 0.26 : 0.62); if (q === P3 && u > 0.15) b.ring = { r: b.r + 5 + 20 * (1 - u), a: 0.4 + 0.5 * u }; balls.push(b); }
    if (t >= P1.meet && t < P1.meet + 0.5) balls.push(flying(foul1, (t - P1.meet) / 0.5, t, { a: 0.9, least: 4 }));
    if (t >= P2.meet && t < P2.meet + 0.5) balls.push(flying(foul2, (t - P2.meet) / 0.5, t, { a: 0.9, least: 4 }));
    if (t >= P3.meet) { const k = clamp((t - P3.meet) / (LAND_C - P3.meet)); balls.push(flying(hitC, 1 - (1 - k) ** 1.45, t, { tail: 0.6 })); if (k > 0.4) balls.push(cheer(ease(t, 4.05, 4.5))); }
    const m = q.meet, thin = q !== P3;
    return { people, balls, batter: bat(t, t > m + (thin ? 0.55 : 9) ? null : m, q === P1, t > q.go - 0.15 && t < m, thin ? 0.03 : 0.3), zone: t < m ? t > q.go - 0.2 : null, hit: t >= m && t < m + 0.12 ? { at: homerunParkPitch(q.p, 1), r: thin ? 26 : 74, a: (thin ? 0.6 : 0.95) * (1 - (t - m) / 0.12) } : null, flashes: t > LAND_C ? { at: overC, t: (t - LAND_C) * 60 } : null };
  },
  three(k, t) {
    // A ring of light round the mound: it runs down as he tires.
    const left = arm(t), hue = new T.Color("#28d7f0").lerp(new T.Color("#ffb52e"), ease(0.62 - left, 0.1, 0.45)), beat = left < 0.2 ? 0.75 + 0.25 * Math.sin(t * 14) : 1;
    const ring = (from: number, len: number, col: T.Color, a: number, y: number) => { const m = new T.Mesh(new T.RingGeometry(1.3, 1.72, 72, 1, from, len).rotateX(-Math.PI / 2).translate(MOUND[0], y, MOUND[2] - 0.1), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: a, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); m.renderOrder = 2; k.group.add(m); };
    ring(0, Math.PI * 2, new T.Color("#081226"), 0.55, 0.02);
    ring(-Math.PI / 2 - Math.PI * left, Math.PI * 2 * left, hue, 0.95 * beat, 0.03);
  },
};

/* ------------------------------------------------------------------ the scenes */

/** A swipe of the thumb that ends at `end` seconds. */
function swipe(g: G, t: number, end: number, a: [number, number], b: [number, number]) {
  if (t < end - 0.3 || t > end + 0.16) return;
  const k = ease(t, end - 0.14, end), at: [number, number] = [mix(a[0], b[0], k), mix(a[1], b[1], k)];
  g.thumb(...at, { down: t < end + 0.02, from: k > 0.05 ? [a] : undefined });
}
/** A home run in the seats: gold over the stands where it came down. */
function gone(g: G, p: V, t: number) {
  const [x, y] = g.at3(...p);
  if (t < 0) return;
  g.glow(x, y, 90, "#ffd27a", 0.8 * (1 - ease(t, 0.1, 0.8)));
  for (const [i, dx, dy, at] of [[0, 0, 0, 0], [1, -62, -46, 0.08], [2, 66, -62, 0.14], [3, 18, -112, 0.24]] as const) g.sparks(x + dx, y + dy, t - at, i % 2 ? "#28d7f0" : "#ffd27a", 30, 130, 11 + i);
}
export default [
  scene("a", 4.3, [0.47, 1.52, 1.82, 2.45, 2.98, 3.36], A, (g, t) => {
    swipe(g, t, MEET - 0.06, [150, 760], [118, 640]);
    if (t > 1.3 && t < 2.1) {
      const a = g.at3(...THIRD), b = g.at3(...PLATE), k = ease(t, SENT - 0.02, SENT + 0.24), from: [number, number] = [a[0] + 26, a[1] + 34], to: [number, number] = [mix(a[0], b[0], 0.72) + 34, mix(a[1], b[1], 0.72) + 20];
      g.thumb(mix(from[0], to[0], k), mix(from[1], to[1], k), { down: t > SENT - 0.14 && t < SENT + 0.28, from: k > 0.05 ? [from] : undefined });
    }
    const r = runnerAt(t);
    for (let i = 0; i < 5; i++) { const at = DOWN + i * 0.07; if (t > at) dust(g, [...runnerAt(at)].map((v, j) => (j === 1 ? 0 : v + 0.55)) as V, t - at, 0.55, 5 + i); }
    if (t > SAFE) { const [x, y] = g.at3(0, 0.05, 0), a = 1 - ease(t, SAFE + 0.5, SAFE + 1.1); g.glow(x, y, 60, "#ffd27a", 0.75 * a); void r; }
  }),
  scene("b", 4.0, [0.24, 0.82, 1.42, 1.84, 1.98, 3.2], B, (g, t) => {
    spots(g, t);
    gone(g, overB, t - LAND_B);
    const [ax, ay] = g.at3(-0.02, ZY - 0.02, 0), [bx, by] = g.at3(HW / 2, ZY - HH / 2, 0), k = ease(t, 0.36, PICK);
    if (t < 1.02) g.thumb(mix(ax, bx, k) + 6, mix(ay, by, k) + 14, { down: t > 0.14 && t < 0.92 });
    swipe(g, t, MEET_B - 0.07, [120, 770], [205, 650]);
  }),
  scene("c", 4.95, [0.42, 0.6, 1.94, 2.3, 3.6, 4.74], C, (g, t) => {
    gone(g, overC, t - LAND_C);
    swipe(g, t, P1.meet - 0.05, [170, 740], [205, 700]);
    swipe(g, t, P2.meet - 0.05, [170, 740], [135, 700]);
    swipe(g, t, P3.meet - 0.07, [130, 775], [190, 620]);
  }),
] satisfies Scene[];
