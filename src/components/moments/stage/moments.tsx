/**
 * The room's moments as the room page draws them (stage/scenes/): each takes the room's own facts and its phase's start,
 * and nothing here keeps time or moves the room on.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

import type { CardPlayer } from "@/design/identity/card";
import { trackClientEvent } from "@/lib/analytics/clientEvents";
import { CATEGORY_NAMES } from "@/components/duel/GameFrame";
import { puzzleDef } from "@/lib/duel/catalogue";
import { serverNow } from "@/lib/duel/clock";
import { HAND_MS, HAND_SHORT_MS, START_AGAIN_MS, START_MS, type LeadChange } from "@/lib/duel/momentTimings";
import { PLAYER_COLOURS, type PlayerLooks } from "@/lib/duel/playerLook";
import type { Standing } from "@/lib/duel/scoring";
import type { PuzzleType } from "@/lib/duel/types";
import { songSoundFor } from "@/lib/arcade/beatSongTuning";
import { roundMusicFor } from "@/lib/fx/theme";
import { prepareBeatTrack, prepareRoundMusic, stopMusicExcept } from "@/lib/sound";

import { MomentStage, STAGE_MAX_W } from "./MomentStage";
import { dropPictures } from "./cardPictures";
import { captainNow, dropCaptain, fetchCaptain, unpackCaptain } from "./captainSheet";
import { finalCues, foundCues, handCues, leadCues, prepareCues, sealCues, startCues, titleCues, useStageCues } from "./cues";
import { CATEGORY_LIGHT, HUE } from "./engine";
import type { MomentSeat } from "./pieces";
import { finalLongScene, finalScene, type FinalData } from "./scenes/final";
import { foundScene } from "./scenes/found";
import { HAND_SWAP_MS, HAND_SWAP_SHORT_MS, handScene } from "./scenes/hand";
import { leadScene } from "./scenes/lead";
import { prepareGroup, preparePair, preparePictures } from "./scenes/prepare";
import { sealScene } from "./scenes/seal";
import { START_AGAIN_HOLD_MS, START_HOLD_MS, startScene, type StartRow } from "./scenes/start";
import { titleLongScene, titleScene } from "./scenes/title";
import { leadWords, marginWords, type FinalWords } from "./words";

/** Redraws the caller at each of `times` (server clock), so a screen changes on the moment's own beat, not on the page's next tick. */
export function useWakeAt(times: readonly (number | null)[]): void {
  const [, wake] = useState(0);
  const key = times.join(",");
  useEffect(() => {
    const timers = key.split(",").map(Number).filter((at) => at > serverNow()).map((at) => window.setTimeout(() => wake((n) => n + 1), at - serverNow() + 1));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [key]);
}

/** A value that keeps its identity while it says the same thing, so a page that redraws every tick never redraws a stage. */
function useSteady<T>(value: T): T {
  const held = useRef(value);
  if (held.current !== value && JSON.stringify(held.current) !== JSON.stringify(value)) held.current = value;
  return held.current;
}

export interface SeatFacts {
  slot: number;
  name: string;
  left?: boolean;
}
/** The room's players as the moments draw them, in seat order: stage 6's cards and each one's room colour. */
export function momentSeats(
  players: readonly SeatFacts[],
  looks: PlayerLooks,
  card: (slot: number, name: string, look: ReturnType<PlayerLooks["get"]>) => CardPlayer,
): MomentSeat[] {
  return [...players]
    .sort((a, b) => a.slot - b.slot)
    .map((p) => {
      const look = looks.get(p.slot);
      return { slot: p.slot, name: p.name, card: card(p.slot, p.name, look), c: PLAYER_COLOURS[look?.colour ?? 0]?.hex ?? HUE.cyan, ...(p.left ? { left: true } : {}) };
    });
}

/** The category's name and colour, as the title and the intro say it. Never the game's name. */
export function categoryOf(type: PuzzleType): { type: PuzzleType; category: string; c: string } {
  const id = puzzleDef(type).category;
  return { type, category: CATEGORY_NAMES[id], c: CATEGORY_LIGHT[id] ?? HUE.cyan };
}

/** The round's own music and Beat's song, ready before its 3-2-1. */
function useRoundReady(type: PuzzleType | undefined, bed: string) {
  useEffect(() => {
    stopMusicExcept(bed as never, 0);
    if (type) prepareRoundMusic(roundMusicFor(type, puzzleDef(type).category));
    if (type === "beat") prepareBeatTrack(songSoundFor(null, serverNow()));
  }, [type, bed]);
}

/* ------------------------------------------------------------------ room starting */

/** Over the lobby, from the host's claim: it waits for the deal, then leaves as Prepare to Duel begins. */
export function RoomStart({ claimedAt, endsAt, again, rounds, colourOf }: { claimedAt: number; endsAt: number | null; again: boolean; rounds: number; colourOf: (slot: number) => string }) {
  const [rows, setRows] = useState<StartRow[] | null>(null);
  const colour = useRef(colourOf);
  colour.current = colourOf;
  // The players' own cards as the lobby stands: only those on screen take part.
  useLayoutEffect(() => {
    setRows(
      [...document.querySelectorAll<HTMLElement>("[data-lobby-player]")].flatMap((row) => {
        const from = row.querySelector<HTMLElement>(".jzcard-band, .jzcard-chip");
        const r = from?.getBoundingClientRect();
        if (!from || !r || r.width < 1 || r.top < 0 || r.bottom > window.innerHeight - 90) return [];
        return [{ x: r.left, y: r.top, w: r.width, h: r.height, c: colour.current(Number(row.dataset["lobbyPlayer"])), from }];
      }),
    );
  }, []);
  const cues = useMemo(() => startCues(again), [again]);
  useStageCues(cues, claimedAt);
  const data = useMemo(() => (rows ? { rounds, rows } : null), [rows, rounds]);
  const hold = useMemo(() => ({ at: again ? START_AGAIN_HOLD_MS : START_HOLD_MS, endsAt: endsAt ?? null }), [again, endsAt]);
  if (!data) return null;
  return <MomentStage scene={startScene} data={data} startedAt={claimedAt} short={again} hold={hold} overlay label={`Dealing ${rounds} rounds`} />;
}
/** The start over the lobby while `claimedAt` stands; a deal that fails lets the lobby come back over 200 ms. */
export function StartGate({ claimedAt, ...rest }: { claimedAt: number | null; endsAt: number | null; again: boolean; rounds: number; colourOf: (slot: number) => string }) {
  const [shown, setShown] = useState(claimedAt);
  if (claimedAt !== null && claimedAt !== shown) setShown(claimedAt);
  useEffect(() => {
    if (claimedAt !== null || shown === null) return;
    const id = window.setTimeout(() => setShown(null), 200);
    return () => window.clearTimeout(id);
  }, [claimedAt, shown]);
  if (shown === null) return null;
  return (
    <div className="mstage-gate" data-leaving={claimedAt === null ? "" : undefined}>
      <RoomStart key={shown} claimedAt={shown} {...rest} />
    </div>
  );
}
export const startLength = (again: boolean) => (again ? START_AGAIN_MS : START_MS);

/* ------------------------------------------------------------------ prepare to duel */

/** `instead`: a rival match's own page (docs/rated/story.md), if it is ready as this begins; it never changes halfway. */
export function PrepareMoment({ startedAt, again, top, best = false, rounds, seats, type, instead = null }: { instead?: ReactNode; startedAt: number; again: boolean; top: string; best?: boolean; rounds: number; seats: readonly MomentSeat[]; type: PuzzleType | undefined }) {
  // Someone who leaves while it is up stays in the picture.
  const seen = useRef(new Map<number, MomentSeat>());
  for (const s of seats) seen.current.set(s.slot, s);
  const cast = useSteady([...seen.current.values()].sort((a, b) => a.slot - b.slot));
  const n = cast.length;
  useRoundReady(type, "music_prepare");
  const [own] = useState(instead);
  const cues = useMemo(() => (own ? [] : prepareCues(n, again)), [own, n, again]);
  useStageCues(cues, startedAt);
  const scene = useMemo(() => (n === 2 ? preparePair : prepareGroup(n, again)), [n, again]);
  const data = useMemo(() => ({ top, best, rounds, seats: cast }), [top, best, rounds, cast]);
  if (own) return own;
  return <MomentStage scene={scene} data={data} startedAt={startedAt} short={again && n === 2} label={`Prepare to Duel. ${cast.map((s) => s.name).join(", ")}`} />;
}

/* ------------------------------------------------------------------ the round titles */

/** `long`: the 5 s title of a room with the pace between rounds, whose number lands (momentTimings.ts). */
export function TitleMoment({ startedAt, round, rounds, type, short, long = false, note }: { startedAt: number; round: number; rounds: number; type: PuzzleType; short: boolean; long?: boolean; note: string | null }) {
  useRoundReady(type, "music_round_title");
  const cues = useMemo(() => titleCues(round, short, long), [round, short, long]);
  useStageCues(cues, startedAt);
  const data = useMemo(() => ({ round, rounds, ...categoryOf(type), note }), [round, rounds, type, note]);
  return <MomentStage scene={long ? titleLongScene : titleScene} data={data} startedAt={startedAt} short={short} label={`Round ${round} of ${rounds}, ${data.category}`} />;
}

export function FinalMoment({ startedAt, rounds, type, words, seats, long = false }: { startedAt: number; long?: boolean; rounds: number; type: PuzzleType; words: FinalWords | null; seats: readonly MomentSeat[] }) {
  useRoundReady(type, "music_round_title");
  useStageCues(finalCues, startedAt);
  // Decided once, as it begins: he is ready, or this phone plays it without him.
  const [captain] = useState(captainNow);
  useEffect(() => () => dropCaptain(), []);
  // The words as they stood when it began: nobody leaving changes them half way.
  const [said] = useState(words);
  const pair = useSteady(said ? said.slots.map((slot) => seats.find((s) => s.slot === slot)) : []);
  const data = useMemo<FinalData>(
    () => ({ rounds, ...categoryOf(type), seats: pair[0] && pair[1] ? [pair[0], pair[1]] : null, line: said?.line ?? "", under: said?.under ?? null, captain }),
    [rounds, type, pair, said, captain],
  );
  return <MomentStage scene={long ? finalLongScene : finalScene} data={data} startedAt={startedAt} label={`Final round, ${data.category}. ${data.line}`} />;
}

/**
 * Captain Joulz for the final: downloaded in the round before it once that game is running, unpacked on its results. A
 * download that fails is noted once and not tried again in the match.
 */
export function useCaptainReady(stage: "fetch" | "unpack" | null, reduced: boolean): void {
  const failed = useRef(false);
  useEffect(() => {
    if (!stage || failed.current) return;
    void (stage === "fetch" ? fetchCaptain(reduced) : unpackCaptain(reduced)).catch(() => {
      if (failed.current) return;
      failed.current = true;
      trackClientEvent("error_shown", { props: { code: "captain_missed" } });
    });
  }, [stage, reduced]);
}

/** The line-up's cards painted while the room waits (`on`), one at a time in the phone's idle moments. */
export function useCardPictures(all: readonly MomentSeat[], on: boolean, short: boolean): void {
  const seats = useSteady(all);
  useEffect(() => {
    if (!on || seats.length < 3) return;
    let live = true;
    const env = { W: Math.min(window.innerWidth, STAGE_MAX_W), H: window.innerHeight, top: 0 };
    const jobs = preparePictures(env, seats, short);
    const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 60));
    const next = () => {
      const job = live ? jobs.shift() : undefined;
      if (job) void job().then(() => void idle(next, { timeout: 500 }));
    };
    // Seats settle first: a lobby filling up is not painted again for every arrival's half-read card.
    // Only this first wait is a timer: an idle callback's number, given to clearTimeout, stops whichever of the page's own
    // timers has that number (30 Dec 2026: in any room of three or more). A late one finds `live` false.
    const timer = window.setTimeout(next, 400);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [seats, on, short]);
  useEffect(() => dropPictures, []);
}

/* ------------------------------------------------------------------ game to result */

export interface HandPlan {
  startedAt: number;
  short: boolean;
  /** When the page goes from the board to the reveal: in the dark. */
  swapAt: number;
  endsAt: number;
}
/** The least the reveal is left with after it (`ROOM_REVEAL_MIN_MS`). */
const REVEAL_LEFT_MS = 3_000;
/** "Round over" from `from` (this phone's finish and box are done), inside a reveal phase that ends at `phaseEnds`; null: straight to the reveal. */
export function handPlan(from: number, phaseEnds: number, short: boolean): HandPlan | null {
  const plan = (s: boolean): HandPlan => ({ startedAt: from, short: s, swapAt: from + (s ? HAND_SWAP_SHORT_MS : HAND_SWAP_MS), endsAt: from + (s ? HAND_SHORT_MS : HAND_MS) });
  const left = phaseEnds - from - REVEAL_LEFT_MS;
  if (!short && left >= HAND_MS) return plan(false);
  return left >= HAND_SHORT_MS ? plan(true) : null;
}

/**
 * This phone's "Round over" for the round `key`: from the reveal phase's start, or from the moment its own finish and
 * performance box leave. Null before it, after it, and on a phone that never had the round up (a reload into the reveal).
 */
export function useHand({ key, inReveal, playing, holding, phaseStart, phaseEnds, ms, sharedStart }: { sharedStart?: boolean; key: string; inReveal: boolean; playing: boolean; holding: boolean; phaseStart: number | null; phaseEnds: number; ms: number }): HandPlan | null {
  const played = useRef<string | null>(null);
  const boxed = useRef<string | null>(null);
  const plan = useRef<{ key: string; plan: HandPlan | null } | null>(null);
  if (playing) played.current = key;
  if (inReveal && holding) boxed.current = key;
  if (ms > 0 && inReveal && !holding && phaseStart !== null && plan.current?.key !== key)
    plan.current = { key, plan: played.current === key ? handPlan(!sharedStart && boxed.current === key ? Math.max(serverNow(), phaseStart) : phaseStart, phaseEnds, ms === HAND_SHORT_MS) : null };
  const mine = inReveal && !holding && plan.current?.key === key ? plan.current.plan : null;
  useWakeAt([mine?.swapAt ?? 0, mine?.endsAt ?? 0]);
  return mine;
}

export function HandMoment({ plan, type }: { plan: HandPlan; type: PuzzleType }) {
  // The round's own clock, where it stands on this screen.
  const [at] = useState(() => {
    const r = typeof document === "undefined" ? null : document.querySelector(".game-timer")?.getBoundingClientRect();
    return r && r.width > 0 ? { x: r.left + Math.min(r.width, 46) / 2, y: r.top + r.height / 2 } : { x: 23, y: 28 };
  });
  const cues = useMemo(() => handCues(plan.short), [plan.short]);
  useStageCues(cues, plan.startedAt);
  const data = useMemo(() => ({ ...at, c: categoryOf(type).c }), [at, type]);
  return <MomentStage scene={handScene} data={data} startedAt={plan.startedAt} short={plan.short} overlay label="Round over" />;
}

/* ------------------------------------------------------------------ a lead change */

const pointsOf = (r: Standing) => r.points ?? r.total;

export function LeadMoment({ startedAt, lead, short, round, rounds, seats, onSkip }: { startedAt: number; lead: LeadChange; short: boolean; round: number; rounds: number; seats: readonly MomentSeat[]; onSkip: () => void }) {
  const level = lead.to.length > 1;
  // The light leaves the old leader (the lowest seat, where the lead was shared) for the new one.
  const old = [...lead.from].sort((a, b) => a.slot - b.slot)[0]!;
  const taker = lead.to.find((r) => !lead.from.some((f) => f.slot === r.slot)) ?? lead.to[0]!;
  const cues = useMemo(() => leadCues(short, level), [short, level]);
  useStageCues(cues, startedAt);
  const side = (slot: number) => {
    const seat = seats.find((s) => s.slot === slot);
    const before = lead.before.find((r) => r.slot === slot), now = lead.now.find((r) => r.slot === slot);
    return seat && now ? { seat, from: before ? pointsOf(before) : 0, to: pointsOf(now) } : null;
  };
  const sides = useSteady({ was: side(old.slot), now: side(taker.slot) });
  const data = useMemo(
    () => (sides.was && sides.now ? { was: sides.was, now: sides.now, level, headline: leadWords(sides.now.seat.name, sides.was.seat.name, level), margin: level ? null : marginWords(sides.now.to - sides.was.to), round, rounds } : null),
    [sides, level, round, rounds],
  );
  if (!data) return null;
  return <MomentStage scene={leadScene} data={data} startedAt={startedAt} short={short} label={data.margin ? `${data.headline}, ${data.margin}` : data.headline} onTap={onSkip} />;
}

/* ------------------------------------------------------------------ the last scores, hidden */

export function SealMoment({ startedAt, seats }: { startedAt: number; seats: readonly MomentSeat[] }) {
  // The same people from its first frame to its last.
  const [slots] = useState(() => seats.map((s) => s.slot));
  const cast = useSteady(slots.flatMap((slot) => seats.find((s) => s.slot === slot) ?? []));
  const cues = useMemo(() => sealCues(slots.length), [slots]);
  useStageCues(cues, startedAt);
  const data = useMemo(() => ({ seats: cast }), [cast]);
  return <MomentStage scene={sealScene(cast.length)} data={data} startedAt={startedAt} overlay label="Scores are in. Sealed until the winner." />;
}

/* ------------------------------------------------------------------ rated: match found */

export function FoundMoment({ startedAt, rematch, me, them, line }: { startedAt: number; rematch: boolean; me: MomentSeat; them: MomentSeat; line: string | null }) {
  const cues = useMemo(() => foundCues(rematch), [rematch]);
  useStageCues(cues, startedAt);
  const data = useMemo(() => ({ me, them, line }), [me, them, line]);
  return <MomentStage scene={foundScene} data={data} startedAt={startedAt} short={rematch} label={`Opponent found: ${them.name}`} />;
}

/** The room a rated phone is moving to, and until when it opens in the dark rather than on its loading screen. */
let darkRoom: { code: string; until: number } | null = null;
export function openInDark(code: string, until: number): void {
  darkRoom = { code: code.toUpperCase(), until };
}
export const opensInDark = (code: string): boolean => darkRoom?.code === code.toUpperCase() && serverNow() < darkRoom.until;
export const DarkRoom = () => <div className="mstage" data-skin-off="" role="status" aria-label="Loading room" />;
