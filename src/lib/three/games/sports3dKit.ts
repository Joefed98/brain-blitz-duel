/**
 * The modelled people and small helpers of the sports 3D views (comebacks build 2, 18 Dec 2026; display only, never
 * read by a sim). Ported from the signed gallery (docs/mockups/retired-return-dec-2026/source: kit.js and
 * games/freekick.js): a capsule rig posed by joints, seeded canvas textures and additive glow sprites.
 *
 * A figure stands on y = 0 facing +z, about 1.77 m to the top of its head before it is scaled.
 */
import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
  type Material,
} from "three";

/** Seeded PRNG (mulberry32), so a texture is the same on every run (display only). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, opts: { linear?: boolean; repeat?: [number, number] } = {}): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (g) draw(g, w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = opts.linear ? NoColorSpace : SRGBColorSpace;
  t.anisotropy = 4;
  if (opts.repeat) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  return t;
}

let glowCache: CanvasTexture | null = null;
/** One soft radial glow texture, shared by every sprite (bulbs, sparks, floodlights). */
export function glowTex(): CanvasTexture {
  if (glowCache && (glowCache.image as HTMLCanvasElement | undefined)) return glowCache;
  glowCache = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.25, "rgba(255,255,255,0.55)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });
  return glowCache;
}

export function glowSprite(colour: string, size: number, opacity = 1): Sprite {
  const m = new SpriteMaterial({ map: glowTex(), color: new Color(colour), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity });
  const s = new Sprite(m);
  s.scale.set(size, size, 1);
  return s;
}

export function std(colour: string, rough = 0.5, metal = 0, extra: Partial<MeshStandardMaterial> = {}): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color: new Color(colour), roughness: rough, metalness: metal });
  Object.assign(m, extra);
  return m;
}

/* ---------------------------------------------------------------- figures */

type Joint = "pelvis" | "chest" | "hipL" | "hipR" | "kneeL" | "kneeR" | "footL" | "footR" | "shL" | "shR" | "elL" | "elR" | "haL" | "haR" | "head";
export type Joints = Record<Joint, [number, number, number]>;
type Part = "shirt" | "shorts" | "sock" | "skin" | "hair" | "shoe" | "glove";
export type Kit = Partial<Record<Part, Material>> & Record<Exclude<Part, "glove">, Material>;

const BONES: [Joint, Joint, number, Part][] = [
  ["pelvis", "chest", 0.17, "shirt"],
  ["hipL", "kneeL", 0.085, "shorts"],
  ["kneeL", "footL", 0.07, "sock"],
  ["hipR", "kneeR", 0.085, "shorts"],
  ["kneeR", "footR", 0.07, "sock"],
  ["shL", "elL", 0.065, "shirt"],
  ["elL", "haL", 0.055, "skin"],
  ["shR", "elR", 0.065, "shirt"],
  ["elR", "haR", 0.055, "skin"],
  ["hipL", "hipR", 0.12, "shorts"],
  ["shL", "shR", 0.085, "shirt"],
];
const UP = new Vector3(0, 1, 0);
/** The rig's height to the top of its head in its base pose (m), before scaling. */
export const FIGURE_H = 1.77;

export interface Figure {
  g: Group;
  parts: Map<string, { mesh: Mesh; r: number; len: number }>;
  head: Mesh;
  hair: Mesh;
  shoes: Mesh[];
  gloves: Mesh[] | null;
}

export function makeFigure(mats: Kit, shadows = true): Figure {
  const g = new Group();
  const parts = new Map<string, { mesh: Mesh; r: number; len: number }>();
  for (const [a, b, r, m] of BONES) {
    const mesh = new Mesh(new CapsuleGeometry(r, 1, 4, 10), mats[m]);
    mesh.castShadow = shadows;
    g.add(mesh);
    parts.set(`${a}-${b}`, { mesh, r, len: 1 });
  }
  const head = new Mesh(new SphereGeometry(0.11, 20, 14), mats.skin);
  head.castShadow = shadows;
  const hair = new Mesh(new SphereGeometry(0.117, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.hair);
  const shoes = [0, 1].map(() => {
    const s = new Mesh(new BoxGeometry(0.1, 0.08, 0.26), mats.shoe);
    s.castShadow = shadows;
    g.add(s);
    return s;
  });
  const glove = mats.glove;
  const gloves = glove
    ? [0, 1].map(() => {
        const s = new Mesh(new SphereGeometry(0.075, 14, 10), glove);
        g.add(s);
        return s;
      })
    : null;
  g.add(head, hair);
  return { g, parts, head, hair, shoes, gloves };
}

const A = new Vector3();
const B = new Vector3();
export function setFigure(f: Figure, j: Joints): void {
  for (const [a, b] of BONES) {
    const p = f.parts.get(`${a}-${b}`)!;
    A.set(...j[a]);
    B.set(...j[b]);
    const d = B.clone().sub(A);
    const L = Math.max(0.01, d.length());
    if (Math.abs(p.len - L) > 1e-3) {
      p.mesh.geometry.dispose();
      p.mesh.geometry = new CapsuleGeometry(p.r, L, 4, 10);
      p.len = L;
    }
    p.mesh.position.copy(A).add(B).multiplyScalar(0.5);
    p.mesh.quaternion.setFromUnitVectors(UP, d.normalize());
  }
  f.head.position.set(...j.head);
  f.hair.position.set(j.head[0], j.head[1] + 0.012, j.head[2] - 0.01);
  f.shoes[0]!.position.set(j.footL[0], j.footL[1] - 0.03, j.footL[2] + 0.05);
  f.shoes[1]!.position.set(j.footR[0], j.footR[1] - 0.03, j.footR[2] + 0.05);
  if (f.gloves) {
    f.gloves[0]!.position.set(...j.haL);
    f.gloves[1]!.position.set(...j.haR);
  }
}

export function basePose(): Joints {
  return {
    pelvis: [0, 0.95, 0],
    chest: [0, 1.33, 0.01],
    hipL: [0.11, 0.92, 0],
    hipR: [-0.11, 0.92, 0],
    kneeL: [0.13, 0.5, 0.03],
    kneeR: [-0.13, 0.5, 0.03],
    footL: [0.14, 0.07, 0],
    footR: [-0.14, 0.07, 0],
    shL: [0.2, 1.44, 0],
    shR: [-0.2, 1.44, 0],
    elL: [0.24, 1.18, 0.04],
    elR: [-0.24, 1.18, 0.04],
    haL: [0.22, 0.94, 0.1],
    haR: [-0.22, 0.94, 0.1],
    head: [0, 1.66, 0.01],
  };
}

/** A wall man: arms crossed low in front; `jump` (0…1) tucks the knees. */
export function wallPose(jump = 0): Joints {
  const j = basePose();
  j.elL = [0.16, 1.12, 0.16];
  j.elR = [-0.16, 1.12, 0.16];
  j.haL = [0.04, 0.9, 0.2];
  j.haR = [-0.04, 0.92, 0.2];
  if (jump > 0) {
    j.kneeL = [0.12, 0.5 + 0.08 * jump, 0.03 + 0.13 * jump];
    j.kneeR = [-0.12, 0.5 + 0.08 * jump, 0.03 + 0.13 * jump];
    j.footL = [0.13, 0.07 + 0.13 * jump, -0.06 * jump];
    j.footR = [-0.13, 0.07 + 0.13 * jump, -0.06 * jump];
  }
  return j;
}

/** A runner mid-stride (`phase` in radians). */
export function runPose(phase: number): Joints {
  const j = basePose();
  const s = Math.sin(phase);
  j.chest = [0, 1.3, 0.12];
  j.head = [0, 1.62, 0.18];
  j.kneeL = [0.12, 0.55, 0.2 * s + 0.08];
  j.footL = [0.13, 0.12 + Math.max(0, -s) * 0.18, 0.32 * s - 0.08];
  j.kneeR = [-0.12, 0.55, -0.2 * s + 0.08];
  j.footR = [-0.13, 0.12 + Math.max(0, s) * 0.18, -0.32 * s - 0.08];
  j.elL = [0.26, 1.2, -0.2 * s];
  j.haL = [0.24, 1.08, -0.05 * s + 0.12];
  j.elR = [-0.26, 1.2, 0.2 * s];
  j.haR = [-0.24, 1.08, 0.05 * s + 0.12];
  return j;
}

/** A kit of materials: shirt, shorts, socks, skin, hair, boots (and gloves). */
export function kit(shirt: string, shorts: string, sock: string, hair = "#1A120C", glove: string | null = null): Kit { // design-lint-ignore: 3D game art (hair)
  return {
    shirt: std(shirt, 0.6),
    shorts: std(shorts, 0.65),
    sock: std(sock, 0.6),
    skin: std("#C48A64", 0.6), // design-lint-ignore: 3D game art (skin)
    hair: std(hair, 0.8),
    shoe: std("#0E1016", 0.4), // design-lint-ignore: 3D game art (boots)
    ...(glove ? { glove: std(glove, 0.6) } : {}),
  };
}
