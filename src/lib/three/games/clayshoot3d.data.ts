/** clayshoot's 3D models (built in Blender by scripts/three-art/clayshoot.py; display only, never read by a sim). */
export const CLAYSHOOT_3D_URL = "/3d/clayshoot/clayshoot.glb?v=d253bd7a17";
/** The .glb's size in bytes. */
export const CLAYSHOOT_3D_BYTES = 36996;
/** Each prop's bounds in its own frame (scene units, y up), read from the exported file: the bounds check's measure. */
export const CLAYSHOOT_3D_BOUNDS: Readonly<Record<string, { min: readonly number[]; max: readonly number[] }>> = {"barrels": {"max": [0.09699, 0.0, 0.052], "min": [-0.09699, -1.0, -0.07401]}, "clay": {"max": [1.0, 1.0, 0.0], "min": [-1.0, -1.0, -0.31999]}, "shell": {"max": [0.19999, 0.0, 0.19999], "min": [-0.19999, -1.0, -0.19999]}, "stock": {"max": [0.07801, 0.75, 0.63501], "min": [-0.07801, -0.36, -0.04999]}, "trap": {"max": [1.08, 0.65999, 0.0], "min": [-1.08, -0.65999, -0.7]}};
