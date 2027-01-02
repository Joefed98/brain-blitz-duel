/**
 * A whole room at one table on the room's TV, as it is played (docs/live/versus/room.md "On the TV"). It only watches: a ticket with no
 * seat, nothing sent but hello, and it draws 0.4 s behind, where everything it shows is already settled. Until the match has begun, or
 * if the line never opens, the TV's usual screen for the round (`children`) stays.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { PlayerDisc, type CardPlayer } from "@/design/identity/card";
import { FitName } from "@/design/identity/NameFit";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { CrowdPhone, TV_BEHIND_TICKS } from "@/lib/live/crowd/phone";
import { PartyFaces } from "@/lib/live/games/party/Board";
import { PartyOrder, partyBoard, type PartyBoard, type PartyRow } from "@/lib/live/games/party/hud";
import type { PartyState } from "@/lib/live/games/party/party";
import { NEWS_TICKS, placeWord, type PartySpec, type PartySpot } from "@/lib/live/games/party/spec";
import type { MatchLine, MatchLineState } from "@/lib/live/match/line";
import { openBrowserMatch } from "@/lib/live/match/matchLine.browser";
import type { LivePerson } from "@/lib/live/match/people";
import { TV_ROOMS } from "@/lib/live/match/tvGames";
import type { TvView } from "@/lib/tv/tv";
import { Head, Line } from "./Shell";
import type { WatchTicket } from "./TvVersus";

const AGAIN_MS = 1_500;
const NO_TICKET_MS = 5_000;
const [COURT_W, COURT_H] = [1292, 675];
/** The table is drawn as on a phone this wide, so its tiles and faces are big enough across a room. */
const ACROSS = 720;
const SIZE = { width: ACROSS, height: Math.round((ACROSS * COURT_H) / COURT_W) };
const MOST_W = 1938;

interface Shown {
  board: PartyBoard;
  spots: PartySpot[];
  count: number;
  over: boolean;
  news: string | null;
}
type AnySpec = PartySpec<unknown>;

export interface TvTableProps {
  view: TvView;
  player: (slot: number, name: string) => CardPlayer;
  watch: (round: number) => Promise<WatchTicket>;
  extra?: ReactNode;
  children: ReactNode;
}

export default function TvTable({ view, player, watch, extra, children }: TvTableProps) {
  const [line, setLine] = useState<MatchLineState>("connecting");
  const [shown, setShown] = useState<Shown | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const { game: id, rev } = view.table!;
  const { round } = view;
  const watchRef = useRef(watch);
  watchRef.current = watch;
  const people: LivePerson[] = view.players.map((p) => ({ slot: p.slot, name: p.name, player: player(p.slot, p.name) }));
  const who = useRef(people);
  who.current = people;

  useEffect(() => {
    let live = true;
    let open: MatchLine | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let held: string | null = null;
    let frame = 0;
    let loop: ((time: number) => void) | null = null;
    let phone: CrowdPhone<PartyState<unknown>> | null = null;
    const begin = (spec: AnySpec): void => {
      const own = (phone = new CrowdPhone(spec.game));
      open = openBrowserMatch("crowd", {
        phone: own,
        ticket: async () => {
          const got = held ? { ok: true as const, ticket: held } : await watchRef.current(round);
          if (got.ok) held = got.ticket;
          return got.ok ? got : { ...got, over: true };
        },
        onState: (state) => {
          if (!live) return;
          setLine(state);
          if (state !== "refused") return;
          timer = setTimeout(() => live && begin(spec), held ? AGAIN_MS : NO_TICKET_MS);
        },
      });
    };
    const load = TV_ROOMS[`${id}@${rev}`];
    void load?.().then(({ spec }) => {
      if (!live) return;
      begin(spec);
      const table = spec.table(false);
      const order = new PartyOrder<unknown>();
      const nameOf = (seat: number) => who.current.find((p) => p.slot === seat + 1)?.name ?? "Somebody";
      let said = "";
      loop = () => {
        frame = arenaFrame(loop!);
        const now = Date.now();
        if (!phone?.settled) return;
        const time = Math.max(0, phone.time(now) - TV_BEHIND_TICKS);
        const over = phone.phase === "done";
        const s = (over ? phone.settled : phone.at(Math.ceil(time), now))!;
        const at = over ? s.tick : Math.min(time, s.tick);
        const last = s.takes.at(-1);
        const next: Shown = {
          board: partyBoard(spec, s, at, -1, nameOf, order.at(s)), spots: spec.spots(s, at, SIZE), count: Math.max(0, Math.ceil(phone.startsIn(now) / 1000)), over,
          news: last && !s.turn && at - last.t < NEWS_TICKS ? `${nameOf(last.seats[0]!)}${last.seats.length > 1 ? ` and ${last.seats.length - 1} more` : ""}: +${last.points}` : null,
        };
        const words = JSON.stringify(next);
        if (words !== said) {
          said = words;
          setShown(next);
        }
        const node = canvas.current;
        const ctx = node?.getContext("2d");
        if (!node || !ctx) return;
        const width = Math.min(MOST_W, Math.round(node.getBoundingClientRect().width * (window.devicePixelRatio || 1)));
        if (width < 2) return;
        const height = Math.round((width * COURT_H) / COURT_W);
        if (node.width !== width || node.height !== height) Object.assign(node, { width, height });
        const k = width / ACROSS;
        ctx.setTransform(k, 0, 0, k, 0, 0);
        table.see({ now: s, time: at, me: -1, waiting: next.count > 0, over, still: false, as: "tv" }, now);
        table.draw(ctx, SIZE);
      };
      frame = arenaFrame(loop);
    }, () => undefined);
    return () => {
      live = false;
      if (loop) cancelArenaFrame(loop, frame);
      if (timer) clearTimeout(timer);
      open?.stop();
    };
  }, [id, rev, round]);

  if (!shown) return <>{children}</>;
  const { board, spots, count, over, news } = shown;
  const lead = board.rows.filter((r) => r.place === 1).map((r) => people.find((p) => p.slot === r.seat + 1)?.name ?? "Somebody");
  const words = count > 0 ? `Starting in ${count}` : over ? (lead.length > 1 ? `${lead.length} level at the top` : `${lead[0]} wins`) : (news ?? board.line);
  const half = Math.max(4, Math.ceil(board.rows.length / 2));
  const side = (rows: readonly PartyRow[], x: number) => (
    <ol className="tvp-side" style={{ left: x }}>
      {rows.map((r) => {
        const p = people.find((q) => q.slot === r.seat + 1);
        return (
          <li key={r.seat} data-tv-player={r.seat + 1} data-up={r.up ?? undefined} data-gone={r.gone ? "" : undefined} data-out={r.out ? "" : undefined} data-first={r.place === 1 && r.points > 0 ? "" : undefined}>
            {p ? <PlayerDisc player={p.player} size={62} /> : null}
            <span>
              <b>{r.points}</b>
              {r.up === null ? <small>{placeWord(r.place)}</small> : <i>+{r.up}</i>}
              <FitName text={p?.name ?? "Player"} className="tvp-name" />
            </span>
          </li>
        );
      })}
    </ol>
  );
  return (
    <section data-tv-moment="party" data-tv-party={id} className="tvv" aria-label={`${view.game?.name}, the whole room`}>
      <Head view={view} {...(count > 0 || over || board.between ? {} : { clock: String(board.seconds) })} last={board.share <= 0.18} live lost={line === "lost"} extra={extra} />
      {side(board.rows.slice(0, half), 30)}
      {side(board.rows.slice(half), 1634)}
      <div className="tvv-court">
        <canvas ref={canvas} width={COURT_W} height={COURT_H} aria-hidden="true" />
        <div className="tvp-faces" style={{ width: SIZE.width, height: SIZE.height, transform: `scale(${COURT_W / ACROSS})` } as CSSProperties}>
          <PartyFaces spots={spots} people={people} me={-1} />
        </div>
      </div>
      <p className="tvp-deal">
        {board.n + 1} of {board.of}
        {board.times > 1 ? <b>×{board.times}</b> : null}
      </p>
      <Line>{words}</Line>
    </section>
  );
}
