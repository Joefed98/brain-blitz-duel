/**
 * The Storm live's match screen (docs/live/games/storm.md): Practice's arena and drag at their size and place, against a person in
 * the same storm. It draws what the phone knows (view.ts, arena.renderer.ts, hud.ts) and sends where the spark is to go; the
 * live server alone says what happened. Everything round the arena is every live game's (../kit).
 */
import { useMemo, useRef, useState } from "react";
import { StormFoot } from "@/components/joulz/StormFoot";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { NO_SCROLL_STYLE } from "@/components/puzzles/noScroll";
import { reportArcadeTick } from "@/lib/arcade/clock";
import { TICK_MS } from "@/lib/arcade/engine";
import { stormClampTarget, STORM_H, STORM_INPUT_TARGET, STORM_W } from "@/lib/arcade/storm";
import { stormScene } from "@/lib/arcade/storm.renderer";
import { useGameKeys } from "@/lib/desktop";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { stormLiveSounds } from "@/lib/fx/gameSounds";
import type { FieldPhone } from "../../field/phone";
import type { LiveScreenProps } from "../../match/screens";
import { Disc, Lights, LiveHeader, RingClock } from "../kit/Header";
import { LiveStage, pairOf } from "../kit/Stage";
import { onChange, useTable } from "../kit/useTable";
import { StormLiveAction } from "./action";
import { drawStormLiveArena } from "./arena.renderer";
import { seatIn, stormLiveGame, type StormLiveState } from "./game";
import { StormLiveHud, type Hud, type SeatHud } from "./hud";
import { StormDrag } from "./drag";
import { StormLiveCamera } from "./view";
import "./storm.css";

/** The arrow keys' slide, px a tick: Practice's. */
const KEY_STEP = 7;
/** The arena before there is a match. */
const EMPTY = stormLiveGame.init(1, { level: "normal", decider: false });
const SECONDS = stormLiveGame.runTicks / 60;

/** Under a name: the hits left in this storm, or how long until that player is back. */
const Hits = ({ side }: { side: SeatHud }) => (
  <span data-storm-hits="">{side.out === null ? <Lights won={side.lives} of={2} /> : <span className="rll-out">{side.out ? `Out, ${side.out} s` : "Out"}</span>}</span>
);

export default function StormLive({ seat, state, mySlot, people, head, final, onHelp }: LiveScreenProps) {
  const phone = seat.phone as unknown as FieldPhone<StormLiveState>;
  const [me, rival] = useMemo(() => pairOf(people, mySlot), [people, mySlot]);
  const line = useRef(state);
  line.current = state;
  const words = useMemo(() => new StormLiveHud(phone, rival.name), [phone, rival.name]);
  const [hud, setHud] = useState<Hud>(() => words.read(state, null, Date.now()));
  const held = useRef(new Set<string>());
  useGameKeys((kind, key) => {
    if (!/^Arrow(Left|Right|Up|Down)$/.test(key)) return false;
    if (kind === "down") held.current.add(key);
    else held.current.delete(key);
    return true;
  });
  const drag = useRef(new StormDrag());
  const sent = useRef("");

  const put = (to: { x: number; y: number } | null, now = Date.now()) => {
    if (!to) return;
    const at = stormClampTarget(to.x, to.y);
    const key = `${at.x},${at.y}`;
    if (key === sent.current) return;
    sent.current = key;
    phone.input(STORM_INPUT_TARGET, [at.x, at.y], now);
  };

  const { wrap, canvas } = useTable(() => {
    const camera = new StormLiveCamera(phone);
    const action = new StormLiveAction(stormLiveSounds());
    const show = onChange(setHud);
    let wasIn = true;
    return (now, ms, still) => {
      const view = camera.view(now);
      if (view) {
        // Back in with the next storm, the spark stands at the start place, and the drag goes on from there.
        const is = seatIn(view.mine);
        if (is && !wasIn) {
          drag.current.start({ x: view.mine.run.tx, y: view.mine.run.ty });
          sent.current = "";
        }
        wasIn = is;
        const way = (plus: string, minus: string) => (held.current.has(plus) ? 1 : 0) - (held.current.has(minus) ? 1 : 0);
        const [dx, dy] = [way("ArrowRight", "ArrowLeft"), way("ArrowDown", "ArrowUp")];
        if (is && (dx || dy)) {
          const by = (KEY_STEP * Math.min(100, ms)) / TICK_MS;
          put(drag.current.nudge(dx * by, dy * by), now);
        }
      }
      const next = words.read(line.current, view, now);
      show(next);
      const frame = action.frame(view ?? { mine: EMPTY.seats[0], theirs: EMPTY.seats[1], tick: 0 }, now, { still, running: view !== null && next.mode === "play", rival: rival.name });
      reportArcadeTick(view ? Math.max(0, view.tick) : 0);
      return (ctx, size) => drawStormLiveArena(ctx, view ? frame : { ...frame, other: null }, size);
    };
  }, [phone, words, rival.name]);

  const at = (event: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } | null => {
    const box = wrap.current?.getBoundingClientRect();
    return box && box.width >= 1 ? { x: ((event.clientX - box.left) / box.width) * STORM_W, y: ((event.clientY - box.top) / box.height) * STORM_H } : null;
  };
  const header = (
    <LiveHeader
      type="storm"
      me={me}
      rival={rival}
      points={hud.points}
      // Three figures leave a long name less room: the face gives it some.
      faces={[hud.points[0] > 99 ? <Disc key="me" who={me} size={28} ink="var(--jz-live-you)" /> : null, hud.points[1] > 99 ? <Disc key="them" who={rival} size={28} ink="var(--jz-live-them)" /> : null]}
      under={[<Hits key="me" side={hud.sides[0]} />, <Hits key="them" side={hud.sides[1]} />]}
      clock={<RingClock seconds={hud.seconds} total={SECONDS} extra={0} />}
      waiting={hud.mode === "wait"}
      quiet={hud.quiet}
      flash={hud.flash}
      onHelp={onHelp}
    />
  );
  return (
    <LiveStage seat={seat} state={state} head={head} final={final} hud={hud} rival={rival} header={header} marks={{ "data-storm-live": hud.mode, "data-watching": hud.watching ? "" : undefined }}>
      <ArcadeArenaSlot width={STORM_W} height={STORM_H} scene={stormScene}>
        <div ref={wrap} data-fill-slot="" data-game-arena="canvas" className="relative min-h-0 w-full flex-1 overflow-hidden" style={NO_SCROLL_STYLE}>
          <canvas
            role="img"
            ref={canvas}
            className="puzzle-board relative block h-full w-full"
            aria-label={`${gameDisplayName("storm")} against ${rival.name}: drag anywhere to move your spark`}
            onPointerDown={(event) => {
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              const p = at(event);
              if (p) drag.current.down(p);
            }}
            onPointerMove={(event) => {
              const p = at(event);
              if (p) put(drag.current.move(p));
            }}
            onPointerUp={() => drag.current.up()}
            onPointerCancel={() => drag.current.up()}
          />
          <StormFoot />
        </div>
      </ArcadeArenaSlot>
    </LiveStage>
  );
}
