/**
 * A live race on the room's TV, as it is run (docs/live/races.md): the whole field on one board, and the lead or the closest fight
 * on a camera. The TV only watches: its ticket opens no seat, it says nothing but hello, and it looks 0.4 s behind, where what it
 * draws has happened. Until the grid fills, or if the line never opens, the TV's usual screen for the round (`children`) stays.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CardPlayer } from "@/design/identity/card";
import { setCourseGhostSource } from "@/lib/arcade/courseGhosts.renderer";
import { arenaFrame, cancelArenaFrame, setArenaAwake } from "@/lib/battery";
import type { PlayerLook } from "@/lib/duel/playerLook";
import { PLAYER_COLOURS } from "@/lib/duel/playerLook";
import { puzzleLevel } from "@/lib/levels/levels";
import { CrowdPhone } from "@/lib/live/crowd/phone";
import { ownPuzzle } from "@/lib/live/crowd/round";
import { RaceBoard, type RaceBoardView } from "@/lib/live/games/race/board";
import { RaceDrive } from "@/lib/live/games/race/drive";
import { raceTrack, type RaceField } from "@/lib/live/games/race/field";
import { raceGhosts, RACE_GHOSTS } from "@/lib/live/games/race/ghosts";
import type { RaceRacer } from "@/lib/live/games/race/hud";
import { RACE_LOOKS } from "@/lib/live/games/race/looks";
import { raceGameOf, raceSoloFor } from "@/lib/live/games/race/races";
import { openBrowserMatch } from "@/lib/live/match/matchLine.browser";
import type { MatchLine, MatchLineState } from "@/lib/live/match/line";
import { hushForDemo } from "@/lib/sound";
import type { TvView } from "@/lib/tv/tv";
import { Head, Line } from "../versus/Shell";
import type { WatchTicket } from "../versus/TvVersus";
import { Board, Camera } from "./Board";

/** What is drawn is this far behind the players, in ticks: everybody's thumbs are known by then. */
export const TV_BEHIND = 24;
const AGAIN_MS = 1_500;
const NO_TICKET_MS = 5_000;
/** The board is written this often; the page slides what moved between. */
const BOARD_MS = 100;

export interface TvRaceProps {
  view: TvView;
  player: (slot: number, name: string) => CardPlayer;
  looks: Map<number, PlayerLook>;
  watch: (round: number) => Promise<WatchTicket>;
  extra?: ReactNode;
  children: ReactNode;
}
export const racersIn = (view: TvView, looks: TvRaceProps["looks"]): RaceRacer[] =>
  view.players.map((p) => ({ seat: p.slot - 1, name: p.name, ink: PLAYER_COLOURS[looks.get(p.slot)?.colour ?? 0]?.hex ?? PLAYER_COLOURS[0]!.hex })).sort((a, b) => a.seat - b.seat);

export default function TvRace({ view, player, looks, watch, extra, children }: TvRaceProps) {
  const { game: id, rev, puzzle } = view.race!;
  const { round } = view;
  const solo = raceSoloFor(id, rev);
  const [phone, setPhone] = useState<CrowdPhone<RaceField> | null>(null);
  const [line, setLine] = useState<MatchLineState>("connecting");
  const [shown, setShown] = useState<RaceBoardView | null>(null);
  const watchRef = useRef(watch);
  watchRef.current = watch;

  useEffect(() => {
    if (!solo) return;
    let live = true;
    let open: MatchLine | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let held: string | null = null;
    const begin = (): void => {
      const next = new CrowdPhone<RaceField>(raceGameOf(solo));
      open = openBrowserMatch("crowd", {
        phone: next as unknown as CrowdPhone<never>,
        ticket: async () => {
          const got = held ? { ok: true as const, ticket: held } : await watchRef.current(round);
          if (got.ok) held = got.ticket;
          return got.ok ? got : { ...got, over: true };
        },
        onState: (state) => {
          if (!live) return;
          setLine(state);
          if (state === "refused") timer = setTimeout(() => live && begin(), held ? AGAIN_MS : NO_TICKET_MS);
        },
      });
      setPhone(next);
    };
    begin();
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
      open?.stop();
    };
  }, [solo, round]);

  const racers = racersIn(view, looks);
  const key = racers.map((r) => `${r.seat}:${r.name}:${r.ink}`).join("|");
  // The puzzle comes new with every view, and is the same one all round.
  const own = useMemo(() => ownPuzzle(puzzle), [id, rev, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const drive = useMemo(() => {
    const dealt = solo?.deal(own);
    return phone && solo && dealt ? new RaceDrive(phone, raceTrack(solo, { seed: dealt.seed, level: puzzleLevel(own), deal: dealt.deal }), RACE_LOOKS[own.type]!, racers[0]?.seat ?? 0, { behind: TV_BEHIND }) : null;
  }, [phone, solo, own]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!drive || !phone) return;
    const board = new RaceBoard(drive, phone, racers);
    let frame = 0;
    let said = "";
    let at = -Infinity;
    const loop = (time: number) => {
      frame = arenaFrame(loop);
      drive.keepUp(time);
      if (time - at < BOARD_MS) return;
      at = time;
      const next = board.read(Date.now());
      const words = JSON.stringify(next);
      if (words === said) return;
      said = words;
      setShown(next);
    };
    setArenaAwake(true);
    frame = arenaFrame(loop);
    setCourseGhostSource(() => raceGhosts(drive, racers), Math.min(RACE_GHOSTS, racers.length - 1));
    return () => {
      cancelArenaFrame(loop, frame);
      setArenaAwake(false);
      setCourseGhostSource(null);
    };
  }, [drive, phone, key]); // eslint-disable-line react-hooks/exhaustive-deps
  // The phones make their own games' sounds; a second one in the room, half a second late, is only noise.
  useEffect(() => {
    hushForDemo(true);
    return () => hushForDemo(false);
  }, []);

  if (!drive || !phone || !shown || (shown.mode === "wait" && !shown.here.length)) return <>{children}</>;
  const eye = racers.find((r) => r.seat === shown.eye);
  const clock = shown.mode === "wait" ? undefined : `${Math.floor(shown.seconds / 60)}:${String(shown.seconds % 60).padStart(2, "0")}`;
  return (
    <section data-tv-moment="race" data-tv-race={id} data-mode={shown.mode} className="tvv tvr" aria-label={`${view.game?.name}: ${shown.line}`}>
      <Head view={view} {...(clock ? { clock } : {})} last={shown.last} live lost={line === "lost"} extra={extra} />
      <Camera drive={drive} puzzle={own} name={shown.mode === "wait" ? "On the line" : `${eye?.name ?? ""}`} ink={eye?.ink ?? ""} />
      {shown.mode === "count" ? <b className="tvr-count">{shown.count}</b> : null}
      <Board rows={shown.rows.map((r) => ({ ...r, player: player(r.seat + 1, r.name) }))} last={shown.last} eye={shown.mode === "wait" ? -1 : shown.eye} />
      <Line>{shown.line}</Line>
    </section>
  );
}
