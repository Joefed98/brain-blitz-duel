/** Puck Rush live's picture before a round: its own table, a shot on its way. */
import { CardStill } from "@/components/puzzles/CardStill";
import { PUCKRUSH_LOOK_ART } from "@/lib/arcade/puckrushLook.renderer";
import { PR_U } from "@/lib/arcade/puckrush";
import { PuckRushAction } from "./action";
import { PUCK_RUSH_LIVE_PLAY, puckRushLiveGame } from "./game";
import { drawPuckRushLive } from "./picture.renderer";

const ART = { game: "puckrush", names: PUCKRUSH_LOOK_ART };

export default function Still() {
  return (
    <CardStill
      width={390}
      height={730}
      shownW={210}
      art={ART}
      caption="Your stick is at the bottom, theirs at the top."
      draw={(ctx, size) => {
        const action = new PuckRushAction(null);
        const blank = puckRushLiveGame.init(1, { level: "normal", decider: false });
        const at = (t: number) => {
          const puck = { x: 0.42 - t * 0.022, y: -0.55 + t * 0.03 };
          return { mine: { x: 0.45, y: -0.9 }, theirs: { x: -0.1, y: 1.2 }, puck, move: { x: 0, y: 0 }, state: { ...blank, phase: PUCK_RUSH_LIVE_PLAY, tick: t, x: puck.x * PR_U, y: puck.y * PR_U, vx: -0.022 * PR_U, vy: 0.03 * PR_U }, points: [2, 1] as const, away: false };
        };
        for (let t = 0; t <= 24; t++) drawPuckRushLive(ctx, action.frame(at(t), t * 17), size, action);
      }}
    />
  );
}
