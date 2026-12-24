/**
 * Home Run's 3D view (homerunRev 7, comebacks build 2, 18 Dec 2026; display only, never read by the sim).
 *
 * The signed gallery's night ballpark (docs/mockups/retired-return-dec-2026/homerun, source games/homerun.js) built on
 * the 3D engine: a starry sky, striped grass, the infield dirt, the mound, the bags and chalk, the outfield wall along
 * the sim's own fences with its distance boards, two tiers of crowd, four light towers with their banks and halos, and
 * the Joulz Park board over centre field; the batter in Captain Joulz's navy (cap, number 7, his bat), the pitcher's
 * wind-up, the seven fielders of each batter's shift with the lit gaps between them, the runners on the bags, the pitch
 * with its wake in its own colour, the batted ball and its trail with the camera following it out, and fireworks over
 * the stands on a home-run win.
 *
 * Positions come from hr3dLayout (homerun3dLayout.ts), which three-homerun-check projects to prove the bounds rule. The
 * count board, radar, lens, coach, calls and the finish's word, dim and edge are the 2D renderer's, drawn over this view
 * (hr7Layer.overlay).
 */
import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Fog,
  Group,
  HemisphereLight,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PlaneGeometry,
  PointLight,
  RingGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Vector3,
  BackSide,
  type Sprite,
  type Texture,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { HOMERUN_WORLD_H, type HomerunState } from "@/lib/arcade/homerun";
import { drawHomerunArt, hr7Layer } from "@/lib/arcade/homerun.renderer";
import { HOMERUN_REV_7, HR_LEVEL_SETTINGS, hr5Fence } from "@/lib/arcade/homerunInnings";
import { project } from "../projection";
import { createHost, type ThreeHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import type { ThreeView, ThreeViewModule } from "../view";
import { FT, HR3D_SWING_TICKS, hr3d, hr3dCamera, hr3dLayout, hr3dSpray } from "./homerun3dLayout";
import {
  basePose,
  canvasTex,
  glowSprite,
  makeFigure,
  rng,
  runPose,
  setFigure,
  std,
  type Figure,
  type Joints,
  type Kit,
} from "./sports3dKit";

const NAVY = "#14254D"; // design-lint-ignore: 3D game art (Captain Joulz's kit)
/** Each pitch kind's wake (the 2D renderer's): fastball white, curve red, changeup green, slider cyan, splitter gold. */
const WAKE: Readonly<Record<number, string>> = {
  0: "#FFFFFF",
  1: "#FF6060",
  3: "#6EE896",
  4: "#60DEFF",
  5: "#F2C75C",
}; // design-lint-ignore: 3D game art (pitch wakes)

/* ---------------------------------------------------------------- textures (the gallery's) */

function seamTex(): Texture {
  const W = 1024;
  const H = 512;
  return canvasTex(W, H, (g) => {
    g.fillStyle = "#F4EFE4"; // design-lint-ignore: 3D game art (ball)
    g.fillRect(0, 0, W, H);
    const a = 0.75;
    const b = 0.25;
    const c = Math.sqrt(4 * a * b);
    const pts: [number, number][] = [];
    for (let i = 0; i <= 720; i++) {
      const t = (i / 720) * Math.PI * 2;
      let x = a * Math.cos(t) + b * Math.cos(3 * t);
      let y = a * Math.sin(t) - b * Math.sin(3 * t);
      let z = c * Math.sin(2 * t);
      const n = Math.hypot(x, y, z);
      x /= n;
      y /= n;
      z /= n;
      pts.push([(0.5 + Math.atan2(x, z) / (2 * Math.PI)) * W, (0.5 - Math.asin(y) / Math.PI) * H]);
    }
    const seg = () => {
      g.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const [x, y] = pts[i]!;
        const [px] = pts[i - 1] ?? pts[i]!;
        if (i === 0 || Math.abs(x - px) > W / 2) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
    };
    g.lineCap = "round";
    seg();
    g.strokeStyle = "#D9CFBD"; // design-lint-ignore: 3D game art (ball)
    g.lineWidth = 14;
    g.stroke();
    seg();
    g.strokeStyle = "#C81F2D"; // design-lint-ignore: 3D game art (seams)
    g.lineWidth = 3;
    g.stroke();
  });
}

function grassTex(): Texture {
  const r = rng(5);
  return canvasTex(
    512,
    512,
    (g) => {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? "#2F7A2C" : "#3A8D33"; // design-lint-ignore: 3D game art (grass)
        g.fillRect(0, i * 64, 512, 64);
      }
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = r() < 0.5 ? "rgba(20,60,20,0.18)" : "rgba(120,190,90,0.12)";
        g.fillRect(r() * 512, r() * 512, 1.5, 3);
      }
    },
    { repeat: [24, 24] },
  );
}

function dirtTex(): Texture {
  const r = rng(9);
  return canvasTex(
    256,
    256,
    (g) => {
      g.fillStyle = "#9A5F36"; // design-lint-ignore: 3D game art (dirt)
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 5000; i++) {
        g.fillStyle = r() < 0.5 ? "rgba(70,40,20,0.25)" : "rgba(200,140,90,0.2)";
        g.fillRect(r() * 256, r() * 256, 1.5, 1.5);
      }
    },
    { repeat: [8, 8] },
  );
}

const CROWD = ["#3D4F8A", "#8A3D4F", "#C9D3EA", "#2A3A6A", "#E2C07A", "#5A6A9A", "#1C2442"]; // design-lint-ignore: 3D game art (crowd)
function crowdTex(seed: number): Texture {
  const r = rng(seed);
  return canvasTex(
    1024,
    256,
    (g) => {
      g.fillStyle = "#0D1224"; // design-lint-ignore: 3D game art (stands)
      g.fillRect(0, 0, 1024, 256);
      for (let row = 0; row < 26; row++) {
        g.fillStyle = "rgba(255,255,255,0.04)";
        g.fillRect(0, row * 10, 1024, 2);
        for (let i = 0; i < 160; i++) {
          g.fillStyle = CROWD[Math.floor(r() * CROWD.length)]!;
          g.globalAlpha = 0.5 + r() * 0.5;
          g.fillRect(i * 6.4 + r() * 2, row * 10 + 3 + r() * 2, 3.5, 4.5);
        }
      }
      g.globalAlpha = 1;
    },
    { repeat: [6, 1] },
  );
}

function skyTex(): Texture {
  const r = rng(77);
  return canvasTex(512, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, "#03050C"); // design-lint-ignore: 3D game art (night sky)
    gr.addColorStop(0.6, "#0A1430"); // design-lint-ignore: 3D game art (night sky)
    gr.addColorStop(1, "#1B2A55"); // design-lint-ignore: 3D game art (night sky)
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.6})`;
      g.fillRect(r() * 512, r() * 300, 1.2, 1.2);
    }
  });
}

function labelTex(
  text: string,
  w: number,
  h: number,
  font: string,
  fg: string,
  bg: string | null,
): Texture {
  return canvasTex(w, h, (g) => {
    if (bg) {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
    }
    g.fillStyle = fg;
    g.font = font;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2 + 3);
  });
}

/* ---------------------------------------------------------------- poses (the gallery's) */

function rotY(p: [number, number, number], th: number): [number, number, number] {
  return [
    p[0] * Math.cos(th) + p[2] * Math.sin(th),
    p[1],
    -p[0] * Math.sin(th) + p[2] * Math.cos(th),
  ];
}

type BatPose = { j: Joints; hands: [number, number, number]; batDir: [number, number, number] };

/** The batter's poses in his own frame (he faces +z, the plate; +x toward the pitcher). */
function batterPose(kind: "stance" | "load" | "contact" | "follow"): BatPose {
  const base = basePose();
  Object.assign(base, {
    pelvis: [0, 0.92, 0],
    chest: [0.02, 1.3, 0.08],
    hipL: [0.12, 0.9, 0],
    hipR: [-0.12, 0.9, 0],
    kneeL: [0.32, 0.5, 0.16],
    kneeR: [-0.3, 0.5, 0.14],
    footL: [0.42, 0.07, 0.04],
    footR: [-0.4, 0.07, 0],
    shL: [0.18, 1.42, 0.1],
    shR: [-0.17, 1.42, 0.02],
    head: [0.07, 1.64, 0.1],
  });
  let rot = 0;
  let hands: [number, number, number];
  let batDir: [number, number, number];
  let elL: [number, number, number];
  let elR: [number, number, number];
  if (kind === "stance") {
    hands = [-0.14, 1.5, 0.2];
    elL = [0.04, 1.28, 0.3];
    elR = [-0.34, 1.32, 0.12];
    batDir = [-0.45, 0.85, -0.25];
  } else if (kind === "load") {
    rot = -0.25;
    hands = [-0.24, 1.52, 0.12];
    elL = [-0.02, 1.3, 0.28];
    elR = [-0.4, 1.32, 0.05];
    batDir = [-0.6, 0.62, -0.5];
  } else if (kind === "contact") {
    rot = 1.05;
    base.footL = [0.5, 0.07, 0.06];
    base.kneeL = [0.44, 0.5, 0.12];
    base.kneeR = [-0.18, 0.42, 0.2];
    hands = [0.18, 1.05, 0.42];
    elL = [0.18, 1.2, 0.18];
    elR = [0.02, 1.1, 0.3];
    batDir = [0.18, -0.06, 1];
  } else {
    rot = 1.55;
    base.footL = [0.5, 0.07, 0.06];
    base.kneeL = [0.44, 0.5, 0.12];
    base.kneeR = [-0.14, 0.42, 0.24];
    hands = [0.2, 1.5, -0.05];
    elL = [0.32, 1.38, 0.12];
    elR = [0.12, 1.3, 0.2];
    batDir = [0.45, 0.25, -0.86];
  }
  const j = { ...base };
  for (const k of ["chest", "shL", "shR", "head"] as const) j[k] = rotY(base[k], rot);
  j.haL = hands;
  j.haR = [hands[0] - 0.02, hands[1] - 0.05, hands[2] - 0.02];
  j.elL = elL;
  j.elR = elR;
  return { j, hands, batDir };
}

function lerp3(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
function blendBat(a: BatPose, b: BatPose, t: number): BatPose {
  const j = {} as Joints;
  for (const k of Object.keys(a.j) as (keyof Joints)[]) j[k] = lerp3(a.j[k], b.j[k], t);
  return { j, hands: lerp3(a.hands, b.hands, t), batDir: lerp3(a.batDir, b.batDir, t) };
}
const POSES = {
  stance: batterPose("stance"),
  load: batterPose("load"),
  contact: batterPose("contact"),
  follow: batterPose("follow"),
};

/** The batter's pose `k` ticks into a swing (null: in his stance, loading as the pitch comes). */
function swingPose(k: number | null, loaded: boolean): BatPose {
  if (k === null || k < 0) return loaded ? blendBat(POSES.stance, POSES.load, 0.6) : POSES.stance;
  const T = HR3D_SWING_TICKS;
  if (k <= T * 0.4) return blendBat(POSES.load, POSES.contact, (k / (T * 0.4)) * 0.5);
  if (k <= T) return blendBat(POSES.load, POSES.contact, 0.5 + ((k - T * 0.4) / (T * 0.6)) * 0.5);
  if (k <= T + 10) return blendBat(POSES.contact, POSES.follow, (k - T) / 10);
  return POSES.follow;
}

function standing(spread = 0.18, crouch = 0): Joints {
  const y = (v: number) => v - crouch;
  return {
    pelvis: [0, y(0.95), 0],
    chest: [0, y(1.32), 0.02],
    hipL: [0.11, y(0.92), 0],
    hipR: [-0.11, y(0.92), 0],
    kneeL: [spread * 0.9, y(0.5) + crouch * 0.4, 0.06 + crouch * 0.3],
    kneeR: [-spread * 0.9, y(0.5) + crouch * 0.4, 0.06 + crouch * 0.3],
    footL: [spread, 0.07, 0],
    footR: [-spread, 0.07, 0],
    shL: [0.2, y(1.44), 0],
    shR: [-0.2, y(1.44), 0],
    elL: [0.27, y(1.18), 0.06],
    elR: [-0.27, y(1.18), 0.06],
    haL: [0.24, y(0.95), 0.16],
    haR: [-0.24, y(0.95), 0.16],
    head: [0, y(1.66), 0.02],
  };
}

function pitcherPose(phase: number): Joints {
  const set = standing(0.2);
  const windup = standing(0.2);
  windup.kneeL = [0.15, 1.0, 0.25];
  windup.footL = [0.12, 0.6, 0.1];
  windup.haL = [0.05, 1.3, 0.2];
  windup.haR = [0.02, 1.3, 0.22];
  windup.elL = [0.22, 1.25, 0.1];
  windup.elR = [-0.2, 1.25, 0.1];
  const release = standing(0.2);
  release.footL = [0.25, 0.07, 0.8];
  release.kneeL = [0.24, 0.5, 0.7];
  release.chest = [0, 1.2, 0.35];
  release.shL = [0.22, 1.32, 0.32];
  release.shR = [-0.2, 1.38, 0.2];
  release.head = [0, 1.5, 0.45];
  release.haR = [-0.2, 1.2, 0.75];
  release.elR = [-0.32, 1.45, 0.45];
  release.haL = [0.4, 0.9, 0.1];
  const mix = (a: Joints, b: Joints, t: number) => {
    const j = {} as Joints;
    for (const k of Object.keys(a) as (keyof Joints)[]) j[k] = lerp3(a[k], b[k], t);
    return j;
  };
  if (phase <= 0) return set;
  if (phase < 0.6) return mix(set, windup, phase / 0.6);
  if (phase < 1) return mix(windup, release, (phase - 0.6) / 0.4);
  return mix(release, set, Math.min(1, (phase - 1) / 0.8));
}

/* ---------------------------------------------------------------- the view */

const fkit = (shirt: string, pants: string, cap: string): Kit => ({
  shirt: std(shirt, 0.65),
  shorts: std(pants, 0.7),
  sock: std(shirt, 0.6),
  skin: std("#C98E68", 0.6), // design-lint-ignore: 3D game art (skin)
  hair: new MeshPhysicalMaterial({
    color: new Color(cap),
    roughness: 0.15,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  }),
  shoe: std("#111318", 0.5), // design-lint-ignore: 3D game art (spikes)
});

class HomerunView implements ThreeView<HomerunState> {
  private readonly textures: Texture[] = [];
  private readonly disposeLights: () => void;
  private readonly batter: Figure;
  private readonly bat: Mesh;
  private readonly number: Mesh;
  private readonly pitcher: Figure;
  private readonly fielders: Figure[] = [];
  private readonly runners: Figure[] = [];
  private readonly gapGroup = new Group();
  private gapKey = "";
  private readonly gapM: MeshBasicMaterial;
  private readonly gapHotM: MeshBasicMaterial;
  private readonly ball: Mesh;
  private readonly ballGlow: Sprite;
  private readonly wake: Mesh[] = [];
  private readonly wakeM: MeshBasicMaterial;
  private readonly ringMesh: Mesh;
  private readonly zone: Group;
  private readonly zoneM: MeshBasicMaterial;
  private readonly batted: Mesh;
  private readonly trail: Line;
  private readonly flash: Sprite;
  private readonly landing: Mesh;
  private readonly fireworks: Group;
  private readonly boardTex: Texture;
  private boardKey = "";
  private readonly boardCanvas: HTMLCanvasElement | null;

  constructor(private readonly host: ThreeHost) {
    const { scene, renderer } = host;
    const tex = <T extends Texture>(t: T): T => (this.textures.push(t), t);
    this.disposeLights = applyLighting(renderer, scene, "night", 60);
    scene.environmentIntensity = 0.45;
    scene.background = tex(skyTex());
    scene.fog = new Fog("#0B1430", 120, 320); // design-lint-ignore: 3D game art (haze)
    const shadows = !host.software;

    scene.add(new HemisphereLight(new Color("#8FA8FF"), new Color("#0C1A10"), 0.55)); // design-lint-ignore: 3D game art (lights)
    const key = new DirectionalLight(new Color("#FFF6E6"), 2.6); // design-lint-ignore: 3D game art (lights)
    key.position.set(-30, 60, 40);
    key.target.position.set(0, 0, -6);
    if (shadows) {
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      Object.assign(key.shadow.camera, {
        left: -8,
        right: 8,
        top: 8,
        bottom: -24,
        near: 10,
        far: 140,
      });
      key.shadow.bias = -0.0005;
    }
    scene.add(key, key.target);
    const rim = new DirectionalLight(new Color("#B8CCFF"), 1.4); // design-lint-ignore: 3D game art (lights)
    rim.position.set(40, 50, -80);
    scene.add(rim);
    const plateLight = new PointLight(new Color("#FFE9C8"), 18, 14, 1.6); // design-lint-ignore: 3D game art (lights)
    plateLight.position.set(2, 6, 3);
    scene.add(plateLight);
    const batterRim = new PointLight(new Color("#9FC4FF"), 14, 7, 1.6); // design-lint-ignore: 3D game art (lights)
    batterRim.position.set(-2.6, 2.6, -1.6);
    scene.add(batterRim);

    const W = new Group();
    scene.add(W);
    // The field: grass, the infield dirt and grass, the plate's circle, the mound and its rubber, the plate.
    const grass = new Mesh(
      new CircleGeometry(200, 96),
      std("#3A8D33", 0.9, 0, { map: tex(grassTex()) }),
    ); // design-lint-ignore: 3D game art (grass)
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = shadows;
    W.add(grass);
    const dirtM = std("#A2653A", 0.95, 0, { map: tex(dirtTex()) }); // design-lint-ignore: 3D game art (dirt)
    const infDirt = new Mesh(
      new CircleGeometry(29, 72, Math.PI / 4 - 0.15, Math.PI / 2 + 0.3),
      dirtM,
    );
    infDirt.rotation.x = -Math.PI / 2;
    infDirt.position.y = 0.01;
    W.add(infDirt);
    const infGrass = new Mesh(
      new PlaneGeometry(26, 26),
      std("#3A8D33", 0.9, 0, { map: tex(grassTex()) }),
    ); // design-lint-ignore: 3D game art (grass)
    infGrass.rotation.x = -Math.PI / 2;
    infGrass.rotation.z = Math.PI / 4;
    infGrass.position.set(0, 0.02, -18.8);
    infGrass.receiveShadow = shadows;
    W.add(infGrass);
    const plateDirt = new Mesh(new CircleGeometry(4.2, 48), dirtM);
    plateDirt.rotation.x = -Math.PI / 2;
    plateDirt.position.y = 0.03;
    plateDirt.receiveShadow = shadows;
    W.add(plateDirt);
    const mound = new Mesh(new SphereGeometry(2.8, 32, 12, 0, Math.PI * 2, 0, 0.32), dirtM);
    mound.position.set(0, -2.68, -60.5 * FT);
    W.add(mound);
    const rubber = new Mesh(new BoxGeometry(0.6, 0.05, 0.15), std("#F3F3F3", 0.6)); // design-lint-ignore: 3D game art (rubber)
    rubber.position.set(0, 0.26, -60.5 * FT);
    W.add(rubber);
    const ps = new Shape();
    ps.moveTo(-0.216, 0);
    ps.lineTo(0.216, 0);
    ps.lineTo(0.216, 0.216);
    ps.lineTo(0, 0.43);
    ps.lineTo(-0.216, 0.216);
    ps.closePath();
    const plate = new Mesh(new ShapeGeometry(ps), std("#F6F6F2", 0.5)); // design-lint-ignore: 3D game art (plate)
    plate.rotation.x = -Math.PI / 2;
    plate.rotation.z = Math.PI;
    plate.position.set(0, 0.04, 0.2);
    W.add(plate);
    const chalk = std("#F4F4EE", 0.7, 0, {
      emissive: new Color("#555555"),
      emissiveIntensity: 0.4,
    }); // design-lint-ignore: 3D game art (chalk)
    for (const s of [-1, 1]) {
      const len = 330 * FT;
      const line = new Mesh(new PlaneGeometry(0.1, len), chalk);
      line.rotation.x = -Math.PI / 2;
      line.rotation.z = (s * Math.PI) / 4;
      line.position.set((s * len) / 2 / Math.SQRT2, 0.04, -len / 2 / Math.SQRT2);
      W.add(line);
      for (const [w, h, x, z] of [
        [1.2, 0.06, 0, -0.9],
        [1.2, 0.06, 0, 0.9],
        [0.06, 1.8, -0.6, 0],
        [0.06, 1.8, 0.6, 0],
      ] as const) {
        const m = new Mesh(new PlaneGeometry(w, h), chalk);
        m.rotation.x = -Math.PI / 2;
        m.position.set(s * 1.05 + x, 0.045, 0.1 + z);
        W.add(m);
      }
    }
    for (const b of [1, 2, 3]) {
      const p = b === 1 ? hr3d(63.6, 0, 63.6) : b === 2 ? hr3d(0, 0, 127.3) : hr3d(-63.6, 0, 63.6);
      const bag = new Mesh(new BoxGeometry(0.4, 0.08, 0.4), std("#FFFFFF", 0.5)); // design-lint-ignore: 3D game art (bags)
      bag.position.set(p[0], 0.05, p[2]);
      bag.rotation.y = Math.PI / 4;
      W.add(bag);
    }

    // The outfield wall along the sim's fences (330 ft down the lines, 400 to centre), 10 ft tall with a gold cap.
    const wallPts: [number, number, number][] = [];
    for (let sp = -450; sp <= 450; sp += 10) wallPts.push(hr3dSpray(sp, hr5Fence(sp)));
    const ribbon = (h0: number, h1: number) => {
      const pos: number[] = [];
      const idx: number[] = [];
      wallPts.forEach((p, i) => {
        pos.push(p[0], h0, p[2], p[0], h1, p[2]);
        if (i > 0) idx.push((i - 1) * 2, i * 2, (i - 1) * 2 + 1, (i - 1) * 2 + 1, i * 2, i * 2 + 1);
      });
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };
    W.add(new Mesh(ribbon(0, 10 * FT), std("#123A2A", 0.85, 0, { side: DoubleSide }))); // design-lint-ignore: 3D game art (wall)
    W.add(
      new Mesh(
        ribbon(10 * FT - 0.04, 10 * FT + 0.22),
        std("#F2C94C", 0.5, 0, {
          side: DoubleSide,
          emissive: new Color("#6A5210"),
          emissiveIntensity: 0.6,
        }),
      ),
    ); // design-lint-ignore: 3D game art (wall cap)
    for (const sp of [-450, -200, 0, 200, 450]) {
      const feet = hr5Fence(sp);
      const l = new Mesh(
        new PlaneGeometry(1.7 * (160 / 96), 1.7),
        new MeshBasicMaterial({
          map: tex(
            labelTex(
              String(feet),
              160,
              96,
              "900 70px Archivo, system-ui, sans-serif",
              "#F2F2E8",
              null,
            ),
          ),
          transparent: true,
          depthWrite: false,
        }),
      ); // design-lint-ignore: 3D game art (distance boards)
      const p = hr3dSpray(sp, feet - 1.2, 5 * FT);
      l.position.set(p[0], p[1], p[2]);
      l.lookAt(0, p[1], 0);
      W.add(l);
    }
    // Two tiers of crowd behind the wall, and their fascia.
    const arc = 2.1;
    for (let k = 0; k < 2; k++) {
      const r0 = 128 + k * 16;
      const st = new Mesh(
        new CylinderGeometry(r0 + 14, r0, 14, 96, 1, true, Math.PI - arc / 2, arc),
        std("#FFFFFF", 0.95, 0, { side: BackSide, map: tex(crowdTex(11 + k)) }),
      ); // design-lint-ignore: 3D game art (crowd)
      st.position.y = 5 + k * 11;
      W.add(st);
      const fascia = new Mesh(
        new CylinderGeometry(r0 + 0.2, r0 + 0.2, 1.2, 96, 1, true, Math.PI - arc / 2, arc),
        std("#1C2B5C", 0.6, 0.2, {
          side: BackSide,
          emissive: new Color("#22E4FF"),
          emissiveIntensity: k === 0 ? 0.08 : 0,
        }),
      ); // design-lint-ignore: 3D game art (stands)
      fascia.position.y = 3 + k * 12;
      W.add(fascia);
    }
    // Four light towers: a pole, a bank of lamps facing the field and a cool halo.
    const poleM = std("#2A3354", 0.6, 0.4); // design-lint-ignore: 3D game art (light towers)
    const bankM = std("#1A2038", 0.6, 0.5); // design-lint-ignore: 3D game art (light towers)
    for (const deg of [-58, -20, 20, 58]) {
      const base = new Vector3(
        Math.sin((deg * Math.PI) / 180) * 170,
        0,
        -Math.cos((deg * Math.PI) / 180) * 170,
      );
      const pole = new Mesh(new CylinderGeometry(0.8, 1.2, 62, 8), poleM);
      pole.position.copy(base).add(new Vector3(0, 31, 0));
      W.add(pole);
      const bank = new Mesh(new BoxGeometry(16, 8, 1.4), bankM);
      bank.position.copy(base).add(new Vector3(0, 64, 0));
      bank.lookAt(0, 60, 0);
      W.add(bank);
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 2; k++) {
          const s = glowSprite("#FFF4D6", 9, 0.9); // design-lint-ignore: 3D game art (lamps)
          const off = new Vector3(-6 + i * 4, 0, 0).applyQuaternion(bank.quaternion);
          s.position.copy(base).add(new Vector3(off.x, 62 + k * 4, off.z));
          W.add(s);
        }
      const halo = glowSprite("#9FB6FF", 60, 0.22); // design-lint-ignore: 3D game art (lamps)
      halo.position.copy(base).add(new Vector3(0, 64, 0));
      W.add(halo);
    }
    // The Joulz Park board over centre field (its runs and outs kept up to date).
    const board = new Group();
    board.position.set(0, 46, -180);
    board.lookAt(0, 46, 0);
    W.add(board);
    board.add(new Mesh(new BoxGeometry(40, 16, 1.5), std("#0B1022", 0.5, 0.3))); // design-lint-ignore: 3D game art (board)
    this.boardCanvas = typeof document === "undefined" ? null : document.createElement("canvas");
    if (this.boardCanvas) {
      this.boardCanvas.width = 740;
      this.boardCanvas.height = 260;
    }
    this.boardTex = tex(canvasTex(740, 260, () => {}));
    if (this.boardCanvas) this.boardTex.image = this.boardCanvas;
    const screen = new Mesh(
      new PlaneGeometry(37, 13),
      new MeshBasicMaterial({ map: this.boardTex }),
    );
    screen.position.z = 0.8;
    board.add(screen);

    // The lit gaps (built per shift), the fielders, the runners.
    this.gapM = new MeshBasicMaterial({
      color: new Color("#22E4FF"),
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      side: DoubleSide,
    }); // design-lint-ignore: 3D game art (lit gaps)
    this.gapHotM = new MeshBasicMaterial({
      color: new Color("#22E4FF"),
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      side: DoubleSide,
    }); // design-lint-ignore: 3D game art (lit gaps)
    W.add(this.gapGroup);
    const away = fkit("#D8DBE4", "#D8DBE4", "#8A1F2A"); // design-lint-ignore: 3D game art (the fielding side's kit)
    for (let i = 0; i < 7; i++) {
      const f = makeFigure(away, shadows);
      setFigure(f, standing(0.22, 0.12));
      W.add(f.g);
      this.fielders.push(f);
    }
    const home = fkit(NAVY, "#E9ECF3", NAVY); // design-lint-ignore: 3D game art (Captain Joulz's kit)
    for (let i = 0; i < 4; i++) {
      const f = makeFigure(home, shadows);
      f.g.visible = false;
      W.add(f.g);
      this.runners.push(f);
    }
    this.batter = makeFigure(home, shadows);
    this.batter.g.position.set(-0.85, 0, 0.1);
    this.batter.g.rotation.y = Math.PI / 2;
    W.add(this.batter.g);
    this.number = new Mesh(
      new PlaneGeometry(0.2, 0.2),
      new MeshBasicMaterial({
        map: tex(labelTex("7", 96, 96, "900 80px Archivo, system-ui, sans-serif", "#E2C07A", null)),
        transparent: true,
        depthWrite: false,
      }),
    ); // design-lint-ignore: 3D game art (shirt number)
    W.add(this.number);
    this.bat = new Mesh(
      new CylinderGeometry(0.034, 0.016, 0.86, 20),
      new MeshPhysicalMaterial({ color: new Color("#C99A5E"), roughness: 0.3, clearcoat: 0.8 }),
    ); // design-lint-ignore: 3D game art (bat)
    this.bat.castShadow = shadows;
    W.add(this.bat);
    this.pitcher = makeFigure(away, shadows);
    this.pitcher.g.position.set(0, 0.25, -60.5 * FT);
    W.add(this.pitcher.g);

    // The strike zone on the plate's plane (the sim's zone), the pitch, its wake and Easy's timing ring.
    this.zoneM = new MeshBasicMaterial({
      color: new Color("#FFFFFF"),
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }); // design-lint-ignore: 3D game art (zone)
    this.zone = new Group();
    W.add(this.zone);
    const seams = tex(seamTex());
    this.ball = new Mesh(
      new SphereGeometry(1, 40, 24),
      std("#FFFFFF", 0.55, 0, {
        map: seams,
        emissive: new Color("#FFFFFF"),
        emissiveIntensity: 0.18,
      }),
    ); // design-lint-ignore: 3D game art (ball)
    W.add(this.ball);
    this.ballGlow = glowSprite("#FFFFFF", 0.22, 0.3); // design-lint-ignore: 3D game art (ball)
    W.add(this.ballGlow);
    this.wakeM = new MeshBasicMaterial({
      color: new Color("#FFFFFF"),
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    }); // design-lint-ignore: 3D game art (wake)
    for (let i = 0; i < 8; i++) {
      const m = new Mesh(new SphereGeometry(1, 12, 8), this.wakeM);
      m.visible = false;
      W.add(m);
      this.wake.push(m);
    }
    this.ringMesh = new Mesh(
      new RingGeometry(0.9, 1, 48),
      new MeshBasicMaterial({
        color: new Color("#FFFFFF"),
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        side: DoubleSide,
      }),
    ); // design-lint-ignore: 3D game art (timing ring)
    W.add(this.ringMesh);
    // The batted ball, its trail, the contact flash and where it came down.
    this.batted = new Mesh(
      new SphereGeometry(0.12, 20, 14),
      std("#FFFFFF", 0.5, 0, {
        map: seams,
        emissive: new Color("#FFFFFF"),
        emissiveIntensity: 0.4,
      }),
    ); // design-lint-ignore: 3D game art (ball)
    W.add(this.batted);
    this.trail = new Line(
      new BufferGeometry(),
      new LineBasicMaterial({ color: new Color("#FFECBE"), transparent: true, opacity: 0.8 }),
    ); // design-lint-ignore: 3D game art (trail)
    W.add(this.trail);
    this.flash = glowSprite("#FFFFFF", 1.4, 0.9); // design-lint-ignore: 3D game art (contact)
    W.add(this.flash);
    this.landing = new Mesh(
      new RingGeometry(1.2, 1.6, 40),
      new MeshBasicMaterial({
        color: new Color("#FFFFFF"),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        side: DoubleSide,
      }),
    ); // design-lint-ignore: 3D game art (landing)
    this.landing.rotation.x = -Math.PI / 2;
    W.add(this.landing);

    // Fireworks over the stands on a home-run win.
    this.fireworks = new Group();
    const fr = rng(41);
    const burst = ["#FFD36A", "#FF5A7A", "#7FF2FF", "#FFFFFF", "#E2C07A"]; // design-lint-ignore: 3D game art (fireworks)
    for (let b = 0; b < 5; b++) {
      // Beside and just over the Joulz Park board (the gallery's win frame), one high over its middle.
      const at = (
        [
          [-62, 42],
          [-32, 54],
          [32, 50],
          [62, 40],
          [0, 64],
        ] as const
      )[b]!;
      const centre = new Vector3(at[0], at[1] + fr() * 4, -170 + fr() * 20);
      const g = new Group();
      g.position.copy(centre);
      g.userData = { b };
      for (let i = 0; i < 40; i++) {
        const a = fr() * Math.PI * 2;
        const e = (fr() - 0.5) * Math.PI;
        const r = 7 + fr() * 6;
        const s = glowSprite(burst[b]!, 4, 0.95);
        s.userData = {
          dir: new Vector3(
            Math.cos(a) * Math.cos(e) * r,
            Math.sin(e) * r,
            Math.sin(a) * Math.cos(e) * r * 0.3,
          ),
        };
        g.add(s);
      }
      const core = glowSprite(burst[b]!, 24, 0.5);
      core.userData = { core: true };
      g.add(core);
      this.fireworks.add(g);
    }
    this.fireworks.visible = false;
    W.add(this.fireworks);

    if (host.software) liteMaterials(scene);
    for (const m of [this.ballGlow, this.flash]) m.material.blending = AdditiveBlending;
  }

  private paintBoard(runs: number, outs: number): void {
    const key = `${runs}:${outs}`;
    if (key === this.boardKey || !this.boardCanvas) return;
    this.boardKey = key;
    const g = this.boardCanvas.getContext("2d");
    if (!g) return;
    g.fillStyle = "#070B18"; // design-lint-ignore: 3D game art (board)
    g.fillRect(0, 0, 740, 260);
    g.fillStyle = "#E2C07A"; // design-lint-ignore: 3D game art (board)
    g.font = "italic 900 86px Archivo, system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("JOULZ PARK", 370, 110);
    g.fillStyle = "#22E4FF"; // design-lint-ignore: 3D game art (board)
    g.font = "800 54px Archivo, system-ui, sans-serif";
    g.fillText(`RUNS  ${runs}   OUTS  ${outs}`, 370, 200);
    this.boardTex.needsUpdate = true;
  }

  private buildZone(z: { x0: number; x1: number; y0: number; y1: number }): void {
    if (this.zone.children.length) return;
    const t = 0.012;
    for (const [w, h, x, y] of [
      [z.x1 - z.x0, t, (z.x0 + z.x1) / 2, z.y0],
      [z.x1 - z.x0, t, (z.x0 + z.x1) / 2, z.y1],
      [t, z.y1 - z.y0, z.x0, (z.y0 + z.y1) / 2],
      [t, z.y1 - z.y0, z.x1, (z.y0 + z.y1) / 2],
    ] as const) {
      const m = new Mesh(new PlaneGeometry(w, h), this.zoneM);
      m.position.set(x, y, 0);
      this.zone.add(m);
    }
    const fill = new Mesh(
      new PlaneGeometry(z.x1 - z.x0, z.y1 - z.y0),
      new MeshBasicMaterial({
        color: new Color("#FFFFFF"),
        transparent: true,
        opacity: 0.05,
        depthWrite: false,
      }),
    ); // design-lint-ignore: 3D game art (zone)
    fill.position.set((z.x0 + z.x1) / 2, (z.y0 + z.y1) / 2, 0);
    this.zone.add(fill);
  }

  private buildGaps(gaps: [number, number][], hot: number | null): void {
    const key = `${gaps.map((g) => g.join(":")).join(",")}|${hot ?? ""}`;
    if (key === this.gapKey) return;
    this.gapKey = key;
    for (const c of [...this.gapGroup.children]) {
      this.gapGroup.remove(c);
      (c as Mesh).geometry.dispose();
    }
    for (const [a, b] of gaps) {
      // From 190 ft to just short of the wall (the 2D renderer's), along the sim's spray.
      const pos: number[] = [];
      const idx: number[] = [];
      let n = 0;
      for (let sp = a; sp <= b; sp += 5) {
        const near = hr3dSpray(sp, 190, 0.05);
        const far = hr3dSpray(sp, hr5Fence(sp) - 12, 0.05);
        pos.push(near[0], near[1], near[2], far[0], far[1], far[2]);
        if (n > 0) idx.push((n - 1) * 2, n * 2, (n - 1) * 2 + 1, (n - 1) * 2 + 1, n * 2, n * 2 + 1);
        n++;
      }
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      const on = hot !== null && hot >= a && hot <= b;
      const m = new Mesh(g, on ? this.gapHotM : this.gapM);
      m.renderOrder = 2;
      this.gapGroup.add(m);
    }
  }

  draw(s: Readonly<HomerunState>, size: CanvasSize, ratio: number, nowMs: number): void {
    if (size.width <= 0 || size.height <= 0) return;
    const viewH = size.height / (size.width / 390);
    const lay = hr3dLayout(s);
    const cam = hr3dCamera(lay, viewH);
    // The reading aids' chips in the overlay go where this camera draws their field point (the overlay's rows run from
    // the world's crop: the same cut the 2D renderer makes).
    const crop = Math.max(0, Math.round(HOMERUN_WORLD_H - viewH));
    hr7Layer.project = (x, y, z) => {
      const p = project(cam, hr3d(x, y, z));
      return { x: p.x, y: p.y + crop };
    };
    if (lay) this.place(lay, nowMs);
    this.host.setCamera(cam);
    this.host.render(size.width, size.height, ratio);
  }

  private place(lay: NonNullable<ReturnType<typeof hr3dLayout>>, nowMs: number): void {
    const inn = lay.inn;
    this.paintBoard(inn.runs, inn.outs);
    // Zone, brighter while a pitch comes in.
    this.buildZone(lay.zone);
    this.zoneM.opacity = lay.zone.live ? 0.7 : 0.4;
    this.zone.visible = !lay.over;
    // The pitch: the sim's ball (its radius at its distance), its wake in its own colour, Easy's ring.
    this.ball.visible = !!lay.ball;
    this.ballGlow.visible = !!lay.ball;
    if (lay.ball) {
      this.ball.position.set(lay.ball.x, lay.ball.y, lay.ball.z);
      this.ball.scale.setScalar(lay.ball.r);
      this.ball.rotation.x = nowMs * 0.02;
      this.ballGlow.position.copy(this.ball.position);
      this.ballGlow.scale.setScalar(lay.ball.r * 4);
    }
    this.wakeM.color.set(WAKE[lay.kind] ?? WAKE[0]!);
    this.wake.forEach((m, i) => {
      const w = lay.wake[i];
      m.visible = !!w;
      if (w) {
        m.position.set(w.x, w.y, w.z);
        m.scale.setScalar(Math.max(0.005, w.r));
      }
    });
    this.ringMesh.visible = lay.ring > 0 && !!lay.ball;
    if (lay.ball && lay.ring > 0) {
      this.ringMesh.position.set(lay.ball.x, lay.ball.y, lay.ball.z + 0.02);
      this.ringMesh.scale.setScalar(lay.ring);
    }
    // The batter (his swing), his bat and the number on his back.
    const bp = swingPose(lay.swing, lay.loaded);
    setFigure(this.batter, bp.j);
    const root = this.batter.g;
    root.updateMatrixWorld();
    const H = root.localToWorld(new Vector3(...bp.hands));
    const D = new Vector3(...bp.batDir).normalize().transformDirection(root.matrixWorld);
    this.bat.position.copy(H).add(D.clone().multiplyScalar(0.36));
    this.bat.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), D);
    const back = root.localToWorld(new Vector3(...bp.j.chest).add(new Vector3(-0.17, 0.02, -0.05)));
    this.number.position.copy(back);
    this.number.lookAt(back.clone().add(new Vector3(0, 0, 1)));
    // The pitcher.
    setFigure(this.pitcher, pitcherPose(lay.pitcher));
    // Fielders (bigger in the outfield, as the gallery draws them) facing the plate.
    lay.fielders.forEach((f, i) => {
      const fig = this.fielders[i];
      if (!fig) return;
      fig.g.position.set(f.x, 0, f.z);
      fig.g.lookAt(0, 0, 0);
      fig.g.scale.setScalar(f.deep ? 1.8 : 1.3);
      setFigure(
        fig,
        f.catching
          ? Object.assign(standing(0.22, 0.05), {
              haL: [0.12, 2.0, 0.2],
              haR: [-0.12, 2.0, 0.2],
              elL: [0.22, 1.7, 0.1],
              elR: [-0.22, 1.7, 0.1],
            } as Partial<Joints>)
          : standing(0.22, 0.12),
      );
    });
    this.buildGaps(lay.gaps, lay.hot);
    // Runners.
    this.runners.forEach((fig, i) => {
      const r = lay.runners[i];
      fig.g.visible = !!r;
      if (!r) return;
      fig.g.position.set(r.x, 0, r.z);
      setFigure(fig, r.run ? runPose(nowMs * 0.02) : standing(0.2, 0.1));
      fig.g.scale.setScalar(1.3);
    });
    // The batted ball, its trail, the flash and the landing ring.
    this.batted.visible = !!lay.batted;
    if (lay.batted) this.batted.position.set(lay.batted.x, lay.batted.y, lay.batted.z);
    if (lay.trail.length > 1) {
      this.trail.geometry.dispose();
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(lay.trail.flat(), 3));
      this.trail.geometry = g;
      this.trail.visible = true;
    } else this.trail.visible = false;
    this.flash.visible = lay.flash > 0;
    if (lay.flash > 0) {
      this.flash.position.set(0, 0.8, 0.1);
      this.flash.scale.setScalar(0.6 + 1.6 * lay.flash);
      this.flash.material.opacity = lay.flash;
    }
    this.landing.visible = !!lay.landing;
    if (lay.landing) {
      this.landing.position.set(lay.landing.x, 0.08, lay.landing.z);
      (this.landing.material as MeshBasicMaterial).color.set(
        lay.landing.homer ? "#F2C75C" : "#FFFFFF",
      ); // design-lint-ignore: 3D game art (landing)
    }
    // Fireworks.
    this.fireworks.visible = lay.fireworks !== null;
    if (lay.fireworks !== null) {
      for (const g of this.fireworks.children) {
        const b = (g.userData as { b: number }).b;
        const t = ((lay.fireworks + b * 23) % 70) / 70;
        for (const c of g.children) {
          const u = c.userData as { dir?: Vector3; core?: boolean };
          const sp = c as Sprite;
          if (u.core) {
            sp.material.opacity = Math.max(0, 0.6 * (1 - t * 2));
            continue;
          }
          if (u.dir)
            sp.position
              .copy(u.dir)
              .multiplyScalar(0.3 + t * 1.2)
              .add(new Vector3(0, -t * t * 8, 0));
          sp.material.opacity = Math.max(0, 1 - t);
        }
      }
    }
    // The finish: a little brighter on a win, the lights down a little on a loss (the overlay draws the dim and edge).
    const L = HR_LEVEL_SETTINGS[inn.level];
    void L;
    this.host.renderer.toneMappingExposure = lay.over ? (lay.win ? 1.12 : 0.8) : 1;
  }

  overlay(ctx: CanvasRenderingContext2D, s: Readonly<HomerunState>, size: CanvasSize): void {
    hr7Layer.overlay = true;
    try {
      drawHomerunArt(ctx, s as HomerunState, size);
    } finally {
      hr7Layer.overlay = false;
    }
  }

  dispose(): void {
    hr7Layer.project = null;
    this.disposeLights();
    for (const t of this.textures) t.dispose();
    this.host.dispose();
  }
}

export const threeView: ThreeViewModule<HomerunState> = {
  supports: (s) => (s.rev ?? 0) >= HOMERUN_REV_7 && !!s.inn,
  preload: () => Promise.resolve(),
  async create(canvas, state, onLost) {
    // homerunRev 9 plays in the signed night park (December 2026); older rounds keep the park they were played in.
    if (state.inn && HR_LEVEL_SETTINGS[state.inn.level].v9) return (await import("./homerun3dPark")).createHomerunPark(canvas, onLost);
    const host = createHost(canvas, onLost);
    if (!host) return null;
    try {
      return new HomerunView(host);
    } catch (e) {
      host.dispose();
      throw e;
    }
  },
};
