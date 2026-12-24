/**
 * The game skins in the 3D views that already have approved 2D art (24 Dec 2026, the cosmetics audit; display only).
 * Each one here is that same art, or that skin's own colours, put on the piece the view already draws: no new art, no
 * new shape, so a skinned piece keeps the default's place, size and turn, and the bounds rule holds as it did. The skins
 * modelled afresh for 3D (Watermelon, Disco, Retro Leather, Comet, Pixel Pool, Glacier, Racing Stripes) are the shop art
 * build's (skins3d.ts there) and are left alone here.
 *
 * No sim, grader or input reads any of it. The 2D art is asked for when a player who has it on opens the view, and the
 * default piece shows until it has arrived.
 */
import {
  BufferAttribute,
  type BufferGeometry,
  CanvasTexture,
  Color,
  type Material,
  type Mesh,
  MeshLambertMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Object3D,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
} from "three";
import { type BallArt, paintBallArt } from "@/lib/arcade/skins/ballArt";
import { curlStoneSkin } from "@/lib/arcade/skins/curling.skins";
import type { GameLook } from "@/lib/arcade/skins/look";
import { type PoolBallKind, poolBallKind, poolNeonColour } from "@/lib/arcade/skins/pool.skins";
import { sceneImage } from "@/lib/arcade/skins/sceneImages";
import type { Owned } from "./sportsLiveKit";

/* design-lint-disable: 3D game art (the skins' own colours, as their 2D painters have them) */

const canvasOf = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
};
const textureOf = (c: HTMLCanvasElement): CanvasTexture => {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

/**
 * A lit edge: the piece's outline glows in a colour, painted on its own surface (so nothing grows past it). `dims`: it
 * goes down with the material's own colour (a pool ball left at a loss).
 */
function litEdge<M extends Material>(m: M, colour: string, from: number, gain: number, dims = false): M {
  const c = { value: new Color(colour) };
  const shape = { value: [from, gain] };
  m.onBeforeCompile = (shader) => {
    shader.uniforms["uEdge"] = c;
    shader.uniforms["uEdgeShape"] = shape;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uEdge;\nuniform vec2 uEdgeShape;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat edgeAt = 1.0 - abs(dot(normalize(vViewPosition), normal));\ntotalEmissiveRadiance += uEdge * uEdgeShape.y * smoothstep(uEdgeShape.x, uEdgeShape.x + 0.16, edgeAt)" + (dims ? " * max(diffuse.r, max(diffuse.g, diffuse.b))" : "") + ";");
  };
  m.customProgramCacheKey = () => `litEdge:${dims}`;
  return m;
}

/* ------------------------------------------------------------------ The golf ball and the football */

/** The balls whose art is light from inside (it never turns in 2D either): the picture itself faces the camera. */
const FACING: Readonly<Record<string, { art: BallArt; image: string }>> = {
  "game-skin.crazy-golf.neon-glow": { art: "neon-glow", image: "game-skin.crazy-golf.neon-glow" },
  "game-skin.crazy-golf.plasma": { art: "plasma", image: "game-skin.crazy-golf.plasma" },
};
/** The football whose panels are rendered evenly lit, so they turn with the ball: laid on the sphere, front and back. */
const TURNING: Readonly<Record<string, string>> = { "game-skin.top-bins.neon-football": "game-skin.top-bins.neon-football" };

/**
 * A ball mesh wearing the player's skin. `radius` is the mesh's own geometry radius: the art is drawn into exactly that
 * circle, and follows the mesh's scale and place.
 */
export class WornBall {
  private id: string | null = null;
  private on: { id: string; stop(): void } | null = null;

  constructor(
    private readonly ball: Mesh,
    private readonly radius: number,
    private readonly soft: boolean,
  ) {}

  /** Puts a skin on, or takes it off (null, or one this file has no art for). Asked every frame; cheap when nothing changed. */
  wear(skin: string | null): void {
    this.id = skin && (FACING[skin] || TURNING[skin]) ? skin : null;
    if (this.on && this.on.id !== this.id) {
      this.on.stop();
      this.on = null;
    }
    if (this.id && !this.on) this.put(this.id);
  }

  private put(id: string): void {
    const face = FACING[id];
    if (face) {
      if (!sceneImage(face.image)) return;
      const [c, g] = canvasOf(256, 256);
      if (!g) return;
      paintBallArt(g, face.art, 128, 128, 128);
      const map = textureOf(c);
      const mat = new SpriteMaterial({ map, transparent: true, alphaTest: 0.5, toneMapped: false });
      const sprite = new Sprite(mat);
      sprite.scale.setScalar(this.radius * 2);
      this.ball.add(sprite);
      // The ball itself stays, unseen: it still casts its shadow and turns.
      const was = this.ball.material as Material;
      const { colorWrite, depthWrite } = was;
      was.colorWrite = was.depthWrite = false;
      this.on = {
        id,
        stop: () => {
          this.ball.remove(sprite);
          mat.dispose();
          map.dispose();
          Object.assign(was, { colorWrite, depthWrite });
        },
      };
      return;
    }
    const image = sceneImage(TURNING[id]!);
    if (!image) return;
    const [c, g] = canvasOf(256, 256);
    if (!g) return;
    g.drawImage(image, 0, 0, 256, 256);
    const map = textureOf(c);
    const was = { geometry: this.ball.geometry, material: this.ball.material };
    const geo = facedSphere(this.radius);
    const glow = { map, emissive: new Color("#FFFFFF"), emissiveMap: map, emissiveIntensity: 0.55 };
    const mat = this.soft ? new MeshLambertMaterial(glow) : new MeshPhysicalMaterial({ ...glow, roughness: 0.35, clearcoat: 0.6 });
    this.ball.geometry = geo;
    this.ball.material = mat;
    this.on = {
      id,
      stop: () => {
        Object.assign(this.ball, was);
        geo.dispose();
        mat.dispose();
        map.dispose();
      },
    };
  }

  dispose(): void {
    this.on?.stop();
    this.on = null;
  }
}

/** A sphere with the picture of a ball on it, seen from the front and from the back alike (its rim just inside the disc). */
function facedSphere(radius: number): BufferGeometry {
  const geo = new SphereGeometry(radius, 48, 32);
  const pos = geo.attributes["position"] as BufferAttribute;
  const uv = geo.attributes["uv"] as BufferAttribute;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + (pos.getX(i) / radius) * 0.485, 0.5 + (pos.getY(i) / radius) * 0.485);
  return geo;
}

/* ------------------------------------------------------------------ Cue Ball's sets */

const CUE = 0;
const BLACK = 8;

/** The painter a 3D pool ball takes under a look, or null for the game's own ball. The Neon Table's balls belong to its table. */
export function wornPoolKind(look: GameLook, id: number): PoolBallKind | null {
  const kind = look.skin ? poolBallKind({ skin: look.skin, world: null }, id) : null;
  return kind === "pixel" ? null : kind;
}

/**
 * The set's ball on the 3D ball's own layout (512 × 256 round the sphere, the number on both sides): Galaxy's nebula and
 * gold 8, or the neon set's dark ball with its number and band in the ball's own neon.
 */
export function wornPoolTexture(kind: PoolBallKind, n: number): CanvasTexture {
  const [c, g] = canvasOf(512, 256);
  const t = textureOf(c);
  if (!g) return t;
  const [w, h] = [512, 256];
  const stripe = n > BLACK;
  const galaxy = kind === "galaxy";
  const neon = galaxy ? "" : poolNeonColour(kind, n, false);
  if (galaxy && n !== CUE) {
    // The nebula, brightest round the number.
    g.fillStyle = n === BLACK ? "#07060F" : "#5A1560";
    g.fillRect(0, 0, w, h);
    for (const u of [0.25, 0.75]) {
      const r = g.createRadialGradient(u * w, h / 2, 0, u * w, h / 2, w * 0.27);
      r.addColorStop(0, n === BLACK ? "#2A2440" : "#FF8FD6");
      r.addColorStop(0.55, n === BLACK ? "#07060F" : "#9D2B9A");
      r.addColorStop(1, n === BLACK ? "#07060F" : "#5A1560");
      g.fillStyle = r;
      g.fillRect((u - 0.25) * w, 0, w / 2, h);
    }
    g.fillStyle = "#FFFFFF";
    for (let i = 0; i < 26; i++) {
      g.beginPath();
      g.arc((i * 197 + n * 61) % w, 28 + ((i * 83 + n * 29) % (h - 56)), 1.6 + (i % 3) * 0.7, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    g.fillStyle = galaxy ? "#E8E4FF" : "#0A0820";
    g.fillRect(0, 0, w, h);
  }
  if (n === CUE) {
    // The cue ball's marks, as the default's: its turn shows whichever way it lies.
    g.fillStyle = galaxy ? "#9D8FD0" : neon;
    for (const u of [0, 0.25, 0.5, 0.75, 1]) {
      g.beginPath();
      g.arc(u * w, h / 2, 8, 0, Math.PI * 2);
      g.fill();
    }
    return t;
  }
  if (stripe) {
    g.fillStyle = galaxy ? "#FFFFFF" : neon;
    g.fillRect(0, h * 0.27, w, h * 0.46);
  }
  g.font = "900 58px Archivo, system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (const u of [0.25, 0.75]) {
    if (galaxy && !stripe) {
      g.fillStyle = n === BLACK ? "#F2C14E" : "#FFFFFF";
      g.beginPath();
      g.ellipse(u * w, h / 2, 40, 50, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = galaxy ? "#06080F" : stripe ? "#0A0820" : neon;
    g.fillText(String(n), u * w, h / 2 + 3);
  }
  return t;
}

/** The set's rim on a ball's material: each neon ball's own neon, Galaxy's gold 8. */
export function wornPoolRim(mat: Material, kind: PoolBallKind, n: number): void {
  if (kind === "galaxy") {
    if (n === BLACK) litEdge(mat, "#F2C14E", 0.62, 0.9, true);
    return;
  }
  litEdge(mat, poolNeonColour(kind, n, false), 0.55, 1, true);
}

/* ------------------------------------------------------------------ Apex's paints */

/** Molten Gold's and Neon paint's colours on the car (racing.skins.ts carPaintBody and carPaintMarks). */
const PAINTS: Readonly<Record<string, { body: string; metal: number; rough: number; sky: number; light: number; trim: string; trimLight: string | null; edge: string | null }>> = {
  "game-skin.apex.molten-gold": { body: "#F2C14E", metal: 0.7, rough: 0.22, sky: 1, light: 0.22, trim: "#FFF3C4", trimLight: null, edge: null },
  "game-skin.apex.neon-paint": { body: "#0A0820", metal: 0, rough: 0.35, sky: 0.25, light: 1, trim: "#22E4FF", trimLight: "#22E4FF", edge: "#FF3DCB" },
};

/**
 * The player's paint on their own car: the same car, its two painted materials in the skin's colours. Returns what takes
 * it off again, or null for a skin with no paint here (nothing is touched).
 */
export function wearCarPaint(car: Object3D, paint: Material, trim: Material, skin: string | null): (() => void) | null {
  const p = skin ? PAINTS[skin] : undefined;
  if (!p) return null;
  const made = new Map<Material, Material>();
  const undo: (() => void)[] = [];
  const dress = (from: Material, isTrim: boolean): Material => {
    let m = made.get(from);
    if (m) return m;
    const lit = from as MeshStandardMaterial;
    const copy = from.clone() as MeshStandardMaterial;
    copy.color.set(isTrim ? p.trim : p.body);
    if (isTrim && p.trimLight) {
      copy.emissive = new Color(p.trimLight);
      copy.emissiveIntensity = 0.8;
    }
    if (!isTrim) {
      // A little of its own colour in any light, so the sunset doesn't turn it into another paint.
      copy.emissive = new Color(p.body);
      copy.emissiveIntensity = p.light;
      if (lit.metalness !== undefined) Object.assign(copy, { metalness: p.metal, roughness: p.rough, envMapIntensity: p.sky });
    }
    if (!isTrim && p.edge) litEdge(copy, p.edge, 0.6, 0.8);
    m = copy;
    made.set(from, m);
    return m;
  };
  car.traverse((o) => {
    const mesh = o as Mesh;
    const mat = mesh.isMesh ? (mesh.material as Material) : null;
    if (!mat || Array.isArray(mat)) return;
    // On a plain renderer each material was swapped for its lite copy, which remembers the one it stands for.
    const of = (m: Material) => mat === m || mat.userData["liteOf"] === m.uuid;
    if (!of(paint) && !of(trim)) return;
    mesh.material = dress(mat, of(trim));
    undo.push(() => {
      mesh.material = mat;
    });
  });
  return () => {
    for (const f of undo) f();
    for (const m of made.values()) m.dispose();
  };
}

/* ------------------------------------------------------------------ Curl Champ's stones */

/** The approved tops (public/cosmetics/redrawn), and how brightly each one's inlay is lit. */
const STONES: Readonly<Record<string, { image: string; glow: number }>> = {
  "game-skin.curl-champ.aurora": { image: "stone.aurora", glow: 0.12 },
  "game-skin.curl-champ.neon-stones": { image: "stone.neon-stones", glow: 0.35 },
};

/** The top of the handle's flat base in the stone prop (its radius is 1). */
const STONE_PLATE = 0.9;

export const wornStoneReady = (skin: string | null): boolean => {
  const s = skin ? STONES[skin] : undefined;
  return !!s && !!sceneImage(s.image);
};

/**
 * The player's own stones: the game's stone to the vertex, its granite wearing the skin's polished top (seen from
 * above, running on down the side), the band and handle in the skin's colours. The handle's flat base is part of the top,
 * as in the art: Aurora's light lies there.
 */
export function wornStone(skin: string, geometry: BufferGeometry, capGeometry: BufferGeometry, materials: readonly Material[], soft: boolean, owned: Owned): { geometry: BufferGeometry; cap: BufferGeometry; body: Material[]; handle: Material } {
  const s = STONES[skin]!;
  const k = curlStoneSkin({ skin, world: null }, true)!;
  // Seen from above; past `flat` up, the picture's corner, which holds the handle's colour.
  const above = (from: BufferGeometry, flat: number): BufferGeometry => {
    const geo = from.clone();
    const pos = geo.attributes["position"] as BufferAttribute;
    let r = 0;
    for (let i = 0; i < pos.count; i++) r = Math.max(r, Math.hypot(pos.getX(i), pos.getZ(i)));
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const up = pos.getY(i) > flat;
      uv[i * 2] = up ? 0.02 : 0.5 + (pos.getX(i) / r) * 0.49;
      uv[i * 2 + 1] = up ? 0.02 : 0.5 - (pos.getZ(i) / r) * 0.49;
    }
    geo.setAttribute("uv", new BufferAttribute(uv, 2));
    return geo;
  };
  const geo = above(geometry, Infinity);
  const cap = above(capGeometry, STONE_PLATE);
  const [c, g] = canvasOf(256, 256);
  const image = sceneImage(s.image);
  if (g) {
    g.fillStyle = k.top;
    g.fillRect(0, 0, 256, 256);
    if (image) g.drawImage(image, 0, 0, 256, 256);
    g.fillStyle = k.handle;
    g.fillRect(0, 236, 20, 20);
  }
  const map = textureOf(c);
  const made = (o: { color?: Color; map?: CanvasTexture; emissive?: Color; emissiveMap?: CanvasTexture; emissiveIntensity?: number }, rough: number): Material => (soft ? new MeshLambertMaterial(o) : new MeshPhysicalMaterial({ ...o, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.04 }));
  const top = made({ map, emissive: new Color("#FFFFFF"), emissiveMap: map, emissiveIntensity: s.glow }, 0.2);
  const band = made({ color: new Color(k.side) }, 0.3);
  const steel = made({ color: new Color(k.handle) }, 0.15);
  const handle = made({ map, emissive: new Color("#FFFFFF"), emissiveMap: map, emissiveIntensity: s.glow }, 0.35);
  owned.push(geo, cap, map, top, band, steel, handle);
  return { geometry: geo, cap, body: materials.map((m) => (m.name === "gran" ? top : m.name === "band" ? band : steel)), handle };
}
/* design-lint-enable */
