/**
 * A round played live, in place of the ordinary stage: it takes this player's seat (live/match/seat.browser.ts), gives it to
 * the game's own screen, and gives it up when the round goes. It draws nothing itself, and never submits an answer: the live
 * server says how the match ended.
 */
import { useEffect, useRef, useState, type ComponentType } from "react";
import type { PuzzleData } from "@/lib/duel/types";
import { crowdFieldOf } from "@/lib/live/crowd/round";
import { liveFieldOf } from "@/lib/live/field/round";
import type { MatchLineState } from "@/lib/live/match/line";
import type { LiveEnding, LivePerson } from "@/lib/live/match/people";
import { LIVE_SCREENS, type LiveScreenProps } from "@/lib/live/match/screens";
import { takeLiveSeat, type LiveSeat, type SeatAsk } from "@/lib/live/match/seat.browser";

export interface LiveRoundProps {
  roomId: string;
  round: number;
  puzzle: PuzzleData;
  mySlot: number;
  /** Nothing more comes down this phone's line, and how it ended: with a room's match, once it is stored. */
  onOver(how: LiveEnding, record?: string): void;
  people: readonly LivePerson[];
  head: HTMLElement | null;
  final: boolean;
  onHelp?: () => void;
  /** A check gives its own seat and screens. */
  take?: (ask: SeatAsk) => Promise<LiveSeat | null>;
  screens?: typeof LIVE_SCREENS;
}

export default function LiveRound({ roomId, round, puzzle, mySlot, onOver, people, head, final, onHelp, take = takeLiveSeat, screens = LIVE_SCREENS }: LiveRoundProps) {
  const [seat, setSeat] = useState<LiveSeat | null>(null);
  const [said, setSaid] = useState<{ state: MatchLineState; why: string }>({ state: "connecting", why: "" });
  const [Screen, setScreen] = useState<ComponentType<LiveScreenProps> | null>(null);
  /** How it ended has been said. */
  const told = useRef(false);
  const over = useRef(onOver);
  over.current = (how, record) => {
    told.current = true;
    onOver(how, record);
  };
  // Mounted once a round (the caller's key), so the puzzle is the round's own.
  useEffect(() => {
    let gone = false;
    let mine: LiveSeat | null = null;
    const stamp = liveFieldOf(puzzle) ?? crowdFieldOf(puzzle);
    const load = stamp ? screens[`${stamp.id}@${stamp.rev}`] : undefined;
    // A line opened with no screen would hold the seat for nobody.
    if (!load) return over.current("none");
    const onState = (state: MatchLineState, why: string) => {
      if (gone) return;
      setSaid({ state, why });
      if (state === "refused") over.current("none");
      if (state !== "settled" || !mine) return;
      const { done } = mine.phone;
      const began = mine.kind === "crowd" || mine.phone.settled !== null;
      over.current(done?.kept === "stored" || done?.kept === "held" ? done.kept : began ? "void" : "never", (mine.kind === "crowd" && done?.kept === "stored" && done.record) || undefined);
    };
    void Promise.all([load(), take({ roomId, round, puzzle, onState })]).then(
      ([screen, taken]) => {
        if (gone || !taken) {
          taken?.stop();
          if (!gone) over.current("none");
          return;
        }
        mine = taken;
        setScreen(() => screen.default);
        setSeat(taken);
      },
      () => {
        if (!gone) over.current("none");
      },
    );
    return () => {
      // The room moved on with this line never in a match: there was none here.
      if (!told.current && mine?.kind === "field" && mine.phone.settled === null) over.current("none");
      gone = true;
      mine?.stop();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return seat && Screen ? <Screen seat={seat} state={said.state} why={said.why} puzzle={puzzle} mySlot={mySlot} people={people} head={head} final={final} onHelp={onHelp} /> : null;
}
