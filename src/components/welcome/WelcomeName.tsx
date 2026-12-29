/**
 * The welcome's name sheet (signed, 25 Dec 2026): up only after the first game, over its result. The name is one the app
 * made up; "Keep this name" keeps it, or the one typed over it. The server checks a name when a room or the Daily is
 * joined, as it always has.
 */
import { useEffect, useId, useRef, useState } from "react";

import { generatedGuestName } from "@/components/account/generatedName";
import { useDailyStatus } from "@/components/daily/DailyCard";
import { Button, Icon } from "@/design/components";
import { getStoredName, setStoredName } from "@/lib/duel/session";
import { cleanDisplayText, cutCodePoints } from "@/lib/names/fold";
import { GUEST_NAME_MAX } from "@/lib/names/username";
import { useRatedPlayOpen } from "@/lib/rated/ratedApi";

import { fetchNextPictures, type NextCard } from "./WelcomeNext";

function keep(name: string): void {
  try {
    setStoredName(name);
  } catch {
    /* storage blocked: the name lasts as long as the app is open, as everywhere else */
  }
}

/** The name kept on this phone, or a made-up one, kept at once: a player who closes the app now still has it. */
function firstName(): string {
  try {
    const stored = getStoredName().trim();
    if (stored) return stored;
  } catch {
    /* storage blocked: a new one */
  }
  const name = generatedGuestName();
  keep(name);
  return name;
}

/** The keyboard's height over the page while the field is being typed in (as the room's chat sheet, RoomChat.tsx). */
function useKeyboard(typing: boolean): number {
  const [up, setUp] = useState(0);
  useEffect(() => {
    const visual = window.visualViewport;
    if (!typing || !visual) return setUp(0);
    const read = () => {
      const open = visual.scale <= 1.05 && window.innerHeight - visual.height > 120;
      setUp(open ? Math.max(0, window.innerHeight - visual.height - visual.offsetTop) : 0);
    };
    read();
    visual.addEventListener("resize", read);
    visual.addEventListener("scroll", read);
    return () => {
      visual.removeEventListener("resize", read);
      visual.removeEventListener("scroll", read);
    };
  }, [typing]);
  return up;
}

export function WelcomeName({ score, onKeep }: { /** The first game's stored score; null when it isn't here yet. */ score: number | null; onKeep: (name: string, cards: NextCard[]) => void }) {
  const [name, setName] = useState(firstName);
  const [typing, setTyping] = useState(false);
  const up = useKeyboard(typing);
  const id = useId();
  const sheet = useRef<HTMLDivElement | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  // The game and its result behind are a picture now: nothing there can be tapped, reached or read.
  useEffect(() => {
    const behind = document.querySelector<HTMLElement>("[data-round-layout]");
    behind?.setAttribute("inert", "");
    sheet.current?.focus({ preventScroll: true });
    return () => behind?.removeAttribute("inert");
  }, []);
  // What "What next?" may show is found out here, so it opens whole: only what this player can open today.
  const ranked = useRatedPlayOpen();
  const daily = useDailyStatus();
  useEffect(fetchNextPictures, []);
  const clean = cutCodePoints(cleanDisplayText(name), GUEST_NAME_MAX);
  const submit = () => {
    if (!clean) return;
    keep(clean);
    onKeep(clean, [...(ranked ? ["ranked" as const] : []), "friends", ...(daily.settled && !daily.status?.available ? [] : ["daily" as const])]);
  };
  return (
    <div className="wl-name" data-skin="play" data-welcome="name" data-typing={typing ? "" : undefined}>
      <div aria-hidden="true" className="wl-name-back" />
      <div ref={sheet} role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} tabIndex={-1} className="wl-name-sheet" style={up ? { bottom: up } : undefined}>
        <div className="wl-name-head">
          {score === null ? null : (
            <span className="wl-plate" data-welcome-score="">
              {score}
            </span>
          )}
          <h2 id={`${id}-title`}>
            {score === null ? "Your first game." : "Your first score."}
            <br />
            Put a name on it.
          </h2>
        </div>
        <label className="wl-field">
          <span className="wl-field-label">Your name</span>
          <input
            ref={input}
            value={name}
            data-welcome-name-input=""
            autoComplete="off"
            autoCapitalize="words"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            onFocus={(e) => {
              setTyping(true);
              e.currentTarget.select();
            }}
            onBlur={() => setTyping(false)}
            onChange={(e) => setName(Array.from(e.target.value).slice(0, GUEST_NAME_MAX).join(""))}
            onKeyDown={(e) => {
              // The keyboard's Done puts it away; the button keeps the name.
              if (e.key === "Enter" && !e.nativeEvent.isComposing) e.currentTarget.blur();
            }}
          />
          {typing ? (
            <span className="wl-field-count">{`${Array.from(name).length} of ${GUEST_NAME_MAX}`}</span>
          ) : (
            <Icon name="edit" size={20} />
          )}
        </label>
        {typing ? null : <p className="wl-name-why">We made this one up. Keep it, or tap to change it.</p>}
        {/* The press comes before the field's blur puts the helper line back, so the button can't move from under it. */}
        <Button variant="gold" size={44} block disabled={!clean} onPointerDown={(e) => e.preventDefault()} onClick={submit} data-welcome-keep="">
          Keep this name
        </Button>
      </div>
    </div>
  );
}
