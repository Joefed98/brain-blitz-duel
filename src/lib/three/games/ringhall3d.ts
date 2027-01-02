/**
 * Ringer's signed funfair cabinet in 3D (alleyRollRev 4; Dec 2026; display only, never read by the sim): the signed mock-up's
 * own cabinet, sign, wheel and cups (Blender; scripts/three-art/sports_a) on its own baked light, seen by the 2D look's own
 * camera and frame (ringerLook.renderer.ts), so a cup and a touch are at the same place either way. Every target stands where
 * the sim has it, at the sim's own size. The lights laid over the whole picture are the 2D look's (drawRingerLookOver).
 */
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, DoubleSide, DynamicDrawUsage, Group, InstancedMesh,
  Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, RepeatWrapping, SphereGeometry, TorusGeometry, Vector3, type Material, type MeshPhysicalMaterial, type Object3D, type Sprite,
} from "three";
import { AR2_POCKETS, AR_BALLS, AR_BALL_R, AR_BOARD_HALF, AR_LANE_HALF, type ArState } from "@/lib/arcade/alleyroll";
import type { CanvasSize } from "@/lib/arcade/engine";
import { clamp01, footed, mix, ramp, smooth } from "@/lib/arcade/lookKit.renderer";
import { RINGER_BULBS, RINGER_LAMPS } from "@/lib/arcade/ringerLookPlan.data";
import {
  RL_BURST, RL_GATE_SCALE, RL_MODEL, drawRingerLookOver, rlBallsNow, drawRingerLookGlow, rlBoard, rlBulb, rlCamera, rlChevrons, rlCupsNow, rlFacts, rlFrame, rlGateUp, rlLane, rlPocketLit, type RlFacts,
} from "@/lib/arcade/ringerLook.renderer";
import { rl5Frame, rlFeel } from "@/lib/arcade/ringerFeel.renderer";
import { RESIN } from "./ringerResin.data";
import { r3NewView } from "@/lib/arcade/ringer3.renderer";
import { AR3_LANES, AR3_LANE_Y0, AR3_LANE_Y1, AR3_PIN_Y, AR3_RING_CY, AR3_RING_CUPS, AR3_RING_H, ar3LaneLit, type Ar3State } from "@/lib/arcade/ringer3";
import { r3Live } from "@/lib/arcade/ringer3.renderer";
import type { ThreeHost } from "../host";
import type { ThreeView } from "../view";
import { b, framed, LookKit, PaintLayer, type LookParts } from "./lookKit3d";

/* design-lint-ignore-start: 3D game art (the signed cabinet's own colours) */
const [BLUE, GOLD, WARM, CYAN, MAGENTA] = ["#1257ff", "#ffb52e", "#ffcf87", "#2fe2ff", "#ff3fa0"];
/* design-lint-ignore-end */
const { P, TH } = RL_MODEL;
const BALL = AR_BALL_R / P;
const ENV_SCALE = 8;
/** The wheel's half width as modelled, and as it is with one ring of cups; the cups' modelled rim, and where each was built. */
const [WIDE, ONE, RIM] = [79, 57, 17];
const CUP_AT = { goldcup: 90, plaincup: 210 } as const;
/** The inner wheel lies over the outer one's cups. */
const INNER = AR3_RING_CUPS + 1;
const v3 = (p: readonly [number, number, number]) => new Vector3(...p);
const [X, V, N] = [new Vector3(1, 0, 0), b(0, Math.cos(TH), Math.sin(TH)), b(0, -Math.sin(TH), Math.cos(TH))];
/** The board's own frame at a point of it: across, up the board, off it. */
const boardAt = (x: number, y: number) => new Matrix4().makeBasis(X, V, N).setPosition(v3(rlBoard(x, y)));

/**
 * The wheel's cups stand closer than they are wide, so each is laid over the ones behind it, as a painter would: a piece's
 * level brings all of it nearer in the depth buffer, and it still hides its own far side.
 */
const LEVEL = 12_000;
function raise(o: Object3D, level: () => number): void {
  o.traverse((m) => {
    m.onBeforeRender = (_r, _s, _c, _g, mat) => {
      mat.polygonOffset = true;
      mat.polygonOffsetFactor = 0;
      mat.polygonOffsetUnits = -LEVEL * level();
    };
  });
}

class RingHall implements ThreeView<ArState> {
  private readonly kit: LookKit;
  private readonly wheel = new Group();
  private readonly faces: { mesh: Mesh; ring: number }[] = [];
  private readonly outer: Object3D[] = [];
  private readonly chevrons: { mesh: Mesh; count: number; r: number; dir: number }[] = [];
  private readonly cups: { at: Group; gold: Mesh; plain: Mesh; lit: Object3D[]; mats: { opacity: number }[][]; level: number }[] = [];
  private readonly bulbs: InstancedMesh;
  private readonly bulbGlow: InstancedMesh;
  private readonly lamps: { ball: Mesh; glow: Sprite }[] = [];
  private readonly lampMats: { off: Material; on: Material };
  private readonly strips: { lit: MeshPhysicalMaterial; mesh: Object3D[]; pool: MeshBasicMaterial }[] = [];
  private readonly pockets: { side: number; mats: { opacity: number }[]; on: Object3D[] }[] = [];
  readonly balls: Mesh[] = [];
  private readonly ballMat: MeshPhysicalMaterial;
  private readonly shades: Mesh[] = [];
  private readonly wakes: Sprite[] = [];
  readonly pin = new Group();
  private readonly gate = new Group();
  private gateShade?: Mesh;
  private readonly glow: PaintLayer;
  private readonly tickets = new Group();
  private readonly ribbon: Mesh;
  private readonly slot = new Group();
  private readonly burst: Mesh[] = [];
  private readonly turn = new Quaternion();
  private readonly tint = new Color();
  private readonly at = new Matrix4();

  constructor(
    private readonly host: ThreeHost,
    parts: LookParts,
    state: Readonly<Ar3State>,
  ) {
    const kit = (this.kit = new LookKit(host, parts));
    this.glow = new PaintLayer(kit, "add", 60);
    const { scene } = host;
    kit.panorama(parts.pictures["env"], ENV_SCALE, 1.05);
    const [room, ring] = [kit.light(parts.pictures["light"]), kit.light(parts.pictures["ring"])];
    const gain = { value: 0.94 };
    const share: Readonly<Record<string, number>> = { dais: 0.3, face: 0.45, navy: 0.35, s1: 0.45, s2: 0.45, s3: 0.45, s4: 0.45, maple: 0.6 };
    const lit = (name: string, light: typeof room) =>
      kit.prop(name, (m, n) => {
        if (n === "signglow" || name === "sign") m.emissiveIntensity = Math.min(m.emissiveIntensity, 1.05);
        if (m.emissiveIntensity > 1) m.emissiveIntensity = Math.min(m.emissiveIntensity, 1.6);
        if (m.map) m.map.anisotropy = 4;
        if (share[n] !== undefined) kit.dim(m, share[n]!);
        return light ? kit.baked(m, light, { gain, ...(n === "cupin" ? { floor: 1.5 } : {}) }) : m;
      });
    for (const n of ["cab", "cabpics", "sign", "neon"]) scene.add(lit(n, room));
    const key = new DirectionalLight("#fff0d8", 2);
    key.position.copy(b(-0.9, -0.6, 3));
    scene.add(key, key.target);

    // the wheel, in the board's own frame at its middle
    this.wheel.matrixAutoUpdate = false;
    const mid = boardAt(0, AR3_RING_CY);
    const home = mid.clone().invert();
    /** A model cut free of where it was built. */
    const local = (m: Mesh, from: Matrix4) => {
      m.geometry = kit.own(m.geometry.clone().applyMatrix4(from));
      return m;
    };
    const two = state.r3.rings.length > 1;
    this.wheel.matrix.copy(mid).scale(new Vector3(1, 1, 1).multiplyScalar(two ? 1 : ONE / WIDE));
    const piece = (n: string) => local(lit(n, ring), home);
    this.wheel.add(piece("arim"));
    this.faces.push({ mesh: piece("atop"), ring: two ? 1 : 0 });
    this.chevrons.push(this.chevronRing(WIDE / P - 0.03, 0.29, 24));
    if (two) {
      const brim = piece("brim");
      this.faces.push({ mesh: piece("btop"), ring: 0 });
      this.chevrons.push(this.chevronRing(38 / P - 0.03, 0.325, 12));
      this.wheel.add(brim);
      raise(brim, () => INNER);
      raise(this.faces[1]!.mesh, () => INNER);
      raise(this.chevrons[1]!.mesh, () => INNER + 0.5);
    }
    raise(this.chevrons[0]!.mesh, () => 0.5);
    const hub = piece("hub");
    raise(hub, () => INNER);
    if (!two) hub.scale.setScalar((0.92 * WIDE) / ONE);
    this.wheel.add(...this.faces.map((f) => f.mesh), ...this.chevrons.map((c) => c.mesh), hub);
    const drop = kit.shade(1, "#28080a", 0.62);
    drop.renderOrder = 1;
    drop.applyMatrix4(boardAt(0, AR3_RING_CY));
    const R = (two ? WIDE : ONE) / P;
    drop.scale.set(R * 1.24, R * 1.22, 1);
    drop.position.copy(v3(rlBoard(0, AR3_RING_CY - R * P * 0.2, 0, 0.012)));
    (drop.material as MeshBasicMaterial).depthTest = true;
    scene.add(this.wheel, drop);

    // the cups: each a gold and a plain one, the sim's rim for the level
    const k = (state.r3.catchR + AR_BALL_R) / RIM;
    const cupModel = (n: keyof typeof CUP_AT) => {
      const a = (CUP_AT[n] * Math.PI) / 180;
      return local(lit(n, ring), boardAt(58 * Math.cos(a), AR3_RING_CY + 58 * Math.sin(a)).invert());
    };
    const [gold, plain] = [cupModel("goldcup"), cupModel("plaincup")];
    const rim = 60 / P;
    const k17 = 0.129 / 0.198;
    const count = rlCupsNow(state).length;
    for (let i = 0; i < count; i++) {
      const at = new Group();
      at.matrixAutoUpdate = false;
      const body = new Group();
      body.scale.set(k, k, 1);
      const [g, p] = [gold.clone(), plain.clone()];
      const shade = kit.shade(1, "#1e0208", 0.5);
      shade.renderOrder = 1;
      (shade.material as MeshBasicMaterial).depthTest = true;
      const r = (RIM * k) / P;
      shade.scale.set(r * 1.45, r * 1.4, 1);
      shade.position.set(r * 0.16, -r * 0.4, (two ? (i < AR3_RING_CUPS ? 0.3075 : 0.2725) : (0.2725 * ONE) / WIDE) + 0.006);
      body.add(g, p);
      const lights: Object3D[] = [];
      const mats: { opacity: number }[][] = [];
      for (const [c1, c2, c3] of [["#ffcf6a", "#ffd98a", "#ffcf6a"], ["#ffb020", GOLD!, GOLD!]] as const) {
        const [a1, a2] = [kit.pool(new Vector3(0, 0, rim - 0.13), 0.36 * k17 * k, c1, 1, new Vector3(0, 0, 1)), kit.pool(new Vector3(0, 0, rim - 0.129), 0.3 * k17 * k, c2, 0.6, new Vector3(0, 0, 1))];
        const a3 = kit.glow(new Vector3(0, 0, rim + 0.02), 0.62 * k17 * k, c3, 0.42);
        lights.push(a1, a2, a3);
        for (const o of [a1, a2, a3]) o.renderOrder = 7;
        mats.push([a1.material as MeshBasicMaterial, a2.material as MeshBasicMaterial, a3.material]);
      }
      at.add(shade, body, ...lights);
      const cup = { at, gold: g, plain: p, lit: lights, mats, level: 0 };
      raise(shade, () => cup.level - 0.4);
      raise(body, () => cup.level);
      for (const o of lights) raise(o, () => cup.level + 0.4);
      this.cups.push(cup);
      scene.add(at);
    }

    // the chase of bulbs, and their light turned to the camera
    const bulbs = RINGER_BULBS.map((q) => b(q[0], q[1], q[2]));
    this.bulbs = new InstancedMesh(kit.own(new SphereGeometry(0.027, 12, 8)), kit.lit("#ffffff"), bulbs.length);
    this.bulbGlow = new InstancedMesh(kit.own(new PlaneGeometry(1, 1)), kit.own(new MeshBasicMaterial({ map: kit.softMap(), transparent: true, blending: AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false })), bulbs.length);
    this.bulbGlow.renderOrder = 20;
    this.bulbGlow.frustumCulled = this.bulbs.frustumCulled = false;
    bulbs.forEach((p, i) => this.bulbs.setMatrixAt(i, this.at.makeTranslation(p)));
    kit.owned.push(this.bulbs, this.bulbGlow);
    scene.add(this.bulbs, this.bulbGlow);
    this.turn.setFromRotationMatrix(new Matrix4().lookAt(v3(rlCamera().pose.eye), v3(rlCamera().pose.target), new Vector3(0, 1, 0)));

    // the nine lamps
    this.lampMats = { off: kit.std("#0b1230", 0.1, 0, { clearcoat: 1 }), on: kit.std("#1050ff", 0.08, 0, { emissive: "#1a62ff", emissiveIntensity: 1.25, clearcoat: 1 }) };
    const lampGeo = kit.own(new SphereGeometry(0.071, 20, 14));
    for (const [x, y, z] of RINGER_LAMPS) {
      const ball = new Mesh(lampGeo, this.lampMats.off);
      ball.position.copy(b(x, y, z));
      const glow = kit.glow(ball.position.clone().addScaledVector(N, 0.05), 0.42, "#3a7bff", 0.75, false);
      this.lamps.push({ ball, glow });
      scene.add(ball, glow);
    }

    // the neon's halos
    const lh = AR_LANE_HALF / P;
    const bd = (x: number, v: number, n: number) => v3(rlBoard(x * P, v * P, 0, n));
    for (const s of [-1, 1]) {
      scene.add(kit.halo(bd(s, 0.05, 0.27), bd(s, 2.26, 0.27), 0.11, CYAN!, 0.75));
      scene.add(kit.halo(b(s * (lh - 0.008), -3.3, 0.05), b(s * (lh - 0.008), 0.9, 0.05), 0.13, MAGENTA!, 0.7));
    }
    scene.add(kit.glow(b(0, 1.22 + 3.08 * Math.cos(TH), 0.28 + 3.1 * Math.sin(TH)), 2.3, "#ff4f9a", 0.32, false));
    this.speedLanes();
    for (const q of AR2_POCKETS) {
      const at = bd(q.x / P, q.y / P, 0);
      const p = kit.pool(at.clone().addScaledVector(N, 0.02), 0.4, "#23ffb0", 1, N);
      const g = kit.glow(at.clone().addScaledVector(N, 0.12), 0.58, "#23ffb0", 0.5);
      this.pockets.push({ side: Math.sign(q.x), mats: [p.material as MeshBasicMaterial, g.material], on: [p, g] });
      scene.add(p, g);
    }

    // balls: two at most show at once; each over its own soft shade
    this.ballMat = kit.std(0xffffff, 0.07, 0, { vertexColors: true, clearcoat: 1, clearcoatRoughness: 0.02, emissive: "#0a3cff", emissiveIntensity: 0.22, transparent: true });
    kit.dim(this.ballMat, 1.5);
    const ballGeo = kit.own(new SphereGeometry(BALL, 36, 24));
    const grain = atob(RESIN);
    const colours = new Float32Array(grain.length * 3);
    const base = new Color(BLUE!), pearl = new Color(CYAN!), tint = new Color();
    for (let i = 0; i < grain.length; i++) {
      tint.copy(base).lerp(pearl, 0.38 * grain.charCodeAt(i) / 255).toArray(colours, i * 3);
    }
    ballGeo.setAttribute("color", new BufferAttribute(colours, 3));
    for (let i = 0; i < 3; i++) {
      const m = new Mesh(ballGeo, i ? kit.dim(kit.own(this.ballMat.clone()), 1.5) : this.ballMat);
      m.renderOrder = 10;
      const sh = kit.shade(1, "#0e0602", 1);
      sh.renderOrder = 8;
      this.balls.push(m);
      raise(m, () => (m.userData["over"] ? 40 : 0));
      this.shades.push(sh);
      scene.add(sh, m);
    }
    for (let i = 0; i < 6; i++) {
      const w = kit.spot("#82f0ff");
      w.renderOrder = 9;
      this.wakes.push(w);
      scene.add(w);
    }
    this.buildPinAndGate(lh);
    this.ribbon = this.buildTickets();
    scene.add(this.pin, this.gate, this.tickets);
  }

  /** The two speed lanes, where the sim has them: dark glass, its chevrons lit or not, a brass frame. */
  private speedLanes(): void {
    const { kit } = this;
    const { scene } = this.host;
    const chev = (lit: boolean) =>
      kit.canvas(128, 384, (g) => {
        g.scale(0.5, 0.5);
        g.fillStyle = "#04161f";
        g.fillRect(0, 0, 256, 768);
        for (let i = 0; i < 5; i++) {
          const y = 686 - i * 151;
          const a = lit ? 0.62 + 0.38 * (i / 4) : 0.19;
          g.strokeStyle = lit ? `rgba(${70 + 80 * (i / 4)},235,255,${a})` : `rgba(40,160,190,${a})`;
          g.lineWidth = 46;
          g.beginPath();
          g.moveTo(26, y + 52);
          g.lineTo(128, y - 38);
          g.lineTo(230, y + 52);
          g.stroke();
        }
      });
    const brass = kit.std("#ffb93c", 0.2, 1);
    for (const l of AR3_LANES) {
      const x = (l.x0 + l.x1) / 2 / P;
      const w = (l.x1 - l.x0) / P;
      const [z0, z1] = [rlLane(0, AR3_LANE_Y0)[2], rlLane(0, AR3_LANE_Y1)[2]];
      const deep = Math.abs(z1 - z0);
      const z = (z0 + z1) / 2;
      const strip = (lit: boolean) => {
        const m = kit.std("#02080c", 0.25, 0, { emissive: "#ffffff", emissiveMap: chev(lit), emissiveIntensity: lit ? 1.35 : 0.85 });
        if (!m.emissiveMap) m.emissive.set(lit ? "#2a8c9c" : "#0a2c38");
        kit.dim(m, 0.12);
        const p = kit.mesh(new PlaneGeometry(w, deep), m);
        p.rotation.x = -Math.PI / 2;
        p.position.set(x, lit ? 0.0055 : 0.003, z);
        scene.add(p);
        return p;
      };
      strip(false);
      const on = strip(true);
      on.name = "strip";
      const pool = kit.pool(new Vector3(x, 0.012, z - 0.06), 0.62, CYAN!, 0.42);
      pool.scale.y = 1.7;
      scene.add(pool);
      this.strips.push({ lit: on.material as MeshPhysicalMaterial, mesh: [on, pool], pool: pool.material as MeshBasicMaterial });
      for (const [fw, h, dx, dz] of [[0.018, deep + 0.036, -w / 2 - 0.009, 0], [0.018, deep + 0.036, w / 2 + 0.009, 0], [w + 0.036, 0.018, 0, deep / 2 + 0.009], [w + 0.036, 0.018, 0, -deep / 2 - 0.009]] as const) {
        const e = kit.mesh(new BoxGeometry(fw, 0.012, h), brass);
        e.position.set(x + dx, 0.005, z + dz);
        scene.add(e);
      }
    }
  }

  private buildPinAndGate(lh: number): void {
    const { kit } = this;
    const pale = kit.std("#ffe6ae", 0.2, 1);
    const r = 5 / P;
    const post = kit.mesh(new CylinderGeometry(r, r, 0.17, 20), pale);
    post.position.y = 0.085;
    const top = kit.mesh(new SphereGeometry(r, 18, 12), pale);
    top.position.y = 0.17;
    const foot = kit.shade(0.1, "#0e0602", 0.5);
    (foot.material as MeshBasicMaterial).depthTest = true;
    foot.rotation.x = -Math.PI / 2;
    foot.position.set(0.03, 0.006, 0);
    foot.scale.y = 0.06;
    this.pin.add(foot, post, top);
    // the gate comes down lit while the cabinet goes dark, so it shines through the dusk laid over the picture
    const lit = (c: string, rough: number, metal: number, glow: string, more = {}) => kit.std(c, rough, metal, { emissive: glow, emissiveIntensity: 1, ...more });
    const [chrome, lacquer, brass] = [lit("#eef2fa", 0.12, 1, "#8a6f6c"), lit("#c01034", 0.25, 0, "#8a0820", { clearcoat: 1 }), lit("#ffb93c", 0.16, 1, "#7a4a08")];
    const under = kit.shade(1, "#02020a", 0.6);
    under.rotation.x = -Math.PI / 2;
    under.position.set(0, 0.004, 0.07);
    under.scale.set(lh * 1.1, 0.11, 1);
    // The shutter spans the cabinet after play, including the two trim strips.
    this.gate.scale.x = RL_GATE_SCALE;
    this.gate.add(under);
    this.gateShade = under;
    const h = 0.44;
    const bar = kit.own(new CylinderGeometry(0.019, 0.019, h, 14));
    for (let i = 0; i < 9; i++) {
      const m = new Mesh(bar, chrome);
      m.position.set(-lh + 0.05 + (i * (2 * lh - 0.1)) / 8, h / 2, 0);
      this.gate.add(m);
    }
    const rail = kit.mesh(new CapsuleGeometry(0.05, 2 * lh - 0.1, 8, 20), lacquer);
    rail.rotation.z = Math.PI / 2;
    rail.position.y = h + 0.02;
    this.gate.add(rail);
    const cuff = kit.own(new TorusGeometry(0.053, 0.011, 8, 24));
    for (const x of [-lh + 0.05, lh - 0.05]) {
      const e = new Mesh(cuff, brass);
      e.rotation.y = Math.PI / 2;
      e.position.set(x, h + 0.02, 0);
      this.gate.add(e);
    }
  }

  /** One chevron ring: its shapes lie on the wheel's face and only their light changes. */
  private chevronRing(r: number, n: number, count: number) {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(count * 18), 3));
    g.setAttribute("color", new BufferAttribute(new Float32Array(count * 24), 4).setUsage(DynamicDrawUsage));
    g.setIndex(Array.from({ length: count }, (_, i) => [0, 1, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5].map((v) => i * 6 + v)).flat());
    const mesh = this.kit.mesh(g, this.kit.own(new MeshBasicMaterial({ vertexColors: true, transparent: true, side: DoubleSide, toneMapped: false })));
    mesh.position.z = n;
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    return { mesh, count, r, dir: 0 };
  }
  private layChevrons(c: RingHall["chevrons"][number], dir: number, on: (i: number) => string): void {
    const p = c.mesh.geometry.getAttribute("position") as BufferAttribute;
    const col = c.mesh.geometry.getAttribute("color") as BufferAttribute;
    if (c.dir !== dir) {
      c.dir = dir;
      const size = 0.024;
      for (let i = 0; i < c.count; i++) {
        const a = (i / c.count) * Math.PI * 2;
        const [ux, uy] = [Math.cos(a), Math.sin(a)];
        const [tx, ty] = [-uy * dir * size, ux * dir * size];
        ([[-1, 1], [0, 1], [1, 0], [0, -1], [-1, -1], [0, 0]] as const).forEach(([t, o], j) => p.setXYZ(i * 6 + j, ux * (c.r + o * size) + tx * t, uy * (c.r + o * size) + ty * t, 0));
      }
      p.needsUpdate = true;
    }
    for (let i = 0; i < c.count; i++) {
      const k = on(i);
      this.tint.set(k || "#4a240a");
      for (let j = 0; j < 6; j++) col.setXYZW(i * 6 + j, this.tint.r, this.tint.g, this.tint.b, k ? 1 : 0.78);
    }
    col.needsUpdate = true;
  }

  /** The win's tickets: the slot, the long ribbon that folds down the lane, and the loose ones thrown out. */
  private buildTickets(): Mesh {
    const { kit } = this;
    const map = kit.canvas(512, 128, (g) => {
      g.scale(0.5, 0.5);
      for (let i = 0; i < 4; i++) {
        const x = i * 256;
        g.fillStyle = "#ffb21e";
        g.fillRect(x, 0, 256, 256);
        g.strokeStyle = g.fillStyle = "#c2182e";
        g.lineWidth = 9;
        g.strokeRect(x + 20, 22, 216, 212);
        g.beginPath();
        for (let k = 0; k < 10; k++) {
          const r = k % 2 ? 34 : 78;
          const a = -Math.PI / 2 + (k * Math.PI) / 5;
          g.lineTo(x + 128 + r * Math.cos(a), 128 + r * Math.sin(a));
        }
        g.fill();
        g.fillStyle = "#8a5200";
        for (let k = 0; k < 12; k++) g.fillRect(x - 2, 6 + k * 21, 4, 12);
      }
    });
    if (map) map.wrapS = RepeatWrapping;
    const paper = kit.std(map ? "#ffe2a6" : "#ffb21e", 0.45, 0, { map, side: DoubleSide, clearcoat: 0.3 });
    const way: Vector3[] = [[-0.05, 1.36, 0.3], [-0.05, 1.2, 0.36], [-0.05, 1.02, 0.22], [-0.04, 0.86, 0.09], [-0.02, 0.62, 0.03]].map(([x, y, z]) => b(x!, y!, z!));
    for (let i = 0; i < 9; i++) {
      const d = i % 2 ? -1 : 1;
      const [y, z, w, cx] = [0.42 - i * 0.11, 0.035 + i * 0.012, 0.4 + 0.06 * Math.sin(i * 2.1), 0.04 * Math.sin(i * 1.7)];
      way.push(b(cx + d * w * 0.55, y + 0.05, z + 0.05), b(cx + d * w, y - 0.01, z + 0.13 + 0.03 * Math.cos(i)), b(cx + d * w * 0.8, y - 0.08, z + 0.2), b(cx + d * w * 0.1, y - 0.09, z + 0.07));
    }
    // Curl the end back onto the folded tickets instead of trailing off the machine.
    way.push(b(-0.19, -0.51, 0.28), b(-0.25, -0.39, 0.34), b(-0.09, -0.31, 0.32));
    const curve = new CatmullRomCurve3(way, false, "centripetal");
    const n = 420;
    const long = curve.getLength();
    const hw = 0.125;
    const [pos, uv, ix]: [number[], number[], number[]] = [[], [], []];
    const side = new Vector3(1, 0, 0);
    for (let i = 0; i <= n; i++) {
      const [p, tan] = [curve.getPointAt(i / n), curve.getTangentAt(i / n)];
      // the ribbon's width stays near level: across the lane while it falls, up the lane where it folds
      const flat = Math.abs(tan.x);
      const want = new Vector3(1 - flat, 0, -flat * Math.sign(tan.x || 1)).normalize();
      const w = want.sub(tan.clone().multiplyScalar(want.dot(tan))).normalize();
      if (w.dot(side) < 0) w.negate();
      side.lerp(w, 0.2).normalize();
      const sd = side.clone().sub(tan.clone().multiplyScalar(side.dot(tan))).normalize();
      for (const q of [-1, 1]) {
        const v = p.clone().addScaledVector(sd, q * hw);
        pos.push(v.x, Math.max(v.y, 0.012), v.z);
        uv.push(((i / n) * long) / (hw * 2) / 4, q < 0 ? 0 : 1);
      }
      if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    const ribbon = kit.mesh(g, paper);
    const under = kit.shade(1, "#0e0602", 0.42);
    (under.material as MeshBasicMaterial).depthTest = true;
    under.renderOrder = 3;
    under.rotation.x = -Math.PI / 2;
    under.position.copy(b(0, -0.08, 0.009));
    under.scale.set(0.78, 0.95, 1);
    ribbon.add(under);
    for (const [w, h, d, m] of [[0.42, 0.13, 0.1, kit.std("#ffb93c", 0.16, 1)], [0.32, 0.045, 0.102, kit.std("#120408", 0.6)]] as const) this.slot.add(kit.mesh(new BoxGeometry(w, h, d), m));
    this.slot.position.copy(b(-0.05, 1.36, 0.335));
    const one = kit.own(new PlaneGeometry(0.25, 0.25));
    const u = one.getAttribute("uv") as BufferAttribute;
    for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * 0.25);
    const loose = kit.lit("#ffffff");
    if (map) loose.map = map;
    else loose.color.set("#ffb21e");
    loose.side = DoubleSide;
    loose.depthTest = false;
    loose.transparent = true;
    for (let i = 0; i < RL_BURST.length; i++) {
      const m = new Mesh(one, loose);
      m.renderOrder = 30;
      this.burst.push(m);
      this.tickets.add(m);
    }
    this.tickets.add(ribbon, this.slot);
    return ribbon;
  }

  private layTickets(win: boolean, t: number): void {
    this.tickets.visible = win && t > 100;
    if (!this.tickets.visible) return;
    const g = this.ribbon.geometry;
    const total = g.index!.count;
    // it feeds out quickly at first and slower as it folds, as the 2D look's stages do
    const run = clamp01((t - 420) / 1500);
    const stages = [0, 0.12, 0.26, 0.42, 0.6, 0.8, 1];
    const at = run * 6;
    const i = Math.min(5, Math.floor(at));
    this.ribbon.visible = run > 0;
    g.setDrawRange(0, Math.round((total / 6) * mix(stages[i]!, stages[i + 1]!, at - i)) * 6);
    const under = this.ribbon.children[0]!;
    ((under as Mesh).material as MeshBasicMaterial).opacity = 0.42 * smooth((run - 0.3) / 0.6);
    this.slot.scale.x = Math.max(0.001, ramp(t, 120, 380));
    const px = RL_MODEL.slotPx;
    const from = v3([-0.05, 0.36, -1.3]);
    const [rx, ry] = [new Vector3(1, 0, 0).applyQuaternion(this.turn), new Vector3(0, 1, 0).applyQuaternion(this.turn)];
    RL_BURST.forEach(([dx, up, turn, start], j) => {
      const m = this.burst[j]!;
      const k = (t - start) / 1000;
      const rise = up * 4.6 * k - up * 7.4 * k * k;
      m.visible = k > 0 && rise > -640;
      if (!m.visible) return;
      m.position.copy(from).addScaledVector(rx, (dx * k * 1.5) / px).addScaledVector(ry, rise / px);
      m.quaternion.copy(this.turn).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -turn * k * 2.4));
      m.scale.set(0.82, 0.82 * Math.max(0.24, Math.abs(Math.cos(k * 8 + j))), 1);
    });
  }

  /** Every piece where this state has it. */
  place(s: Ar3State, view: ReturnType<typeof r3NewView>): RlFacts {
    const f = rlFacts(s, view, false);
    const { fin, turned } = f;
    const lost = fin && !fin.win ? fin : null;
    const angle = (i: number) => rlChevrons(s, i, turned, !!s.ended);
    for (const face of this.faces) face.mesh.rotation.z = angle(face.ring).turn;
    this.chevrons.forEach((c, i) => {
      const q = angle(i === 0 ? this.faces[0]!.ring : 0);
      this.layChevrons(c, q.dir, (j) => q.colour(j));
    });
    const cups = rlCupsNow(s, f);
    // the outer ring's cups, far to near, then the inner wheel, then its own
    [cups.slice(AR3_RING_CUPS).map((q, i) => ({ y: q.y, i: i + AR3_RING_CUPS })), cups.slice(0, AR3_RING_CUPS).map((q, i) => ({ y: q.y, i }))].forEach((ring, k) =>
      ring.sort((a, c) => c.y - a.y).forEach((q, at) => (this.cups[q.i]!.level = at + 1 + (k ? INNER : 0))),
    );
    cups.forEach((q, i) => {
      const c = this.cups[i]!;
      c.at.matrix.copy(boardAt(q.x, q.y));
      c.at.matrixWorldNeedsUpdate = true;
      c.gold.visible = q.gold;
      c.plain.visible = !q.gold;
      c.lit.forEach((o, j) => (o.visible = q.lit > 0.01 && (j >= 3) === q.gold));
      [1, 0.6, 0.42].forEach((a, j) => (c.mats[q.gold ? 1 : 0]![j]!.opacity = a * q.lit));
    });
    // bulbs and lamps
    RINGER_BULBS.forEach((_, i) => {
      const on = rlBulb(i, s.tick + f.on, fin);
      this.bulbs.setColorAt(i, this.tint.set("#ffd694").multiplyScalar(0.42 + 0.81 * on));
      const k = 0.27 * (0.4 + 0.6 * on);
      const [x, y, z] = RINGER_BULBS[i]!;
      this.bulbGlow.setMatrixAt(i, this.at.compose(b(x, y, z), this.turn, new Vector3(k, k, k)));
      this.bulbGlow.setColorAt(i, this.tint.set(WARM!).multiplyScalar(0.8 * (0.15 + 0.8 * on * on)));
    });
    this.bulbs.instanceColor!.needsUpdate = this.bulbGlow.instanceColor!.needsUpdate = this.bulbGlow.instanceMatrix.needsUpdate = true;
    const dim = lost ? ramp(lost.t, 150, 900) : 0;
    this.lamps.forEach(({ ball, glow }, i) => {
      const on = i < AR_BALLS - s.balls.length;
      ball.material = on ? this.lampMats.on : this.lampMats.off;
      glow.visible = on;
      glow.material.opacity = 0.58 * (1 - 0.6 * dim);
    });
    this.strips.forEach((q, i) => {
      const a = ar3LaneLit(s.r3, i, s.tick) ? 1 - (lost ? ramp(lost.t, 150, 500) : 0) : 0;
      for (const m of q.mesh) m.visible = a > 0.01;
      q.lit.emissiveIntensity = 1.35 * a;
      q.pool.opacity = 0.56 * a;
    });
    for (const p of this.pockets) {
      const a = rlPocketLit(s, p.side, f);
      for (const o of p.on) o.visible = a > 0.01;
      p.mats.forEach((m, i) => (m.opacity = (i ? 0.5 : 1) * a));
    }
    this.placeBalls(s, view, f);
    this.pin.visible = s.r3.pinX !== null;
    if (s.r3.pinX !== null) this.pin.position.copy(v3(rlLane(s.r3.pinX, AR3_PIN_Y)));
    const up = lost ? rlGateUp(lost.t) : 0;
    this.gate.visible = up > 0;
    if (this.gateShade) (this.gateShade.material as MeshBasicMaterial).opacity = 0.6 * Math.min(1, up) ** 3;
    this.gate.position.copy(b(0, 0.8, -0.52 * (1 - up)));
    this.layTickets(!!fin?.win, fin?.t ?? 0);
    return f;
  }

  private placeBalls(s: Ar3State, view: ReturnType<typeof r3NewView>, f: RlFacts): void {
    const now = rlBallsNow(s, view, f);
    let w = 0;
    for (const m of this.balls) m.visible = false;
    this.balls.forEach((m, i) => {
      const q = now[i];
      const sh = this.shades[i]!;
      m.visible = !!q && q.alpha > 0;
      sh.visible = !!q?.shade;
      if (!q) return;
      m.position.copy(v3(q.p));
      // Rotate the grain with the roll, keeping the polished shell and
      // reflected cabinet lights independent of the pigment underneath.
      m.rotation.set(q.p[2] / BALL, 0, -q.p[0] / BALL);
      m.scale.setScalar(q.k);
      m.userData["over"] = q.over ?? false;
      (m.material as MeshPhysicalMaterial).opacity = q.alpha;
      if (q.shade) {
        const { p, r, a, board } = q.shade;
        sh.position.copy(v3(p));
        sh.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), board ? N : new Vector3(0, 1, 0));
        sh.scale.set(r, board ? r * 0.85 : r, 1);
        (sh.material as MeshBasicMaterial).opacity = a;
      }
      for (const g of q.glows ?? []) {
        const l = this.wakes[w++];
        if (!l) break;
        l.visible = true;
        l.position.copy(v3(g.p));
        l.scale.setScalar(g.r * 2);
        l.material.color.set(g.colour);
        l.material.opacity = g.a;
      }
    });
    for (; w < this.wakes.length; w++) this.wakes[w]!.visible = false;
  }

  draw(state: Readonly<ArState>, size: CanvasSize, ratio: number): void {
    const s = state as Ar3State;
    const view = (r3Live.view ??= r3NewView());
    const f = this.place(s, view);
    const at = rlFeel(s) ? rl5Frame(s, footed(size, view), true, f) : rlFrame(footed(size, view));
    const cam = at.cam ?? rlCamera();
    this.kit.look(framed(cam, at, size), cam.pose.eye);
    this.glow.lay(size, (g) => !!f.fin && drawRingerLookGlow(g, s, f, at));
    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<ArState>, size: CanvasSize): void {
    drawRingerLookOver(ctx, state, size, (r3Live.view ??= r3NewView()));
  }

  dispose(): void {
    this.kit.dispose();
    this.host.dispose();
  }
}

/** Where a cup's rim, the ball or the pin stands and how wide it is, for the check. */
export const RING_HALL = { rim: AR3_RING_H, ball: BALL, half: AR_BOARD_HALF };
/** The view on a host and its parts (a check draws it on a host with no renderer). */
export const ringHallOn = (host: ThreeHost, parts: LookParts, state: Readonly<Ar3State>) => new RingHall(host, parts, state);
