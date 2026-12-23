/** puckrush's 3D models (built in Blender by scripts/three-art/puckrush.py; display only, never read by a sim). */
export const PUCKRUSH_3D_URL = "/3d/puckrush/puckrush.glb?v=320127ac2c";
/** The .glb's size in bytes. */
export const PUCKRUSH_3D_BYTES = 65844;
/** Each prop's bounds in its own frame (scene units, y up), read from the exported file: the bounds check's measure. */
export const PUCKRUSH_3D_BOUNDS: Readonly<Record<string, { min: readonly number[]; max: readonly number[] }>> = {"bar": {"max": [1.0, 1.0, 1.0], "min": [-1.0, 0.0, -1.0]}, "beacon": {"max": [0.3, 1.0, 0.3], "min": [-0.3, 0.0, -0.3]}, "keeper": {"max": [1.0, 0.64, 1.0], "min": [-1.0, 0.0, -1.0]}, "mallet": {"max": [1.00002, 1.5, 1.00002], "min": [-1.00002, 0.0, -1.00002]}, "pillar": {"max": [1.01999, 2.0, 1.01999], "min": [-1.01999, 0.0, -1.01999]}, "puck": {"max": [1.0, 0.37999, 1.0], "min": [-1.0, 0.0, -1.0]}};
