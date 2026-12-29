/**
 * Tempo's 3D note highway (the Retro redesign, beatRev 15; Joe's gallery #711, signed 14 Dec 2026; display only, never
 * read by the sim). The lanes run away from the player through beatHighway.ts's camera, the same numbers the 2D highway
 * (beatHighway.renderer.ts) uses, so a note meets the hit line on its own tick exactly as before and every lane's width
 * at the line is the column a tap reads: the lane strips in their colours (gold in fever), the lane lines, the side
 * bulbs, the note bars standing on the highway with their hold beams, and the hit line. No models: three.js's own
 * shapes. The keys, words, chips, meter and finishes are the 2D highway's overlay, drawn over this view.
 */
import { BoxGeometry, Color, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry } from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { BEAT_NOTE_H, BEAT_WORLD_W, beatWorldH, type BeatState } from "@/lib/arcade/beat";
import { beatHighwayCam } from "@/lib/arcade/beatHighway";
import { BH_GOLD, BH_GOLD_SOFT, BH_LANES, beatHighwayEnd, beatHighwayGold, beatHighwayLanes, beatHighwayNotes, drawBeatHighwayOverlay } from "@/lib/arcade/beatHighway.renderer";
import { rallyCourtMatrices } from "@/lib/arcade/rallyCourt";
import { createHost, type ThreeHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import type { ThreeView, ThreeViewModule } from "../view";

const BG = "#0B0618"; // design-lint-ignore: 3D game art
const FLOOR = "#0A0618"; // design-lint-ignore: 3D game art
const MAX_LANES = 6;
const NOTE_POOL = 48;
const BEAM_POOL = 12;
/** A note bar's height above the highway, sim px. */
export const BEAT3D_NOTE_LIFT = 5;

function glowMat(colour: string, intensity = 1): MeshStandardMaterial {
  return new MeshStandardMaterial({ color: new Color(colour), emissive: new Color(colour), emissiveIntensity: intensity, roughness: 0.3, metalness: 0.1 });
}

class BeatView implements ThreeView<BeatState> {
  private readonly disposeLights: () => void;
  private readonly owned: { dispose(): void }[] = [];
  private readonly strips: Mesh[] = [];
  private readonly lines: Mesh[] = [];
  private readonly notes: Mesh[] = [];
  private readonly beams: Mesh[] = [];
  private readonly hitLine: Mesh;
  private readonly bulbMat: MeshStandardMaterial;
  private readonly worldH: number;
  private readonly yF: number;
  private readonly yN: number;
  private camKey = "";

  constructor(private readonly host: ThreeHost, state: Readonly<BeatState>) {
    const scene = host.scene;
    const worldH = (this.worldH = beatWorldH(state));
    const cam = beatHighwayCam(worldH, 390, 792);
    const yF = (this.yF = cam.yF);
    const yN = (this.yN = cam.yN);
    const L = yN - yF;
    scene.background = new Color(BG);
    this.disposeLights = applyLighting(host.renderer, scene, "night", 2000);
    const own = <T extends { dispose(): void }>(x: T): T => (this.owned.push(x), x);

    const floor = new Mesh(own(new PlaneGeometry(BEAT_WORLD_W, L + 40)), own(new MeshBasicMaterial({ color: new Color(FLOOR) })));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(BEAT_WORLD_W / 2, -0.5, yF + L / 2 + 20);
    scene.add(floor);
    // The lane strips (scaled to each section's lanes and coloured each frame), the lane lines.
    const stripGeo = own(new PlaneGeometry(1, L));
    for (let i = 0; i < MAX_LANES; i++) {
      const m = new Mesh(stripGeo, own(new MeshBasicMaterial({ color: new Color(BH_LANES[i]!), transparent: true, opacity: 0.2, depthWrite: false })));
      m.rotation.x = -Math.PI / 2;
      m.position.z = yF + L / 2;
      scene.add(m);
      this.strips.push(m);
    }
    const lineGeo = own(new BoxGeometry(1.4, 0.6, L));
    for (let i = 0; i <= MAX_LANES; i++) {
      const m = new Mesh(lineGeo, own(glowMat(BH_LANES[Math.min(i, MAX_LANES - 1)]!, 1.2)));
      m.position.set(0, 0.3, yF + L / 2);
      scene.add(m);
      this.lines.push(m);
    }
    // The side bulbs.
    const bulbs = new InstancedMesh(own(new SphereGeometry(2.4, 8, 6)), (this.bulbMat = own(glowMat("#7C6BD6", 1.6))), 28);
    const m4 = new Matrix4();
    for (let i = 0; i < 14; i++) {
      const z = yF + (L * i) / 13;
      bulbs.setMatrixAt(2 * i, m4.makeTranslation(-18, 2, z));
      bulbs.setMatrixAt(2 * i + 1, m4.makeTranslation(BEAT_WORLD_W + 18, 2, z));
    }
    scene.add(bulbs);
    // The notes: bars of the sim's depth standing on the highway; the hold beams.
    const noteGeo = own(new BoxGeometry(1, BEAT3D_NOTE_LIFT, BEAT_NOTE_H));
    for (let i = 0; i < NOTE_POOL; i++) {
      const n = new Mesh(noteGeo, own(glowMat(BH_GOLD_SOFT, 1.4)));
      n.visible = false;
      scene.add(n);
      this.notes.push(n);
    }
    const beamGeo = own(new BoxGeometry(18, 1.5, 1));
    for (let i = 0; i < BEAM_POOL; i++) {
      const b = new Mesh(beamGeo, own(new MeshBasicMaterial({ color: new Color(BH_GOLD), transparent: true, opacity: 0.55, depthWrite: false })));
      b.visible = false;
      scene.add(b);
      this.beams.push(b);
    }
    this.hitLine = new Mesh(own(new BoxGeometry(BEAT_WORLD_W, 1, 3)), own(glowMat("#F4FFF8", 1.6)));
    this.hitLine.position.set(BEAT_WORLD_W / 2, 0.5, yN);
    scene.add(this.hitLine);
    if (host.software) liteMaterials(scene);
  }

  draw(state: Readonly<BeatState>, size: CanvasSize, ratio: number): void {
    const key = `${size.width}x${size.height}`;
    const cam = beatHighwayCam(this.worldH, size.width, size.height);
    if (key !== this.camKey) {
      this.camKey = key;
      this.host.setCamera(rallyCourtMatrices(cam));
    }
    const s = state as BeatState;
    const lanes = beatHighwayLanes(s);
    const gold = beatHighwayGold(s);
    const { ended, won } = beatHighwayEnd(s);
    const lit = gold || (ended && won);
    const laneW = BEAT_WORLD_W / lanes;
    this.strips.forEach((m, i) => {
      m.visible = i < lanes;
      m.scale.x = laneW;
      m.position.x = i * laneW + laneW / 2;
      const mat = m.material as MeshBasicMaterial;
      mat.color.set(lit ? BH_GOLD : BH_LANES[i]!);
      mat.opacity = ended && !won ? 0.08 : lit ? 0.3 : 0.2;
    });
    this.lines.forEach((m, i) => {
      m.visible = i <= lanes;
      m.position.x = i * laneW;
      const mat = m.material as MeshStandardMaterial;
      const c = lit ? BH_GOLD : BH_LANES[Math.min(i, lanes - 1)]!;
      mat.color.set(c);
      mat.emissive.set(c);
    });
    const notes = ended ? [] : beatHighwayNotes(s, cam);
    let beam = 0;
    this.notes.forEach((m, i) => {
      const n = notes[i];
      m.visible = !!n;
      if (!n) return;
      const w = BEAT_WORLD_W / n.lanes;
      m.scale.x = w - 20;
      m.position.set(n.lane * w + w / 2, BEAT3D_NOTE_LIFT / 2, n.head);
      const c = n.gold || lit ? BH_GOLD : BH_LANES[n.lane % BH_LANES.length]!;
      const mat = m.material as MeshStandardMaterial;
      mat.color.set(lit && !n.gold ? BH_GOLD_SOFT : c);
      mat.emissive.set(c);
      if (n.tail < n.head - 1 && beam < this.beams.length) {
        const b = this.beams[beam++]!;
        b.visible = true;
        b.scale.z = n.head - n.tail;
        b.position.set(n.lane * w + w / 2, 0.8, (n.head + n.tail) / 2);
        (b.material as MeshBasicMaterial).color.set(c);
      }
    });
    for (let i = beam; i < this.beams.length; i++) this.beams[i]!.visible = false;
    (this.hitLine.material as MeshStandardMaterial).emissive.set(lit ? BH_GOLD_SOFT : "#F4FFF8");
    this.bulbMat.color.set(lit ? BH_GOLD : "#7C6BD6");
    this.bulbMat.emissive.set(lit ? BH_GOLD : "#7C6BD6");
    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<BeatState>, size: CanvasSize): void {
    drawBeatHighwayOverlay(ctx, state as BeatState, size);
  }

  dispose(): void {
    for (const o of this.owned) o.dispose();
    this.disposeLights();
    this.host.dispose();
  }
}

export const threeView: ThreeViewModule<BeatState> = {
  supports: (state) => !!(state.s25 || state.song),
  preload: () => Promise.resolve(),
  async create(canvas, state, onLost) {
    if (!state.s25 && !state.song) return null;
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new BeatView(host, state);
  },
};
