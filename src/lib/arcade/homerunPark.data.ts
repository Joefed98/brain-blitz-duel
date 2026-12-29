/** Written by scripts/three-art/homerun/pack.py: the sizes and places of Home Run's rendered pictures (homerunPark.renderer.ts). */

/** The park's pictures: width and height in the signed camera's CSS px, the middle where it looks. */
export const HOMERUN_PARK_PLATES = {
  park: [450, 960],
  wide: [1700, 960],
} as const;

/** A person: x, y (the feet in the picture; for the batter the picture's corner from where the camera looks), w, h, px a unit. */
export const HOMERUN_PARK_FIGURES = {
  "bat-stance": [-185.5, -61.0, 585, 863, 2],
  "bat-load": [-194.5, -72.0, 603, 885, 2],
  "bat-drop": [-185.5, 5.0, 728, 726, 2],
  "bat-swing": [-185.5, 4.0, 739, 727, 2],
  "bat-low": [-185.5, 21.5, 637, 692, 2],
  "bat-wrap": [-185.5, -7.0, 545, 748, 2],
  "bat-follow": [-291.5, -11.5, 743, 756, 2],
  "pit-set": [143.0, 202.77, 283, 230, 110],
  "pit-lift": [143.0, 203.23, 279, 231, 110],
  "pit-stride": [143.0, 194.23, 284, 222, 110],
  "pit-throw": [143.0, 188.7, 286, 217, 110],
  "pit-low": [143.0, 165.4, 286, 193, 110],
  "pit-after": [100.33, 162.87, 243, 191, 110],
  "fld-ready": [59.8, 90.44, 120, 93, 62],
  "fld-run0": [59.8, 112.41, 120, 113, 62],
  "fld-run1": [59.8, 112.41, 120, 113, 62],
  "fld-hold": [72.8, 145.47, 146, 147, 62],
  "fld-leap": [48.62, 182.52, 92, 152, 62],
  "run-0": [73.3, 138.99, 147, 140, 76],
  "run-1": [73.3, 138.28, 147, 139, 76],
  "run-stand": [73.3, 119.96, 147, 123, 76],
} as const;
