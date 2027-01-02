/**
 * A party game on the room's TV (docs/live/party-games.md): the whole screen while the room plays one field. The TV only watches: a
 * ticket with no seat, and a picture drawn a quarter of a second behind, where everything in it has already happened.
 *
 * Until the match opens, or where this TV can't draw it, the TV's usual screen for the round (`children`) stays.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PartyPortrait } from "@/components/party/PartyPortrait";
import type { PlayerLook } from "@/lib/duel/playerLook";
import { CrowdPhone } from "@/lib/live/crowd/phone";
import { PARTY_TV_TICKS, type PartyState } from "@/lib/live/games/party/kit";
import { partySimFor } from "@/lib/live/games/party/sims";
import type { MatchLine, MatchLineState } from "@/lib/live/match/line";
import { openBrowserMatch } from "@/lib/live/match/matchLine.browser";
import { PARTY_GAMES } from "@/lib/party/catalogue";
import { inkOf, markOf } from "@/lib/party/look";
import type { PartyPlayer, Seen } from "@/lib/three/party/stage";
import type { TvView } from "@/lib/tv/tv";
import type { WatchTicket } from "../versus/TvVersus";
import { PartyField } from "./PartyField";

/** Nobody has come to the match yet: asked again this often, ms; and where the app gives no ticket, this often. */
const AGAIN_MS = 1_500;
const NO_TICKET_MS = 5_000;
const LOOK_MS = 150;

export interface TvPartyProps {
  view: TvView;
  looks: Map<number, PlayerLook>;
  watch: (round: number) => Promise<WatchTicket>;
  extra?: ReactNode;
  soundOn?: boolean;
  children: ReactNode;
}

/** The moment a TV draws: between the two ticks round `tick`, both as settled as they are known. */
export function seenAt<S extends PartyState>(phone: CrowdPhone<S>, tick: number, now: number): Seen<S> | null {
  if (phone.game.view) {
    // Pictures ten a second: between the two of them.
    const pair = phone.between(tick);
    return pair && { s: pair[0], n: pair[1], k: pair[2], tick: Math.min(tick, pair[1].tick) };
  }
  const s = phone.at(tick, now);
  const n = s && phone.at(tick + 1, now);
  return s && n ? { s, n, k: n === s ? 0 : Math.min(1, Math.max(0, tick - s.tick)), tick: Math.min(tick, n.tick) } : null;
}

interface Before {
  phase: CrowdPhone<PartyState>["phase"];
  here: string;
  count: number;
}

export default function TvParty({ view, looks, watch, extra, soundOn = false, children }: TvPartyProps) {
  const { game: type, rev } = view.party!;
  const { round } = view;
  const [phone, setPhone] = useState<CrowdPhone<PartyState> | null>(null);
  const [line, setLine] = useState<MatchLineState>("connecting");
  const [before, setBefore] = useState<Before>({ phase: "joining", here: "", count: 0 });
  const [failed, setFailed] = useState(false);
  const watchRef = useRef(watch);
  watchRef.current = watch;

  useEffect(() => {
    let live = true;
    let open: MatchLine | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let held: string | null = null;
    const sim = partySimFor(type, rev);
    if (!sim) return;
    const begin = (): void => {
      const next = new CrowdPhone<PartyState>(sim);
      open = openBrowserMatch("crowd", {
        phone: next,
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
  }, [type, rev, round]);

  useEffect(() => {
    if (!phone) return;
    let last = "";
    const read = (): void => {
      const next: Before = { phase: phone.phase, here: phone.here.join(), count: phone.phase === "playing" ? Math.ceil(phone.startsIn(Date.now()) / 1000) : 0 };
      const words = JSON.stringify(next);
      if (words !== last) setBefore(next);
      last = words;
    };
    read();
    const timer = setInterval(read, LOOK_MS);
    return () => clearInterval(timer);
  }, [phone]);

  // A seat is the player's slot, less one (live/crowd/ticket.server.ts).
  const roster = view.players.map((p) => `${p.slot}\t${looks.get(p.slot)?.colour ?? 0}\t${p.name}`).join("\n");
  const players = useMemo<PartyPlayer[]>(
    () =>
      roster.split("\n").filter(Boolean).map((row) => {
        const [slot, colour, name] = row.split("\t") as [string, string, string];
        return { seat: Number(slot) - 1, name, ink: inkOf(Number(colour)), mark: markOf(Number(colour)) };
      }),
    [roster],
  );
  const asks = useRef(new Map<number, { said: unknown; at: number }>());
  const found = (seat: number): number => {
    const said = phone?.shown[seat];
    const known = asks.current.get(seat);
    if (said && known?.said !== said) asks.current.set(seat, { said, at: Date.now() });
    return asks.current.get(seat)?.at ?? -Infinity;
  };
  const look = (): { seen: Seen; time: number } | null => {
    if (!phone?.settled) return null;
    const now = Date.now();
    const seen = seenAt(phone, Math.max(0, phone.time(now) - PARTY_TV_TICKS), now);
    return seen && { seen, time: now };
  };

  const opened = phone && ["waiting", "playing", "done"].includes(before.phase);
  if (!opened || failed) return <>{children}</>;
  const waiting = before.phase === "waiting" || before.count > 0;
  const here = new Set(before.here.split(",").filter(Boolean).map(Number));
  return (
    <section className="tvp" data-tv-moment="party" aria-label={view.game?.name}>
      <PartyField type={type} players={players} look={look} found={found} sound={soundOn} onFail={() => setFailed(true)} />
      {waiting ? (
        <div className="tvp-wait" data-counting={before.count > 0 ? "" : undefined}>
          <h1>{PARTY_GAMES[type].name}</h1>
          <p>{PARTY_GAMES[type].line}</p>
          <ul data-many={players.length > 8 ? "" : undefined}>
            {players.map((p) => (
              <li key={p.seat} data-here={before.count > 0 || here.has(p.seat) ? "" : undefined} style={{ "--pc": p.ink } as React.CSSProperties}>
                <PartyPortrait colour={looks.get(p.seat + 1)?.colour ?? 0} mark={p.mark} />
                <span>{p.name}</span>
              </li>
            ))}
          </ul>
          <b className="tvp-count">{before.count > 0 ? before.count : "Look at your phones"}</b>
        </div>
      ) : null}
      {line === "lost" ? <p className="tvp-lost" role="status">Getting the picture back</p> : null}
      {extra ? <div className="tv-sound-float">{extra}</div> : null}
    </section>
  );
}
