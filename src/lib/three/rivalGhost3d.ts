/**
 * The opponent's ghost in a ranked race's 3D view (2 Jan 2027; docs/rated/ghosts.md): a second copy of the game's own figure,
 * its surfaces washed in their colour and see-through, as the flat view's ghosts are (courseGhosts.renderer.ts). Nothing is built
 * until a ranked race asks, so every other round draws exactly what it did. Display only: it is given a place and never a state.
 */
import { Color, type Material, type Mesh, type Object3D } from "three";

import { characterOf, withCharacter } from "@/lib/arcade/cast/cast";
import { ghostClear, GHOST_ALPHA, GHOST_TINT, rivalGhostNow, rivalLookNow, type CourseGhostView } from "@/lib/arcade/courseGhosts.renderer";

import type { ThreeHost } from "./host";

export interface GhostFigure<T> {
  root: Object3D;
  model: T;
  free?(): void;
}

/** Washes a figure's surfaces: each of its own, so the player's is never touched. Lights (sprites, added glows) are left out. */
class Wash {
  private readonly made = new Map<Material, Material>();
  private readonly all: Material[] = [];
  private readonly tint: { value: Color };
  constructor(colour: string) {
    this.tint = { value: new Color(colour) };
  }
  private of(m: Material): Material {
    const had = this.made.get(m);
    if (had) return had;
    const q = m.clone(), base = m.onBeforeCompile, key = m.customProgramCacheKey;
    q.onBeforeCompile = (shader, renderer) => {
      base.call(m, shader, renderer);
      shader.uniforms["uGhost"] = this.tint;
      shader.fragmentShader = `uniform vec3 uGhost;\n${shader.fragmentShader.replace("#include <opaque_fragment>", `outgoingLight = mix(outgoingLight, uGhost, ${GHOST_TINT.toFixed(2)});\n#include <opaque_fragment>`)}`;
    };
    q.customProgramCacheKey = () => `${key.call(m)}-ghost`;
    q.transparent = true;
    q.depthWrite = true;
    this.made.set(m, q);
    // A model that looks at its own surfaces again is given the same one back.
    this.made.set(q, q);
    this.all.push(q);
    return q;
  }
  on(root: Object3D, opacity: number): void {
    root.traverse((o) => {
      const mesh = o as Mesh & { isSprite?: boolean };
      if (mesh.isSprite) o.visible = false;
      if (!mesh.isMesh || !mesh.material) return;
      mesh.castShadow = false;
      const own = mesh.material;
      // What was see-through already is light or shade (a flame, a contact shadow), not the figure.
      if (!Array.isArray(own) && own.transparent && !this.made.has(own)) {
        o.visible = false;
        return;
      }
      const one = (m: Material) => (this.made.has(m) ? this.made.get(m)! : this.of(m));
      mesh.material = Array.isArray(own) ? own.map(one) : one(own);
    });
    for (const m of this.all) m.opacity = opacity;
  }
  free(): void {
    for (const m of this.all) m.dispose();
  }
}

export class RivalGhost3d<T> {
  private now: { key: string; figure: GhostFigure<T>; wash: Wash; ready: boolean } | null = null;
  constructor(private readonly host: ThreeHost, private readonly build: () => GhostFigure<T>) {}

  /** Each frame, before the picture is drawn. `place` stands the figure and says how clear of the player's own it is (0 … 1). */
  see(place: (model: T, ghost: CourseGhostView) => number): void {
    const look = rivalLookNow();
    if (!look) {
      if (this.now) this.now.figure.root.visible = false;
      return;
    }
    const who = characterOf(look.character), key = `${look.colour}|${look.character ?? ""}`;
    if (this.now?.key !== key) {
      this.drop();
      const figure = withCharacter(who, this.build), wash = new Wash(look.colour), made = { key, figure, wash, ready: false };
      this.now = made;
      wash.on(figure.root, 0);
      figure.root.visible = false;
      this.host.scene.add(figure.root);
      // Its paints are made before it is first shown, so that nothing stops for them mid race.
      void this.host.compile(2_500).then(() => (made.ready = true), () => (made.ready = true));
    }
    const { figure, wash, ready } = this.now!, ghost = rivalGhostNow();
    figure.root.visible = ready && ghost !== null;
    if (!figure.root.visible) return;
    const clear = withCharacter(who, () => place(figure.model, ghost!));
    wash.on(figure.root, GHOST_ALPHA * ghostClear({ clear }));
  }

  drop(): void {
    if (!this.now) return;
    this.host.scene.remove(this.now.figure.root);
    this.now.figure.free?.();
    this.now.wash.free();
    this.now = null;
  }
}
