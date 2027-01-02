/**
 * Bomb Defusal's case in 3D (the Attention redesign, 14 Dec 2026, Joe's gallery round 3; display only): Blender props
 * (scripts/three-art/bomb.py, public/3d/bomb/bomb.glb) laid out from the 2D case's own geometry (bombCase.tsx
 * `caseGeometry`, both its top-deck and side-deck layouts) on the engine's ground plane, seen from straight above
 * through `topDownPose` (a narrow lens, so a part raised a few px lands within 2 px of its 2D place and the case's tap
 * buttons, laid from the same geometry, stay on it). Brushed aluminium with a lit chamfer, rubber corner guards,
 * cross-head screws, a recessed tray, a green board with chips and capacitors, terminal blocks with brass screws and
 * ferrules, insulated wires, domed keys that sink when pressed, a glass LED and a slide switch, each prop modelled once in
 * its unit frame and scaled here. The 2D canvas still draws over it (BombCase `layer="overlay"`): the lit display, the
 * LED's glow, labels, the reveal's numbers and the blast.
 *
 * Off by default like every 3D view (src/config/threeConfig.ts; on one device localStorage "duelz-3d:v1" = "bomb").
 */
import { Color, CubicBezierCurve3, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3, type Material } from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { WIRE_HEX, type BombButton, type BombSwitch, type WireColour } from "@/lib/duel/bomb";
import { caseGeometry } from "@/puzzles/bombCase";
import { createHost, type ThreeHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import { loadProps, type Prop, type PropSet } from "../loader";
import { cameraMatrices, topDownPose } from "../projection";
import type { ThreeView, ThreeViewModule } from "../view";
import { BOMB_3D_URL } from "./bomb3d.data";

export interface BombCaseState {
  wires: readonly WireColour[];
  buttons: readonly BombButton[];
  switchPosition: BombSwitch;
  cut: readonly number[];
  pressed: readonly ("A" | "B")[];
  status: "live" | "safe" | "dead";
  width: number;
  height: number;
}

const KEY_FILL: Record<WireColour, string> = {
  RED: "#C93A45", // design-lint-ignore: 3D game art
  BLUE: "#3C6FD6", // design-lint-ignore: 3D game art
  GREEN: "#2E9E5E", // design-lint-ignore: 3D game art
  YELLOW: "#C9A21E", // design-lint-ignore: 3D game art
  WHITE: "#8A93A8", // design-lint-ignore: 3D game art
  BLACK: "#3A3D4A", // design-lint-ignore: 3D game art
}; // design-lint-ignore

/** Heights above the ground (scene y), in px like the plane. */
const SHELL_H = 26;
const TRAY_Y = SHELL_H - 8;
const WIRE_R = 4.5;
/** A wire is laid as this many straight lengths of the wire prop along the 2D wire's own curve. */
const WIRE_SEGS = 14;

/** A prop's material tinted to `hex` (a clone; the tints are disposed with the view). */
function tint(m: Material | Material[], hex: string, emissive = 0): MeshStandardMaterial {
  const base = (Array.isArray(m) ? m[0] : m) as MeshStandardMaterial;
  const c = base.clone();
  c.color = new Color(hex);
  if (emissive > 0) {
    c.emissive = new Color(hex);
    c.emissiveIntensity = emissive;
  }
  return c;
}

class BombView implements ThreeView<BombCaseState> {
  private readonly host: ThreeHost;
  private readonly props: PropSet;
  private readonly root = new Group();
  private readonly dynamic = new Group();
  private builtFor = "";
  private dynFor = "";
  private disposeLights: () => void = () => undefined;
  private tints: Material[] = [];

  constructor(host: ThreeHost, props: PropSet) {
    this.host = host;
    this.props = props;
    host.scene.background = new Color("#05060B"); // design-lint-ignore: 3D game art
    host.scene.add(this.root);
    host.scene.add(this.dynamic);
  }

  private prop(name: string): Prop {
    const p = this.props.get(name);
    if (!p) throw new Error(`bomb.glb has no ${name}`);
    return p;
  }

  private clear(g: Group): void {
    for (const child of [...g.children]) g.remove(child);
  }

  private mesh(name: string, material?: Material | Material[]): Mesh {
    const p = this.prop(name);
    const m = new Mesh(p.geometry, material ?? p.material);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  /** A box prop (x, z −0.5 … 0.5, y 0 … 1) over the px rectangle (x, z, w, d) from height y to y + h. */
  private box(g: Group, name: string, x: number, y: number, z: number, w: number, h: number, d: number, material?: Material | Material[]): Mesh {
    const m = this.mesh(name, material);
    m.position.set(x + w / 2, y, z + d / 2);
    m.scale.set(w, h, d);
    g.add(m);
    return m;
  }

  /** A round prop (radius 1, y 0 … top) centred at (x, z), radius r, height h. */
  private round(g: Group, name: string, x: number, y: number, z: number, r: number, h: number, material?: Material | Material[]): Mesh {
    const m = this.mesh(name, material);
    m.position.set(x, y, z);
    m.scale.set(r, h, r);
    g.add(m);
    return m;
  }

  /** A length prop along x (x 0 … 1, radius 1) from a to b, radius r. */
  private length(g: Group, name: string, a: Vector3, b: Vector3, r: number, material?: Material | Material[]): Mesh {
    const m = this.mesh(name, material);
    const dir = b.clone().sub(a);
    const len = dir.length();
    m.position.copy(a);
    m.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), dir.normalize()));
    m.scale.set(len, r, r);
    g.add(m);
    return m;
  }

  private tinted(name: string, hex: string, emissive = 0): MeshStandardMaterial {
    const t = tint(this.prop(name).material, hex, emissive);
    // The soft sheen on vinyl follows the existing light around each bend.
    if (name === "wire") {
      t.roughness = 0.34;
      t.metalness = 0;
    }
    this.tints.push(t);
    return t;
  }

  /** The case's fixed body for this size, layout and wire count. */
  private build(s: BombCaseState): void {
    this.clear(this.root);
    this.disposeLights();
    const W = s.width;
    const H = s.height;
    const n = s.wires.length;
    const g = caseGeometry(W, H, n);
    const { pad, inner, wireTop, wireBot, tl, tr, disp, deck } = g;
    this.disposeLights = applyLighting(this.host.renderer, this.host.scene, "studio", 900, {
      centre: [W / 2, 0, H / 2],
      half: Math.max(W, H) * 0.6,
      mapSize: 1024,
      radius: 4,
    });
    // the shell: a base slab under the tray and a chamfered rim round it, so the tray sits recessed inside
    this.box(this.root, "shell", pad, 0, pad, W - 2 * pad, TRAY_Y, H - 2 * pad);
    const rimL = inner.x - pad;
    const rimT = inner.y - pad;
    this.box(this.root, "shell", pad, 0, pad, W - 2 * pad, SHELL_H, rimT);
    this.box(this.root, "shell", pad, 0, inner.y + inner.h, W - 2 * pad, SHELL_H, H - pad - (inner.y + inner.h));
    this.box(this.root, "shell", pad, 0, pad, rimL, SHELL_H, H - 2 * pad);
    this.box(this.root, "shell", inner.x + inner.w, 0, pad, W - pad - (inner.x + inner.w), SHELL_H, H - 2 * pad);
    // rubber corner guards and cross-head screws
    const cg = Math.min(28, rimL + 12);
    for (const [cx, cz] of [
      [pad, pad],
      [W - pad - cg, pad],
      [pad, H - pad - cg],
      [W - pad - cg, H - pad - cg],
    ] as const)
      this.box(this.root, "corner", cx - 1, SHELL_H - 4, cz - 1, cg, 7, cg);
    const sx = Math.max(pad + 6, rimL * 0.5 + pad * 0.5);
    for (const [x, z] of [
      [sx, sx],
      [W - sx, sx],
      [sx, H - sx],
      [W - sx, H - sx],
    ] as const)
      this.round(this.root, "screw", x, SHELL_H + 3, z, 4.5, 4);
    // the tray and the green board
    this.box(this.root, "tray", inner.x, TRAY_Y - 2, inner.y, inner.w, 4, inner.h);
    const boardR = g.layout === "side" ? deck.x - 4 : inner.x + inner.w - 8;
    this.box(this.root, "pcb", inner.x + 8, TRAY_Y + 2, wireTop - 8, boardR - inner.x - 8, 2, wireBot - wireTop + 16);
    // chips and capacitors between the wires
    for (let i = 0; i < n - 1; i += 2) {
      const yy = (g.wireY(i) + g.wireY(i + 1)) / 2;
      const cx = tl + 20 + ((i * 23) % 60);
      this.box(this.root, "chip", cx, TRAY_Y + 4, yy - 4, 22, 3, 8);
      this.round(this.root, "cap", tr - 40 - ((i * 17) % 50), TRAY_Y + 4, yy, 4, 8);
    }
    // terminal blocks either side of the wires
    for (const x of [tl - 18, tr + 2]) this.box(this.root, "block", x, TRAY_Y + 4, wireTop - 6, 16, 7, wireBot - wireTop + 12);
    // the deck (along the top, or a column on the right), the display's bezel and glass, the LED's socket, the switch's slot
    this.box(this.root, "deck", deck.x, TRAY_Y + 2, deck.y, deck.w, 8, deck.h);
    this.box(this.root, "bezel", disp.x - 5, TRAY_Y + 10, disp.y - 5, disp.w + 10, 3, disp.h + 10);
    this.box(this.root, "face", disp.x, TRAY_Y + 12, disp.y, disp.w, 1.6, disp.h);
    this.round(this.root, "socket", g.led.x, TRAY_Y + 10, g.led.y, 9, 2);
    this.box(this.root, "slot", g.sw.x - 20, TRAY_Y + 10, g.sw.y - 6, 40, 2, 12);
    for (const label of ["A", "B"] as const) {
      const k = g.keys[label];
      this.box(this.root, "slot", k.x - g.kz, TRAY_Y + 9, k.y - g.kz + 2, g.kz * 2, 2, g.kz * 2);
    }
  }

  /** What changes with play: the wires (whole or cut), the keys (up or sunk), the switch and the LED. */
  private buildDynamic(s: BombCaseState): void {
    this.clear(this.dynamic);
    for (const t of this.tints) t.dispose();
    this.tints = [];
    const g = caseGeometry(s.width, s.height, s.wires.length);
    const { tl, tr, kz } = g;
    const wireY = TRAY_Y + 4 + WIRE_R;
    s.wires.forEach((colour, i) => {
      const y = g.wireY(i);
      const isCut = s.cut.includes(i);
      const sag = 4 + (i % 3) * 2;
      const mid = (tl + tr) / 2 + (i % 2 ? 18 : -18);
      const colourMat = this.tinted("wire", colour === "BLACK" ? "#2C2C36" : WIRE_HEX[colour]); // design-lint-ignore: 3D game art
      const segs: [number, number][] = isCut
        ? [
            [tl, mid - 7],
            [mid + 7, tr],
          ]
        : [[tl, tr]];
      for (const [a, b] of segs) {
        // The 2D wire's own bezier (bombCase.tsx), laid on the board and dipping a little where it sags.
        const curve = new CubicBezierCurve3(
          new Vector3(a, wireY, y),
          new Vector3(a + (b - a) * 0.33, wireY - 1.5, y + sag),
          new Vector3(a + (b - a) * 0.66, wireY - 1.5, y + sag),
          new Vector3(b, wireY, y),
        );
        const pts = curve.getPoints(WIRE_SEGS);
        for (let k = 0; k < WIRE_SEGS; k++) {
          const p0 = pts[k]!;
          const p1 = pts[k + 1]!;
          // each length overlaps the next a little, so the joins never open on the curve
          const over = p1.clone().sub(p0).multiplyScalar(0.08);
          this.length(this.dynamic, "wire", p0.clone().sub(k ? over : new Vector3()), p1.clone().add(k < WIRE_SEGS - 1 ? over : new Vector3()), WIRE_R, colourMat);
        }
        if (isCut) {
          const end = a === tl ? b : a;
          const out = a === tl ? 1 : -1;
          const at = new Vector3(end, wireY, y + sag * 0.9);
          this.length(this.dynamic, "copper", at, at.clone().add(new Vector3(out * 4, 0, 0)), WIRE_R - 1);
        }
      }
      for (const x of [tl - 10, tr + 10]) this.round(this.dynamic, "terminal", x, TRAY_Y + 11, y, 4.8, 3);
      for (const x of [tl + 2, tr - 2]) {
        const from = new Vector3(x - 4, wireY, y);
        this.length(this.dynamic, "ferrule", from.clone().add(new Vector3(4, 0, 0)), from.clone().add(new Vector3(12, 0, 0)), WIRE_R + 0.6);
      }
    });
    // keys: domed caps that sink 3 px when pressed
    for (const b of s.buttons) {
      const k = g.keys[b.label];
      const down = s.pressed.includes(b.label);
      this.box(this.dynamic, "key", k.x - kz + 1, TRAY_Y + 11 - (down ? 3 : 0), k.y - kz + 1, (kz * 2 - 2) / 2, 9, (kz * 2 - 4) / 2, this.tinted("key", KEY_FILL[b.colour]));
      const last = this.dynamic.children[this.dynamic.children.length - 1] as Mesh;
      last.position.set(k.x, TRAY_Y + 11 - (down ? 3 : 0), k.y);
    }
    // the switch's knob
    const sd = s.switchPosition === "LEFT" ? -13 : s.switchPosition === "RIGHT" ? 13 : 0;
    this.box(this.dynamic, "knob", g.sw.x - 5 + sd, TRAY_Y + 12, g.sw.y - 8, 10, 6, 16);
    // the LED: glass over a coloured emitter (its glow is the 2D overlay's)
    const on = s.status === "safe" ? "#46E38A" : s.status === "dead" ? "#3A1418" : "#FF3B3B"; // design-lint-ignore: 3D game art
    this.round(this.dynamic, "led", g.led.x, TRAY_Y + 11, g.led.y, 6.5, 4, this.tinted("led", on, s.status === "dead" ? 0 : 1.4));
  }

  draw(state: Readonly<BombCaseState>, size: CanvasSize, ratio: number): void {
    const key = `${state.width}x${state.height}:${state.wires.length}`;
    if (key !== this.builtFor) {
      this.build(state);
      this.builtFor = key;
      this.dynFor = "";
    }
    const dyn = JSON.stringify([state.wires, state.buttons, state.cut, state.pressed, state.switchPosition, state.status, key]);
    if (dyn !== this.dynFor) {
      this.buildDynamic(state);
      this.dynFor = dyn;
    }
    if (this.host.software) liteMaterials(this.host.scene);
    this.host.setCamera(cameraMatrices(topDownPose(state.width, state.height, { fovY: 12 }), state.width, state.height));
    this.host.render(size.width, size.height, ratio);
  }

  overlay(): void {
    /* BombCase draws its own overlay (layer="overlay") on its 2D canvas. */
  }

  dispose(): void {
    this.clear(this.dynamic);
    this.clear(this.root);
    for (const t of this.tints) t.dispose();
    this.disposeLights();
    this.host.dispose();
  }
}

/** The view on a given host and props (a check can build one with no renderer to prove it only reads the state). */
export function bombViewOn(host: ThreeHost, props: PropSet): ThreeView<BombCaseState> {
  return new BombView(host, props);
}

export const threeView: ThreeViewModule<BombCaseState> = {
  supports: () => true,
  preload: () =>
    loadProps(BOMB_3D_URL).then(
      () => undefined,
      () => undefined,
    ),
  async create(canvas, _state, onLost) {
    const props = await loadProps(BOMB_3D_URL);
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new BombView(host, props);
  },
};
