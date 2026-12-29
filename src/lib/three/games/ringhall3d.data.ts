/** Ringer's signed 3D models, their baked light and what they reflect (scripts/three-art/sports_a/pack.ts; display only, never read by a sim). */
export const RINGHALL_3D = {
  models: "/3d/alleyroll/ringhall.glb?v=eeee89b573",
  light: "/3d/alleyroll/ringhall-light.webp?v=50487b7f9b",
  ring: "/3d/alleyroll/ringhall-ring.webp?v=d6c93f44ce",
  env: "/3d/alleyroll/ringhall-env.webp?v=d5a9f815f3",
} as const;
/** What they weigh together, in bytes. */
export const RINGHALL_3D_BYTES = 645974;
/** Each model's bounds in its own frame (scene units, y up), read from the packed file: the bounds check's measure. */
export const RINGHALL_3D_BOUNDS: Readonly<Record<string, { min: readonly number[]; max: readonly number[] }>> = {"arim":{"min":[-0.59848,1.1447,-2.77314],"max":[0.59848,2.24969,-1.82114]},"atop":{"min":[-0.55349,1.34794,-2.53071],"max":[0.55349,2.22024,-1.8492]},"brim":{"min":[-0.28788,1.54338,-2.38491],"max":[0.28727,2.02747,-1.98479]},"btop":{"min":[-0.24288,1.61424,-2.3119],"max":[0.24288,1.99703,-2.01284]},"cab":{"min":[-7,-0.79992,-7],"max":[7,2.81112,7]},"goldcup":{"min":[-0.12817,2.07274,-2.49563],"max":[0.12879,2.3386,-2.24186]},"hub":{"min":[-0.15,1.68282,-2.26062],"max":[0.15,1.93769,-2.05273]},"neon":{"min":[-1.01844,0.03406,-2.41445],"max":[1.01844,2.05949,3.3]},"plaincup":{"min":[-0.50931,1.55337,-2.08985],"max":[-0.25174,1.81923,-1.83572]},"sign":{"min":[-0.86165,2.52274,-2.84761],"max":[0.86165,2.70081,-2.70698]},"cabpics":{"min":[-0.98496,-0.08003,-2.66233],"max":[0.98496,1.94605,3.34003]}};
