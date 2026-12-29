/** orbit's models, cut down from the signed mockup's (scripts/three-art/action_models.py; display only, never read by a sim). */
export const ORBITSUN_3D_URL = "/3d/orbit/craft.glb?v=4ee28a8a15";
/** The .glb's size in bytes. */
export const ORBITSUN_3D_BYTES = 66336;
/** Each prop's bounds in its own frame (y up), read from the exported file. */
export const ORBITSUN_3D_BOUNDS: Readonly<Record<string, { min: readonly number[]; max: readonly number[] }>> = {"craft": {"max": [0.88687, 1.62003, 0.37516], "min": [-0.88687, -1.15998, -0.18229]}};
