/** The table under Cue Ball live's match and its replay: Practice's 3D view, or its flat table where there is none, and a layer over it in the table's own px. */
import { useMemo, useRef, type ReactNode } from "react";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { NO_SCROLL_STYLE } from "@/components/puzzles/noScroll";
import { useArenaThreeView } from "@/components/puzzles/useArenaThreeView";
import { POOL_H, POOL_W, type PoolState } from "@/lib/arcade/pool";
import { drawPool, poolSceneFor, type PoolAim } from "@/lib/arcade/pool.renderer";
import { notePoolFrame, POOL_PRESENT } from "@/lib/arcade/poolV6.renderer";
import { canvasRatio } from "@/lib/battery";
import { useGameLookRef } from "@/lib/skins/equipped";
import { threeConditionsHold } from "@/lib/three/gate";
import { CUE_BALL_POOL_REV } from "./game";

export function useCueTable(first: () => PoolState) {
  const pool = useRef<PoolState>(null as unknown as PoolState);
  pool.current ??= first();
  const arena = useRef<HTMLDivElement | null>(null);
  const [look, lookRef] = useGameLookRef("pool");
  const scene = useMemo(() => poolSceneFor(look, CUE_BALL_POOL_REV), [look]);
  const three = useArenaThreeView<PoolState>("pool", true, pool);
  const now = useRef(three);
  now.current = three;

  /** Draws `s` and gives back the painter of the layer over it. `host`: the box that layer's canvas fills. */
  const paint = (s: PoolState, aim: PoolAim | null, at: number, host: DOMRect | undefined, over?: (ctx: CanvasRenderingContext2D) => void) => {
    pool.current = s;
    POOL_PRESENT.aim = aim;
    const box = arena.current?.getBoundingClientRect();
    const view = now.current.view.current;
    let flat = true;
    if (view && box && box.width > 1) {
      try {
        if (threeConditionsHold()) {
          view.setLook?.(lookRef.current);
          view.draw(s, { width: box.width, height: box.height }, canvasRatio(), at);
          flat = false;
        } else now.current.fallback();
      } catch {
        now.current.fallback();
      }
    }
    return (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => {
      ctx.clearRect(0, 0, size.width, size.height);
      if (!box || !host || box.width < 1) return;
      ctx.save();
      ctx.translate(box.left - host.left, box.top - host.top);
      ctx.scale(box.width / POOL_W, box.width / POOL_W);
      if (flat) {
        notePoolFrame(s, at);
        drawPool(ctx, s, aim, false, lookRef.current);
        POOL_PRESENT.painted?.(s, at);
      }
      over?.(ctx);
      ctx.restore();
    };
  };

  /** The table's place on the screen. `children` lie over it, in its box. */
  const slot = (children?: ReactNode) => (
    <ArcadeArenaSlot width={POOL_W} height={POOL_H} scene={scene}>
      <div ref={arena} data-play-area="" data-game-arena="canvas" className="relative" style={{ ...NO_SCROLL_STYLE, overflow: "visible" }}>
        {three.canvas ? <canvas ref={three.canvas} data-three-view="pool" aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ opacity: three.shown ? 1 : 0 }} /> : null}
        {children}
      </div>
    </ArcadeArenaSlot>
  );
  return { pool, arena, paint, slot };
}
