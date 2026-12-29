/**
 * Top Bins' footballers (looks build, December 2026; display only): the rigged bodies of freekick.glb in a team's
 * colours. One outfield body serves the kicker and the whole wall, one more the keeper; each man has his own head.
 */
import { Group, MeshStandardMaterial, SRGBColorSpace, TextureLoader, type CanvasTexture, type Skeleton, type Texture } from "three";
import type { PropSet } from "../loader";
import { Rig, rigMesh, rigPaint, rigSkeleton, type Pose, type RigData } from "./athleteRig";
import { FREEKICK_3D_FACES, FREEKICK_3D_KIT, FREEKICK_3D_RIG } from "./freekick3d.data";
import { canvasTex } from "./nightKit";

export interface Strip {
  shirt: string;
  stripe: string;
  trim: string;
  shorts: string;
  socks: string;
  shoe: string;
  glove?: string;
  bolt?: string;
  num?: string;
  /** Where the sleeve ends (m from the middle), for its cuff. */
  sleeve?: number;
}
export const RED: Strip = { shirt: "#c4122b", stripe: "#ad0d24", trim: "#ffffff", shorts: "#f2f4f8", socks: "#c4122b", shoe: "#12151f" }; // design-lint-ignore: 3D game art (kits)
export const KEEP: Strip = { shirt: "#b9ee1e", stripe: "#a9de12", trim: "#141b2c", shorts: "#141b2c", socks: "#b9ee1e", shoe: "#f4f6fa", glove: "#f3f6fb", sleeve: 0.6 }; // design-lint-ignore: 3D game art (kits)
export const NAVY: Strip = { shirt: "#14286a", stripe: "#112258", trim: "#e3b04b", shorts: "#14286a", socks: "#14286a", shoe: "#f3f5fa", bolt: "#ecb947" }; // design-lint-ignore: 3D game art (kits)
/** Skin and hair, by look (players.py's LOOKS). */
const LOOKS = [
  ["#D9A584", "#2A1A10"], ["#7A4B32", "#0E0908"], ["#CF9873", "#5A3A1C"], ["#5E3825", "#0B0706"], ["#D2A077", "#120C09"], ["#E0AF90", "#8A5A28"], // design-lint-ignore: 3D game art (skin and hair)
] as const;
const FIXED: Readonly<Record<string, string>> = { sole: "#E8E8E8", eye: "#DAD5CF", iris: "#2B1A10" }; // design-lint-ignore: 3D game art (soles and eyes)

/** The shirt's painted atlas: the front on the left half, the back on the right (x −0.62…0.62 m, y 0.78…1.62 m). */
function shirtTex(k: Strip): CanvasTexture {
  const W = 1024, H = 352;
  const S = W / 2 / 1.24;
  const X = (x: number, back: boolean) => ((x + 0.62) / 1.24) * (W / 2) + (back ? W / 2 : 0);
  const Y = (y: number) => (1 - (y - 0.78) / 0.84) * H;
  const t = canvasTex(W, H, (g) => {
    g.fillStyle = k.shirt;
    g.fillRect(0, 0, W, H);
    for (const back of [false, true]) {
      g.fillStyle = k.stripe;
      for (let x = -0.6; x < 0.6; x += 0.1) g.fillRect(X(x, back), 0, 0.05 * S, H);
      g.fillStyle = k.trim;
      const e = k.sleeve ?? 0.375;
      for (const s of [-1, 1]) g.fillRect(X(s * e, back) - (s < 0 ? 0.02 * S : 0), Y(1.6), 0.02 * S, H);
    }
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (k.bolt) {
      const h = 0.21 * S, x = X(0, false), y = Y(1.33);
      g.fillStyle = k.bolt;
      g.beginPath();
      for (const [a, b] of [[0.18, -0.5], [-0.3, 0.06], [-0.02, 0.06], [-0.2, 0.5], [0.32, -0.12], [0.05, -0.12], [0.3, -0.5]] as const) g.lineTo(x + a * h, y + b * h);
      g.closePath();
      g.fill();
    }
    if (k.num) {
      g.fillStyle = k.trim;
      g.font = `800 ${0.27 * S}px Archivo, system-ui, sans-serif`;
      g.fillText(k.num, X(0, true), Y(1.23));
      if (!k.bolt) {
        g.font = `800 ${0.1 * S}px Archivo, system-ui, sans-serif`;
        g.fillText(k.num, X(0.085, false), Y(1.33));
      }
    }
  });
  t.flipY = false;
  return t;
}

const faces = new Map<number, Promise<Texture>>();
function face(look: number): Promise<Texture> {
  let p = faces.get(look);
  if (!p) {
    p = new TextureLoader().loadAsync(FREEKICK_3D_FACES[look]!).then((t) => {
      t.flipY = false;
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    });
    p.catch(() => faces.delete(look));
    faces.set(look, p);
  }
  return p;
}
export const loadFaces = (): Promise<Texture[]> => Promise.all(FREEKICK_3D_FACES.map((_, i) => face(i)));

const RIGS = { out: new Rig(FREEKICK_3D_RIG.out as unknown as RigData), keep: new Rig(FREEKICK_3D_RIG.keep as unknown as RigData) };

export class Footballer {
  readonly g = new Group();
  readonly rig: Rig;
  private readonly sk: Skeleton;
  constructor(props: PropSet, faceTex: readonly Texture[], look: number, k: Strip, keeper: boolean, shadows: boolean) {
    const body = keeper ? "keep" : "out";
    this.rig = RIGS[body];
    this.sk = rigSkeleton();
    const [skin, hair] = LOOKS[look]!;
    const colours: Readonly<Record<string, string | undefined>> = { ...FIXED, skin, hair, band: k.trim, shorts: k.shorts, sock: k.socks, shoe: k.shoe, glove: k.glove };
    const part = (name: string, textured: Texture | null, rough: number, env = 1): void => {
      const p = props.get(name);
      if (!p) throw new Error(`freekick.glb: no ${name}`);
      const g = rigPaint(p.geometry, (i) => (textured ? null : (colours[FREEKICK_3D_KIT[i]!] ?? null)));
      const m = new MeshStandardMaterial({ vertexColors: true, roughness: rough, map: textured, envMapIntensity: env });
      this.g.add(rigMesh(g, m, this.sk, shadows));
    };
    part(`${body}_shirt`, shirtTex(k), 0.72);
    part(`${body}_kit`, null, 0.62, 0.9);
    part(`head${look}_skin`, faceTex[look]!, 0.52, 0.9);
    part(`head${look}_kit`, null, 0.5);
  }
  pose(p: Pose): ReturnType<Rig["solve"]> {
    return this.rig.apply(p, this.sk);
  }
  put(x: number, y: number, z: number, yaw: number, scale = 1): void {
    this.g.visible = true;
    this.g.position.set(x, y, z);
    this.g.rotation.y = yaw;
    this.g.scale.setScalar(scale);
  }
  dispose(): void {
    this.sk.dispose();
  }
}
