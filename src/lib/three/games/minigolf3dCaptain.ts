/**
 * Captain Joulz in Crazy Golf (3D, December 2026): the opening sweep only. He stands at the tee on the ball's near side
 * and makes his stroke beside it with the putter, then flies off over the hole as the camera comes down behind the ball,
 * where the club plays alone (golfRev 7: the club only, no golfer). Before the clock, display only: nothing here is read
 * by the sim, and the ball lies still.
 */
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { loadCaptain, type Captain3D } from "@/lib/three/captain3d";
import { CAPTAIN_POSES } from "@/lib/three/captain3d.data";
import { mixPose, type CaptainPose } from "@/lib/three/captainPose";

/** World metres for one of his own units (he stands 2 tall): a little over the castle's wall. */
const SIZE = 0.72;
/** How far his feet stand to the left of the ball, and the line his stroke runs on, his side of the ball (m). */
const STAND = 0.76;
const LINE = 0.22;

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** His address over the ball, the hands `y` along the line (his left, towards the hole) and `z` up. */
function address(y: number, z: number): CaptainPose {
  const turn = y * 46;
  return {
    pelvis: [[-0.1, y * 0.06, 0.94], [turn * 0.35, 16, 0]],
    chest: [turn, 34, 0],
    head: [turn * 0.15, 40, 0],
    handL: { at: [0.5, y + 0.035, z + 0.05], pole: [0.1, 1, 0.1], dir: [0.35, 0, -0.95], up: [0.6, 0.8, 0], shape: "fist" },
    handR: { at: [0.53, y - 0.035, z - 0.05], pole: [0.1, -1, 0.1], dir: [0.35, 0, -0.95], up: [0.6, -0.8, 0], shape: "fist" },
    footL: { at: [0.02, 0.24, 0.108], pole: [1, 0.1, 0.1], dir: [0.98, 0.2, 0], up: [0, 0, 1] },
    footR: { at: [0.02, -0.24, 0.108], pole: [1, -0.1, 0.1], dir: [0.98, -0.2, 0], up: [0, 0, 1] },
    cape: { pts: [[-0.5, 0, 1.1], [-0.62, 0.02, 0.72], [-0.7, 0.05, 0.42]], phase: 1.1, twist: 1.2, across: [0, 1, 0.1] },
  };
}

export class SweepCaptain {
  readonly group = new Group();
  private him: Captain3D | null = null;
  private gone = false;
  private readonly club = new Group();
  private readonly shaft: Mesh;
  private readonly head: Mesh;
  private readonly owned: { dispose(): void }[] = [];

  constructor(lite: boolean) {
    this.group.visible = false;
    const own = <T extends { dispose(): void }>(x: T): T => (this.owned.push(x), x);
    const steel = own(new MeshStandardMaterial({ color: "#d5dbe6", roughness: 0.25, metalness: lite ? 0.2 : 0.85 })); // design-lint-ignore: 3D game art
    this.shaft = new Mesh(own(new CylinderGeometry(0.02, 0.014, 1, 10)), steel);
    this.head = new Mesh(own(new BoxGeometry(0.1, 0.07, 0.3)), steel);
    this.shaft.castShadow = this.head.castShadow = !lite;
    this.club.add(this.shaft, this.head);
    // The sweep never waits for him: he is there once his model is.
    void loadCaptain({ lite }).then((him) => {
      if (this.gone) return him.dispose();
      this.him = him;
      this.group.add(him.root);
      him.root.add(this.club);
      return undefined;
    }, () => undefined);
  }

  /** `t`: how far into the sweep (s; below 0, or 1.5 on: gone). The ball at (x, z), the hole's way (fx, fz). */
  set(t: number, x: number, z: number, fx: number, fz: number): void {
    const him = this.him;
    this.group.visible = !!him && t >= 0 && t < 1.5;
    if (!him || !this.group.visible) return;
    const off = smooth(0.8, 0.98, t);
    const fly = Math.max(0, t - 0.86);
    // Back, through past the ball's side, and held.
    const y = -0.42 * smooth(0.16, 0.42, t) * (1 - smooth(0.44, 0.58, t)) + 0.4 * smooth(0.44, 0.62, t);
    const hands = 0.92 + Math.abs(y) * 0.1;
    const pose = off > 0 ? mixPose(address(y, hands), CAPTAIN_POSES.soar, off) : address(y, hands);
    him.pose(pose, t * 5);
    him.root.scale.setScalar(SIZE);
    const side = STAND * (1 - off * 0.2);
    const along = 26 * fly * fly;
    him.root.position.set(x + fz * side + fx * along, 13 * fly * fly, z - fx * side + fz * along);
    // He looks across at the ball (the hole on his left); flying, along the hole.
    him.root.rotation.y = Math.atan2(-fx, -fz) + off * (Math.PI / 2);
    this.club.visible = off < 0.5;
    if (!this.club.visible) return;
    // The club from his hands to its head, low over the line (his root's own space: x forward, y up, z to his right).
    const grip = new Vector3(0.5, hands + 0.12, -y);
    const foot = new Vector3((STAND - LINE) / SIZE, 0.06 + y * y * 0.5, -y * 1.9);
    this.shaft.position.copy(grip).lerp(foot, 0.5);
    this.shaft.scale.y = grip.distanceTo(foot);
    this.shaft.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), grip.clone().sub(foot).normalize()));
    this.head.position.copy(foot);
    this.head.rotation.set(0, Math.PI / 2, 0);
  }

  dispose(): void {
    this.gone = true;
    this.him?.dispose();
    for (const o of this.owned) o.dispose();
  }
}
