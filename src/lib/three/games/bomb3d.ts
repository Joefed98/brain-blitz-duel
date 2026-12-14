/**
 * Bomb Defusal's case in 3D (the Attention redesign, 14 Dec 2026, Joe's gallery round 3; display only): the 2D case's
 * own layout (bombCase.tsx `caseGeometry`) built as lit solids on the engine's ground plane, seen from straight above
 * through `topDownPose` (a narrow lens, so a part raised a few px lands within 2 px of its 2D place and the case's tap
 * buttons, laid from the same geometry, stay on it). Machined aluminium with bevelled edges, a recessed tray, a green
 * board, round insulated wires on brass terminals, domed keys that sink when pressed, a glass LED and a slide switch.
 * The 2D canvas still draws over it (BombCase `layer="overlay"`): the lit display, the LED's glow, labels, the reveal's
 * numbers and the blast. Procedural geometry (no Blender model): the case is boxes, tubes and spheres.
 *
 * Off by default like every 3D view (src/config/threeConfig.ts; on one device localStorage "duelz-3d:v1" = "bomb").
 */
import {
  BoxGeometry,
  CircleGeometry,
  Color,
  CubicBezierCurve3,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { CanvasSize } from "@/lib/arcade/engine";
import { WIRE_HEX, type BombButton, type BombSwitch, type WireColour } from "@/lib/duel/bomb";
import { caseGeometry } from "@/puzzles/bombCase";
import { createHost, type ThreeHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import { cameraMatrices, topDownPose } from "../projection";
import type { ThreeView, ThreeViewModule } from "../view";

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
const mat = (
  color: string,
  metalness: number,
  roughness: number,
  extra: Partial<{ emissive: string; emissiveIntensity: number }> = {},
) =>
  new MeshStandardMaterial({
    color: new Color(color),
    metalness,
    roughness,
    ...(extra.emissive
      ? { emissive: new Color(extra.emissive), emissiveIntensity: extra.emissiveIntensity ?? 1 }
      : {}),
  });

/** Heights above the ground (scene y), in px like the plane. */
const SHELL_H = 26;
const TRAY_Y = SHELL_H - 8;
const WIRE_R = 4.5;

class BombView implements ThreeView<BombCaseState> {
  private readonly host: ThreeHost;
  private readonly root = new Group();
  private readonly dynamic = new Group();
  private builtFor = "";
  private dynFor = "";
  private disposeLights: () => void = () => undefined;
  private readonly mats = {
    shell: mat("#5B6377", 0.8, 0.42), // design-lint-ignore
    rubber: mat("#17191F", 0, 0.9), // design-lint-ignore
    tray: mat("#0E1119", 0.2, 0.8), // design-lint-ignore
    pcb: mat("#124733", 0.1, 0.55), // design-lint-ignore
    deck: mat("#30364A", 0.6, 0.45), // design-lint-ignore
    bezel: mat("#2A2F3E", 0.7, 0.35), // design-lint-ignore
    face: mat("#07080C", 0.1, 0.25), // design-lint-ignore
    brass: mat("#D6A647", 1, 0.3), // design-lint-ignore
    block: mat("#3C4256", 0.5, 0.5), // design-lint-ignore
    sleeve: mat("#0A0B10", 0, 0.7), // design-lint-ignore
    copper: mat("#E89A4A", 1, 0.35), // design-lint-ignore
    slot: mat("#0B0F1C", 0.2, 0.8), // design-lint-ignore
    knob: mat("#DDE3F0", 0.8, 0.3), // design-lint-ignore
    chip: mat("#1A1B22", 0.2, 0.6), // design-lint-ignore
  };

  constructor(host: ThreeHost) {
    this.host = host;
    host.scene.background = new Color("#05060B"); // design-lint-ignore
    host.scene.add(this.root);
    host.scene.add(this.dynamic);
  }

  private clear(g: Group): void {
    for (const child of [...g.children]) {
      g.remove(child);
      (child as Mesh).geometry?.dispose();
    }
  }

  private box(
    g: Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: MeshStandardMaterial,
    radius = 0,
  ): Mesh {
    const geo =
      radius > 0
        ? new RoundedBoxGeometry(
            w,
            h,
            d,
            3,
            Math.min(radius, h / 2 - 0.01, w / 2 - 0.01, d / 2 - 0.01),
          )
        : new BoxGeometry(w, h, d);
    const mesh = new Mesh(geo, m);
    mesh.position.set(x + w / 2, y + h / 2, z + d / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  }

  /** The case's fixed body for this size and wire count. */
  private build(s: BombCaseState): void {
    this.clear(this.root);
    this.disposeLights();
    const W = s.width;
    const H = s.height;
    const n = s.wires.length;
    const g = caseGeometry(W, H, n);
    const { pad, inner, topH, wireTop, wireBot, tl, tr, disp } = g;
    this.disposeLights = applyLighting(this.host.renderer, this.host.scene, "studio", 900, {
      centre: [W / 2, 0, H / 2],
      half: Math.max(W, H) * 0.6,
      mapSize: 1024,
      radius: 4,
    });
    // the shell: a base slab under the tray and a bevelled rim round it, so the tray sits recessed inside
    this.box(this.root, pad, 0, pad, W - 2 * pad, TRAY_Y, H - 2 * pad, this.mats.shell, 12);
    const rimL = inner.x - pad;
    const rimT = inner.y - pad;
    this.box(this.root, pad, 0, pad, W - 2 * pad, SHELL_H, rimT, this.mats.shell, 8);
    this.box(this.root, pad, 0, inner.y + inner.h, W - 2 * pad, SHELL_H, H - pad - (inner.y + inner.h), this.mats.shell, 8);
    this.box(this.root, pad, 0, pad, rimL, SHELL_H, H - 2 * pad, this.mats.shell, 8);
    this.box(this.root, inner.x + inner.w, 0, pad, W - pad - (inner.x + inner.w), SHELL_H, H - 2 * pad, this.mats.shell, 8);
    // rubber corner guards
    for (const [cx, cz] of [
      [pad, pad],
      [W - pad - 26, pad],
      [pad, H - pad - 26],
      [W - pad - 26, H - pad - 26],
    ] as const)
      this.box(this.root, cx - 1, SHELL_H - 4, cz - 1, 28, 7, 28, this.mats.rubber, 6);
    // screws
    for (const [x, z] of [
      [pad + 16, pad + 16],
      [W - pad - 16, pad + 16],
      [pad + 16, H - pad - 16],
      [W - pad - 16, H - pad - 16],
    ] as const) {
      const sc = new Mesh(new CylinderGeometry(5, 5, 2, 20), this.mats.knob);
      sc.position.set(x, SHELL_H + 3.5, z);
      this.root.add(sc);
    }
    // the tray, sunk into the shell, and the green board
    this.box(this.root, inner.x, TRAY_Y - 2, inner.y, inner.w, 4, inner.h, this.mats.tray, 2);
    this.box(
      this.root,
      inner.x + 8,
      TRAY_Y + 2,
      wireTop - 12,
      inner.w - 16,
      2,
      wireBot - wireTop + 24,
      this.mats.pcb,
      0.8,
    );
    // chips and caps between the wires
    for (let i = 0; i < n - 1; i += 2) {
      const yy = (g.wireY(i) + g.wireY(i + 1)) / 2;
      const cx = tl + 20 + ((i * 23) % 60);
      this.box(this.root, cx, TRAY_Y + 4, yy - 4, 22, 3, 8, this.mats.chip, 0.8);
      const cap = new Mesh(new CylinderGeometry(4, 4, 8, 16), mat("#3C6FD6", 0.3, 0.35)); // design-lint-ignore
      cap.position.set(tr - 40 - ((i * 17) % 50), TRAY_Y + 8, yy);
      cap.castShadow = true;
      this.root.add(cap);
    }
    // terminal blocks
    for (const x of [tl - 18, tr + 2])
      this.box(
        this.root,
        x,
        TRAY_Y + 4,
        wireTop - 8,
        16,
        7,
        wireBot - wireTop + 14,
        this.mats.block,
        2,
      );
    // the top deck, the display's bezel and face, the LED's socket, the switch's slot
    this.box(
      this.root,
      inner.x + 6,
      TRAY_Y + 2,
      inner.y + 6,
      inner.w - 12,
      8,
      topH - 6,
      this.mats.deck,
      3,
    );
    this.box(
      this.root,
      disp.x - 5,
      TRAY_Y + 10,
      disp.y - 5,
      disp.w + 10,
      3,
      disp.h + 10,
      this.mats.bezel,
      2,
    );
    this.box(this.root, disp.x, TRAY_Y + 12, disp.y, disp.w, 1.6, disp.h, this.mats.face, 0.6);
    const lx = (disp.x + disp.w + g.keys.A.x - g.kz) / 2;
    const ly = inner.y + topH / 2 - 10;
    const socket = new Mesh(new CylinderGeometry(9, 9, 2, 24), this.mats.slot);
    socket.position.set(lx, TRAY_Y + 11, ly);
    this.root.add(socket);
    this.box(this.root, lx - 20, TRAY_Y + 10, ly + 20, 40, 2, 12, this.mats.slot, 1);
    // key wells
    for (const label of ["A", "B"] as const) {
      const k = g.keys[label];
      this.box(
        this.root,
        k.x - g.kz,
        TRAY_Y + 9,
        k.y - g.kz + 2,
        g.kz * 2,
        2,
        g.kz * 2,
        this.mats.slot,
        6,
      );
    }
  }

  /** What changes with play: the wires (whole or cut), the keys (up or sunk), the switch and the LED. */
  private buildDynamic(s: BombCaseState): void {
    this.clear(this.dynamic);
    const g = caseGeometry(s.width, s.height, s.wires.length);
    const { tl, tr, inner, topH, disp, kz } = g;
    const wireY = TRAY_Y + 4 + WIRE_R;
    s.wires.forEach((colour, i) => {
      const y = g.wireY(i);
      const isCut = s.cut.includes(i);
      const sag = 6 + (i % 3) * 3;
      const mid = (tl + tr) / 2 + (i % 2 ? 18 : -18);
      const colourMat = mat(colour === "BLACK" ? "#2C2C36" : WIRE_HEX[colour], 0, 0.42); // design-lint-ignore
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
        const tube = new Mesh(new TubeGeometry(curve, 32, WIRE_R, 12, false), colourMat);
        tube.castShadow = true;
        tube.receiveShadow = true;
        this.dynamic.add(tube);
        if (isCut) {
          const end = a === tl ? b : a;
          const tip = new Mesh(new CircleGeometry(WIRE_R - 1, 12), this.mats.copper);
          tip.position.set(end, wireY, y + sag * 0.9);
          tip.rotation.y = Math.PI / 2;
          this.dynamic.add(tip);
        }
      }
      for (const x of [tl - 10, tr + 10]) {
        const screw = new Mesh(new CylinderGeometry(4.8, 4.8, 3, 18), this.mats.brass);
        screw.position.set(x, TRAY_Y + 12, y);
        this.dynamic.add(screw);
      }
      for (const x of [tl + 2, tr - 2]) {
        const ferrule = new Mesh(
          new CylinderGeometry(WIRE_R + 0.8, WIRE_R + 0.8, 8, 16),
          this.mats.brass,
        );
        ferrule.rotation.z = Math.PI / 2;
        ferrule.position.set(x, wireY, y);
        this.dynamic.add(ferrule);
      }
    });
    // keys: domed caps that sink 3 px when pressed
    for (const b of s.buttons) {
      const k = g.keys[b.label];
      const down = s.pressed.includes(b.label);
      const capMat = mat(KEY_FILL[b.colour], 0.15, 0.3);
      this.box(
        this.dynamic,
        k.x - kz + 1,
        TRAY_Y + 11 - (down ? 3 : 0),
        k.y - kz + 1,
        kz * 2 - 2,
        9,
        kz * 2 - 4,
        capMat,
        7,
      );
    }
    // the switch's knob
    const lx = (disp.x + disp.w + g.keys.A.x - kz) / 2;
    const ly = inner.y + topH / 2 - 10;
    const sd = s.switchPosition === "LEFT" ? -13 : s.switchPosition === "RIGHT" ? 13 : 0;
    this.box(this.dynamic, lx - 5 + sd, TRAY_Y + 12, ly + 13, 10, 6, 16, this.mats.knob, 2);
    // the LED: glass over a coloured emitter (its glow is the 2D overlay's)
    const on = s.status === "safe" ? "#46E38A" : s.status === "dead" ? "#3A1418" : "#FF3B3B"; // design-lint-ignore
    const led = new Mesh(
      new SphereGeometry(6.5, 20, 12),
      mat(on, 0, 0.15, { emissive: on, emissiveIntensity: s.status === "dead" ? 0 : 1.4 }),
    );
    led.scale.y = 0.6;
    led.position.set(lx, TRAY_Y + 13, ly);
    this.dynamic.add(led);
  }

  draw(state: Readonly<BombCaseState>, size: CanvasSize, ratio: number): void {
    const key = `${state.width}x${state.height}:${state.wires.length}`;
    if (key !== this.builtFor) {
      this.build(state);
      this.builtFor = key;
      this.dynFor = "";
    }
    const dyn = JSON.stringify([
      state.wires,
      state.buttons,
      state.cut,
      state.pressed,
      state.switchPosition,
      state.status,
      key,
    ]);
    if (dyn !== this.dynFor) {
      this.buildDynamic(state);
      this.dynFor = dyn;
    }
    if (this.host.software) liteMaterials(this.host.scene);
    this.host.setCamera(
      cameraMatrices(
        topDownPose(state.width, state.height, { fovY: 12 }),
        state.width,
        state.height,
      ),
    );
    this.host.render(size.width, size.height, ratio);
  }

  overlay(): void {
    /* BombCase draws its own overlay (layer="overlay") on its 2D canvas. */
  }

  dispose(): void {
    this.clear(this.dynamic);
    this.clear(this.root);
    for (const m of Object.values(this.mats)) m.dispose();
    this.disposeLights();
    this.host.dispose();
  }
}

export const threeView: ThreeViewModule<BombCaseState> = {
  supports: () => true,
  preload: () => Promise.resolve(),
  async create(canvas, _state, onLost) {
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new BombView(host);
  },
};
