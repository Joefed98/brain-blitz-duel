/**
 * Live Curl Champ's layer over the ice (docs/live/next-live): the hanging plan of the house, with the stones that count ringed, and Practice's own
 * guide (src/lib/arcade/curlingGuide.renderer.ts) with the match's words on its card. Over the 3D hall or the drawn one alike.
 */
import { CURL_AIM, CURL_OPP_SHOW, CURLING_H_V5, CURLING_W, type CurlingState } from "@/lib/arcade/curling";
import { CURL_INSET_V7, curlStateView, drawCurlingWorld, type CurlAim } from "@/lib/arcade/curling.renderer";
import type { Curl9Aids, CurlGuide } from "@/lib/arcade/curlingGuide";
import { drawCurlGuideHud, GUIDE } from "@/lib/arcade/curlingGuide.renderer";
import { drawCurlScreen } from "@/lib/arcade/curlingHall.renderer";
import type { CurlCard } from "./hud";
import type { CurlLook } from "./look";

/** The hall's world in the table's box: as wide as fits, from the top. */
export function hallBox(size: { width: number; height: number }): { k: number; x: number; width: number; height: number } {
  const k = Math.min(size.width / CURLING_W, size.height / CURLING_H_V5);
  return { k, x: (size.width - CURLING_W * k) / 2, width: CURLING_W * k, height: CURLING_H_V5 * k };
}

export interface CurlPicture {
  look: CurlLook;
  aim: CurlAim | null;
  /** This player's guide, as they aim or sweep; its marks are worked out on `guideSheet`'s ice. */
  guide: CurlGuide | null;
  ice: CurlingState | null;
  aids: Curl9Aids;
  card: CurlCard | null;
  /** No plan and no card. */
  bare?: boolean;
}
const NO_GUIDE: CurlGuide = { say: "", sub: "", tone: "plain", lit: -1, strike: false, ghost: { x: 0, y: 0 }, call: { broomX: 0, weight: 300 }, look: null, push: null, frost: 0 };

/** `world`: draw the hall too, where there is no 3D one under the canvas. */
export function drawCurlTable(ctx: CanvasRenderingContext2D, p: CurlPicture, size: { width: number; height: number }, now: number, world: boolean): void {
  const { k, x } = hallBox(size);
  const { s, counting } = p.look;
  ctx.clearRect(0, 0, size.width, size.height);
  ctx.save();
  ctx.translate(x, 0);
  ctx.scale(k, k);
  if (world) drawCurlingWorld(ctx, s, p.aim, now);
  if (!p.bare) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 108, 107);
    ctx.clip();
    drawCurlScreen(ctx, s, p.aim?.guide ? p.aim : null, null, 0);
    const { x: left, y: top, w, h, scale } = CURL_INSET_V7;
    ctx.strokeStyle = GUIDE.ink;
    ctx.lineWidth = 2;
    for (const at of counting) {
      ctx.beginPath();
      ctx.arc(left + w / 2 + at.x * scale, top + h / 2 + at.y * scale, 6.4, 0, 7);
      ctx.stroke();
    }
    ctx.restore();
    const aiming = p.guide !== null && p.ice !== null && p.ice.phase === CURL_AIM;
    drawCurlGuideHud(ctx, { ...(aiming ? p.ice! : s), over: 0, phase: aiming ? CURL_AIM : CURL_OPP_SHOW }, { ...(p.guide ?? NO_GUIDE), ...(p.card ?? { say: "", sub: "" }) }, p.aids, curlStateView(s), now);
  }
  ctx.restore();
}
