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
  const dark = rgb("#04380F");
  const mid = rgb("#0E7424");
  const pale = rgb("#A6F02C");
  const flesh = rgb("#F4122E");
  const heart = rgb("#FF4A44");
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
      return { colour: c, height: 0, rough: 0.1 };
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
  const mat = new MeshPhysicalMaterial({ ...solid(maps), roughness: 1, clearcoat: 1, clearcoatRoughness: 0.04, clearcoatNormalMap: maps.normalMap, envMapIntensity: 1.25 });
  gleam(mat, "melon", "#6CFF1A", 0.12);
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
  const hides = ["#8A3408", "#6A2206", "#A0480E", "#561A04", "#7E2C08", "#B4580F"].map(rgb);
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
    let c = mix(hide, rgb("#E08A34"), clamp01((age - 0.5) * 1.7) * 0.75);
    c = mix(c, rgb("#1C0802"), 0.85 * (1 - smooth(0.02, 0.2, d)) + 0.18 * (n < 0.3 ? 1 : 0));
    if (d < 0.016) c = seam;
    return { colour: c, height: 0.05 * puff + 0.004 * n, rough: 0.26 + 0.24 * n };
  }, owned);
  const mat = new MeshPhysicalMaterial({ ...solid(maps), roughness: 1, clearcoat: 1, clearcoatRoughness: 0.14, envMapIntensity: 1.4 });
  gleam(mat, "leather", "#FF9A3C", 0.3);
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
  const [iron, ironHi, ember, gold, white] = ["#05060A", "#22242F", "#FF3000", "#FF7A00", "#FFD050"].map(rgb) as [RGB, RGB, RGB, RGB, RGB];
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
    const burn = Math.max(smooth(0.2, 0.064, d) ** 2 * 0.8, 0.45 * smooth(0.3, 0.064, d) * crack);
    const tone = ps[own]!.five ? 0.12 : 0.42;
    return { colour: mix(mix(iron, ironHi, tone * (0.6 + 0.7 * n)), [70, 22, 8], burn), height: 0.05 * smooth(0.064, 0.2, d) + 0.012 * n + 0.002 * f, glow: burn > 0.01 ? mix([0, 0, 0], ember, burn * 0.75) : undefined, rough: 0.34 + 0.2 * f };
  }, owned);
  const mat = new MeshPhysicalMaterial({ ...solid(maps), roughness: 1, metalness: 0.45, emissive: new Color("#FFFFFF"), emissiveMap: maps.emissiveMap, emissiveIntensity: 0.55, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.3 });
  gleam(mat, "comet", "#FF5A0A", 0.85);
  const geo = new SphereGeometry(1, 64, 40);
  const body = part(geo, mat, owned);
  // The molten light itself, in its own colour whatever the stadium's: laid on the ball, not over it.
  const molten = new Mesh(geo, new MeshBasicMaterial({ map: maps.emissiveMap, blending: AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
  molten.renderOrder = 1;
  owned.push(molten.material as Material);
  body.add(molten);
  const light = new Group();
  const [tex, flame] = [softDot(owned), flameTex(owned)];
  const puffs: Sprite[] = [];
  const N = 40;
  for (let i = 0; i < N; i++) {
    const k = i / (N - 1);
    const m = new SpriteMaterial({ map: i % 5 ? flame : tex, color: new Color(k < 0.2 ? "#FFA428" : k < 0.55 ? "#FF6208" : "#E82404"), blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, toneMapped: false });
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
        const [m, soft] = [s.material as SpriteMaterial, i % 5 === 0];
        const size = radius * (moving ? (soft ? 2.6 - 1.7 * k : tongue === 1 ? 2.7 - 1.3 * k : 2.1 - 1.0 * k) * flick : 3.6);
        // A tongue lies along the path, its root at the ball; behind a ball going up the pitch the path falls away.
        m.rotation = moving && !soft ? Math.atan2(way.y - 0.35 * way.z, way.x) + 0.16 * Math.sin(nowMs / 70 + i * 1.7) : 0;
        s.scale.set(size * (moving && !soft ? 1.35 : 1), size, 1);
        m.opacity = moving ? (soft ? 0.3 : 0.95) * (1 - k * 0.8) * flick : i === 0 ? 0.75 : 0;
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
      const shade = lit < 0.26 ? 0.1 : lit < 0.66 ? 0.42 : 1;
      if (lit > 0.95) tint.lerp(white, 0.7);
      for (const v of [a, c, b, a, d, c]) {
        pos.push(...v);
        nor.push(...m);
        // A mirror is never one flat colour: brighter towards one corner.
        const k = shade * (v === a ? 1.7 : v === c ? 0.3 : 0.8);
        col.push(tint.r * k * 0.42, tint.g * k * 0.42, tint.b * k * 0.42);
        own.push(tint.r * k, tint.g * k, tint.b * k);
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  geo.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  const body = part(geo, new MeshPhysicalMaterial({ vertexColors: true, metalness: 1, roughness: 0.06, envMapIntensity: 1.9, clearcoat: 0.35, clearcoatRoughness: 0.02, side: 2 }), owned);
  // What each mirror gives back of its lamp, whatever the course's own light: the ball glows in a dark hall too.
  const back = geo.clone();
  back.setAttribute("color", new BufferAttribute(new Float32Array(own), 3));
  const shine = new Mesh(back, new MeshBasicMaterial({ vertexColors: true, blending: AdditiveBlending, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
  shine.scale.setScalar(1.0005);
  shine.renderOrder = 1;
  owned.push(back, shine.material as Material);
  body.add(shine);
  // Behind the mirrors, the light that runs round every one of them.
  const core = new Mesh(new SphereGeometry(0.965, 32, 20), new MeshBasicMaterial({ color: new Color("#6A2CE0") }));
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
        g.scale.setScalar(0.75 + 0.75 * k);
        (g.material as SpriteMaterial).opacity = 0.6 + 0.4 * k;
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

/** A tongue of flame, its root at the left: threads of fire that part and thin to nothing at the right. */
function flameTex(owned: Owned): Texture {
  const [w, h] = [192, 96];
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const im = g.createImageData(w, h);
  const [a, b] = [tileNoise(31, 5, 9), tileNoise(32, 10, 26)];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const v = (y + 0.5) / h * 2 - 1 + (a(u, y / h) - 0.5) * 1.7 * u;
      const body = clamp01(1 - (Math.abs(v) / (0.7 * (1 - u) ** 0.7 + 0.02)) ** 2) * smooth(0, 0.16, u) * smooth(1, 0.55, u);
      const thread = smooth(0.34 + 0.22 * u, 0.62 + 0.2 * u, b(u * 0.9, y / h + 0.16 * u));
      im.data.fill(255, (y * w + x) * 4, (y * w + x) * 4 + 3);
      im.data[(y * w + x) * 4 + 3] = Math.round(255 * clamp01(body * (0.12 + 0.95 * thread)));
    }
  g.putImageData(im, 0, 0);
  const t = new CanvasTexture(c);
  owned.push(t);
  return t;
}

/** Light caught along the edge that turns away from the eye, in the piece's own hue, so it stands off its ground. */
export function gleam(mat: MeshPhysicalMaterial, key: string, colour: string, k: number): void {
  const uGleam = { value: new Color(colour).multiplyScalar(k) };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms["uGleam"] = uGleam;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uGleam;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGleam * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.2);");
  };
  mat.customProgramCacheKey = () => `gleam.${key}`;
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
        const s = 0.78 + 0.3 * r();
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
export const PIXEL_COLOURS: Readonly<Record<number, string>> = { 0: "#FFFDF2", 1: "#FFC400", 2: "#0E5CFF", 3: "#F4101E", 4: "#8420FF", 5: "#FF6A00", 6: "#04A83C", 7: "#9C0A1E", 8: "#10121C" };

/* ------------------------------------------------------------------------------------------ Cue Ball: Galaxy */

export const isGalaxySet = (id: string | null): boolean => id === "game-skin.cue-ball.galaxy-set";

const GW = 512;
const GH = 256;

/** The nebula round a whole ball: folded cloud from deep violet to hot pink, pools of blue, stars from dust to bright. */
export function galaxySky(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = GW;
  c.height = GH;
  const g = c.getContext("2d");
  if (!g) return c;
  const [warp, big, mid, fine, blue] = [tileNoise(11, 6, 4), tileNoise(12, 7, 5), tileNoise(13, 16, 10), tileNoise(14, 38, 22), tileNoise(15, 5, 4)];
  const [deep, violet, pink, white, azure] = [rgb("#14022E"), rgb("#7A189E"), rgb("#FF45BE"), rgb("#FFE3F6"), rgb("#2F6BFF")];
  const im = g.createImageData(GW, GH);
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      const [u, v] = [(x + 0.5) / GW, (y + 0.5) / GH];
      const w = warp(u, v) - 0.5;
      const [a, b] = [u + w * 0.16, clamp01(v + w * 0.3)];
      // Folds: bright where the noise crosses its middle, as gas is where it is pressed together.
      const fold = 1 - Math.abs(mid(a, b) * 2 - 1);
      const d = big(a, b) * 0.62 + fold * 0.26 + fine(a, b) * 0.2;
      let p = mix(deep, violet, smooth(0.26, 0.56, d));
      p = mix(p, azure, smooth(0.52, 0.8, blue(a, b)) * 0.75 * smooth(0.3, 0.6, d));
      p = mix(p, pink, smooth(0.52, 0.76, d));
      p = mix(p, white, smooth(0.74, 0.96, d) * 0.8);
      for (let k = 0; k < 3; k++) im.data[(y * GW + x) * 4 + k] = p[k]!;
      im.data[(y * GW + x) * 4 + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  const r = rng(77);
  for (let i = 0; i < 150; i++) {
    // Evenly over the sphere, and as round on it as they are on the page's middle.
    const y = (1 - Math.acos(1 - 2 * (0.04 + r() * 0.92)) / Math.PI) * GH;
    const x = r() * GW;
    const s = r() < 0.12 ? 1.5 + r() * 1.1 : 0.45 + r() * 0.6;
    const wide = 1 / Math.max(0.3, Math.sin((y / GH) * Math.PI));
    if (s > 1.4) {
      const halo = g.createRadialGradient(x, y, 0, x, y, s * 4);
      halo.addColorStop(0, "rgba(255,226,250,0.75)");
      halo.addColorStop(1, "rgba(255,160,230,0)");
      g.fillStyle = halo;
      g.fillRect(x - s * 4, y - s * 4, s * 8, s * 8);
    }
    g.fillStyle = "#FFFFFF";
    g.beginPath();
    g.ellipse(x, y, s * wide, s, 0, 0, TAU);
    g.fill();
  }
  return c;
}

/**
 * One ball of the Galaxy set on the game's own ball layout (the number on both sides): every ball its own piece of the
 * same sky, the stripes' white band, the black a night sky with its number in gold, the cue ball a pale moon.
 */
export function galaxyBallMap(n: number, sky: HTMLCanvasElement): Texture {
  const c = document.createElement("canvas");
  c.width = GW;
  c.height = GH;
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  const g = c.getContext("2d");
  if (!g) return t;
  const from = (n * 149) % GW;
  for (const x of [-from, GW - from]) g.drawImage(sky, x, 0);
  if (n === 0) {
    g.fillStyle = "rgba(236,232,255,0.86)";
    g.fillRect(0, 0, GW, GH);
    // Its marks, as the default's: its turn shows whichever way it lies.
    g.fillStyle = "#8B6BE0";
    for (const u of [0, 0.25, 0.5, 0.75, 1]) {
      g.beginPath();
      g.arc(u * GW, GH / 2, 8, 0, TAU);
      g.fill();
    }
    return t;
  }
  if (n === 8) {
    g.globalCompositeOperation = "multiply";
    g.fillStyle = "#4A4468";
    g.fillRect(0, 0, GW, GH);
    g.globalCompositeOperation = "source-over";
  }
  const stripe = n > 8;
  if (stripe) {
    g.fillStyle = "#FBF7FF";
    g.fillRect(0, GH * 0.32, GW, GH * 0.36);
  }
  g.font = "900 54px Archivo, system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (const u of [0.25, 0.75]) {
    if (!stripe) {
      const [x, y] = [u * GW, GH / 2];
      let disc: string | CanvasGradient = "#FFFFFF";
      if (n === 8) {
        const gold = g.createLinearGradient(x - 34, y - 46, x + 34, y + 46);
        for (const [o, k] of [[0, "#FFF6CC"], [0.45, "#F2C14E"], [1, "#C98A1C"]] as const) gold.addColorStop(o, k);
        disc = gold;
      }
      g.fillStyle = disc;
      g.beginPath();
      g.ellipse(x, y, 36, 47, 0, 0, TAU);
      g.fill();
    }
    g.fillStyle = "#06080F";
    g.fillText(String(n), u * GW, GH / 2 + 3);
  }
  return t;
}

/** A ball's own light and its lit edge, drawn on the ball's surface; both go down with a ball left at a loss. */
function selfLit(mat: Material, key: string, own: number, white: number, edge: Color, halo: number): void {
  const uniforms = { uEdge: { value: edge }, uOwn: { value: own }, uWhite: { value: white }, uHalo: { value: halo } };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uEdge;\nuniform float uOwn;\nuniform float uWhite;\nuniform float uHalo;")
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\nfloat rimIn = 1.0 - abs(dot(normalize(vViewPosition), normal));\ntotalEmissiveRadiance += diffuseColor.rgb * uOwn * (1.0 - uWhite * smoothstep(0.55, 0.9, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)))) + uEdge * diffuse * (smoothstep(0.62, 0.8, rimIn) + uHalo * pow(rimIn, 3.0));",
      );
  };
  mat.customProgramCacheKey = () => key;
}

/** Galaxy: the sky's own light, and the black's gold edge. */
export const galaxyGlow = (mat: Material, n: number): void => selfLit(mat, "ballLit", n === 0 ? 0.14 : n === 8 ? 0.6 : 0.85, 0.75, n === 8 ? new Color("#F2B02E").multiplyScalar(1.6) : new Color(0), 0);
/** Neon: the tubes' own light, and a lit edge with its glow running inwards. */
export const neonGlow = (mat: Material, hue: string): void => selfLit(mat, "ballLit", 1.8, 0, new Color(hue).multiplyScalar(1.8), 0.7);

/* ------------------------------------------------------------------------------------------ Cue Ball: Neon */

export const isNeonBallSet = (id: string | null): boolean => id === "game-skin.cue-ball.neon-ball-set";
/** Neon 8-ball dresses the black alone; the rest stay the player's default balls. */
export const isNeonEight = (id: string | null): boolean => id === "game-skin.cue-ball.neon-8-ball";

/** The skin's own colours (pool.skins.ts POOL_NEON; the cue ball's cyan), strong enough to be their own light. */
const NEON_HUES: Readonly<Record<number, string>> = { 0: "#22E4FF", 1: "#FFE93A", 2: "#3D74FF", 3: "#FF2E50", 4: "#A05CFF", 5: "#FFB52E", 6: "#2BFF92", 7: "#FF6A2B", 8: "#FF3DCB" };
export const neonHue = (n: number, eight: boolean): string => (eight ? "#22E4FF" : NEON_HUES[n > 8 ? n - 8 : n]!);

/** One neon ball on the game's own ball layout: black glass, its number a lit tube in a ring; a stripe's band is lit. */
export function neonBallMap(n: number, hue: string): Texture {
  const c = document.createElement("canvas");
  c.width = GW;
  c.height = GH;
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  const g = c.getContext("2d");
  if (!g) return t;
  g.fillStyle = "#07051A";
  g.fillRect(0, 0, GW, GH);
  const pale = `rgb(${mix(rgb(hue), [255, 255, 255], 0.72).map(Math.round).join(",")})`;
  /** A glass tube: its glow, its colour, its white-hot middle. */
  const tube = (path: () => void, w: number) => {
    g.lineJoin = g.lineCap = "round";
    for (const [k, blur, width] of [[hue, 26, w * 1.5], [hue, 12, w], [pale, 0, w * 0.42]] as const) {
      g.shadowColor = hue;
      g.shadowBlur = blur;
      g.strokeStyle = k;
      g.lineWidth = width;
      path();
    }
    g.shadowBlur = 0;
  };
  const line = (y: number) => () => {
    g.beginPath();
    g.moveTo(-40, y);
    g.lineTo(GW + 40, y);
    g.stroke();
  };
  if (n === 0) {
    for (const u of [0, 0.25, 0.5, 0.75, 1]) tube(() => {
      g.beginPath();
      g.arc(u * GW, GH / 2, 13, 0, TAU);
      g.stroke();
    }, 6);
    return t;
  }
  g.font = "900 62px Archivo, system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  if (n > 8) {
    const [a, b] = [GH * 0.31, GH * 0.69];
    g.fillStyle = hue;
    g.fillRect(0, a, GW, b - a);
    tube(line(a), 9);
    tube(line(b), 9);
    g.fillStyle = "#07051A";
    for (const u of [0.25, 0.75]) g.fillText(String(n), u * GW, GH / 2 + 4);
    return t;
  }
  for (const u of [0.25, 0.75]) {
    tube(() => {
      g.beginPath();
      g.ellipse(u * GW, GH / 2, 42, 54, 0, 0, TAU);
      g.stroke();
    }, 7);
    g.shadowColor = hue;
    for (const blur of [22, 9]) {
      g.shadowBlur = blur;
      g.fillStyle = hue;
      g.fillText(String(n), u * GW, GH / 2 + 4);
    }
    g.shadowBlur = 0;
    g.fillStyle = pale;
    g.font = "900 59px Archivo, system-ui, sans-serif";
    g.fillText(String(n), u * GW, GH / 2 + 4);
    g.font = "900 62px Archivo, system-ui, sans-serif";
  }
  return t;
}

/** The light a neon ball throws on the cloth round it (light only; its shadow's child, so it goes where that goes). */
export function neonSpill(hue: string, r: number, dot: Texture, owned: Owned): Mesh {
  const mat = new MeshBasicMaterial({ map: dot, color: hue, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.52, toneMapped: false });
  const geo = new PlaneGeometry(r * 5.4, r * 5.4);
  owned.push(mat, geo);
  const m = new Mesh(geo, mat);
  m.renderOrder = 2;
  return m;
}
export const spillDot = (owned: Owned): Texture => softDot(owned);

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
    const [abyss, mid, pale] = ["#021F5C", "#0A84EC", "#B4F2FF"].map(rgb) as [RGB, RGB, RGB];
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
          il.data[k + q] = Math.min(255, c[q]! * (0.10 + 0.40 * near + 0.95 * rim));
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
    lines(g, 2, "#2AB8FF", 0.6, 0.7, 14);
    lines(g, 1, "#BDF2FF", 0.45, 0.8, 10);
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
  const ice = new MeshPhysicalMaterial({ map, emissive: new Color("#FFFFFF"), emissiveMap: glow, emissiveIntensity: 1.35, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.5 });
  gleam(ice, "glacier", "#38C4FF", 0.8);
  const steel = new MeshPhysicalMaterial({ color: new Color("#DCE6F4"), metalness: 1, roughness: 0.16, envMapIntensity: 1.3 });
  const handle = new MeshPhysicalMaterial({ color: new Color("#FFFFFF"), metalness: 1, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.9 });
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
 * doing. Molten Gold's studio is amber, Neon Paint's pink and cyan. Reflections on the car's own paint only; the world
 * keeps its light.
 */
export function paintStudio(owned: Owned, tone: "blue" | "gold" | "neon" = "blue"): Texture {
  const [w, h] = [128, 64];
  const data = new Uint16Array(w * h * 4);
  // Each lamp: its middle (turns round the car, height from -1 to 1), half sizes, colour and gain.
  type Lamp = readonly [number, number, number, number, RGB, number];
  const strips = (over: RGB, end: RGB, low: RGB, back: RGB): readonly Lamp[] => [
    [0.16, 0.84, 0.13, 0.03, over, 12],
    [0.66, 0.84, 0.13, 0.03, over, 12],
    [0.42, 0.34, 0.05, 0.16, end, 6],
    [0.0, 0.1, 0.12, 0.05, low, 5],
    [0.5, 0.1, 0.12, 0.05, low, 5],
    [0.84, 0.3, 0.05, 0.14, back, 5],
  ];
  const sky: RGB = tone === "gold" ? [1.5, 0.75, 0.2] : tone === "neon" ? [0.75, 0.16, 1.1] : [0.16, 0.45, 1.5];
  const lamps = tone === "gold" ? strips([1, 0.95, 0.8], [1, 0.86, 0.6], [1, 0.5, 0.1], [1, 0.34, 0.08]) : tone === "neon" ? strips([0.9, 0.85, 1], [0.3, 0.9, 1], [1, 0.12, 0.7], [0.1, 0.8, 1]) : strips([0.75, 0.9, 1], [0.6, 0.82, 1], [0.1, 0.62, 1], [0.5, 0.4, 1]);
  for (let y = 0; y < h; y++) {
    const up = Math.sin(((y + 0.5) / h - 0.5) * Math.PI);
    for (let x = 0; x < w; x++) {
      const at = (x + 0.5) / w;
      const base = 0.05 + 0.3 * smooth(-0.2, 1, up);
      const c = sky.map((q) => base * q);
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
  carGlow(body, 0x109cff, 1, owned, 3.7, 6.8);
}

/** The pool of light under a dressed car: it fades out before the tyres' edges, or, wider, as soft light on the road. */
export function carGlow(body: Group, colour: number, opacity: number, owned: Owned, w = 2.42, l = 5.6, y = 0.035): void {
  const glow = new MeshBasicMaterial({ map: softDot(owned), color: colour, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity, toneMapped: false });
  const geo = new PlaneGeometry(w, l);
  owned.push(glow, geo);
  const pool = new Mesh(geo, glow);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, y, 0.2);
  pool.renderOrder = y > 0.035 ? 5 : 1;
  body.add(pool);
}

/* ------------------------------------------------------------------------------------------ Apex: Molten Gold */

export const isMoltenGold = (id: string | null): boolean => id === "game-skin.apex.molten-gold";

/** Liquid metal in a part's own space: slow folds of deep and pale gold, and the brightest folds give their own light. */
const MOLTEN = `
varying vec3 vMolten;
float mHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float mNoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(mHash(i), mHash(i + vec3(1,0,0)), f.x), mix(mHash(i + vec3(0,1,0)), mHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(mHash(i + vec3(0,0,1)), mHash(i + vec3(1,0,1)), f.x), mix(mHash(i + vec3(0,1,1)), mHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float moltenFold(vec3 p) {
  vec3 q = p + 0.55 * vec3(mNoise(p * 1.7), mNoise(p * 1.7 + 9.0), mNoise(p * 1.7 + 21.0));
  return 1.0 - abs(mNoise(q * 2.1) * 2.0 - 1.0);
}`;

/** Molten Gold on Apex's own car: poured metal with bright veins running through it, pale gold trim, a warm pool of light. */
export function moltenCar(body: Group, paint: MeshPhysicalMaterial, trim: MeshPhysicalMaterial, owned: Owned, soft: boolean): void {
  paint.color.setHex(0xffc21a);
  paint.metalness = 0.72;
  paint.roughness = 0.2;
  paint.envMapIntensity = 1.15;
  trim.color.setHex(0xfff0b4);
  trim.emissive.setHex(0xffd977);
  trim.emissiveIntensity = 0.28;
  trim.metalness = 0.85;
  if (soft) return;
  moltenPaint(paint);
  carGlow(body, 0xffb020, 0.75, owned);
  // The glints of its approved picture, on the nose, the pods and the wing.
  const star = new SpriteMaterial({ map: starTex(owned), color: 0xfff2c0, blending: AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false });
  owned.push(star);
  for (const [x, y, z, s] of [[-0.12, 0.52, 2.5, 0.5], [0.78, 0.6, 0.3, 0.42], [-0.8, 0.6, -0.4, 0.5], [0.12, 1.12, -0.9, 0.4]] as const) {
    const q = new Sprite(star);
    q.position.set(x, y, z);
    q.scale.setScalar(s);
    body.add(q);
  }
}

/** The folds of poured gold on a car's paint. */
export function moltenPaint(paint: MeshPhysicalMaterial, own = 1): void {
  paint.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vMolten;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvMolten = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform float uOwn;\n${MOLTEN}`)
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat fold = moltenFold(vMolten);\ndiffuseColor.rgb *= mix(vec3(0.80, 0.44, 0.07), vec3(1.0, 1.04, 1.1), smoothstep(0.25, 0.8, fold));")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += (vec3(0.21, 0.135, 0.0) + vec3(1.0, 0.70, 0.16) * 0.95 * smoothstep(0.86, 0.985, fold)) * uOwn;");
    shader.uniforms["uOwn"] = { value: own };
  };
  paint.customProgramCacheKey = () => "moltenCar";
}

/* ------------------------------------------------------------------------------------------ Apex: Neon paint */

export const isNeonPaint = (id: string | null): boolean => id === "game-skin.apex.neon-paint";

/** Neon paint on Apex's own car: black lacquer, its edges drawn in pink tube light, a cyan stripe over its middle. */
export function neonCar(body: Group, paint: MeshPhysicalMaterial, trim: MeshPhysicalMaterial, owned: Owned, soft: boolean): void {
  paint.color.setHex(0x0a0724);
  paint.emissive.setHex(0x12062e);
  paint.emissiveIntensity = 0.7;
  paint.metalness = 0;
  paint.roughness = 0.3;
  paint.envMapIntensity = 0.16;
  paint.specularIntensity = 0.35;
  paint.clearcoat = 0.3;
  trim.color.setHex(0x0d0a2a);
  trim.metalness = 0;
  trim.envMapIntensity = 0.16;
  trim.specularIntensity = 0.35;
  trim.clearcoat = 0.3;
  const pink = new MeshBasicMaterial({ color: 0xff35c4, toneMapped: false });
  const cyan = new MeshBasicMaterial({ color: 0x2fe8ff, toneMapped: false, side: 2 });
  owned.push(pink, cyan);
  const lay = (geo: BufferGeometry, mat: Material) => {
    owned.push(geo);
    const m = new Mesh(geo, mat);
    body.add(m);
    return m;
  };
  type P = readonly [number, number, number];
  /** A thin tube of light between two points, set into the panel's own edge. */
  const rod = (a: P, b: P, mat: Material = pink, r = 0.024) => {
    const [p, q] = [new Vector3(...a), new Vector3(...b)];
    const m = lay(new BoxGeometry(r * 2, r * 2, p.distanceTo(q)), mat);
    m.position.copy(p).add(q).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), q.sub(p).normalize());
  };
  for (const s of [-1, 1]) {
    rod([s * 0.38, 0.42, 1.3], [s * 0.15, 0.39, 3.04]);
    rod([s * 0.935, 0.515, 0.42], [s * 0.935, 0.515, -1.12]);
    rod([s * 0.505, 0.515, 0.5], [s * 0.935, 0.515, 0.42]);
    rod([s * 0.485, 0.7, 1.38], [s * 0.485, 0.7, -1.18]);
    rod([s * 0.21, 0.98, -0.12], [s * 0.21, 1.09, -1.48]);
    rod([s * 1.0, 0.41, 2.66], [s * 1.0, 0.41, 3.24]);
    rod([s * 1.0, 0.12, 3.24], [s * 1.0, 0.41, 3.24]);
    rod([s * 0.78, 1.245, -1.59], [s * 0.78, 1.245, -2.31]);
    rod([s * 0.78, 0.61, -1.58], [s * 0.78, 1.245, -1.58]);
    rod([s * 0.78, 0.61, -2.32], [s * 0.78, 1.245, -2.32]);
    rod([s * 0.96, 0.14, 0.62], [s * 0.96, 0.14, -1.28], cyan, 0.018);
  }
  rod([-0.485, 0.7, 1.385], [0.485, 0.7, 1.385]);
  rod([-0.95, 0.225, 3.0], [0.95, 0.225, 3.0]);
  // The stripe: the nose, the cockpit's lip, the engine cover's ridge and the rear wing.
  const stripe = (pts: [number, number, number][]) => lay(band(pts.map(([z, y, h]) => [z, y, -h, h])), cyan);
  stripe([[3.02, 0.468, 0.045], [2.4, 0.512, 0.065], [1.7, 0.562, 0.085], [1.4, 0.584, 0.09]]);
  stripe([[1.36, 0.716, 0.09], [1.0, 0.72, 0.09]]);
  stripe([[-0.1, 1.036, 0.08], [-0.8, 1.09, 0.08], [-1.48, 1.142, 0.08]]);
  rod([-0.74, 1.262, -1.76], [0.74, 1.262, -1.76], cyan, 0.02);
  if (!soft) {
    const edge = new Color(0xff35c4);
    paint.onBeforeCompile = (shader) => {
      shader.uniforms["uEdge"] = { value: edge };
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform vec3 uEdge;")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += uEdge * 0.8 * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0);");
    };
    paint.customProgramCacheKey = () => "neonCar";
  }
  carGlow(body, 0xff35c4, 0.95, owned);
}
