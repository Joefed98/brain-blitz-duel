/** downhill's 3D models (built in Blender by scripts/three-art/downhill.py; display only, never read by a sim). */
export const DOWNHILL_3D_URL = "/3d/downhill/downhill.glb?v=e34dc3414f";
/** The .glb's size in bytes. */
export const DOWNHILL_3D_BYTES = 20060;
/** Each prop's bounds in its own frame (scene units, y up), read from the exported file: the bounds check's measure. */
export const DOWNHILL_3D_BOUNDS: Readonly<Record<string, { min: readonly number[]; max: readonly number[] }>> = {"boot": {"max": [0.50002, 1.0, 0.50002], "min": [-0.50002, 0.0, -0.50002]}, "helmet": {"max": [1.0, 1.0, 1.0], "min": [-1.0, -1.0, -1.0]}, "pennant": {"max": [1.0, 0.0, 0.01001], "min": [0.0, -0.61299, -0.01001]}, "pole": {"max": [1.0, 1.0, 1.0], "min": [-1.0, 0.0, -1.0]}, "ski": {"max": [0.02851, 0.07754, 0.49999], "min": [-0.02851, 0.0, -0.54531]}};
/** The gallery's Blender renders (scripts/three-art/downhill_world.py), packed as WebP: the range and four pines. */
export const DOWNHILL_3D_RENDERS = {
  range: "/3d/downhill/dh-range.webp?v=1cf6425d9b",
  pine0: "/3d/downhill/dh-pine-0.webp?v=82f5f1b022",
  pine1: "/3d/downhill/dh-pine-1.webp?v=6d013a3612",
  pine2: "/3d/downhill/dh-pine-2.webp?v=08692d281c",
  pine3: "/3d/downhill/dh-pine-3.webp?v=0b583c2b23",
} as const;
