/** curling's 3D models (built in Blender by scripts/three-art/curling.py; display only, never read by a sim). */
export const CURLING_3D_URL = "/3d/curling/curling.glb?v=07f611c256";
/** The .glb's size in bytes. */
export const CURLING_3D_BYTES = 1191748;
/** Each prop's bounds in its own frame (scene units, y up), read from the exported file: the bounds check's measure. */
export const CURLING_3D_BOUNDS: Readonly<Record<string, { min: readonly number[]; max: readonly number[] }>> = {"bulbs": {"max": [3.80515, 6.27726, 17.31522], "min": [-3.80515, 6.0921, -18.05696]}, "hall": {"max": [13.00043, 7.15125, 35.0], "min": [-13.00043, 0.0, -28.15958]}, "release": {"max": [0.38251, 0.79823, 1.04802], "min": [-0.77155, -0.00831, -1.12088]}, "slide": {"max": [0.31114, 0.7908, 1.04802], "min": [-0.77155, -0.00832, -1.0422]}, "stone": {"max": [0.99997, 1.2674, 0.99997], "min": [-0.99997, 0.0, -0.99997]}, "sweep": {"max": [0.35967, 1.42092, 0.57324], "min": [-0.51296, -0.00759, -0.89886]}};
