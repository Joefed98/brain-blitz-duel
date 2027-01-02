import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

import type { ArenaAmbient, ArenaScenePainter, ArenaSceneView } from "@/lib/arcade/arenaScene.renderer";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { arcadeReducedEffects, watchArcadeFrames } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame, canvasRatio } from "@/lib/battery";
import { useDesktopPresentation } from "@/lib/desktopPresentation";
import { ARENA_HUD_IN_PANEL, useArenaMount } from "@/lib/gameFrame/arena";
import { hudCut } from "@/lib/gameFrame/hudBands";
import { useArenaPanelsHidden } from "@/lib/gameFrame/screenMode";

/** useLayoutEffect in the browser (before the first paint), a no-op on the server. */
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** A moving fill repaints at most this often (ms): slow, gentle motion needs no more. */
const AMBIENT_MS = 50;
/** CSS px² a moving fill covers at AMBIENT_MS; a larger one steps proportionally less often (31 Oct 2026). */
const AMBIENT_AREA = 500_000;

/**
 * The space an arcade arena may grow into: from the arena's fixed top edge (just under
 * the play screen's compact header) down to the controls below it, or 16px above the
 * bottom of the visible screen. Its one child carrying `data-game-arena` is sized by
 * CSS (styles.css, "Arcade arena slot") to the game's world aspect ratio at the largest
 * uniform scale that fits, top-anchored and centred across, so every phone shows
 * exactly the same world, undistorted. The slot runs edge to edge; every gap around the
 * world (beside it, below it) is the screen edge's black (--screen-edge, 15 Oct 2026),
 * the same as the rest of the arcade play screen, except where a game gives a `scene`:
 * then, on the arcade play screen only, its own scenery (arenaScene.renderer.ts) is
 * painted behind the world out to the screen's edges (17 Oct 2026: under the header, the
 * controls, the 16px bottom strip and the home bar too), once per integer canvas size,
 * and takes no touches. An `ambient` layer adds the few moving fills (lights, drifting
 * notes, walkers) over the scene, at most every AMBIENT_MS, still under reduced motion
 * or reduced effects.
 *
 * Presentation only: games keep mapping pointers through the arena element's own
 * box, so world coordinates, input logs and replays are unchanged.
 */
export function ArcadeArenaSlot({ width, height, playWorld, portraitFill, centre = false, playCentre = false, scene, sceneKey, ambient, sceneUnderHeader = false, children }: {
  /** World (view) size the game draws, in world units. */
  width: number;
  height: number;
  /** The game's own fixed world, declared in place of a view that takes the screen's shape (ArcadeCanvasStage `playWorld`). */
  playWorld?: { w: number; h: number } | undefined;
  /** For responsive renderers which project the whole world into a portrait slot. */
  portraitFill?: boolean | undefined;
  /** Centre the world vertically in the slot (its spare height split above and below) instead of top-anchoring it. */
  centre?: boolean | undefined;
  /** As `centre`, on the arcade play screen only (intros, demos and reveals keep the world top-anchored). */
  playCentre?: boolean | undefined;
  /** The game's own scenery beyond the world (display only); see arenaScene.renderer.ts. */
  scene?: ArenaScenePainter | undefined;
  /** Repaints the scene when it changes (e.g. a new level's ground line). */
  sceneKey?: string | number | undefined;
  /** The game's moving fill beyond the world (display only), over its scene. */
  ambient?: ArenaAmbient | undefined;
  /** The scene runs on behind the play header too (Gemstone); otherwise the header row stays black. */
  sceneUnderHeader?: boolean | undefined;
  children: ReactNode;
}) {
  // The HUD band given back to the board (P4, desktop size PR 1; lib/gameFrame/hudBands.ts): on the arena's live round,
  // with the HUD's values in the panel and the panels showing, the world is sized as if its game's HUD band (and
  // Gemstone's goals panel at its foot) were not there and drawn that much higher, the band outside the slot's clip; the
  // world, its drawing and its pointer mapping (the arena element's own box) are unchanged. Everywhere else, all of it.
  const { arena: arenaOn, hudBand, desk } = useArenaMount();
  const framed = Boolean(desk);
  const panelsHidden = useArenaPanelsHidden();
  const { top: crop, bottom: cropB } = hudCut(arenaOn && ARENA_HUD_IN_PANEL, hudBand, height, panelsHidden);
  const slot = useRef<HTMLDivElement | null>(null);
  // The desktop rotate mode (31 Oct 2026, presentation only): the world drawn turned 90° clockwise in a
  // rotor (desktopPresentation.ts); false on every phone and tablet and every other mode.
  const rotate = useDesktopPresentation().rotate;
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const moving = useRef<HTMLCanvasElement | null>(null);
  const painter = useRef(scene);
  painter.current = scene;
  const mover = useRef(ambient);
  mover.current = ambient;
  const underHeader = useRef(sceneUnderHeader);
  underHeader.current = sceneUnderHeader;
  /** The arcade play screen the scene paints across (null anywhere else: intros, demos, reveals). */
  const [host, setHost] = useState<HTMLElement | null>(null);

  // Low-end performance (16 Oct 2026, presentation only): every arena watches its frame gaps and
  // steps into reduced effects when frames run long (lib/fx/lowEnd.ts); a fast phone never does.
  useEffect(() => watchArcadeFrames(), []);

  useIsoLayoutEffect(() => {
    const found = scene ? (slot.current?.closest<HTMLElement>("[data-arcade-play]") ?? null) : null;
    if (found !== host) setHost(found);
  });

  useEffect(() => {
    const node = canvas.current;
    const box = slot.current;
    if (!node || !box || !host || typeof ResizeObserver === "undefined") return;
    // Painted from the ResizeObserver callback (after layout, before the frame is drawn) and
    // only when the integer canvas size or the world's place in it changes (16 Oct 2026):
    // a callback that finds the same geometry repaints nothing, so no size echo can redraw
    // the scene frame after frame. A new sceneKey re-runs this effect and paints afresh.
    let painted = "";
    let view: ArenaSceneView | null = null;
    let raf = 0;
    let last = -Infinity;
    let still = false;
    // The framed game screen (lib/deskFrame/): the scenery fills the board's own box, never the picture behind the frame.
    const area = (framed && host.querySelector<HTMLElement>(":scope > [data-shell-column]")) || host;
    // Every scenery layer at the screen's own pixel ratio (1 Nov 2026: drawing a large one at a lower ratio for the
    // compositor to scale up cost a desktop frame more than its pixels saved).
    const ratioNow = canvasRatio;
    const paint = () => {
      const draw = painter.current;
      const world = box.querySelector<HTMLElement>(":scope > [data-game-arena], :scope > [data-arena-rotor] > [data-game-arena]");
      if (!draw || !world) return;
      const turned = Boolean(world.parentElement?.hasAttribute("data-arena-rotor"));
      const s = area.getBoundingClientRect();
      const w = world.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      if (s.width < 1 || s.height < 1 || w.width < 1) return;
      const ratio = ratioNow();
      const pw = Math.round(s.width * ratio);
      const ph = Math.round(s.height * ratio);
      const at = `${pw}x${ph}:${Math.round((w.left - s.left) * ratio)},${Math.round((w.top - s.top) * ratio)},${Math.round(w.width * ratio)}${turned ? "r" : ""}`;
      if (at === painted) return;
      painted = at;
      if (node.width !== pw || node.height !== ph) {
        node.width = pw;
        node.height = ph;
      }
      const ctx = node.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, pw, ph);
      if (turned) {
        // The rotor: the world turned 90° clockwise, so world (x, y) shows at (fx + (H − y)·s, fy + x·s).
        // The scene is painted through the same turn; the view is the screen in world units. No moving
        // fill (ambient) on a turned world: its bands are laid out for an upright screen.
        const scale = w.height / width;
        const fx = w.left - s.left;
        const fy = w.top - s.top;
        ctx.setTransform(0, ratio * scale, -ratio * scale, 0, ratio * (fx + height * scale), ratio * fy);
        view = {
          worldW: width,
          worldH: height,
          left: -fy / scale,
          right: (s.height - fy) / scale,
          top: height - (s.width - fx) / scale,
          bottom: height + fx / scale,
          scale,
          // Above the world is the screen's right once turned: fill it to the screen's edge (P4 desktop size PR 2).
          boxTop: height - (s.width - fx) / scale,
        };
        ctx.save();
        ctx.beginPath();
        ctx.rect(Math.max(view.left, (b.top - w.top) / scale), view.top, view.right - Math.max(view.left, (b.top - w.top) / scale), view.bottom - view.top);
        ctx.clip();
        draw(ctx, view);
        ctx.restore();
        view = null;
        return;
      }
      const scale = w.width / width;
      const ox = w.left - s.left;
      const oy = w.top - s.top;
      ctx.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * ox, ratio * oy);
      view = {
        worldW: width,
        worldH: height,
        left: -ox / scale,
        top: -oy / scale,
        right: (s.width - ox) / scale,
        bottom: (s.height - oy) / scale,
        scale,
        boxTop: (b.top - w.top) / scale,
        // A world cut at its foot (the HUD band): the box ends above the world's bottom, and the fill below starts at the box's.
        ...(w.bottom > b.bottom + 0.5 ? { boxBottom: (b.bottom - w.top) / scale } : null),
      };
      ctx.save();
      // The header row stays the screen edge's black unless the game's scene runs under it (Gemstone).
      if (!underHeader.current) {
        ctx.beginPath();
        ctx.rect(view.left, view.boxTop ?? 0, view.right - view.left, view.bottom - (view.boxTop ?? 0));
        ctx.clip();
      }
      draw(ctx, view);
      ctx.restore();
      last = -Infinity;
      still = false;
      if (mover.current) frame(performance.now());
    };
    /** The moving layer: its own canvas over the region it moves in, repainted at most every AMBIENT_MS. */
    const frame = (now: number) => {
      raf = 0;
      const amb = mover.current;
      const layer = moving.current;
      if (!amb || !layer || !view) return;
      const hold = reducedMotion() || arcadeReducedEffects();
      // A large layer (the computer layout's full-screen fill: 1920×1080 is 5× a phone's) steps less often, by
      // its area past AMBIENT_AREA, so its repaint never costs the world's frame rate; every phone (at most
      // 430×932) is under AMBIENT_AREA and keeps AMBIENT_MS exactly.
      const area = (view.right - view.left) * (view.bottom - view.top) * view.scale * view.scale;
      // A layer the world's own frames repaint is handed over once a size (paint resets `last`).
      const every = amb.kept?.() ? Infinity : AMBIENT_MS * Math.max(1, area / AMBIENT_AREA);
      if (!(hold && still) && now - last >= every) {
        last = now;
        still = hold;
        const ratio = ratioNow();
        const top = amb.region === "below" ? Math.max(view.top, view.worldH) : view.top;
        const cssTop = (top - view.top) * view.scale;
        const cssW = (view.right - view.left) * view.scale;
        const cssH = Math.max(0, (view.bottom - top) * view.scale);
        const pw = Math.round(cssW * ratio);
        const ph = Math.round(cssH * ratio);
        if (layer.width !== pw || layer.height !== ph) {
          layer.width = pw;
          layer.height = ph;
        }
        const placed = `${cssTop}px`;
        if (layer.style.top !== placed) layer.style.top = placed;
        const hpx = `${cssH}px`;
        if (layer.style.height !== hpx) layer.style.height = hpx;
        const ctx = layer.getContext("2d");
        if (ctx && pw > 0 && ph > 0) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, pw, ph);
          const k = ratio * view.scale;
          ctx.setTransform(k, 0, 0, k, -view.left * k, -top * k);
          ctx.save();
          ctx.beginPath();
          ctx.rect(view.left, Math.max(top, view.boxTop ?? 0), view.right - view.left, view.bottom - top);
          ctx.clip();
          amb.draw(ctx, view, hold ? 0 : now, hold);
          ctx.restore();
        }
      }
      // Battery (31 Oct 2026): a held layer (reduced motion or effects) is painted once and stops until a
      // resize repaints it; a moving one parks with the arena (lib/battery.ts arenaFrame).
      raf = hold && still ? 0 : arenaFrame(frame);
    };
    const observer = new ResizeObserver(paint);
    observer.observe(area);
    observer.observe(box);
    const world = box.querySelector(":scope > [data-game-arena], :scope > [data-arena-rotor] > [data-game-arena]");
    if (world) observer.observe(world);
    paint();
    return () => {
      observer.disconnect();
      cancelArenaFrame(frame, raf);
    };
  }, [width, height, sceneKey, host, ambient !== undefined, rotate, framed]);

  return (
    <div
      ref={slot}
      data-arena-slot=""
      data-arena-fill={portraitFill && !arenaOn ? "" : undefined}
      data-arena-centred={centre ? "" : undefined}
      data-arena-play-centred={playCentre ? "" : undefined}
      data-scene={scene ? "" : undefined}
      data-arena-rotate={rotate ? "" : undefined}
      data-arena-crop={(crop || cropB) && !rotate ? "" : undefined}
      style={{ "--arena-w": playWorld?.w ?? width, "--arena-h": playWorld?.h ?? height, ...(playWorld ? { "--arena-view-w": width, "--arena-view-h": height } : null), ...((crop || cropB) && !rotate ? { "--arena-crop": crop, "--arena-crop-b": cropB } : null) } as CSSProperties}
    >
      {rotate ? <div data-arena-rotor="">{children}</div> : children}
      {host && scene
        ? createPortal(
            <>
              <canvas ref={canvas} data-arena-scene="" aria-hidden="true" />
              {ambient && !rotate ? <canvas ref={moving} data-arena-ambient="" aria-hidden="true" /> : null}
            </>,
            host,
          )
        : null}
    </div>
  );
}
