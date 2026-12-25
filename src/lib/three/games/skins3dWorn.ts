/**
 * The game skins in the 3D views that already have approved 2D art (24 Dec 2026, the cosmetics audit; display only).
 * Each one here is that same art, or that skin's own colours, put on the piece the view already draws: no new art, no
 * new shape, so a skinned piece keeps the default's place, size and turn, and the bounds rule holds as it did. The skins
 * modelled afresh for 3D (Watermelon, Disco, Retro Leather, Comet, Cue Ball's sets, Glacier, Apex's three paints) are the
 * shop art build's (skins3d.ts) and are left alone here.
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
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
} from "three";
import { type BallArt, paintBallArt } from "@/lib/arcade/skins/ballArt";
import { curlStoneSkin } from "@/lib/arcade/skins/curling.skins";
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
