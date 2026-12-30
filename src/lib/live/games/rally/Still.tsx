/** Rally live's picture before a round: its own court, a few seconds into a rally. */
import { CardStill } from "@/components/puzzles/CardStill";
import { RallyLiveAction } from "./action";
import { drawRallyLiveCourt } from "./court.renderer";
import { RALLY_LIVE_H, RALLY_LIVE_W } from "./game";

export default function Still() {
  return (
    <CardStill
      width={RALLY_LIVE_W}
      height={RALLY_LIVE_H}
      shownW={210}
      caption="Your paddle is at the bottom, theirs at the top."
      draw={(ctx, size) => {
        const action = new RallyLiveAction(null);
        const at = (t: number) => ({ mine: 168, theirs: 262, x: 200 + t * 3, y: 700 - t * 14, resting: false, rest: 0, gone: false, leaving: true, way: 1, returns: [1, 1] as const, ball: 0, points: [2, 1] as const, away: false });
        let court = action.frame(at(0), 0);
        for (let t = 1; t <= 24; t++) court = action.frame(at(t), t * 17);
        drawRallyLiveCourt(ctx, { ...court, kick: { x: 0, y: 0 } }, size);
      }}
    />
  );
}
