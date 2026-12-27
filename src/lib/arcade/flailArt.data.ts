/** Written by docs/design/new-games-dec27/pack.py: flail's images in public/retro/flail/ and where each frame lies. Do not edit. */
export const FLAIL_ART = {"kit": "c2ed1de3", "boss": "872a2c36", "box": "476b67b6", "fire": "b0f90096", "sky": "423c2b5c"} as const;

/** Sprite pixels to a world pixel. */
export const FLAIL_SPRITE_SCALE = 3;

export interface FlailCell { x: number; y: number; size: number; per: number; frames: number }
export const FLAIL_CELLS: Readonly<Record<string, FlailCell>> = {
  ship: { x: 0, y: 0, size: 102, per: 15, frames: 24 },
  ball: { x: 0, y: 204, size: 126, per: 12, frames: 24 },
  hot: { x: 0, y: 456, size: 126, per: 12, frames: 24 },
  drone: { x: 0, y: 708, size: 102, per: 15, frames: 24 },
  charger: { x: 0, y: 912, size: 102, per: 15, frames: 24 },
  guard: { x: 0, y: 1116, size: 132, per: 11, frames: 24 },
  twin: { x: 0, y: 1512, size: 108, per: 14, frames: 24 },
  armour: { x: 0, y: 1728, size: 144, per: 10, frames: 6 },
  mine: { x: 0, y: 1872, size: 108, per: 14, frames: 1 },
  boss: { x: 0, y: 0, size: 300, per: 2, frames: 1 },
  bossplate: { x: 0, y: 300, size: 300, per: 2, frames: 1 },
  fire: { x: 0, y: 0, size: 300, per: 3, frames: 3 },
};
