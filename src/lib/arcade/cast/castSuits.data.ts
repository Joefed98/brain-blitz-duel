/** Built by scripts/three-art/cast/pack.py: each of the cast's suits in every pose of the Captain's drawings: [stamp, x0, y0, x1, y1] in the drawing's own pixels. */
export const CAST_SUITS = {
  switch: {
    aboveSack1: ["e52a2dd2", -123, -123, 124, 108],
    aboveSack2: ["e52a2dd2", -123, -123, 124, 108],
    aboveSack3: ["e52a2dd2", -123, -123, 124, 108],
    aboveSpent: ["65de91c6", -114, -105, 113, 147],
    aboveWalk: ["d3d77df2", -123, -123, 119, 108],
    back: ["b00cdee9", -102, -399, 101, 17],
    celebrate: ["49bce2ac", -223, -527, 99, -90],
    climb: ["090162b4", -161, -444, 115, -2],
    coil: ["27b31dab", -221, -301, 174, -15],
    crouch: ["06a25a7b", -205, -243, 168, 22],
    dangle: ["19980ed3", -133, -474, 116, 23],
    danglelow: ["f9ec517a", -133, -474, 79, 23],
    front: ["85be1822", -101, -399, 102, 20],
    hang: ["19bc4721", -112, -451, 167, 36],
    hanglow: ["13a85d76", -109, -452, 167, 36],
    ready: ["1ee2206a", -180, -318, 175, 16],
    run: ["ad43d0cd", -256, -403, 137, -52],
    side: ["39037411", -88, -399, 67, 21],
    soar: ["96783f00", -220, -461, 198, -53],
    swing: ["813aa5cc", -239, -453, 246, -13],
    threeQuarter: ["222bb6c5", -111, -399, 92, 23],
    victor: ["d31b7a2f", -146, -465, 100, 19],
    wall: ["84d31ce5", -259, -367, 173, -47],
  },
} as const;
/** The colours a suit lays on the Captain's 3D model: three bytes a corner, its surfaces in name order (suit3d.py). */
export const CAST_MODEL_URL = {
  switch: "/captain/cast/switch/model.bin?v=5637c3de",
} as const;
