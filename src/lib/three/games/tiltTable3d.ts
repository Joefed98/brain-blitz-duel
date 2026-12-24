/**
 * Tilt's walnut table in 3D (December 2026, the signed look for tiltRev 15; display only). The mockup's own scene and
 * models (docs/design/mockups-dec-2026/claude/strategy/src/tilt.ts and blender/tilt_models.py on
 * claude/strategy-mockups-dec-2026), on the engine's host, lighting and loader: a tall walnut table with a brass rim over
 * a dark bench, thin brass walls, true black holes, glass marbles, and the whole table dipping to the side the pad is
 * pushed. The dealt maze stands on its floor at the sim's own places (lib/arcade/tiltTable.ts, which the 2D painter
 * shares). It only reads the sim's state (CLAUDE.md rule 1). The bench is the arena's scene, so the view clears to
 * transparent and lays only the table's shadow over it. What glows, the par plate and the finishes are drawn over it on
 * the 2D canvas (tiltTable.renderer.ts `drawTableOver`).
 */
import {
  AmbientLight, BoxGeometry, CanvasTexture, CircleGeometry, Color, DirectionalLight, ExtrudeGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, Path, PlaneGeometry, Quaternion, RepeatWrapping, RingGeometry, Shape, ShadowMaterial, SpotLight, SRGBColorSpace, TextureLoader, Vector3, type BufferGeometry, type Material, type Texture,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { strategyArtUrl } from "@/lib/arcade/strategyArt";
import type { TiltState } from "@/lib/arcade/tilt";
import { drawBoxDim } from "@/lib/arcade/strategyBoxDim";
import { drawTableOver, TILT_TONES, tableEnd } from "@/lib/arcade/tiltTable.renderer";
import { knobAt, mazeNow, noteTableStage, pipAt, TABLE, tableMaze, tableMemory, tableNow, tableStage, tableView, WALL, type TableMaze, type TableNow, type TableView } from "@/lib/arcade/tiltTable";
import { createHost, type ThreeHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import { loadProps, type PropSet } from "../loader";
import type { ThreeView } from "../view";
import { TILTTABLE_3D_URL } from "./tilttable3d.data";

/* design-lint-ignore-start: 3D game art */
const CAP = "#8C6410", WALL_SIDE = "#4E3409", LIT = "#FFC23A", GOLD = "#FFC61E";
const SWIRL: readonly (readonly [string, string, string])[] = [["#0A4DFF", "#2F9BFF", "#0026C8"], ["#FF7A00", "#FFC21F", "#FF4A00"]];
/* design-lint-ignore-end */
/** The glass's poles lie level at the start, so its bands show from above (tiltTable.renderer.ts's marbles the same). */
const SWIRL_AXIS = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(1, 0, 1).normalize());
type Paint = Record<string, (m: MeshPhysicalMaterial) => void>;
type Ctx = CanvasRenderingContext2D;

const tint = (hex: string, glow = 0) => (m: MeshPhysicalMaterial): void => {
  m.color = new Color(hex);
  m.emissive = new Color(hex);
  m.emissiveIntensity = glow;
  // Its own colour before the room's: a pair is told apart by its hue.
  m.envMapIntensity = 0.45;
};
function painted(w: number, h: number, draw: (c: Ctx) => void): CanvasTexture {
  const e = document.createElement("canvas");
  e.width = w;
  e.height = h;
  draw(e.getContext("2d")!);
  const t = new CanvasTexture(e);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
/** A fixed "random" run for the ice's scratches and the glass's swirl. */
function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    return a / 4294967296;
  };
}

/** Pictures painted once a visit: the ice, the gates' marks, each marble's glass and its cup's ring. */
const pics = new Map<string, CanvasTexture>();
const pic = (key: string, make: () => CanvasTexture): CanvasTexture => {
  let t = pics.get(key);
  if (!t) pics.set(key, (t = make()));
  return t;
};
/* design-lint-ignore-start: 3D game art */
const frost = () => pic("ice", () => painted(256, 256, (p) => {
  p.fillStyle = "#CFEFFF";
  p.fillRect(0, 0, 256, 256);
  const q = dice(3);
  for (let n = 0; n < 26; n++) {
    p.strokeStyle = `rgba(255,255,255,${0.25 + q() * 0.6})`;
    p.lineWidth = 0.8 + q() * 2.2;
    const x = q() * 256, y = q() * 256, l = 20 + q() * 80;
    p.beginPath();
    p.moveTo(x, y);
    p.lineTo(x + l, y - l * 0.8);
    p.stroke();
  }
  p.strokeStyle = "rgba(120,190,235,0.75)";
  p.lineWidth = 7;
  p.strokeRect(0, 0, 256, 256);
}));
const badge = (hue: string, kind: "plate" | "key") => pic(`badge-${kind}`, () => painted(256, 256, (p) => {
  p.fillStyle = hue;
  p.fillRect(0, 0, 256, 256);
  p.fillStyle = "#FFFFFF";
  p.beginPath();
  if (kind === "plate") {
    p.moveTo(128, 40);
    p.lineTo(216, 128);
    p.lineTo(128, 216);
    p.lineTo(40, 128);
    p.closePath();
  } else {
    p.arc(128, 100, 42, 0, 7);
    p.moveTo(112, 110);
    p.lineTo(144, 110);
    p.lineTo(164, 200);
    p.lineTo(92, 200);
    p.closePath();
  }
  p.fill();
}));
const swirl = (n: number) => pic(`glass-${n}`, () => painted(512, 256, (p) => {
  const [base, light, deep] = SWIRL[n]!, q = dice(8);
  p.fillStyle = base;
  p.fillRect(0, 0, 512, 256);
  for (let k = 0; k < 7; k++) {
    const w = 9 + q() * 22;
    // A soft edge without a canvas filter: the same line laid on several times, narrower each time.
    for (let e = 5; e >= 0; e--) {
      p.strokeStyle = k % 2 ? light : deep;
      p.globalAlpha = 0.34;
      p.lineWidth = w + e * 3.4 - 6;
      p.beginPath();
      for (let x = -20; x <= 540; x += 12) p.lineTo(x, 30 + k * 32 + Math.sin(x / 62 + k * 1.3) * 26);
      p.stroke();
    }
    p.globalAlpha = 1;
  }
}));
/** A flat round of the marble's own swirl, for its cup's ring. */
const hoop = (n: number) => pic(`hoop-${n}`, () => painted(256, 256, (p) => {
  const [base, light, deep] = SWIRL[n]!;
  p.fillStyle = base;
  p.fillRect(0, 0, 256, 256);
  p.translate(128, 128);
  for (let k = 0; k < 12; k++) {
    p.rotate(Math.PI / 6);
    p.fillStyle = k % 2 ? light : deep;
    p.beginPath();
    p.moveTo(78, -6);
    p.quadraticCurveTo(104, 4, 130, 34);
    p.lineTo(130, 62);
    p.quadraticCurveTo(100, 34, 78, 8);
    p.closePath();
    p.fill();
  }
}));
/* design-lint-ignore-end */

interface GateParts {
  group: Group;
  bar: Mesh;
  leaves: [Mesh, Mesh];
  mark: Mesh;
  ring: Mesh;
  posts: Mesh;
  hue: string;
}

export class TiltTableView implements ThreeView<TiltState> {
  private readonly table = new Group();
  private maze: Group | null = null;
  private built: TableMaze | null = null;
  private walnut: Texture | null = null;
  private readonly mem = tableMemory();
  private now: TableNow | null = null;
  private view: TableView | null = null;
  private readonly undoLights: () => void;
  private readonly sun: { light: { intensity: number }; full: number }[] = [];
  private readonly env: number;
  private readonly balls: Mesh[] = [];
  private readonly knob: Mesh;
  private readonly pad: Mesh[] = [];
  private gates: GateParts[] = [];
  private keys: Mesh[] = [];
  private dishes: Mesh[] = [];
  private cups: { ring: MeshStandardMaterial; pair: MeshPhysicalMaterial }[] = [];
  private pips: Mesh[] = [];
  private count = -1;

  constructor(private readonly host: ThreeHost, private readonly props: PropSet) {
    const scene = host.scene;
    this.undoLights = applyLighting(host.renderer, scene, "lamp", 60, { centre: [0, 0, 0], half: TABLE.down / 2 + 5, mapSize: 2048, radius: 3.2 });
    this.env = scene.environmentIntensity = 0.42;
    scene.traverse((o) => {
      if (o instanceof DirectionalLight) {
        o.shadow.normalBias = 0.012;
        o.shadow.bias = -0.0006;
        // Nearly overhead, so a wall throws a short shadow and never a second line.
        o.position.x *= 0.34;
        o.position.z *= 0.34;
        o.intensity = 2.7;
        this.sun.push({ light: o, full: o.intensity });
      } else if (o instanceof AmbientLight) {
        o.intensity = 0.35;
        this.sun.push({ light: o, full: o.intensity });
      }
    });
    const lamp = new SpotLight("#FFE0B0", 430, 0, 0.62, 1, 2); // design-lint-ignore: 3D game art
    lamp.position.set(-4, 25, -5);
    lamp.target.position.set(0, 0, 1);
    scene.add(lamp, lamp.target);
    this.sun.push({ light: lamp, full: lamp.intensity });
    // The bench itself is the arena's scene: only the table's shadow on it is drawn here.
    const bench = new Mesh(new PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new ShadowMaterial({ color: "#120602", opacity: 0.62 })); // design-lint-ignore: 3D game art
    bench.position.y = TABLE.bench;
    bench.receiveShadow = true;
    scene.add(bench, this.table);
    /* design-lint-ignore-start: 3D game art */
    this.table.add(this.prop("frame", {
      walnut: (m) => {
        m.color = new Color("#7A3410");
        m.clearcoat = 0.2;
        m.roughness = 0.6;
      },
      brass: (m) => (m.color = new Color("#B5800E")),
    }));
    const under = new Mesh(new PlaneGeometry(TABLE.across, TABLE.down).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: "#020101", roughness: 1 }));
    under.position.y = -0.62;
    this.table.add(under);
    for (const name of ["pad", "pad-marks"]) {
      const m = this.prop(name, { dark: (q) => (q.color = new Color("#331808")) });
      this.pad.push(m);
      scene.add(m);
    }
    /* design-lint-ignore-end */
    this.knob = this.prop("knob");
    scene.add(this.knob);
    for (const n of [0, 1]) {
      const b = this.prop("marble", {
        glass: (q) => {
          q.map = swirl(n);
          q.color = new Color(0xffffff);
          q.roughness = 0.05;
          q.clearcoat = 1;
          q.clearcoatRoughness = 0;
          q.envMapIntensity = 1.5;
          q.emissiveMap = q.map;
          q.emissive = new Color(0xffffff);
          q.emissiveIntensity = 0.62;
          q.toneMapped = false;
        },
      });
      this.balls.push(b);
      this.table.add(b);
    }
  }

  /** A prop as a mesh, its materials copied so each can be coloured on its own. */
  private prop(name: string, paint: Paint = {}): Mesh {
    const p = this.props.get(name);
    if (!p) throw new Error(`no model ${name}`);
    const copy = (m: Material): Material => {
      const c = new MeshPhysicalMaterial();
      MeshStandardMaterial.prototype.copy.call(c, m as MeshStandardMaterial);
      const coat = (m as MeshPhysicalMaterial).clearcoat;
      if (coat) {
        c.clearcoat = coat;
        c.clearcoatRoughness = 0.08;
      }
      c.name = m.name;
      paint[m.name]?.(c);
      return c;
    };
    const mesh = new Mesh(p.geometry, Array.isArray(p.material) ? p.material.map(copy) : copy(p.material));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData["prop"] = true;
    return mesh;
  }

  private build(t: TableMaze): void {
    if (this.maze) {
      this.table.remove(this.maze);
      this.maze.traverse((o) => {
        const m = o as Mesh;
        if (!m.isMesh) return;
        if (!m.userData["prop"]) m.geometry.dispose();
        for (const x of Array.isArray(m.material) ? m.material : [m.material]) x.dispose();
        if (m instanceof InstancedMesh) m.dispose();
      });
    }
    this.built = t;
    this.gates = [];
    this.keys = [];
    this.dishes = [];
    this.cups = [];
    const g = (this.maze = new Group());
    this.table.add(g);
    const { q } = t;
    const lay = (geometry: BufferGeometry, mat: Material, x: number, y: number, z: number, into = g): Mesh => {
      const m = new Mesh(geometry, mat);
      m.position.set(x, y, z);
      into.add(m);
      return m;
    };
    const box = (w: number, h: number, d: number, mat: Material, x: number, y: number, z: number, into = g): Mesh => {
      const m = lay(new BoxGeometry(w, h, d), mat, x, y, z, into);
      m.castShadow = m.receiveShadow = true;
      return m;
    };
    const round = (r: number, mat: Material, x: number, y: number, z: number, into = g) => lay(new CircleGeometry(r, 40).rotateX(-Math.PI / 2), mat, x, y, z, into);
    const flat = (inner: number, outer: number, mat: Material, x: number, y: number, z: number, into = g) => lay(new RingGeometry(inner, outer, 56).rotateX(-Math.PI / 2), mat, x, y, z, into);
    /* design-lint-ignore-start: 3D game art */
    // The floor, polished red-brown walnut, with true holes for the pits, the cups and the plates.
    const floor = new Shape(), a = TABLE.across / 2, b = TABLE.down / 2;
    floor.moveTo(-a, -b);
    floor.lineTo(a, -b);
    floor.lineTo(a, b);
    floor.lineTo(-a, b);
    floor.closePath();
    const hole = (x: number, z: number, r: number) => {
      const p = new Path();
      p.absarc(x, -z, r, 0, Math.PI * 2, true);
      floor.holes.push(p);
    };
    for (const p of t.pits) hole(p.x, p.z, p.hole);
    for (const c of t.cups) hole(c.x, c.z, c.r * 0.93);
    for (const d of t.dishes) hole(d.x, d.z, t.dish * 0.9);
    const ground = new ExtrudeGeometry(floor, { depth: 0.12, bevelEnabled: false, curveSegments: 28 }).rotateX(-Math.PI / 2);
    const wood = new MeshPhysicalMaterial({ color: new Color("#CE7A1C").multiplyScalar(1.7), roughness: 0.85, clearcoat: 0.05, clearcoatRoughness: 0.42, envMapIntensity: 0.25 });
    if (this.walnut) wood.map = this.walnut;
    lay(ground, wood, 0, -0.12, 0).receiveShadow = true;
    // Past the maze's own edge the floor is a step darker, so the way the marbles can go reads at a glance.
    const dim = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#180400", transparent: true, opacity: 0.34, depthWrite: false }), t.beyond.length);
    t.beyond.forEach(([x0, z0, x1, z1], i) => dim.setMatrixAt(i, new Matrix4().makeScale(x1 - x0, 1, z1 - z0).setPosition((x0 + x1) / 2, 0.004, (z0 + z1) / 2)));
    dim.frustumCulled = false;
    g.add(dim);
    const iceM = new MeshPhysicalMaterial({ map: frost(), color: "#789FBC", roughness: 0.34, clearcoat: 0.25, clearcoatRoughness: 0.3, metalness: 0.05, envMapIntensity: 0.5 });
    for (const [x, z] of t.ice) box(0.99 * q, 0.03 * q, 0.99 * q, iceM, x, 0.012 * q, z).castShadow = false;
    // The walls: tall and brass, the top edge brightest, never the loudest thing on the board.
    const side = new MeshStandardMaterial({ color: WALL_SIDE, roughness: 0.7, metalness: 0.2 });
    const cap = new MeshStandardMaterial({ color: CAP, roughness: 0.68, metalness: 0.25 });
    const cube = () => new BoxGeometry(1, 1, 1);
    const sides = new InstancedMesh(cube(), side, t.walls.length), caps = new InstancedMesh(cube(), cap, t.walls.length);
    const at = new Matrix4(), none = new Quaternion();
    t.walls.forEach(([x0, z0, x1, z1], i) => {
      const w = WALL.thick * q, over = w + WALL.cap * q, lx = x1 - x0, lz = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2;
      sides.setMatrixAt(i, at.compose(new Vector3(x, (WALL.high * q) / 2, z), none, new Vector3(lx + w, WALL.high * q, lz + w)));
      caps.setMatrixAt(i, at.compose(new Vector3(x, (WALL.high + 0.02) * q, z), none, new Vector3(lx + (lx ? w : over), 0.055 * q, lz + (lz ? w : over))));
    });
    for (const m of [sides, caps]) {
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      g.add(m);
    }
    for (const p of t.pits) {
      round(p.hole + 0.01, new MeshBasicMaterial({ color: "#000000", toneMapped: false }), p.x, -0.1, p.z);
      flat(p.hole, p.rim, new MeshBasicMaterial({ color: TILT_TONES.rim, toneMapped: false }), p.x, 0.03 * q, p.z);
    }
    // Each cup is ringed in its own marble's glass, swirl and all, round a dark empty well.
    t.cups.forEach((c, n) => {
      const s = c.r / 0.49;
      const ring = new MeshStandardMaterial({ map: hoop(n), emissiveMap: hoop(n), emissive: "#FFFFFF", emissiveIntensity: 0.22, roughness: 0.6, envMapIntensity: 0.25, toneMapped: false });
      flat(0.33 * s, 0.49 * s, ring, c.x, 0.075 * s, c.z);
      const cup = this.prop("cup", {
        pair: tint(TILT_TONES.balls[n]!, 0.45),
        well: (x) => {
          tint(n ? "#4A2006" : "#0C2060", 0.04)(x);
          x.clearcoat = x.envMapIntensity = 0;
          x.roughness = 1;
        },
      });
      cup.scale.setScalar(s);
      cup.position.set(c.x, 0, c.z);
      g.add(cup);
      const mats = Array.isArray(cup.material) ? cup.material : [cup.material];
      this.cups.push({ ring, pair: mats.find((x) => x.name === "pair") as MeshPhysicalMaterial });
    });
    for (const d of t.dishes) {
      const s = t.dish / 0.47;
      const dish = this.prop("dish", { pair: tint(TILT_TONES.plate, 0.4) });
      dish.scale.setScalar(s);
      dish.position.set(d.x, 0.004, d.z);
      g.add(dish);
      const map = badge(TILT_TONES.plate, "plate");
      const mark = round(0.3 * s, new MeshStandardMaterial({ map, emissiveMap: map, emissive: "#FFFFFF", emissiveIntensity: 0.5, roughness: 0.4 }), d.x, 0.004, d.z);
      dish.userData["mark"] = mark;
      this.dishes.push(dish);
    }
    // The key is the colour of its gate, so the pair reads with nothing under it.
    for (const k of t.keys) {
      const key = this.prop("key", { key: tint("#C868FF", 0.45) });
      key.position.set(k.x + 0.05 * q, 0.1 * q, k.z - 0.04 * q);
      key.rotation.y = 0.55;
      key.scale.setScalar(1.12 * q);
      g.add(key);
      this.keys.push(key);
    }
    const gold = new MeshBasicMaterial({ color: GOLD, toneMapped: false });
    for (const e of t.gates) {
      const group = new Group(), hue = e.kind === "plate" ? TILT_TONES.plate : TILT_TONES.key;
      group.position.set(e.x, 0, e.z);
      group.rotation.y = e.down ? Math.PI / 2 : 0;
      group.scale.setScalar(q);
      g.add(group);
      const bar = box(0.84, 0.16, 0.24, new MeshStandardMaterial({ color: hue, emissive: hue, emissiveIntensity: 0.35, roughness: 0.4 }), 0, 0.6, 0, group);
      const posts = this.prop("gate-posts", { pair: tint(hue, 0.35) });
      group.add(posts);
      const leaf = (s: number): Mesh => {
        const d = this.prop("gate-leaf", { pair: tint(hue, 0.4) });
        d.position.x = s * 0.46;
        d.rotation.y = s > 0 ? Math.PI : 0;
        group.add(d);
        return d;
      };
      const map = badge(hue, e.kind);
      const mark = round(0.25, new MeshStandardMaterial({ map, emissiveMap: map, emissive: "#FFFFFF", emissiveIntensity: 0.45, roughness: 0.4 }), 0, 0.78, 0, group);
      mark.rotation.y = -group.rotation.y;
      // Locked open: a broad gold ring closes round the mark, and stays.
      const ring = flat(0.29, 0.385, gold, 0, 0.032, 0, group);
      this.gates.push({ group, bar, posts, leaves: [leaf(-1), leaf(1)], mark, ring, hue });
    }
    /* design-lint-ignore-end */
  }

  /** A gate as it stands: its bar and doors shut, or swung back with its mark on the threshold; gold once it stays open. */
  private setGate(p: GateParts, open: number, locked: boolean): void {
    const e = open * open * (3 - 2 * open);
    p.bar.visible = open < 0.35;
    p.leaves.forEach((d, i) => {
      const s = i ? 1 : -1;
      d.position.x = s * (0.46 - 0.09 * e);
      d.rotation.y = (s > 0 ? Math.PI : 0) + e * s * (locked ? 1.5 : 1.12);
    });
    p.mark.position.y = 0.78 - 0.75 * e;
    p.mark.scale.setScalar(1 + 0.08 * e);
    p.ring.visible = locked && open > 0.8;
    const mats = Array.isArray(p.posts.material) ? p.posts.material : [p.posts.material];
    const pair = mats.find((x) => x.name === "pair") as MeshPhysicalMaterial | undefined;
    if (pair) tint(locked && open > 0.8 ? LIT : p.hue, locked ? 0.9 : 0.35 + 0.85 * e)(pair);
  }

  draw(state: Readonly<TiltState>, size: CanvasSize, ratio: number): void {
    if (!this.walnut) this.loadWalnut();
    noteTableStage(tableStage, size, state);
    const v = (this.view = tableView(size.width, size.height));
    const end = tableEnd(state);
    const now = (this.now = tableNow(state, this.mem));
    if (now.t !== this.built) this.build(tableMaze(mazeNow(state)));
    const all = state.list.length;
    if (all !== this.count) {
      this.count = all;
      for (let n = 0; n < all; n++) {
        const [x, y, z] = pipAt(n, all), bezel = this.prop("pip-bezel"), jewel = this.prop("pip");
        bezel.position.set(x, y - 0.005, z);
        jewel.position.set(x, y, z);
        this.pips.push(jewel);
        this.table.add(bezel, jewel);
      }
    }
    this.table.rotation.set(now.lean.z, 0, -now.lean.x);
    const come = 1 - now.arrive;
    this.maze!.position.y = -0.5 * come * come;
    now.balls.forEach((b, i) => {
      const m = this.balls[i]!;
      m.visible = b.sunk < 1;
      m.position.set(b.x, b.y, b.z);
      m.scale.setScalar(b.r);
      m.quaternion.set(...b.roll).multiply(SWIRL_AXIS);
    });
    if (now.balls.length < 2) this.balls[1]!.visible = false;
    now.gates.forEach((g, i) => this.setGate(this.gates[i]!, g.open, g.locked));
    now.keys.forEach((u, i) => {
      const k = this.keys[i]!;
      k.visible = u < 1;
      k.position.y = (0.1 + 1.4 * u) * now.t.q;
      k.scale.setScalar(1.12 * now.t.q * (1 - u * u));
    });
    now.down.forEach((on, i) => {
      const mats = this.dishes[i]!.material;
      for (const x of Array.isArray(mats) ? mats : [mats]) if (x.name === "pair") (x as MeshPhysicalMaterial).emissiveIntensity = on ? 1.4 : 0.4;
      ((this.dishes[i]!.userData["mark"] as Mesh).material as MeshStandardMaterial).emissiveIntensity = on ? 0.8 : 0.5;
    });
    this.cups.forEach((c, i) => {
      const on = !!now.balls[i]?.home;
      c.ring.emissiveIntensity = on ? 1 : 0.22;
      c.pair.emissiveIntensity = on ? 1.3 : 0.45;
    });
    this.pips.forEach((p, n) => {
      const m = p.material as MeshPhysicalMaterial, lit = n < state.mazes;
      if (p.userData["lit"] === lit && p.userData["now"] === (n === state.mazes)) return;
      p.userData["lit"] = lit;
      p.userData["now"] = n === state.mazes;
      tint(lit ? LIT : n === state.mazes ? "#7A5A22" : "#1A120C", lit ? 1.5 : n === state.mazes ? 0.5 : 0)(m); // design-lint-ignore: 3D game art
    });
    const r = (v.pad.r / v.unit) * 1.05;
    for (const m of this.pad) {
      m.scale.set(r, r * 1.2, r);
      m.position.set(v.padAt[0], TABLE.bench + 0.27, v.padAt[2]);
    }
    const [kx, kz] = knobAt(state);
    this.knob.scale.setScalar(r);
    this.knob.position.set(v.padAt[0] + kx * r, TABLE.bench + 0.25, v.padAt[2] + kz * r);
    for (const l of this.sun) l.light.intensity = l.full * (1 - end.dark * 0.6);
    this.host.scene.environmentIntensity = this.env * (1 - end.dark * 0.5);
    if (this.host.software) liteMaterials(this.host.scene);
    this.host.setCamera(v.cam);
    this.host.render(size.width, size.height, ratio);
  }

  private loadWalnut(): void {
    const url = strategyArtUrl("bt-walnut");
    if (!url) return;
    const t = new TextureLoader().load(url);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(0.09, 0.09);
    this.walnut = t;
  }

  overlay(ctx: Ctx, state: Readonly<TiltState>, size: CanvasSize): void {
    if (this.now && this.view) drawTableOver(ctx, state, size, this.view, this.now, true);
    drawBoxDim(ctx, "tilt", performance.now());
  }

  dispose(): void {
    this.undoLights();
    this.walnut?.dispose();
    this.host.dispose();
  }
}

export async function createTiltTable(canvas: HTMLCanvasElement, onLost: () => void): Promise<TiltTableView | null> {
  const props = await loadProps(TILTTABLE_3D_URL);
  const host = createHost(canvas, onLost, { alpha: true });
  return host ? new TiltTableView(host, props) : null;
}
export const preloadTiltTable = (): Promise<unknown> => loadProps(TILTTABLE_3D_URL);
