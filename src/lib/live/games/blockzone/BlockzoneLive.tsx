/**
 * Live Blockzone's match screen (Trade: docs/live/attack; the December pictures n-b-1 to n-b-12): Practice's well at its size and
 * place, against a person whose whole well is in small in the header. It draws what the phone knows (tradeView.ts, wells.renderer.ts,
 * ../kit/attackLook.renderer.ts) and sends Blockzone's own presses; the live server alone says what each player is sent.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { NO_SCROLL_STYLE } from "@/components/puzzles/noScroll";
import { BF_VIEW, blockfallScene } from "@/lib/arcade/blockfall.renderer";
import { blockzoneLayout } from "@/lib/arcade/blockzoneNeon.renderer";
import { reportArcadeTick } from "@/lib/arcade/clock";
import { useGameKeys } from "@/lib/desktop";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { attackSounds, blockfallSounds } from "@/lib/fx/gameSounds";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import type { FieldPhone } from "../../field/phone";
import type { LiveScreenProps } from "../../match/screens";
import { ATTACK_INKS, attackFlies, attackShake, drawAttackFlights } from "../kit/attackLook.renderer";
import { AttackWatch } from "../kit/attackWatch";
import { AttackWord, type WordBox } from "../kit/AttackWord";
import { LiveHeader } from "../kit/Header";
import { LiveStage, pairOf } from "../kit/Stage";
import { onChange, useTable } from "../kit/useTable";
import { BlockzoneHands } from "./hands";
import type { BlockzoneTradeState, TradeSeat } from "./trade";
import { TradeHud, type TradeHudRead } from "./tradeHud";
import { TradeCamera } from "./tradeView";
import { clearSpots, drawSmallWell, drawWell, gateOf, SMALL_WELL } from "./wells.renderer";
import "./blockzoneLive.css";

const HEAD = 52;
export const clockOf = (s: number): string => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Where the words go: the gap between the turn-back mark and the next pieces, or under them on a short screen. */
function wordBox(width: number, height: number): WordBox {
  const L = blockzoneLayout(width, height);
  const right = L.x + L.s * 10;
  if (L.top) return { left: L.back.x + 15 * L.u, width: right - 176 * L.u - L.back.x - 15 * L.u, top: 1, height: L.y - 2, tight: false };
  return { left: right + 4, width: width - right - 6, top: L.y + 190 * L.u, height: L.s * 20 - 300 * L.u, tight: true };
}

export default function BlockzoneLive({ seat, state, mySlot, people, head, final, onHelp }: LiveScreenProps) {
  const phone = seat.phone as unknown as FieldPhone<BlockzoneTradeState>;
  const [me, rival] = useMemo(() => pairOf(people, mySlot), [people, mySlot]);
  const line = useRef(state);
  line.current = state;
  const words = useMemo(() => new TradeHud(phone, rival.name), [phone, rival.name]);
  const [hud, setHud] = useState<TradeHudRead>(() => words.read(state, null, [], Date.now()));
  const [box, setBox] = useState<WordBox | null>(null);
  const air = useRef<HTMLCanvasElement | null>(null);
  const small = [useRef<HTMLCanvasElement | null>(null), useRef<HTMLCanvasElement | null>(null)] as const;
  const well = useMemo(() => blockfallSounds(), []);
  useEffect(() => () => well.stop(), [well]);
  const hands = useMemo(() => new BlockzoneHands((p) => phone.phase === "playing" && phone.input(p.k, [p.a], Date.now())), [phone]);
  useGameKeys((kind, key, event) => hands.key(key, kind === "down", event.repeat));

  const { wrap, canvas } = useTable(() => {
    const camera = new TradeCamera(phone);
    const sounds = attackSounds();
    const mine = new AttackWatch(sounds);
    const show = onChange(setHud);
    const place = onChange(setBox);
    let fullAt = { me: false, them: false };
    let drawnSmall = "";
    return (now, _ms, still) => {
      const view = camera.view(now);
      const moments = view ? mine.frame(view.mine.lane, now) : [];
      const next = words.read(line.current, view, moments, now);
      show(next);
      reportArcadeTick(view ? Math.floor(view.tick) : 0);
      const running = next.mode === "play";
      if (view) {
        hands.tick(view.mine.well);
        well.frame({ ...view.mine.well, pts: 0, ended: view.mine.well.ended === 2 ? 2 : 0 }, running);
        const full = { me: view.mine.well.ended === 2, them: view.theirs.well.ended === 2 };
        if (full.them && !fullAt.them) sounds.out();
        fullAt = full;
      }
      const seats: readonly (TradeSeat | null)[] = view ? [view.mine, view.theirs] : [null, null];
      const key = seats.map((s) => s && `${s.well.pieces}.${s.well.piece.x}.${s.well.piece.y}.${s.well.piece.turn}.${s.lane.landed}.${s.lane.waiting.length}.${s.lane.answered}.${s.well.lines}.${s.well.chain?.phase}.${s.well.ended}`).join("|") + next.quiet;
      if (key !== drawnSmall && small.every((ref) => ref.current)) {
        drawnSmall = key;
        small.forEach((ref, i) => {
          const node = ref.current!;
          const ctx = node.getContext("2d");
          const ratio = Math.max(2, arcadeCanvasRatio());
          const [w, h] = [Math.round(SMALL_WELL.w * ratio), Math.round(SMALL_WELL.h * ratio)];
          if (node.width !== w) Object.assign(node, { width: w, height: h });
          ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
          if (ctx) drawSmallWell(ctx, seats[i]!, i ? ATTACK_INKS.them : ATTACK_INKS.you, i ? ATTACK_INKS.you : ATTACK_INKS.them, i === 1 && next.quiet !== null);
        });
      }
      return (ctx, size) => {
        place(wordBox(size.width, size.height));
        const L = (hands.layout = blockzoneLayout(size.width, size.height));
        words.tight = !L.top;
        const shake = attackShake(moments, now, still);
        ctx.save();
        ctx.translate(0, shake);
        drawWell(ctx, view?.mine ?? EMPTY(phone), size.width, size.height, { moments, now, tick: view?.tick ?? 0, still, dim: next.full === "me" || next.full === "both" || !view });
        ctx.restore();
        fly(now, still, size, () => {
          const node = air.current!;
          const ctx2 = node.getContext("2d")!;
          const gate = gateOf(L);
          const at = small[1].current?.getBoundingClientRect();
          const own = node.getBoundingClientRect();
          const target = at ? { x: at.x - own.x + at.width / 2, y: at.y - own.y + at.height / 2 } : { x: size.width * 0.62, y: 26 };
          const spots = view ? clearSpots(L, view.mine.well).map((p) => ({ x: p.x, y: p.y + HEAD })) : [];
          drawAttackFlights(ctx2, { ...gate, foot: gate.foot + HEAD }, moments, now, { from: spots, rival: target, big: L.s });
        }, attackFlies(moments, now));
      };
    };
  }, [phone, words, well, hands]);

  /** The layer over the whole screen: only drawn while something crosses it, and wiped once after. */
  const flying = useRef(false);
  function fly(_now: number, still: boolean, size: { width: number; height: number }, draw: () => void, on: boolean): void {
    const node = air.current;
    const ctx = node?.getContext("2d");
    const any = on && !still;
    if (!node || !ctx || (!any && !flying.current)) return;
    const ratio = arcadeCanvasRatio();
    const [w, h] = [Math.round(size.width * ratio), Math.round((size.height + HEAD) * ratio)];
    if (node.width !== w || node.height !== h) Object.assign(node, { width: w, height: h });
    node.style.width = `${size.width}px`;
    node.style.height = `${size.height + HEAD}px`;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, size.width, size.height + HEAD);
    flying.current = any;
    if (any) draw();
  }

  const at = (event: React.PointerEvent): [number, number, number] => {
    const r = canvas.current!.getBoundingClientRect();
    return [event.clientX - r.left, event.clientY - r.top, event.timeStamp];
  };
  const finger = useRef<number | null>(null);
  const last = hud.extra > 0 || hud.seconds <= 10;
  const sum = (n: number) => <b className="bzl-sum">{n}</b>;
  const header = (
    <LiveHeader
      type="blockfall"
      me={me}
      rival={rival}
      points={hud.points}
      scores={false}
      under={[sum(hud.points[0]), sum(hud.points[1])]}
      middle={112}
      clock={
        <div className="bzl-mid">
          <canvas ref={small[0]} role="img" aria-label="Your stack" />
          <b role="timer" data-last={last ? "" : undefined} aria-label={hud.extra > 0 ? `${hud.extra} seconds of extra time` : `${hud.seconds} seconds left`}>
            {hud.extra > 0 ? `+${hud.extra}` : clockOf(hud.seconds)}
          </b>
          <canvas ref={small[1]} role="img" aria-label={`${rival.name}’s well`} />
        </div>
      }
      waiting={hud.mode === "wait"}
      quiet={hud.quiet}
      flash={hud.flash}
      onHelp={onHelp}
    />
  );
  const full = hud.full === "both" ? "Both wells are full" : hud.full === "me" ? "Your well is full" : hud.full === "them" ? `${rival.name}’s well is full` : null;
  return (
    <LiveStage seat={seat} state={state} head={head} final={final} hud={{ ...hud, word: null }} rival={rival} header={header} marks={{ "data-blockzone-live": hud.mode }}>
      <ArcadeArenaSlot portraitFill width={BF_VIEW.width} height={BF_VIEW.height} scene={blockfallScene}>
        <div ref={wrap} data-fill-slot="" data-game-arena="canvas" className="bzl-court relative min-h-0 w-full flex-1 overflow-hidden" style={NO_SCROLL_STYLE}>
          <canvas
            role="img"
            ref={canvas}
            className="puzzle-board relative block h-full w-full"
            aria-label={`${gameDisplayName("blockfall")} against ${rival.name}: drag to move, tap to turn, drag down to fall faster, flick down to drop, tap the violet box to hold a piece`}
            onPointerDown={(event) => {
              if (finger.current !== null) return;
              event.preventDefault();
              finger.current = event.pointerId;
              event.currentTarget.setPointerCapture(event.pointerId);
              hands.down(...at(event));
            }}
            onPointerMove={(event) => finger.current === event.pointerId && hands.move(...at(event))}
            onPointerUp={(event) => {
              if (finger.current !== event.pointerId) return;
              finger.current = null;
              hands.up(...at(event));
            }}
            onPointerCancel={(event) => {
              if (finger.current !== event.pointerId) return;
              finger.current = null;
              hands.cancel();
            }}
          />
        </div>
      </ArcadeArenaSlot>
      <canvas ref={air} className="bzl-air" aria-hidden="true" />
      <AttackWord word={hud.mode === "play" ? hud.word : null} box={box} />
      {full && hud.mode !== "lost" && hud.mode !== "elsewhere" ? (
        <div className="bzl-full" role="status" data-well-full={hud.full ?? undefined}>
          <b>{full}</b>
        </div>
      ) : null}
    </LiveStage>
  );
}

/** Before there is a match: an empty well, unlit. */
let empty: TradeSeat | null = null;
const EMPTY = (phone: FieldPhone<BlockzoneTradeState>): TradeSeat => (empty ??= phone.game.init(1, { level: "normal", decider: false }).seats[0]);
