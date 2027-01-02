/**
 * A live match of two on the room's TV, as it is played (docs/live/server-plan.md section 21). The TV only watches: it has a
 * ticket with no seat, sends nothing but hello, and draws a moment both players' moves are known for. Until the match has begun, or
 * if the line never opens, the TV's usual screen for the round (`children`) stays.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CardPlayer } from "@/design/identity/card";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { PLAYER_COLOURS, type PlayerLook } from "@/lib/duel/playerLook";
import type { AnyFieldGame } from "@/lib/live/field/game";
import { FieldPhone } from "@/lib/live/field/phone";
import { FieldWatch } from "@/lib/live/field/watch";
import { openBrowserMatch } from "@/lib/live/match/matchLine.browser";
import type { MatchLine, MatchLineState } from "@/lib/live/match/line";
import { TV_GAMES, type TvGameRead } from "@/lib/live/match/tvGames";
import type { TvView } from "@/lib/tv/tv";
import { Head, Line, Side, stackScale, type SidePlayer } from "./Shell";

export type WatchTicket = { ok: true; ticket: string } | { ok: false; message: string };
/** Nobody has come to the match yet: asked again this often, ms; and where the app gives no ticket, this often. */
const AGAIN_MS = 1_500;
const NO_TICKET_MS = 5_000;
const [COURT_W, COURT_H] = [1292, 675];
/** A TV's canvas is never drawn larger than this, in pixels: its browser is often a weak one. */
const MOST_W = 1938;

export interface TvVersusProps {
  view: TvView;
  player: (slot: number, name: string) => CardPlayer;
  looks: Map<number, PlayerLook>;
  watch: (round: number) => Promise<WatchTicket>;
  extra?: ReactNode;
  children: ReactNode;
}

export function sidesOf(view: TvView, slots: readonly number[], player: TvVersusProps["player"], looks: TvVersusProps["looks"]): [SidePlayer, SidePlayer] {
  return slots.slice(0, 2).map((slot) => {
    const name = view.players.find((p) => p.slot === slot)?.name ?? "Player";
    return { slot, name, ink: PLAYER_COLOURS[looks.get(slot)?.colour ?? 0]?.hex ?? PLAYER_COLOURS[0]!.hex, player: player(slot, name) };
  }) as [SidePlayer, SidePlayer];
}

interface Shown extends TvGameRead {
  quiet: readonly (number | null)[];
  count: number;
  gains: readonly number[];
  begun: boolean;
}

export default function TvVersus({ view, player, looks, watch, extra, children }: TvVersusProps) {
  const [match, setMatch] = useState<{ phone: FieldPhone<{ tick: number }>; game: AnyFieldGame } | null>(null);
  const [line, setLine] = useState<MatchLineState>("connecting");
  const [shown, setShown] = useState<Shown | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const { game: id, rev } = view.versus!;
  const { round } = view;
  const watchRef = useRef(watch);
  watchRef.current = watch;

  useEffect(() => {
    let live = true;
    let open: MatchLine | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let held: string | null = null;
    const begin = (game: AnyFieldGame): void => {
      const phone = new FieldPhone(game);
      open = openBrowserMatch("field", {
        phone,
        ticket: async () => {
          const got = held ? { ok: true as const, ticket: held } : await watchRef.current(round);
          if (got.ok) held = got.ticket;
          return got.ok ? got : { ...got, over: true };
        },
        onState: (state) => {
          if (!live) return;
          setLine(state);
          if (state !== "refused") return;
          timer = setTimeout(() => live && begin(game), held ? AGAIN_MS : NO_TICKET_MS);
        },
      });
      setMatch({ phone, game });
    };
    void import("@/lib/live/field/games").then(({ fieldGameFor }) => {
      const game = TV_GAMES[`${id}@${rev}`] && fieldGameFor(id, rev);
      if (live && game) begin(game);
    }).catch(() => undefined);
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
      open?.stop();
    };
  }, [id, rev, round]);

  // The match's seats are the room's slots in order (field/ticket.server.ts seatsOf); a room of two has no others.
  const slots = useMemo(() => view.players.map((p) => p.slot).sort((a, b) => a - b), [view.players]);
  const sides = sidesOf(view, slots, player, looks);
  const key = sides.map((s) => `${s.name}:${s.ink}`).join("|");

  useEffect(() => {
    if (!match) return;
    const { phone, game } = match;
    let live = true;
    let frame = 0;
    let loop: ((time: number) => void) | null = null;
    const [left, right] = sides;
    void TV_GAMES[`${id}@${rev}`]!().then(({ tvView }) => {
      if (!live) return;
      const eyes = new FieldWatch(phone);
      const picture = tvView([left.name, right.name], [left.ink, right.ink]);
      let said = "";
      loop = () => {
        frame = arenaFrame(loop!);
        const now = Date.now();
        const seen = eyes.look(now);
        if (!seen) return;
        const read = picture.read(seen, now);
        const result = { points: read.points, winner: null, endTick: seen.a.tick, left: [] } as unknown as Parameters<AnyFieldGame["score"]>[0];
        const next: Shown = { ...read, quiet: seen.quiet, count: seen.count, begun: seen.a.tick > 0, gains: [0, 1].map((seat) => game.score(phone.done?.result ?? result, seat)) };
        const words = JSON.stringify(next);
        if (words !== said) {
          said = words;
          setShown(next);
        }
        const node = canvas.current;
        const ctx = node?.getContext("2d");
        if (!node || !ctx) return;
        const box = node.getBoundingClientRect();
        const width = Math.min(MOST_W, Math.round(box.width * (window.devicePixelRatio || 1)));
        if (width < 2) return;
        const height = Math.round((width * COURT_H) / COURT_W);
        if (node.width !== width || node.height !== height) Object.assign(node, { width, height });
        picture.draw(ctx, seen, now, { width, height });
      };
      frame = arenaFrame(loop);
    }).catch(() => undefined);
    return () => {
      live = false;
      if (loop) cancelArenaFrame(loop, frame);
    };
  }, [match, key]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!shown || sides.length < 2) return <>{children}</>;
  const total = (slot: number) => view.standings.find((s) => s.slot === slot)?.total ?? 0;
  const bases = sides.map((s) => total(s.slot));
  const scale = view.placings ? stackScale(bases.map((b) => b + 1)) : stackScale(bases.map((b) => b + 200));
  const gone = shown.quiet.findIndex((q) => q !== null);
  const words =
    shown.count > 0 ? `${shown.begun ? "Carrying on" : "Starting"} in ${shown.count}`
    : gone >= 0 ? `${sides[gone]!.name} has ${shown.quiet[gone]} ${shown.quiet[gone] === 1 ? "second" : "seconds"} to get back`
    : shown.line;
  return (
    <section data-tv-moment="versus" data-tv-versus={id} className="tvv" data-last={shown.clock.startsWith("+") ? "" : undefined} aria-label={`${view.game?.name}: ${sides[0].name} ${shown.points[0]}, ${sides[1].name} ${shown.points[1]}`}>
      <Head view={view} clock={shown.clock} last={shown.last} live lost={line === "lost"} extra={extra} />
      {sides.map((who, i) => (
        <Side key={who.slot} who={who} x={i ? 1638 : 52} base={bases[i]!} gain={view.placings ? null : shown.gains[i]!} scale={scale} quiet={shown.quiet[i] ?? null} lit={shown.won === i ? "var(--jz-white)" : undefined} />
      ))}
      <div className="tvv-court" style={{ "--ink": shown.won === null ? undefined : sides[shown.won].ink } as React.CSSProperties} data-won={shown.won ?? undefined}>
        <canvas ref={canvas} width={COURT_W} height={COURT_H} aria-hidden="true" />
      </div>
      <Line>{words}</Line>
    </section>
  );
}
