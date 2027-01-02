import { useState } from "react";

import { nameOrGenerated } from "@/components/account/generatedName";
import { useShareCardFile } from "@/components/share/ShareResultButton";
import { ShareSheet, type ShareFormat } from "@/components/share/ShareSheet";
import { APP_URL } from "@/config/appUrl";
import { Button, Icon, LoadingMark } from "@/design/components";
import { useAccountName } from "@/lib/account/accountApi";
import { APP_NAME } from "@/lib/brand";
import { puzzleName } from "@/lib/duel/catalogue";
import { challengeFromResult } from "@/lib/duel/challengeApi";
import { noteMyChallenge } from "@/lib/duel/challengeRecord";
import { oneGameLink, type OneGameSource } from "@/lib/duel/oneGameChallenge";
import { rememberedLook } from "@/lib/duel/playerLook";
import { getStoredName } from "@/lib/duel/session";
import type { PuzzleType } from "@/lib/duel/types";
import { seatColour, sharePlayer } from "@/lib/share/roomShare";
import { shareResult } from "@/lib/share/shareResult";

import { challengeCard } from "./ChallengeShare";

/**
 * "Challenge a friend" on a result (stage 8 PR 8; Joe, 4 Dec 2026): the practice reveal beside Play again, a room or
 * rated round's reveal once the round stops taking answers, and the Daily's results once the day has closed. A
 * secondary button, never gold. The tap makes (or finds) the one-game challenge for this player's own stored result,
 * then opens the share sheet with the challenge card and the /c/<CODE> link. A refusal shows its line under it.
 */
export function ChallengeAFriendButton({
  source,
  type,
  score,
  size = 44,
  short = false,
  className = "",
}: {
  source: OneGameSource;
  type: PuzzleType;
  score: number;
  size?: 36 | 44;
  /** "Challenge" on screen, "Challenge a friend" to screen readers: practice's three-button row on a phone. */
  short?: boolean;
  className?: string;
}) {
  const accountName = useAccountName();
  const [state, setState] = useState<{ kind: "idle" | "busy" } | { kind: "ready"; code: string } | { kind: "error"; message: string }>({
    kind: "idle",
  });
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const name = accountName ?? nameOrGenerated(getStoredName());
  const look = rememberedLook();
  const game = puzzleName(type);
  const link = state.kind === "ready" ? oneGameLink(APP_URL, state.code) : null;
  const card = link
    ? challengeCard({ link, kind: "invite", total: score, rounds: 1, place: null, games: [type], top: [], player: sharePlayer(name, seatColour(look.colour), false) })
    : null;
  const image = useShareCardFile(card, state.kind === "ready" ? state.code : "challenge");
  const tap = () => {
    if (state.kind === "ready") return setOpen(true);
    if (state.kind === "busy") return;
    setCopied(false);
    setState({ kind: "busy" });
    void challengeFromResult(source, name, { colour: look.colour ?? null, icon: look.icon ?? null }).then(
      (made) => {
        if (!made.ok) return setState({ kind: "error", message: made.message });
        noteMyChallenge(made.code);
        setState({ kind: "ready", code: made.code });
        setOpen(true);
      },
      () => setState({ kind: "error", message: "Can’t reach us. Try again." }),
    );
  };
  const send = (format: ShareFormat) => {
    if (!link) return;
    // No await before shareResult: iOS opens the system sheet only straight from the tap.
    void shareResult({
      title: `${APP_NAME} challenge`,
      lines: [`I scored ${score} on ${game}. Can you beat it?`],
      link,
      linkPrefix: "\n",
      image: format === "card" ? image : null,
    }).then((outcome) => {
      if (outcome === "shared") setOpen(false);
      if (outcome === "copied") setCopied(true);
    });
  };
  return (
    <>
      <Button
        variant="secondary"
        size={size}
        data-challenge-friend={state.kind}
        disabled={state.kind === "busy"}
        onClick={tap}
        className={`whitespace-nowrap ${className}`}
      >
        {state.kind === "busy" ? (
          <LoadingMark label="Loading" />
        ) : (
          <>
            <Icon name="challenge" size={18} className="-m-px shrink-0" /> {state.kind === "error" ? (
              "Try again"
            ) : short ? (
              <>
                Challenge<span className="sr-only"> a friend</span>
              </>
            ) : (
              // One label to screen readers; the reveal's head keeps only the words it has room for on a phone (reveal-strip.css).
              <span className="challenge-friend-label">
                Challenge<span className="challenge-friend-rest"> a friend</span>
              </span>
            )}
          </>
        )}
      </Button>
      {/* A refusal's line for screen readers; the button itself says Try again (it sits in a row it mustn't grow). */}
      {state.kind === "error" ? (
        <span role="alert" data-challenge-friend-error className="sr-only">
          {state.message}
        </span>
      ) : null}
      {card ? (
        <ShareSheet open={open} onClose={() => setOpen(false)} image={image} kind={card.kind} busyLabel={copied ? "Copied" : null} onShare={send} />
      ) : null}
    </>
  );
}
