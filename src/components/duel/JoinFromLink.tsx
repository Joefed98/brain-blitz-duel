import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { fetchRoomPreview, joinRoomByCode, type RoomPreview } from "@/lib/duel/api";
import { getStoredName, setStoredName } from "@/lib/duel/session";
import { nameOrGenerated } from "@/components/account/generatedName";
import {
  isShareRef,
  noteShareLobbyArrival,
  shareHomeSearch,
  shareLinkJoinable,
} from "@/lib/share/shareRef";
import { unlockAudio } from "@/lib/sound";

import { ErrorState } from "@/components/app/ErrorState";
import { LoadFailed } from "@/components/app/LoadFailed";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { useTermsFirst } from "@/components/beta/useTermsFirst";

import { Button, Input, LoadingMark, SkeletonPage } from "@/design/components";
import { GUEST_NAME_MAX } from "@/lib/names/username";
import { NameSuggestions, reasonFrom, suggestionsFrom } from "@/components/account/AccountParts";
import { useAccountName } from "@/lib/account/accountApi";

/**
 * Someone opened a room link but isn't in the room. While the room is in its
 * lobby they only give a display name (remembered on this device) and join
 * through the same joinRoomByCode server function as the home screen. Once
 * the game has started, the page says so and offers Home.
 *
 * A shared result's link (?ref=share, lib/share) is decided here, when it's opened: while the
 * newcomer can join they get the lobby's join (counted as a lobby arrival); otherwise they're sent
 * to the home, where the Play tab's welcome card greets them, never to "This game has finished".
 */
export function JoinFromLink({
  roomCode,
  onJoined,
}: {
  roomCode: string;
  onJoined: () => Promise<void>;
}) {
  const navigate = useNavigate();
  const [preview, setPreview] = useState<RoomPreview | null>(null);
  // The lookup itself failed (journeys B5): that is not "Room not found".
  const [lookupFailed, setLookupFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // The beta terms come at the Join tap, after the room is known to be one that can be joined (journeys B3).
  const terms = useTermsFirst();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pre-filled with a generated name when none is stored yet (P3, 22 Nov 2026: one tap to join).
  useEffect(() => setName(nameOrGenerated(getStoredName())), []);
  useEffect(() => {
    let cancelled = false;
    setLookupFailed(false);
    void fetchRoomPreview(roomCode)
      .then((found) => !cancelled && setPreview(found))
      .catch(() => !cancelled && setLookupFailed(true));
    return () => {
      cancelled = true;
    };
  }, [roomCode, attempt]);

  // A shared link: the lobby's join while there's a seat, else the home and its welcome card.
  const shared = typeof window !== "undefined" && isShareRef(window.location.search);
  const redirect = !!preview && shared && !shareLinkJoinable(preview);
  const decided = useRef(false);
  useEffect(() => {
    if (!preview || !shared || decided.current) return;
    decided.current = true;
    if (redirect)
      void navigate({ to: "/", search: shareHomeSearch(roomCode) as never, replace: true });
    else noteShareLobbyArrival(roomCode);
  }, [preview, shared, redirect, navigate, roomCode]);

  // A refused name's three suggestions (names.server.ts); a signed-in player joins under their username.
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const accountName = useAccountName();
  const join = async () => {
    setSuggestions([]);
    const trimmed = (accountName ?? name).trim();
    if (!trimmed) {
      setError("Enter a display name.");
      return;
    }
    unlockAudio();
    setBusy(true);
    setError(null);
    try {
      setStoredName(trimmed);
      await joinRoomByCode(roomCode, trimmed, "link");
      await onJoined();
    } catch (err) {
      setBusy(false);
      setSuggestions(suggestionsFrom(err));
      setError(err instanceof Error ? reasonFrom(err.message) : "That didn’t work. Try again.");
    }
  };

  // Agreed already: join at once; else the terms first, then the join.
  const joinWithTerms = () => {
    if (!(accountName ?? name).trim()) {
      setError("Enter a display name.");
      return;
    }
    terms.guard(() => void join());
  };

  const home = (
    <Button
      variant="secondary"
      size={52}
      block
      onClick={() => void navigate({ to: "/" })}
      className="max-w-xs"
    >
      Home
    </Button>
  );

  // The terms stand on their own screen; every other state sits in the room link's centred shell.
  if (terms.screen) return <>{terms.screen}</>;
  const shell = (node: React.ReactNode) => (
    <PhoneShell skin="room">
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">{node}</div>
    </PhoneShell>
  );

  if (lookupFailed && !preview)
    return shell(
      <LoadFailed
        title="Couldn’t check this room"
        body="Check your signal, then try again."
        code="room_lookup_failed"
        onRetry={() => {
          setPreview(null);
          setAttempt((n) => n + 1);
        }}
      />,
    );

  if (!preview || redirect) return shell(<SkeletonPage label="Loading room" rows={2} card />);

  if (!preview.found) {
    return shell(
      // The shared not-found layout (wave 1, X2): try another code, or Back home.
      <ErrorState
        title="Room not found"
        body={`No room has the code ${roomCode}. Check it with your friend, or try another.`}
        codeBox
      />,
    );
  }

  if (preview.state !== "lobby") {
    const [title, line] =
      preview.state === "playing"
        ? [
            "This game’s already started.",
            "Join the next one when the host plays again.",
          ]
        : preview.state === "finished"
          ? ["This game has finished", "Ask the host to play again, then reopen the link."]
          : ["This room is closed", "The host closed it."];
    return shell(
      <>
        <p className="rs-code">{roomCode}</p>
        <h1 className="jz-text-title font-extrabold">{title}</h1>
        <p className="jz-text-label text-muted-foreground">{line}</p>
        {home}
      </>,
    );
  }

  // The host locked the room, or removed someone (26 Dec 2026): only players with a seat come in.
  if (preview.locked)
    return shell(
      <>
        <p className="rs-code">{roomCode}</p>
        <h1 className="jz-text-title font-extrabold">This room is locked</h1>
        <p className="jz-text-label text-muted-foreground">Ask the host to open it, then reopen the link.</p>
        {home}
      </>,
    );

  const full = preview.playerCount >= preview.maxPlayers;
  return shell(
    <form
      className="flex w-full max-w-xs flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        joinWithTerms();
      }}
    >
      <div>
        <p className="rs-meta">You’re invited to room</p>
        <p className="rs-code mt-2">{roomCode}</p>
        <p className="rs-meta mt-2">
          {preview.playerCount} of {preview.maxPlayers} players
        </p>
      </div>
      <div className="flex flex-col gap-2 text-left">
        <label
          htmlFor="link-name"
          className="pl-1 jz-text-caption font-semibold text-muted-foreground"
        >
          Display name
        </label>
        <Input
          id="link-name"
          value={accountName ?? name}
          readOnly={accountName !== null}
          autoFocus={accountName === null}
          maxLength={GUEST_NAME_MAX}
          placeholder="Your name"
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      {error && <p className="jz-text-label text-warn">{error}</p>}
      <NameSuggestions
        names={suggestions}
        onPick={(picked) => {
          setName(picked);
          setError(null);
          setSuggestions([]);
        }}
      />
      <Button
        variant="gold"
        size={60}
        block
        type="submit"
        disabled={busy || full}
      >
        {busy ? (
          <>
            <span>Joining</span>
            <LoadingMark />
          </>
        ) : full ? (
          "Room’s full"
        ) : (
          "Join room"
        )}
      </Button>
      <Button
        variant="secondary"
        size={52}
        block
        onClick={() => void navigate({ to: "/" })}
      >
        Home
      </Button>
    </form>,
  );
}
