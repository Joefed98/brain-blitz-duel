/**
 * Ball Tracker's board in 3D (btRev 11, comebacks build 2, 18 Dec 2026; display only). A puzzle has no sim: this view
 * draws only what the DOM board says (ballTrackBoard.ts's layout and pose) on a canvas under the DOM paddle buttons,
 * tags and finish words, which take every touch. The signed gallery's scene (docs/mockups/retired-return-dec-2026/
 * balltrack, source/games/balltrack.js) ported onto the engine's host, lighting and projection: walnut board in a brass
 * frame, twin brass rails on sleepers over a dark channel, navy enamel paddles with a lit cream arrow on brass bezels,
 * arched link rods, glass marbles with a coloured core, deep glass cups on a walnut shelf.
 *
 * Frames: the board box's CSS px (x right, y down) are the scene's ground plane, CSS (x, y) → scene (x, 0, y), and the
 * scene's +y comes out of the screen towards the camera (projection.ts topDownPose, drawn 1:1 with no lean, so every
 * paddle sits exactly under its DOM button). The gallery's heights above the board (its z, in board units) are × s.
 */
import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";

import type { BtlBoard } from "@/lib/duel/ballTrackLogic";
import type { BallTrack3dModule, BallTrack3dView } from "../ballTrackGate";
import { BT_HALF, cubicAt, type BtBoardLayout, type BtBoardPose, type Cubic, type Pt } from "../ballTrackBoard";
import { createHost, type ThreeHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import { cameraMatrices, topDownPose } from "../projection";

/** The board's own colours (game art, DESIGN.md section 9; the 2D board's BT_ART, never page chrome). */
const ART = {
  walnut: "#5C331B", // design-lint-ignore: 3D game art (the walnut board)
  grainDark: "#2A1206", // design-lint-ignore: 3D game art (grain)
  grainLight: "#80492A", // design-lint-ignore: 3D game art (grain)
  brass: "#DCAB50", // design-lint-ignore: 3D game art (rails, bezels, hubs)
  brassDark: "#9C7029", // design-lint-ignore: 3D game art (sleepers, frame)
  bed: "#1A0B05", // design-lint-ignore: 3D game art (the rails' dark channel)
  navy: "#16296A", // design-lint-ignore: 3D game art (the enamel paddles: a saturated navy that holds its hue under the top-down lamp)
  plate: "#0B1020", // design-lint-ignore: 3D game art (the paddles' plates)
  arrow: "#FFF3D2", // design-lint-ignore: 3D game art (the lit arrow)
  arrowGlow: "#FFC84A", // design-lint-ignore: 3D game art (the arrow's and outlets' warm glow)
  shelf: "#6A3A1E", // design-lint-ignore: 3D game art (the walnut shelf)
  teal: "#2ED3B7", // design-lint-ignore: 3D game art (changed and flipped paddles)
  clear: "#140A05", // design-lint-ignore: 3D game art (behind the board)
} as const;
const CUPS = [
  "#FF4A5A", // design-lint-ignore: 3D game art (red)
  "#3D8BFF", // design-lint-ignore: 3D game art (blue)
  "#2FD27A", // design-lint-ignore: 3D game art (green)
  "#FFC93A", // design-lint-ignore: 3D game art (gold)
] as const;

/** Heights above the board (board units, the gallery's): the track plane, the cups' axis, the link rods. */
const Z = 0.16;
const CUP_Z = 0.46;
const ROD_Z = 0.32;
const LEVER_RAD = (35.5 * Math.PI) / 180;
/** The finish's dim at its fullest (the 2D board's overlay). */
const DIM_EXPOSURE = 0.55;
const GLASS_WHITE = new Color("#FFFFFF"); // design-lint-ignore: 3D game art (glass tint toward white)

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The gallery's walnut: planks with fine grain, three seams, a pegboard of holes and a soft vignette. */
function walnutTexture(w: number, h: number): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const W = 512;
  const H = Math.max(64, Math.round((W * h) / Math.max(1, w)));
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  if (!g) return null;
  g.fillStyle = ART.walnut;
  g.fillRect(0, 0, W, H);
  const r = rng(9);
  for (let i = 0; i < 220; i++) {
    const x = r() * W;
    g.strokeStyle = r() < 0.5 ? ART.grainDark : ART.grainLight;
    g.globalAlpha = 0.06 + r() * 0.16;
    g.lineWidth = 0.4 + r() * 1.2;
    g.beginPath();
    for (let y = 0; y <= H; y += 10) {
      const xx = x + Math.sin(y * 0.016 + i) * 2 + Math.sin(y * 0.1 + i * 2) * 0.6;
      if (y === 0) g.moveTo(xx, y);
      else g.lineTo(xx, y);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  for (let k = 1; k < 4; k++) {
    g.fillStyle = "rgb(15 5 2 / 0.55)"; // design-lint-ignore: 3D game art (plank seams)
    g.fillRect((W * k) / 4 - 1, 0, 2, H);
  }
  const step = W / 16;
  for (let y = step / 2; y < H; y += step)
    for (let x = step / 2; x < W; x += step) {
      g.fillStyle = "rgb(10 4 2 / 0.6)"; // design-lint-ignore: 3D game art (peg holes)
      g.beginPath();
      g.arc(x, y, 2, 0, Math.PI * 2);
      g.fill();
    }
  const vg = g.createRadialGradient(W / 2, H * 0.45, W * 0.2, W / 2, H / 2, Math.max(W, H) * 0.75);
  vg.addColorStop(0, "rgb(0 0 0 / 0)"); // design-lint-ignore: 3D game art (vignette)
  vg.addColorStop(1, "rgb(0 0 0 / 0.45)"); // design-lint-ignore: 3D game art (vignette)
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/** A soft round glow (white in the middle, clear at the edge), tinted by its material: the gallery's glow sprites. */
function glowTexture(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  if (!g) return null;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgb(255 255 255 / 0.9)"); // design-lint-ignore: 3D game art (glow)
  grad.addColorStop(0.45, "rgb(255 255 255 / 0.35)"); // design-lint-ignore: 3D game art (glow)
  grad.addColorStop(1, "rgb(255 255 255 / 0)"); // design-lint-ignore: 3D game art (glow)
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/** The paddle's outline in board units (the gallery's paddleShape, pointing down). */
function paddleShape(): Shape {
  const s = new Shape();
  s.moveTo(-0.17, 0.04);
  s.quadraticCurveTo(-0.17, 0.18, 0, 0.18);
  s.quadraticCurveTo(0.17, 0.18, 0.17, 0.04);
  s.lineTo(0.105, -0.47);
  s.quadraticCurveTo(0, -0.6, -0.105, -0.47);
  s.closePath();
  return s;
}
function arrowShape(): Shape {
  const s = new Shape();
  s.moveTo(-0.032, 0.03);
  s.lineTo(0.032, 0.03);
  s.lineTo(0.032, -0.2);
  s.lineTo(0.09, -0.2);
  s.lineTo(0, -0.42);
  s.lineTo(-0.09, -0.2);
  s.lineTo(-0.032, -0.2);
  s.closePath();
  return s;
}

const std = (colour: string, rough: number, metal: number, extra: Partial<ConstructorParameters<typeof MeshStandardMaterial>[0]> = {}) =>
  new MeshStandardMaterial({ color: new Color(colour), roughness: rough, metalness: metal, ...extra });

interface PaddleParts {
  lever: Group;
  ring: Mesh;
  glow: Mesh;
  outGlow: [Mesh, Mesh];
}

class BallTrack3d implements BallTrack3dView {
  private readonly content = new Group();
  private paddles: PaddleParts[] = [];
  private cupGlow: Mesh[] = [];
  private marbles: Group[] = [];
  private marbleGeo: SphereGeometry | null = null;
  private vaneGeo: SphereGeometry | null = null;
  private key = "";
  private undoLights: (() => void) | null = null;

  constructor(private readonly host: ThreeHost) {
    host.renderer.setClearColor(new Color(ART.clear), 1);
    host.scene.add(this.content);
  }

  private build(board: BtlBoard, l: BtBoardLayout): void {
    this.clear();
    const s = l.s;
    const shadows = !this.host.software;
    const cast = <T extends Object3D>(o: T): T => {
      o.castShadow = shadows;
      o.receiveShadow = shadows;
      return o;
    };
    const brass = std(ART.brass, 0.24, 1);
    const brassDark = std(ART.brassDark, 0.34, 1);
    const bed = std(ART.bed, 0.85, 0);
    // Enamel: the clearcoat's reflection is held down, since the camera looks straight down into the room environment's
    // bright ceiling (the gallery's camera leaned 11°, its environment darker); the navy reads as navy.
    const navy = new MeshPhysicalMaterial({ color: new Color(ART.navy), roughness: 0.32, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.15 });
    const plateM = new MeshPhysicalMaterial({ color: new Color(ART.plate), roughness: 0.35, clearcoat: 0.4, envMapIntensity: 0.2 });
    const arrowM = std(ART.arrow, 0.4, 0, { emissive: new Color(ART.arrowGlow), emissiveIntensity: 0.9 });
    const shelfM = new MeshPhysicalMaterial({ color: new Color(ART.shelf), roughness: 0.45, clearcoat: 0.6 });

    // The walnut board and its brass frame (four slabs round the inner panel).
    const wood = new MeshStandardMaterial({ color: new Color("#FFFFFF"), map: walnutTexture(l.inner.w, l.inner.h), roughness: 0.7, metalness: 0 }); // design-lint-ignore: 3D game art (white under the walnut texture)
    const panel = new Mesh(new PlaneGeometry(l.inner.w, l.inner.h), wood);
    panel.rotation.x = -Math.PI / 2;
    panel.position.set(l.inner.x + l.inner.w / 2, 0, l.inner.y + l.inner.h / 2);
    this.content.add(cast(panel));
    const fr = 0.17 * s;
    const slab = (x: number, y: number, w: number, h: number) => {
      const m = new Mesh(new BoxGeometry(w, fr * 0.6, h), brass);
      m.position.set(x + w / 2, fr * 0.3, y + h / 2);
      this.content.add(cast(m));
    };
    const f = l.frame;
    slab(f.x, f.y, f.w, fr);
    slab(f.x, f.y + f.h - fr, f.w, fr);
    slab(f.x, f.y + fr, fr, f.h - 2 * fr);
    slab(f.x + f.w - fr, f.y + fr, fr, f.h - 2 * fr);

    // Rails: twin brass tubes on sleepers over a dark channel (the bridge rail on Expert stands proud on two posts).
    for (const r of l.rails) {
      const lift = r.key === l.bridge ? 0.2 : 0;
      this.addTrack(r.curve, (Z + lift) * s, s, brass, brassDark, bed, cast);
      if (lift > 0)
        for (const u of [0.25, 0.75]) {
          const p = cubicAt(r.curve, u);
          const post = new Mesh(new CylinderGeometry(0.035 * s, 0.035 * s, (Z + lift) * s, 12), brass);
          post.position.set(p.x, ((Z + lift) * s) / 2, p.y);
          this.content.add(cast(post));
        }
    }
    // The stop at the queue's far end.
    const q = l.rails.find((r) => r.key === "queue");
    if (q) {
      const stop = new Mesh(new BoxGeometry(0.08 * s, 0.2 * s, 0.3 * s), brassDark);
      stop.position.set(q.curve.a.x, Z * s, q.curve.a.y - 0.1 * s);
      this.content.add(cast(stop));
    }

    // Paddles: plate, bezel, a lever (brass back, navy body, lit arrow) round a brass hub, and the teal ring and glow.
    const paddleGeo = new ExtrudeGeometry(paddleShape(), { depth: 0.1, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 3 });
    paddleGeo.rotateX(-Math.PI / 2);
    paddleGeo.scale(s, s, s);
    const arrowGeo = new ExtrudeGeometry(arrowShape(), { depth: 0.015, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 });
    arrowGeo.rotateX(-Math.PI / 2);
    arrowGeo.scale(s, s, s);
    const tealM = new MeshBasicMaterial({ color: new Color(ART.teal), toneMapped: false });
    const soft = glowTexture();
    const glowM = (colour: string, opacity: number) =>
      new MeshBasicMaterial({ color: new Color(colour), map: soft, transparent: true, opacity, depthWrite: false, toneMapped: false, blending: AdditiveBlending });
    const tealGlowM = glowM(ART.teal, 0.8);
    const warmGlowM = glowM(ART.arrowGlow, 0.75);
    this.paddles = l.paddles.map((p: Pt) => {
      const g = new Group();
      g.position.set(p.x, (Z + 0.02) * s, p.y);
      this.content.add(g);
      const plate = new Mesh(new CylinderGeometry(0.33 * s, 0.35 * s, 0.06 * s, 48), plateM);
      plate.position.y = -0.06 * s;
      g.add(cast(plate));
      const bezel = new Mesh(new TorusGeometry(0.34 * s, 0.035 * s, 12, 56), brass);
      bezel.rotation.x = -Math.PI / 2;
      bezel.position.y = -0.03 * s;
      g.add(cast(bezel));
      const lever = new Group();
      lever.position.y = 0.04 * s;
      g.add(lever);
      const back = new Mesh(paddleGeo, brass);
      back.scale.set(1.12, 0.5, 1.08);
      back.position.y = -0.03 * s;
      lever.add(cast(back));
      lever.add(cast(new Mesh(paddleGeo, navy)));
      const arr = new Mesh(arrowGeo, arrowM);
      arr.position.y = 0.13 * s;
      lever.add(arr);
      const hub = new Mesh(new CylinderGeometry(0.1 * s, 0.11 * s, 0.2 * s, 24), brass);
      hub.position.y = 0.12 * s;
      g.add(cast(hub));
      const cap = new Mesh(new SphereGeometry(0.085 * s, 20, 12), brass);
      cap.position.y = 0.22 * s;
      g.add(cap);
      const ring = new Mesh(new TorusGeometry(0.43 * s, 0.04 * s, 10, 56), tealM);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.02 * s;
      ring.visible = false;
      g.add(ring);
      const glow = new Mesh(new PlaneGeometry(1.2 * s, 1.2 * s), tealGlowM);
      glow.rotation.x = -Math.PI / 2;
      glow.position.y = -0.085 * s;
      glow.visible = false;
      g.add(glow);
      const outGlow = [0, 1].map((d): Mesh => {
        const m = new Mesh(new PlaneGeometry(0.62 * s, 0.62 * s), warmGlowM);
        m.rotation.x = -Math.PI / 2;
        m.position.set((d ? 0.38 : -0.38) * s, -0.09 * s, 0.36 * s);
        m.visible = false;
        g.add(m);
        return m;
      }) as unknown as [Mesh, Mesh];
      return { lever, ring, glow, outGlow };
    });

    // Links: an arched brass rod between the hubs.
    for (const c of l.rods) {
      const pts: Vector3[] = [];
      for (let k = 0; k <= 24; k++) {
        const p = cubicAt(c, k / 24);
        pts.push(new Vector3(p.x, (ROD_Z + 0.08 * Math.sin((Math.PI * k) / 24)) * s, p.y));
      }
      this.content.add(cast(new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), 48, 0.045 * s, 10, false), brass)));
    }

    // The shelf the cups stand on, with its brass lip.
    const sh = l.shelf;
    const shelf = new Mesh(new BoxGeometry(sh.w, 0.6 * s, sh.h), shelfM);
    shelf.position.set(sh.x + sh.w / 2, 0.3 * s, sh.y + sh.h / 2);
    this.content.add(cast(shelf));
    const lip = new Mesh(new BoxGeometry(sh.w, 0.05 * s, 0.05 * s), brass);
    lip.position.set(sh.x + sh.w / 2, 0.62 * s, sh.y + 0.03 * s);
    this.content.add(lip);

    // Deep glass cups: an enamel foot and band, tinted glass between, a brass rim (the lathe's axis up the board).
    const profile = [new Vector2(0.34 * s, -0.42 * s), new Vector2(0.37 * s, -0.1 * s), new Vector2(0.41 * s, 0.28 * s)];
    this.cupGlow = l.cups.map((cup, k) => {
      const colour = CUPS[k % CUPS.length]!;
      const solid = new MeshPhysicalMaterial({ color: new Color(colour), roughness: 0.28, clearcoat: 1, side: DoubleSide });
      const glassM = new MeshPhysicalMaterial({ color: new Color(colour), transparent: true, opacity: 0.3, roughness: 0.06, clearcoat: 1, side: DoubleSide, depthWrite: false });
      const g = new Group();
      // Lathe y (the cup's axis) → the board's up (−z on screen); the cup's centre 0.37 units under its rim.
      g.rotation.x = -Math.PI / 2;
      g.position.set(cup.x, CUP_Z * s, cup.rimY + 0.37 * s);
      this.content.add(g);
      const glass = new Mesh(new LatheGeometry(profile, 48), glassM);
      glass.renderOrder = 2;
      g.add(glass);
      const foot = new Mesh(new CylinderGeometry(0.35 * s, 0.37 * s, 0.1 * s, 48), solid);
      foot.position.y = -0.43 * s;
      g.add(cast(foot));
      const band = new Mesh(new CylinderGeometry(0.43 * s, 0.41 * s, 0.12 * s, 48, 1, true), solid);
      band.position.y = 0.3 * s;
      g.add(band);
      const rim = new Mesh(new TorusGeometry(0.43 * s, 0.03 * s, 10, 48), brass);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.37 * s;
      g.add(rim);
      // A soft glow behind the cup (the plane faces the camera: the group turns its z to the board's up).
      const glow = new Mesh(new PlaneGeometry(1.5 * s, 1.5 * s), glowM(colour, 0.7));
      glow.position.z = -0.4 * s;
      glow.visible = false;
      g.add(glow);
      return glow;
    });

    // Glass marbles with a coloured cat's-eye core (made as needed in draw()).
    this.marbleGeo = new SphereGeometry(1, 32, 20);
    this.vaneGeo = new SphereGeometry(0.72, 16, 10);

    if (this.host.software) liteMaterials(this.content);
    this.undoLights?.();
    const half = Math.max(l.width, l.height) * 0.75;
    this.undoLights = applyLighting(this.host.renderer, this.host.scene, "lamp", 1000, shadows ? { centre: [l.width / 2, 0, l.height / 2], half, mapSize: 1024, radius: 3 } : undefined);
    this.host.setCamera(cameraMatrices(topDownPose(l.width, l.height, { fovY: 24 }), l.width, l.height));
  }

  /** Twin brass rails on sleepers over a dark channel along a px cubic, at height `h`. */
  private addTrack(c: Cubic, h: number, s: number, brass: Material, brassDark: Material, bed: Material, cast: <T extends Object3D>(o: T) => T): void {
    let len = 0;
    let prev = cubicAt(c, 0);
    for (let k = 1; k <= 16; k++) {
      const p = cubicAt(c, k / 16);
      len += Math.hypot(p.x - prev.x, p.y - prev.y);
      prev = p;
    }
    const N = Math.max(12, Math.round((len / s) * 22));
    const L: Vector3[] = [];
    const R: Vector3[] = [];
    const C: Vector3[] = [];
    const sleeper = new BoxGeometry((BT_HALF * 2 + 0.1) * s, 0.045 * s, 0.05 * s);
    for (let k = 0; k <= N; k++) {
      const p = cubicAt(c, k / N);
      const a = cubicAt(c, Math.max(0, k / N - 0.01));
      const b = cubicAt(c, Math.min(1, k / N + 0.01));
      let nx = -(b.y - a.y);
      let ny = b.x - a.x;
      const n = Math.hypot(nx, ny) || 1;
      nx /= n;
      ny /= n;
      L.push(new Vector3(p.x + nx * BT_HALF * s, h, p.y + ny * BT_HALF * s));
      R.push(new Vector3(p.x - nx * BT_HALF * s, h, p.y - ny * BT_HALF * s));
      C.push(new Vector3(p.x, h - 0.07 * s, p.y));
      if (k % 5 === 2) {
        const sl = new Mesh(sleeper, brassDark);
        sl.position.set(p.x, h - 0.045 * s, p.y);
        sl.rotation.y = -Math.atan2(ny, nx);
        this.content.add(cast(sl));
      }
    }
    for (const side of [L, R]) this.content.add(cast(new Mesh(new TubeGeometry(new CatmullRomCurve3(side), N * 2, 0.036 * s, 8, false), brass)));
    this.content.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(C), N * 2, (BT_HALF + 0.03) * s, 8, false), bed));
  }

  /** Marble k's mesh (its own glass and core materials, recoloured as it is drawn). */
  private marble(k: number): Group {
    while (this.marbles.length <= k) {
      const m = new Group();
      const glassM = new MeshPhysicalMaterial({ color: new Color(CUPS[0]), transparent: true, opacity: 0.82, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 0.5, depthWrite: false });
      const coreM = std(CUPS[0], 0.3, 0, { emissive: new Color(CUPS[0]), emissiveIntensity: 0.45 });
      m.add(new Mesh(this.marbleGeo!, glassM));
      for (let v = 0; v < 3; v++) {
        const vane = new Mesh(this.vaneGeo!, coreM);
        vane.scale.set(1, 0.2, 1);
        vane.rotation.set((v * Math.PI) / 3, 0.4, 0);
        m.add(vane);
      }
      m.rotation.set(this.marbles.length * 1.7, this.marbles.length * 2.3, 0);
      m.userData["colour"] = -1;
      if (this.host.software) liteMaterials(m);
      this.content.add(m);
      this.marbles.push(m);
    }
    return this.marbles[k]!;
  }

  private clear(): void {
    const geos = new Set<BufferGeometry>();
    const mats = new Set<Material>();
    this.content.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      geos.add(m.geometry);
      for (const x of Array.isArray(m.material) ? m.material : [m.material]) mats.add(x);
    });
    for (const g of geos) g.dispose();
    for (const m of mats) {
      (m as MeshStandardMaterial).map?.dispose();
      m.dispose();
    }
    this.content.clear();
    this.paddles = [];
    this.cupGlow = [];
    this.marbles = [];
  }

  draw(board: BtlBoard, l: BtBoardLayout, pose: BtBoardPose, ratio: number): void {
    const key = `${board.s.length}|${board.cups.length}|${l.width}|${l.height}|${l.s.toFixed(3)}`;
    if (key !== this.key) {
      this.key = key;
      this.build(board, l);
    }
    const s = l.s;
    this.paddles.forEach((p, i) => {
      const side = pose.sides[i] ?? 0;
      const f = Math.max(0, Math.min(1, pose.flip[i] ?? 1));
      // Side 0 points down-left: the 2D board's +35.5° (SVG, clockwise) is −35.5° about the scene's up.
      const to = side ? LEVER_RAD : -LEVER_RAD;
      p.lever.rotation.y = -to + 2 * to * f;
      p.ring.visible = Boolean(pose.changed[i]);
      p.glow.visible = Boolean(pose.flipped[i]);
      p.outGlow[side]!.visible = f >= 1;
      p.outGlow[side ^ 1]!.visible = false;
    });
    for (const g of this.cupGlow) g.visible = pose.cupsLit;
    pose.marbles.forEach((m, k) => {
      const g = this.marble(k);
      g.visible = true;
      g.scale.setScalar(m.r);
      g.position.set(m.at.x, Z * s + m.r * 0.6, m.at.y);
      g.rotation.z = m.spin;
      if (g.userData["colour"] !== m.colour) {
        g.userData["colour"] = m.colour;
        const c = CUPS[m.colour % CUPS.length]!;
        // Glass: the colour toward white (the gallery's tinted clear glass); the core: the full colour, lit.
        ((g.children[0] as Mesh).material as MeshStandardMaterial).color.set(c).lerp(GLASS_WHITE, 0.12);
        const core = (g.children[1] as Mesh).material as MeshStandardMaterial;
        core.color.set(c);
        core.emissive?.set(c);
      }
    });
    for (let k = pose.marbles.length; k < this.marbles.length; k++) this.marbles[k]!.visible = false;
    this.host.renderer.toneMappingExposure = 1 - (1 - DIM_EXPOSURE) * Math.max(0, Math.min(1, pose.dim));
    this.host.render(l.width, l.height, ratio);
  }

  dispose(): void {
    this.clear();
    this.undoLights?.();
    this.host.dispose();
  }
}

export const ballTrack3d: BallTrack3dModule = {
  create(canvas, onLost) {
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new BallTrack3d(host);
  },
};
