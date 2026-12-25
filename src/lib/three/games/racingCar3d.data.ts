/** Apex's car (built in Blender by scripts/three-art/racing.py; display only, never read by a sim). */
export const RACING_CAR_URL = "/3d/racing/racing.glb?v=f4acd0a7af";
/** The .glb's size in bytes. */
export const RACING_CAR_BYTES = 279024;
/** The kit's parts, by the index in COLOR_0's green. */
export const RACING_CAR_KIT = ["carbon", "hole", "wing", "paintw", "halo", "jz_shell", "jz_visor", "jz_gold", "glass", "metal", "rubber", "band", "rim", "nut", "disc"] as const;
/** Each prop's bounds (metres, y up, +z forward), read from the exported file. */
export const RACING_CAR_BOUNDS: Readonly<Record<string, { min: readonly number[]; max: readonly number[] }>> = {"body_paint": {"min": [-0.3099, 0.15015, -2.42], "max": [0.30998, 0.93716, 2.6199]}, "body_pod": {"min": [-0.80183, 0.12517, -1.85], "max": [0.80183, 0.55362, 0.45985]}, "body_kit": {"min": [-0.952, 0.051, -2.5], "max": [0.952, 1.05596, 2.85998]}, "body_lamp": {"min": [-0.03469, 0.33, -2.47001], "max": [0.03469, 0.44, -2.44]}, "wheel_kit": {"min": [-0.1938, -0.35939, -0.35939], "max": [0.19646, 0.35939, 0.35939]}};
