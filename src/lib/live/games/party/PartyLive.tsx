/** The match screen of a whole-room game (docs/live/versus/room.md). It draws what the phone knows and sends a player's taps; the live server alone says what happened. */
import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { LostPanel } from "@/components/duel/ConnectionLost";
import { useRichMoments } from "@/components/fx/useMomentEnter";
import { CountdownCharge } from "@/components/moments/CountdownCharge";
import { useLiveCount } from "@/components/moments/useLiveCount";
import { NO_SCROLL_STYLE } from "@/components/puzzles/noScroll";
import { Button } from "@/design/components";
import { reportArcadeTick } from "@/lib/arcade/clock";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { CrowdPhone } from "../../crowd/phone";
import type { LiveScreenProps } from "../../match/screens";
import { Disc } from "../kit/Header";
import { onChange, useTable } from "../kit/useTable";
import { nameAt, PartyFaces, PartyHeader, PartyLine, PartyStrip } from "./Board";
import { PartyHud, type PartyHudState } from "./hud";
import type { PartyState } from "./party";
import type { PartySpec, PartySpot } from "./spec";
import "../kit/live.css";
import "./party.css";

export function partyLive<C>(spec: PartySpec<C>): ComponentType<LiveScreenProps> {
  return function PartyLive({ seat, state, mySlot, people, head, final, onHelp }: LiveScreenProps) {
    const phone = seat.phone as unknown as CrowdPhone<PartyState<C>>;
    const me = mySlot - 1;
    const line = useRef(state);
    line.current = state;
    const who = useRef(people);
    who.current = people;
    const words = useMemo(() => new PartyHud(phone, spec, (s) => nameAt(who.current, s)), [phone]);
    const table = useMemo(() => spec.table(true), []);
    const [hud, setHud] = useState<PartyHudState>(() => words.read(state, null, 0, Date.now()));
    const [spots, setSpots] = useState<readonly PartySpot[]>([]);
    const playing = useRef(false);
    const rich = useRichMoments();
    useLiveCount(hud.mode === "count" && phone.settled?.tick === 0 ? hud.count : 0, final);

    const { wrap, canvas } = useTable(() => {
      const show = onChange(setHud);
      const faces = onChange<readonly PartySpot[]>(setSpots);
      // Before the match there is only an empty table: its deals aren't known yet.
      const empty = spec.game.init(0, { level: "normal", deal: [] });
      return (now, _ms, still) => {
        const s = phone.frames(now).at(-1) ?? null;
        const time = s ? Math.min(Math.max(0, phone.time(now)), s.tick) : 0;
        const next = words.read(line.current, s, time, now);
        show(next);
        playing.current = next.mode === "play";
        reportArcadeTick(Math.floor(time));
        table.see({ now: s ?? empty, time, me: phone.seat, waiting: !s || next.mode === "count", over: phone.phase === "done", still, as: "player" }, performance.now());
        const box = wrap.current;
        faces(s && box ? spec.spots(s, time, { width: Math.round(box.clientWidth), height: Math.round(box.clientHeight) }) : []);
        return (ctx, size) => table.draw(ctx, size);
      };
    }, [phone, words, table]);
    useEffect(() => () => table.forget(), [table]);

    const tap = (e: React.PointerEvent<HTMLDivElement>): void => {
      e.preventDefault();
      const now = Date.now();
      if (!playing.current || phone.startsIn(now) > 0) return;
      const box = e.currentTarget.getBoundingClientRect();
      const input = table.tap(e.clientX - box.left, e.clientY - box.top, { width: Math.round(box.width), height: Math.round(box.height) });
      if (input) phone.input(input[0], input[1], now);
    };
    const { mode, board } = hud;
    const began = board !== null;
    // Nobody is on the table until its first tick: till then the strip has everybody in the room.
    const rows = board?.rows.length ? board.rows : people.map((p) => ({ seat: p.slot - 1, points: 0, place: 1, up: null, out: false, gone: false }));
    return (
      <div className="rll" data-live-stage={mode} data-party-live={mode} data-line={state}>
        {head ? createPortal(<PartyHeader type={spec.type} board={board} people={people} me={me} onHelp={onHelp} />, head) : null}
        <div className="pty-top" data-rows={rows.length > 8 ? 2 : 1}>
          {mode === "wait" ? null : <PartyStrip rows={rows} people={people} me={me} />}
          {board && mode !== "count" ? <PartyLine board={board} /> : null}
        </div>
        <div className="rll-court">
          <div ref={wrap} className="pty-table" style={{ ...NO_SCROLL_STYLE, ["--widest" as string]: spec.widest }} onPointerDown={tap}>
            <canvas ref={canvas} role="img" aria-label={`${gameDisplayName(spec.type)} with the whole room`} />
            <PartyFaces spots={spots} people={people} me={me} />
          </div>
          {mode === "wait" ? (
            <div className="pty-wait" role="status">
              <h2>{hud.missed ? "Not enough players connected" : !hud.seated ? "Connecting you" : hud.enough ? "Starting soon" : "You’re in"}</h2>
              <p>{hud.missed ? "Nobody scores this round." : `${hud.here.length} of ${people.length} are here`}</p>
              <div>
                {people.map((p) => (
                  <Disc key={p.slot} who={p} size={people.length > 8 ? 52 : 64} ink={p.slot === mySlot ? "var(--jz-live-you)" : "var(--jz-live-them)"} dim={!hud.here.includes(p.slot - 1)} />
                ))}
              </div>
            </div>
          ) : null}
          {mode === "count" ? (
            phone.settled?.tick === 0 ? (
              <div className="rll-count" role="status">
                <CountdownCharge secondsLeft={Math.min(3, hud.count)} rich={rich} final={final} />
              </div>
            ) : (
              <div className="rll-count" data-resume="" role="status">
                <b>{hud.count}</b>
                <h2>Carrying on</h2>
                <p>We lost the match for a moment. Everybody picks up where it was.</p>
              </div>
            )
          ) : null}
          {mode === "watch" ? (
            <div className="rll-word" data-tone="plain" role="status">
              <b>You’re watching this one</b>
            </div>
          ) : null}
          {hud.word ? (
            <div className="rll-word" data-tone={hud.word.tone} role="status">
              <b>{hud.word.text}</b>
              {hud.word.small ? <small>{hud.word.small}</small> : null}
            </div>
          ) : null}
        </div>
        {mode === "lost" && began ? <LostPanel note="The match is still going. You keep your points, and you’re back in as soon as the line is." onTry={seat.line.retry} /> : null}
        {mode === "elsewhere" ? (
          <LostPanel label="Another screen" icon="external" title="You’re playing on another screen" note="The match goes on there.">
            <Button variant="gold" size={58} block onClick={seat.line.again}>
              Play here instead
            </Button>
          </LostPanel>
        ) : null}
      </div>
    );
  };
}
