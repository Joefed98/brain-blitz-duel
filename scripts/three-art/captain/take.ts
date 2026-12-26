/** Bone frames for the Blender studio. Use the phone's IK and cape, including the eight-key stride. */
import { capeSheet, captainBones, captainJoints, mixPose, type CaptainPose } from "../../../src/lib/three/captainPose";

const data = await import(process.argv[2]!);
const p: Record<string, CaptainPose> = data.CAPTAIN_POSES;
const frames: object[] = [];
function add(pose: CaptainPose, phase: number, dz = 0) {
  const j = captainJoints(pose);
  const cloth = new Float32Array(31 * 25 * 3);
  capeSheet(j, pose.cape, 31, 25, cloth, new Float32Array(31 * 25 * 2), phase);
  frames.push({ bones: captainBones(j), cape: [...cloth], hands: [pose.handL.shape, pose.handR.shape], dz });
}
const ease = (x: number) => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, x)))) / 2;
if (process.argv[3] === "final") {
  // 30 fps. Touch down at the existing strike, let the knees take the load, lift the fist last.
  // Right fist up, left glove on his belt. Keep the bolt facing the player.
  const saluteKey = (arm: CaptainPose): CaptainPose => ({
    ...p.victor!,
    chest: [10, -6, 4], head: [-7, -7, 2],
    handR: { ...arm.handL, at: [arm.handL.at[0], -arm.handL.at[1], arm.handL.at[2]], pole: [0, -1, 0], dir: [0.02, -0.1, 1] },
    handL: { ...p.victor!.handR, at: [0.13, 0.24, 1.12], pole: [-0.6, 1, 0], up: [0, 1, 0] },
    cape: { ...arm.cape, pts: [[-0.33, -0.03, 1.26], [-0.44, -0.13, 0.87], [-0.46, -0.23, 0.36]], across: [0.06, 1, 0.09] },
  });
  const high = saluteKey(p.victor!), low = saluteKey(p.pump!);
  for (let i = 0; i < 40; i++) {
    const land = mixPose(p.ready!, p.crouch!, ease((i - 9) / 4) * (1 - 0.18 * ease((i - 13) / 8)));
    const rise = mixPose(land, low, ease((i - 22) / 12));
    const salute = mixPose(rise, high, ease((i - 31) / 6));
    add(mixPose(p.soar!, salute, ease((i - 7) / 4)), i * 0.19, 2.56 * Math.max(0, 1 - (i / 10) ** 1.5));
  }
  add(high, 39 * 0.19);
} else {
  for (const [base, key] of [["ready", "set"], ["run", "roof"], ["landed", "absorb"], ["tumble", "flail"], ["victor", "pump"]] as const) {
    for (let i = 0; i < 16; i++) {
      const t = i / 16;
      const weight = key === "absorb" ? Math.sin(Math.PI * Math.min(1, i / 12)) ** 2 : ease(2 * Math.min(t, 1 - t));
      const a = Math.floor(i / 2);
      const pose = key === "roof" ? mixPose(p["roof" + a]!, p["roof" + (a + 1) % 8]!, (i % 2) / 2)
        : mixPose(p[base]!, p[key] ?? p[base]!, weight);
      add(pose, t * 2 * Math.PI);
    }
  }
}
console.log(JSON.stringify({ bind: captainBones(captainJoints(data.CAPTAIN_BIND)), frames }));
