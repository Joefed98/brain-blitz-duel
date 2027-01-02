/** The Divide live's picture before a round: its own board, both sides out on a wire. */
import { CardStill } from "@/components/puzzles/CardStill";
import { DivideEye } from "./DivideBoard";
import { drawDivideLive } from "./board.renderer";
import { DIVIDE_LIVE_COLS, DIVIDE_LIVE_H, DIVIDE_LIVE_INPUT, DIVIDE_LIVE_W, divideLiveGame, divideLiveTurnDir, type DivideLiveState } from "./game";

/** Each side's turns, as both would swipe them from their own end. */
const TURNS: readonly (readonly (readonly [number, number])[])[] = [
  [[1, 1], [64, 2], [122, 3], [190, 4], [218, 1], [290, 4], [350, 3]],
  [[1, 1], [80, 4], [140, 3], [215, 2], [260, 1], [345, 2]],
];
let shown: DivideLiveState | null = null;
function state(): DivideLiveState {
  if (shown) return shown;
  let s = divideLiveGame.init(5, { level: "normal", decider: false });
  for (let t = 1; t <= 375; t++) {
    const inputs = TURNS.map((list, seat) => {
      const a = list.find(([at]) => at === t)?.[1];
      return a ? { t, k: DIVIDE_LIVE_INPUT, a: seat ? divideLiveTurnDir(a) : a, b: 0, c: 0, d: 0 } : null;
    });
    s = divideLiveGame.step(s, inputs);
  }
  return (shown = s);
}

export default function Still() {
  return (
    <CardStill
      width={DIVIDE_LIVE_W}
      height={DIVIDE_LIVE_H}
      shownW={210}
      caption="You claim from the bottom, they claim from the top."
      draw={(ctx, size) => {
        const s = state();
        const look = { now: s, known: s, time: s.tick, knownTime: s.tick, points: s.points, waiting: false, over: false, away: false, still: true, replay: true };
        drawDivideLive(ctx, new DivideEye(null, "Them").see(look, 0), size);
      }}
    />
  );
}
