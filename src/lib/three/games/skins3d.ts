/**
 * The game skins in the 3D views (24 Dec 2026, the shop art build; display only). A player's equipped skin
 * (lib/arcade/skins/look.ts) reaches a view through its `setLook`; each skin here is modelled and painted in code, like
 * the games' own props, and is built once, only for a player who has it on.
 *
 * Bounds: every ball is built at radius 1 and nothing solid of it passes 1, so it scales to the very sphere the game
 * draws today; a hollow (Watermelon's cut) is shallow enough to stay inside the 2 px rule. Light that spills past a
 * piece (Comet's tail, Disco's spots, the car's underglow) is light only: additive, no edge, never something to hit.
 * No sim, grader or input reads any of it. The views don't run under Reduce Motion or Battery saver (gate.ts), so
 * nothing here needs a still of its own.
 */
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DataTexture,
  DataUtils,
  EquirectangularReflectionMapping,
  Group,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  NoColorSpace,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  RGBAFormat,
  SphereGeometry,
  TorusGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
  type Material,
  type Texture,
} from "three";
import { liteMaterials } from "../lighting";
import { rng, type Owned } from "./sportsLiveKit";

/* design-lint-disable: 3D game art (every colour below is paint on a ball, a stone or a car) */

type RGB = readonly [number, number, number];
const TAU = Math.PI * 2;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as RGB;
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* ------------------------------------------------------------------------------------------ painting a sphere */

/** The maps' size: enough for the closest a ball is ever drawn, small enough to paint in a few frames on a phone. */
const TW = 768;
const TH = 384;

/** Smooth noise, 0 to 1, tiling every `n` cells in x (so a sphere's seam never shows). */
function tileNoise(seed: number, n: number, m: number): (u: number, v: number) => number {
  const r = rng(seed);
  const g = new Float32Array(n * (m + 2));
  for (let i = 0; i < g.length; i++) g[i] = r();
  return (u, v) => {
    const x = (((u % 1) + 1) % 1) * n;
    const y = clamp01(v) * m;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = g[y0 * n + (x0 % n)]!;
    const b = g[y0 * n + ((x0 + 1) % n)]!;
    const c = g[(y0 + 1) * n + (x0 % n)]!;
    const d = g[(y0 + 1) * n + ((x0 + 1) % n)]!;
    return a + (b - a) * sx + (c - a + (a - b - c + d) * sx) * sy;
  };
}

interface Paint {
  colour: RGB;
  /** How far the surface stands out (radii); the maps' normals come from it. */
  height: number;
  /** Its own light (0 to 1 of `glow`), and how rough it is. */
  glow?: RGB | undefined;
  rough?: number | undefined;
}

interface Maps {
  map: Texture;
  normalMap: Texture;
  roughnessMap: Texture;
  emissiveMap: Texture | null;
}

function dataTex(data: Uint8Array, w: number, h: number, colour: boolean, owned: Owned): Texture {
  const t = new DataTexture(data as Uint8Array<ArrayBuffer>, w, h, RGBAFormat);
  t.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
  t.wrapS = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  owned.push(t);
  return t;
}

/** Paints a whole sphere: `at` is asked once a texel with the unit direction (three's own sphere uv). */
function paintSphere(at: (x: number, y: number, z: number, u: number, v: number) => Paint, owned: Owned, extra?: Float32Array): Maps {
  const col = new Uint8Array(TW * TH * 4);
  const nor = new Uint8Array(TW * TH * 4);
  const rou = new Uint8Array(TW * TH * 4);
  const emi = new Uint8Array(TW * TH * 4);
  const hgt = new Float32Array(TW * TH);
  let lit = false;
  for (let j = 0; j < TH; j++) {
    const v = (j + 0.5) / TH;
    const th = (1 - v) * Math.PI;
    const st = Math.sin(th);
    const y = Math.cos(th);
    for (let i = 0; i < TW; i++) {
      const u = (i + 0.5) / TW;
      const p = at(-Math.cos(u * TAU) * st, y, Math.sin(u * TAU) * st, u, v);
      const k = j * TW + i;
      hgt[k] = p.height + (extra ? extra[k]! : 0);
      for (let c = 0; c < 3; c++) col[k * 4 + c] = p.colour[c]!;
      rou[k * 4 + 1] = Math.round(255 * (p.rough ?? 0.4));
      if (p.glow) {
        lit = true;
        for (let c = 0; c < 3; c++) emi[k * 4 + c] = p.glow[c]!;
      }
      col[k * 4 + 3] = rou[k * 4 + 3] = emi[k * 4 + 3] = 255;
    }
  }
  for (let j = 0; j < TH; j++) {
    const st = Math.max(0.12, Math.sin(((j + 0.5) / TH) * Math.PI));
    for (let i = 0; i < TW; i++) {
      const k = j * TW + i;
      const dx = ((hgt[j * TW + ((i + 1) % TW)]! - hgt[j * TW + ((i + TW - 1) % TW)]!) * TW) / (2 * TAU * st);
      const dy = ((hgt[Math.min(TH - 1, j + 1) * TW + i]! - hgt[Math.max(0, j - 1) * TW + i]!) * TH) / (2 * Math.PI);
      const l = 1 / Math.hypot(dx, dy, 1);
      nor[k * 4] = Math.round(127.5 - 127.5 * dx * l);
      nor[k * 4 + 1] = Math.round(127.5 - 127.5 * dy * l);
      nor[k * 4 + 2] = Math.round(127.5 + 127.5 * l);
      nor[k * 4 + 3] = 255;
    }
  }
  return { map: dataTex(col, TW, TH, true, owned), normalMap: dataTex(nor, TW, TH, false, owned), roughnessMap: dataTex(rou, TW, TH, false, owned), emissiveMap: lit ? dataTex(emi, TW, TH, true, owned) : null };
}

/** Round dimples pressed into a sphere's height map, evenly spread (a golden-angle spiral). */
function dimples(count: number, radius: number, depth: number): Float32Array {
  const out = new Float32Array(TW * TH);
  for (let n = 0; n < count; n++) {
    const y = 1 - (2 * (n + 0.5)) / count;
    const st = Math.sqrt(1 - y * y);
    const lon = n * 2.399963229728653;
    const [x, z] = [Math.cos(lon) * st, Math.sin(lon) * st];
    const v = 1 - Math.acos(y) / Math.PI;
    const u = (((Math.atan2(z, -x) / TAU) % 1) + 1) % 1;
    const rj = Math.ceil((radius / Math.PI) * TH) + 1;
    const ri = Math.min(TW / 2, Math.ceil((radius / Math.max(0.08, st) / TAU) * TW) + 1);
    for (let dj = -rj; dj <= rj; dj++) {
      const j = Math.round(v * TH) + dj;
      if (j < 0 || j >= TH) continue;
      const th = (1 - (j + 0.5) / TH) * Math.PI;
      const [py, ps] = [Math.cos(th), Math.sin(th)];
      for (let di = -ri; di <= ri; di++) {
        const i = (Math.round(u * TW) + di + TW) % TW;
        const a = ((i + 0.5) / TW) * TAU;
        const d = Math.acos(Math.min(1, -Math.cos(a) * ps * x + py * y + Math.sin(a) * ps * z)) / radius;
        if (d < 1) out[j * TW + i] = Math.min(out[j * TW + i]!, -depth * (1 - d * d));
      }
    }
  }
  return out;
}

/* ------------------------------------------------------------------------------------------ the balls */

export interface BallSkin3d {
  /** The ball itself, radius 1 at the origin: laid over the game's own ball, which turns it. */
  body: Group;
  /** Its light on the world (never turned with it): the view adds it to the scene. */
  light: Group;
  /** Moves the light with the ball: its centre, radius, turn and the floor under it (scene units). */
  follow(at: Vector3, radius: number, turn: Quaternion, floor: number, nowMs: number): void;
}

const still = { follow: () => {} };

/** Where Watermelon's slice is cut out: 1 inside, 0 outside, its edge a rounded lens between two meridians. */
function melonCut(x: number, y: number, z: number): number {
  const lat = Math.asin(Math.max(-1, Math.min(1, y)));
  const lon = Math.atan2(x, z);
  const half = 0.66 * Math.sqrt(Math.max(0, 1 - (lat / 1.12) ** 2));
  return half <= 0 ? -1 : (half - Math.abs(lon)) * Math.cos(lat);
}
/** The slice's depth: at Crazy Golf's closest drawing this stays under 2 px inside the ball's own edge. */
export const MELON_DEPTH = 0.075;

function watermelon(owned: Owned): BallSkin3d {
  const wob = tileNoise(5, 26, 26);
  const fine = tileNoise(9, 96, 60);
  const dark = rgb("#0E4A22");
  const mid = rgb("#1E7A34");
  const pale = rgb("#8FD25A");
  const flesh = rgb("#F0263C");
  const heart = rgb("#FF5A55");
  const rind = rgb("#F2F7D2");
  const pip = rgb("#1A0D0A");
  // Two curved rows of pips either side of the slice's middle.
  const pips: [number, number, number][] = [];
  for (const [row, count] of [[0.2, 5], [0.43, 4]] as const)
    for (const s of [-1, 1])
      for (let i = 0; i < count; i++) {
        const lat = ((i + 0.5) / count - 0.5) * (row > 0.3 ? 1.1 : 1.7) + (s > 0 ? 0.07 : -0.05);
        const lon = s * row * Math.sqrt(Math.max(0, 1 - (lat / 1.12) ** 2));
        pips.push([Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat)]);
      }
  const holes = dimples(190, 0.108, 0.02);
  for (let j = 0; j < TH; j++)
    for (let i = 0; i < TW; i++) {
      const th = (1 - (j + 0.5) / TH) * Math.PI;
      const a = ((i + 0.5) / TW) * TAU;
      if (melonCut(-Math.cos(a) * Math.sin(th), Math.cos(th), Math.sin(a) * Math.sin(th)) > -0.012) holes[j * TW + i] = 0;
    }
  const maps = paintSphere(
    (x, y, z, u, v) => {
      const cut = melonCut(x, y, z);
      if (cut > 0) {
        for (const [px, py, pz] of pips) {
          // A pip is a teardrop: long up the slice, its point to the pole it is nearer.
          const dy = (y - py) / 0.075;
          const dx = Math.hypot(x - px, z - pz) / (0.036 * (1 - 0.35 * dy * Math.sign(py || 1)));
          const d = dx * dx + dy * dy;
          if (d < 1) return { colour: mix(pip, [92, 54, 40], d < 0.12 ? 0.7 : 0), height: 0.02 * Math.sqrt(1 - d) - 0.05, rough: 0.12 };
        }
        const c = cut > 0.115 ? mix(flesh, heart, clamp01((cut - 0.1) * 1.4) * (0.55 + 0.45 * fine(u, v))) : cut > 0.085 ? mix(rind, flesh, (cut - 0.085) / 0.03) : cut > 0.03 ? rind : mix(pale, rind, cut / 0.03);
        return { colour: c, height: 0.003 * fine(u, v) - 0.05 * smooth(0, 0.034, cut), rough: 0.3 };
      }
      // Ten dark stripes with a torn edge, each split by a lighter vein; the pale skin between them mottled.
      const w = (wob(u, v) - 0.5) * 0.4 + (fine(u, v) - 0.5) * 0.22;
      const s = Math.abs((((u * 10 + 0.5 + w * 0.55) % 1) + 1) % 1 - 0.5) * 2;
      const stripe = smooth(0.62, 0.48, s + (wob(u + 0.3, v) - 0.5) * 0.3);
      const c = mix(mix(pale, mid, 0.25 * fine(u * 2, v)), mix(dark, mid, smooth(0.16, 0.02, s) * 0.55), stripe);
      return { colour: c, height: 0, rough: 0.2 };
    },
    owned,
    holes,
  );
  // The shell, sunk where the slice is cut.
  const geo = new SphereGeometry(1, 224, 128);
  const pos = geo.attributes["position"] as BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const r = 1 - MELON_DEPTH * smooth(-0.01, 0.1, melonCut(x, y, z));
    pos.setXYZ(i, x * r, y * r, z * r);
  }
  geo.computeVertexNormals();
  const mat = new MeshPhysicalMaterial({ ...solid(maps), roughness: 1, clearcoat: 0.7, clearcoatRoughness: 0.12, clearcoatNormalMap: maps.normalMap });
  return { body: part(geo, mat, owned), light: new Group(), ...still };
}

const solid = (m: Maps) => ({ map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap });

function part(geo: BufferGeometry, mat: Material, owned: Owned): Group {
  owned.push(geo, mat);
  const g = new Group();
  const mesh = new Mesh(geo, mat);
  mesh.castShadow = true;
  g.add(mesh);
  return g;
}

/** Retro Leather: the old eighteen-panel ball, three broad strips a face, each face turned from its neighbours. */
function retroLeather(owned: Owned): BallSkin3d {
  const grain = tileNoise(3, 190, 96);
  const wear = tileNoise(8, 14, 9);
  const hides = ["#8A3F16", "#742F10", "#9A4C1C", "#66280D", "#823A14", "#A6581F"].map(rgb);
  const seam = rgb("#2C1409");
  const thread = rgb("#F4E3BE");
  const maps = paintSphere((x, y, z, u, v) => {
    const [ax, ay, az] = [Math.abs(x), Math.abs(y), Math.abs(z)];
    let a: number, b: number, face: number;
    // On each face `a` runs along the strips and `b` across them (both -1 to 1, evened out to equal angles).
    if (ay >= ax && ay >= az) [a, b, face] = [x / ay, z / ay, y > 0 ? 0 : 1];
    else if (ax >= az) [a, b, face] = [z / ax, y / ax, x > 0 ? 2 : 3];
    else [a, b, face] = [y / az, x / az, z > 0 ? 4 : 5];
    a = Math.atan(a) * (4 / Math.PI);
    b = Math.atan(b) * (4 / Math.PI);
    const strip = Math.min(2, Math.floor(((b + 1) / 2) * 3));
    const inStrip = ((b + 1) / 2) * 3 - strip;
    const dLong = Math.min(inStrip, 1 - inStrip) * (2 / 3);
    const dEnd = 1 - Math.abs(a);
    const long = dLong < dEnd;
    const d = Math.min(dLong, dEnd);
    const n = grain(u, v);
    const age = wear(u, v);
    // Raised thread, every stitch a slanted bar crossing the seam.
    const along = long ? a : b;
    const t = along * 9.5 + (d * 3.2 * (inStrip > 0.5 ? 1 : -1));
    const st = Math.abs(t - Math.floor(t) - 0.5) * 2;
    if (d < 0.085 && d > 0.012 && st < 0.34) {
      const h = Math.sqrt(1 - (st / 0.34) ** 2);
      return { colour: mix(thread, [150, 112, 70], (1 - h) * 0.7), height: 0.012 + 0.018 * h, rough: 0.75 };
    }
    const puff = smooth(0, 0.16, d);
    const hide = hides[(face * 5 + strip * 2 + (face >> 1)) % hides.length]!;
    let c = mix(hide, rgb("#C8793A"), clamp01((age - 0.52) * 1.5) * 0.7);
    c = mix(c, rgb("#2E1206"), 0.72 * (1 - smooth(0.02, 0.2, d)) + 0.18 * (n < 0.3 ? 1 : 0));
    if (d < 0.016) c = seam;
    return { colour: c, height: 0.05 * puff + 0.004 * n, rough: 0.36 + 0.24 * n };
  }, owned);
  const mat = new MeshPhysicalMaterial({ ...solid(maps), roughness: 1, clearcoat: 0.6, clearcoatRoughness: 0.24 });
  return { body: part(new SphereGeometry(1, 64, 40), mat, owned), light: new Group(), ...still };
}

/** The 32 panels of a football (12 five-sided, 20 six-sided): their middles, unit length. */
function panels(): { c: Vector3; five: boolean }[] {
  const p = (1 + Math.sqrt(5)) / 2;
  const five: Vector3[] = [];
  for (const a of [-1, 1]) for (const b of [-p, p]) five.push(new Vector3(0, a, b), new Vector3(a, b, 0), new Vector3(b, 0, a));
  for (const v of five) v.normalize();
  const six: Vector3[] = [];
  for (let i = 0; i < 12; i++)
    for (let j = i + 1; j < 12; j++)
      for (let k = j + 1; k < 12; k++)
        if (five[i]!.dot(five[j]!) > 0.4 && five[j]!.dot(five[k]!) > 0.4 && five[i]!.dot(five[k]!) > 0.4) six.push(new Vector3().add(five[i]!).add(five[j]!).add(five[k]!).normalize());
  return [...five.map((c) => ({ c, five: true })), ...six.map((c) => ({ c, five: false }))];
}

/** Comet: panels of burnt iron over a molten middle; the seams glow, and it drags a short flame when it flies. */
function comet(owned: Owned): BallSkin3d {
  const ps = panels();
  const rock = tileNoise(21, 64, 40);
  const fine = tileNoise(22, 200, 110);
  const [iron, ironHi, ember, gold, white] = ["#0B0D15", "#2E3247", "#F03A00", "#FF7E08", "#FFC83C"].map(rgb) as [RGB, RGB, RGB, RGB, RGB];
  const maps = paintSphere((x, y, z, u, v) => {
    let b1 = -9;
    let b2 = -9;
    let own = 0;
    for (let i = 0; i < 32; i++) {
      const p = ps[i]!;
      // A six-sided panel is a little further out than a five-sided one: the seam falls where a real ball's does.
      const d = x * p.c.x + y * p.c.y + z * p.c.z - (p.five ? 0 : 0.025);
      if (d > b1) {
        b2 = b1;
        b1 = d;
        own = i;
      } else if (d > b2) b2 = d;
    }
    const n = rock(u, v);
    const f = fine(u, v);
    const d = (b1 - b2) * 1.9 + (n - 0.5) * 0.03;
    if (d < 0.064) {
      const heat = 1 - d / 0.064;
      const c = heat > 0.55 ? mix(gold, white, (heat - 0.55) / 0.45) : mix(ember, gold, heat / 0.55);
      return { colour: mix(iron, ember, heat), height: 0, glow: mix([30, 6, 0], c, smooth(0, 0.35, heat)), rough: 0.5 };
    }
    // Embers eat into some panels' edges.
    // Thin cooling cracks branch away from the seam, with cooler black
    // iron between the fissures so the panel silhouette stays distinct.
    const crack = smooth(0.065, 0, Math.abs(n + 0.16 * f - 0.59));
    const burn = smooth(0.34, 0.064, d) * Math.max(crack, smooth(0.48, 0.83, n) * f);
    const tone = ps[own]!.five ? 0.12 : 0.42;
    return { colour: mix(mix(iron, ironHi, tone * (0.6 + 0.7 * n)), [70, 22, 8], burn), height: 0.05 * smooth(0.064, 0.2, d) + 0.012 * n + 0.002 * f, glow: burn > 0.01 ? mix([0, 0, 0], ember, burn * 0.75) : undefined, rough: 0.34 + 0.2 * f };
  }, owned);
  const mat = new MeshPhysicalMaterial({ ...solid(maps), roughness: 1, metalness: 0.45, emissive: new Color("#FFFFFF"), emissiveMap: maps.emissiveMap, emissiveIntensity: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const geo = new SphereGeometry(1, 64, 40);
  const body = part(geo, mat, owned);
  // The molten light itself, in its own colour whatever the stadium's: laid on the ball, not over it.
  const molten = new Mesh(geo, new MeshBasicMaterial({ map: maps.emissiveMap, blending: AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
  molten.renderOrder = 1;
  owned.push(molten.material as Material);
  body.add(molten);
  const light = new Group();
  const tex = softDot(owned);
  const puffs: Sprite[] = [];
  const N = 34;
  for (let i = 0; i < N; i++) {
    const k = i / (N - 1);
    const m = new SpriteMaterial({ map: tex, color: new Color(k < 0.25 ? "#FFB43A" : k < 0.6 ? "#FF6A10" : "#E02E06"), blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, toneMapped: false });
    owned.push(m);
    const s = new Sprite(m);
    light.add(s);
    puffs.push(s);
  }
  const past: { p: Vector3; at: number }[] = [];
  const side = new Vector3();
  const way = new Vector3();
  return {
    body,
    light,
    follow(at, radius, _turn, _floor, nowMs) {
      const last = past[0];
      if (!last || last.p.distanceTo(at) > radius * 0.15) past.unshift({ p: at.clone(), at: nowMs });
      while (past.length && (past.length > 40 || nowMs - past[past.length - 1]!.at > 260)) past.pop();
      const moving = past.length > 2;
      for (let i = 0; i < N; i++) {
        const k = i / (N - 1);
        const s = puffs[i]!;
        const q = past[Math.min(past.length - 1, Math.round(k * (past.length - 1)))];
        s.position.copy(moving && q ? q.p : at);
        // At rest: a breath of heat round it. Flying: tongues of flame that split and thin down the path behind.
        const flick = 0.82 + 0.18 * Math.sin(nowMs / 47 + i * 2.1);
        const tongue = i % 3;
        if (moving) {
          way.copy(past[past.length - 1]!.p).sub(at).normalize();
          side.set(-way.y, way.x, 0).multiplyScalar(radius * (tongue - 1) * (0.55 + 0.25 * k) * Math.sin(1.2 + k * 5 + nowMs / 90));
          s.position.add(side);
        }
        s.scale.setScalar(radius * (moving ? (tongue === 1 ? 2.9 - 2.1 * k : 1.9 - 1.5 * k) : 3.6) * (moving ? flick : 1));
        (s.material as SpriteMaterial).opacity = moving ? 0.63 * (1 - k * 0.85) * flick : i === 0 ? 0.75 : 0;
      }
    },
  };
}

/** Disco: rows of flat mirrors, every one its own colour, and the spots of light they throw on the green. */
function disco(owned: Owned): BallSkin3d {
  const r = rng(12);
  const cols = ["#FF1F9A", "#8A2BFF", "#2B5BFF", "#00D2FF", "#10F08A", "#FFE11A", "#FF8A10", "#FF2B3A"].map((c) => new Color(c));
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const own: number[] = [];
  const rows = 17;
  const at = (th: number, ph: number, k: number): [number, number, number] => [Math.sin(th) * Math.cos(ph) * k, Math.cos(th) * k, Math.sin(th) * Math.sin(ph) * k];
  const white = new Color("#FFFFFF");
  const tint = new Color();
  for (let j = 0; j < rows; j++) {
    const t0 = (j / rows) * Math.PI;
    const t1 = ((j + 1) / rows) * Math.PI;
    const n = Math.max(4, Math.round(Math.sin((t0 + t1) / 2) * rows * 2));
    for (let i = 0; i < n; i++) {
      const gap = 0.07;
      const th0 = t0 + ((t1 - t0) * gap) / 2;
      const th1 = t1 - ((t1 - t0) * gap) / 2;
      const p0 = ((i + gap / 2) / n) * TAU;
      const p1 = ((i + 1 - gap / 2) / n) * TAU;
      const [a, b, c, d] = [at(th0, p0, 0.999), at(th1, p0, 0.999), at(th1, p1, 0.999), at(th0, p1, 0.999)];
      // Each mirror is flat, and set a hair out of true, so they never all flash together.
      const m = at((th0 + th1) / 2 + (r() - 0.5) * 0.16, (p0 + p1) / 2 + (r() - 0.5) * 0.16, 1);
      // The room's lamps lie across the ball in slanting bands, and every mirror holds a little more or less of its lamp.
      const band = ((((i + 0.5) / n) * 2 + (j / rows) * 1.3 + (r() - 0.5) * 0.17) % 1) * cols.length;
      const [c0, c1] = [cols[Math.floor(band) % cols.length]!, cols[Math.floor(band + 1) % cols.length]!];
      const lit = r();
      tint.copy(c0).lerp(c1, band % 1);
      const shade = lit < 0.24 ? 0.16 : lit < 0.62 ? 0.5 : 0.95;
      if (lit > 0.93) tint.lerp(white, 0.65);
      for (const v of [a, c, b, a, d, c]) {
        pos.push(...v);
        nor.push(...m);
        // A mirror is never one flat colour: brighter towards one corner.
        const k = shade * (v === a ? 1.25 : v === c ? 0.72 : 1);
        col.push(tint.r * k * 0.8, tint.g * k * 0.8, tint.b * k * 0.8);
        own.push(tint.r * k, tint.g * k, tint.b * k);
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  geo.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  const body = part(geo, new MeshPhysicalMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.08, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: 0.02, side: 2 }), owned);
  // What each mirror gives back of its lamp, whatever the course's own light: the ball glows in a dark hall too.
  const back = geo.clone();
  back.setAttribute("color", new BufferAttribute(new Float32Array(own), 3));
  const shine = new Mesh(back, new MeshBasicMaterial({ vertexColors: true, blending: AdditiveBlending, transparent: true, opacity: 0.62, depthWrite: false, toneMapped: false }));
  shine.scale.setScalar(1.0005);
  shine.renderOrder = 1;
  owned.push(back, shine.material as Material);
  body.add(shine);
  // The grout behind the mirrors.
  const core = new Mesh(new SphereGeometry(0.965, 32, 20), new MeshPhysicalMaterial({ color: new Color("#05060C"), roughness: 0.6 }));
  owned.push(core.geometry, core.material as Material);
  body.add(core);
  // Glints: a few mirrors catch the lights, each in its turn.
  const star = starTex(owned);
  const glints: Sprite[] = [];
  for (const [th, ph] of [[1.05, 1.15], [0.75, 2.2], [1.5, 0.35], [1.35, 2.75], [1.2, 4.2], [1.0, 5.4]] as const) {
    const m = new SpriteMaterial({ map: star, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, toneMapped: false });
    owned.push(m);
    const g = new Sprite(m);
    g.position.set(...at(th, ph, 1.02));
    body.add(g);
    glints.push(g);
  }
  const light = new Group();
  const tex = softDot(owned, 0.6);
  const plane = new PlaneGeometry(1, 1);
  owned.push(plane);
  const spots: { m: Mesh; a: number; d: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const m = new Mesh(plane, new MeshBasicMaterial({ map: tex, color: cols[i % cols.length]!, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.55, toneMapped: false }));
    owned.push(m.material as Material);
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 2;
    light.add(m);
    spots.push({ m, a: (i / 14) * TAU + r() * 0.3, d: 1.7 + r() * 2.1 });
  }
  const f = new Vector3();
  return {
    body,
    light,
    follow(at0, radius, turn, floor, nowMs) {
      glints.forEach((g, i) => {
        const k = Math.max(0, Math.sin(nowMs / 520 + i * 2.4)) ** 3;
        g.scale.setScalar(0.5 + 0.8 * k);
        (g.material as SpriteMaterial).opacity = 0.35 + 0.65 * k;
      });
      // The spots go round as the ball turns, further out where a mirror leans lower.
      f.set(0, 0, 1).applyQuaternion(turn);
      const spin = Math.atan2(f.x, f.z);
      light.position.set(at0.x, floor, at0.z);
      const high = Math.max(0, (at0.y - radius - floor) / radius);
      for (const s of spots) {
        const a = s.a + spin;
        const d = (s.d + f.y * 0.5) * radius * (1 + high * 0.4);
        s.m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
        s.m.scale.set(radius * 0.62, radius * 0.62 * (1 + s.d * 0.12), 1);
        s.m.rotation.z = -a + Math.PI / 2;
        (s.m.material as MeshBasicMaterial).opacity = Math.max(0, 0.75 - s.d * 0.13) / (1 + high * 0.6);
      }
    },
  };
}

/** A four-point glint. */
function starTex(owned: Owned): Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const g = c.getContext("2d")!;
  const im = g.createImageData(96, 96);
  for (let y = 0; y < 96; y++)
    for (let x = 0; x < 96; x++) {
      const [a, b] = [Math.abs(x - 47.5) / 47.5, Math.abs(y - 47.5) / 47.5];
      const v = Math.exp(-(a * a + b * b) * 60) + 0.9 * Math.exp(-b * 38) * (1 - a) ** 3 + 0.9 * Math.exp(-a * 38) * (1 - b) ** 3;
      im.data.fill(255, (y * 96 + x) * 4, (y * 96 + x) * 4 + 3);
      im.data[(y * 96 + x) * 4 + 3] = Math.round(255 * clamp01(v));
    }
  g.putImageData(im, 0, 0);
  const t = new CanvasTexture(c);
  owned.push(t);
  return t;
}

/** A soft round spot (`hard` 0 to 1: how far out it stays full). */
function softDot(owned: Owned, hard = 0): Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  if (hard) r.addColorStop(hard, "rgba(255,255,255,0.8)");
  else r.addColorStop(0.4, "rgba(255,255,255,0.4)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  const t = new CanvasTexture(c);
  owned.push(t);
  return t;
}

const BALLS: Readonly<Record<string, (owned: Owned) => BallSkin3d>> = {
  "game-skin.crazy-golf.watermelon": watermelon,
  "game-skin.crazy-golf.disco": disco,
  "game-skin.top-bins.retro-leather": retroLeather,
  "game-skin.top-bins.comet": comet,
};

/** Whether a skin has its own ball in the 3D views (the rest draw the game's default there, as they did before). */
export const hasBallSkin3d = (id: string | null): boolean => !!id && id in BALLS;

/**
 * A view's own ball with the player's skin laid over it: the game's ball mesh keeps its place, size and turn, its own
 * paint hidden while a skin is on. `unit` is the radius the ball's geometry was built at.
 */
export class SkinnedBall {
  private on: { id: string; skin: BallSkin3d; owned: Owned } | null = null;
  private readonly at = new Vector3();
  constructor(private readonly ball: Mesh, private readonly unit: number, private readonly soft: boolean) {}

  /** Puts a skin on (or takes it off); nothing happens when it is on already. */
  wear(id: string | null): void {
    const want = hasBallSkin3d(id) ? id : null;
    if ((this.on?.id ?? null) === want) return;
    this.dispose();
    if (!want) return;
    const owned: Owned = [];
    const skin = BALLS[want]!(owned);
    skin.body.scale.setScalar(this.unit);
    if (this.soft) liteMaterials(skin.body);
    this.ball.add(skin.body);
    this.ball.parent?.add(skin.light);
    (this.ball.material as Material).visible = false;
    this.on = { id: want, skin, owned };
  }

  get worn(): string | null {
    return this.on?.id ?? null;
  }

  /** After the ball is placed: its light follows. `floor` is the ground's height under it. */
  follow(floor: number, nowMs: number): void {
    if (!this.on) return;
    this.on.skin.light.visible = this.ball.visible;
    this.at.copy(this.ball.position);
    this.on.skin.follow(this.at, this.unit * this.ball.scale.x, this.ball.quaternion, floor, nowMs);
  }

  dispose(): void {
    if (!this.on) return;
    this.on.skin.body.removeFromParent();
    this.on.skin.light.removeFromParent();
    for (const o of this.on.owned) o.dispose();
    (this.ball.material as Material).visible = true;
    this.on = null;
  }
}

/* ------------------------------------------------------------------------------------------ Cue Ball: Pixel Pool */

const PIXEL_ITEM = "game-skin.cue-ball.pixel-pool";
export const isPixelPool = (id: string | null): boolean => id === PIXEL_ITEM;

/** 3 x 5 figures, a row a number (its three bits left to right). */
const DIGITS: readonly (readonly number[])[] = [
  [7, 5, 5, 5, 7], [2, 6, 2, 2, 7], [7, 1, 7, 4, 7], [7, 1, 7, 1, 7], [5, 5, 7, 1, 1],
  [7, 4, 7, 1, 7], [7, 4, 7, 5, 7], [7, 1, 2, 2, 2], [7, 5, 7, 5, 7], [7, 5, 7, 1, 7],
];
/** Cubes across a ball. */
const VOX = 15;

/**
 * A ball of cubes: every cube whose outer corner is inside the sphere (so nothing passes the ball's own edge), its
 * number in cubes on a white patch front and back. `colour` is the ball's, `n` its number (0: the white).
 */
export function pixelBallGeometry(n: number, colour: string, radius: number): BufferGeometry {
  const body = new Color(colour);
  const white = new Color("#FFFDF2");
  const ink = new Color("#10121C");
  const c0 = (VOX - 1) / 2;
  const cell = (2 * radius) / Math.sqrt(VOX * VOX + 2 * 9);
  const inside = (i: number, j: number, k: number) => {
    const [x, y, z] = [Math.abs(i - c0) + 0.5, Math.abs(j - c0) + 0.5, Math.abs(k - c0) + 0.5];
    return x * x + y * y + z * z <= (VOX * VOX + 2 * 9) / 4;
  };
  const text = n > 0 ? String(n) : "";
  const tw = text.length * 4 - 1;
  /** What a cube on the front or back shows: 2 a figure's cube, 1 the patch, 0 the ball. */
  const face = (i: number, j: number, front: boolean): number => {
    if (!n) return 0;
    const u = (front ? i : VOX - 1 - i) - c0;
    const v = c0 - j;
    if (Math.hypot(u, v) > 5.1) return 0;
    const cx = u + (tw - 1) / 2;
    const cy = v + 2;
    if (cx >= 0 && cx < tw && cy >= 0 && cy < 5 && cx % 4 !== 3) {
      const row = DIGITS[Number(text[Math.floor(cx / 4)])]![cy]!;
      if ((row >> (2 - (cx % 4))) & 1) return 2;
    }
    return 1;
  };
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const r = rng(n * 77 + 5);
  const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;
  const cube = new BoxGeometry(cell * 0.955, cell * 0.955, cell * 0.955);
  const bp = cube.attributes["position"] as BufferAttribute;
  const bi = cube.index!;
  for (let i = 0; i < VOX; i++)
    for (let j = 0; j < VOX; j++)
      for (let k = 0; k < VOX; k++) {
        if (!inside(i, j, k)) continue;
        const open = FACES.map(([x, y, z]) => !inside(i + x, j + y, k + z));
        if (!open.some(Boolean)) continue;
        const front = k > c0 + 2.5;
        const mark = front || k < c0 - 2.5 ? face(i, j, front) : 0;
        const stripe = n > 8 && Math.abs(j - c0) > 3.4;
        const base = mark === 2 ? ink : mark === 1 ? white : stripe || n === 0 ? white : body;
        // Every cube a shade of its own, so the ball reads as blocks, not a rough sphere.
        const s = 0.86 + 0.2 * r();
        const [x, y, z] = [(i - c0) * cell, (j - c0) * cell, (k - c0) * cell];
        for (let f = 0; f < 6; f++) {
          if (!open[f]) continue;
          for (let q = 0; q < 6; q++) {
            const v = bi.getX(f * 6 + q);
            pos.push(bp.getX(v) + x, bp.getY(v) + y, bp.getZ(v) + z);
            nor.push(...FACES[f]!);
            col.push(Math.min(1, base.r * s), Math.min(1, base.g * s), Math.min(1, base.b * s));
          }
          // Behind the joint between two cubes, the ball's own dark: never the cloth seen through it.
          const [fx, fy, fz] = FACES[f]!;
          const back = cell * 0.09;
          for (let q = 0; q < 6; q++) {
            const v = bi.getX(f * 6 + q);
            const [px, py, pz] = [bp.getX(v), bp.getY(v), bp.getZ(v)];
            // Where the next cube stands proud of this face, on past it, so the step's inner corner is closed too.
            const wide = (p: number, n: number, dx: number, dy: number, dz: number) =>
              n ? p - n * back : (p / 0.955) * (inside(i + fx + dx, j + fy + dy, k + fz + dz) ? 1.3 : 1);
            pos.push(wide(px, fx, Math.sign(px), 0, 0) + x, wide(py, fy, 0, Math.sign(py), 0) + y, wide(pz, fz, 0, 0, Math.sign(pz)) + z);
            nor.push(fx, fy, fz);
            col.push(base.r * 0.22, base.g * 0.22, base.b * 0.22);
          }
        }
      }
  cube.dispose();
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  geo.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  return geo;
}

/** The set's colours: the table's own hues, brighter, as an old screen would show them. */
export const PIXEL_COLOURS: Readonly<Record<number, string>> = { 0: "#FFFDF2", 1: "#FFC400", 2: "#1F6BFF", 3: "#F0263A", 4: "#8A3DF0", 5: "#FF7A10", 6: "#12A84C", 7: "#A8182A", 8: "#262B40" };

/* ------------------------------------------------------------------------------------------ Curl Champ: Glacier */

export const isGlacier = (id: string | null): boolean => id === "game-skin.curl-champ.glacier";

/** Old ice, seen into: deep blue below, white cracks at three depths, trapped air. A square, unwrapped from the top. */
function glacierTextures(owned: Owned): { map: Texture; glow: Texture } {
  const W = 1024;
  const r = rng(43);
  const make = (draw: (g: CanvasRenderingContext2D) => void): Texture => {
    const c = document.createElement("canvas");
    c.width = c.height = W;
    const g = c.getContext("2d")!;
    draw(g);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    owned.push(t);
    return t;
  };
  // The cracks: each a jagged run with side cracks, kept as lines so the paint and the light share them.
  const cracks: { pts: [number, number][]; deep: number; w: number }[] = [];
  const run = (x: number, y: number, a: number, len: number, deep: number, w: number, kids: number) => {
    const pts: [number, number][] = [[x, y]];
    for (let s = 0; s < len; s += 15) {
      a += (r() - 0.5) * 0.85;
      x += Math.cos(a) * 15;
      y += Math.sin(a) * 15;
      pts.push([x, y]);
      if (kids > 0 && r() < 0.18) run(x, y, a + (r() < 0.5 ? -1 : 1) * (0.6 + r() * 0.6), len * 0.45, deep, w * 0.6, kids - 1);
    }
    cracks.push({ pts, deep, w });
  };
  // From the outside in, as ice splits, and two that cross it whole.
  for (const [n, deep] of [[11, 2], [9, 1], [7, 0]] as const)
    for (let i = 0; i < n; i++) {
      const q = ((i + r() * 0.8) / n) * TAU;
      const d = W * (0.2 + 0.28 * r());
      run(W / 2 + Math.cos(q) * d, W / 2 + Math.sin(q) * d, q + Math.PI * (r() < 0.6 ? 1 : 0.5) + (r() - 0.5), 150 + r() * 260, deep, 6 - deep, 2);
    }
  const B = 384;
  const seeds = Array.from({ length: 34 }, () => [r() * B, r() * B, r()] as const);
  const blocks = document.createElement("canvas");
  const lit = document.createElement("canvas");
  blocks.width = blocks.height = lit.width = lit.height = B;
  {
    const gb = blocks.getContext("2d")!;
    const gl = lit.getContext("2d")!;
    const [ib, il] = [gb.createImageData(B, B), gl.createImageData(B, B)];
    const wob = tileNoise(47, 26, 26);
    const [abyss, mid, pale] = ["#04366E", "#1490DA", "#9BE8FF"].map(rgb) as [RGB, RGB, RGB];
    for (let y = 0; y < B; y++)
      for (let x = 0; x < B; x++) {
        const w = wob(x / B, y / B) - 0.5;
        let [d1, d2, own] = [1e9, 1e9, 0];
        for (let i = 0; i < seeds.length; i++) {
          const d = Math.hypot(x + w * 12 - seeds[i]![0], y - w * 12 - seeds[i]![1]);
          if (d < d1) [d2, d1, own] = [d1, d, i];
          else if (d < d2) d2 = d;
        }
        const e = d2 - d1;
        const face = clamp01(0.18 + 0.62 * seeds[own]![2] - d1 / 110 + 0.35 * w);
        const rim = Math.exp(-e / 2.2);
        const near = Math.exp(-e / 13);
        const c = mix(mix(abyss, mid, clamp01(face * 1.5)), pale, clamp01(near * 0.4 + rim * 0.9));
        const k = (y * B + x) * 4;
        for (let q = 0; q < 3; q++) {
          ib.data[k + q] = c[q]!;
          il.data[k + q] = Math.min(255, c[q]! * (0.16 + 0.34 * near + 0.7 * rim));
        }
        ib.data[k + 3] = il.data[k + 3] = 255;
      }
    gb.putImageData(ib, 0, 0);
    gl.putImageData(il, 0, 0);
  }
  const lines = (g: CanvasRenderingContext2D, deep: number, colour: string, width: number, alpha: number, blur = 0, off = 0) => {
    g.strokeStyle = colour;
    g.lineJoin = "round";
    g.lineCap = "round";
    g.shadowColor = colour;
    g.shadowBlur = blur;
    g.globalAlpha = alpha;
    for (const c of cracks) {
      if (c.deep !== deep) continue;
      g.lineWidth = Math.max(0.8, c.w * width);
      g.beginPath();
      c.pts.forEach(([x, y], i) => (i ? g.lineTo(x + off, y + off) : g.moveTo(x + off, y + off)));
      g.stroke();
    }
    g.globalAlpha = 1;
    g.shadowBlur = 0;
  };
  const map = make((g) => {
    const deep = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W * 0.5);
    deep.addColorStop(0, "#0B66AC");
    deep.addColorStop(0.55, "#1487C9");
    deep.addColorStop(0.72, "#4CC2EE");
    deep.addColorStop(1, "#0A5C9E");
    g.fillStyle = deep;
    g.fillRect(0, 0, W, W);
    for (let i = 0; i < 80; i++) {
      const [x, y, s] = [r() * W, r() * W, 40 + r() * 130];
      const c = r() < 0.55 ? "4,44,104" : r() < 0.6 ? "60,190,240" : "160,236,255";
      const q = g.createRadialGradient(x, y, 0, x, y, s);
      q.addColorStop(0, `rgba(${c},0.4)`);
      q.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = q;
      g.fillRect(x - s, y - s, s * 2, s * 2);
    }
    // The ice itself has split into great blocks: each its own depth of blue, a bright face where it meets the next.
    g.globalCompositeOperation = "source-over";
    g.drawImage(blocks, 0, 0, W, W);
    // Deepest first: soft and blue; then nearer, whiter and sharper, each with a dark side so it stands in the ice.
    lines(g, 2, "#7FD6F6", 0.7, 0.4, 8);
    lines(g, 1, "#B4EEFF", 0.5, 0.6, 4);
    for (let i = 0; i < 240; i++) {
      g.globalAlpha = 0.25 + r() * 0.5;
      g.fillStyle = "#E6FBFF";
      g.beginPath();
      g.arc(r() * W, r() * W, 0.8 + r() * 2.6, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
  });
  const glow = make((g) => {
    g.fillStyle = "#042C54";
    g.fillRect(0, 0, W, W);
    g.drawImage(lit, 0, 0, W, W);
    lines(g, 2, "#2AA8DC", 0.6, 0.5, 12);
  });
  return { map, glow };
}

/**
 * The Glacier stone: the game's own stone, its granite turned to ice (the same shape to the vertex, so the same bounds),
 * band and all, and its handle polished in the player's gold: whose stone it is still reads at a glance.
 */
export function glacierStone(geometry: BufferGeometry, materials: readonly Material[], owned: Owned): { geometry: BufferGeometry; body: Material[]; handle: Material } {
  const geo = geometry.clone();
  const pos = geo.attributes["position"] as BufferAttribute;
  // Unwrapped like a skin from the middle of the top: along the top, then on down the side.
  let top = 0;
  for (let i = 0; i < pos.count; i++) top = Math.max(top, Math.hypot(pos.getX(i), pos.getZ(i)));
  const tall = 0.84 * top;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const d = Math.hypot(x, z) || 1e-6;
    const far = d + Math.max(0, tall - y) * 0.9;
    const k = (0.5 * far) / (top * 1.75);
    uv[i * 2] = 0.5 + (x / d) * k;
    uv[i * 2 + 1] = 0.5 + (z / d) * k;
  }
  geo.setAttribute("uv", new BufferAttribute(uv, 2));
  const { map, glow } = glacierTextures(owned);
  const ice = new MeshPhysicalMaterial({ map, emissive: new Color("#FFFFFF"), emissiveMap: glow, emissiveIntensity: 1.05, roughness: 0.07, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.2 });
  const steel = new MeshPhysicalMaterial({ color: new Color("#DCE6F4"), metalness: 1, roughness: 0.16, envMapIntensity: 1.3 });
  const handle = new MeshPhysicalMaterial({ color: new Color("#FFFFFF"), metalness: 1, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.5 });
  owned.push(geo, ice, steel, handle);
  return { geometry: geo, body: materials.map((m) => (m.name === "gran" || m.name === "band" ? ice : steel)), handle };
}

/* ------------------------------------------------------------------------------------------ Apex: Racing Stripes */

export const isRacingStripes = (id: string | null): boolean => id === "game-skin.apex.racing-stripes";

/** A flat band laid along a run of [z, y] points between two sides that may narrow (a stripe over the bodywork). */
function band(pts: readonly (readonly [number, number, number, number])[], thick = 0.012): BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  for (const [z, y, x0, x1] of pts) pos.push(x0, y, z, x1, y, z, x0, y - thick, z, x1, y - thick, z);
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = i * 4;
    const b = a + 4;
    for (const [p, q, r, t] of [[a, a + 1, b + 1, b], [a + 2, a, b, b + 2], [a + 1, a + 3, b + 3, b + 1]] as const) idx.push(p, q, r, p, r, t);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * The light the painted car gives back: a dark blue studio with two hard white strips overhead, a cyan one low on each
 * side and a violet one behind, so its curves carry crisp highlights and burn at the edges whatever the track's sky is
 * doing. Reflections on the car's own paint only; the world keeps its light.
 */
function paintStudio(owned: Owned): Texture {
  const [w, h] = [128, 64];
  const data = new Uint16Array(w * h * 4);
  // Each lamp: its middle (turns round the car, height from -1 to 1), half sizes, colour and gain.
  const lamps: readonly (readonly [number, number, number, number, RGB, number])[] = [
    [0.16, 0.66, 0.13, 0.055, [0.75, 0.9, 1], 12],
    [0.66, 0.66, 0.13, 0.055, [0.75, 0.9, 1], 12],
    [0.42, 0.34, 0.05, 0.16, [0.6, 0.82, 1], 6],
    [0.0, 0.1, 0.12, 0.05, [0.1, 0.62, 1], 5],
    [0.5, 0.1, 0.12, 0.05, [0.1, 0.62, 1], 5],
    [0.84, 0.3, 0.05, 0.14, [0.5, 0.4, 1], 5],
  ];
  for (let y = 0; y < h; y++) {
    const up = Math.sin(((y + 0.5) / h - 0.5) * Math.PI);
    for (let x = 0; x < w; x++) {
      const at = (x + 0.5) / w;
      const base = 0.05 + 0.3 * smooth(-0.2, 1, up);
      const c = [base * 0.16, base * 0.45, base * 1.5];
      for (const [u, v, du, dv, col, gain] of lamps) {
        const d = Math.abs(((at - u + 1.5) % 1) - 0.5);
        const k = gain * (1 - smooth(du * 0.82, du, d)) * (1 - smooth(dv * 0.8, dv, Math.abs(up - v)));
        for (let i = 0; i < 3; i++) c[i]! += col[i]! * k;
      }
      const o = (y * w + x) * 4;
      for (let i = 0; i < 3; i++) data[o + i] = DataUtils.toHalfFloat(c[i]!);
      data[o + 3] = DataUtils.toHalfFloat(1);
    }
  }
  const t = new DataTexture(data, w, h, RGBAFormat, HalfFloatType);
  t.mapping = EquirectangularReflectionMapping;
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = RepeatWrapping;
  t.needsUpdate = true;
  owned.push(t);
  return t;
}

/**
 * Racing Stripes on Apex's own car: deep blue paint, a pair of white stripes from the nose over the cockpit cover to the
 * rear wing, bright trim, and blue light under the floor. Everything solid sits inside the car's own outline (the stripes
 * lie on its panels, the spokes in its hubs), so the width the sim collides is the width drawn; only the light under it
 * reaches past the tyres, a soft pool on the road with no edge.
 */
export function stripedCar(body: Group, wheels: readonly Group[], paint: MeshPhysicalMaterial, trim: MeshPhysicalMaterial, owned: Owned, soft: boolean): void {
  const studio = soft ? null : paintStudio(owned);
  // The whole car stands in that studio: its tyres, carbon and helmet take the same cool light, not the evening's.
  if (studio)
    body.traverse((o) => {
      const m = (o as Mesh).material as MeshPhysicalMaterial | undefined;
      if (m?.isMeshStandardMaterial) m.envMap = studio;
    });
  // Deep metallic blue under glass: dark where it turns away, white-hot where the lamps cross it.
  paint.color.setHex(0x0044ff);
  paint.emissive.setHex(0x001a90);
  paint.emissiveIntensity = 0.18;
  paint.metalness = 0.9;
  paint.roughness = 0.2;
  paint.clearcoat = 1;
  paint.clearcoatRoughness = 0.02;
  paint.envMap = studio;
  paint.envMapIntensity = 1.5;
  // The floor and the wings' flaps: dark blue chrome.
  trim.color.setHex(0x27489a);
  trim.metalness = 1;
  trim.roughness = 0.16;
  trim.envMap = studio;
  trim.envMapIntensity = 1.4;
  const white = new MeshPhysicalMaterial({ color: 0xc4d6ff, emissive: 0xdce8ff, emissiveIntensity: 0.62, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, envMap: studio, envMapIntensity: 0.8, side: 2 });
  owned.push(white);
  const lay = (geo: BufferGeometry, mat: Material) => {
    owned.push(geo);
    const m = new Mesh(geo, mat);
    m.receiveShadow = !soft;
    body.add(m);
    return m;
  };
  const under = new MeshBasicMaterial({ color: 0x27caff, toneMapped: false });
  owned.push(under);
  const chrome = new MeshPhysicalMaterial({ color: 0xe4eeff, emissive: 0x5a78b8, emissiveIntensity: 0.35, metalness: 1, roughness: 0.14, envMap: studio, envMapIntensity: 1.6 });
  owned.push(chrome);
  // Rings ride the steering groups, flush with the outer face of the hub.
  for (const wheel of wheels) {
    const front = wheel.position.z > 0;
    const rim = new TorusGeometry((front ? 0.34 : 0.38) * 0.56, 0.012, 5, 28);
    owned.push(rim);
    const ring = new Mesh(rim, under);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = Math.sign(wheel.position.x) * (front ? 0.185 : 0.235);
    wheel.add(ring);
    // Ten bright spokes on the hub's own face, inside the ring.
    const spoke = new BoxGeometry(0.008, 0.026, (front ? 0.34 : 0.38) * 0.98);
    owned.push(spoke);
    for (let i = 0; i < 5; i++) {
      const m = new Mesh(spoke, chrome);
      m.position.x = ring.position.x + Math.sign(ring.position.x) * 0.006;
      m.rotation.x = (i * Math.PI) / 5;
      wheel.add(m);
    }
  }
  for (const s of [-1, 1]) {
    // Split each stripe into pearl paint and a cyan pinstripe, with a sliver
    // of exposed blue between. Both follow the existing panel taper.
    const pair = (pts: [number, number, number, number][]) => {
      const strip = (lo: number, hi: number) => band(pts.map(([z, y, a, b]) => {
        const left = a + lo * (b - a);
        const right = a + hi * (b - a);
        return [z, y, s > 0 ? left : -right, s > 0 ? right : -left] as const;
      }));
      lay(strip(0, 0.70), white);
      lay(strip(0.82, 1), under);
    };
    // The nose, narrowing with it; the cover behind the wheel; the engine cover's ridge; the side pods' tops.
    pair([[3.02, 0.468, 0.035, 0.1], [2.4, 0.512, 0.045, 0.16], [1.7, 0.562, 0.055, 0.2], [1.22, 0.6, 0.06, 0.22]]);
    pair([[1.36, 0.716, 0.06, 0.24], [0.98, 0.72, 0.06, 0.24]]);
    pair([[-0.1, 1.036, 0.05, 0.19], [-0.8, 1.09, 0.05, 0.19], [-1.48, 1.142, 0.05, 0.19]]);
    pair([[0.52, 0.586, 0.63, 0.76], [-0.35, 0.59, 0.62, 0.86], [-1.22, 0.586, 0.79, 0.86]]);
    // Sweep across the sloping front flap, then carry the colour onto
    // the vertical end plates of both wings.
    pair([[3, 0.327, 0.42, 0.82], [2.71, 0.255, 0.58, 0.91]]);
    for (const [x, y, z, length] of [[1.02, 0.26, 2.95, 0.5], [0.805, 0.92, -1.95, 0.64]] as const) {
      const flash = lay(new BoxGeometry(0.006, 0.068, length), white);
      flash.position.set(s * x, y, z);
      flash.rotation.x = 0.32;
    }
    // The wing's own pair, on its flap.
    pair([[-1.74, 1.274, 0.05, 0.24], [-1.98, 1.212, 0.05, 0.24]]);
    // A staggered flash on each pod just inside the swept stripes.
    for (let i = 0; i < 3; i++) {
      const z = -0.48 - i * 0.22;
      pair([[z, 0.591, 0.61, 0.65 + i * 0.04], [z - 0.125, 0.59, 0.64, 0.68 + i * 0.04]]);
    }
    const tube = lay(new BoxGeometry(0.03, 0.035, 1.9), under);
    tube.position.set(s * 0.975, 0.13, -0.35);
  }
  const glow = new MeshBasicMaterial({ map: softDot(owned), color: 0x109cff, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 1, toneMapped: false });
  owned.push(glow);
  const pool = lay(new PlaneGeometry(3.7, 6.8), glow);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.035, 0.2);
  pool.renderOrder = 1;
}
