/**
 * The welcome's first screen: "Puzzle or arcade?", two big cards built from the games' own pieces (signed, 25 Dec 2026).
 * It stays up while the picked game is dealt, and says so on the card; a slow or failed deal keeps it up with a note. Under
 * the cards (27 Dec 2026): a way to Rooms for someone with a code, Skip, and the terms line a tap on a card agrees to.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { FitText } from "@/components/app/FitText";
import { TermsLine } from "@/components/beta/TermsGate";
import { AppWordmark } from "@/components/brand/AppWordmark";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { LOAD_ESCAPE_MS } from "@/components/practice/MakingPuzzle";
import { ChoiceCards } from "@/components/nav/FirstChoice";
import { Button } from "@/design/components";
import { type WelcomeKind } from "@/lib/firstOpen";

import { holdForLesson, lessonDrawn } from "./held";
import { drawnPictures } from "./pictures";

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
  const [slow, setSlow] = useState(false);
  const first = useRef(true);
  const handed = useRef(false);
  // Consume at most once, through the same actions as a tap after hydration.
  useLayoutEffect(() => {
    if (!first.current) return;
    first.current = false;
    const html = document.documentElement;
    if (!html.hasAttribute("data-first-choice-ready")) return;
    handed.current = true;
    html.setAttribute("data-first-choice-handed", "");
    const pick = html.getAttribute("data-first-pick");
    html.removeAttribute("data-first-pick");
    html.removeAttribute("data-first-choice-ready");
    onDrawn();
    if (pick === "puzzle" || pick === "arcade") onPick(pick);
    else if (pick === "room") onRoom();
    else if (pick === "signin") onSignIn();
    else if (pick === "skip") onSkip();
  }, [onDrawn, onPick, onRoom, onSignIn, onSkip]);
  const drawn = useRef(onDrawn);
  drawn.current = onDrawn;
  useEffect(() => {
    if (handed.current) return;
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
        <ChoiceCards loading={loading} onPick={onPick} />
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
