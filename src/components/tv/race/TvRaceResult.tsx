/** How a live race ended, on the room's TV: everybody's time and points, and the finish again, all from the stored record. */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { setCourseGhostSource } from "@/lib/arcade/courseGhosts.renderer";
import { TICK_MS, TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { arenaFrame, cancelArenaFrame, setArenaAwake } from "@/lib/battery";
import { ownPuzzle } from "@/lib/live/crowd/round";
import { raceEnd } from "@/lib/live/games/race/board";
import { RaceDrive } from "@/lib/live/games/race/drive";
import { raceGhosts, RACE_GHOSTS } from "@/lib/live/games/race/ghosts";
import { nth, raceTime } from "@/lib/live/games/race/hud";
import { RACE_LOOKS } from "@/lib/live/games/race/looks";
import { raceTapeOf } from "@/lib/live/games/race/tape";
import { hushForDemo } from "@/lib/sound";
import type { ReplayRound } from "@/lib/replay/replay.server";
import { Head, Line } from "../versus/Shell";
import { Board, Camera } from "./Board";
import { racersIn, type TvRaceProps } from "./TvRace";

/** The stored race takes a moment to come; past this the usual scores are shown, ms. */
const WAIT_MS = 1_500;
/** The finish is shown from this long before the winner's, to this long after it, or after the third if that is near. */
const BEFORE = 6 * TICKS_PER_SECOND;
const AFTER = 2 * TICKS_PER_SECOND;
const THIRD_WITHIN = 5 * TICKS_PER_SECOND;

export default function TvRaceResult({ view, player, looks, loadReplay, extra, soundOn = false, children }: Omit<TvRaceProps, "watch"> & { loadReplay: (round: number) => Promise<ReplayRound | null>; soundOn?: boolean; children: ReactNode }) {
  const { puzzle } = view.race!;
  const { round } = view;
  const [got, setGot] = useState<ReplayRound | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    const late = setTimeout(() => live && setGot((was) => was ?? null), WAIT_MS);
    void loadReplay(round).then((data) => live && setGot((was) => (was === undefined ? data : was))).catch(() => live && setGot(null));
    return () => {
      live = false;
      clearTimeout(late);
    };
  }, [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const own = useMemo(() => ownPuzzle(puzzle), [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const racers = racersIn(view, looks);
  const made = useMemo(() => {
    const record = got?.winner?.answer;
    if (!record) return null;
    try {
      const kept: Parameters<RaceDrive["write"]>[0][] = [];
      const tape = raceTapeOf(puzzle, record, (s) => void (s.tick % 2 === 0 && kept.push(s)));
      if (!tape) return null;
      const { lanes } = tape.settled;
      const ran = lanes.flatMap((lane, seat) => (lane ? [{ seat, lane, place: tape.places[seat]! }] : [])).sort((a, b) => a.place - b.place || a.seat - b.seat);
      const { go } = tape.track.solo;
      const at = (ms: number) => go + Math.round((ms * TICKS_PER_SECOND) / 1000);
      const [one, two, three] = ran;
      if (!one) return null;
      const line = one.lane.home ? at(one.lane.home) : tape.end;
      const third = three?.lane.home && at(three.lane.home) - line < THIRD_WITHIN ? at(three.lane.home) : line;
      // From behind the fight, where both can be seen.
      const eye = two?.lane.home && at(two.lane.home) - line < 2 * TICKS_PER_SECOND ? two.seat : one.seat;
      const drive = new RaceDrive(tape, tape.track, RACE_LOOKS[own.type]!, eye, { exact: true });
      for (const s of kept) drive.write(s);
      const [from, to] = [Math.max(0, line - BEFORE), Math.min(tape.end, third + AFTER)];
      tape.at = from;
      const homes = ran.map((r) => r.lane.home).filter(Boolean);
      const close = new Set(homes.map((ms) => raceTime(ms))).size < homes.length;
      const rows = ran.map(({ seat, lane, place }) => {
        const share = lane.home ? 1 : Math.max(0, Math.min(0.99, tape.track.course.far(tape.track.full(lane.run)) / tape.track.course.length));
        return { seat, place, at: share, home: lane.home, away: false, tail: !lane.home ? `${Math.floor(share * 100)}%` : lane.home === one.lane.home ? raceTime(lane.home, close) : `+${raceTime(lane.home - one.lane.home, close)}` };
      });
      return { tape, drive, from, to, rows, eye };
    } catch {
      return null;
    }
  }, [got]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!made) return;
    const { tape, drive, from, to } = made;
    let frame = 0;
    let last = performance.now();
    let rest = 0;
    const loop = (time: number) => {
      frame = arenaFrame(loop);
      const dt = Math.min(100, Math.max(0, time - last));
      last = time;
      // Over and over, with a breath at the line.
      if (tape.at >= to) {
        rest += dt;
        if (rest > 2_500) [tape.at, rest] = [from, 0];
      } else tape.at = Math.min(to, tape.at + dt / TICK_MS);
      drive.keepUp(time);
    };
    setArenaAwake(true);
    frame = arenaFrame(loop);
    setCourseGhostSource(() => raceGhosts(drive, racers), Math.min(RACE_GHOSTS, racers.length - 1));
    return () => {
      cancelArenaFrame(loop, frame);
      setArenaAwake(false);
      setCourseGhostSource(null);
    };
  }, [made]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (soundOn) return;
    hushForDemo(true);
    return () => hushForDemo(false);
  }, [soundOn]);

  if (got === undefined) return <section data-tv-moment="round" className="tvv" />;
  if (!made) return <>{children}</>;
  const who = (seat: number) => racers.find((r) => r.seat === seat) ?? { seat, name: "Player", ink: "" };
  const rows = made.rows.map((r) => ({ ...r, name: who(r.seat).name, ink: who(r.seat).ink, player: player(r.seat + 1, who(r.seat).name), points: view.roundScores?.find((s) => s.slot === r.seat + 1)?.score }));
  const eye = rows.find((r) => r.seat === made.eye)!;
  return (
    <section data-tv-moment="round" data-tv-race-result={view.race!.game} className="tvv tvr" aria-label={`${view.game?.name}: ${raceEnd(rows)}`}>
      <Head view={view} live={false} lost={false} extra={extra} />
      <Camera drive={made.drive} puzzle={own} name={`${eye.name}, ${nth(eye.place)}`} ink={eye.ink} />
      <Board rows={rows} />
      <Line>{raceEnd(rows)}</Line>
    </section>
  );
}
