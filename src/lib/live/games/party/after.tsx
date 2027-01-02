/** A whole-room match after it: its result, and the whole of it again. */
import { useMemo, type ComponentType } from "react";
import { GameMenu } from "@/components/duel/GameMenu";
import { PlayerDisc } from "@/design/identity/card";
import { Button, Icon } from "@/design/components";
import { FitName } from "@/design/identity/NameFit";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { puzzleLevel } from "@/lib/levels/levels";
import { crowdFieldOf } from "../../crowd/round";
import { liveRulesOf } from "../../match/rules";
import type { LiveReplayProps, LiveResultProps } from "../../match/screens";
import { LiveReplayShell } from "../kit/Replay";
import { nameAt, personAt, PartyFaces, PartyLine, PartyStrip, Sized } from "./Board";
import { partyBoard, partyOrder, type PartyBoard } from "./hud";
import { partyMatchOf, type PartyMatch } from "./match";
import { placeWord, type PartySpec } from "./spec";
import "../kit/live.css";
import "./party.css";

/** The last match read: the result and its replay are of the same one. */
let last: { key: string; match: PartyMatch<unknown> } | null = null;
function useMatch<C>(spec: PartySpec<C>, puzzle: LiveResultProps["puzzle"], mine: LiveResultProps["mine"]): PartyMatch<C> | null {
  const answer = mine?.answer;
  const seed = (puzzle as { seed?: number }).seed;
  return useMemo(() => {
    if (!answer?.startsWith("crowd") || seed === undefined) return null;
    const setup = { level: puzzleLevel(puzzle), deal: [], ...liveRulesOf(crowdFieldOf(puzzle)) };
    const key = JSON.stringify([spec.type, seed, setup, answer]);
    if (last?.key !== key) last = { key, match: partyMatchOf(spec.game, seed, setup, answer) as PartyMatch<unknown> };
    return last.match as PartyMatch<C>;
  }, [answer, seed]); // eslint-disable-line react-hooks/exhaustive-deps
}
const points = (n: number): string => `${n} ${n === 1 ? "point" : "points"}`;
/** What one deal brought: "+3", "0", or nothing for one they were not in. */
const won = (n: number | null): string => (n === null ? "–" : n ? `+${n}` : "0");

/** One line on how the match went for `me`. */
export function partyWhy<C>({ seats, points: got, places }: PartyMatch<C>, me: number, nameOf: (seat: number) => string): string {
  const best = seats.filter((s) => places[s] === 1);
  if (places[me] === 1) {
    if (best.length > 1) return `Level on ${points(got[me]!)} with ${best.length === 2 ? nameOf(best.find((s) => s !== me)!) : `${best.length - 1} others`}.`;
    const next = seats.filter((s) => s !== me).sort((a, b) => got[b]! - got[a]!)[0];
    return next === undefined ? `${points(got[me]!)}.` : `${points(got[me]!)}, ${got[me]! - got[next]!} ahead of ${nameOf(next)}.`;
  }
  return `${points(got[me]!)}, ${got[best[0]!]! - got[me]!} behind ${best.length > 1 ? "the leaders" : nameOf(best[0]!)}.`;
}

export function partyAfter<C>(spec: PartySpec<C>): { Result: ComponentType<LiveResultProps>; Replay: ComponentType<LiveReplayProps> } {
  function Result({ puzzle, mine, ending, people, mySlot, label, secondsLeft, next, onReplay }: LiveResultProps) {
    const me = mySlot - 1;
    const match = useMatch(spec, puzzle, mine);
    const nameOf = (seat: number) => nameAt(people, seat);
    const top = (
      <div className="rll-top">
        <span>{label}</span>
        <span className="game-frame-right">
          <GameMenu type={spec.type} />
        </span>
      </div>
    );
    const on = (
      <p className="rll-next" role="timer">
        {secondsLeft > 0 ? `${next} in ${secondsLeft} s` : next}
      </p>
    );
    if (!match || !match.seats.includes(me)) {
      const [title, body] = ending === "held" ? ["We’re checking this one", "Nobody scores this round for now."] : ending === "never" ? ["Not enough players connected", "Nobody scores this round."] : ending === "void" ? ["Everybody dropped out", "Nobody scores this round."] : ["No result this time", "You don’t score this round."];
      return (
        <div className="rll-page" data-live-result={ending ?? "none"} data-party-result={ending ?? "none"}>
          {top}
          <div className="rll-none">
            <h1 className="rll-title">{title}</h1>
            <p className="rll-why">{body} Your totals stay as they were.</p>
          </div>
          {on}
        </div>
      );
    }
    const { seats, places, scores, deals } = match;
    const place = places[me]!;
    const room = [...seats].sort((a, b) => places[a]! - places[b]! || a - b);
    return (
      <div className="rll-page pty-page" data-live-result="played" data-party-result="played" data-won={place === 1 ? "yes" : undefined}>
        {top}
        <p className="rll-title">{place === 1 ? (seats.filter((s) => places[s] === 1).length > 1 ? "Joint first" : "You win") : `You came ${placeWord(place)}`}</p>
        <p className="rll-why">{partyWhy(match, me, nameOf)}</p>
        <ol className="rll-panel pty-room" data-many={room.length > 8 ? "" : undefined} style={{ ["--down" as string]: Math.ceil(room.length / 2) }}>
          {room.map((seat) => {
            const who = personAt(people, seat);
            return (
              <li key={seat} data-me={seat === me ? "" : undefined}>
                <span>{placeWord(places[seat]!)}</span>
                {who ? <PlayerDisc player={who.player} size={24} /> : null}
                <FitName text={seat === me ? "You" : nameOf(seat)} className="pty-name" />
                <b>{match.points[seat]}</b>
              </li>
            );
          })}
        </ol>
        <div className="rll-panel">
          <h3>Your deals</h3>
          <ol className="pty-deals">
            {deals[me]!.map((n, i) => (
              <li key={i} data-won={n ? "" : undefined}>
                <b>{won(n)}</b>
                <small>{(spec.game.tuning.times[i] ?? 1) > 1 ? `×${spec.game.tuning.times[i]}` : `${i + 1}`}</small>
              </li>
            ))}
          </ol>
        </div>
        <div className="rll-panel">
          <h3>Points this round</h3>
          <div className="pty-score">
            <b data-round-points="me">{scores[me]}</b>
            <span>Half for your points, half for how much of the room you beat.</span>
          </div>
        </div>
        <div className="rll-acts">
          <Button block size={52} variant="secondary" onClick={onReplay}>
            <Icon name="rematch" size={22} />
            Watch the replay
          </Button>
          {on}
        </div>
      </div>
    );
  }

  function Replay({ puzzle, mine, people, mySlot, onClose }: LiveReplayProps) {
    const me = mySlot - 1;
    const match = useMatch(spec, puzzle, mine);
    const table = useMemo(() => spec.table(false), []);
    const nameOf = (seat: number) => nameAt(people, seat);
    const takes = useMemo(() => (match ? match.states.flatMap((s, i) => (i && s.takes.length > match.states[i - 1]!.takes.length ? [s.tick] : [])) : []), [match]);
    /** The seats as they stood when each deal was laid. */
    const orders = useMemo(() => new Map(match?.states.filter((s) => s.players.some(Boolean)).map((s) => [`${s.n}:${s.turn ? 1 : 0}`, s] as const).reverse().map(([k, s]) => [k, partyOrder(s)]) ?? []), [match]);
    if (!match) return null;
    const at = (tick: number) => match.states[Math.min(match.states.length - 1, Math.max(0, Math.ceil(tick)))]!;
    const boardAt = (tick: number): PartyBoard => {
      const s = at(tick);
      return partyBoard(spec, s, tick, me, nameOf, orders.get(`${s.n}:${s.turn ? 1 : 0}`) ?? partyOrder(s));
    };
    const said = (tick: number): string => {
      const s = at(tick);
      const t = s.takes[s.takes.length - 1];
      return t ? `${t.seats.includes(me) ? "You" : nameOf(t.seats[0]!)}${t.seats.length > 1 ? ` and ${t.seats.length - 1} more` : ""}: +${t.points}` : `Deal ${s.n + 1}`;
    };
    const place = match.places[me] ?? 0;
    const rival = people.find((p) => p.slot !== mySlot) ?? people[0]!;
    return (
      <LiveReplayShell
        name={gameDisplayName(spec.type)} sub={place ? `You came ${placeWord(place)} of ${match.seats.length}` : `${match.seats.length} players`} me={people.find((p) => p.slot === mySlot) ?? rival} rival={rival} end={match.end} turns={false}
        // Just before each take, so it is seen happen.
        starts={takes.map((t) => Math.max(0, t - 60))} step="find" moment={said}
        story={(tick) => <PartyStory match={match} me={me} now={tick} />}
        over={(tick) => {
          const board = boardAt(tick);
          return (
            <div className="pty-over" data-rows={board.rows.length > 8 ? 2 : 1}>
              <div className="pty-top" data-rows={board.rows.length > 8 ? 2 : 1}>
                <PartyStrip rows={board.rows} people={people} me={me} />
                <PartyLine board={board} />
              </div>
              <div className="pty-below">
                <Sized>{(size) => <PartyFaces spots={spec.spots(at(tick), tick, size)} people={people} me={me} />}</Sized>
              </div>
            </div>
          );
        }}
        draw={(ctx, { width, height }, { at: tick, still, time }) => {
          const s = at(tick);
          const top = TOP[s.players.filter(Boolean).length > 8 ? 2 : 1];
          table.see({ now: s, time: tick, me, waiting: false, over: tick >= match.end, still, as: "replay" }, time);
          ctx.save();
          ctx.translate(0, top);
          table.draw(ctx, { width, height: height - top });
          ctx.restore();
        }}
        onJump={() => table.forget()} mark="data-party-replay" onClose={onClose}
      />
    );
  }
  return { Result, Replay };
}
/** The strip's height with one row of faces and with two, and the line under it (party.css). */
const TOP = { 1: 82, 2: 130 } as const;

/** Everybody's points over the match: this player's line over the rest. */
function PartyStory<C>({ match, me, now }: { match: PartyMatch<C>; me: number; now: number }) {
  const [W, H, pad] = [354, 54, 14];
  const lines = useMemo(() => {
    const top = Math.max(1, ...match.points);
    const x = (t: number) => pad + (t / match.end) * (W - 2 * pad);
    const y = (n: number) => H - 6 - (n / top) * (H - 14);
    return [...match.seats].sort((a, b) => Number(a === me) - Number(b === me)).map((seat) => {
      let was = 0;
      let d = `M${pad} ${y(0)}`;
      for (const s of match.states) {
        const p = s.players[seat]?.points ?? 0;
        if (p !== was) d += `H${x(s.tick).toFixed(1)}V${y(p).toFixed(1)}`;
        was = p;
      }
      return { seat, d: `${d}H${W - pad}` };
    });
  }, [match, me]);
  const at = pad + (now / match.end) * (W - 2 * pad);
  return (
    <svg className="rll-story" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Everybody’s points over the match">
      {lines.map(({ seat, d }) => (
        <path key={seat} d={d} fill="none" stroke={seat === me ? "var(--jz-live-you)" : "var(--jz-live-them)"} strokeWidth={seat === me ? 3 : 1.3} opacity={seat === me ? 1 : 0.5} strokeLinejoin="round" />
      ))}
      <line data-playhead="" x1={at} x2={at} y1={1.5} y2={H - 1.5} stroke="var(--jz-white)" strokeWidth={3} strokeLinecap="round" />
    </svg>
  );
}
