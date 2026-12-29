/** Puck Rush's signed 3D models, their baked light and what they reflect (scripts/three-art/sports_a/pack.ts; display only, never read by a sim). */
export const PUCKHALL_3D = {
  models: "/3d/puckrush/puckhall.glb?v=03e621050f",
  light: "/3d/puckrush/puckhall-light.webp?v=260ded414e",
  env: "/3d/puckrush/puckhall-env.webp?v=6d98983ef1",
} as const;
/** What they weigh together, in bytes. */
export const PUCKHALL_3D_BYTES = 270864;
/** Each model's bounds in its own frame (scene units, y up), read from the packed file: the bounds check's measure. */
export const PUCKHALL_3D_BOUNDS: Readonly<Record<string, { min: readonly number[]; max: readonly number[] }>> = {"goaln":{"min":[-1.21402,0,-2.016],"max":[1.21402,0.76839,-1.97201]},"neon":{"min":[-1.01171,0.06097,-1.813],"max":[1.01171,0.095,1.813]},"surf":{"min":[-1.00001,0,-1.8],"max":[1.00001,0,1.8]},"table":{"min":[-7.99999,-0.96008,-12],"max":[7.99989,1.35005,3.99988]},"eyes":{"min":[-0.4015,0.84,0.56521],"max":[0.4015,0.96,0.69137]},"keeper":{"min":[-1.02382,-0.04874,-1.026],"max":[1.02382,1.35,1.026]},"pillar":{"min":[-1.04002,0,-1.04002],"max":[1.03603,1.22,1.04002]},"puck":{"min":[-1.01982,0,-1.01982],"max":[1.01982,0.34902,1.022]},"striker":{"min":[-1,0,-0.99881],"max":[0.99881,0.935,1]}};
