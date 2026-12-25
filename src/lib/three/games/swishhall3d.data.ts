/** Swish's signed 3D models, their baked light and what they reflect (scripts/three-art/sports_a/pack.ts; display only, never read by a sim). */
export const SWISHHALL_3D = {
  models: "/3d/bintoss/swishhall.glb?v=a2ba1a4e67",
  light: "/3d/bintoss/swishhall-light.webp?v=2012f8022c",
  env: "/3d/bintoss/swishhall-env.webp?v=239ef50588",
  view: "/3d/bintoss/swishhall-view.webp?v=f03414a335",
} as const;
/** What they weigh together, in bytes. */
export const SWISHHALL_3D_BYTES = 909110;
/** Each model's bounds in its own frame (scene units, y up), read from the packed file: the bounds check's measure. */
export const SWISHHALL_3D_BOUNDS: Readonly<Record<string, { min: readonly number[]; max: readonly number[] }>> = {"lamp0":{"min":[-1.8475,5.175,-6.5275],"max":[-1.5925,5.43,-6.2725]},"lamp1":{"min":[-0.1275,5.175,-6.5275],"max":[0.1275,5.43,-6.2725]},"lamp2":{"min":[1.5925,5.175,-6.5275],"max":[1.8475,5.43,-6.2725]},"room":{"min":[-3.34261,0,-8.2],"max":[3.14992,7.50005,1.80006]},"roompics":{"min":[-4.50006,0,-8.4],"max":[4.50006,1.03491,1.52993]},"bin":{"min":[-1.02502,0,-1.02502],"max":[1.02502,1.994,1.02502]},"books":{"min":[-0.52165,-0.00301,-0.39496],"max":[0.52751,0.97176,0.41991]},"box":{"min":[-0.49999,-0.002,-0.502],"max":[0.49999,1.002,0.502]},"fanblades":{"min":[-0.8687,-0.8687,-0.06501],"max":[0.8687,0.8687,0.10501]},"fancage":{"min":[-1.02704,-1.02704,-0.57],"max":[1.02704,1.02779,0.285]},"fanstand":{"min":[-0.55,-1.62,-0.69001],"max":[0.55,-0.1,0.40999]},"paper0":{"min":[-0.94609,-1.04043,-1.017],"max":[0.99696,1.00922,1.03491]},"paper1":{"min":[-0.98271,-1.00394,-0.97848],"max":[0.9982,1.05062,0.92702]},"paper2":{"min":[-0.93677,-1.04437,-0.94088],"max":[0.97244,1.04358,0.99239]},"stool":{"min":[-0.99999,-0.01656,-0.99999],"max":[0.9962,1.07,0.9962]}};
