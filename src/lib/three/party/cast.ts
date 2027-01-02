/**
 * Who the party games draw. **A cast is swapped in here (and its portraits in lib/party/cast.ts) and nowhere else**: a scene says
 * where each player is, which way they face and how they stand (`PartyPoseName`), and never who they are.
 *
 * For now every player is Captain Joulz in their own colour: the signed model (../captain3d.ts) with his cape, collar and plates
 * in the player's colour. Everybody shares the one model file; the cape is each one's own. Display only.
 */
import { Color, SkinnedMesh, type BufferGeometry, type Group, type Mesh, type MeshStandardMaterial } from "three";
import type { PartyPoseName } from "@/lib/party/cast";
import { captain3D } from "../captain3d";
import { CAPTAIN_3D_URL, CAPTAIN_POSES } from "../captain3d.data";
import { mixPose, type CaptainPose } from "../captainPose";
import { loadProps, type PropSet } from "../loader";

export interface PartyFigure {
  /** Stands on the origin, about 2 tall, looking along +x. */
  readonly root: Group;
  /** How they stand now: eased from how they stood. `phase` is a running figure's stride, in whole strides; `time` in ms. */
  stand(pose: PartyPoseName, phase: number, time: number, dtMs: number): void;
  dispose(): void;
}
export interface PartyCast3D {
  load(): Promise<void>;
  /** Player `seat` of the room, in colour `ink`. */
  figure(
    seat: number,
    ink: string,
    o: { lite: boolean; shadow: boolean; vivid?: boolean; compact?: boolean },
  ): PartyFigure;
}

const P = CAPTAIN_POSES as unknown as Record<string, CaptainPose>;
const CYCLE = Array.from({ length: 8 }, (_, i) => P[`cycle${i}`]!);
const stride = (phase: number): CaptainPose => {
  const at = (((phase % 1) + 1) % 1) * 8;
  const i = Math.floor(at);
  return mixPose(CYCLE[i % 8]!, CYCLE[(i + 1) % 8]!, at - i);
};
const sway = (a: CaptainPose, b: CaptainPose, time: number, ms: number): CaptainPose =>
  mixPose(a, b, 0.5 - 0.5 * Math.cos((time / ms) * Math.PI * 2));
const POSES: Readonly<Record<PartyPoseName, (phase: number, time: number) => CaptainPose>> = {
  stand: (_, t) => sway(P["inhale"]!, P["exhale"]!, t, 2_400),
  ready: (_, t) => sway(P["ready"]!, P["set"]!, t, 1_300),
  run: (phase) => stride(phase),
  brace: (_, t) => sway(P["brace"]!, P["absorb"]!, t, 700),
  flail: (_, t) => sway(P["skid"]!, P["absorb"]!, t, 260),
  fall: (_, t) => sway(P["flail"]!, P["tuck"]!, t, 300),
  land: () => P["absorb"]!,
  jump: () => P["soar"]!,
  duck: () => P["crouch"]!,
  windup: (_, t) => sway(P["coil"]!, P["crouch"]!, t, 260),
  shove: () => P["push"]!,
  hit: (_, t) => sway(P["tuck"]!, P["dangle"]!, t, 240),
  ride: (_, t) => sway(P["ride"]!, P["crouch"]!, t, 1_800),
  hang: (_, t) => sway(P["hang"]!, P["dangle"]!, t, 1_500),
  aim: (_, t) => sway(P["ready"]!, P["brace"]!, t, 1_800),
  carry: (phase) => stride(phase),
  cheer: (_, t) => sway(P["celebrate"]!, P["spring"]!, t, 620),
  proud: (_, t) => sway(P["victor"]!, P["celebrate"]!, t, 2_200),
  sad: (_, t) => sway(P["spent"]!, P["exhale"]!, t, 2_600),
  still: () => P["set"]!,
};
/** What of him takes the player's colour, and how much of it. */
const WORN: Readonly<Record<string, number>> = {
  cape: 1,
  capein: 1,
  collar: 1,
  armour: 0.82,
  heavy: 0.7,
  boot: 0.35,
  glove: 0.55,
  cloth: 0.16,
};

/** Software GL only. At crowd size tiny bevels cost more than the rest of the
 * suit. Collapse their triangles once per geometry, retaining the original
 * skin weights and keeping each joint separate. Never edit the loaded prop. */
const distant = new WeakMap<BufferGeometry, BufferGeometry>();
function distantMesh(source: BufferGeometry): BufferGeometry {
  const cached = distant.get(source);
  if (cached) return cached;
  const pos = source.getAttribute("position");
  const bone = source.getAttribute("skinIndex");
  const index = source.index;
  if (!index || !bone || pos.count < 100) return source;
  if (!source.boundingBox) source.computeBoundingBox();
  const upper = source.boundingBox!.max.y - 0.42;
  const representative = new Map<string, number>();
  const to = new Uint32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    // Preserve the helmet and its seams under the visor.
    if (pos.getY(i) >= upper) {
      to[i] = i;
      continue;
    }
    const key = [bone.getX(i), Math.round(pos.getX(i) * 36), Math.round(pos.getY(i) * 36), Math.round(pos.getZ(i) * 36)].join("/");
    const v = representative.get(key) ?? i;
    representative.set(key, v);
    to[i] = v;
  }
  const triangles: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const a = to[index.getX(i)]!, b = to[index.getX(i + 1)]!, c = to[index.getX(i + 2)]!;
    if (a !== b && b !== c && c !== a) triangles.push(a, b, c);
  }
  const mesh = source.clone().setIndex(triangles);
  distant.set(source, mesh);
  return mesh;
}

let props: PropSet | null = null;
export const PARTY_CAST_3D: PartyCast3D = {
  async load() {
    props ??= await loadProps(CAPTAIN_3D_URL);
  },
  figure(seat, ink, { lite, shadow, vivid, compact }) {
    const him = captain3D(props!, { lite, shadow, glow: 1.1, air: 0 });
    const colour = new Color(ink);
    const done = new Set<unknown>();
    him.root.traverse((o) => {
      if (compact && o instanceof SkinnedMesh && !["visor", "bolt", "light"].includes(o.name)) {
        o.geometry = distantMesh(o.geometry);
      }
      const share =
        WORN[o.name.replace(/_[LR]$|^glove_.*$/, (m) => (m.startsWith("glove") ? "glove" : ""))] ??
        WORN[o.name.startsWith("glove") ? "glove" : ""];
      const m = (o as Mesh).material as MeshStandardMaterial | undefined;
      if (!share || !m?.color || done.has(m)) return;
      done.add(m);
      m.color.lerp(colour, vivid ? Math.sqrt(share) : share);
      if (vivid && m.emissive) m.emissive.copy(colour).multiplyScalar(0.09 * share);
      if ("metalness" in m) m.metalness *= 0.5;
    });
    let now: CaptainPose | null = null;
    return {
      root: him.root,
      stand(name, phase, time, dtMs) {
        const want = POSES[name](phase, time + seat * 370);
        now = now ? mixPose(now, want, 1 - Math.exp(-Math.max(1, dtMs) / 55)) : want;
        him.pose(now, time / 260 + seat);
      },
      dispose: him.dispose,
    };
  },
};
