/**
 * Puck Rush live's match screen (docs/live/next-live): Practice's own hall against a person, the table full width on every phone.
 * It draws what the phone knows (view.ts, action.ts, picture.renderer.ts; hud.ts) and sends where the thumb is; the live server
 * alone says what happened. Everything round the table is every live game's (../kit).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { NO_SCROLL_STYLE } from "@/components/puzzles/noScroll";
import { useArenaThreeView } from "@/components/puzzles/useArenaThreeView";
import { reportArcadeTick } from "@/lib/arcade/clock";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { PR_U } from "@/lib/arcade/puckrush";
import { PUCKRUSH_LOOK_ART, type PlState } from "@/lib/arcade/puckrushLook.renderer";
import { prArenaScene } from "@/lib/arcade/puckrushScene.renderer";
import { preloadSportsSprites } from "@/lib/arcade/sportsSprites";
import { useGameKeys } from "@/lib/desktop";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { puckRushLiveSounds } from "@/lib/fx/gameSounds";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { threeConditionsHold } from "@/lib/three/gate";
import type { FieldPhone } from "../../field/phone";
import type { LiveScreenProps } from "../../match/screens";
import { Lights, LiveHeader, RingClock } from "../kit/Header";
import { LiveStage, pairOf } from "../kit/Stage";
import { onChange, useTable } from "../kit/useTable";
import { PuckRushAction, restMoment } from "./action";
import { PUCK_RUSH_LIVE_INPUT, puckRushLiveGame, puckRushLiveReach, type PuckRushLiveState } from "./game";
import { PuckRushHud, type Hud } from "./hud";
import { drawPuckHold, drawPuckRushLive, puckRushLiveTouch } from "./picture.renderer";
import "./puckrush.css";
import { PUCK_RUSH_LIVE_TUNING as T } from "./tuning";
import { PuckRushLiveCamera } from "./view";

/** The arrow keys' walk, the sim's units a tick, and the space bar's strike: Practice's. */
const KEY_SPEED = Math.round(0.045 * PR_U);
const KEY_STRIKE = Math.round(T.stickMax * PR_U);
const KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "];
/** A finger that is down says so again this often: a match sent again starts without the inputs still on their way. */
const SAY_AGAIN_MS = 250;
const REACH = puckRushLiveReach(T);
const BLANK = restMoment(puckRushLiveGame.init(1, { level: "normal", decider: false }));

export default function PuckRushLive({ seat, state, mySlot, people, head, final, onHelp }: LiveScreenProps) {
  const phone = seat.phone as unknown as FieldPhone<PuckRushLiveState>;
  const [me, rival] = useMemo(() => pairOf(people, mySlot), [people, mySlot]);
  const line = useRef(state);
  line.current = state;
  const words = useMemo(() => new PuckRushHud(phone, rival.name), [phone, rival.name]);
  const [hud, setHud] = useState<Hud>(() => words.read(state, null, Date.now()));
  const [sounds] = useState(puckRushLiveSounds);
  useEffect(() => {
    preloadSportsSprites("puckrush", PUCKRUSH_LOOK_ART);
    return () => sounds.stop();
  }, [sounds]);

  /** Where the thumb (a mouse, the keys) last asked for the stick, and the finger that holds it. */
  const held = useRef({ a: 0, b: -Math.round(T.stickRest * PR_U) });
  const finger = useRef<number | null>(null);
  const keys = useRef(new Set<string>());
  const saidAt = useRef(0);
  const ask = (c: 0 | 1, now = Date.now()) => {
    saidAt.current = now;
    // Each player's own frame has their end at the bottom, so nothing is turned for the second seat.
    phone.input(PUCK_RUSH_LIVE_INPUT, [held.current.a, held.current.b, c], now);
  };
  useGameKeys((kind, key) => {
    if (!KEYS.includes(key)) return false;
    if (kind === "down") keys.current.add(key);
    else if (keys.current.delete(key) && !keys.current.size) ask(0);
    return true;
  });
  const walk = (ms: number, now: number) => {
    const k = keys.current;
    if (!k.size) return;
    const ticks = (Math.min(100, ms) * TICKS_PER_SECOND) / 1000;
    const x = (k.has("ArrowRight") ? 1 : 0) - (k.has("ArrowLeft") ? 1 : 0);
    const y = k.has(" ") ? KEY_STRIKE : ((k.has("ArrowUp") ? 1 : 0) - (k.has("ArrowDown") ? 1 : 0)) * KEY_SPEED;
    const { a, b } = held.current;
    held.current = { a: Math.max(-REACH.x, Math.min(REACH.x, Math.round(a + x * KEY_SPEED * ticks))), b: Math.max(REACH.low, Math.min(REACH.high, Math.round(b + y * ticks))) };
    ask(1, now);
  };

  const picture = useRef<PlState>(null as unknown as PlState);
  picture.current ??= new PuckRushAction(null).frame(BLANK, 0, { waiting: true });
  const three = useArenaThreeView("puckrush", true, picture);

  const { wrap, canvas } = useTable(() => {
    const camera = new PuckRushLiveCamera(phone);
    const action = new PuckRushAction(sounds);
    const show = onChange(setHud);
    return (now, ms) => {
      walk(ms, now);
      if (finger.current !== null && now - saidAt.current >= SAY_AGAIN_MS) ask(1, now);
      const view = camera.view(now);
      const next = words.read(line.current, view, now);
      show(next);
      const table = action.frame(view ? { ...view, away: next.quiet !== null } : BLANK, now, { hold: next.mode === "over", waiting: view === null });
      picture.current = table;
      reportArcadeTick(view ? Math.max(0, Math.floor(phone.time(now))) : 0);
      const holding = next.mode === "play" && view && view.hold !== null && view.holding ? view.hold : null;
      return (ctx, size) => {
        const hall = three.view.current;
        if (!hall) drawPuckRushLive(ctx, table, size, action);
        else
          try {
            if (!threeConditionsHold()) throw new Error("the 3D view's conditions no longer hold");
            hall.draw(table, size, arcadeCanvasRatio(), now);
            ctx.clearRect(0, 0, size.width, size.height);
            hall.overlay(ctx, table, size);
          } catch {
            three.fallback();
            drawPuckRushLive(ctx, table, size, action);
          }
        if (holding !== null) drawPuckHold(ctx, view!.puck, holding, size);
      };
    };
  }, [phone, words, sounds]);

  const track = (event: React.PointerEvent) => {
    const box = wrap.current?.getBoundingClientRect();
    if (!box || box.width < 1) return;
    const at = puckRushLiveTouch({ width: box.width, height: box.height }, event.clientX - box.left, event.clientY - box.top, event.pointerType === "mouse");
    if (at) held.current = at;
    ask(1);
  };
  const lift = (event: React.PointerEvent) => {
    if (event.pointerId !== finger.current) return;
    finger.current = null;
    if (event.pointerType !== "mouse") ask(0);
  };

  const lights = (won: number) => <Lights won={won} of={T.winGoals} />;
  const header = (
    <LiveHeader
      type="puckrush"
      me={me}
      rival={rival}
      points={hud.points}
      under={[lights(hud.points[0]), lights(hud.points[1])]}
      clock={<RingClock seconds={hud.seconds} total={T.seconds} extra={hud.extra} />}
      waiting={hud.mode === "wait"}
      quiet={hud.quiet}
      flash={hud.flash}
      onHelp={onHelp}
    />
  );
  return (
    <LiveStage seat={seat} state={state} head={head} final={final} hud={hud} rival={rival} header={header} marks={{ "data-puck-live": hud.mode, "data-live-game": "puckrush" }}>
      <ArcadeArenaSlot portraitFill width={390} height={730} scene={prArenaScene}>
        <div
          data-fill-slot=""
          data-game-arena="canvas"
          className="puck-live"
          style={NO_SCROLL_STYLE}
          onPointerDown={(event) => {
            // One thumb holds the stick: a second finger on the glass changes nothing.
            if (finger.current !== null) return;
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            finger.current = event.pointerId;
            track(event);
          }}
          onPointerMove={(event) => {
            if (event.pointerId === finger.current || (event.pointerType === "mouse" && finger.current === null)) track(event);
          }}
          onPointerUp={lift}
          onPointerCancel={lift}
        >
          <div ref={wrap} className="puck-live-table">
            {three.canvas ? <canvas ref={three.canvas} data-three-view="puckrush" aria-hidden="true" data-shown={three.shown ? "" : undefined} /> : null}
            <canvas role="img" ref={canvas} className="puzzle-board" data-three-shown={three.shown ? "" : undefined} aria-label={`${gameDisplayName("puckrush")} against ${rival.name}`} />
          </div>
          {hud.mode === "wait" ? <div className="puck-live-dim" /> : null}
        </div>
      </ArcadeArenaSlot>
    </LiveStage>
  );
}
