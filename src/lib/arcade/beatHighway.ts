/**
 * Tempo's note highway as the Retro redesign draws it (beatRev 15, 18 Dec 2026; Joe's gallery #711, signed 14 Dec 2026;
 * display only, never read by the sim). Pure arithmetic with no three.js import: the 2D renderer
 * (beatHighway.renderer.ts) and the 3D view (lib/three/games/beat3d.ts) both project through these numbers.
 *
 * The camera is Rally's (rallyCourt.ts: a tilt-shift pinhole, square pixels, upright image plane) laid along the lanes:
 * the highway's depth is the world's fall from the HUD strip (BEAT_HUD_H, far) to the hit line (near). It is fitted to
 * the arena's box (the slot's own size; the box fills the screen to the controls, edge to edge):
 *
 *  - the hit line spans the box exactly, so each lane's drawn width at the line is the stage's tap mapping (the box's
 *    width over the lanes, beatLaneAtOf, unchanged) and the keys under the line sit in the columns a tap reads;
 *  - the far end is BEAT_HIGHWAY_FAR_SHARE of the hit line's width (the mockup's 10 % to 90 %);
 *  - the far end sits BEAT_HIGHWAY_FAR_Y of the box's height down (under the COMBO and BONUS chips, inside the strip a
 *    tap reads as fever) and the hit line BEAT_HIGHWAY_HIT_Y down, leaving the keys and the PERFECT STREAK line below.
 *
 * A note's depth is the old renderer's linear fall (yAt in beat.renderer.ts) put through this camera, so it meets the
 * line on its own tick exactly as before.
 */
import { BEAT_HUD_H, BEAT_WORLD_W, beatHitLineY } from "./beat";
import type { RallyCourtCam } from "./rallyCourt";

/** The far end's width over the hit line's (the mockup's 0.8). */
export const BEAT_HIGHWAY_FAR_SHARE = 0.8;
/** The highway's far end, as a share of the box's height from its top (the mockup's 50 of 792). */
export const BEAT_HIGHWAY_FAR_Y = 0.064;
/** The hit line, as a share of the box's height from its top (the mockup's 673 of 792). */
export const BEAT_HIGHWAY_HIT_Y = 0.85;
/** The keys' depth under the line, as a share of the box's height (the mockup's 64 of 792). */
export const BEAT_KEYS_H = 0.081;

/** The highway's camera for a world `worldH` tall shown in a box `bw` × `bh` (CSS px); Rally's camera shape. */
export function beatHighwayCam(worldH: number, bw: number, bh: number): RallyCourtCam {
  const W = BEAT_WORLD_W;
  const yF = BEAT_HUD_H;
  const yN = beatHitLineY({ worldH });
  const L = yN - yF;
  // far / near = D0 / (D0 + L)
  const D0 = (L * BEAT_HIGHWAY_FAR_SHARE) / (1 - BEAT_HIGHWAY_FAR_SHARE);
  const f = (bw / W) * D0;
  const farS = bh * BEAT_HIGHWAY_FAR_Y;
  const nearS = bh * BEAT_HIGHWAY_HIT_Y;
  const Hc = (nearS - farS) / (f * (1 / D0 - 1 / (D0 + L)));
  const horizon = nearS - (f * Hc) / D0;
  return { W, yF, yN, bw, bh, f, D0, Hc, horizon };
}
