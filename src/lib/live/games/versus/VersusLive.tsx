/** The match screen of a live game for two (docs/live/versus/README.md): the kit's stage and header round the game's own table. It draws what the phone knows and sends what the player does; the live server alone says what happened. */
import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { NO_SCROLL_STYLE } from "@/components/puzzles/noScroll";
import { reportArcadeTick } from "@/lib/arcade/clock";
import { useGameKeys } from "@/lib/desktop";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { FieldPhone } from "../../field/phone";
import type { LiveScreenProps } from "../../match/screens";
import { LiveHeader, RingClock } from "../kit/Header";
import { LiveStage, pairOf } from "../kit/Stage";
import { onChange, useTable } from "../kit/useTable";
import { VersusCamera } from "./camera";
import { VersusHud, type VersusHudState } from "./hud";
import { sayScore, type FingerKind, type Look, type VersusInput, type VersusSpec } from "./spec";
import "./versus.css";

/** A player's score, over a line along the header's foot that fills towards the win. */
function Score({ text, who, share }: { text: string; who: string; share: number }) {
  return (
    <>
      <b className="rll-score vs-score" aria-label={`${who} ${text}`}>
        {text}
      </b>
      <i className="vs-fill" aria-hidden="true">
        <i style={{ width: `${Math.max(0, Math.min(100, share * 100))}%` }} />
      </i>
    </>
  );
}

export function versusLive<S extends { tick: number }>(spec: VersusSpec<S>): ComponentType<LiveScreenProps> {
  return function VersusLive({ seat, state, mySlot, people, head, final, onHelp }: LiveScreenProps) {
    const phone = seat.phone as unknown as FieldPhone<S>;
    const [me, rival] = pairOf(people, mySlot);
    const line = useRef(state);
    line.current = state;
    const words = useMemo(() => new VersusHud(phone, spec, rival.name), [phone, rival.name]);
    const table = useMemo(() => spec.table(rival.name, true), [rival.name]);
    const [hud, setHud] = useState<VersusHudState>(() => words.read(state, null, Date.now()));
    const playing = useRef(false);

    const { wrap, canvas } = useTable(() => {
      const camera = new VersusCamera(phone, spec);
      const show = onChange(setHud);
      // Before the match there is only an empty table, and not this round's: it isn't known yet.
      const empty = phone.seat === 1 ? spec.turn(spec.game.init(0, phone.setup)) : spec.game.init(0, phone.setup);
      return (now, _ms, still) => {
        const view = camera.view(now, still);
        const next = words.read(line.current, view, now);
        show(next);
        playing.current = next.mode === "play";
        reportArcadeTick(view ? Math.max(0, Math.floor(view.time)) : 0);
        const look: Look<S> = view ? { ...view, away: next.quiet !== null } : { now: empty, known: empty, sure: empty, time: 0, knownTime: 0, points: [0, 0], waiting: true, over: false, away: false, still, as: "player" };
        table.see(look, performance.now());
        return (ctx, size) => table.draw(ctx, size);
      };
    }, [phone, words, table]);
    useEffect(() => () => table.forget(), [table]);

    const send = (input: VersusInput | null): void => {
      const now = Date.now();
      if (!input || phone.startsIn(now) > 0) return;
      const [k, payload] = input;
      phone.input(k, phone.seat === 1 && spec.turnInput ? spec.turnInput(k, payload) : payload, now);
    };
    const finger = (kind: FingerKind) => (e: React.PointerEvent<HTMLDivElement>) => {
      if (kind === "down") {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      // Nothing is taken up before the start, or while play waits to go on.
      if (!table.finger || (!playing.current && kind !== "cancel")) return;
      const box = e.currentTarget.getBoundingClientRect();
      send(table.finger(kind, e.clientX - box.left, e.clientY - box.top, { width: box.width, height: box.height }, e.timeStamp));
    };
    useGameKeys((kind, key) => {
      const did = table.key?.(kind, key) ?? false;
      if (typeof did !== "boolean") send(did);
      return did !== false;
    }, Boolean(table.key) && hud.mode === "play");

    const score = (i: 0 | 1, who: string) => <Score text={sayScore(spec, hud.points[i])} who={who} share={hud.points[i] / spec.target} />;
    const header = (
      <LiveHeader
        type={spec.type} me={me} rival={rival} points={hud.points} under={[score(0, "You"), score(1, rival.name)]} scores={false}
        clock={<RingClock seconds={hud.seconds} total={spec.seconds} extra={hud.extra} />} waiting={hud.mode === "wait"} quiet={hud.quiet} flash={hud.flash} onHelp={onHelp}
      />
    );
    return (
      <LiveStage seat={seat} state={state} head={head} final={final} hud={hud} rival={rival} header={header} marks={{ "data-versus-live": hud.mode }}>
        <div
          ref={wrap} className="vs-table" style={{ ...NO_SCROLL_STYLE, ["--widest" as string]: spec.widest }}
          onPointerDown={finger("down")} onPointerMove={finger("move")} onPointerUp={finger("up")} onPointerCancel={finger("cancel")}
        >
          <canvas ref={canvas} role="img" aria-label={`${gameDisplayName(spec.type)} against ${rival.name}`} />
        </div>
      </LiveStage>
    );
  };
}
