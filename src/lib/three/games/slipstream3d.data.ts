/** slipstream's 3D models (built in Blender by scripts/three-art/slipstream.py; display only, never read by a sim). */
export const SLIPSTREAM_3D_URL = "/3d/slipstream/slipstream.glb?v=5b8825a6c5";
/** The .glb's size in bytes. */
export const SLIPSTREAM_3D_BYTES = 33304;
/** Each prop's bounds in its own frame (scene units, y up), read from the exported file: the bounds check's measure. */
export const SLIPSTREAM_3D_BOUNDS: Readonly<Record<string, { min: readonly number[]; max: readonly number[] }>> = {"bars": {"max": [0.61008, 0.77522, 0.21501], "min": [0.504, 0.62991, -0.21501]}, "disc": {"max": [0.33, 0.33, 0.0175], "min": [-0.33, -0.33, -0.0175]}, "frame": {"max": [0.53859, 0.88271, 0.06498], "min": [-0.51313, 0.2792, -0.06498]}, "helmet": {"max": [1.0, 1.0, 1.0], "min": [-1.0, -1.0, -1.0]}, "saddle": {"max": [-0.04001, 0.92, 0.05001], "min": [-0.3, 0.87999, -0.05001]}, "tri": {"max": [0.2683, 0.3, 0.012], "min": [-0.2683, -0.16473, -0.012]}};
