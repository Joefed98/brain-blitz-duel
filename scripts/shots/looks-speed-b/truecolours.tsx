import { useLayoutEffect, useRef, useState } from "react";

import { TcBox, TcFinish, TcTable, tcView, type TcMark } from "@/puzzles/trueColoursLook";
import type { TrueColoursItem } from "@/lib/duel/trueColours";
import type { Scene, SceneArgs } from "../looks-speed-b-page";

const it = (o: number, c: number, more: Partial<TrueColoursItem> = {}): TrueColoursItem => ({ o, c, ...more });
const FINAL = [it(1, 2), it(0, 0, { word: true }), it(5, 5)];
const PLAY: Record<string, { n: number; lit: number; bar: number; card: TrueColoursItem[] }> = {
  easy: { n: 5, lit: 4, bar: 0.88, card: [it(2, 0), it(3, 3)] },
  normal: { n: 5, lit: 9, bar: 0.6, card: [it(4, 1), it(0, 0)] },
  hard: { n: 6, lit: 12, bar: 0.5, card: [it(5, 3), it(2, 0, { flip: true }), it(4, 1)] },
  expert: { n: 7, lit: 14, bar: 0.38, card: FINAL },
};
const marks = (lit: (i: number) => boolean) => Array.from({ length: 20 }, (_, i): TcMark => (lit(i) ? "right" : ""));
/** The finish picture's ring, clockwise from the top left. */
const RING = [5, 4, 1, 2, 0, 3, 6, 0, 4, 2, 1, 5, 2, 0, 6, 2, 4, 3, 0, 1];

function Screen({ level, view, at }: SceneArgs) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    setSize({ w: box.current!.clientWidth, h: box.current!.clientHeight });
    document.body.dataset.ready = "1";
  }, []);
  const p = PLAY[level]!;
  const win = view.endsWith("win");
  const v = size ? tcView(size.w, size.h) : null;
  return (
    <div data-round-layout="" style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <div className="tcl-stage">
        <div ref={box} className="tcl-play">
          {!v ? null : view === "play" ? (
            <TcTable v={v} label="" play={{ n: p.n, marks: marks((i) => i < p.lit), card: p.card, face: 1, bar: p.bar, line: null, tones: {} }} />
          ) : (
            <TcFinish v={v} p={view.startsWith("box") ? 1 : at} end={{ win, n: 7, marks: marks((i) => win || ![6, 11, 19].includes(i)), answers: RING, card: FINAL, answer: 5 }} />
          )}
        </div>
      </div>
    </div>
  );
}

export function truecoloursScene(args: SceneArgs): Scene {
  return {
    screen: <Screen {...args} />,
    box: <TcBox />,
    parts: { win: [["Deck", 150], ["Reaction", 4], ["Accuracy", 20]], loss: [["Correct", 123], ["Wrong grabs", 0]] },
    line: { win: "20 of 20 colours found", loss: "17 correct, 3 expired" },
  };
}
