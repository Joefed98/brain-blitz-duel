/**
 * Rally live's match screen (signed Dec 2026: docs/design/mockups-dec-2026/live-match, n-r-1 to n-r-9): Practice's court at its
 * size and place, against a person. It draws what the phone knows (view.ts, court.renderer.ts, hud.ts) and sends the paddle's
 * place; the live server alone says what happened. Everything round the court is every live game's (../kit).
 */
import { useMemo, useRef, useState } from "react";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { NO_SCROLL_STYLE } from "@/components/puzzles/noScroll";
import { reportArcadeTick } from "@/lib/arcade/clock";
import { ARCADE_INPUT_DRAG, TICK_MS } from "@/lib/arcade/engine";
import { rallySides } from "@/lib/arcade/signedSides.renderer";
import { heldHorizontal, useGameKeys } from "@/lib/desktop";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { rallyLiveSounds } from "@/lib/fx/gameSounds";
import type { FieldPhone } from "../../field/phone";
import type { LiveScreenProps } from "../../match/screens";
import { Lights, LiveHeader, RingClock } from "../kit/Header";
import { LiveStage, pairOf } from "../kit/Stage";
import { onChange, useTable } from "../kit/useTable";
import { RallyLiveAction, type CourtMoment } from "./action";
import { drawRallyLiveCourt } from "./court.renderer";
import { RALLY_LIVE_H, RALLY_LIVE_W, type RallyLiveState } from "./game";
import { RallyLiveHud, type Hud } from "./hud";
import { RALLY_LIVE_TUNING } from "./tuning";
import { RallyLiveCamera } from "./view";

/** The arrow keys' slide, px a tick: Practice's. */
const KEY_STEP = 7;
const EMPTY: CourtMoment = { mine: RALLY_LIVE_W / 2, theirs: RALLY_LIVE_W / 2, x: RALLY_LIVE_W / 2, y: RALLY_LIVE_H / 2, resting: true, rest: 1, gone: true, leaving: false, way: 0, returns: [0, 0], ball: 0, points: [0, 0], away: false };

export default function RallyLive({ seat, state, mySlot, people, head, final, onHelp }: LiveScreenProps) {
  const phone = seat.phone as unknown as FieldPhone<RallyLiveState>;
  const [me, rival] = useMemo(() => pairOf(people, mySlot), [people, mySlot]);
  const line = useRef(state);
  line.current = state;
  const words = useMemo(() => new RallyLiveHud(phone, rival.name), [phone, rival.name]);
  const [hud, setHud] = useState<Hud>(() => words.read(state, null, Date.now()));
  const keys = useRef(heldHorizontal());
  useGameKeys((kind, key) => keys.current.key(kind, key));
  /** The paddle's place, as the player last put it. */
  const aim = useRef(RALLY_LIVE_W / 2);

  const { wrap, canvas } = useTable(() => {
    const camera = new RallyLiveCamera(phone);
    const action = new RallyLiveAction(rallyLiveSounds());
    const show = onChange(setHud);
    return (now, ms, still) => {
      const dir = keys.current.dir();
      if (dir !== 0) put(aim.current + (dir * KEY_STEP * Math.min(100, ms)) / TICK_MS, now);
      const view = camera.view(now);
      const next = words.read(line.current, view, now);
      show(next);
      const court = action.frame(view ? { ...view, away: next.quiet !== null } : EMPTY, now, { still, hold: next.mode === "over", waiting: view === null });
      reportArcadeTick(view ? Math.max(0, Math.floor(phone.time(now))) : 0);
      return (ctx, size) => drawRallyLiveCourt(ctx, court, size);
    };
  }, [phone, words]);

  const put = (x: number, now = Date.now()) => {
    const at = Math.max(0, Math.min(RALLY_LIVE_W, Math.round(x)));
    if (at === aim.current) return;
    aim.current = at;
    // The second seat sees the court turned round (game.ts rallyLiveTurn), so its paddle's place is turned back.
    phone.input(ARCADE_INPUT_DRAG, [phone.seat === 1 ? RALLY_LIVE_W - at : at], now);
  };
  const track = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const box = wrap.current?.getBoundingClientRect();
    if (box && box.width >= 1) put(((event.clientX - box.left) / box.width) * RALLY_LIVE_W);
  };

  const lights = (won: number) => <Lights won={won} of={RALLY_LIVE_TUNING.winPoints} />;
  const header = (
    <LiveHeader
      type="rally"
      me={me}
      rival={rival}
      points={hud.points}
      under={[lights(hud.points[0]), lights(hud.points[1])]}
      clock={<RingClock seconds={hud.seconds} total={RALLY_LIVE_TUNING.seconds} extra={hud.extra} />}
      waiting={hud.mode === "wait"}
      quiet={hud.quiet}
      flash={hud.flash}
      onHelp={onHelp}
    />
  );
  return (
    <LiveStage seat={seat} state={state} head={head} final={final} hud={hud} rival={rival} header={header} marks={{ "data-rally-live": hud.mode }}>
      <ArcadeArenaSlot portraitFill width={RALLY_LIVE_W} height={RALLY_LIVE_H} scene={rallySides}>
        <div ref={wrap} data-fill-slot="" data-game-arena="canvas" className="relative min-h-0 w-full flex-1 overflow-hidden rounded-xl" style={NO_SCROLL_STYLE}>
          <canvas
            role="img"
            ref={canvas}
            className="puzzle-board relative block h-full w-full rounded-xl"
            aria-label={`${gameDisplayName("rally")} against ${rival.name}`}
            onPointerDown={(event) => {
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              track(event);
            }}
            onPointerMove={track}
          />
        </div>
      </ArcadeArenaSlot>
    </LiveStage>
  );
}
