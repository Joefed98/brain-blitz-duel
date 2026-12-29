/** Flightpath's signed 3D models, their baked light and what they reflect (scripts/three-art/sports_a/pack.ts; display only, never read by a sim). */
export const FIELD_3D = {
  models: "/3d/bullseye/field.glb?v=10639ebee2",
  env: "/3d/bullseye/field-env.webp?v=3466f76543",
} as const;
/** What they weigh together, in bytes. */
export const FIELD_3D_BYTES = 415658;
/** Each model's bounds in its own frame (scene units, y up), read from the packed file: the bounds check's measure. */
export const FIELD_3D_BOUNDS: Readonly<Record<string, { min: readonly number[]; max: readonly number[] }>> = {"target":{"min":[-1.03959,-0.06772,-10.46898],"max":[1.03957,2.66605,-8.7388]},"arrow":{"min":[-0.02636,-0.02447,-0.01],"max":[0.03406,0.03467,0.98699]},"flaghi":{"min":[0.01999,0.53999,-0.10269],"max":[0.71917,1,0.08219]},"flaglo":{"min":[0.01999,0.30659,-0.08188],"max":[0.49345,1,0.05469]},"quiver":{"min":[-0.17415,-0.02,-0.17601],"max":[0.17415,0.74999,0.175]},"quiverpics":{"min":[-0.155,0.162,-0.153],"max":[0.155,0.60201,0.155]},"bowplay":{"min":[-0.02501,-0.83629,-0.07652],"max":[0.02473,0.83629,0.14241]}};
