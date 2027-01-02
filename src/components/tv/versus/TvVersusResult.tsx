/** How a live match of two ended, on the room's TV (signed Dec 2026: docs/design/mockups-dec-2026/live-match, 9-7), from its stored record. */
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import type { LiveFieldExtra } from "@/lib/live/field/round";
import { rallyMatchOf, rallyWhy, type RallyMatch } from "@/lib/live/games/rally/match";
import { Story } from "@/lib/live/games/rally/Story";
import type { ReplayRound } from "@/lib/replay/replay.server";
import { Head, Line, Side, stackScale } from "./Shell";
import { sidesOf, type TvVersusProps } from "./TvVersus";

/** The stored match takes a moment to come; past this the usual scores are shown, ms. */
const WAIT_MS = 1_500;

export default function TvVersusResult({ view, player, looks, loadReplay, extra, children }: Omit<TvVersusProps, "watch"> & { loadReplay: (round: number) => Promise<ReplayRound | null> }) {
  const [got, setGot] = useState<ReplayRound | null | undefined>(undefined);
  const { round } = view;
  useEffect(() => {
    let live = true;
    const late = setTimeout(() => live && setGot((was) => was ?? null), WAIT_MS);
    void loadReplay(round).then((data) => live && setGot((was) => (was === undefined ? data : was))).catch(() => live && setGot(null));
    return () => {
      live = false;
      clearTimeout(late);
    };
  }, [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const live = (got?.winner?.extra as { live?: LiveFieldExtra } | null | undefined)?.live;
  const match = useMemo<RallyMatch | null>(() => {
    const seed = (got?.puzzle as { seed?: number } | undefined)?.seed;
    if (!live || live.id !== "rallylive" || seed === undefined || !got?.winner?.answer) return null;
    try {
      // From the winner's end; a drawn match from the first seat's.
      return rallyMatchOf(seed, { ...live, seat: live.winner ?? 0 }, got.winner.answer);
    } catch {
      return null;
    }
  }, [got, live]);
  if (got === undefined) return <section data-tv-moment="round" className="tvv" />;
  if (!match || !live) return <>{children}</>;
  const sides = sidesOf(view, live.slots, player, looks);
  const first = live.winner ?? 0;
  const order = [sides[first]!, sides[1 - first]!] as const;
  const was = (slot: number) => view.previousStandings.find((s) => s.slot === slot)?.total ?? 0;
  const gains = order.map((s) => Math.max(0, (view.standings.find((x) => x.slot === s.slot)?.total ?? 0) - was(s.slot)));
  const scale = stackScale(order.map((s, i) => was(s.slot) + gains[i]!));
  const [won, lost] = order;
  const title = live.winner === null ? "A draw" : `${won.name} wins`;
  const points = `${match.final[0]}–${match.final[1]}`;
  // The line on how it was won is the winner's own (match.ts), so it says "you" nowhere on a shared screen.
  const why = match.left === "them" ? `${lost.name} was gone for ten seconds` : match.left ? "Both players had gone" : rallyWhy(match, lost.name).replace(/\.$/, "");
  return (
    <section data-tv-moment="round" data-tv-versus-result={live.id} className="tvv">
      <Head view={view} live={false} lost={false} extra={extra} />
      <img className="tvv-captain" src="/rooms/tv-captain-presents.webp" alt="" />
      {order.map((who, i) => (
        <Side key={who.slot} who={who} x={i ? 690 : 430} base={was(who.slot)} gain={gains[i]!} scale={scale} lit={live.winner !== null && i === 0 ? "var(--jz-gold)" : undefined} beaten={live.winner !== null && i === 1} />
      ))}
      <div className="tvv-told">
        <p role="heading" aria-level={1} className="tvv-title" data-size={title.length > 14 ? "two" : title.length > 11 ? "less" : undefined}>{title}</p>
        <p className="tvv-points">{points}</p>
        <p className="tvv-key">
          Every point, {won.name} above and {lost.name} below
        </p>
        <div style={{ "--jz-live-you": won.ink, "--jz-live-them": lost.ink } as CSSProperties}>
          <Story match={match} width={425} height={115} pad={5} />
        </div>
      </div>
      <Line left={400}>{why}</Line>
    </section>
  );
}
