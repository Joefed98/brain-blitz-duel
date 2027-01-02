/**
 * Puck Rush's signed neon hall in 3D (puckRev 3; Dec 2026; display only, never read by the sim): the signed mock-up's own
 * table, keeper, stick, puck and pillars (Blender; scripts/three-art/sports_a) on its own lights, seen by the 2D look's own
 * camera (puckrushView.ts), so a piece and a touch are at the same place either way. Each piece stands where the sim has it,
 * at the sim's own size. The lights laid over it (struck rails, flares, the finish) are the 2D look's (drawPuckLookOver).
 */
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, DirectionalLight, DoubleSide, DynamicDrawUsage, Group, LatheGeometry, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight,
  AdditiveBlending, SphereGeometry, Vector2, Vector3, type Sprite, type Material, type MeshPhysicalMaterial, type Object3D,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { PR2_TRIAL, PR3_TRIAL, PR_PILLAR_R, PR_PR, PR_U, prBarX, prDealOf, prLevelAt, type PrState } from "@/lib/arcade/puckrush";
import { drawPuckLookOver, plFrame, plGlassLights, plKeeper, plKnobFlex, plLampGlow, plMatch, plMatchLamp, plPuckShown, type PlFrame } from "@/lib/arcade/puckrushLook.renderer";
import { prLiveView } from "@/lib/arcade/puckrush.renderer";
import { prBarClock, prCamera, prCamPose, prPuckLift } from "@/lib/arcade/puckrushView";
import type { ThreeHost } from "../host";
import type { ThreeView } from "../view";
import { b, FloorLights, LookKit, StillMirror, type LookParts } from "./lookKit3d";

const tu = (v: number) => v / PR_U;
/* design-lint-ignore-start: 3D game art (the signed hall's own colours) */
const MINT = "#5dffa6";
const MAGENTA = "#ff3fa0";
const CYAN = "#2fd8ff";
/* design-lint-ignore-end */
const [HW, HL, RAIL_H] = [1, 1.8, 0.13];
/** The goal's half width and the hood's front, as modelled; the hood's lamps sit this high, this far apart. */
const GOAL = { half: 0.3575, y: 2 };
const LAMPS = { y: GOAL.y - 0.02, z: 0.44, gap: 0.216, wide: 2.16 };
const R = { puck: tu(PR_PR), stick: tu(PR3_TRIAL.stickR), pillar: tu(PR_PILLAR_R) };
/** The panorama was packed over this. */
const ENV_SCALE = 8;
const RING = 96;
const TRAIL = 14;

interface Lamp {
  bulb: Mesh;
  off: Material;
  on: Material;
  red: Material;
  /** Its flare, and that flare in the table's shine. */
  glow: Sprite;
  shine: Sprite;
}

class PuckHall implements ThreeView<PrState> {
  private readonly kit: LookKit;
  private readonly mirror = new StillMirror(0, { strength: 0.75, blur: 1.6, fresnel: 0.2 });
  private readonly surface: Mesh;
  private readonly glass: FloorLights;
  private readonly screens = new Group();
  private readonly keeper = new Group();
  private readonly puck: Mesh;
  private readonly puckMats: { m: MeshPhysicalMaterial; pale: boolean }[] = [];
  private readonly stick = new Group();
  private readonly knob = new Group();
  private readonly rings: Mesh[] = [];
  private readonly pillars: Mesh[] = [];
  /** A live match's sticks in the other colours (the one this player has in hand is `stick`): null in Practice. */
  private readonly twins: Record<"gold" | "red" | "gone", Group> | null = null;
  private readonly bar: Group | null = null;
  private readonly lamps: Lamp[] = [];
  private readonly lampParts: Object3D[] = [];
  private readonly streak: Mesh;
  private readonly warmTrail = new Color("#ffbe6e");
  private readonly coolTrail = new Color("#96d2ff");
  private readonly moving: Object3D[];
  private mirrored = "";

  constructor(
    private readonly host: ThreeHost,
    parts: LookParts,
    state: Readonly<PrState>,
  ) {
    const kit = (this.kit = new LookKit(host, parts));
    const { scene } = host;
    const rules = prDealOf(state as PrState).rules;
    kit.panorama(parts.pictures["env"], ENV_SCALE, 1);
    const light = kit.light(parts.pictures["light"]);
    const still = (name: string): Mesh => {
      const m = kit.prop(name, (q, n) => {
        if (q.emissiveIntensity > 1) q.emissiveIntensity = Math.min(q.emissiveIntensity, q.emissiveIntensity < 1.5 ? 0.75 : 1.5);
        if (n === "floor") kit.dim(q, 0).color.set("#04040c");
        if (n === "hood") kit.dim(q, 0.45);
        return light ? kit.baked(q, light, { live: 0.6 }) : q;
      });
      scene.add(m);
      return m;
    };
    still("table");
    still("goaln");
    const neon = still("neon").material as MeshPhysicalMaterial;
    neon.emissive.set(MINT);
    neon.emissiveIntensity = 1.4;

    // the playing surface: polished cobalt, its air holes and inlaid lines of light
    this.surface = still("surf");
    const sm = this.surface.material as MeshPhysicalMaterial;
    sm.map = this.paintSurface(true);
    sm.emissiveMap = this.paintSurface(false);
    sm.color.set(sm.map ? "#ffffff" : "#1452e0");
    if (sm.emissiveMap) sm.emissive.set("#ffffff");
    sm.emissiveIntensity = 0.55;
    sm.roughness = 0.35;
    sm.clearcoat = 0;
    kit.dim(sm, 0);
    this.mirror.on(sm);
    this.shadeFront();
    this.halosAndHall();
    const key = new DirectionalLight("#eef4ff", 1.6);
    key.position.set(-0.6, 3.4, 0.9);
    const goal = new PointLight(MAGENTA, 1.2, 2.2, 1.6);
    goal.position.copy(b(0, 1.75, 0.3));
    scene.add(key, goal);

    const match = plMatch(state as PrState);
    this.hoodLamps(match ? 2 * match.of : rules.target);
    this.keeper.add(kit.prop("keeper"), kit.prop("eyes"));
    this.keeper.scale.setScalar(tu(rules.keeperR));
    this.puck = kit.prop("puck", (m, name) => {
      const pale = name === "wh" || name === "chrome";
      m.emissive.set(pale ? "#fff0c4" : "#ff2a3a");
      m.emissiveIntensity = 0;
      this.puckMats.push({ m, pale });
    });
    this.puck.scale.setScalar(R.puck);
    this.buildStick();
    if (match) {
      this.keeper.visible = false;
      this.twins = { gold: this.twin(null), red: this.twin(["#ff6a34", "#ff4a14"]), gone: this.twin(["#6a7390", "#20263a"]) };
    }
    // Every pillar and the bar the level has: on Normal they come and go from serve to serve (`place`).
    const course = PR2_TRIAL[prLevelAt(state as PrState)];
    for (const [x, y] of course.pillars) {
      const p = kit.prop("pillar", (m, name) => {
        if (name !== "cap") return;
        m.emissive.set(CYAN);
        m.emissiveIntensity = 1.5;
      });
      p.scale.set(R.pillar / 1.03, 0.105, R.pillar / 1.03);
      p.position.copy(b(tu(x), tu(y), 0));
      this.pillars.push(p);
    }
    if (course.bar) this.bar = this.buildBar(tu(course.bar.half));
    this.streak = this.buildStreak();
    this.glass = new FloorLights(kit, 2 * HW, 2 * HL);
    this.moving = [this.keeper, this.puck, this.stick, ...this.pillars, ...(this.bar ? [this.bar] : []), this.streak, this.glass.mesh, ...(this.twins ? Object.values(this.twins) : [])];
    scene.add(...this.moving);
  }

  /** The surface's colours, or (`false`) its lines of light alone. */
  private paintSurface(colours: boolean) {
    const px = 384;
    const [w, h] = [2 * HW * px, 2 * HL * px];
    const X = (x: number) => (x + HW) * px;
    const Y = (y: number) => (HL - y) * px;
    const k = px / 512;
    const map = this.kit.canvas(w, h, (g) => {
      g.fillStyle = "#000";
      if (colours) {
        const gr = g.createRadialGradient(w / 2, h / 2, 40 * k, w / 2, h / 2, h * 0.62);
        gr.addColorStop(0, "#1f6bff");
        gr.addColorStop(0.6, "#1452e0");
        gr.addColorStop(1, "#0b32a8");
        g.fillStyle = gr;
      }
      g.fillRect(0, 0, w, h);
      if (colours)
        for (let y = -HL + 0.05; y < HL; y += 0.1)
          for (let x = -HW + 0.05; x < HW; x += 0.1) {
            const dot = (c: string, dy: number, r: number) => {
              g.fillStyle = c;
              g.beginPath();
              g.arc(X(x), Y(y) + dy * k, r * k, 0, 7);
              g.fill();
            };
            dot("rgba(150,200,255,.30)", 1.6, 5.4);
            dot("#04123c", 0, 4.8);
          }
      const line = (lw: number, col: string, f: () => void) => {
        g.lineWidth = lw * k;
        g.strokeStyle = col;
        g.beginPath();
        f();
        g.stroke();
      };
      line(11, MINT, () => (g.moveTo(X(-HW), Y(0)), g.lineTo(X(HW), Y(0))));
      line(9, "#bfeaff", () => g.arc(X(0), Y(0), 0.36 * px, 0, 7));
      line(9, "#ff7fc0", () => g.arc(X(0), Y(HL), 0.6 * px, 0, Math.PI));
      line(9, "#bfeaff", () => g.arc(X(0), Y(-HL), 0.62 * px, Math.PI, 2 * Math.PI));
      g.fillStyle = "#bfeaff";
      g.beginPath();
      g.arc(X(0), Y(0), 0.035 * px, 0, 7);
      g.fill();
    });
    if (map) map.flipY = false; // the model's own coordinates
    return map;
  }

  /** The table's own front goes back into the dark of the hall: a shade standing just before it. */
  private shadeFront(): void {
    const top = RAIL_H + 0.41;
    const deep = 0.9;
    const map = this.kit.canvas(4, 256, (g) => {
      const q = g.createLinearGradient(0, 0, 0, 256);
      for (const [at, a] of [[0, 0], [0.03, 0.7], [0.32, 0.8], [0.7, 0.94], [1, 0.95]] as const) q.addColorStop(at, `rgba(4,5,22,${a})`);
      g.fillStyle = q;
      g.fillRect(0, 0, 4, 256);
    });
    if (!map) return;
    const m = this.kit.mesh(new PlaneGeometry(4, deep), this.kit.own(new MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })));
    m.position.copy(b(0, -HL - 0.24, top - deep / 2));
    m.renderOrder = 21;
    this.host.scene.add(m);
  }

  /** The tubes' halos, and the hall behind: a deep wall, long ceiling tubes, small lit screens. */
  private halosAndHall(): void {
    const { kit } = this;
    const { scene } = this.host;
    const z = RAIL_H * 0.6;
    for (const x of [-1, 1]) {
      scene.add(kit.halo(b(x * HW, -HL, z), b(x * HW, HL, z), 0.12, MINT, 0.85));
      scene.add(kit.halo(b(x * HW, HL, z), b(x * (GOAL.half + 0.03), HL, z), 0.1, MINT, 0.68));
    }
    scene.add(kit.halo(b(-HW, -HL, z), b(HW, -HL, z), 0.12, MINT, 0.62));
    const [gh, gy] = [GOAL.half, GOAL.y - 0.02];
    for (const [p, q] of [[b(-gh, gy, 0), b(-gh, gy, 0.2)], [b(gh, gy, 0), b(gh, gy, 0.2)], [b(-gh, gy, 0.23), b(gh, gy, 0.23)]] as const) scene.add(kit.halo(p, q, 0.12, MAGENTA, 0.7));
    const wallMap = kit.canvas(8, 256, (g) => {
      const q = g.createLinearGradient(0, 0, 0, 256);
      for (const [at, c] of [[0, "#120a30"], [0.45, "#3a1a78"], [0.75, "#241458"], [1, "#0a0820"]] as const) q.addColorStop(at, c);
      g.fillStyle = q;
      g.fillRect(0, 0, 8, 256);
    });
    const wall = kit.mesh(new PlaneGeometry(22, 9), kit.lit(wallMap ? "#ffffff" : "#24145a"));
    if (wallMap) (wall.material as MeshBasicMaterial).map = wallMap;
    wall.position.copy(b(0, 8.4, 2.2));
    scene.add(wall);
    for (const [x, col] of [[-3.3, MAGENTA], [-1.15, CYAN], [1.15, MAGENTA], [3.3, CYAN]] as const)
      for (const [w, c] of [[0.16, col], [0.035, "#ffffff"]] as const) scene.add(kit.halo(b(x * 1.3, 8.2, 3.5), b(x * 1.1, 3.2, 3.1), w, c, 1));
    [CYAN, MAGENTA, "#ffb04a", "#9a7bff", CYAN, MAGENTA].forEach((col, i) => {
      const map = kit.canvas(224, 140, (g) => paintScreen(g, col, i));
      const m = kit.mesh(new PlaneGeometry(0.7, 0.44), kit.lit(map ? "#ffffff" : col));
      if (map) (m.material as MeshBasicMaterial).map = map;
      m.position.copy(b((i - 2.5) * 1.3, 4.735, 0.6));
      this.screens.add(m);
    });
    scene.add(this.screens);
  }

  /** One lamp for each goal the level asks for, in its chrome socket on the hood. */
  private hoodLamps(n: number): void {
    const { kit } = this;
    const gap = Math.min(LAMPS.gap, LAMPS.wide / n);
    const k = Math.min(1, (gap / LAMPS.gap) * 1.04);
    const ring: [number, number][] = [[0.094, 0], [0.094, 0.018], [0.084, 0.032], [0.074, 0.032], [0.07, 0.008], [0, -0.004]];
    const socket = kit.own(new LatheGeometry(ring.map(([r, z]) => new Vector2(r, z)), 28));
    const ball = kit.own(new SphereGeometry(0.07, 18, 12));
    const chrome = kit.std("#e8ecf4", 0.14, 1);
    const off = kit.std("#191d46", 0.1, 0, { clearcoat: 1 });
    const on = kit.std("#4a2600", 0.25, 0, { emissive: "#ffa414", emissiveIntensity: 1.25 });
    const red = kit.std("#4a0c04", 0.25, 0, { emissive: "#ff3018", emissiveIntensity: 1.25 });
    for (let i = 0; i < n; i++) {
      const at = b((i - (n - 1) / 2) * gap, LAMPS.y, LAMPS.z);
      const s = new Mesh(socket, chrome);
      s.rotation.x = Math.PI / 2;
      const bulb = new Mesh(ball, off);
      bulb.position.copy(at).add(new Vector3(0, 0, 0.016 * k));
      s.position.copy(at);
      s.scale.setScalar(k);
      bulb.scale.setScalar(k);
      const glow = kit.glow(at.clone().add(new Vector3(0, 0, 0.1)), 0.44, "#ff8414", 0, false);
      const shine = kit.glow(new Vector3(at.x, -at.y, at.z), 0.15, "#ff82be", 0.42, false);
      shine.renderOrder = 6;
      this.host.scene.add(s, bulb, glow, shine);
      this.lamps.push({ bulb, off, on, red, glow, shine });
      this.lampParts.push(s, bulb, glow, shine);
    }
  }

  /** The stick: its dish, the ring of light its speed fills, and its knob (cut from the one model, so it can flex). */
  private buildStick(): void {
    const { kit } = this;
    const whole = kit.prop("striker");
    const g0 = whole.geometry;
    const pos = g0.getAttribute("position");
    const cut = (knob: boolean): BufferGeometry => {
      const g = g0.clone();
      g.clearGroups();
      const ix: number[] = [];
      for (const gr of g0.groups.length ? g0.groups : [{ start: 0, count: g0.index!.count, materialIndex: 0 }]) {
        const from = ix.length;
        for (let t = gr.start; t < gr.start + gr.count; t += 3) {
          const v = [0, 1, 2].map((q) => g0.index!.getX(t + q));
          if (v.every((q) => Math.hypot(pos.getX(q), pos.getZ(q)) <= 0.41 && pos.getY(q) > 0.145) === knob) ix.push(...v);
        }
        g.addGroup(from, ix.length - from, gr.materialIndex);
      }
      g.setIndex(ix);
      return kit.own(g);
    };
    const mats = whole.material;
    const well = kit.mesh(new CircleGeometry(0.4, 32), kit.std("#7a4a08", 0.3, 1));
    well.rotation.x = -Math.PI / 2;
    well.position.y = 0.148;
    this.knob.add(new Mesh(cut(true), mats));
    this.stick.add(new Mesh(cut(false), mats), well, this.knob);
    this.stick.scale.setScalar(R.stick);
    // the ring: from the far side round clockwise, as much of it as the stick has speed
    for (const [half, colour, a, add] of [[0.15, MINT, 0.16, true], [0.087, MINT, 0.34, true], [0.042, "#eafff2", 1, false]] as const) {
      const p: number[] = [];
      const ix: number[] = [];
      for (let i = 0; i <= RING; i++) {
        const an = Math.PI / 2 - (i / RING) * Math.PI * 2;
        for (const r of [0.85 - half, 0.85 + half]) p.push(r * Math.cos(an), 0, -r * Math.sin(an));
        if (i < RING) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
      const g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
      g.setIndex(ix);
      const m = kit.own(new MeshBasicMaterial({ color: new Color(colour), transparent: true, opacity: a, side: DoubleSide, depthWrite: false, toneMapped: false, ...(add ? { blending: AdditiveBlending } : {}) }));
      const ring = kit.mesh(g, m);
      ring.position.y = 0.0415 / R.stick;
      ring.renderOrder = 10;
      this.rings.push(ring);
      this.stick.add(ring);
    }
  }

  /** The stick again for a live match, in another colour (its own light with it) or as it is. */
  private twin(dye: readonly [string, string] | null): Group {
    const coloured = (m: Material): Material => {
      if (!dye) return m;
      const q = this.kit.own(m.clone()) as MeshPhysicalMaterial;
      q.color?.set(dye[0]);
      q.emissive?.set(dye[1]);
      if (q.emissive) q.emissiveIntensity = 0.28;
      return q;
    };
    const out = new Group();
    const [dish, well] = this.stick.children as [Mesh, Mesh];
    for (const c of [dish, well, ...(this.knob.children as Mesh[])]) {
      const m = new Mesh(c.geometry, Array.isArray(c.material) ? c.material.map(coloured) : coloured(c.material));
      m.position.copy(c.position);
      m.rotation.copy(c.rotation);
      out.add(m);
    }
    out.scale.setScalar(R.stick);
    return out;
  }

  /** The sliding bar: the rails' own lacquer, a cyan strip under its lip. */
  private buildBar(h: number): Group {
    const { kit } = this;
    const g = new Group();
    const lacquer = kit.std("#2c36b4", 0.28, 0, { clearcoat: 1, clearcoatRoughness: 0.03 });
    const box = (w: number, hh: number, d: number, y: number, m: Material) => {
      const q = kit.mesh(new BoxGeometry(w, hh, d), m);
      q.position.y = y;
      g.add(q);
    };
    box(2 * h, 0.03, 0.06, 0.015, lacquer);
    box(2 * h - 0.012, 0.022, 0.05, 0.04, kit.lit(CYAN, 1.5));
    box(2 * h, 0.028, 0.06, 0.063, lacquer);
    box(2 * h - 0.05, 0.004, 0.016, 0.079, kit.lit("#cfe2ff", 0.85));
    return g;
  }

  /** The ribbon of light a moving puck leaves on the glass. */
  private buildStreak(): Mesh {
    const g = new BufferGeometry();
    for (const n of ["position", "color"]) g.setAttribute(n, new BufferAttribute(new Float32Array((TRAIL + 1) * 6), 3).setUsage(DynamicDrawUsage));
    g.setIndex(Array.from({ length: TRAIL }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
    const m = this.kit.mesh(g, this.kit.own(new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, toneMapped: false })));
    m.frustumCulled = false;
    m.renderOrder = 6;
    return m;
  }
  private layStreak(f: PlFrame): void {
    const pts = [...f.trail, { ...f.puck, back: f.trail.at(-1)?.back ?? false }].slice(-TRAIL - 1);
    this.streak.visible = pts.length >= 3;
    if (!this.streak.visible) return;
    const g = this.streak.geometry;
    const [p, c] = [g.getAttribute("position") as BufferAttribute, g.getAttribute("color") as BufferAttribute];
    let [nx, ny] = [1, 0];
    pts.forEach((q, i) => {
      const [a, e] = [pts[Math.max(0, i - 1)]!, pts[Math.min(pts.length - 1, i + 1)]!];
      const d = Math.hypot(e.x - a.x, e.y - a.y);
      if (d > 0.004) [nx, ny] = [-(e.y - a.y) / d, (e.x - a.x) / d];
      const t = i / (pts.length - 1);
      const w = R.puck * 0.92 * t * (2 - t);
      p.setXYZ(i * 2, q.x - nx * w, 0.004, -(q.y - ny * w));
      p.setXYZ(i * 2 + 1, q.x + nx * w, 0.004, -(q.y + ny * w));
      const col = q.back ? this.warmTrail : this.coolTrail;
      const light = 0.56 * t * t;
      for (let j = 0; j < 2; j++) c.setXYZ(i * 2 + j, col.r * light, col.g * light, col.b * light);
    });
    p.needsUpdate = c.needsUpdate = true;
    g.setDrawRange(0, (pts.length - 1) * 6);
  }

  /** Every piece where this state has it. */
  place(s: PrState, view: object): PlFrame {
    const f = plFrame(s, view);
    const k = plKeeper(s, f.fin);
    this.keeper.position.copy(b(k.x, k.y, k.hop));
    this.keeper.rotation.set(0.12 * Math.abs(k.rock) * -1, (f.mem?.turn ?? 0) * 0.315, -k.tip - Math.sign(tu(s.kx) - tu(s.x)) * 0.1 * k.rock);
    this.puck.visible = plPuckShown(s);
    this.puck.position.copy(b(f.puck.x, f.puck.y, prPuckLift(s)));
    const age = s.tick - (s.hitTick ?? -999);
    const strike = !f.fin && age >= 0 && age < 12 ? (1 - age / 12) ** 2 * Math.min(1, (s.hitV ?? 0) / PR3_TRIAL.puckMax) : 0;
    this.puck.rotation.y = ((s.tick - s.shotTick) * 0.05 * Math.sign(s.spin)) % (Math.PI * 2);
    // The white inlay catches the strike first, the red shell stays legible.
    for (const { m, pale } of this.puckMats) m.emissiveIntensity = pale ? f.hot * 1.3 + strike * 1.6 : f.hot * 0.75 + strike * 0.24;
    this.stick.position.copy(b(tu(s.mx ?? 0), tu(s.my ?? 0), 0));
    const match = plMatch(s);
    if (match && this.twins) {
      const { gold, red, gone } = this.twins;
      const far = match.away ? gone : match.flip ? gold : red;
      for (const g of [gold, red, gone]) g.visible = g === far || (match.flip && g === red);
      if (match.flip) red.position.copy(this.stick.position);
      far.position.copy(b(match.x, match.y, 0));
      far.rotation.y = Math.PI;
      this.stick.visible = !match.flip;
    }
    const flex = plKnobFlex(s);
    this.knob.rotation.set(-flex.y * 0.34, 0, -flex.x * 0.34);
    const lit = f.power > 0.03 ? Math.max(1, Math.round(f.power * RING)) : 0;
    for (const r of this.rings) {
      r.visible = lit > 0;
      r.geometry.setDrawRange(0, lit * 6);
    }
    const deal = prDealOf(s);
    for (const p of this.pillars) p.visible = deal.rules.pillars.length > 0;
    if (this.bar) this.bar.visible = !!deal.rules.bar;
    if (this.bar && deal.rules.bar) this.bar.position.copy(b(tu(prBarX(deal, prBarClock(s))), tu(deal.rules.bar.y), 0));
    this.lamps.forEach((l, i) => {
      const lamp = match && plMatchLamp(match, i);
      const a = lamp ? lamp.glow : plLampGlow(s, f.fin, i);
      l.bulb.material = a > 0 ? (lamp?.who === 1 ? l.red : l.on) : l.off;
      if (lamp) l.glow.material.color.set(lamp.who === 1 ? "#ff3a18" : "#ff8414");
      l.glow.visible = l.shine.visible = a > 0;
      const heat = Math.min(1, a);
      l.glow.material.opacity = heat;
      l.shine.material.opacity = 0.42 * heat * (2 - heat);
    });
    this.glass.set(plGlassLights(s, f));
    this.layStreak(f);
    return f;
  }

  draw(state: Readonly<PrState>, size: CanvasSize, ratio: number): void {
    const s = state as PrState;
    this.place(s, this);
    const cam = prCamera(size.width, size.height, "stick");
    const pose = prCamPose(size.width, size.height, "stick");
    this.kit.look(cam, pose.eye);
    const key = `${size.width}x${size.height}@${ratio}`;
    // Pull the back row forward on short phones, keeping the playing surface and touch projection fixed.
    if (key !== this.mirrored) {
      const compact = Math.min(1, Math.max(0, (2 - size.height / size.width) / 0.35));
      this.screens.position.set(0, -0.18 * compact, 1.55 * compact);
    }
    if (this.host.renderer && key !== this.mirrored) {
      this.mirrored = key;
      this.mirror.update(this.host, pose, size.width, size.height, ratio, [this.surface, ...this.moving, ...this.lampParts]);
    }
    this.host.setCamera(cam);
    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<PrState>, size: CanvasSize): void {
    const touch = prLiveView(); // the stage's touch mapping reads the size drawn at
    if (touch) touch.size = { width: size.width, height: size.height };
    drawPuckLookOver(ctx, state as PrState, size, this);
  }

  dispose(): void {
    this.mirror.dispose();
    this.kit.dispose();
    this.host.dispose();
  }
}

/** One of the small screens on the hall's far wall. */
function paintScreen(g: CanvasRenderingContext2D, colour: string, i: number): void {
  const q = g.createLinearGradient(0, 0, 0, 140);
  q.addColorStop(0, "#140a34");
  q.addColorStop(1, colour);
  g.fillStyle = q;
  g.fillRect(0, 0, 224, 140);
  g.fillStyle = "#fff";
  if (i % 3 === 0) {
    g.globalAlpha = 0.55;
    for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) g.fillRect(24 + k * 26, 18 + r * 16, 20, 9);
    g.globalAlpha = 0.95;
    g.fillRect(84, 118, 52, 8);
    g.beginPath();
    g.arc(128, 92, 6, 0, 7);
    g.fill();
  } else if (i % 3 === 1) {
    g.globalAlpha = 0.9;
    g.beginPath();
    g.arc(112, 72, 34, 0, 7);
    g.fill();
    g.globalAlpha = 0.5;
    for (let k = 0; k < 5; k++) g.fillRect(0, 96 + k * 10, 224, 2.5);
  } else {
    g.globalAlpha = 0.85;
    for (const [x, y, w, h] of [[20, 44, 9, 46], [195, 60, 9, 46], [150, 66, 11, 11]] as const) g.fillRect(x, y, w, h);
    g.globalAlpha = 0.35;
    for (let k = 0; k < 8; k++) g.fillRect(110, 6 + k * 18, 4, 10);
  }
  g.globalAlpha = 1;
}

/** The view on a host and its parts (a check draws it on a host with no renderer). */
export const puckHallOn = (host: ThreeHost, parts: LookParts, state: Readonly<PrState>): ThreeView<PrState> & { place(s: PrState, view: object): PlFrame } => new PuckHall(host, parts, state);
