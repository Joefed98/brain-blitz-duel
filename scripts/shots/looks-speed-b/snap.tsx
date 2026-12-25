import { SnapBanner, SnapBox, SnapFinish, SnapStrip, SnapTable, snapBoxPair, type SnapHand, type SnapMatchCell } from "@/puzzles/snapLook";
import type { SnapCard, SnapRule } from "@/lib/duel/snap";
import type { Scene, SceneArgs } from "../looks-speed-b-page";

const [RED, GREEN, BLUE, YELLOW] = [0, 1, 2, 3];
const c = (r: number, colour: number): SnapCard => ({ r, c: colour! });
/** What each picture shows: the rule, the two cards, and the strip ("g" caught, "r" missed, "." to come). */
const PLAY: Record<string, { rule: SnapRule; prev: SnapCard; cur: SnapCard; cells: string }> = {
  start: { rule: 0, prev: c(5, BLUE!), cur: c(3, GREEN!), cells: ".".repeat(21) },
  normal: { rule: 1, prev: c(3, RED!), cur: c(8, RED!), cells: "ggggrggg.............".slice(0, 21) },
  easy: { rule: 0, prev: c(7, BLUE!), cur: c(7, RED!), cells: "ggggr........." },
  hard: { rule: 1, prev: c(9, YELLOW!), cur: c(6, YELLOW!), cells: "ggggggggrg..........." },
  expert: { rule: 2, prev: c(8, BLUE!), cur: c(2, GREEN!), cells: "ggggrggggggggggg....." },
};
const CELL: Record<string, SnapMatchCell> = { g: "caught", r: "miss", ".": "next" };
const WIN: SnapHand[] = ([0, 1, 2] as const).map((rule) => ({ rule, caught: Array(7).fill(true) }));
const hand = (rule: SnapRule, s: string): SnapHand => ({ rule, caught: [...s].map((x) => x === "g") });
const LOSS: SnapHand[] = [hand(0, "gggrggg"), hand(1, "rgggrgg"), hand(2, "rgggggr")];

function Screen({ level, view, at }: SceneArgs) {
  const p = PLAY[level]!;
  const end = view !== "play";
  const win = view.endsWith("win");
  const pair = { prev: c(6, GREEN!), cur: c(4, RED!), rule: 2 as SnapRule };
  snapBoxPair.current = pair;
  const boxed = view.startsWith("box");
  const hands = win ? WIN : LOSS;
  const cells = end ? hands.flatMap((h) => h.caught.map((x): SnapMatchCell => (x ? "caught" : "miss"))) : [...p.cells].map((x) => CELL[x]!);
  document.body.dataset.ready = "1";
  return (
    <div data-round-layout="" style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", paddingBottom: 16 }}>
      <div className="snl-stage">
        <div className="snl-play">
          <div className="snl-fit">
            <SnapBanner rule={end ? 2 : p.rule} fresh={false} gone={boxed} />
            <div className="snl-table">
              {end ? <SnapFinish pair={pair} hands={hands} win={win} elapsed={boxed ? 9_000 : at * (win ? 3_800 : 3_600)} held boxed={boxed} /> : <SnapTable prev={p.prev} cur={p.cur} turn={1} feedback={null} />}
            </div>
            <SnapStrip cells={cells} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function snapScene(args: SceneArgs): Scene {
  return {
    screen: <Screen {...args} />,
    box: <SnapBox />,
    parts: { win: [["Matches", 150], ["Reaction", 24], ["Accuracy", 20]], loss: [["Catches", 99], ["False taps", 0]] },
    line: { win: "All 21 matches caught", loss: "16 of 21 matches caught" },
  };
}
