import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import { StageBackdrop } from "@/design/components";
import { miniWidthFor, type CardPlayer } from "@/design/identity/card";
import { useCelebrationsOn } from "@/components/fx/useCelebration";
import { puzzleInfo, puzzleName } from "@/lib/duel/catalogue";
import { serverNow } from "@/lib/duel/clock";
import { pickLabel } from "@/lib/duel/roomSettings";
import type { PuzzleType } from "@/lib/duel/types";
import { useMomentElapsed, useRoomMomentCues } from "@/lib/fx/useRoomMoments";
import { LINEUP, SHOW_LINEUP_SPEC, SHOW_VERSUS_SPEC, VERSUS, gameStartsInSeconds, lineupCardHeight } from "@/lib/fx/showTimings";
import type { RatedMatch } from "@/lib/rated/backend";
import { readRatedMatch } from "@/lib/rated/ratedApi";
import { bestOfLabel, headToHeadLine } from "@/lib/rated/rules";
import { useLayoutMode } from "@/lib/layoutMode";

import { CardArc } from "./CardArc";
import { CardSlot } from "./CardSlot";
import { GoldRule } from "./GoldRule";

/**
 * Stage 8 PR 2 (Joe's plan v5, 30 Nov 2026): Prepare to Duel's six seconds as the versus screen (rooms of two, rated
 * duels included) or the lineup (three or more), on stage 4's StageBackdrop and the show kit, every player as stage 6's
 * card. Display only: the phase's length (DUEL_START_MS, 6.0 s), the voice at 2.0 s and everything after are unchanged.
 * Timed on the shared clock from `startedAt`, so a late arrival or a reload sees the same frame. With the celebrations
 * switch off the room draws today's Prepare to Duel exactly as before (`useShowPrepareOn`).
 */
export function useShowPrepareOn(): boolean {
  return useCelebrationsOn();
}

export interface ShowSeat {
  slot: number;
  /** Stage 6's card (an account) or the guest's colour and initial. */
  player: CardPlayer;
  /** This phone's own seat. */
  me: boolean;
  /** The seat's colour token for the versus glows (`var(--jz-player-N)`). */
  colour: string;
  /** The room's cards are still on their way: the blank card stands until this one lands on it. */
  coming?: boolean;
}

export interface ShowPrepareProps {
  startedAt: number;
  /** The players still in the room, in seat order. */
  seats: readonly ShowSeat[];
  roomCode: string;
  rounds: number;
  /** "Mixed", or the picks ("Logic, Pattern, Retro"). */
  picks: string;
  /** Round 1's game. */
  firstGame: PuzzleType | undefined;
  /** A rated duel's match id: the gold edge, its head line and, once the server answers, the stakes and the record. */
  ratedMatchId?: string | null;
  /** A friendly best of 3's game ("Game 2 of 3", stage 8 PR 10): the versus screen's head line names it. */
  seriesLine?: string | null;
  /**
   * The room TV (5 Dec 2026): the screen is read from across a room, so the cards are sized to fill it (tvVersusCardH,
   * tvLineupLayout) and its lines are drawn at a TV's size (tv.css, `data-tv`). Phones and computers never pass it.
   */
  tv?: boolean;
}

/** The room TV's versus cards: as tall as the screen allows with VS between them (at most 42 % of its height). */
export function tvVersusCardH(w: number, h: number): number {
  const byWidth = Math.floor(((w * 0.9 - 260) / 2) * (150 / miniWidthFor(150)));
  return Math.max(150, Math.min(Math.round(h * 0.42), byWidth));
}

/** The room TV's lineup: columns for the room's size and cards as large as fit the screen with its lines above and below. */
export function tvLineupLayout(players: number, w: number, h: number): { cols: number; cardH: number } {
  const cols = players <= 4 ? 2 : players <= 9 ? 3 : 4;
  const rows = Math.ceil(players / cols);
  const gap = 16;
  const byH = Math.floor((h * 0.6 - (rows - 1) * gap) / rows);
  const byW = Math.floor(((w * 0.88 - (cols - 1) * gap) / cols) * (150 / miniWidthFor(150)));
  return { cols, cardH: Math.max(72, Math.min(byH, byW)) };
}

/** The screen's box in CSS pixels (inside the safe area), measured before paint and on resize. */
function useBox(): [React.RefObject<HTMLDivElement | null>, { w: number; h: number } | null] {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const r = el.getBoundingClientRect();
      setBox((b) => (b && b.w === Math.round(r.width) && b.h === Math.round(r.height) ? b : { w: Math.round(r.width), h: Math.round(r.height) }));
    };
    read();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(read) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  return [ref, box];
}

/** The shared clock's elapsed time, stepped every 250 ms (the countdown line and the closing fade). */
function useTicking(startedAt: number): number {
  const [now, setNow] = useState(() => serverNow() - startedAt);
  useEffect(() => {
    const id = window.setInterval(() => setNow(serverNow() - startedAt), 250);
    return () => window.clearInterval(id);
  }, [startedAt]);
  return now;
}

function categoryLine(type: PuzzleType | undefined): string | null {
  if (!type) return null;
  const cat = puzzleInfo(type).category;
  const label = cat === "arcade" ? "Arcade" : pickLabel(cat as never);
  return `${label ?? "Arcade"} · ${puzzleName(type)}`;
}

export function ShowPrepare(props: ShowPrepareProps) {
  const duel = props.seats.length === 2;
  return duel ? <ShowVersus {...props} /> : <ShowLineup {...props} />;
}

/* ------------------------------------------------------------------ versus (rooms of two, rated duels) */

function ShowVersus({ startedAt, seats, roomCode, rounds, picks, firstGame, ratedMatchId, seriesLine, tv = false }: ShowPrepareProps) {
  const elapsed = useMomentElapsed(startedAt);
  const now = useTicking(startedAt);
  useRoomMomentCues(SHOW_VERSUS_SPEC, startedAt);
  const [boxRef, box] = useBox();
  const desktop = useLayoutMode() !== "phone";
  const rated = !!ratedMatchId;
  const [match, setMatch] = useState<RatedMatch | null>(null);
  useEffect(() => {
    if (!ratedMatchId) return;
    let on = true;
    void readRatedMatch(ratedMatchId).then((m) => {
      if (on) setMatch(m);
    });
    return () => {
      on = false;
    };
  }, [ratedMatchId]);

  // You first (top left on a phone, left on a computer), then your rival.
  const me = seats.find((s) => s.me) ?? seats[0]!;
  const them = seats.find((s) => s !== me)!;
  const at = (ms: number) => ms - elapsed;
  const line = (ms: number) => ({ "--show-delay": `${at(ms)}ms` }) as CSSProperties;
  const category = firstGame ? `var(--category-${puzzleInfo(firstGame).category})` : undefined;
  const head = rated
    ? [match ? `Ranked duel · ${bestOfLabel(match.bestOf)}` : "Ranked duel", categoryLine(firstGame)]
    : [seriesLine ? `Friendly best of 3 · ${seriesLine}` : `Room ${roomCode}`, `${rounds} ${rounds === 1 ? "round" : "rounds"} · ${picks}`];
  const record = match ? headToHeadLine(match.headToHead, match.them.username) : null;
  const stakes = match?.stakes ?? null;
  const bottom = rated ? `Game 1 starts in ${gameStartsInSeconds(now)} s` : `Round 1 of ${rounds} next`;

  const view = box ? versusLayout(box.w, box.h, rated, desktop, tv) : null;
  return (
    <div className="jz-show-screen" data-show="versus" data-rated={rated ? "" : undefined} data-tv={tv ? "" : undefined} aria-label="Duel starting">
      <div className="jz-show-stage">
        <StageBackdrop mode="versus" a={me.colour} b={them.colour} {...(category ? { category } : {})} wide={desktop} rated={rated} />
      </div>
      <div ref={boxRef} className="jz-show-safe">
        {view ? (
          <>
            <div className="jz-show-head jz-show-line" style={{ ...line(VERSUS.chipsAt), top: view.headY }}>
              {head.map((t, i) => (t ? <p key={i} className={i ? "jz-show-head2" : "jz-show-head1"} data-one-line>{t}</p> : null))}
            </div>
            <CardSlot className="jz-show-pos" style={{ left: view.a.x, top: view.a.y }} player={me.player} blank={!!me.coming} height={view.cardH} arrive="left" delayMs={at(VERSUS.cardsAt)} />
            <CardSlot className="jz-show-pos" style={{ left: view.b.x, top: view.b.y }} player={them.player} blank={!!them.coming} height={view.cardH} arrive="right" delayMs={at(VERSUS.cardsAt)} />
            {rated && stakes ? (
              <div className="jz-show-pos jz-show-line jz-show-stakes" data-stakes-chips style={{ ...line(VERSUS.linesAt[1]), left: view.under.a.x, top: view.under.a.y }}>
                <span className="jz-show-chip" data-win>+{stakes.win} win</span>
                <span className="jz-show-chip" data-loss>−{Math.abs(stakes.loss)} loss</span>
              </div>
            ) : null}
            {rated && record ? (
              <p className="jz-show-pos jz-show-line jz-show-note" data-head-to-head data-one-line style={{ ...line(VERSUS.linesAt[2]), ...view.under.b }}>
                {record}
              </p>
            ) : null}
            <CardArc from={view.arc.from} to={view.arc.to} width={box!.w} height={box!.h} delayMs={at(VERSUS.arcAt)} dimAtMs={at(VERSUS.arcDimAt)} />
            <GoldRule className={view.ruleGap ? "jz-show-pos jz-show-rule-gap" : "jz-show-pos"} style={view.rule} delayMs={at(VERSUS.ruleAt)} />
            <span className="jz-show-pos jz-show-vs" aria-hidden="true" style={{ "--show-delay": `${at(VERSUS.vsAt)}ms`, left: view.vs.x, top: view.vs.y } as CSSProperties}>
              VS
            </span>
            <div className="jz-show-foot jz-show-line" style={line(VERSUS.countdownAt)}>
              <p className="jz-show-note" data-show-next data-one-line>{bottom}</p>
              <span className="jz-show-bar" aria-hidden="true">
                <span style={{ "--show-delay": `${at(VERSUS.countdownAt)}ms` } as CSSProperties} />
              </span>
            </div>
            <span className="jz-show-edge" aria-hidden="true" style={{ "--show-delay": `${at(VERSUS.vsAt)}ms` } as CSSProperties} />
          </>
        ) : null}
      </div>
      <span className="jz-show-out" data-on={now >= VERSUS.fadeOutAt ? "" : undefined} aria-hidden="true" />
    </div>
  );
}

/**
 * Where everything stands, from the box (the gallery's phone and computer layouts; Joe, 1 Dec 2026: the cards larger
 * and nearer the centre, so the pair fills the screen). On a phone each card is as wide as the screen allows (12 px
 * from one edge, 28 from the other, so they still sit corner to corner) and the pair stands as one block centred on the
 * screen, the rule and VS between them; on a computer the two face each other across the middle at the card's full
 * 150 px height.
 */
export function versusLayout(w: number, h: number, rated: boolean, desktop: boolean, tv = false) {
  if ((desktop && w > 700) || tv) {
    // The TV (5 Dec 2026): the same face-to-face layout, its cards sized to the screen and VS's gap with them.
    const cardH = tv ? tvVersusCardH(w, h) : 150;
    const cw = miniWidthFor(cardH);
    const half = tv ? Math.round(cardH * 0.45) : 60;
    const y = Math.round((h - cardH) / 2);
    const ax = Math.round(w / 2 - half - cw);
    const bx = Math.round(w / 2 + half);
    return {
      headY: tv ? Math.round(h * 0.07) : 40,
      cardH,
      a: { x: ax, y },
      b: { x: bx, y },
      under: { a: { x: ax + 16, y: y + cardH + 14 }, b: { left: bx, width: cw - 16, top: y + cardH + 14, textAlign: "right" as const } },
      arc: { from: { x: ax + cw, y: y + cardH / 2 }, to: { x: bx, y: y + cardH / 2 } },
      rule: { left: ax, width: bx + cw - ax, top: y - (tv ? Math.round(cardH * 0.18) : 40) },
      vs: { x: Math.round(w / 2), y: Math.round(y + cardH / 2 - (tv ? 60 : 26)) },
      /* The rule runs above the cards here, clear of VS. */
      ruleGap: false,
    };
  }
  const cardH = Math.min(150, Math.floor(((w - 40) * 112) / 300));
  const cw = miniWidthFor(cardH);
  // The gap round the rule grows with the screen; a rated duel's stakes chips sit under your card, above the rule.
  const gap = Math.round(Math.max(44, Math.min(64, h * 0.07)));
  const gapA = rated ? gap + 34 : gap;
  const block = 2 * cardH + gapA + gap;
  const yA = Math.max(56, Math.round((h - block) / 2) - 8);
  const yV = yA + cardH + gapA;
  const yB = yV + gap;
  const ax = 12;
  const bx = Math.max(12, w - cw - 12);
  return {
    headY: Math.round(h * 0.02),
    cardH,
    a: { x: ax, y: yA },
    b: { x: bx, y: yB },
    under: { a: { x: ax + 16, y: yA + cardH + 10 }, b: { left: bx, width: cw - 16, top: yB + cardH + 12, textAlign: "right" as const } },
    arc: { from: { x: w / 2, y: yA + cardH + (rated ? 40 : 6) }, to: { x: w / 2, y: yB - 6 } },
    rule: { left: 20, width: w - 40, top: yV },
    vs: { x: Math.round(w / 2), y: yV - 30 },
    /* The rule crosses VS: a small gap either side of the letters (Joe, 1 Dec 2026). */
    ruleGap: true,
  };
}

/* ------------------------------------------------------------------ the lineup (three or more) */

function ShowLineup({ startedAt, seats, roomCode, rounds, firstGame, tv = false }: ShowPrepareProps) {
  const elapsed = useMomentElapsed(startedAt);
  const now = useTicking(startedAt);
  useRoomMomentCues(SHOW_LINEUP_SPEC, startedAt);
  const mode = useLayoutMode();
  const wide = mode !== "phone";
  const fit = tv && typeof window !== "undefined" ? tvLineupLayout(seats.length, window.innerWidth, window.innerHeight) : null;
  const h = fit?.cardH ?? lineupCardHeight(seats.length, wide);
  const cols = fit?.cols ?? (wide ? 3 : 2);
  const at = (ms: number) => ms - elapsed;
  const line = (ms: number) => ({ "--show-delay": `${at(ms)}ms` }) as CSSProperties;
  return (
    <div className="jz-show-screen" data-show="lineup" data-tv={tv ? "" : undefined} aria-label="Duel starting">
      <div className="jz-show-stage">
        <StageBackdrop
          mode="versus"
          a={(seats.find((s) => s.me) ?? seats[0])!.colour}
          {...(firstGame ? { b: `var(--category-${puzzleInfo(firstGame).category})` } : {})}
          wide={wide}
        />
      </div>
      <div className="jz-show-safe jz-show-lineup" style={{ "--lineup-cols": cols, "--lineup-card-w": `${miniWidthFor(h)}px` } as CSSProperties}>
        <div className="jz-show-line jz-show-lineup-head" style={line(LINEUP.headAt)}>
          <p className="jz-show-head1" data-one-line>Room {roomCode}</p>
          <p className="jz-show-title" data-one-line>
            {seats.length} players · {rounds} {rounds === 1 ? "round" : "rounds"}
          </p>
        </div>
        <GoldRule className="jz-show-lineup-rule" delayMs={at(LINEUP.ruleAt)} />
        <div className="jz-show-lineup-grid" data-lineup-count={seats.length}>
          {seats.map((s, i) => (
            <CardSlot key={s.slot} player={s.player} blank={!!s.coming} height={h} arrive="left" delayMs={at(LINEUP.cardsAt + i * LINEUP.gapMs)} />
          ))}
        </div>
        <p className="jz-show-line jz-show-note" data-show-next data-one-line style={line(LINEUP.nextAt)}>
          Round 1 of {rounds} next
        </p>
      </div>
      <span className="jz-show-out" data-on={now >= LINEUP.fadeOutAt ? "" : undefined} aria-hidden="true" />
    </div>
  );
}

