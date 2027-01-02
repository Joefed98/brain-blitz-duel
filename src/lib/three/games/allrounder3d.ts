/**
 * All-Rounder in 3D (rounderRev 1, Sports, 2 Jan 2027; docs/arcade-standard/allrounder.md "The picture"; display only, never read by the
 * sim): the December drawings' night meeting. What stands where, and the camera, are `arPicture`'s (../../arcade/allrounder.picture.ts),
 * which the flat picture draws from too; the one Captain (captain3d.ts) competes.
 */
import { Fog, Group, HemisphereLight, PointLight, type Vector3 } from "three";
import { AR_HAMMER, AR_SPRINT, AR_VAULT, type ArState } from "@/lib/arcade/allrounder";
import { arCamera, arPicture, TALL, type ArPicture } from "@/lib/arcade/allrounder.picture";
import { drawRounderHud, rounderEnd, rounderStrip } from "@/lib/arcade/allrounder.hud";
import { ROUNDER_FX } from "@/lib/arcade/allrounderFx";
import { arcadeFx } from "@/lib/arcade/arcadeFx.renderer";
import type { CanvasSize } from "@/lib/arcade/engine";
import { leave3dIfSlow } from "@/lib/arcade/slowFrames";
import { type Captain3D, loadCaptain } from "../captain3d";
import { applyToThreeCamera, createHost, type ThreeHost } from "../host";
import { liteMaterials } from "../lighting";
import type { ThreeView, ThreeViewModule } from "../view";
import { at, stadium, type Stadium } from "./allrounderStadium";
import { Kit } from "./allrounderKit";
import { aimSun, contact, envFrom, freeTextures, sun } from "./nightKit";

/** The floodlights, and what they throw back. */
const KEY = 1.45;
const HEMI = 0.42;

class MeetingView implements ThreeView<ArState> {
  private readonly place: Stadium;
  private readonly kit: Kit;
  private readonly body = new Group();
  private readonly shade = contact(0.55);
  private readonly free: () => void;
  private readonly key;
  private readonly hemi = new HemisphereLight("#cfdcff", "#14204a", HEMI); // design-lint-ignore: 3D game art (light)
  /** A warm lamp from the camera's side and a cold one behind him: on him alone, they move with him. */
  private readonly warm = new PointLight("#fff0d8", 30, 7, 1.8); // design-lint-ignore: 3D game art (light)
  private readonly cold = new PointLight("#9fd0ff", 70, 12, 1.5); // design-lint-ignore: 3D game art (light)
  private p!: ArPicture;
  private ratio = 1;

  constructor(private readonly host: ThreeHost, private readonly him: Captain3D) {
    const { scene, renderer } = host;
    this.place = stadium(scene, host.software);
    this.kit = new Kit(this.place.blue, this.place.paint);
    scene.fog = new Fog("#040818", 14, 150); // design-lint-ignore: 3D game art (the night)
    this.free = envFrom(renderer, scene, "#16264f", "#1d2c5c", "#0b1838", [{ dir: [0.6, 0.8, 0.3], size: 9, color: "#eaf2ff", power: 9 }, { dir: [-0.7, 0.6, 0.4], size: 8, color: "#cfe0ff", power: 7 }, { dir: [0.1, 0.5, -1], size: 7, color: "#bcd4ff", power: 7 }], 0.7); // design-lint-ignore: 3D game art (light)
    this.key = sun(scene, "#f4f6ff", KEY, [5, 13, 6], [0, 0, 0], 4.5, 1024, 3); // design-lint-ignore: 3D game art (light)
    scene.add(this.hemi, this.warm, this.cold, this.kit.root, this.shade);
    him.root.scale.setScalar(TALL);
    this.body.add(him.root);
    scene.add(this.body);
    if (host.software) liteMaterials(scene);
  }

  draw(_s: Readonly<ArState>, _size: CanvasSize, ratio: number): void {
    leave3dIfSlow(this.host);
    this.ratio = ratio;
  }

  /** The words and the meeting under them are one frame. */
  overlay(ctx: CanvasRenderingContext2D, s: Readonly<ArState>, size: CanvasSize): void {
    const { t, won } = rounderEnd(s);
    const p = (this.p = arPicture(s as ArState, t, won));
    const h = p.him;
    const clock = s.tick / 60 + t;
    this.body.position.set(...at(...h.at));
    this.body.rotation.set((h.roll * Math.PI) / 180, h.yaw, (-h.pitch * Math.PI) / 180, "YZX");
    this.him.pose(h.pose, clock * (4 + 9 * h.wind));
    this.body.updateMatrixWorld(true);
    const hands: [Vector3, Vector3] | null = p.ev === AR_HAMMER ? [this.him.joint("handL").applyMatrix4(this.him.root.matrixWorld), this.him.joint("handR").applyMatrix4(this.him.root.matrixWorld)] : null;
    this.kit.set(p, hands);
    this.place.board(...p.board, p.ev !== AR_SPRINT && (p.ev !== AR_VAULT || p.mode === "lead"));
    const gold = Math.max(0, p.mood), dark = Math.max(0, -p.mood);
    this.place.light(1 - 0.72 * dark, gold);
    this.place.cheer(p.mode === "play" ? 0.15 : p.mode === "payoff" || gold ? 1 : 0.3, clock);

    const ground = at(h.at[0], h.at[1], 0);
    aimSun(this.key, [ground[0], 0.8, ground[2]]);
    this.key.intensity = KEY * (1 - 0.72 * dark);
    this.key.color.set("#f4f6ff").lerp(this.goldC, gold * 0.7); // design-lint-ignore: 3D game art (light)
    this.hemi.intensity = HEMI * (1 - 0.6 * dark);
    // The warm lamp stands by the camera, the cold one past him.
    const e = at(...p.shot.eye), c = at(h.at[0], h.at[1], h.at[2] + 1.1);
    const dx = e[0] - c[0], dz = e[2] - c[2], l = Math.hypot(dx, dz) || 1;
    const [ux, uz] = [dx / l, dz / l];
    this.warm.position.set(c[0] + ux * 2.4 - uz * 1.8, c[1] + 2.4, c[2] + uz * 2.4 + ux * 1.8);
    this.cold.position.set(c[0] - ux * 2.6 + uz * 1.8, c[1] + 1.9, c[2] - uz * 2.6 - ux * 1.8);
    this.warm.intensity = 30 * (1 - 0.75 * dark);
    this.cold.intensity = 70 * (1 - 0.6 * dark);
    this.shade.position.set(ground[0], 0.045, ground[2]);
    const up = h.at[2];
    this.shade.visible = up < 2.5 && p.mode !== "end";
    this.shade.scale.setScalar(1 + up * 0.5);
    this.shade.material.opacity = 0.5 / (1 + up * 2);

    const cam = arCamera(p.shot, size);
    const gl = this.host.renderer;
    // The ground under the stage first: the same picture moved up by the strip's height, its foot alone, copied out before the stage's own.
    rounderStrip(ctx, s as ArState, size, p, (strip, gap) => {
      const proj = cam.proj.slice(), up = (2 * gap) / size.height;
      for (let c = 0; c < 16; c += 4) proj[c + 1]! += up * proj[c + 3]!;
      applyToThreeCamera(this.host.camera, { ...cam, proj });
      gl.setScissor(0, 0, size.width, gap);
      gl.setScissorTest(true);
      gl.render(this.host.scene, this.host.camera);
      gl.setScissorTest(false);
      const from = gl.domElement, h = (gap * from.height) / size.height;
      strip.drawImage(from, 0, from.height - h, from.width, h, 0, 0, strip.canvas.width, strip.canvas.height);
      // His shadow is thrown once a frame.
      gl.shadowMap.autoUpdate = false;
    });
    this.host.setCamera(cam);
    this.host.render(size.width, size.height, this.ratio);
    gl.shadowMap.autoUpdate = true;
    arcadeFx(ctx, ROUNDER_FX, s as ArState, () => drawRounderHud(ctx, s as ArState, size, p), size);
  }
  private readonly goldC = this.hemi.color.clone().set("#ffbe55"); // design-lint-ignore: 3D game art (light)

  dispose(): void {
    this.place.dispose();
    this.him.dispose();
    this.free();
    freeTextures(this.host.scene);
    this.host.scene.clear();
    this.host.dispose();
  }
}

export const threeView: ThreeViewModule<ArState> = {
  supports: (s) => s.rev === 1,
  preload: () =>
    loadCaptain({ lite: true }).then(
      (h) => h.dispose(),
      () => undefined,
    ),
  async create(canvas, state, onLost) {
    const him = await loadCaptain({ glow: 1, air: 0.5 });
    const host = createHost(canvas, onLost);
    if (!host) {
      him.dispose();
      return null;
    }
    const view = new MeetingView(host, him);
    void state;
    await host.compile(3000);
    return view;
  },
};
