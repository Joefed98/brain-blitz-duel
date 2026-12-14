/** tilt's 3D models (built in Blender by scripts/three-art/tilt.py; display only, never read by a sim). */
export const TILT_3D_URL = "/3d/tilt/tilt.glb?v=4086ed0cb6";
/** The .glb's size in bytes. */
export const TILT_3D_BYTES = 99200;
/** Each prop's bounds in its own frame (scene units, y up), read from the exported file: the bounds check's measure. */
export const TILT_3D_BOUNDS: Readonly<Record<string, { min: readonly number[]; max: readonly number[] }>> = {"cup": {"max": [1.0, 0.19001, 1.0], "min": [-1.0, -0.56001, -1.0]}, "disc": {"max": [1.0, 0.0, 1.0], "min": [-1.0, -0.06, -1.0]}, "ice": {"max": [0.50002, 1.0, 0.50002], "min": [-0.50002, 0.0, -0.50002]}, "key": {"max": [0.83999, 0.21527, 0.43], "min": [-0.99, 0.02474, -0.43]}, "marble": {"max": [1.0, 1.0, 1.0], "min": [-1.0, -1.0, -1.0]}, "pit": {"max": [0.50002, 0.0, 0.50002], "min": [-0.50002, -1.0, -0.50002]}, "ring": {"max": [1.022, 0.02199, 1.022], "min": [-1.022, -0.02199, -1.022]}, "wall": {"max": [0.50002, 1.0, 0.50002], "min": [-0.50002, 0.0, -0.50002]}};
