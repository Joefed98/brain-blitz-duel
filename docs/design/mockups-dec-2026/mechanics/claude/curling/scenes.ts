/** Curl Champ's three ideas on its own sheet: its hall, stones and sweeper, with the stones' ways set out here (cm: x across, y up to the far tee at 0). */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as T from "three";
import type { Scene, Three } from "../_rig/mech";
import { clamp, ease, keys, mix, rand, type G } from "../_rig/kit";
import { CURL_PRESENT } from "../../../../../../src/lib/arcade/curling.renderer";

const CU = 4096, NEAR = 2835, AIM = 0, TRAVEL = 1, RED_TRAVEL = 4;
interface Stone { x: number; y: number; mine: boolean }
const at3 = (x: number, y: number, h = 0) => new T.Vector3(-x / 100, h, (NEAR - y) / 100);

/** The sheet as it stands: every stone, which of them is running, and how hard the ice is being brushed. */
function lay(s: any, stones: Stone[], o: { run?: number; phase: number; thrown: number; sweep?: number; score: number[] }) {
  const n = stones.length, z = () => stones.map(() => 0);
  s.x = stones.map((q) => q.x * CU); s.y = stones.map((q) => q.y * CU);
  s.vx = z(); s.vy = z(); s.curl = z(); s.live = stones.map(() => 1); s.team = stones.map((q) => (q.mine ? 0 : 1));
  s.theirs = n - stones.filter((q) => q.mine).length; s.wait = z(); s.redPlan = []; s.redNext = 0; s.redShow = 0;
  s.phase = o.phase; s.active = o.run ?? -1; s.thrown = o.thrown; s.travelTicks = 300; s.sweep = Math.round((o.sweep ?? 0) * 100);
  s.pts = o.score; s.four = o.score.map(() => 0); s.over = 0; s.swing = 0; s.out = 0; s.push = 0; s.held = null; s.gain = 0; s.hits = 0; s.acted = 1;
}
/** The way a stone goes: x across by y, through these points. */
const curve = (pts: [number, number][]) => { const c = pts.map(([y, x]) => [-y, x]) as [number, number][]; return (y: number) => keys(-y, c); };
const wayTo = (x: (y: number) => number, from: number, to: number, w: (y: number) => number) => { const out: any[] = []; for (let y = from; y >= to; y -= 12) out.push({ x: x(y), y, w: w(y) }); return out; };

const frame = (f: (t: number) => { way: any[]; broom: number }): Scene["hooks"] => ({
  "curlingHall.curlHallFrame": (orig, a, t) => ({ ...orig(...a), ...f(t) }),
  "curling.drawCurlingFx": () => undefined,
  // The words and frames these set positions would set off.
  "arcadeFx.paint": () => undefined,
  "arcadeFx.paintMisses": () => undefined,
});

/** A strip lying on the ice along a way: `half` its half width (m), `off` how far to its side, `a(i)` its light. */
function strip(k: Three, pts: { x: number; y: number }[], half: number, off: number, colour: string, a: (f: number, y: number) => number, h = 0.0035, soft = 0.35, order = 3) {
  if (pts.length < 2) return;
  const pos: number[] = [], tint: number[] = [], ix: number[] = [], c = new T.Color(colour);
  pts.forEach((p, i) => {
    const q = pts[Math.min(pts.length - 1, i + 1)]!, r = pts[Math.max(0, i - 1)]!, d = at3(q.x, q.y).sub(at3(r.x, r.y)).normalize(), s = new T.Vector3(-d.z, 0, d.x), m = at3(p.x, p.y, h).addScaledVector(s, off), v = clamp(a(i / (pts.length - 1), p.y));
    for (const [e, l] of [[-1, 0], [-(1 - soft), 1], [1 - soft, 1], [1, 0]] as const) { pos.push(m.x + s.x * half * e, h, m.z + s.z * half * e); tint.push(c.r, c.g, c.b, v * l); }
    if (i) for (let j = 0; j < 3; j++) { const u = i * 4 + j; ix.push(u - 4, u - 3, u, u - 3, u + 1, u); }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(tint, 4)); g.setIndex(ix);
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false }));
  m.frustumCulled = false; m.renderOrder = order;
  k.group.add(m);
}
const px = (g: G, x: number, y: number, h = 0): [number, number] => { const v = at3(x, y, h), q = g.at3(v.x, v.y, v.z); return [q[0], q[1]]; };

/* ================ A: steer with the broom ================ */
/** Two reds up the middle; the stone goes right of the first and left of the second. */
const GUARD: Stone[] = [{ x: -3, y: 760, mine: false }, { x: 40, y: 395, mine: false }, { x: -78, y: -40, mine: false }];
const aX = curve([[2000, -26], [1700, -24], [1350, -8], [1040, 27], [770, 43], [590, 33], [395, -4], [230, -14], [90, -6], [12, 3]]);
const aY = (t: number) => keys(t, [[0, 1980], [0.7, 1610], [1.4, 1255], [2.1, 925], [2.8, 640], [3.5, 372], [4.2, 150], [4.8, 34], [5.1, 12]]);
/** Which side is brushed: 1 right, −1 left. */
const aSide = (t: number) => ease(t, 0.55, 0.8) - 2 * ease(t, 2.12, 2.42) + ease(t, 4.2, 4.6);
const aHard = (t: number) => ease(t, 0.55, 0.75) * (1 - ease(t, 2.05, 2.15)) + ease(t, 2.35, 2.5) * (1 - ease(t, 4.1, 4.3));
const rub = (t: number) => Math.sin(t * 26);
/** When the stone was at y, for the light it leaves behind it. */
const timeAt = (f: (t: number) => number, y: number, end: number) => { let a = 0, b = end; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (f(m) > y) a = m; else b = m; } return a; };

/* ================ B: freeze it ================ */
const HOME: Stone = { x: -6, y: 8, mine: true };
/** Side by side, touching: two radii apart. */
const LAID = { x: -6 + 29 * Math.sin(0.5), y: 8 + 29 * Math.cos(0.5) };
const HIT = 3.3;
const bX = curve([[2000, -38], [1500, -30], [900, -10], [400, 6], [LAID.y, LAID.x]]);
const bY = (t: number) => keys(t, [[0, 1180], [0.5, 830], [1, 525], [1.5, 268], [1.9, 118], [2.25, LAID.y]]);
const FROST = 2.25;
const redAt = (t: number): Stone => {
  const dx = 0.12, r = 29, c = { x: LAID.x + r * dx, y: LAID.y + r * Math.sqrt(1 - dx * dx) };
  if (t < HIT) { const k = (HIT - t) * 640; return { x: c.x + k * 0.1, y: c.y + k, mine: false }; }
  // It comes off and slides away; the pair gives a hand's width and stays together.
  const k = 1 - Math.exp(-(t - HIT) * 2.4);
  return { x: c.x + 108 * k, y: c.y + 46 * k, mine: false };
};
const shove = (t: number) => 9 * (1 - Math.exp(-Math.max(0, t - HIT) * 7));
let frostArt: T.CanvasTexture | null = null;
/** Ferns of frost, grown out from the middle. */
function frostTexture() {
  if (frostArt) return frostArt;
  const c = document.createElement("canvas"); c.width = c.height = 768;
  const g = c.getContext("2d")!, r = rand(77);
  g.translate(384, 384); g.lineCap = "round";
  const haze = g.createRadialGradient(0, 0, 0, 0, 0, 300);
  haze.addColorStop(0, "rgba(240,250,255,.96)"); haze.addColorStop(0.45, "rgba(225,244,255,.72)"); haze.addColorStop(1, "rgba(215,238,255,0)");
  g.fillStyle = haze; g.beginPath(); g.arc(0, 0, 300, 0, 7); g.fill();
  const twig = (x: number, y: number, a: number, len: number, w: number, deep: number) => {
    const n = 9;
    for (let i = 0; i < n; i++) {
      const x1 = x + Math.cos(a) * (len / n), y1 = y + Math.sin(a) * (len / n);
      g.strokeStyle = `rgba(255,255,255,${0.95 - i * 0.055})`; g.lineWidth = w * (1 - i / (n + 2)); g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke();
      if (deep && i > 0) for (const s of [-1, 1]) twig(x1, y1, a + s * (0.95 + r() * 0.15), len * (0.36 - i * 0.028), w * 0.55, deep - 1);
      x = x1; y = y1; a += (r() - 0.5) * 0.12;
    }
  };
  for (let i = 0; i < 15; i++) twig(0, 0, (i / 15) * Math.PI * 2 + r() * 0.3, 235 + r() * 125, 6.5, 2);
  frostArt = new T.CanvasTexture(c); frostArt.colorSpace = T.SRGBColorSpace; frostArt.anisotropy = 8;
  return frostArt;
}
function frost(k: Three, a: { x: number; y: number }, b: { x: number; y: number }, grown: number, flash: number) {
  if (grown <= 0) return;
  const m = at3((a.x + b.x) / 2, (a.y + b.y) / 2), r = 0.74 * grown;
  const p = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: frostTexture(), transparent: true, opacity: 0.96 * ease(grown, 0, 0.35), depthWrite: false, toneMapped: false }));
  const f = at3((HOME.x + LAID.x) / 2, (HOME.y + LAID.y) / 2); p.position.set(f.x, 0.006, f.z); p.renderOrder = 4; k.group.add(p);
  // The ice between them: crystals packed into the notch either side of where they touch, lit and casting like the stones.
  const u = at3(b.x, b.y).sub(at3(a.x, a.y)).normalize(), v = new T.Vector3(-u.z, 0, u.x), rnd = rand(5);
  const ice = new T.MeshPhysicalMaterial({ color: "#dff4ff", roughness: 0.12, metalness: 0, emissive: "#8fd4ff", emissiveIntensity: 0.18 + 0.9 * flash, transparent: true, opacity: 0.94, flatShading: true });
  for (let i = 0; i < 30; i++) {
    const s = i % 2 ? 1 : -1, d = 0.025 + rnd() * 0.12, size = (0.026 + rnd() * 0.03) * ease(grown, 0.15 + rnd() * 0.3, 0.75 + rnd() * 0.25);
    if (size < 0.003) continue;
    const q = new T.Mesh(new T.ConeGeometry(size, size * (2 + rnd() * 1.7), 5), ice);
    q.position.copy(m).addScaledVector(v, s * d).addScaledVector(u, (rnd() - 0.5) * 0.07 * (1 + d * 6)); q.position.y = size * 0.8;
    q.rotation.set((rnd() - 0.5) * 0.9, rnd() * 6, (rnd() - 0.5) * 0.9); q.castShadow = true; k.group.add(q);
  }
  // A rime creeping up each stone's side.
  for (const c of [a, b]) {
    const rim = new T.Mesh(new T.CylinderGeometry(0.1452, 0.147, 0.036 * ease(grown, 0.2, 1), 48, 1, true), new T.MeshStandardMaterial({ color: "#f3fbff", roughness: 0.9, emissive: "#bfe6ff", emissiveIntensity: 0.25 + flash, transparent: true, opacity: 0.8 * ease(grown, 0.2, 0.8) }));
    const o = at3(c.x, c.y); rim.position.set(o.x, 0.022, o.z); k.group.add(rim);
  }
}

/* ================ C: swept ice stays swept ================ */
const cX = curve([[2835, 62], [2200, 58], [1500, 40], [900, 14], [400, -4], [0, -6]]);
const CUT1 = 1.75, CUT2 = 2.75, CUT3 = 4.5;
const c1Y = (t: number) => keys(t, [[0, 1500], [0.6, 1060], [1.1, 670], [1.5, 380], [1.95, 140]]);
const FIRST: Stone = { x: cX(106), y: 106, mine: true };
/** The first lands short of the house's eye; the second, no harder, runs on down the lane and round it to the button. */
const c2X = (y: number) => cX(y) + 35 * ease(-y, -520, -150) * (1 - 0.35 * ease(-y, -95, -10)) ;
const c2Y = (t: number) => keys(t - CUT2, [[0, 1420], [0.4, 1060], [0.8, 730], [1.15, 445], [1.45, 205], [1.7, 52], [1.75, 26]]);
/** The polished lane: bright, hard-edged, the lights lying in it. */
function lane(k: Three, to: number, t: number, wide: number, bright = 1) {
  const pts = wayTo(cX, 2600, to, () => 1);
  strip(k, pts, 0.29 * wide, 0, "#F7FCFF", (_, y) => 0.44 * bright * ease(-y, -2600, -2300), 0.0024, 0.12, 2);
  strip(k, pts, 0.045, -0.2 * wide, "#5FB4EE", () => 0.5 * bright, 0.0028, 0.6, 3);
  strip(k, pts, 0.045, 0.2 * wide, "#5FB4EE", () => 0.5 * bright, 0.0028, 0.6, 3);
  // The floods' light running down it.
  strip(k, pts, 0.1 * wide, 0.03, "#FFFFFF", (_, y) => 0.2 + 0.8 * Math.max(0, Math.cos((y / 330 + t * 1.6) * Math.PI)) ** 6, 0.003, 0.7, 4);
}

const ownAim = (o: Record<string, unknown>) => { if (CURL_PRESENT.aim) Object.assign(CURL_PRESENT.aim, { broomX: 0, broomY: 0, startX: 0, turn: 0, path: null, brush: null, keyWeight: null, zone: null, swipe: null, pushing: false }, o); };

export default [
  {
    id: "a", secs: 5, stills: [0.15, 1.15, 2, 2.62, 3.45, 4.95], settle: 6, tick: (t) => 300 + t * 60,
    edit: (s, t) => { ownAim({}); lay(s, [...GUARD, { x: 24, y: 88, mine: true }, { x: aX(aY(t)), y: aY(t), mine: true }], { run: 4, phase: TRAVEL, thrown: 2, sweep: aHard(t), score: [21] }); },
    hooks: frame((t) => ({ way: wayTo(aX, 2600, aY(t), () => 0.25), broom: 21 * aSide(t) + 5 * rub(t) * aHard(t) })),
    three(k, t) {
      const y = aY(t), pts = wayTo(aX, 1700, y - 70, () => 1);
      // Only the side that was brushed shines, so the bend can be read back off the ice.
      for (const s of [1, -1]) strip(k, pts, 0.085, 0.15 * s, "#FFFFFF", (_, q) => { const u = timeAt(aY, q + 62, 5); return 0.66 * aHard(u) * clamp(aSide(u) * s); }, 0.0036, 0.75);
    },
    art(g, t) {
      const y = aY(t), h = aHard(t), side = aSide(t), p = px(g, aX(y) + side * 34, y - 40), r = rub(t) * 15 * h;
      if (t < 4.35) g.thumb(p[0] + r, p[1] + 34, { down: h > 0.4, from: h > 0.4 ? [[p[0] - 15 * Math.sign(rub(t) || 1), p[1] + 34]] : undefined });
    },
  },
  {
    id: "b", secs: 4.8, stills: [0.55, 1.75, 2.62, 3.08, 3.34, 4.5], settle: 6, tick: (t) => 300 + t * 60,
    edit(s, t) {
      ownAim({});
      const g = shove(t), pair = [{ ...HOME, x: HOME.x - g * 0.25, y: HOME.y - g }, { x: bX(bY(t)) - g * 0.25, y: bY(t) - g, mine: true }] as Stone[];
      if (t < 2.85) lay(s, [{ x: 92, y: -84, mine: false }, ...pair], { run: 2, phase: TRAVEL, thrown: 2, sweep: 0, score: [28] });
      else lay(s, [{ x: 92, y: -84, mine: false }, redAt(t), ...pair], { run: 1, phase: RED_TRAVEL, thrown: 2, score: [28, 25] });
    },
    hooks: frame((t) => ({ way: wayTo(bX, 2600, Math.max(bY(t), LAID.y), () => 0.15), broom: 0 })),
    three(k, t) {
      const g = shove(t), a = { x: HOME.x - g * 0.25, y: HOME.y - g }, b = { x: LAID.x - g * 0.25, y: LAID.y - g };
      frost(k, a, b, 1 - (1 - clamp((t - FROST) / 0.75)) ** 2.4, clamp(1 - Math.abs(t - HIT - 0.05) / 0.3) * (t > HIT ? 1 : 0));
    },
    art(g, t) {
      const y = bY(t);
      // Hands off: it is laid there by its own weight.
      if (t < 1.1) { const p = px(g, bX(y) + 34, y - 40); g.thumb(p[0], p[1] + 44, { down: false }); }
      const age = t - HIT;
      if (age > 0 && age < 0.7) { const r = redAt(HIT), p = px(g, mix(r.x, LAID.x, 0.5), mix(r.y, LAID.y, 0.5), 0.07); g.glow(p[0], p[1], 46, "#DDF4FF", 0.9 * clamp(1 - age / 0.25)); g.sparks(p[0], p[1], age, "#F4FCFF", 22, 150, 9); }
    },
  },
  {
    id: "c", secs: 5.4, stills: [0.5, 1.3, 2.35, 3.3, 4.4, 5], settle: 6, tick: (t) => 300 + t * 60,
    edit(s, t) {
      const red: Stone[] = [{ x: 74, y: 96, mine: false }, { x: -96, y: -30, mine: false }];
      ownAim(t < CUT1 || (t >= CUT2 && t < CUT3) ? {} : { startX: cX(710), broomX: -6, broomY: 0, path: t < CUT2 ? wayTo((y) => c2X(y), 660, 30, () => 1) : null });
      if (t < CUT1) lay(s, [...red, { x: cX(c1Y(t)), y: c1Y(t), mine: true }], { run: 2, phase: TRAVEL, thrown: 1, sweep: 1, score: [] });
      else if (t < CUT2) lay(s, [...red, FIRST], { phase: AIM, thrown: 1, score: [5] });
      else if (t < CUT3) { const y = c2Y(t); lay(s, [...red, FIRST, { x: c2X(y), y, mine: true }], { run: 3, phase: TRAVEL, thrown: 2, sweep: 0, score: [5] }); }
      else lay(s, [...red, FIRST, { x: c2X(26), y: 26, mine: true }], { phase: AIM, thrown: 2, score: [5, 26] });
    },
    hooks: frame((t) => (t < CUT1 ? { way: [], broom: 7 * rub(t) } : { way: [], broom: 0 })),
    three(k, t) {
      if (t < CUT1) lane(k, c1Y(t) - 50, t, 0.8);
      else if (t < CUT2) lane(k, 80, t, 0.8);
      else lane(k, t < CUT3 ? Math.min(80, c2Y(t)) : 26, t, 0.8 + 0.3 * ease(t, CUT2, CUT3));
    },
    art(g, t) {
      if (t < CUT1) { const y = c1Y(t), p = px(g, cX(y), y - 56); g.thumb(p[0] + rub(t) * 24, p[1] + 26, { down: true, from: [[p[0] - 24 * Math.sign(rub(t) || 1), p[1] + 26]] }); }
      else if (t < CUT2) { const p = px(g, cX(710), 710), up = ease(t, 2.2, 2.6); g.thumb(p[0], p[1] + 74 - up * 120, { down: t > 1.95 && t < 2.62, from: up > 0.05 ? [[p[0], p[1] + 74], [p[0], p[1] + 74 - up * 60]] : undefined }); }
    },
  },
] satisfies Scene[];
