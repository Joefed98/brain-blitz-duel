/** vertigo's 3D models (built in Blender by scripts/three-art/vertigo.py; display only, never read by a sim). */
export const VERTIGO_3D_URL = "/3d/vertigo/vertigo.glb?v=84af047cf5";
/** The .glb's size in bytes. */
export const VERTIGO_3D_BYTES = 24984;
/** Each prop's bounds in its own frame (scene units, y up), read from the exported file: the bounds check's measure. */
export const VERTIGO_3D_BOUNDS: Readonly<Record<string, { min: readonly number[]; max: readonly number[] }>> = {"dart": {"max": [0.21, 0.15819, 0.1775], "min": [-0.21, -0.045, -0.26]}, "flame": {"max": [0.04279, 0.065, 0.6], "min": [-0.04279, -0.02499, 0.16]}, "gem": {"max": [1.0, 1.0, 1.0], "min": [-1.0, -1.0, -1.0]}, "mast": {"max": [0.13, 12.83, 0.14996], "min": [-0.13, 0.0, -0.14996]}};
