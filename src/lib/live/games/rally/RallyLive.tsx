/**
 * Rally live's match screen (signed Dec 2026: docs/design/mockups-dec-2026/live-match, n-r-1 to n-r-9): Practice's court at its
 * size and place, against a person. It draws what the phone knows (view.ts, court.renderer.ts, hud.ts) and sends the paddle's
 * place; the live server alone says what happened.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CountdownCharge } from "@/components/moments/CountdownCharge";
import { useLiveCount } from "@/components/moments/useLiveCount";
import { LostPanel } from "@/components/duel/ConnectionLost";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { useArcadeFrameTiming } from "@/components/puzzles/useArcadeFrameTiming";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";
import { useRichMoments } from "@/components/fx/useMomentEnter";
import { Button, Icon } from "@/design/components";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { ARCADE_INPUT_DRAG, TICK_MS } from "@/lib/arcade/engine";
import { rallySides } from "@/lib/arcade/signedSides.renderer";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { heldHorizontal, useGameKeys } from "@/lib/desktop";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { rallyLiveSounds } from "@/lib/fx/gameSounds";
import { arcadeCanvasRatio, arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { FieldPhone } from "../../field/phone";
import { FIELD_WAIT_MS } from "../../field/protocol";
import type { LiveScreenProps } from "../../match/screens";
import { RallyLiveAction, type CourtMoment } from "./action";
import { drawRallyLiveCourt } from "./court.renderer";
import { RALLY_LIVE_H, RALLY_LIVE_W, type RallyLiveState } from "./game";
import { Disc, RallyHeader, Ring } from "./Header";
import { RallyLiveHud, type Hud } from "./hud";
import { RallyLiveCamera } from "./view";
import "./rally-live.css";

/** The arrow keys' slide, px a tick: Practice's. */
const KEY_STEP = 7;
const EMPTY: CourtMoment = { mine: RALLY_LIVE_W / 2, theirs: RALLY_LIVE_W / 2, x: RALLY_LIVE_W / 2, y: RALLY_LIVE_H / 2, resting: true, rest: 1, gone: true, leaving: false, way: 0, returns: [0, 0], ball: 0, points: [0, 0], away: false };

export default function RallyLive({ seat, state, mySlot, people, head, final, onHelp, ranked }: LiveScreenProps) {
  const phone = seat.phone as unknown as FieldPhone<RallyLiveState>;
  const { me, rival } = useMemo(() => {
    const mine = people.find((p) => p.slot === mySlot) ?? people[0]!;
    return { me: mine, rival: people.find((p) => p !== mine) ?? mine };
  }, [people, mySlot]);
  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const timing = useArcadeFrameTiming(canvas);
  const line = useRef(state);
  line.current = state;
  const words = useMemo(() => new RallyLiveHud(phone, rival.name), [phone, rival.name]);
  const [hud, setHud] = useState<Hud>(() => words.read(state, null, Date.now()));
  const keys = useRef(heldHorizontal());
  useGameKeys((kind, key) => keys.current.key(kind, key));
  /** The paddle's place, as the player last put it. */
  const aim = useRef(RALLY_LIVE_W / 2);
  useNoTouchScroll(wrap);

  useEffect(() => {
    const camera = new RallyLiveCamera(phone);
    const action = new RallyLiveAction(rallyLiveSounds());
    let frame = 0;
    let last = Date.now();
    let shown = "";
    resetArcadeClock();
    const loop = (time: number) => {
      timing.begin(time);
      frame = arenaFrame(loop);
      const now = Date.now();
      const dir = keys.current.dir();
      if (dir !== 0) put(aim.current + (dir * KEY_STEP * Math.min(100, now - last)) / TICK_MS, now);
      last = now;
      const view = camera.view(now);
      const next = words.read(line.current, view, now);
      const key = JSON.stringify(next);
      if (key !== shown) {
        shown = key;
        setHud(next);
      }
      const still = reducedMotion() || arcadeReducedEffects();
      const court = action.frame(view ? { ...view, away: next.quiet !== null } : EMPTY, now, { still, hold: next.mode === "over", waiting: view === null });
      reportArcadeTick(view ? Math.max(0, Math.floor(phone.time(now))) : 0);
      timing.draw();
      const size = sized(canvas.current, wrap.current);
      const ctx = canvas.current?.getContext("2d");
      if (size && ctx) drawRallyLiveCourt(ctx, court, size);
      timing.rendered();
      timing.end();
    };
    frame = arenaFrame(loop);
    return () => cancelArenaFrame(loop, frame);
  }, [phone, words]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const { mode } = hud;
  const waiting = mode === "wait";
  const rich = useRichMoments();
  useLiveCount(mode === "count" ? hud.count : 0, final);
  const header = <RallyHeader me={me} rival={rival} points={hud.points} seconds={hud.seconds} extra={hud.extra} waiting={waiting} quiet={hud.quiet} flash={hud.flash} onHelp={onHelp} />;
  return (
    <div className="rll" data-rally-live={mode} data-line={state}>
      {head ? createPortal(header, head) : null}
      <div className="rll-court">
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
        {waiting ? (
          <>
            <div className="rll-seat" data-side="them" data-counting={hud.waitLeft !== null ? "" : undefined} role="status">
              {hud.waitLeft === null ? (
                <Disc who={rival} size={84} ink="var(--jz-live-them)" dim />
              ) : (
                <Ring size={102} width={5} share={(hud.waitLeft * 1000) / FIELD_WAIT_MS} ink="var(--jz-live-them)">
                  <Disc who={rival} size={84} ink="var(--jz-white)" />
                </Ring>
              )}
              <h2>{hud.missed ? `${rival.name} didn’t connect` : hud.waitLeft === null ? `${rival.name} is connecting` : `${rival.name} has ${hud.waitLeft} ${hud.waitLeft === 1 ? "second" : "seconds"}`}</h2>
              {hud.waitLeft === null ? null : <p>{ranked ? "If they don’t make it, this game is yours." : "If they don’t make it, nobody scores this round."}</p>}
            </div>
            <div className="rll-seat" data-side="me">
              <h2>{hud.seated ? "You’re in" : "Connecting you"}</h2>
            </div>
          </>
        ) : null}
        {mode === "count" ? (
          <div className="rll-count" role="status">
            <CountdownCharge secondsLeft={Math.min(3, hud.count)} rich={rich} final={final} />
          </div>
        ) : null}
        {mode === "resume" ? (
          <div className="rll-count" data-resume="" role="status">
            <b>{hud.count}</b>
            <h2>Carrying on</h2>
            <p>We lost the match for a moment. Both of you pick up where it was.</p>
          </div>
        ) : null}
        {hud.word ? (
          <div className="rll-word" data-tone={hud.word.tone} role="status">
            <b>
              {hud.word.icon ? <Icon name={hud.word.icon} size={20} /> : null}
              {hud.word.text}
            </b>
            {hud.word.small ? <small>{hud.word.small}</small> : null}
          </div>
        ) : null}
      </div>
      {mode === "lost" ? <LostPanel note={hud.lostLeft > 0 ? `The match is still going. You have ${hud.lostLeft} ${hud.lostLeft === 1 ? "second" : "seconds"} to get back.` : "Your ten seconds are up. We’ll show how it ended when you’re back."} onTry={seat.line.retry} /> : null}
      {mode === "elsewhere" ? (
        <LostPanel label="Another screen" icon="external" title="You’re playing on another screen" note="The match goes on there.">
          <Button variant="gold" size={58} block onClick={seat.line.again}>
            Play here instead
          </Button>
        </LostPanel>
      ) : null}
    </div>
  );
}

/** The canvas at its box's size and the phone's ratio, ready to draw in CSS px. */
export function sized(node: HTMLCanvasElement | null, wrap: HTMLElement | null): { width: number; height: number } | null {
  const box = wrap?.getBoundingClientRect();
  const ctx = node?.getContext("2d");
  if (!node || !ctx || !box || box.width < 1 || box.height < 1) return null;
  const ratio = arcadeCanvasRatio();
  const [width, height] = [Math.round(box.width), Math.round(box.height)];
  const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
  if (node.width !== w || node.height !== h) {
    node.width = w;
    node.height = h;
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { width, height };
}
