/** A live race once it is run: its result, and the whole of it again from anybody's seat. All from the stored record (tape.ts). */
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Dots } from "@/components/duel/Dots";
import { GameMenu } from "@/components/duel/GameMenu";
import { GameStage } from "@/components/duel/GameParts";
import { LiveDriveContext } from "@/components/puzzles/liveDrive";
import { Button, Icon } from "@/design/components";
import { FitName } from "@/design/identity/NameFit";
import { setCourseGhostSource } from "@/lib/arcade/courseGhosts.renderer";
import { TICK_MS, TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { arenaFrame, cancelArenaFrame, setArenaAwake } from "@/lib/battery";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { PuzzleData } from "@/lib/duel/types";
import { arcadeReducedLevel } from "@/lib/fx/lowEnd";
import { ownPuzzle } from "../../crowd/round";
import type { LiveReplayProps, LiveResultProps } from "../../match/screens";
import { Disc } from "../rally/Header";
import { RaceDrive } from "./drive";
import { raceGhosts, RACE_GHOSTS, RACE_GHOSTS_SLOW } from "./ghosts";
import { Line } from "./Header";
import { nth, photoWords, raceGap, raceTime } from "./hud";
import { RACE_LOOKS } from "./looks";
import { racersOf, type RacePerson } from "./people";

import { RACE_MARKS } from "./solo";
import { raceTapeOf, type RaceTape } from "./tape";
import "../rally/rally-live.css";
import "./race.css";

export interface RaceRow extends RacePerson {
  place: number;
  /** ms, 0 for one who never got home; then how far they got, per cent. */
  home: number;
  share: number;
  splits: readonly number[];
}

/** Everybody who ran, first to last; level, in seat order. */
export function raceRows(tape: RaceTape, racers: readonly RacePerson[]): RaceRow[] {
  const { track, settled, places } = tape;
  return racers
    .flatMap((r) => {
      const lane = settled.lanes[r.seat];
      if (!lane) return [];
      const share = lane.home ? 100 : Math.max(0, Math.min(99, Math.floor((track.course.far(track.full(lane.run)) * 100) / track.course.length)));
      return [{ ...r, place: places[r.seat]!, home: lane.home, share, splits: lane.splits }];
    })
    .sort((a, b) => a.place - b.place || a.seat - b.seat);
}

export function Result({ puzzle, mine, record, ending, people, scores = {}, mySlot, label, secondsLeft, next, onReplay }: LiveResultProps) {
  const tape = useMemo(() => raceTapeOf(puzzle, record), [record]); // eslint-disable-line react-hooks/exhaustive-deps
  const racers = useMemo(() => racersOf(people), [people]);
  const rows = tape ? raceRows(tape, racers) : [];
  const me = mySlot - 1;
  const top = (
    <div className="rll-top">
      <span>{label}</span>
      <span className="game-frame-right">
        <GameMenu type={puzzle.type} />
      </span>
    </div>
  );
  const on = (
    <p className="rll-next" role="timer">
      {secondsLeft > 0 ? `${next} in ${secondsLeft} s` : next}
    </p>
  );
  const own = rows.find((r) => r.seat === me);
  // Its own run is known before everybody's is.
  const { crowd, race } = (mine?.extra ?? {}) as { crowd?: { place: number; seats: number }; race?: { home: number } };
  if (!tape && record !== null && crowd)
    return (
      <div className="rll-page rcl-page" data-race-result="coming">
        {top}
        <FitName text={crowd.place === 1 ? "You win!" : `${nth(crowd.place)} of ${crowd.seats}`} className="rll-title" />
        <p className="rll-why">{race?.home ? `Home in ${raceTime(race.home)} s` : "Not home this time"}</p>
        <p className="rcl-fetch">
          Getting the race <Dots />
        </p>
        {on}
      </div>
    );
  if (!tape || !rows.length) {
    const [title, body] =
      ending === "held" ? ["We’re checking this one", "Nobody scores this round for now. Your totals stay as they were."]
      : ending === "never" ? ["Nobody else made it", "Nobody scores this round. Your totals stay as they were."]
      : ending === "void" ? ["Everybody dropped out", "Nobody scores this round. Your totals stay as they were."]
      : crowd ? [`${nth(crowd.place)} of ${crowd.seats}`, race?.home ? `Home in ${raceTime(race.home)} s` : "Not home this time"]
      : mine === null && ending === "stored" ? ["You weren’t in this race", "It was too far on when you came. You’re in the next round."]
      : ["No result this time", "Nobody scores this round. Your totals stay as they were."];
    return (
      <div className="rll-page rcl-page" data-race-result={ending ?? "none"}>
        {top}
        <div className="rll-none">
          <h1 className="rll-title">{title}</h1>
          <p className="rll-why">{body}</p>
        </div>
        {on}
      </div>
    );
  }
  const best = rows[0]!;
  const close = new Set(rows.filter((r) => r.home).map((r) => raceTime(r.home))).size < rows.filter((r) => r.home).length;
  const beside = own?.home ? rows.filter((r) => r.home && r !== own).sort((a, b) => Math.abs(a.home - own.home) - Math.abs(b.home - own.home))[0] : undefined;
  const photo = own && beside ? photoWords(own.home, beside.home, beside.name) : null;
  const shared = own ? rows.filter((r) => r.place === own.place).length > 1 : false;
  return (
    <div className="rll-page rcl-page" data-race-result="played" data-won={own?.place === 1 ? "yes" : undefined} data-many={rows.length > 8 ? "" : undefined}>
      {top}
      <FitName text={!own ? `${best.name} wins` : own.place === 1 ? (shared ? "You share the win" : "You win!") : `${shared ? "Level " : ""}${nth(own.place)} of ${rows.length}`} className="rll-title" />
      <p className="rll-why">{photo ?? (own?.home ? `Home in ${raceTime(own.home)} s` : own ? `${own.share}% of the way` : `Home in ${raceTime(best.home)} s`)}</p>
      <ol className="rcl-table">
        {rows.map((r) => (
          <li key={r.seat} data-me={r.seat === me ? "" : undefined} data-place={r.place <= 3 ? r.place : undefined}>
            <b>{r.place}</b>
            <Disc who={r.who} size={rows.length > 8 ? 20 : 30} ink={r.ink} />
            <FitName text={r.seat === me ? "You" : r.name} className="rcl-name" />
            <span>{!r.home ? `${r.share}%` : r === best || !best.home ? raceTime(r.home, close) : r.home === best.home ? "Level" : `+${raceTime(r.home - best.home, close)}`}</span>
            <em data-round-points={r.who.slot}>{scores[r.who.slot] ?? ""}</em>
          </li>
        ))}
      </ol>
      {own && rows.length <= 8 ? <Splits own={own} rows={rows} /> : null}
      <div className="rll-acts">
        <Button block size={52} variant="secondary" onClick={onReplay}>
          <Icon name="rematch" size={22} />
          Watch the race again
        </Button>
        {on}
      </div>
    </div>
  );
}

const MARKS = ["¼", "½", "¾", "Line"];
/** This player's time at each mark, and how far off the quickest through it. */
function Splits({ own, rows }: { own: RaceRow; rows: readonly RaceRow[] }) {
  const at = (r: RaceRow, k: number) => (k < RACE_MARKS.length ? r.splits[k] : r.home || undefined);
  return (
    <div className="rcl-splits">
      <h3>Your splits</h3>
      <dl>
        {MARKS.map((name, k) => {
          const mine = at(own, k);
          const quickest = Math.min(...rows.flatMap((r) => at(r, k) ?? []));
          return (
            <div key={name} data-first={mine !== undefined && mine <= quickest ? "" : undefined}>
              <dt>{name}</dt>
              <dd>{mine === undefined ? "–" : raceTime(mine)}</dd>
              <dd>{mine === undefined ? "" : mine <= quickest ? "First" : `+${raceGap(mine - quickest)}`}</dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

export function Replay({ puzzle, record, people, mySlot, onClose }: LiveReplayProps) {
  const racers = useMemo(() => racersOf(people), [people]);
  const own = useMemo(() => ownPuzzle(puzzle), [puzzle]);
  const made = useMemo(() => {
    let drive: RaceDrive | null = null;
    const moments: Parameters<RaceDrive["write"]>[0][] = [];
    const tape = raceTapeOf(puzzle, record, (s) => void (s.tick % 2 === 0 && moments.push(s)));
    if (!tape) return null;
    const first = tape.settled.lanes[mySlot - 1] ? mySlot - 1 : tape.places.indexOf(1);
    drive = new RaceDrive(tape, tape.track, RACE_LOOKS[own.type]!, first, { exact: true });
    for (const s of moments) drive.write(s);
    return { tape, drive, rows: raceRows(tape, racers) };
  }, [puzzle, record]); // eslint-disable-line react-hooks/exhaustive-deps
  const [playing, setPlaying] = useState(true);
  const [half, setHalf] = useState(false);
  const [eye, setEye] = useState(made?.drive.seat ?? 0);
  const [look, setLook] = useState({ tick: 0, places: [] as number[], dots: [] as Parameters<typeof Line>[0]["dots"][number][] });
  const now = useRef({ playing, half });
  now.current = { playing, half };
  const began = useRef(Date.now()).current;
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [onClose]);
  useEffect(() => {
    if (!made) return;
    const { tape, drive } = made;
    let frame = 0;
    let last = performance.now();
    const loop = (time: number) => {
      frame = arenaFrame(loop);
      const { playing: on, half: slow } = now.current;
      if (on) {
        tape.at = Math.min(tape.end, tape.at + (Math.min(100, Math.max(0, time - last)) / TICK_MS) * (slow ? 0.5 : 1));
        if (tape.at >= tape.end) setPlaying(false);
      }
      last = time;
      drive.keepUp(time);
      const { field } = drive;
      if (field) setLook((was) => (was.tick === field.tick ? was : { tick: field.tick, places: field.tick > 60 ? drive.places() : [], dots: field.lanes.flatMap((lane, seat) => (lane ? [{ seat, ink: racers.find((r) => r.seat === seat)?.ink ?? "", at: Math.round(drive.share(seat) * 1000) / 1000, home: lane.home > 0, gone: lane.here === 0 && !lane.home }] : [])) }));
    };
    setArenaAwake(true);
    frame = arenaFrame(loop);
    setCourseGhostSource(() => raceGhosts(drive, racers, arcadeReducedLevel() ? RACE_GHOSTS_SLOW : RACE_GHOSTS), Math.min(RACE_GHOSTS, racers.length - 1));
    return () => {
      cancelArenaFrame(loop, frame);
      setArenaAwake(false);
      setCourseGhostSource(null);
    };
  }, [made, racers]);
  if (!made || typeof document === "undefined") return null;
  const { tape, drive, rows } = made;
  const go = (to: number) => void (tape.at = Math.max(0, Math.min(tape.end, to)));
  const turn = (way: 1 | -1) => {
    const i = rows.findIndex((r) => r.seat === eye);
    const to = rows[(i + way + rows.length) % rows.length]!.seat;
    drive.seat = to;
    setEye(to);
  };
  const seen = rows.find((r) => r.seat === eye)!;
  const clock = (ticks: number) => (ticks / TICKS_PER_SECOND).toFixed(1);
  return createPortal(
    <div className="rll-replay" role="dialog" aria-modal="true" aria-label={`${gameDisplayName(puzzle.type)} race again`} data-race-replay={playing ? "playing" : "paused"} data-tick={look.tick} data-eye={eye}>
      <div className="rll-replay-head">
        <button type="button" className="rll-back press" aria-label="Close replay" onClick={onClose}>
          <Icon name="back" size={24} />
        </button>
        <h1>
          {gameDisplayName(puzzle.type)}
          <small>{seen.home ? `${eye === mySlot - 1 ? "You" : seen.name}, ${nth(seen.place)} in ${raceTime(seen.home)} s` : `${eye === mySlot - 1 ? "You" : seen.name}, ${nth(seen.place)}`}</small>
        </h1>
      </div>
      <div className="rcl rcl-again">
        <div className="rcl-stage">
          <LiveDriveContext.Provider value={drive}>
            <Suspense fallback={null}>
              <GameStage key={eye} puzzle={own} phaseStartedAt={began} now={began} locked onSubmit={() => {}} />
            </Suspense>
          </LiveDriveContext.Provider>
        </div>
      </div>
      <div className="rll-dock">
        <p className="rll-moment">
          {look.places[eye] ? `${nth(look.places[eye]!)} of ${rows.length}` : "On the line"}
          <span>
            {clock(look.tick)} / {clock(tape.end)} s
          </span>
        </p>
        <div className="rll-scrub rcl-scrub">
          <Line dots={look.dots} me={eye} />
          <input type="range" min={0} max={tape.end} value={look.tick} aria-label="Place in the race" onChange={(e) => go(Number(e.currentTarget.value))} />
        </div>
        <div className="rll-keyrow">
          <button type="button" className="press" aria-pressed={half} onClick={() => setHalf(!half)}>
            ½ speed
          </button>
          <button type="button" className="press" aria-label="Five seconds back" onClick={() => go(tape.at - 5 * TICKS_PER_SECOND)}>
            <Icon name="back" size={22} />
          </button>
          <button
            type="button"
            className="press rll-play"
            aria-label={playing ? "Pause" : "Play"}
            onClick={() => {
              if (!playing && tape.at >= tape.end) go(0);
              setPlaying(!playing);
            }}
          >
            {playing ? (
              <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="currentColor">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            ) : (
              <Icon name="play-on" size={24} />
            )}
          </button>
          <button type="button" className="press" aria-label="Five seconds on" onClick={() => go(tape.at + 5 * TICKS_PER_SECOND)}>
            <Icon name="chevron-right" size={24} />
          </button>
          <button type="button" className="press" onClick={() => turn(1)}>
            Next racer
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
