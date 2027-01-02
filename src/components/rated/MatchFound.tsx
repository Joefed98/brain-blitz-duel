/**
 * Match found, Accept or Decline (signed Dec 2026: wave-1-galleries round 3, "the cut"; docs/rated/accept.md). Both cards at
 * one size either side of a gold line, the ring on the opponent's side, who is in under your card.
 *
 * The line runs corner to corner at one slope; the cards take the largest size at which no part of either comes near it, and
 * the VS sits on it between them. Worked out from this screen's own header and buttons, so every phone gets the signed layout.
 * The ring and the answers are the server's: this only draws them, and sends Accept and Decline.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { foundCues, useStageCues } from "@/components/moments/stage/cues";
import { useWakeAt } from "@/components/moments/stage/moments";
import { FitText } from "@/components/app/FitText";
import { Button, StageBackdrop } from "@/design/components";
import { FullCard } from "@/design/identity/card";
import { serverNow } from "@/lib/duel/clock";
import { ACCEPT_MS } from "@/lib/rated/matchmaking";
import type { MatchOffer, RatedPlayer } from "@/lib/rated/backend";
import { ratedSeat } from "@/lib/rated/momentSeat";
import { bestOfLabel, pickLabel } from "@/lib/rated/rules";
import { ratingText } from "@/lib/rated/tierDisplay";

import { foundLayout, type FoundLayout } from "./foundLayout";
import { RankEmblem } from "./RatedParts";

/** Who is in: the live cyan tick. */
const Tick = () => (
  <span className="mf-tick" aria-hidden="true">
    <svg viewBox="0 0 12 12" width="10" height="10">
      <path d="M2 6.5 4.8 9 10 3.2" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </span>
);

export const tintOf = (p: RatedPlayer) => {
  const colour = p.look.avatar?.colour;
  return typeof colour === "number" && colour >= 0 && colour < 32 ? `var(--jz-player-${colour})` : "var(--jz-surface-3)";
};

function Card({ player, width, side }: { player: RatedPlayer; width: number; side: "me" | "them" }) {
  const seat = ratedSeat(side === "me" ? 1 : 2, player);
  return (
    <FullCard
      player={seat.card}
      width={width}
      foot={
        player.rank ? (
          <>
            <RankEmblem rank={player.rank} size={Math.round(width * 0.16)} />
            <span className="mf-rank" data-tier={player.rank.tier}>
              <b>{player.rank.label}</b>
              <strong>{ratingText(player.rank.rating)}</strong>
            </span>
          </>
        ) : (
          <span className="mf-rank">
            <b>{player.guest || player.deleted ? "" : "Placement"}</b>
          </span>
        )
      }
    />
  );
}

/** The seconds left, and how much of the ring: whole seconds on the server's clock, never more than the ring's ten. */
function Ring({ endsAtMs, held, scale }: { endsAtMs: number; held: number | null; scale: number }) {
  const left = held ?? Math.max(0, Math.min(ACCEPT_MS, endsAtMs - serverNow()));
  const seconds = Math.ceil(left / 1000);
  // Redrawn as each second turns; the arc runs between them by itself (match-found.css), or stands in steps under Reduce Motion.
  useWakeAt(held === null ? [endsAtMs - (seconds - 1) * 1000, endsAtMs - seconds * 1000 + 1000] : []);
  const arc = useRef<SVGCircleElement>(null);
  useLayoutEffect(() => {
    const el = arc.current;
    if (!el) return;
    el.style.setProperty("--mf-from", String(left / ACCEPT_MS));
    el.style.setProperty("--mf-ms", `${left}ms`);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once an offer: the arc then keeps its own time
  }, [endsAtMs]);
  return (
    <div className="mf-ring" style={{ transform: `scale(${scale})` }} role="timer" aria-label={`${seconds} seconds to accept`} data-accept-ring={seconds}>
      <svg viewBox="0 0 112 112" aria-hidden="true">
        <circle cx="56" cy="56" r="52" className="mf-ring-track" />
        <circle ref={arc} cx="56" cy="56" r="52" className="mf-ring-arc" pathLength="1" data-held={held === null ? undefined : ""} style={{ ["--mf-left" as string]: String(held === null ? seconds / (ACCEPT_MS / 1000) : left / ACCEPT_MS) }} />
      </svg>
      <b>{seconds}</b>
      <span>seconds</span>
    </div>
  );
}

export function MatchFound({ offer, onAnswer, heldMs = null }: { offer: MatchOffer; onAnswer: (accept: boolean) => Promise<boolean>; /** A still picture of the ring (checks and screenshots). */ heldMs?: number | null }) {
  const { match } = offer;
  const { me, them } = match;
  // The opponent found sound (SearchRadar.tsx's, which this page stands in front of), once a match.
  const [cues] = useState(() => (heldMs === null ? { list: foundCues(false), at: serverNow() } : { list: [], at: 0 }));
  useStageCues(cues.list, cues.at);
  const root = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLDivElement>(null);
  const buttons = useRef<HTMLDivElement>(null);
  const vs = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState<FoundLayout | null>(null);
  useLayoutEffect(() => {
    const read = () => {
      const page = root.current;
      const top = header.current;
      const foot = buttons.current;
      const mark = vs.current;
      if (!page || !top || !foot || !mark) return;
      // The mark's own shape: its width and height for each pixel of type.
      const type = parseFloat(getComputedStyle(mark).fontSize) || 32;
      setAt(foundLayout({ W: page.clientWidth, H: page.clientHeight, top: top.offsetTop + top.offsetHeight, bottom: foot.offsetTop, vsW: mark.offsetWidth / type, vsH: mark.offsetHeight / type }));
    };
    read();
    void document.fonts?.ready.then(read);
    const box = typeof ResizeObserver === "function" ? new ResizeObserver(read) : null;
    if (root.current) box?.observe(root.current);
    return () => box?.disconnect();
  }, []);
  /** What this phone has pressed, until the server's own answer says the same. */
  const [pressed, setPressed] = useState<"accept" | "decline" | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setPressed(null);
    setFailed(false);
  }, [match.id]);
  const mine = offer.iAccepted || pressed === "accept";
  const both = mine && offer.theyAccepted;
  const over = heldMs === null && serverNow() >= offer.endsAtMs && !both;
  useWakeAt([offer.endsAtMs]);
  const answer = (accept: boolean) => {
    setPressed(accept ? "accept" : "decline");
    setFailed(false);
    void onAnswer(accept).catch(() => {
      // The press never reached the server: it can be made again while the ring runs.
      setPressed(null);
      setFailed(true);
    });
  };
  // A first meeting has no record to show.
  const h = match.headToHead;
  const score = h && h.won + h.lost + (h.drawn ?? 0) > 0 ? h : null;
  const place = (x: number, y: number) => ({ left: `${x}px`, top: `${y}px` });
  const shown = at ? undefined : { visibility: "hidden" as const };
  const recorded = match.source.kind === "recorded" ? match.source.label : null;
  return (
    <div className="mf game-screen" data-rated-screen="match-found" data-offer={both ? "both" : mine ? "mine" : "open"} data-source={match.source.kind}>
      <StageBackdrop mode="versus" a={tintOf(me)} b={tintOf(them)} />
      <div ref={root} className="mf-stage">
      <svg className="mf-line" viewBox={at ? `0 0 ${at.W} ${at.H}` : "0 0 1 1"} aria-hidden="true">
        {at ? <line x1={at.line[0]} y1={at.line[1]} x2={at.line[2]} y2={at.line[3]} data-gold-line /> : null}
      </svg>
      <div ref={header} className="mf-head">
        <p>{`Ranked, ${bestOfLabel(match.bestOf).toLowerCase()}, ${pickLabel(match.pick)}`}</p>
        <h1>Match found</h1>
      </div>
      <div className="mf-card" data-side="me" style={at ? place(...at.me) : shown}>
        {at ? <Card player={me} width={at.w} side="me" /> : null}
      </div>
      <div className="mf-card" data-side="them" style={at ? place(...at.them) : shown}>
        {at ? <Card player={them} width={at.w} side="them" /> : null}
      </div>
      <div className="mf-ring-at" style={at ? place(...at.ring) : shown}>
        <Ring endsAtMs={offer.endsAtMs} held={heldMs} scale={at?.ringScale ?? 1} />
      </div>
      <span ref={vs} className="mf-vs" aria-hidden="true" style={at ? { ...place(at.vs[0], at.vs[1]), fontSize: `${at.vsSize}px` } : shown}>
        VS
      </span>
      <div className="mf-status" style={at ? { ...place(20, at.statusTop), width: `${at.statusW}px` } : shown}>
        {recorded ? (
          <p data-recorded data-vs-tag="recorded"><FitText className="mf-name">{recorded}</FitText></p>
        ) : offer.theyAccepted ? (
          <p data-in="them"><Tick /><FitText className="mf-name">{`${them.username} accepted`}</FitText></p>
        ) : (
          <p><FitText className="mf-name">{`Waiting for ${them.username}`}</FitText></p>
        )}
        {mine ? <p data-in="me"><Tick />You accepted</p> : null}
        {score ? (
          <div className="mf-h2h" data-head-to-head>
            <span>Head-to-head</span>
            <strong aria-label={`You ${score.won}, ${them.username} ${score.lost}`}><b>{score.won}</b><i>–</i>{score.lost}</strong>
          </div>
        ) : null}
      </div>
      <div ref={buttons} className="mf-foot">
        {both ? (
          <div className="mf-in" role="status" data-both-in>Both in, starting</div>
        ) : mine ? (
          <>
            <div className="mf-in" data-waiting role="status">You’re in. Waiting for them</div>
            <Button variant="quiet" size={44} disabled={pressed === "decline"} onClick={() => answer(false)} data-offer-decline>Decline</Button>
          </>
        ) : (
          <>
            <Button variant="gold" size={60} block className="mf-accept" disabled={pressed !== null || over} onClick={() => answer(true)} data-offer-accept>Accept</Button>
            <Button variant="quiet" size={44} disabled={pressed !== null || over} onClick={() => answer(false)} data-offer-decline>Decline</Button>
          </>
        )}
        {failed ? <p className="mf-failed" role="alert">That didn’t go through. Try again.</p> : null}
      </div>
      </div>
      <span className="sr-only" role="status">{`Match found. ${them.username}. ${both ? "Both in, starting" : "Accept or decline"}`}</span>
    </div>
  );
}
