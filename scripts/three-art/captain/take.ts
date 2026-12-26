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
if (process.argv[3] === "portraits") {
  const v = p.victor!, r = p.ready!, leap = p.celebrate!;
  // Four independent poses on the game rig. One glove at the hip, the other calling the player in.
  add({ ...p.ease!, chest: [-17, 5, 5], head: [-12, -4, -5],
    handL: { ...v.handR, at: [0.15, 0.34, 1.05], pole: [-0.6, 1, 0], up: [0, 1, 0] },
    handR: { ...v.handR, at: [0.48, -0.35, 1.42], dir: [0.3, 0.2, 0.94], pole: [-0.1, -1, -1] },
    cape: { ...v.cape, pts: [[-0.4, 0.06, 1.23], [-0.62, 0.17, 0.72], [-0.77, 0.23, 0.36]], across: [0.14, 1, 0.24] },
  }, 0.7);
  // Weight on the leading boot, driving up from a sprinter's set.
  add({ ...r, chest: [-13, 25, 3], head: [-14, -3, 2],
    handL: { ...r.handR, at: [0.64, 0.29, 1.23], pole: [-0.1, 1, -1], dir: [0.45, 0, 0.9] },
    handR: { ...r.handR, at: [-0.27, -0.53, 0.87] },
    cape: { ...r.cape, pts: [[-0.48, 0, 1.14], [-0.83, -0.16, 1.04], [-1.1, -0.31, 1.2]] },
  }, 1.1);
  add({ ...v, head: [-9, -8, -5], handR: { ...v.handR, at: [0.13, -0.36, 1.02] } }, 1.7);
  add({ ...leap, head: [-14, -6, 4], handL: { ...leap.handL, at: [0.14, 0.67, 2.44] },
    handR: { ...leap.handR, at: [0.27, -0.63, 2.23], dir: [0.1, -0.32, 1] },
    cape: { ...leap.cape, pts: [[-0.43, 0, 1.46], [-0.72, 0.08, 0.96], [-0.84, 0.26, 0.55]] },
  }, 0.2);
} else if (process.argv[3] === "final") {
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
