/**
 * Cue Ball live's match screen (docs/live/next-live, c-01 to c-21 and c-26): Practice's table, view and cue, against a person. It
 * draws what the phone knows (view.ts, drawn.ts, marks.renderer.ts, hud.ts) and sends the shot; the live server alone plays it.
 * While a player aims the other sees their cue: that is shown and never stored. Everything round the table is every live game's (../kit).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { reportArcadeTick } from "@/lib/arcade/clock";
import { POOL_AIM, POOL_BLACK, POOL_CUE, POOL_INPUT_SHOT, POOL_W, poolPreviewFor, poolShot2, type PoolState } from "@/lib/arcade/pool";
import type { PoolAim } from "@/lib/arcade/pool.renderer";
import { POOL_PRESENT, poolV6Reset } from "@/lib/arcade/poolV6.renderer";
import { preloadSportsSprites } from "@/lib/arcade/sportsSprites";
import { useGameKeys } from "@/lib/desktop";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { cueBallLiveSounds } from "@/lib/fx/gameSounds";
import { poolKey } from "@/lib/gameFrame/stageKeys";
import { usePoolCue, type PoolTip } from "@/puzzles/poolCueStage";
import type { FieldPhone } from "../../field/phone";
import type { LiveScreenProps } from "../../match/screens";
import { LiveStage, pairOf } from "../kit/Stage";
import { onChange, useTable } from "../kit/useTable";
import { CueBallAction } from "./action";
import { CueBallControl, lagOpen } from "./control";
import { CueGlide, cueBallDrawn, cueBallFromAbove } from "./drawn";
import { CUE_BALL_INPUT_PLACE, CUE_BALL_POOL_REV, cueBallBlackOpen, cueBallLiveGame, cueBallMayPlace, cueBallOwns, HAND_NONE, type CueBallLiveState } from "./game";
import { CueBallHud, type CueBallView, type Hud } from "./hud";
import { drawInHand, drawLag, LIVE_INKS } from "./marks.renderer";
import { CueHeader, RailWords, RedEdge } from "./parts";
import { useCueTable } from "./table";
import { cueBallAim, cueBallCamera, cueBallShow, cueBallShown, type CueBallShown } from "./view";
import "./cueball.css";

/** How often the other player is told where this one's cue is, ms. */
const TELL_MS = 100;
/** A finger this near the white in hand picks it up, CSS px. */
const PICK_PX = 34;
const MIN_PULL = 0.04;
/** The other player's cue as it is drawn back, px. */
const pulled = (power: number) => 14 + power * 44;

export default function CueBallLive({ seat, state, puzzle, mySlot, people, head, final, onHelp }: LiveScreenProps) {
  const phone = seat.phone as unknown as FieldPhone<CueBallLiveState>;
  const [me, rival] = useMemo(() => pairOf(people, mySlot), [people, mySlot]);
  const line = useRef(state);
  line.current = state;
  const words = useMemo(() => new CueBallHud(phone, rival.name, gameDisplayName("pool")), [phone, rival.name]);
  const [hud, setHud] = useState<Hud>(() => words.read(state, null, Date.now()));
  const start = useMemo(() => cueBallLiveGame.init((puzzle as { seed?: number }).seed ?? 1, { level: "normal", decider: false }), [puzzle]);

  /** What is drawn now: the match's moment, and the table in it. */
  const view = useRef<CueBallView | null>(null);
  const table = useCueTable(() => cueBallDrawn(start, 0));
  const { pool, arena } = table;
  const aimed = useRef<PoolAim | null>(null);
  const theirs = useRef<CueBallShown | null>(null);

  /* This player's cue: where it points for the shot it was set on, and the white while it is being put down. */
  const aim = useRef<{ shots: number; angle: number; set: boolean } | null>(null);
  const keyPull = useRef(0);
  const [tip, setTip] = useState<PoolTip>({ x: 0, y: 0 });
  const tipNow = useRef(tip);
  tipNow.current = tip;
  const carried = useRef<{ x: number; y: number; dx: number; dy: number; free: boolean } | null>(null);
  /** The turn whose white in hand the player has looked down behind: until then the whole table is shown. */
  const down = useRef(-1);
  const lag = useMemo(() => new CueBallControl(), []);

  const mySeat = () => Math.max(0, phone.seat);
  const mine = () => view.current?.mine ?? false;
  const inHand = () => mine() && view.current!.state.play.table.hand !== HAND_NONE;
  const angleOf = (s: PoolState): number => {
    if (!mine()) return theirs.current?.angle ?? aim.current?.angle ?? -Math.PI / 2;
    if (aim.current?.shots !== s.shots) aim.current = { shots: s.shots, angle: nearest(s), set: false };
    return aim.current.angle;
  };
  /** At the nearest ball this player may hit: the pack, for a break. */
  const nearest = (s: PoolState): number => {
    const { table } = view.current!.state.play;
    const white = s.balls.find((b) => b.id === POOL_CUE)!;
    const may = (id: number) => table.breaking || cueBallOwns(0, id) || (id === POOL_BLACK && cueBallBlackOpen(table, mySeat()));
    const far = (b: { x: number; y: number }) => Math.hypot(b.x - white.x, b.y - white.y);
    const to = s.balls.filter((b) => b.id !== POOL_CUE && !b.down && may(b.id)).sort((a, b) => far(a) - far(b))[0];
    return to ? Math.atan2(to.y - white.y, to.x - white.x) : -Math.PI / 2;
  };
  const play = (payload: PointerPayload | null) => {
    if (payload && mine()) phone.input(payload.k ?? POOL_INPUT_SHOT, [payload.a ?? 0, payload.b ?? 0, payload.c ?? 0, payload.d ?? 0], Date.now());
  };
  const rig = usePoolCue({
    on: true,
    state: () => pool.current,
    ready: () => mine() && !carried.current,
    angle: angleOf,
    setAngle: (s, angle) => {
      if (mine()) aim.current = { shots: s.shots, angle, set: true };
    },
    keyPull,
    tip,
    setTip,
    shoot: (angle, power) => {
      const { x, y } = tipNow.current;
      setTip({ x: 0, y: 0 });
      return { k: POOL_INPUT_SHOT, a: Math.round(Math.cos(angle) * 4096), b: Math.round(Math.sin(angle) * 4096), ...poolShot2(Math.max(1, Math.round(power * 1000)), x, y) };
    },
    // Over the whole table but for this player's own shot, and for that too while the white is theirs to put down.
    above: () => !mine() ? !(view.current?.turn === mySeat() && !view.current.opening && view.current.state.play.moving) : inHand() && down.current !== view.current!.state.play.turns,
    onView: () => {
      if (inHand()) down.current = view.current!.state.play.turns;
    },
  });
  const hand = useRef(rig);
  hand.current = rig;

  useEffect(() => {
    poolV6Reset();
    cueBallFromAbove();
    preloadSportsSprites("pool", ["table"]);
    return () => {
      poolV6Reset();
      POOL_PRESENT.aimFor = null;
    };
  }, []);
  POOL_PRESENT.aimFor = () => aimed.current;


  const { wrap, canvas } = useTable(() => {
    const camera = cueBallCamera(phone);
    const action = new CueBallAction(cueBallLiveSounds());
    const show = onChange(setHud);
    const glide = new CueGlide();
    const tops: [number, number] = [Infinity, Infinity];
    let told = 0;
    let turns = -1;
    return (now, ms) => {
      const v = camera.view(now);
      view.current = v;
      const me = mySeat();
      const at = performance.now();
      const { table: on, turns: turn } = v?.state.play ?? start.play;
      if (v?.mine && turn !== turns) {
        turns = turn;
        keyPull.current = 0;
        carried.current = null;
        hand.current.cancel();
      }
      if (!v?.mine) carried.current = null;
      const over = phone.phase === "done";
      // Their cue, as they show it: theirs for this turn, and only while nothing moves.
      const said = v && !v.opening && v.turn !== me && !v.state.play.moving && !over && phone.startsIn(now) <= 0 ? cueBallShown(phone.shown[1 - me], turn) : null;
      theirs.current = glide.next(said, ms);
      const white = carried.current ?? theirs.current?.white ?? null;
      const s = cueBallDrawn(v?.state ?? start, me, { white: white && { x: white.x, y: white.y }, over });
      // Before anyone is in, the white stands on its spot.
      if (!v) s.balls = s.balls.map((b) => (b.id === POOL_CUE ? { ...b, down: 0 } : b));
      pool.current = s;
      const pull = hand.current.pull();
      const pulling = Boolean(v?.mine) && pull.power > 0.02;
      const hudNow = words.read(line.current, v, now, { pulling, placing: theirs.current?.white != null });
      show(hudNow);
      if (v) action.frame(v.state, me, now, { clock: v.mine ? v.clock : null, end: over ? (phone.done!.result ? (phone.done!.result.winner === null ? null : phone.done!.result.winner === me) : null) : undefined });
      if (v?.mine && s.phase === POOL_AIM) {
        const a = angleOf(s);
        aimed.current = { dx: Math.cos(a), dy: Math.sin(a), power: pull.power, back: pull.back, spinX: tipNow.current.x, spinY: tipNow.current.y, preview: poolPreviewFor(CUE_BALL_POOL_REV, on.level) };
        play(hand.current.tick(s));
        if (now - told >= TELL_MS) {
          told = now;
          seat.line.send(phone.show(cueBallShow({ turns: turn, angle: a, power: pull.power, back: pulled(pull.power), tip: tipNow.current, white: carried.current }), now));
        }
      } else aimed.current = theirs.current && { ...cueBallAim(theirs.current, on.level), back: pulled(theirs.current.power) };
      const lagging = Boolean(v?.opening) && v!.count === 0 && lagOpen(phone.at(Infinity, now)!.opener, me);
      if (lagging) {
        const press = lag.lagTick(at);
        if (press) phone.input(press.k, press.payload, now);
      } else if (lag.pull.power > 0 || v?.opening === false) lag.drop();
      reportArcadeTick(v ? Math.max(0, Math.floor(phone.time(now))) : 0);

      return table.paint(s, aimed.current, at, wrap.current?.getBoundingClientRect(), (ctx) => {
        if (v && v.opening && !over) {
          if (v.state.opener.struck[me] === 0) tops[0] = Infinity;
          drawLag(ctx, v.state, v.theirs, me, tops, lagging ? lag.pull.power : null);
        } else if (v && !v.state.play.moving && on.hand !== HAND_NONE && !over) {
          const w = s.balls.find((b) => b.id === POOL_CUE && !b.down);
          if (w && v.mine && POOL_PRESENT.cam.k(at) > 0.6) drawInHand(ctx, w, LIVE_INKS[0], carried.current?.free ?? true);
          else if (w && theirs.current?.white) drawInHand(ctx, w, LIVE_INKS[1], true);
        }
      });
    };
  }, [phone, words]);

  /* The finger, over the whole area between the header and the rail. */
  const finger = useRef<number | null>(null);
  const second = useRef<number | null>(null);
  const place = (event: { clientX: number; clientY: number }) => {
    const box = arena.current!.getBoundingClientRect();
    const k = POOL_W / box.width;
    return { x: (event.clientX - box.left) * k, y: (event.clientY - box.top) * k, scale: box.width / POOL_W };
  };
  const pick = (x: number, y: number, scale: number): boolean => {
    if (!inHand() || POOL_PRESENT.cam.k(performance.now()) < 0.6) return false;
    const w = pool.current.balls.find((b) => b.id === POOL_CUE)!;
    const at = POOL_PRESENT.toView?.(w.x / 256, w.y / 256) ?? { x: w.x / 256, y: w.y / 256 };
    if (Math.hypot(at.x - x, at.y - y) * scale > PICK_PX) return false;
    const on = POOL_PRESENT.toSim?.(x, y) ?? { x, y };
    carried.current = { x: w.x, y: w.y, dx: w.x - on.x * 256, dy: w.y - on.y * 256, free: true };
    return true;
  };
  const touch = (kind: "down" | "move" | "up", event: React.PointerEvent) => {
    if (!arena.current) return;
    const { x, y, scale } = place(event);
    const at = performance.now();
    const v = view.current;
    if (v?.opening) {
      lag.scale = scale;
      const o = phone.at(Infinity, Date.now())?.opener;
      if (kind === "down" && o && v.count === 0 && lagOpen(o, mySeat())) lag.lagDown(y, at);
      const press = kind === "move" ? lag.lagMove(y, at) : kind === "up" ? lag.lagUp(y, at) : null;
      if (press && o && lagOpen(o, mySeat())) phone.input(press.k, press.payload, Date.now());
      return;
    }
    if (kind === "down" && pick(x, y, scale)) return;
    const held = carried.current;
    if (held) {
      const { table } = v!.state.play;
      const on = POOL_PRESENT.toSim ? POOL_PRESENT.toSim(x, y) : { x, y };
      if (on) {
        held.x = Math.round(on.x * 256 + held.dx);
        held.y = Math.round(on.y * 256 + held.dy);
        held.free = cueBallMayPlace(table.balls, table.hand, held.x, held.y);
      }
      if (kind !== "up") return;
      carried.current = null;
      const was = table.balls[POOL_CUE]!;
      if (held.free && (held.x !== was.x || held.y !== was.y)) {
        phone.input(CUE_BALL_INPUT_PLACE, [held.x, held.y], Date.now());
        // A cue nobody has turned yet points at the nearest ball from here.
        if (aim.current && !aim.current.set) aim.current = null;
      }
      return;
    }
    play(rig.pointer(kind, x, y, at));
  };
  useGameKeys((kind, key, event) => {
    if (key === "v") {
      if (kind === "down") rig.toggleView();
      return true;
    }
    const s = pool.current;
    return poolKey(kind, key, event.shiftKey, {
      angle: () => (mine() && s.phase === POOL_AIM ? angleOf(s) : null),
      setAngle: (angle) => void (aim.current = { shots: s.shots, angle, set: true }),
      pull: keyPull,
      repaint: () => {},
      spin: () => tipNow.current,
      setSpin: setTip,
      shoot: (angle, power) => play({ k: POOL_INPUT_SHOT, a: Math.round(Math.cos(angle) * 4096), b: Math.round(Math.sin(angle) * 4096), ...poolShot2(Math.max(1, Math.round(power * 1000)), tipNow.current.x, tipNow.current.y) }),
      minPull: MIN_PULL,
    });
  });
  useEffect(() => {
    const el = wrap.current;
    const a = arena.current;
    const slot = a?.closest<HTMLElement>("[data-arena-slot]");
    if (!el || !a || !slot) return;
    const fit = () => {
      const [b, s] = [a.getBoundingClientRect(), slot.getBoundingClientRect()];
      const out = (d: number) => `${Math.min(0, Math.round(d))}px`;
      el.style.inset = `${out(s.top - b.top)} ${out(b.right - s.right)} ${out(b.bottom - s.bottom)} ${out(s.left - b.left)}`;
    };
    fit();
    const seen = new ResizeObserver(fit);
    seen.observe(a);
    seen.observe(slot);
    return () => seen.disconnect();
  }, [wrap]);

  return (
    <LiveStage seat={seat} state={state} head={head} final={final} hud={hud} rival={rival} header={<CueHeader hud={hud} me={me} rival={rival} onHelp={onHelp} />} marks={{ "data-cueball-live": hud.mode, "data-turn": hud.turn ?? undefined }}>
      <div ref={rig.root} className="cbl-table">
        <div className="cbl-cloth">
          {table.slot(
          <>
            <div
              ref={wrap}
              className="absolute inset-0"
              style={{ touchAction: "none" }}
              onPointerDown={(event) => {
                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                if (finger.current === null) {
                  finger.current = event.pointerId;
                  return touch("down", event);
                }
                if (second.current !== null || carried.current) return;
                second.current = event.pointerId;
                const { x, y } = place(event);
                rig.second("down", x, y);
              }}
              onPointerMove={(event) => {
                if (event.pointerId === finger.current) return touch("move", event);
                if (event.pointerId !== second.current) return;
                const { x, y } = place(event);
                rig.second("move", x, y);
              }}
              onPointerUp={(event) => {
                if (event.pointerId === second.current) {
                  second.current = null;
                  const { x, y } = place(event);
                  return rig.second("up", x, y);
                }
                if (event.pointerId !== finger.current) return;
                finger.current = null;
                touch("up", event);
              }}
              onPointerCancel={() => {
                finger.current = second.current = null;
                carried.current = null;
                lag.drop();
                rig.cancel();
              }}
            >
              <canvas ref={canvas} role="img" className="puzzle-board block h-full w-full" style={{ background: "transparent" }} aria-label={`${gameDisplayName("pool")} against ${rival.name}`} />
            </div>
            {rig.overlay}
          </>,
          )}
        {hud.mode === "wait" ? <div className="cbl-dark" /> : null}
        {hud.mode === "play" && hud.turn === "me" && hud.hot && hud.shot !== null ? <RedEdge share={hud.shot} /> : null}
        </div>
        <div className="cbl-rail" data-turn={hud.turn ?? undefined}>{rig.footer({ lead: <RailWords foot={hud.foot} rival={rival} />, controls: hud.foot.controls })}</div>
      </div>
    </LiveStage>
  );
}
