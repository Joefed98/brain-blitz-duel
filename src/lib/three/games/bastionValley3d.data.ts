/** bastion's models, cut down from the signed mockup's (scripts/three-art/action_models.py; display only, never read by a sim). */
export const BASTIONVALLEY_3D_URL = "/3d/bastion/bastion.glb?v=0921813d4d";
/** The .glb's size in bytes. */
export const BASTIONVALLEY_3D_BYTES = 935572;
/** Each prop's bounds in its own frame (y up), read from the exported file. */
export const BASTIONVALLEY_3D_BOUNDS: Readonly<Record<string, { min: readonly number[]; max: readonly number[] }>> = {"gun": {"max": [0.25451, 7.36707, -1.50795], "min": [-0.45034, 6.22222, -4.442]}, "heavy_hull": {"max": [2.22005, 2.20247, 3.60032], "min": [-2.22005, 0.04703, -3.46594]}, "heavy_turret": {"max": [1.72058, 1.35005, 5.96028], "min": [-1.72058, -0.04638, -2.44818]}, "medium_hull": {"max": [1.47605, 1.55897, 3.05281], "min": [-1.47605, 0.00801, -2.97725]}, "medium_turret": {"max": [1.12162, 0.98675, 3.88008], "min": [-1.11972, -0.03766, -1.52375]}, "scout_hull": {"max": [0.95529, 1.13342, 2.11016], "min": [-0.95529, 0.00799, -2.04389]}, "scout_turret": {"max": [0.48084, 0.52001, 1.55], "min": [-0.48046, -0.01883, -0.47233]}};
