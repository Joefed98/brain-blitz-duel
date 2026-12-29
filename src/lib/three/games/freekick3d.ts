/**
 * Top Bins' 3D view (freekickRev 8, comebacks build 2, 18 Dec 2026; display only, never read by the sim).
 *
 * The signed gallery's night stadium (docs/mockups/retired-return-dec-2026/freekick, source games/freekick.js) built on
 * the 3D engine: a striped pitch with its markings, the goal with a net that bulges where a goal went in, LED boards,
 * three tiers of crowd, the roof's floodlights and haze; modelled players (a red wall that jumps, a keeper in yellow who
 * dives, the short pass's runner and Expert's defender); the gold hoop with its studs, glow and light, and a burst of
 * sparkle when a kick goes through it; rain on Hard and a flag in Expert's wind.
 *
 * The camera is the sim's own (fk8Camera, freekickV8.view.ts), copied into three.js, so every point is drawn at the
 * pixel the 2D renderer draws it and the drawn line maps exactly as before. Positions come from fk3dLayout
 * (freekick3dLayout.ts), which three-freekick-check projects to prove the bounds rule. The HUD, coach, drawn line,
 * pass ring, flight trail, chips and finish are the 2D renderer's, drawn over this view (fk8Layer.overlay).
 */
import {
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Fog,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  RingGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  BoxGeometry,
  TorusGeometry,
  BufferGeometry,
  type Sprite,
  type Texture,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { fk10Hero, fk10KeeperJoints } from "@/lib/arcade/freekickV10.pose";
import { FREEKICK_REV_10, FK8_AIM, FK8_GOAL_H, FK8_GOAL_HALF_W, FK8_KICKS, FK8_OVER, FK8_SETTLE, fk8KickOf, fk8Settings, type Fk8State } from "@/lib/arcade/freekickV8";
import { drawFreekickV8, fk8Layer } from "@/lib/arcade/freekickV8.renderer";
import { FK8_W, fk8Camera, fk8PxPerMetre, fk8View } from "@/lib/arcade/freekickV8.view";
import type { GameLook } from "@/lib/arcade/skins/look";
import { createHost, type ThreeHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import { loadProps } from "../loader";
import type { ThreeView, ThreeViewModule } from "../view";
import { FREEKICK_3D_URL } from "./freekick3d.data";
import { Freekick10View } from "./freekick10View";
import { loadFaces } from "./footballers";
import { FK3D_GLOVE_X, FK3D_GLOVE_Y, FK3D_KEEPER_Z, fk3dLayout, type Fk3dFigure } from "./freekick3dLayout";
import { WornBall } from "./skins3dWorn";
import { hasBallSkin3d, SkinnedBall } from "./skins3d";
import { basePose, canvasTex, glowSprite, kit, makeFigure, rng, runPose, setFigure, std, wallPose, type Figure, type Joints } from "./sports3dKit";

const POST = FK8_GOAL_HALF_W / 1000;
const BAR = FK8_GOAL_H / 1000;
const D2R = Math.PI / 180;

/* ---------------------------------------------------------------- textures (the gallery's) */

function pitchTex(): Texture {
  const r = rng(3);
  return canvasTex(
    512,
    512,
    (g) => {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? "#2B7A31" : "#348C39"; // design-lint-ignore: 3D game art (pitch stripes)
        g.fillRect(i * 64, 0, 64, 512);
      }
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = r() < 0.5 ? "rgba(10,50,15,0.18)" : "rgba(140,210,120,0.1)";
        g.fillRect(r() * 512, r() * 512, 1.4, 3);
      }
    },
    { repeat: [10, 10] },
  );
}

function netTex(): Texture {
  return canvasTex(
    256,
    256,
    (g) => {
      g.clearRect(0, 0, 256, 256);
      g.strokeStyle = "rgba(255,255,255,0.75)";
      g.lineWidth = 2.2;
      for (let i = -256; i < 512; i += 32) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i + 256, 256);
        g.stroke();
        g.beginPath();
        g.moveTo(i + 256, 0);
        g.lineTo(i, 256);
        g.stroke();
      }
    },
    { repeat: [8, 3] },
  );
}

const CROWD = ["#B3243C", "#E9ECF3", "#C43040", "#2A3A6A", "#E2C07A", "#7A1A2A", "#1C2442"]; // design-lint-ignore: 3D game art (crowd)
function crowdTex(seed: number): Texture {
  const r = rng(seed);
  return canvasTex(
    1024,
    256,
    (g) => {
      g.fillStyle = "#0C1122"; // design-lint-ignore: 3D game art (stand)
      g.fillRect(0, 0, 1024, 256);
      for (let row = 0; row < 26; row++) {
        g.fillStyle = "rgba(255,255,255,0.04)";
        g.fillRect(0, row * 10, 1024, 2);
        for (let i = 0; i < 160; i++) {
          g.fillStyle = CROWD[Math.floor(r() * CROWD.length)]!;
          g.globalAlpha = 0.25 + r() * 0.4;
          g.fillRect(i * 6.4 + r() * 2, row * 10 + 3 + r() * 2, 3.5, 4.5);
        }
      }
      g.globalAlpha = 1;
    },
    { repeat: [4, 2] },
  );
}

function boardTex(): Texture {
  return canvasTex(
    1024,
    64,
    (g) => {
      g.fillStyle = "#05070E"; // design-lint-ignore: 3D game art (LED board)
      g.fillRect(0, 0, 1024, 64);
      g.font = "italic 900 44px Archivo, system-ui, sans-serif";
      g.textBaseline = "middle";
      for (let i = 0; i < 6; i++) {
        g.fillStyle = i % 2 ? "#22E4FF" : "#E2C07A"; // design-lint-ignore: 3D game art (LED board)
        g.fillText(i % 2 ? "JOULZ" : "TOP BINS", 20 + i * 172, 34);
      }
    },
    { repeat: [3, 1] },
  );
}

function ballTex(): Texture {
  return canvasTex(512, 256, (g) => {
    g.fillStyle = "#F6F6F2"; // design-lint-ignore: 3D game art (ball)
    g.fillRect(0, 0, 512, 256);
    const r = rng(17);
    g.fillStyle = "#14182A"; // design-lint-ignore: 3D game art (ball panels)
    for (let i = 0; i < 14; i++) {
      const x = r() * 512;
      const y = 30 + r() * 196;
      g.beginPath();
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        if (k) g.lineTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22);
        else g.moveTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22);
      }
      g.fill();
    }
  });
}

function numberTex(): Texture {
  return canvasTex(128, 112, (g) => {
    g.clearRect(0, 0, 128, 112);
    g.fillStyle = "#E2C07A"; // design-lint-ignore: 3D game art (the shirt's number)
    g.font = "900 104px Archivo, system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("10", 64, 60);
  });
}

/* ---------------------------------------------------------------- poses */

/** The keeper ready: crouched, arms out with the gloves at his reach (rig units: the layout's metres ÷ his scale). */
function keeperReady(scale: number): Joints {
  const j = basePose();
  const gx = FK3D_GLOVE_X / scale;
  const gy = FK3D_GLOVE_Y / scale;
  j.kneeL = [0.24, 0.52, 0.14];
  j.kneeR = [-0.24, 0.52, 0.14];
  j.footL = [0.3, 0.07, 0];
  j.footR = [-0.3, 0.07, 0];
  j.pelvis = [0, 0.86, 0];
  j.hipL = [0.11, 0.84, 0];
  j.hipR = [-0.11, 0.84, 0];
  j.chest = [0, 1.24, 0.1];
  j.shL = [0.2, 1.36, 0.08];
  j.shR = [-0.2, 1.36, 0.08];
  j.head = [0, 1.57, 0.12];
  j.elL = [(0.2 + gx) / 2 + 0.04, (1.36 + gy) / 2 - 0.04, 0.16];
  j.elR = [-((0.2 + gx) / 2 + 0.04), (1.36 + gy) / 2 - 0.04, 0.16];
  j.haL = [gx, gy, 0.12];
  j.haR = [-gx, gy, 0.12];
  return j;
}

/** The keeper at full stretch: arms over his head (the figure is then tipped toward the ball). */
function keeperDive(): Joints {
  const j = basePose();
  j.elL = [0.18, 1.72, 0.04];
  j.elR = [-0.18, 1.72, 0.04];
  j.haL = [0.12, 1.98, 0.06];
  j.haR = [-0.12, 1.98, 0.06];
  j.kneeR = [-0.2, 0.52, 0.12];
  j.footR = [-0.32, 0.14, 0.02];
  return j;
}

function mix(a: Joints, b: Joints, t: number): Joints {
  const out = {} as Joints;
  for (const key of Object.keys(a) as (keyof Joints)[]) {
    const p = a[key];
    const q = b[key];
    out[key] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  }
  return out;
}

function place(f: Figure, at: Fk3dFigure): void {
  f.g.visible = true;
  f.g.position.set(at.x, at.lift, at.z);
  f.g.rotation.set(0, at.yaw, 0);
  f.g.scale.set(at.sx, at.sy, at.sy);
}

/* ---------------------------------------------------------------- the view */

class FreekickView implements ThreeView<Fk8State> {
  private readonly textures: Texture[] = [];
  private readonly disposeLights: () => void;
  private readonly wall: Figure[] = [];
  private readonly rings: Mesh[] = [];
  private readonly keeper: Figure;
  private readonly ghost: Figure;
  private readonly wedge: Mesh;
  private readonly runner: Figure;
  private readonly defender: Figure;
  /** freekickRev 10: the number 10 who takes the kick, his number on his back. */
  private readonly hero: Figure;
  private readonly heroNo: Mesh;
  private readonly ball: Mesh;
  private readonly ballGlow: Sprite;
  private readonly worn: WornBall;
  private readonly skin: SkinnedBall;
  private readonly hoop: Group;
  private readonly hoopRim: Mesh;
  private readonly hoopStuds: Mesh[] = [];
  private readonly hoopM: MeshStandardMaterial;
  private readonly hoopGlow: Sprite;
  private readonly hoopLight: PointLight;
  private readonly hoopVeil: Mesh;
  /** freekickRev 9: a plain ring and veil in each upper corner (left, right). */
  private readonly corners: { g: Group; veil: MeshBasicMaterial }[] = [];
  private readonly sparks: Group;
  private readonly back: Mesh;
  private readonly backBase: Float32Array;
  private readonly rain: LineSegments;
  private readonly flag: Group;
  private readonly flagCloth: Mesh;
  private hoopKey = "";
  private netKey = "";

  constructor(private readonly host: ThreeHost) {
    const { scene, renderer } = host;
    const tex = <T extends Texture>(t: T): T => (this.textures.push(t), t);
    this.disposeLights = applyLighting(renderer, scene, "night", 40);
    scene.environmentIntensity = 0.5;
    scene.background = new Color("#04060D"); // design-lint-ignore: 3D game art (night sky)
    scene.fog = new Fog("#070B18", 60, 160); // design-lint-ignore: 3D game art (haze)
    const shadows = !host.software;

    // The gallery's lights: a cool sky, a warm key from the right with soft shadows, a cool fill, a light over the goal.
    scene.add(new HemisphereLight(new Color("#9FB6FF"), new Color("#0C1A10"), 0.5)); // design-lint-ignore: 3D game art (lights)
    const key = new DirectionalLight(new Color("#FFF6E6"), 2.4); // design-lint-ignore: 3D game art (lights)
    key.position.set(20, 40, 40);
    key.target.position.set(0, 0, 11);
    if (shadows) {
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      Object.assign(key.shadow.camera, { left: -16, right: 16, top: 10, bottom: -32, near: 5, far: 120 });
      key.shadow.bias = -0.0005;
    }
    scene.add(key, key.target);
    const key2 = new DirectionalLight(new Color("#CFDCFF"), 1.2); // design-lint-ignore: 3D game art (lights)
    key2.position.set(-25, 35, 32);
    scene.add(key2);
    const goalLight = new PointLight(new Color("#FFF2DA"), 40, 30, 1.6); // design-lint-ignore: 3D game art (lights)
    goalLight.position.set(0, 9, 6);
    scene.add(goalLight);

    const W = new Group();
    scene.add(W);
    // The pitch and its markings (the goal line on z = 0, the box, the six-yard box, the spot and the D).
    const pitch = new Mesh(new PlaneGeometry(140, 140), std("#348C39", 0.9, 0, { map: tex(pitchTex()) })); // design-lint-ignore: 3D game art (pitch)
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.z = 0;
    pitch.receiveShadow = shadows;
    W.add(pitch);
    const chalk = new MeshStandardMaterial({ color: new Color("#F4F6F0"), roughness: 0.7, emissive: new Color("#666666"), emissiveIntensity: 0.5 }); // design-lint-ignore: 3D game art (chalk)
    const line = (w: number, d: number, x: number, z: number) => {
      const m = new Mesh(new PlaneGeometry(w, d), chalk);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.012, z);
      W.add(m);
    };
    line(70, 0.12, 0, 0);
    line(40.3, 0.12, 0, 16.5);
    line(0.12, 16.5, -20.15, 8.25);
    line(0.12, 16.5, 20.15, 8.25);
    line(18.3, 0.12, 0, 5.5);
    line(0.12, 5.5, -9.15, 2.75);
    line(0.12, 5.5, 9.15, 2.75);
    const spot = new Mesh(new CircleGeometry(0.12, 16), chalk);
    spot.rotation.x = -Math.PI / 2;
    spot.position.set(0, 0.013, 11);
    W.add(spot);
    const arc = new Mesh(new RingGeometry(9.09, 9.21, 64, 1, 217 * D2R, 106 * D2R), chalk);
    arc.rotation.x = -Math.PI / 2;
    arc.position.set(0, 0.012, 11);
    W.add(arc);

    // The goal: posts and bar on the sim's goal mouth, a net behind.
    const postM = new MeshPhysicalMaterial({ color: new Color("#FFFFFF"), roughness: 0.25, clearcoat: 1 }); // design-lint-ignore: 3D game art (posts)
    for (const sx of [-1, 1]) {
      const p = new Mesh(new CylinderGeometry(0.06, 0.06, BAR, 16), postM);
      p.position.set(sx * (POST + 0.06), BAR / 2, 0);
      p.castShadow = shadows;
      W.add(p);
    }
    const bar = new Mesh(new CylinderGeometry(0.06, 0.06, POST * 2 + 0.24, 16), postM);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, BAR + 0.06, 0);
    W.add(bar);
    const netM = new MeshBasicMaterial({ map: tex(netTex()), transparent: true, side: DoubleSide, depthWrite: false, opacity: 0.8 });
    this.back = new Mesh(new PlaneGeometry(POST * 2, BAR, 24, 8), netM);
    this.back.position.set(0, BAR / 2 - 0.2, -2.0);
    this.back.rotation.x = -0.12;
    W.add(this.back);
    this.backBase = Float32Array.from(this.back.geometry.getAttribute("position")!.array as ArrayLike<number>);
    const roof = new Mesh(new PlaneGeometry(POST * 2, 2.0), netM);
    roof.rotation.x = -Math.PI / 2;
    roof.position.set(0, BAR, -1.0);
    W.add(roof);
    for (const sx of [-1, 1]) {
      const side = new Mesh(new PlaneGeometry(2.0, BAR), netM);
      side.rotation.y = Math.PI / 2;
      side.position.set(sx * POST, BAR / 2, -1.0);
      W.add(side);
    }

    // The gold hoop: a studded rim (inner edge on the sim's radius), a faint veil, a glow and its own light.
    this.hoopM = new MeshStandardMaterial({ color: new Color("#F0C96A"), metalness: 1, roughness: 0.2, emissive: new Color("#8A6010"), emissiveIntensity: 0.9 }); // design-lint-ignore: 3D game art (gold hoop)
    this.hoop = new Group();
    this.hoopRim = new Mesh(new TorusGeometry(1, 0.16, 16, 72), this.hoopM);
    this.hoop.add(this.hoopRim);
    for (let i = 0; i < 12; i++) {
      const st = new Mesh(new SphereGeometry(1, 12, 8), this.hoopM);
      this.hoop.add(st);
      this.hoopStuds.push(st);
    }
    this.hoopVeil = new Mesh(new CircleGeometry(1, 48), new MeshBasicMaterial({ color: new Color("#FFD36A"), transparent: true, opacity: 0.12, depthWrite: false, side: DoubleSide })); // design-lint-ignore: 3D game art (gold hoop)
    this.hoop.add(this.hoopVeil);
    W.add(this.hoop);
    this.hoopGlow = glowSprite("#FFB21A", 1.8, 0.42); // design-lint-ignore: 3D game art (gold hoop)
    W.add(this.hoopGlow);
    this.hoopLight = new PointLight(new Color("#FFC96A"), 6, 6, 1.5); // design-lint-ignore: 3D game art (gold hoop)
    W.add(this.hoopLight);
    for (let i = 0; i < 2; i++) {
      const veil = new MeshBasicMaterial({ color: new Color("#FFD36A"), transparent: true, opacity: 0.1, depthWrite: false, side: DoubleSide }); // design-lint-ignore: 3D game art (corner target)
      const g = new Group();
      // A unit hole: the ring's inner edge is on the sim's radius.
      g.add(new Mesh(new TorusGeometry(1.03, 0.03, 8, 72), new MeshBasicMaterial({ color: new Color("#F0C96A") })), new Mesh(new CircleGeometry(1, 48), veil)); // design-lint-ignore: 3D game art (corner target)
      g.visible = false;
      this.corners.push({ g, veil });
      W.add(g);
    }
    this.sparks = new Group();
    const sr = rng(5);
    for (let i = 0; i < 60; i++) {
      const s = glowSprite(i % 3 ? "#FFD36A" : "#FFFFFF", 0.16 + sr() * 0.22, 0.9); // design-lint-ignore: 3D game art (sparkle)
      const a = sr() * Math.PI * 2;
      const r = 0.4 + sr() * 1.6;
      s.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.8, 0.3 + sr() * 0.6);
      s.userData = { a, r, speed: 0.6 + sr() * 0.8 };
      this.sparks.add(s);
    }
    this.sparks.visible = false;
    W.add(this.sparks);

    // LED boards, three tiers of crowd behind the goal and two either side, the roof and its floodlights.
    const boards = new Mesh(new PlaneGeometry(60, 0.9), new MeshBasicMaterial({ map: tex(boardTex()) }));
    boards.position.set(0, 1.4, -8);
    W.add(boards);
    const crowdM = (seed: number) => std("#FFFFFF", 0.95, 0, { map: tex(crowdTex(seed)) }); // design-lint-ignore: 3D game art (crowd)
    const fasciaM = std("#141A30", 0.5, 0.3); // design-lint-ignore: 3D game art (stands)
    for (let k = 0; k < 3; k++) {
      const st = new Mesh(new PlaneGeometry(90, 12), crowdM(7 + k));
      st.position.set(0, 4.5 + k * 9.5, -10 - k * 9);
      st.rotation.x = -0.72;
      W.add(st);
      const fascia = new Mesh(new BoxGeometry(90, 0.8, 0.4), fasciaM);
      fascia.position.set(0, -0.4 + k * 9.5, -5.6 - k * 9);
      W.add(fascia);
    }
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        const st = new Mesh(new PlaneGeometry(70, 12), crowdM(13 + k));
        st.position.set(sx * (34 + k * 9), 4.5 + k * 9.5, 10);
        st.rotation.y = (-sx * Math.PI) / 2;
        st.rotateX(-0.72);
        W.add(st);
      }
    }
    const roofEdge = new Mesh(new BoxGeometry(100, 1.2, 8), std("#0E1324", 0.6, 0.4)); // design-lint-ignore: 3D game art (roof)
    roofEdge.position.set(0, 31, -26);
    W.add(roofEdge);
    for (let i = 0; i < 18; i++) {
      const s = glowSprite("#FFF4D6", 3.2, 0.95); // design-lint-ignore: 3D game art (floodlights)
      s.position.set(-42 + i * 5, 30.2, -22);
      W.add(s);
    }
    const haze = glowSprite("#9FB6FF", 90, 0.12); // design-lint-ignore: 3D game art (haze)
    haze.position.set(0, 26, -26);
    W.add(haze);

    // The people: a red wall (with a ring on the turf under each jumper), the keeper, his cyan ghost, the runner and defender.
    const hairs = ["#1A120C", "#3B2412", "#0D0D0D", "#6B4A2A", "#1A120C", "#3B2412"]; // design-lint-ignore: 3D game art (hair)
    for (let i = 0; i < 6; i++) {
      const f = makeFigure(kit("#C8202F", "#F1F1F1", "#C8202F", hairs[i]), shadows); // design-lint-ignore: 3D game art (kits)
      f.g.visible = false;
      W.add(f.g);
      this.wall.push(f);
      const r = new Mesh(new RingGeometry(0.2, 0.3, 32), new MeshBasicMaterial({ color: new Color("#22E4FF"), transparent: true, opacity: 0.8, depthWrite: false })); // design-lint-ignore: 3D game art (jump rings)
      r.rotation.x = -Math.PI / 2;
      r.renderOrder = 3;
      r.visible = false;
      W.add(r);
      this.rings.push(r);
    }
    this.keeper = makeFigure(kit("#D6FF2E", "#1B1F2A", "#D6FF2E", "#1A120C", "#F2F2F2"), shadows); // design-lint-ignore: 3D game art (keeper's kit)
    W.add(this.keeper.g);
    const ghostM = new MeshBasicMaterial({ color: new Color("#22E4FF"), transparent: true, opacity: 0.45, depthWrite: false }); // design-lint-ignore: 3D game art (the keeper's read)
    this.ghost = makeFigure({ shirt: ghostM, shorts: ghostM, sock: ghostM, skin: ghostM, hair: ghostM, shoe: ghostM, glove: ghostM }, false);
    this.ghost.g.traverse((o) => (o.renderOrder = 4));
    setFigure(this.ghost, keeperDive());
    W.add(this.ghost.g);
    this.wedge = new Mesh(new RingGeometry(0.4, 3.2, 40, 1, 0, Math.PI * 0.42), new MeshBasicMaterial({ color: new Color("#22E4FF"), transparent: true, opacity: 0.28, depthWrite: false, side: DoubleSide })); // design-lint-ignore: 3D game art (the keeper's read)
    this.wedge.rotation.x = -Math.PI / 2;
    this.wedge.renderOrder = 3;
    W.add(this.wedge);
    const arrowShape = new Shape();
    arrowShape.moveTo(0, 0.32);
    arrowShape.lineTo(0.5, 0);
    arrowShape.lineTo(0, -0.32);
    arrowShape.lineTo(0.1, 0);
    arrowShape.closePath();
    const arrow = new Mesh(new ShapeGeometry(arrowShape), new MeshBasicMaterial({ color: new Color("#22E4FF"), transparent: true, opacity: 0.95, side: DoubleSide })); // design-lint-ignore: 3D game art (the keeper's read)
    arrow.name = "readArrow";
    arrow.renderOrder = 6;
    W.add(arrow);
    this.runner = makeFigure(kit("#14254D", "#F1F1F1", "#14254D"), shadows); // design-lint-ignore: 3D game art (kits)
    W.add(this.runner.g);
    this.defender = makeFigure(kit("#C8202F", "#F1F1F1", "#C8202F"), shadows); // design-lint-ignore: 3D game art (kits)
    W.add(this.defender.g);
    this.hero = makeFigure(kit("#14254D", "#14254D", "#2E4594"), shadows); // design-lint-ignore: 3D game art (kits)
    this.hero.g.visible = false;
    this.heroNo = new Mesh(new PlaneGeometry(0.3, 0.26), new MeshBasicMaterial({ map: tex(numberTex()), transparent: true, side: DoubleSide }));
    this.hero.g.add(this.heroNo);
    W.add(this.hero.g);

    // The ball.
    this.ball = new Mesh(new SphereGeometry(1, 40, 24), new MeshPhysicalMaterial({ color: new Color("#FFFFFF"), map: tex(ballTex()), roughness: 0.35, clearcoat: 0.6 })); // design-lint-ignore: 3D game art (ball)
    this.ball.castShadow = shadows;
    W.add(this.ball);
    this.ballGlow = glowSprite("#FFFFFF", 0.5, 0.3); // design-lint-ignore: 3D game art (ball)
    W.add(this.ballGlow);
    this.skin = new SkinnedBall(this.ball, 1, host.software);

    // Rain (Hard) and the corner flag (Expert's wind).
    const rr = rng(23);
    const rp: number[] = [];
    for (let i = 0; i < 900; i++) {
      const x = (rr() - 0.5) * 18;
      const y = rr() * 10;
      const z = 26 - rr() * 26;
      rp.push(x, y, z, x - 0.05, y - 0.55, z + 0.02);
    }
    const rainGeo = new BufferGeometry();
    rainGeo.setAttribute("position", new Float32BufferAttribute(rp, 3));
    this.rain = new LineSegments(rainGeo, new LineBasicMaterial({ color: new Color("#B8CCFF"), transparent: true, opacity: 0.35 })); // design-lint-ignore: 3D game art (rain)
    W.add(this.rain);
    this.flag = new Group();
    const pole = new Mesh(new CylinderGeometry(0.02, 0.02, 1.5, 8), std("#F2F2F2", 0.4)); // design-lint-ignore: 3D game art (flag)
    pole.position.y = 0.75;
    this.flagCloth = new Mesh(new PlaneGeometry(0.5, 0.34, 8, 2), new MeshStandardMaterial({ color: new Color("#E2C07A"), side: DoubleSide, roughness: 0.7 })); // design-lint-ignore: 3D game art (flag)
    this.flagCloth.position.set(-0.25, 1.32, 0);
    this.flag.add(pole, this.flagCloth);
    this.flag.position.set(-6.5, 0, 0.4);
    W.add(this.flag);

    if (host.software) liteMaterials(scene);
    this.worn = new WornBall(this.ball, 1, host.software);
  }

  draw(s: Readonly<Fk8State>, size: CanvasSize, ratio: number, nowMs: number): void {
    if (size.width <= 0 || size.height <= 0) return;
    fk8View.h = size.height / (size.width / FK8_W);
    const cam = fk8Camera(s as Fk8State);
    const k = fk8KickOf(s as Fk8State);
    const L = fk8Settings(s.level, s.freekickRev);
    // The ball's px per metre (world px) sets its extra 1.8 px (the bounds rule).
    const ppm0 = s.shot || s.fly ? fk8PxPerMetre(cam, k.bx, 110, k.bz) : 0;
    const lay0 = fk3dLayout(s, ppm0 || 1);
    const ppm = fk8PxPerMetre(cam, lay0.ball.x * 1000, lay0.ball.y * 1000, lay0.ball.z * 1000);
    const lay = fk3dLayout(s, ppm);
    const kk = Math.min(s.k, FK8_KICKS - 1);
    const settled = s.phase === FK8_SETTLE || s.phase === FK8_OVER;
    const sec = nowMs / 1000;

    // Ball (spinning in flight).
    this.ball.position.set(lay.ball.x, lay.ball.y, lay.ball.z);
    this.ball.scale.setScalar(lay.ball.r);
    if (s.shot || s.fly) this.ball.rotation.set(-lay.ball.z * 2.2, lay.ball.x * 1.4 + (s.fly ? (s.tick - s.kickTick) * s.fly.spin * -0.0006 : 0), 0);
    this.ballGlow.position.copy(this.ball.position);
    this.ballGlow.visible = !(lay.saved && settled) && !s.fly;
    this.skin.follow(0.01, nowMs);

    // The hoop: its size is the kick's; it flares on a top bin.
    const hk = `${lay.hoop.x}:${lay.hoop.y}:${lay.hoop.r}`;
    if (hk !== this.hoopKey) {
      this.hoopKey = hk;
      const R = lay.hoop.r + lay.hoop.tube;
      this.hoop.position.set(lay.hoop.x, lay.hoop.y, 0.02);
      this.hoopRim.scale.set(R, R, R);
      (this.hoopRim.geometry as TorusGeometry).dispose();
      this.hoopRim.geometry = new TorusGeometry(1, lay.hoop.tube / R, 16, 72);
      const studR = lay.hoop.tube * 0.62;
      this.hoopStuds.forEach((st, i) => {
        const a = (i / 12) * Math.PI * 2;
        st.position.set(Math.cos(a) * (R + lay.hoop.tube * 0.4), Math.sin(a) * (R + lay.hoop.tube * 0.4), 0.03);
        st.scale.setScalar(studR);
      });
      this.hoopVeil.scale.setScalar(lay.hoop.r);
      this.hoopGlow.position.set(lay.hoop.x, lay.hoop.y, 0.05);
      this.hoopLight.position.set(lay.hoop.x, lay.hoop.y, 0.6);
      this.sparks.position.set(lay.hoop.x, lay.hoop.y, 0);
    }
    const flare = lay.goal?.topBin ? 1 : 0;
    this.hoopM.emissiveIntensity = flare ? 3 : s.phase === FK8_OVER && !lay.goal ? 0.25 : 0.9;
    const g = lay.hoop.r * (3.6 + 3.4 * flare);
    this.hoopGlow.scale.set(g, g, 1);
    this.hoopLight.intensity = 6 + 10 * flare;
    this.sparks.visible = flare === 1 && !lay.both;
    this.hoop.visible = this.hoopGlow.visible = this.hoopLight.visible = !lay.both;
    this.corners.forEach((c, i) => {
      c.g.visible = lay.both;
      const side = i === 0 ? -1 : 1;
      c.g.position.set(side * Math.abs(lay.hoop.x), lay.hoop.y, 0.02);
      c.g.scale.setScalar(lay.hoop.r);
      c.veil.opacity = flare && lay.goal && lay.goal.x >= 0 === side > 0 ? 0.45 : 0.1;
    });
    if (flare && !lay.both) {
      for (const c of this.sparks.children) {
        const u = c.userData as { a: number; r: number; speed: number };
        const p = 1 + 0.25 * Math.sin(sec * 3 * u.speed + u.a * 5);
        c.position.set(Math.cos(u.a + sec * 0.4 * u.speed) * u.r * p, Math.sin(u.a + sec * 0.4 * u.speed) * u.r * 0.8 * p, c.position.z);
        (c as Sprite).material.opacity = 0.55 + 0.4 * Math.sin(sec * 7 * u.speed + u.a);
      }
    }

    // The net bulges where a goal went in.
    const nk = lay.goal ? `${lay.goal.x}:${lay.goal.y}` : "";
    if (nk !== this.netKey) {
      this.netKey = nk;
      const pos = this.back.geometry.getAttribute("position")!;
      for (let i = 0; i < pos.count; i++) {
        const x = this.backBase[i * 3]!;
        const y = this.backBase[i * 3 + 1]!;
        const d = lay.goal ? Math.hypot(x - lay.goal.x, y + BAR / 2 - 0.2 - lay.goal.y) : 9;
        pos.setZ(i, lay.goal ? -0.9 * Math.exp(-(d * d) / 0.5) : 0);
      }
      pos.needsUpdate = true;
    }

    // The wall, jumping as the sim lifts it; a ring under each jumper (orange for the late one).
    this.wall.forEach((f, i) => {
      const at = lay.wall[i];
      const ring = this.rings[i]!;
      if (!at) {
        f.g.visible = false;
        ring.visible = false;
        return;
      }
      setFigure(f, wallPose(lay.jump));
      place(f, at);
      ring.visible = at.lift > 0.02;
      ring.position.set(at.x, 0.015, at.z + 0.05);
      ring.scale.setScalar(1 + lay.jump * 1.1);
      (ring.material as MeshBasicMaterial).opacity = 0.35 + lay.jump * 0.55;
      (ring.material as MeshBasicMaterial).color.set(k.jump === 2 ? "#FF9A6A" : "#22E4FF"); // design-lint-ignore: 3D game art (jump rings)
    });

    // freekickRev 10: the number 10, and the keeper on the sim's own line from gloves to boots.
    const ten = s.freekickRev >= FREEKICK_REV_10;
    this.hero.g.visible = ten && s.phase !== FK8_OVER;
    if (ten) {
      const j = fk10Hero(s);
      setFigure(this.hero, j);
      // On his back: behind the middle of the shirt, facing the camera, upright with his body.
      const [px, py, pz] = j.pelvis;
      const [cx, cy, cz] = j.chest;
      const away = Math.hypot(cam.pose.eye[0] - cx, cam.pose.eye[2] - cz) || 1;
      this.heroNo.position.set(px + (cx - px) * 0.62 + ((cam.pose.eye[0] - cx) / away) * 0.185, py + (cy - py) * 0.62, pz + (cz - pz) * 0.62 + ((cam.pose.eye[2] - cz) / away) * 0.185);
      this.heroNo.rotation.set(0, Math.atan2(cam.pose.eye[0] - cx, cam.pose.eye[2] - cz), 0);
    }
    // The keeper: ready, tipping as he goes, then diving at the ball once the kick has settled.
    setFigure(this.keeper, lay.keeper.dive > 0 ? mix(keeperReady(lay.keeper.sy), keeperDive(), lay.keeper.dive) : keeperReady(lay.keeper.sy));
    place(this.keeper, lay.keeper);
    this.keeper.g.position.y = lay.keeper.dive * 0.35;
    this.keeper.g.rotation.z = lay.keeper.tilt;
    if (ten) {
      setFigure(this.keeper, fk10KeeperJoints(s));
      this.keeper.g.position.set(0, 0, 0);
      this.keeper.g.rotation.set(0, 0, 0);
      this.keeper.g.scale.setScalar(1);
    }
    // His read: a cyan ghost of the dive he expects, a wedge on the turf and an arrow.
    const arrow = this.host.scene.getObjectByName("readArrow");
    const reads = lay.ghost !== null;
    this.ghost.g.visible = reads;
    this.wedge.visible = reads;
    if (arrow) arrow.visible = reads;
    if (lay.ghost) {
      const dir = lay.ghost.dir;
      this.ghost.g.position.set(lay.ghost.x, 0.25, FK3D_KEEPER_Z);
      this.ghost.g.rotation.set(0, 0, -dir * 1.15);
      this.ghost.g.scale.setScalar(lay.keeper.sy);
      this.wedge.position.set(lay.keeper.x, 0.02, FK3D_KEEPER_Z + 0.1);
      this.wedge.rotation.set(-Math.PI / 2, 0, dir > 0 ? -0.21 * Math.PI : 0.79 * Math.PI);
      if (arrow) {
        arrow.position.set(lay.keeper.x + dir * 0.75, 1.75, FK3D_KEEPER_Z + 0.4);
        arrow.scale.set(dir * 1.2, 1.2, 1);
      }
    }

    // The short pass's runner (and Expert's defender) running in.
    const stride = s.phase === FK8_AIM ? (s.tick / 60) * 9 : 0;
    this.runner.g.visible = !!lay.runner;
    if (lay.runner) {
      setFigure(this.runner, runPose(stride));
      place(this.runner, lay.runner);
    }
    this.defender.g.visible = !!lay.defender;
    if (lay.defender) {
      setFigure(this.defender, runPose(stride + 1.4));
      place(this.defender, lay.defender);
    }

    // Weather: rain on the levels with less curl, the flag in the wind.
    this.rain.visible = L.curlPermille < 1000;
    if (this.rain.visible) this.rain.position.y = -((sec * 9) % 1.1);
    this.flag.visible = !!k.wind;
    if (k.wind) {
      const dir = k.wind < 0 ? -1 : 1;
      this.flagCloth.position.x = dir * 0.25;
      const fp = this.flagCloth.geometry.getAttribute("position")!;
      for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sin(fp.getX(i) * 9 + sec * 8) * 0.06);
      fp.needsUpdate = true;
    }

    // The finish: a little brighter on a win (the 2D overlay dims a loss and draws its edge).
    const win = s.phase === FK8_OVER && (s.outs[kk] ?? -1) === 1;
    this.host.renderer.toneMappingExposure = win ? 1.15 : 1;

    this.host.setCamera(cam);
    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, s: Readonly<Fk8State>, size: CanvasSize): void {
    fk8Layer.overlay = true;
    try {
      drawFreekickV8(ctx, s as Fk8State, size);
    } finally {
      fk8Layer.overlay = false;
    }
  }

  /**
   * The player's own ball, one of two sets: the shop art build's (skins3d.ts) and the audit's (skins3dWorn.ts). The other
   * set's comes off first, so the default underneath is always put back as it was. The same place, size and turn.
   */
  setLook(look: GameLook): void {
    if (hasBallSkin3d(look.skin)) {
      this.worn.wear(null);
      this.skin.wear(look.skin);
    } else {
      this.skin.wear(null);
      this.worn.wear(look.skin);
    }
  }

  dispose(): void {
    this.worn.dispose();
    this.skin.dispose();
    this.disposeLights();
    for (const t of this.textures) t.dispose();
    this.host.dispose();
  }
}

export const threeView: ThreeViewModule<Fk8State> = {
  supports: (s) => (s.freekickRev ?? 0) >= 8,
  preload: () => Promise.all([loadProps(FREEKICK_3D_URL), loadFaces()]).then(() => undefined),
  async create(canvas, state, onLost) {
    // freekickRev 10's signed night stadium; revisions 8 and 9 keep the view they were played in.
    const ten = (state.freekickRev ?? 0) >= FREEKICK_REV_10;
    const [props, faces] = ten ? await Promise.all([loadProps(FREEKICK_3D_URL), loadFaces()]) : [null, []];
    const host = createHost(canvas, onLost);
    if (!host) return null;
    try {
      return props ? new Freekick10View(host, props, faces) : new FreekickView(host);
    } catch (e) {
      host.dispose();
      throw e;
    }
  },
};
