/**
 * The welcome's first screen: "Puzzle or arcade?", two big cards built from the games' own pieces (signed, 25 Dec 2026).
 * It stays up while the picked game is dealt, and says so on the card; a slow or failed deal keeps it up with a note. Under
 * the cards (27 Dec 2026): a way to Rooms for someone with a code, Skip, and the terms line a tap on a card agrees to.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import { FitText } from "@/components/app/FitText";
import { TermsLine } from "@/components/beta/TermsGate";
import { AppWordmark } from "@/components/brand/AppWordmark";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { LOAD_ESCAPE_MS } from "@/components/practice/MakingPuzzle";
import { AscendCoin } from "@/components/puzzles/ascend/AscendClimb";
import { Button, LoadingLine } from "@/design/components";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { WELCOME_GAMES, type WelcomeKind } from "@/lib/firstOpen";

import { holdForLesson, lessonDrawn } from "./held";
import { drawnPictures } from "./pictures";
import { WELCOME_BLOCKS } from "./welcomeArt.data";

const CARDS: readonly { kind: WelcomeKind; title: string; say: string }[] = [
  { kind: "puzzle", title: "Puzzle", say: "Tap the numbers in order" },
  { kind: "arcade", title: "Arcade", say: "Drop blocks to fill rows" },
];

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** Three coins found and the next one in view: [number, from the left, up from the foot], on a tall and a short phone. */
const COINS = [
  { n: 1, at: "62px", tall: 87, short: 52 },
  { n: 2, at: "146px", tall: 145, short: 75 },
  { n: 3, at: "230px", tall: 93, short: 50 },
  { n: 4, at: "calc(100% - 46px)", tall: 181, short: 118 },
];
/** The well's two bottom rows (0: the gap), and the bar coming down over it. */
const ROWS = ["1672267045", "1772266055"];
const GAP = 7;

function CoinsArt({ short }: { short: boolean }) {
  return (
    <span aria-hidden="true" data-skin-off="" className="wl-art">
      <span className="wl-art ascend-field is-picture wl-coins">
        {COINS.map((c) => (
          <span key={c.n} className="wl-coin" style={{ "--at": c.at, "--up": `${short ? c.short : c.tall}px` } as Vars}>
            <AscendCoin n={c.n} state={c.n < 4 ? "done" : "todo"} size={short ? 86 : 97} />
          </span>
        ))}
      </span>
    </span>
  );
}

function BlocksArt() {
  const block = (value: string | number, row: number, col: number, bar = false) => (
    <img key={`${row}:${col}`} src={WELCOME_BLOCKS[Number(value)]} alt="" draggable={false} data-bar={bar ? "" : undefined} className="wl-block" style={{ "--row": row, "--col": col } as Vars} />
  );
  return (
    <span aria-hidden="true" data-skin-off="" className="wl-art">
      <span className="wl-trail" />
      {ROWS.flatMap((row, r) => [...row].map((value, c) => (value === "0" ? null : block(value, r, c))))}
      {[2, 3, 4, 5].map((row) => block(1, row, GAP, true))}
    </span>
  );
}

const SHORT = "(max-height: 700px)";

export function WelcomeChoice({ loading, notice, onPick, onAgain, onRoom, onSkip, onSignIn, onDrawn }: {
  /** The card whose game is being dealt. */
  loading: WelcomeKind | null;
  /** Why the last deal didn't come. */
  notice: string | null;
  onPick: (kind: WelcomeKind) => void;
  /** Asks for the same deal again. */
  onAgain: () => void;
  /** "Got a room code?" */
  onRoom: () => void;
  onSkip: () => void;
  onSignIn: () => void;
  /** The screen is on the page, its pictures decoded. */
  onDrawn: () => void;
}) {
  const root = useRef<HTMLDivElement | null>(null);
  const [short] = useState(() => window.matchMedia(SHORT).matches);
  const [slow, setSlow] = useState(false);
  const drawn = useRef(onDrawn);
  drawn.current = onDrawn;
  useEffect(() => {
    void drawnPictures(root.current).then(() => drawn.current());
  }, []);
  useEffect(() => {
    setSlow(false);
    if (!loading) return;
    const timer = window.setTimeout(() => setSlow(true), LOAD_ESCAPE_MS);
    return () => window.clearTimeout(timer);
  }, [loading]);
  // It stays, as a picture, until the lesson's board is drawn under it (held.ts): never a blank screen between.
  useLayoutEffect(
    () => () => {
      if (root.current) holdForLesson(root.current);
      // Left for somewhere else (Sign in): nothing is held.
      queueMicrotask(() => {
        if (!document.querySelector("[data-welcome-lesson]")) lessonDrawn();
      });
    },
    [],
  );
  const note = notice ?? (loading && slow ? "This is taking longer than usual." : null);
  return (
    <PhoneShell bare slate results skin="play">
      <div ref={root} className="wl-page" data-welcome="choice">
        <div className="wl-top">
          <AppWordmark />
          <button type="button" className="wl-signin" onClick={onSignIn} data-welcome-signin="">
            Sign in
          </button>
        </div>
        <FitText as="h1" min={20} className="wl-title">
          Puzzle or arcade?
        </FitText>
        {CARDS.map(({ kind, title, say }) => (
          <button
            key={kind}
            type="button"
            className="wl-card"
            data-card={kind}
            data-aside={loading && loading !== kind ? "" : undefined}
            aria-busy={loading === kind || undefined}
            onClick={() => {
              // A second tap while its game is on the way changes nothing.
              if (loading !== kind) onPick(kind);
            }}
          >
            {kind === "puzzle" ? <CoinsArt short={short} /> : <BlocksArt />}
            <span className="wl-words">
              <b className="wl-kind">{title}</b>
              <span className="wl-say">
                <b>{gameDisplayName(WELCOME_GAMES[kind])}</b>
                {say}
              </span>
              {loading === kind ? (
                <span className="wl-getting" data-welcome-getting="">
                  <LoadingLine label="Getting your game" size={24} />
                </span>
              ) : null}
            </span>
          </button>
        ))}
        <div className="wl-foot">
          {note ? (
            <div className="wl-note" data-welcome-note="">
              <p role="status">{note}</p>
              <Button variant="secondary" size={48} onClick={onAgain}>
                Try again
              </Button>
            </div>
          ) : null}
          <div className="wl-ways">
            <button type="button" className="wl-way" onClick={onRoom} data-welcome-room="">
              Got a room code? <b>Join a room</b>
            </button>
            <button type="button" className="wl-way" onClick={onSkip} data-welcome-skip="">
              <b>Skip</b>
            </button>
          </div>
          <TermsLine />
        </div>
      </div>
    </PhoneShell>
  );
}
