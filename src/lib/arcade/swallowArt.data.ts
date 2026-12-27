/** Written by docs/design/new-games-dec27/pack.py: swallow's images in public/retro/swallow/ and where each frame lies. Do not edit. */
export const SWALLOW_ART = {"worlds": "9d7c284b", "sun": "7cd93a5a", "disc": "a448b68a", "corona": "68f73142", "rim": "4e0e3658", "sky": "843d32f3"} as const;

export interface SwallowCell { x: number; y: number; size: number; per: number; frames: number }
export const SWALLOW_CELLS: Readonly<Record<string, SwallowCell>> = {
  world0: { x: 0, y: 0, size: 48, per: 24, frames: 3 },
  world1: { x: 0, y: 48, size: 96, per: 12, frames: 4 },
  world2: { x: 0, y: 144, size: 128, per: 9, frames: 4 },
  world3: { x: 0, y: 272, size: 224, per: 5, frames: 4 },
  world4: { x: 0, y: 496, size: 288, per: 4, frames: 3 },
};
