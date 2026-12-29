import { useEffect, useRef } from "react";

import { drawTenDropLive, tdLaneMap } from "@/lib/arcade/tenDrop.renderer";
import { drawTenDropFoot, tdIncomingCols as lanes, tdPlanks } from "@/lib/arcade/tenDropLook.renderer";
import { TD_DIGIT, TD_DIV2, TD_DIV3, TD_MINUS, TD_MUL2, tenDropInit, type TenDropState } from "@/lib/arcade/tenDrop";
import { TdClear, TdStrip, TenDropBox } from "@/puzzles/tenDropLook";
import type { Scene, SceneArgs } from "../looks-speed-b-page";

const t = (k: number, v = 0) => (k << 4) | v;
const plus = (v: number) => t(TD_DIGIT, v), minus = (v: number) => t(TD_MINUS, v), x2 = t(TD_MUL2), d2 = t(TD_DIV2), d3 = t(TD_DIV3);
/** Lane, the tile's top as a share of the board from its top at 390 × 844 (sheet px), and the tile. */
const TILES: Record<string, [number, number, number][]> = {
  normal: [[0, 50, plus(6)], [2, 83, plus(9)], [1, 157, x2], [3, 234, d2], [0, 295, plus(3)], [2, 343, plus(1)], [1, 466, minus(5)], [3, 488, plus(8)]],
  easy: [[0, 50, plus(3)], [2, 83, plus(4)], [1, 157, minus(3)], [3, 234, plus(7)], [0, 295, plus(2)], [2, 343, plus(6)], [1, 466, minus(8)], [3, 488, plus(5)]],
  expert: [[0, 50, plus(8)], [2, 83, plus(9)], [1, 157, x2], [3, 234, d2], [0, 295, d3], [2, 343, plus(3)], [1, 466, minus(5)], [3, 488, plus(7)]],
};
const NUMS: Record<string, { total: number; targets: number[]; cleared: number; next: number[] }> = {
  normal: { total: 24, targets: [25, 30, 35, 42, 50, 35, 18, 36, 48, 50], cleared: 4, next: [plus(7), plus(4), x2] },
  easy: { total: 14, targets: [12, 15, 18, 24, 20, 36, 30, 28], cleared: 4, next: [plus(4), minus(6), plus(9)] },
  expert: { total: 186, targets: [150, 180, 220, 310, 375, 216, 390, 400], cleared: 4, next: [d3, plus(6), x2] },
};

function Screen({ level, view, at }: SceneArgs) {
  const node = useRef<HTMLCanvasElement>(null), foot = useRef<HTMLCanvasElement>(null), board = useRef<HTMLDivElement>(null), strip = useRef<HTMLDivElement>(null);
  const n = NUMS[level]!;
  const end = view !== "play";
  const win = view.endsWith("win");
  const targets = end && level === "normal" ? [25, 30, 35, 42, 60, 18, 36, 54, 48, 50] : n.targets;
  const cleared = end ? targets.length - (win ? 0 : 1) : n.cleared;
  const total = end ? targets.at(-1)! - (win ? 0 : 3) : n.total;
  useEffect(() => {
    const base = tenDropInit(1);
    const stages = targets.map(() => ({ lo: 0, hi: 0, speed: 0, gap: 1, digitLo: 1, digitHi: 9, mul2: 0, div2: 0, div3: 0, minus: 0, minusLo: 0, minusHi: 0, needOp: false }));
    const draw = (now: number) => {
      const box = board.current!.getBoundingClientRect();
      const size = { width: box.width, height: box.height };
      const top = strip.current!.getBoundingClientRect().bottom - box.top;
      const under = 16;
      const map = tdLaneMap(size, top);
      const share = (box.height - top + under) / 719;
      // The world y whose drawn tile is centred where the picture's is.
      const worldY = (px: number) => {
        const cy = top + (px + 37) * share;
        const y0 = map.y(0), y1 = map.y(100);
        return Math.round((((cy - map.tileH / 2 - y0) * 100) / (y1 - y0)) * 256);
      };
      const tiles = TILES[level]!.map(([col, px, tile], id) => ({ id, col, y: worldY(px), tile, shakeUntil: 0 }));
      // A seed state whose three next lanes are 2, 3 and 4, as the picture's are.
      let rng = 1;
      const s: TenDropState = { ...base, lv: stages as never, actions: 1, clears: 0, scoreRev: 9, plan: { ...base.plan, targets, queues: [], stream: n.next }, queueIndex: 0, tiles, total, cleared, stage: Math.min(cleared, targets.length - 1), tick: 900, resetTick: -99, recentCols: [], rng };
      while (rng < 4000 && lanes(s).join() !== "1,2,3") s.rng = ++rng;
      const look = { top, foot: under, held: 5, finish: end ? { win, progress: at } : null };
      const ratio = 2;
      const c = node.current!, f = foot.current!;
      c.width = size.width * ratio; c.height = size.height * ratio; f.width = size.width * ratio; f.height = under * ratio;
      drawTenDropLive(c.getContext("2d")!, s, size, ratio, now, true, look);
      drawTenDropFoot(f.getContext("2d")!, s, size, ratio, map, true, look);
    };
    const id = setInterval(() => {
      if (!tdPlanks()) return;
      clearInterval(id);
      void document.fonts.load("900 24px Archivo").then(() => document.fonts.ready).then(() => { draw(performance.now()); document.body.dataset.ready = "1"; });
    }, 50);
  }, []);
  return (
    <>
      <div data-game-column="" data-polish="tendrop" style={{ flex: 1, display: "flex", flexDirection: "column", padding: "0 0 16px", minHeight: 0 }}>
        <TdStrip stripRef={strip} total={total} target={targets[Math.min(cleared, targets.length - 1)]!} nextTarget={targets[cleared + 1] ?? null} cleared={cleared} targets={targets.length} flash="" incoming="" />
        <div data-td-lane="" data-td-look="" style={{ flex: 1, position: "relative", minHeight: 0 }}>
          <div ref={board} className="tdl-board" style={{ position: "absolute", inset: 0 }}><canvas ref={node} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} /></div>
          {end ? null : <TdClear disabled={false} onClear={() => undefined} />}
        </div>
      </div>
      <canvas ref={foot} className="tdl-foot" />
    </>
  );
}

export function tendropScene(args: SceneArgs): Scene {
  return {
    screen: <Screen {...args} />,
    box: <TenDropBox />,
    parts: { win: [["Targets", 150], ["Speed", 7], ["Efficiency", 20]], loss: [["Targets", 117], ["Partial", 0]] },
    line: { win: "All 10 targets matched", loss: "9 targets banked, 3 short" },
  };
}
