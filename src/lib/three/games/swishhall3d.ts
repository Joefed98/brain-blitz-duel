/**
 * Swish's signed office in 3D (binRev 12, today's stamp; Dec 2026; display only, never read by the sim): the mock-up's own
 * scene (branch claude/sports-mockups-a, scenes/swishapp.ts) with its Blender models, seen through the booth's own camera.
 * Everything that moves is placed by the 2D look's facts (swishLook.renderer.ts), so both views show the same picture; the
 * 2D look is what a weak phone, reduced motion or a phone without WebGL draws.
 *
 * The scene is in the mock-up's units inside `office`, which is scaled so that one unit outside it is one sim px.
 */
import {
  BoxGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, CustomBlending, CylinderGeometry, DataTexture, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, LinearFilter, Matrix4, Mesh,
  MeshBasicMaterial, OneFactor, OneMinusSrcAlphaFactor, Path, PlaneGeometry, Quaternion, Shape, ShapeGeometry, SrcAlphaFactor, SrcColorFactor, TorusGeometry, TubeGeometry, Vector3, ZeroFactor,
  type BufferGeometry, type Material, type MeshPhysicalMaterial, type Object3D,
} from "three";
import {
  drawSwishLookBehind, drawSwishLookGlow, drawSwishLookOver, drawSwishLookUnder, swItemNow, swLineNow, swLookNow, swMouthLit, swNumber, swNumberAt, swPapersNow, type SwNow, type SwPaper,
} from "@/lib/arcade/swishLook.renderer";
import { swLive, swNewView } from "@/lib/arcade/swish10.renderer";
import { SW_BALL_R, SW_BOOKS, SW_CRATE, SW_FAN, SW_GLASS, SW_RIM_H, SW_RIM_R, swItemAt, type SwItem, type SwState } from "@/lib/arcade/swish10";
import { SW_EYE, SW_TARGET, swPose } from "@/lib/arcade/swishLayout";
import type { BinTossState } from "@/lib/arcade/binToss";
import type { ThreeHost } from "../host";
import type { CanvasSize } from "@/lib/arcade/engine";
import type { ThreeView } from "../view";
import { b, framed, LookKit, PaintLayer, ScreenCard, type LookParts } from "./lookKit3d";

/** One sim px in the mock-up's units. */
const U = 0.46 / 24;
/** What the packed panorama was divided by (scripts/three-art/sports_a). */
const ENV_SCALE = 16;
/** Drawn in this order, all among the solid things: the room, what is laid on it, what stands in it, the papers. */
const ROOM = 0, UNDER = 2, LINE = 3, THINGS = 4, MOUTH = 5, PAPERS = 6, NUMBERS = 7;
const put = (x: number, z: number, h: number) => new Vector3(x * U, h * U, -z * U);

interface Item {
  at: Group;
  /** Leans and gives under a knock. */
  give: Group;
  head?: Group;
  blades?: Group;
  line: [ScreenCard, ScreenCard];
  number: ScreenCard;
  drawn: HTMLCanvasElement | null;
}

export class SwishHall implements ThreeView<BinTossState> {
  private readonly kit: LookKit;
  private readonly office = new Group();
  private readonly under: PaintLayer;
  private readonly behind: PaintLayer;
  private readonly glow: PaintLayer;
  private readonly bin = new Group();
  private readonly dolly: Group;
  private readonly mouth: MeshBasicMaterial;
  private items: Item[] = [];
  private dealt: readonly SwItem[] | null = null;
  private readonly papers: { group: Group; faces: Mesh[] }[] = [];
  private readonly paper: MeshPhysicalMaterial;
  private readonly teal: Material;
  private readonly chrome: Material;
  private readonly dark: Material;
  private readonly forward = new Vector3(SW_TARGET[0] - SW_EYE[0], SW_TARGET[1] - SW_EYE[1], SW_TARGET[2] - SW_EYE[2]).normalize();
  private now: SwNow | null = null;

  constructor(
    private readonly host: ThreeHost,
    parts: LookParts,
  ) {
    const kit = (this.kit = new LookKit(host, parts));
    host.scene.add(this.office);
    this.office.scale.setScalar(1 / U);
    kit.panorama(parts.pictures["env"], ENV_SCALE, 0.8);
    this.room(parts);
    for (const [colour, k, from] of [["#ff9f63", 0.95, [-2.2, 6.7, 3.8]], ["#fff4e6", 2.15, [-2.0, -3.6, 4.9]]] as const) {
      const l = new DirectionalLight(colour, k);
      l.position.copy(b(from[0], 5 + from[1], from[2] + 0.3));
      l.target.position.copy(b(0, 5, 0.3));
      this.office.add(l, l.target);
    }
    this.under = new PaintLayer(kit, "lay", UNDER);
    this.behind = new PaintLayer(kit, "add", MOUTH + 0.5);
    this.glow = new PaintLayer(kit, "add", 60);
    this.teal = kit.std("#12a594", 0.45, 0, { clearcoat: 0.4 });
    this.chrome = kit.std("#e8ecf4", 0.16, 1);
    this.dark = kit.std("#16181e", 0.4, 0.1);

    const pail = kit.prop("bin");
    pail.scale.set(0.455, 0.843 / 1.955, 0.455);
    // its warm mouth, brighter as a paper drops in, laid on it before the papers
    this.mouth = kit.own(new MeshBasicMaterial({ map: kit.softMap(), color: "#ff7822", blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneFactor, depthWrite: false, toneMapped: false }));
    const mouth = kit.mesh(new CircleGeometry(SW_RIM_R * 0.95 * U, 48), this.mouth);
    mouth.rotation.x = -Math.PI / 2;
    mouth.position.y = SW_RIM_H * U;
    mouth.renderOrder = MOUTH;
    this.bin.add(this.stand(pail), mouth);
    this.dolly = this.makeDolly();
    this.office.add(this.bin, this.stand(this.dolly));

    this.paper = kit.std("#fbf6f4", 0.8, 0, { map: this.ramp(), emissive: "#b8b0c0", emissiveIntensity: 0.2 });
    kit.dim(this.paper, 0.6);
  }

  /** Light to dark, by the first texture coordinate: the papers' own painted folds (pack.ts `shadeUv`). */
  private ramp(): DataTexture {
    const d = new Uint8Array(256 * 4).map((_, i) => (i % 4 === 3 ? 255 : i >> 2));
    const t = this.kit.own(new DataTexture(d, 256, 1));
    t.minFilter = t.magFilter = LinearFilter;
    t.needsUpdate = true;
    return t;
  }

  /** What stands in the room is drawn after what is laid on it. (Not set on a group: that would put all of it before or after the rest.) */
  private stand<T extends Object3D>(o: T, order = THINGS): T {
    o.traverse((m) => {
      if (m instanceof Mesh) m.renderOrder = order;
    });
    return o;
  }

  private room(parts: LookParts): void {
    const { kit, office } = this;
    const light = kit.light(parts.pictures["light"]);
    const share: Readonly<Record<string, number>> = { floor: 0.14, desk: 0.3, rug: 0.1, wall: 0.2, ceil: 0.1 };
    const gain = { value: 0.69 };
    const lit = (name: string) =>
      kit.prop(name, (m, n) => {
        if (share[n] !== undefined) kit.dim(m, share[n]!);
        if (n === "floor") m.color.set("#6b5247");
        return light ? kit.baked(m, light, { gain, live: 0.85 }) : m;
      });
    office.add(this.stand(lit("room"), ROOM), this.stand(lit("roompics"), ROOM));
    const city = kit.mesh(new PlaneGeometry(25, 12.5), kit.own(new MeshBasicMaterial({ map: kit.map(parts.pictures["view"]), toneMapped: false })));
    city.position.copy(b(0.6, 11.2, 5.55));
    office.add(city);
    // the desk nearest you sits back in the shade, as in the signed picture
    const shade = kit.canvas(8, 256, (g) => {
      const l = g.createLinearGradient(0, 0, 0, 256);
      l.addColorStop(0, "rgb(176,122,66)");
      l.addColorStop(1, "rgb(146,96,44)");
      g.fillStyle = l;
      g.fillRect(0, 0, 8, 256);
    });
    const desk = kit.mesh(new PlaneGeometry(4.2, 1.62), kit.own(new MeshBasicMaterial({ map: shade, depthWrite: false, toneMapped: false, blending: CustomBlending, blendSrc: ZeroFactor, blendDst: SrcColorFactor })));
    desk.rotation.x = -Math.PI / 2;
    desk.position.copy(b(0, 0.07 - 0.81, 1.0365));
    desk.renderOrder = ROOM + 1;
    desk.visible = !!shade;
    office.add(desk);
    const bulb = kit.lit("#ffe2ae");
    [-1.72, 0, 1.72].forEach((x, i) => {
      const l = kit.prop(`lamp${i}`, () => bulb);
      l.renderOrder = ROOM;
      office.add(l, kit.glow(b(x, 6.3, 5.24), 1.52, "#ffa752", 0.6));
    });
  }

  /* ---------------------------------------------------------------- the things on the floor, at the sim's own sizes */

  /** A model fitted to a box in sim px: w across, d deep, from h0 to h1. */
  private fit(name: string, w: number, d: number, h0: number, h1: number): Group {
    const m = this.kit.prop(name);
    m.geometry.computeBoundingBox();
    const box = m.geometry.boundingBox!;
    const size = box.getSize(new Vector3());
    const g = new Group();
    g.add(m);
    g.scale.set((w * U) / size.x, ((h1 - h0) * U) / size.y, (d * U) / size.z);
    g.position.set(-((box.min.x + box.max.x) / 2) * g.scale.x, h0 * U - box.min.y * g.scale.y, -((box.min.z + box.max.z) / 2) * g.scale.z);
    return g;
  }
  private group(...o: Object3D[]): Group {
    const g = new Group();
    g.add(...o);
    return g;
  }

  /** The dolly the bin rides when it moves. */
  private makeDolly(): Group {
    const { kit } = this;
    const ring = kit.mesh(new CylinderGeometry(25 * U, 25 * U, 1.6 * U, 48), kit.std("#23262e", 0.5, 0.2));
    ring.position.y = 4 * U;
    const lip = kit.mesh(new TorusGeometry(25 * U, 0.7 * U, 8, 56), this.chrome);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 4.6 * U;
    const wheel = kit.own(new CylinderGeometry(2 * U, 2 * U, 1.6 * U, 16));
    const wheels = Array.from({ length: 6 }, (_, i) => {
      const w = new Mesh(wheel, this.dark);
      const a = 0.3 + (i * Math.PI) / 3;
      w.rotation.z = Math.PI / 2;
      w.position.set(22 * U * Math.cos(a), 2 * U, 22 * U * Math.sin(a));
      return w;
    });
    return this.group(ring, lip, ...wheels);
  }

  private crate(): Group {
    return this.group(this.fit("box", 40.4, 32.4, 0, 46), this.fit("box", 39.8, 31.8, 46, 84.2));
  }
  /** The signed stool, its legs set to the four corners of the sim's block. */
  private books(): Group {
    const g = this.group(this.fit("books", 37, 25, 45, 88.4));
    const wood = this.kit.prop("stool").material;
    const seat = this.kit.mesh(new CylinderGeometry(1, 1, 1, 48), Array.isArray(wood) ? wood[0]! : wood);
    seat.scale.set(18 * U, 4 * U, 12.4 * U);
    seat.position.y = 43 * U;
    g.add(seat);
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(this.kit.rod(new Vector3(x * 11.5 * U, 42 * U, z * 7.6 * U), new Vector3(x * 17.2 * U, 0, z * 11.2 * U), 0.95 * U, this.chrome, 12));
    return g;
  }
  /** The springy pad, stood on its edge: the signed trampoline's frame, springs and mat at the sim's own size. */
  private pad(): Group {
    const { kit } = this;
    const [w, h0, h1, r] = [24.4, 1.6, 96.4, 5];
    const round = (k: number) => {
      const s = new Shape();
      const [x, a, e, q] = [w - k, h0 + k, h1 - k, Math.max(1, r - k * 0.55)];
      s.moveTo(-x + q, a);
      s.lineTo(x - q, a);
      s.quadraticCurveTo(x, a, x, a + q);
      s.lineTo(x, e - q);
      s.quadraticCurveTo(x, e, x - q, e);
      s.lineTo(-x + q, e);
      s.quadraticCurveTo(-x, e, -x, e - q);
      s.lineTo(-x, a + q);
      s.quadraticCurveTo(-x, a, -x + q, a);
      return s;
    };
    const path = (k: number) => new CatmullRomCurve3(round(k).getSpacedPoints(160).slice(0, -1).map((p) => new Vector3(p.x * U, p.y * U, 0)), true);
    const tube = kit.mesh(new TubeGeometry(path(1.9), 160, 1.9 * U, 10, true), this.teal);
    tube.scale.z = 2.1;
    const g = this.group(tube);
    const [o, i, n] = [path(3.4), path(7.6), 34];
    for (let k = 0; k < n; k++) {
      const [a, e] = [o.getPointAt((k + 0.5) / n), i.getPointAt((k + 0.5) / n)];
      const d = e.clone().sub(a);
      const out = new Vector3(0, 0, 1);
      const side = new Vector3().crossVectors(d, out).normalize();
      const pts = Array.from({ length: 21 }, (_, t) => a.clone().addScaledVector(d, t / 20).addScaledVector(side, Math.cos((t / 20) * Math.PI * 10) * 0.75 * U).addScaledVector(out, Math.sin((t / 20) * Math.PI * 10) * 0.75 * U));
      g.add(kit.mesh(new TubeGeometry(new CatmullRomCurve3(pts), 28, 0.22 * U, 3), this.chrome));
    }
    const mat = kit.mesh(new ExtrudeGeometry(round(7.4), { depth: 1.1, bevelEnabled: false, curveSegments: 8 }), kit.std("#4a3225", 0.6, 0, { clearcoat: 0.3 }));
    mat.scale.setScalar(U);
    mat.position.z = -0.55 * U;
    g.add(mat);
    const line = round(13);
    line.holes.push(new Path(round(15.2).getPoints(8)));
    const cream = kit.std("#f3e2c8", 0.6, 0, { side: DoubleSide });
    const face = kit.own(new ShapeGeometry(line, 8));
    for (const sd of [1, -1]) {
      const m = new Mesh(face, cream);
      m.scale.set(U, U, U * sd);
      m.position.z = 0.66 * U * sd;
      g.add(m);
    }
    for (const x of [-15, 15]) for (const z of [-3, 3]) g.add(kit.rod(new Vector3(x * U, 3 * U, z * U), new Vector3(x * U, 0.2 * U, z * U), 1.1 * U, this.chrome, 10));
    return g;
  }
  /** The glass shelf: the signed pane's glass and brass, sheared on its post as the sim's slab is, square on its ends. */
  private glass(): Group {
    const { kit } = this;
    const brass = kit.std("#d8a55a", 0.25, 1);
    const slab = new Group();
    slab.matrixAutoUpdate = false;
    slab.matrix.set(1, 0, 0, 0, 0.5, 1, 0, 86 * U, 0, 0, 1, 0, 0, 0, 0, 1);
    const clear = kit.std("#a9d6ea", 0.03, 0, { transparent: true, opacity: 0.34, clearcoat: 1, side: DoubleSide, depthWrite: false });
    kit.dim(clear, 1.6);
    slab.add(kit.mesh(new BoxGeometry(55 * U, 7 * U, 11 * U), clear));
    const shine = kit.canvas(256, 40, (q) => {
      const l = q.createLinearGradient(0, 40, 256, 0);
      for (const [at, v] of [[0.2, 0], [0.26, 0.5], [0.44, 0.25], [0.45, 0], [0.55, 0], [0.56, 0.4], [0.62, 0.2], [0.63, 0]] as const) l.addColorStop(at, `rgba(255,255,255,${v})`);
      q.fillStyle = l;
      q.fillRect(0, 0, 256, 40);
    });
    if (shine) {
      const front = kit.mesh(new PlaneGeometry(55 * U, 7 * U), kit.own(new MeshBasicMaterial({ transparent: true, depthWrite: false, map: shine })));
      front.position.z = 5.6 * U;
      slab.add(front);
    }
    const top = kit.mesh(new PlaneGeometry(55 * U, 11 * U), kit.own(new MeshBasicMaterial({ color: "#d9f4ff", transparent: true, opacity: 0.28, depthWrite: false })));
    top.rotation.x = -Math.PI / 2;
    top.position.y = 3.6 * U;
    slab.add(top);
    const bar = (w: number, h: number, d: number, x: number, y: number, z: number) => {
      const m = kit.mesh(new BoxGeometry(w * U, h * U, d * U), brass);
      m.position.set(x * U, y * U, z * U);
      slab.add(m);
    };
    for (const z of [-5.4, 5.4]) for (const y of [-3.4, 3.4]) bar(56, 1.2, 1.2, 0, y, z);
    for (const x of [-27.4, 27.4]) {
      for (const z of [-5.4, 5.4]) bar(1.2, 8, 1.2, x, 0, z);
      for (const y of [-3.4, 3.4]) bar(1.2, 1.2, 12, x, y, 0);
    }
    const post = kit.mesh(new CylinderGeometry(2 * U, 2 * U, 82 * U, 20), brass);
    post.position.y = 41 * U;
    const foot = kit.mesh(new CylinderGeometry(3.6 * U, 4 * U, 1.4 * U, 28), brass);
    foot.position.y = 0.7 * U;
    return this.group(slab, post, foot);
  }
  /** The fan on its stool: a little turned to you, so its cage reads; its wind still runs across. */
  private fan(side: number): { g: Group; head: Group; blades: Group } {
    const { kit } = this;
    const s = (8.1 / 0.95) * U;
    const hub = (yaw: number) => {
      const h = new Group();
      h.position.y = 51 * U;
      h.rotation.y = yaw;
      h.scale.setScalar(s);
      return h;
    };
    const [stand, head, blades] = [hub(-side), hub(-1.12 * side), new Group()];
    stand.add(kit.prop("fanstand"));
    const soft = (m: MeshPhysicalMaterial) => Object.assign(m, { transparent: true, opacity: 0.26, depthWrite: false });
    for (let i = 0; i < 5; i++) {
      const q = kit.prop("fanblades", soft);
      q.rotation.z = i * 0.21;
      blades.add(q);
    }
    head.add(blades, kit.prop("fancage"));
    return { g: this.group(stand, head, this.fit("stool", 15.6, 15.6, 0, 51 - 1.62 * (8.1 / 0.95))), head, blades };
  }

  /** The round's things, made once a setup. */
  private deal(items: readonly SwItem[]): void {
    if (this.dealt === items) return;
    for (const it of this.items) {
      this.office.remove(it.at);
      for (const c of [...it.line, it.number]) c.mesh.removeFromParent();
    }
    this.dealt = items;
    this.items = items.map((it) => {
      const give = new Group();
      give.matrixAutoUpdate = false;
      const fan = it.kind === SW_FAN ? this.fan(it.ang >= 16384 && it.ang < 49152 ? 1 : -1) : null;
      give.add(fan ? fan.g : it.kind === SW_CRATE ? this.crate() : it.kind === SW_BOOKS ? this.books() : it.kind === SW_GLASS ? this.glass() : this.pad());
      const at = this.stand(this.group(give));
      this.office.add(at);
      return {
        at, give, ...(fan ? { head: fan.head, blades: fan.blades } : {}), drawn: null,
        line: [new ScreenCard(this.kit, "lay", LINE, false), new ScreenCard(this.kit, "cut", LINE, false)], number: new ScreenCard(this.kit, "lay", NUMBERS, true),
      };
    });
  }

  private placeItems(now: SwNow): void {
    now.setup.items.forEach((it, i) => {
      const o = this.items[i]!;
      const p = swItemAt(it, now.tick);
      const q = swItemNow(now, i);
      o.at.position.copy(put(p.x / 256, p.z / 256, 0));
      // a fan's body stands; only its head swings
      o.give.matrix.set(1, -q.lean.x, 0, 0, 0, q.lean.y, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
      if (o.head) {
        const side = it.ang >= 16384 && it.ang < 49152 ? 1 : -1;
        o.head.rotation.y = -1.12 * side + (q.swing / 65536) * Math.PI * 2;
        o.blades!.rotation.z = -q.blades;
      } else o.give.matrix.multiply(new Matrix4().makeRotationY((p.ang / 65536) * Math.PI * 2));
    });
  }

  /** The gold line round what is called, and its number where two are. */
  private placeCalled(now: SwNow, size: CanvasSize): void {
    now.setup.items.forEach((it, i) => {
      const o = this.items[i]!;
      const { called, far } = swItemNow(now, i);
      const line = called >= 0 ? swLineNow(now, i, 1.5) : null;
      for (const card of o.line) card.mesh.visible = false;
      if (line) {
        if (o.drawn !== line.c) o.line[0].map.value = o.line[1].map.value = this.picture(line.c);
        o.drawn = line.c;
        o.line[0].map.value!.needsUpdate = true;
        for (const card of o.line) {
          card.place(size, { x: line.x + line.w / 2, y: line.y + line.h / 2 }, { x: line.w / 2, y: 0 }, { x: 0, y: -line.h / 2 }, this.deep(far + 6, 0));
        }
      }
      o.number.mesh.visible = false;
      if (called < 0 || now.called.length < 2) return;
      const n = swNumberAt(now.f, it, now.tick);
      o.number.map.value = this.number(called + 1);
      const p = swItemAt(it, now.tick);
      o.number.place(size, n.c, { x: n.ax.x * n.one * n.r, y: n.ax.y * n.one * n.r }, { x: n.skew * n.one * n.r, y: -n.one * n.r }, this.deep(Math.hypot(p.x / 256 - SW_EYE[0], p.z / 256 + SW_EYE[2]) - 30, 60));
    });
  }
  /** How deep along the view a point is that stands `along` the floor from under the eye, `h` up. */
  private deep(along: number, h: number): number {
    return along * Math.hypot(this.forward.x, this.forward.z) + (h - SW_EYE[1]) * this.forward.y;
  }
  private picture(c: HTMLCanvasElement): CanvasTexture {
    const t = this.kit.own(new CanvasTexture(c));
    t.premultiplyAlpha = true;
    t.generateMipmaps = false;
    t.minFilter = LinearFilter;
    return t;
  }
  private readonly numbers = new Map<number, ReturnType<LookKit["canvas"]>>();
  private number(n: number) {
    let t = this.numbers.get(n);
    if (t === undefined) {
      t = this.kit.canvas(128, 128, (g) => {
        g.translate(64, 64);
        swNumber(g, n, 63);
      });
      if (t) {
        t.premultiplyAlpha = true;
        t.colorSpace = "";
      }
      this.numbers.set(n, t);
    }
    return t;
  }

  /* ---------------------------------------------------------------- the papers */

  private sheet(i: number): { group: Group; faces: Mesh[] } {
    const have = this.papers[i];
    if (have) return have;
    const faces = [0, 1, 2].map((n) => {
      const m = this.kit.prop(`paper${n}`, () => this.paper);
      if (!i) trim(m.geometry);
      m.scale.setScalar(SW_BALL_R * U);
      m.renderOrder = PAPERS;
      return m;
    });
    const group = this.group(...faces);
    this.office.add(group);
    return (this.papers[i] = { group, faces });
  }
  private placePapers(list: readonly SwPaper[], size: CanvasSize): void {
    list.forEach((p, i) => {
      const { group, faces } = this.sheet(i);
      group.visible = true;
      const n = p.turns === undefined ? p.left! : 1;
      faces.forEach((m, j) => (m.visible = j === n));
      if (p.turns === undefined) faces[n]!.rotation.set(n * 1.7 + 0.4, n * 2.3, n * 0.9);
      else {
        // Crumpled paper tumbles off axis. Keep the throw's original
        // rotation and let a banked shot precess about the other two axes.
        const spin = p.turns * Math.PI * 2;
        faces[1]!.rotation.set(1.7 - spin, 2.3 + 0.48 * Math.sin(spin * 0.73), 0.9 + 0.32 * Math.sin(spin * 1.31));
      }
      group.quaternion.setFromAxisAngle(this.forward, p.turn);
      if (p.at) {
        group.position.copy(put(p.at.x, p.at.z, p.at.h));
        group.scale.setScalar(p.r);
      } else {
        // on the desk before you, by its place on the screen: so near that nothing stands before it
        const { at, scale } = onScreen(size, p.on!, p.r, HAND);
        group.position.copy(at).multiplyScalar(U);
        group.scale.setScalar(scale);
      }
    });
    for (let i = list.length; i < this.papers.length; i++) this.papers[i]!.group.visible = false;
  }

  /** Every piece where this state has it. */
  place(now: SwNow, size: CanvasSize): void {
    this.deal(now.setup.items);
    this.placeItems(now);
    const { bin } = now;
    this.bin.position.copy(put(bin.x, bin.z, 0));
    this.bin.rotation.z = -bin.rock;
    this.dolly.visible = now.setup.per > 0;
    this.dolly.position.copy(this.bin.position);
    // Catch the light inside the lip as a successful throw drops through.
    const catchLight = now.sunk && now.after < 15 ? Math.sin(Math.PI * now.after / 15) : 0;
    this.mouth.opacity = Math.min(1, swMouthLit(now) + 0.32 * catchLight);
    this.placePapers(swPapersNow(now), { width: size.width, height: now.f.floor });
  }

  draw(state: Readonly<BinTossState>, size: CanvasSize, ratio: number): void {
    const now = (this.now = swLookNow(state as SwState, size, (swLive.view ??= swNewView())));
    this.place(now, size);
    this.kit.look(framed(now.f.cam, { x: 0, y: 0, k: 1 }, size), SW_EYE);
    this.under.lay(size, (g) => drawSwishLookUnder(g, now));
    this.behind.lay(size, (g) => drawSwishLookBehind(g, now));
    this.glow.lay(size, (g) => drawSwishLookGlow(g, now));
    this.placeCalled(now, size);
    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<BinTossState>, size: CanvasSize): void {
    if (!this.now || this.now.s !== state) this.now = swLookNow(state as SwState, size, (swLive.view ??= swNewView()));
    drawSwishLookOver(ctx, this.now);
  }

  dispose(): void {
    this.kit.dispose();
    this.host.dispose();
  }
}

/** A crumpled paper is about a ball: no fold of it reaches more than a twentieth past the sim's own. */
function trim(g: BufferGeometry): void {
  const p = g.getAttribute("position");
  const v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    if (v.length() > PAST) p.setXYZ(i, ...v.setLength(PAST).toArray());
  }
}
const PAST = 1.05;

/** Nearer to the eye than the desk is anywhere on the screen. */
const HAND = 45;
/** Where a ball stands, `d` along the view, to be seen at (x, y) with radius `r` (css px), and how big it is for that. */
export function onScreen(size: CanvasSize, on: { x: number; y: number }, r: number, d: number): { at: Vector3; scale: number } {
  const pose = swPose(size.width, size.height);
  const focal = size.height / 2 / Math.tan((pose.fovY * Math.PI) / 360);
  const eye = new Vector3(...pose.eye);
  const z = new Vector3(...pose.target).sub(eye).normalize();
  const x = new Vector3().crossVectors(z, new Vector3(0, 1, 0)).normalize();
  const y = new Vector3().crossVectors(x, z);
  const at = eye.addScaledVector(z, d).addScaledVector(x, ((on.x - size.width / 2) / focal) * d).addScaledVector(y, ((size.height / 2 - on.y) / focal) * d);
  return { at, scale: (r * d) / focal / SW_BALL_R };
}

export const swishHallOn = (host: ThreeHost, parts: LookParts) => new SwishHall(host, parts);
