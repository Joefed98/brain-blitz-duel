import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { arenaFrame, canvasRatio, cancelArenaFrame } from "@/lib/battery";
import { emberAt, emberCap, emberGap, emberLanes, finalRound, inClear, newEmber, subscribeFinalRound, type Ember, type EmberLanes, type Rect } from "@/lib/feel/finalRound";
import { feelLive } from "@/lib/feel/live";
import { pilotLook } from "@/lib/feel/pilot";
import { FEEL_TIMINGS } from "@/lib/feel/timings";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * The final round's ambience (lane C, Joe 30 Nov 2026; lib/feel/finalRound.ts has the rules and lane B's signal): two
 * fixed canvases over the window, pointer-events none, in the markup only while a live final round is on screen.
 *
 *  - The spotlight: everything outside the play area falls away to FEEL_TIMINGS.finalRound.spotlightSurround of the
 *    scrim, deepening to spotlightDark at the scene's outer corners, with the play area itself (every
 *    `[data-game-arena]`, its edge softened outwards over spotlightFeatherPx) and the header cut out: no play element is
 *    ever darkened. Painted once per size, never per frame.
 *  - The embers: a few soft gold sparks rising from the screen's bottom edge on the battery-aware frame loop
 *    (lib/battery.ts arenaFrame), at most emberCap at once, never drawn over the header or the game's own scoreboard rows.
 *    Reduced motion: a few still, faint glints, drawn once.
 */
type Box = { x: number; y: number; w: number; h: number };
const boxOf = (el: Element | null): Box | null => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
};
const token = (name: string) => (typeof document === "undefined" ? "" : getComputedStyle(document.documentElement).getPropertyValue(name).trim());

/** The rectangles the embers keep clear of: the header and the game's own scoreboard rows (pilot.ts). */
function clearRects(game: string | undefined): Rect[] {
  const out: Rect[] = [];
  const header = boxOf(document.querySelector("[data-game-frame-header]"));
  if (header) out.push(header);
  for (const el of document.querySelectorAll("[data-arena-status], [data-frame-score]")) {
    const b = boxOf(el);
    if (b) out.push(b);
  }
  const arena = boxOf(document.querySelector("[data-game-stage] [data-game-arena]"));
  const look = pilotLook(game ?? null);
  if (arena && look.hudTop > 0) out.push({ x: arena.x, y: arena.y, w: arena.w, h: arena.h * look.hudTop });
  if (arena && look.hudBottom > 0) out.push({ x: arena.x, y: arena.y + arena.h * (1 - look.hudBottom), w: arena.w, h: arena.h * look.hudBottom });
  return out;
}

/** A soft ember sprite: a warm white core into gold, fading to nothing (drawn once per colour). */
function emberSprite(): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  if (!g) return null;
  const gold = token("--jz-gold") || "gold";
  const core = token("--jz-white") || "white";
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  // A warm halo that reads against dark boards: a hot centre into gold, a long soft gold falloff.
  grad.addColorStop(0, core);
  grad.addColorStop(0.1, gold);
  grad.addColorStop(0.3, gold);
  grad.addColorStop(0.62, "transparent");
  grad.addColorStop(1, "transparent");
  g.fillStyle = grad;
  g.globalAlpha = 1;
  g.fillRect(0, 0, 64, 64);
  return c;
}

function sizeCanvas(c: HTMLCanvasElement): CanvasRenderingContext2D | null {
  const ratio = canvasRatio();
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (c.width !== Math.round(w * ratio) || c.height !== Math.round(h * ratio)) {
    c.width = Math.round(w * ratio);
    c.height = Math.round(h * ratio);
  }
  const ctx = c.getContext("2d");
  ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
}

/** Paints the spotlight once for the current layout. */
export function paintSpotlight(c: HTMLCanvasElement): void {
  const ctx = sizeCanvas(c);
  const stage = boxOf(document.querySelector("[data-game-stage]"));
  if (!ctx || !stage) return;
  const T = FEEL_TIMINGS.finalRound;
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  const plays = [...document.querySelectorAll("[data-game-stage] [data-game-arena]")].map(boxOf).filter((b): b is Box => !!b);
  const play = plays.length
    ? plays.reduce((a, b) => {
        const x = Math.min(a.x, b.x);
        const y = Math.min(a.y, b.y);
        return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
      })
    : stage;
  // The scene is everything below the header, to the window's bottom edge (the strip under the stage included).
  const header0 = boxOf(document.querySelector("[data-game-frame-header]"));
  const top = header0 ? header0.y + header0.h : stage.y;
  const scene: Box = { x: 0, y: top, w: window.innerWidth, h: window.innerHeight - top };
  const cx = play.x + play.w / 2;
  const cy = play.y + play.h / 2;
  const inner = Math.min(play.w, play.h) / 2;
  const outer = Math.hypot(Math.max(cx - scene.x, scene.x + scene.w - cx), Math.max(cy - scene.y, scene.y + scene.h - cy));
  const scrim = token("--jz-scrim") || "black";
  // The surround: the whole scene outside the play area falls away evenly (so even narrow margins read)…
  ctx.save();
  ctx.globalAlpha = T.spotlightSurround;
  ctx.fillStyle = scrim;
  ctx.fillRect(scene.x, scene.y, scene.w, scene.h);
  ctx.restore();
  // …and deepens towards the scene's outer corners, like stadium lights on the pitch.
  const grad = ctx.createRadialGradient(cx, cy, inner, cx, cy, Math.max(inner + 1, outer));
  grad.addColorStop(0, "transparent");
  grad.addColorStop(0.35, "transparent");
  grad.addColorStop(1, scrim);
  ctx.save();
  ctx.globalAlpha = T.spotlightDark;
  ctx.fillStyle = grad;
  ctx.fillRect(scene.x, scene.y, scene.w, scene.h);
  ctx.restore();
  // The play area (and the header) cut out, the play area's edge softened outwards only: no play element is darkened.
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  for (const p of plays) {
    ctx.shadowColor = scrim;
    ctx.shadowBlur = T.spotlightFeatherPx;
    ctx.shadowOffsetX = 20000;
    ctx.fillRect(p.x - 20000, p.y, p.w, p.h);
    ctx.shadowColor = "transparent";
    ctx.fillRect(p.x, p.y, p.w, p.h);
  }
  const header = boxOf(document.querySelector("[data-game-frame-header]"));
  if (header) ctx.fillRect(header.x, header.y, header.w, header.h);
  ctx.restore();
}

export function FinalRoundAmbience() {
  const state = useSyncExternalStore(subscribeFinalRound, finalRound, () => null);
  const spot = useRef<HTMLCanvasElement>(null);
  const sparks = useRef<HTMLCanvasElement>(null);
  const live = !!state && typeof document !== "undefined" && feelLive(document.querySelector("[data-game-stage]"));

  // The spotlight: painted on mount and on every resize of the stage or the window.
  useEffect(() => {
    const c = spot.current;
    if (!live || !c) return;
    const paint = () => paintSpotlight(c);
    paint();
    const stage = document.querySelector("[data-game-stage]");
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(paint) : null;
    if (stage) observer?.observe(stage);
    for (const a of document.querySelectorAll("[data-game-stage] [data-game-arena]")) observer?.observe(a);
    window.addEventListener("resize", paint);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", paint);
    };
  }, [live]);

  // The embers.
  useEffect(() => {
    const c = sparks.current;
    if (!live || !c) return;
    const sprite = emberSprite();
    if (!sprite) return;
    const r = Math.random;
    const game = state?.game;
    const still = prefersReducedMotion();
    let clear = clearRects(game);
    const lanesNow = (): EmberLanes => emberLanes(window.innerWidth, window.innerHeight, boxOf(document.querySelector("[data-game-stage] [data-game-arena]")), pilotLook(game ?? null).embersIn === "margins");
    let lanes = lanesNow();
    const remeasure = () => {
      clear = clearRects(game);
      lanes = lanesNow();
    };
    window.addEventListener("resize", remeasure);
    const gold = token("--jz-gold") || "gold";
    const core = token("--jz-white") || "white";
    // One ember: a short fading tail along its own drift, a tight gold halo and a crisp warm-white core (fine, never a blob).
    const draw = (e: { x: number; y: number; alpha: number }, size: number, ctx: CanvasRenderingContext2D, from?: { x: number; y: number }) => {
      if (e.alpha <= 0.01 || inClear(e.x, e.y, clear)) return;
      if (from) {
        const tail = ctx.createLinearGradient(e.x, e.y, from.x, from.y);
        tail.addColorStop(0, gold);
        tail.addColorStop(1, "transparent");
        ctx.globalAlpha = e.alpha * 0.4;
        ctx.strokeStyle = tail;
        ctx.lineWidth = Math.max(0.6, size * 0.8);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(from.x, from.y);
        ctx.stroke();
      }
      const d = size * FEEL_TIMINGS.finalRound.emberHalo;
      ctx.globalAlpha = e.alpha * FEEL_TIMINGS.finalRound.emberHaloAlpha;
      ctx.drawImage(sprite, e.x - d / 2, e.y - d / 2, d, d);
      ctx.globalAlpha = e.alpha * 0.8;
      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.arc(e.x, e.y, Math.max(0.6, size * 0.7), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = e.alpha;
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(e.x, e.y, Math.max(0.4, size * 0.4), 0, Math.PI * 2);
      ctx.fill();
    };
    if (still) {
      // Reduced motion: a few still, faint glints near the bottom edge, drawn once.
      const ctx = sizeCanvas(c);
      if (ctx) {
        const h = window.innerHeight;
        for (let i = 0; i < FEEL_TIMINGS.finalRound.stillGlints; i++) {
          const e = newEmber(0, window.innerWidth, h, r, lanes);
          draw({ x: e.x, y: h - 10 - r() * h * 0.12, alpha: e.peak * 0.45 }, e.size, ctx);
        }
      }
      return () => window.removeEventListener("resize", remeasure);
    }
    const embers: Ember[] = [];
    let next = 0;
    let frame = 0;
    const loop: FrameRequestCallback = (now) => {
      frame = arenaFrame(loop);
      const ctx = sizeCanvas(c);
      if (!ctx) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);
      if (now >= next && embers.length < emberCap(arcadeReducedEffects())) {
        embers.push(newEmber(now, w, h, r, lanes));
        next = now + emberGap(r);
      }
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i]!;
        const at = emberAt(e, now, h);
        if (!at) {
          embers.splice(i, 1);
          continue;
        }
        // The tail: where it was a moment ago, stretched a little (a few px at most).
        const was = emberAt(e, now - 140, h) ?? at;
        draw(at, e.size, ctx, { x: at.x + (was.x - at.x) * 1.6, y: at.y + (was.y - at.y) * 1.6 });
      }
      ctx.globalAlpha = 1;
    };
    frame = arenaFrame(loop);
    return () => {
      cancelArenaFrame(loop, frame);
      window.removeEventListener("resize", remeasure);
    };
  }, [live, state?.game]);

  if (!live || typeof document === "undefined") return null;
  return createPortal(
    <div className="feel-final" aria-hidden="true" data-final-round={state?.mode}>
      <canvas ref={spot} className="feel-final-spotlight" />
      <canvas ref={sparks} className="feel-final-embers" />
    </div>,
    document.body,
  );
}
