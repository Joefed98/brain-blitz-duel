import { useRoomHiddenOutside } from "@/components/duel/RoomPlayer";
import { FitName } from "@/design/identity";
import { useEffect, useMemo, useRef, useState } from "react";

import { APP_URL } from "@/config/appUrl";
import { roomShareData, type RoomShareData } from "@/lib/share/roomShare";
import { shareCardFile, type ShareCard } from "@/lib/share/cards";
import {
  shareMethod,
  shareResult,
  type ShareOutcome,
  type ShareResultInput,
} from "@/lib/share/shareResult";
import { noteShareFinish, sendShareEvent, type ShareRecorder } from "@/lib/share/shareRef";
import type { DuelPlayerRow, DuelRow, RoundResultRow } from "@/lib/duel/types";
import { Button, type ButtonSize } from "@/design/components";
import { playCueSlot } from "@/lib/sound";

import { ShareSheet, type ShareFormat } from "./ShareSheet";

/** How long "Copied" shows after the clipboard fallback. */
export const COPIED_MS = 2000;

function ShareGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" aria-hidden="true">
      <path
        d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * The share card as a PNG file (stage 8 PR 6), drawn when the screen opens so a tap can attach it (iOS opens the
 * system sheet only straight from a tap); redrawn only when what the card shows changes. Null while it draws.
 */
export function useShareCardFile(card: ShareCard | null | undefined, name: string): File | null {
  const [image, setImage] = useState<File | null>(null);
  const key = card ? JSON.stringify(card) : "";
  useEffect(() => {
    if (!card) return setImage(null);
    let live = true;
    void shareCardFile(card, name).then(
      (file) => live && setImage(file),
      () => undefined,
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, name]);
  return image;
}

const PLAIN: { size: ButtonSize; block: boolean } = { size: 44, block: true };

/**
 * A Share button for any result (shareResult): "Copied" after the clipboard fallback. The skin's teal button,
 * uppercase, one line, 48 px tall. `onTap` is told which route the share takes before it opens (the beta count).
 *
 * With a `card` (stage 8 PR 6) the tap opens the share sheet: the card as its preview, Card or Link, then Share,
 * which opens the system sheet (the image attached for Card). Without one it shares straight away, as before.
 */
export function ShareResultButton({
  input,
  card,
  cardName = "result",
  onTap,
  className = "",
  label = "Share",
  linkPrefix,
  fitLabel = false,
  variant = "secondary",
  plain = false,
}: {
  input: ShareResultInput;
  /** The share card (opens the share sheet). */
  card?: ShareCard | null;
  /** The card file's name after its kind ("KQ7D"). */
  cardName?: string;
  onTap?: (method: "native" | "copy") => void;
  className?: string | undefined;
  /** The button's word ("Share"; a friend challenge's "Challenge someone else"). */
  label?: string;
  /** What goes before the link in the text (shareText's "Play: " when absent). */
  linkPrefix?: string;
  /** A label with a player's name in it, drawn whole and shrunk to fit, never "…" (FitName; the rated "Challenge Sam"). */
  fitLabel?: boolean;
  /** The button's face: secondary everywhere but the Daily's results grid, where Share is the gold action. */
  variant?: "gold" | "secondary" | undefined;
  /** A full-width action that is its word alone (the Daily Puzzle's card, 25 Dec 2026). */
  plain?: boolean | undefined;
}) {
  const [copied, setCopied] = useState(false);
  const [sheet, setSheet] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const drawn = useShareCardFile(card, cardName);
  const image = card ? drawn : (input.image ?? null);
  const send = (withImage: boolean) => {
    onTap?.(shareMethod());
    const base = linkPrefix === undefined ? input : { ...input, linkPrefix };
    // No await before shareResult: iOS opens the system sheet only straight from the tap.
    void shareResult({ ...base, image: withImage ? image : null }).then((outcome: ShareOutcome) => {
      if (outcome !== "copied") {
        if (outcome === "shared") setSheet(false);
        return;
      }
      // N107 (Lane D, group 3): the "Copied" moment's sound, once, as the label turns.
      playCueSlot("moment.ui.copied");
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), COPIED_MS);
    });
  };
  return (
    <>
      <Button
        variant={variant}
        {...(plain ? PLAIN : null)}
        data-share-button
        data-share-image={image ? "ready" : "none"}
        onClick={() => (card ? setSheet(true) : send(true))}
        className={`min-w-0 flex-1 ${className}`}
      >
        {plain ? null : <ShareGlyph />}
        {fitLabel ? (
          <span aria-live="polite" className="jz-fit-live">
            <FitName className="jz-fit-label" text={copied && !card ? "Copied" : label} />
          </span>
        ) : (
          <span aria-live="polite">{copied && !card ? "Copied" : label}</span>
        )}
      </Button>
      {card ? (
        <ShareSheet
          open={sheet}
          onClose={() => setSheet(false)}
          image={image}
          kind={card.kind}
          busyLabel={copied ? "Copied" : null}
          onShare={(format: ShareFormat) => send(format === "card")}
        />
      ) : null}
    </>
  );
}

/**
 * The final screen's Share (Podium and FinalResult): the room's text, link and results card
 * (roomShare.ts), the card drawn as soon as the screen opens so a tap can attach it. It also
 * records the beta counts: the tap (room, place) and, for a device that came from a shared link,
 * its first finished room (shareRef.ts).
 */
export function RoomShareButton({
  duel,
  players,
  results,
  me,
  record = sendShareEvent,
  className,
}: {
  duel: DuelRow;
  players: readonly DuelPlayerRow[];
  results: RoundResultRow[];
  me: DuelPlayerRow;
  record?: ShareRecorder;
  className?: string | undefined;
}) {
  // One identity everywhere (Joe, 13 Nov 2026): the image leaves the room, so hidden players read "Hidden player" on it.
  const hiddenSlots = useRoomHiddenOutside();
  const data: RoomShareData = useMemo(
    () =>
      roomShareData({
        duel,
        players,
        results,
        me,
        origin: APP_URL,
        hiddenSlots,
      }),
    [duel, players, results, me, hiddenSlots],
  );
  const finishKey = `${data.duelId}:${data.gameIndex}`;
  useEffect(() => {
    noteShareFinish(data, record);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishKey]);

  return (
    <ShareResultButton
      className={className}
      input={{ title: data.title, lines: data.lines, link: data.link }}
      card={data.card}
      cardName={data.roomCode}
      onTap={(method) =>
        record({
          event: "share_tap",
          source: "room",
          duelId: data.duelId,
          gameIndex: data.gameIndex,
          roomCode: data.roomCode,
          place: data.place,
          players: data.players,
          rounds: data.rounds,
          method,
        })
      }
    />
  );
}
