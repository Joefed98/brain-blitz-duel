import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { fx } from "@/lib/fx";
import { haptic } from "@/lib/haptics";
import { playBlip } from "@/lib/sound";

import {
  MESSAGE_MAX_LENGTH,
  ROOM_EMOJI,
  type RoomMessageRow,
} from "@/lib/duel/chatConstants";
import { CHAT_TOAST_MS, chatToastText, shouldToast } from "@/lib/duel/chatNotice";
import { isSeat, seatKey, senderKey } from "@/lib/duel/seatKey";
import { chatToastBottom } from "@/lib/duel/chatToastPlace";
import type { RoomChatState } from "@/lib/duel/useRoomChat";
import { PLAYER_COLOURS, type PlayerLook, type PlayerLooks } from "@/lib/duel/playerLook";
import type { DuelPlayerRow } from "@/lib/duel/types";

import { RoomMiniCard } from "./RoomPlayer";
import { RoomChatButton, RoomChatSlot, RoomFooter } from "./RoomFooter";
import { ReportReasons } from "./ReportSheet";
import { MUTE_HELP, REPORT_HELP, REPORT_THANKS } from "@/lib/safety/reports";
import { QUICK_PHRASES } from "@/lib/safety/quickPhrases";
import { Button as JzButton, Chip, Icon, Input, Sheet, Toast } from "@/design/components";
import { DialogScrim } from "@/design/motion";
import { emoteCode, emoteOf, reactionEmotes } from "@/design/identity/cosmetics";
import { Emote } from "@/components/cosmetics/Emote";
import { cosmeticsOf, useCosmetics } from "@/lib/cosmetics/cosmeticsStore";

interface RoomChatProps {
  chat: RoomChatState;
  myUserId: string | null;
  /** The room's players and their colours: each message's sender gets their badge. */
  players?: DuelPlayerRow[];
  looks?: PlayerLooks;
  available?: boolean;
  screenLabel?: string;
  /**
   * Draw the chat button's own footer row (a screen without a footer). The room route passes false and
   * hands the button to each screen's RoomFooter instead (RoomChatSlot), beside its main action.
   */
  bar?: boolean;
  /**
   * Stage 3 PR 5: the one line above the composer while other players still play the round ("Sam and Jo will see these
   * when they finish."); their phones hold every message until they finish.
   */
  heldNote?: string | null;
}

/** The sender's colour for the toast's rim (the border colour when they have none). */
function playerColourHex(look: PlayerLook | undefined): string {
  return look ? PLAYER_COLOURS[look.colour]?.hex ?? "var(--border)" : "var(--border)";
}

/**
 * During a round: a small gold dot over the corner of the room's score header while chat messages
 * are unread (chatNotice.ts). No toast, sound or haptic, nothing to tap; display only.
 */
export function RoundChatDot({ unread }: { unread: number }) {
  if (unread <= 0) return null;
  return (
    <span
      data-round-chat-dot={unread}
      role="status"
      className="pointer-events-none absolute -top-0.5 right-0 z-10 block h-2 w-2 rounded-full bg-primary ring-2 ring-background"
    >
      <span className="sr-only">{unread === 1 ? "1 unread message" : `${unread} unread messages`}</span>
    </span>
  );
}

/** Floating reaction bubbles, bottom-right, fading upward over 1.5s. */
export function ReactionLayer({ chat }: { chat: RoomChatState }) {
  const seen = useRef(new Set<string>());
  useEffect(() => {
    for (const reaction of chat.reactions) {
      if (!seen.current.has(reaction.id)) {
        seen.current.add(reaction.id);
        fx.onReaction(reaction.emoji);
      }
    }
    if (seen.current.size > 100) seen.current = new Set(chat.reactions.map((r) => r.id));
  }, [chat.reactions]);
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed bottom-20 right-3 z-40 flex flex-col items-end gap-1"
    >
      {chat.reactions.map((reaction) => (
        <div key={reaction.id} className="animate-reaction-float flex items-center gap-1">
          <span className="font-mono jz-text-caption uppercase tracking-widest text-muted-foreground">
            {reaction.name}
          </span>
          {emoteOf(reaction.emoji) ? <Emote code={reaction.emoji} height={34} /> : <span className="jz-text-display leading-none">{reaction.emoji}</span>}
        </div>
      ))}
    </div>
  );
}

function MessageRow({
  message,
  mine,
  look,
  slot,
  onLongPress,
}: {
  message: RoomMessageRow;
  mine: boolean;
  /** The sender's slot, for their mini card (one identity everywhere, 13 Nov 2026). */
  slot?: number | undefined;
  look?: PlayerLook | undefined;
  onLongPress: () => void;
}) {
  const timer = useRef<number | null>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const start = (event: React.PointerEvent) => {
    stop();
    origin.current = { x: event.clientX, y: event.clientY };
    timer.current = window.setTimeout(onLongPress, 500);
  };
  const stop = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  return (
    <li
      onPointerDown={start}
      onPointerMove={(event) => {
        const from = origin.current;
        if (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) > 8) stop();
      }}
      onPointerCancel={stop}
      onPointerUp={stop}
      onPointerLeave={stop}
      onContextMenu={(event) => {
        event.preventDefault();
        onLongPress();
      }}
      // Safety (10 Nov 2026): a tap opens the same menu (mute, or a report reason: two taps to report).
      onClick={() => {
        if (!mine) onLongPress();
      }}
      className="px-1 py-1 text-left jz-text-label leading-snug"
    >
      {/* The sender's mini card (a guest's colour and initial), inline before the name. */}
      <span className="room-chat-card" data-chat-sender-card="">
        <RoomMiniCard slot={slot} look={look} name={message.sender_name} size={20} />
      </span>
      <span className={mine ? "font-semibold text-primary" : "font-semibold text-foreground"}>
        {message.sender_name}:
      </span>{" "}
      <span className={mine ? "text-primary" : "text-muted-foreground"}>{message.text}</span>
    </li>
  );
}

/** Message sheets are portalled outside screen touch/overflow ancestry. */
export function RoomChat({
  chat,
  myUserId,
  players = [],
  looks,
  available = true,
  screenLabel = "Lobby",
  bar = true,
  heldNote = null,
}: RoomChatProps) {
  const slotOf = (key: string) => players.find((p) => isSeat(p, key))?.player_slot;
  const lookOf = (userId: string) => {
    const slot = slotOf(userId);
    return slot === undefined ? undefined : looks?.get(slot);
  };
  // Wave 2 E2: every player's equipped reactions (so their emotes show), and this player's own to send.
  useCosmetics(players.map((p) => seatKey(p)));
  const myEmotes = cosmeticsOf(myUserId).reactions.flatMap((pack) =>
    reactionEmotes(pack).map((e, i) => ({ code: emoteCode(pack, i), label: e.label })),
  );
  const [text, setText] = useState("");
  const [menuFor, setMenuFor] = useState<RoomMessageRow | null>(null);
  // Safety (10 Nov 2026): after a reason is tapped the menu shows the thank-you (as the lobby's ReportSheet does)
  // and closes after 1.5 s.
  const [reported, setReported] = useState<string | null>(null);
  const closeTimer = useRef<number | null>(null);
  const openMenu = (message: RoomMessageRow | null) => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
    setReported(null);
    setMenuFor(message);
  };
  useEffect(() => () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  }, []);
  const [expanded, setExpanded] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [viewport, setViewport] = useState<{ height: number; bottom: number } | null>(null);
  const syncViewport = useRef<() => void>(() => {});
  const list = useRef<HTMLUListElement | null>(null);
  const atBottom = useRef(true);
  const [newBelow, setNewBelow] = useState(false);
  const seenCount = useRef(chat.messages.length);
  const focusScroll = useRef<{ x: number; y: number } | null>(null);
  const savedListTop = useRef(0);
  const open = available && chat.sheetOpen;
  const setSheetOpen = chat.setSheetOpen;
  // The new-message toast (chatNotice.ts): only messages that land while this screen is up and the
  // chat is available; one that arrived during a round never toasts afterwards.
  const [toast, setToast] = useState<RoomMessageRow | null>(null);
  const toastSeen = useRef<string | null>(chat.incoming?.id ?? null);
  const toastTimer = useRef<number | undefined>(undefined);
  useEffect(() => {
    const message = chat.incoming;
    if (!message || message.id === toastSeen.current) return;
    toastSeen.current = message.id;
    if (!shouldToast(message, { myUserId, chatAvailable: available, sheetOpen: open })) return;
    setToast(message);
    playBlip();
    haptic("tick");
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), CHAT_TOAST_MS);
  }, [chat.incoming, available, open, myUserId]);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);
  useEffect(() => {
    if (open || !available) setToast(null);
  }, [open, available]);
  // At the bottom, above the home bar and every control pinned there (chatToastPlace.ts).
  const toastRef = useRef<HTMLButtonElement | null>(null);
  const [toastBottom, setToastBottom] = useState<number | null>(null);
  useLayoutEffect(() => {
    if (!toast) return setToastBottom(null);
    const place = () => setToastBottom(chatToastBottom(document, window, toastRef.current));
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [toast]);

  useEffect(() => {
    setMounted(true);
    // Only this sheet follows the keyboard viewport; never resize/reset the page.
    const visual = window.visualViewport;
    const sync = () => {
      const chatInputFocused = document.activeElement?.hasAttribute("data-room-chat-input");
      // Browser chrome/zoom must not leave a keyboard-sized gap below the sheet.
      const keyboardOpen = chatInputFocused && visual && visual.scale <= 1.05 &&
        window.innerHeight - visual.height > 120;
      setViewport(keyboardOpen ? {
        height: visual.height,
        bottom: Math.max(0, window.innerHeight - visual.height - visual.offsetTop),
      } : null);
    };
    syncViewport.current = sync;
    sync();
    visual?.addEventListener("resize", sync);
    visual?.addEventListener("scroll", sync);
    return () => {
      visual?.removeEventListener("resize", sync);
      visual?.removeEventListener("scroll", sync);
    };
  }, []);
  useEffect(() => {
    if (!available) {
      setSheetOpen(false);
      setMenuFor(null);
      setExpanded(false);
    }
  }, [available, setSheetOpen]);

  const toBottom = () => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
    atBottom.current = true;
    setNewBelow(false);
  };
  useEffect(() => {
    if (!open) return;
    const el = list.current;
    if (atBottom.current) toBottom();
    else if (el) el.scrollTop = savedListTop.current;
  }, [open, expanded, viewport?.height]);
  useEffect(() => {
    const grew = chat.messages.length > seenCount.current;
    seenCount.current = chat.messages.length;
    if (!grew) return;
    if (open && atBottom.current) toBottom();
    else if (!atBottom.current) setNewBelow(true);
  }, [chat.messages.length, open]);
  const close = () => {
    savedListTop.current = list.current?.scrollTop ?? savedListTop.current;
    chat.setSheetOpen(false);
    setExpanded(false);
  };
  const submit = () => {
    const value = text.trim();
    if (!value || chat.sending) return;
    setText("");
    void chat.send(value);
  };
  const phrasesOnly = chat.mode === "quick_phrases";
  // The composer lives in the sheet (Polish batch R): the input, Send and, under them, the reactions.
  const composer = (
    <div className="flex min-w-0 shrink-0 flex-col gap-1.5">
      {heldNote ? (
        <p data-chat-held-note className="jz-text-caption text-muted-foreground">
          {heldNote}
        </p>
      ) : null}
      {phrasesOnly ? (
        // Matched with strangers (chatPolicy.ts): tap a phrase to send it.
        <div className="chat-phrases chat-scroll" data-chat-phrases data-scrollable role="group" aria-label="Quick phrases">
          {QUICK_PHRASES.map((phrase) => (
            <Chip key={phrase.id} disabled={chat.sending} onClick={() => void chat.send(phrase.id)}>
              {phrase.text}
            </Chip>
          ))}
        </div>
      ) : (
        <div className="flex h-11 min-w-0 items-center gap-2">
          <Input size={44}
            data-room-chat-input
            value={text}
            onChange={(event) => setText(event.target.value.slice(0, MESSAGE_MAX_LENGTH))}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) submit();
            }}
            maxLength={MESSAGE_MAX_LENGTH}
            placeholder="Chat…"
            aria-label="Message"
            onFocus={() => {
              focusScroll.current = { x: window.scrollX, y: window.scrollY };
              syncViewport.current();
            }}
            onBlur={() => {
              setViewport(null);
              const saved = focusScroll.current;
              focusScroll.current = null;
              if (!saved) return;
              window.setTimeout(() => {
                if (window.scrollX !== saved.x || window.scrollY !== saved.y)
                  window.scrollTo(saved.x, saved.y);
              }, 50);
            }}
            className="min-w-0 flex-1 px-3"
          />
          {/* Neutral: sending a message is not a play action (the gold rule). */}
          <JzButton
            variant="secondary"
            onClick={submit}
            disabled={chat.sending || !text.trim()}
            aria-label="Send message"
            title="Send message"
            className="w-11 shrink-0 px-0"
          >
            <Icon name="send" size={20} />
          </JzButton>
        </div>
      )}
      <div className="flex shrink-0 items-center justify-between" data-chat-reactions>
        {ROOM_EMOJI.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-label={`React ${emoji}`}
            onClick={() => void chat.react(emoji)}
            className="press flex h-11 w-11 items-center justify-center rounded-xl jz-text-heading leading-none"
          >
            {emoji}
          </button>
        ))}
      </div>
      {myEmotes.length ? (
        <div className="jz-emote-row" data-chat-emotes>
          {myEmotes.map(({ code, label }) => (
            <button
              key={code}
              type="button"
              aria-label={`React ${label}`}
              onClick={() => void chat.react(code)}
              className="press jz-emote-button"
            >
              <Emote code={code} height={30} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
  if (!available) return null;
  const sheet = (
    <Sheet
      open={open}
      onClose={close}
      title="Room messages"
      skin="room"
      repositionInputs={false}
      ownLayers="[data-chat-message-menu]"
      data={{ "data-room-chat-sheet": "", "data-expanded": String(expanded) }}
      className="min-h-0 overflow-hidden"
      style={{
        height: viewport
          ? viewport.height * (expanded ? 0.85 : 0.6)
          : expanded
            ? "85dvh"
            : "60dvh",
        bottom: viewport?.bottom ?? 0,
      }}
      header={
        <header className="flex h-12 min-h-0 shrink-0 items-center gap-2 border-b border-border px-3">
          <JzButton
            variant="quiet"
            onClick={() => (expanded ? close() : setExpanded(true))}
            className="min-w-0 flex-1 justify-between px-0"
            aria-label={expanded ? "Collapse messages" : "Expand messages"}
          >
            <span className="truncate font-bold text-foreground">Messages</span>
            <span className="jz-text-caption text-muted-foreground">{screenLabel}</span>
            {expanded ? <Icon name="collapse" size={18} className="-m-px" /> : <Icon name="expand" size={18} className="-m-px" />}
          </JzButton>
          <JzButton variant="icon" onClick={close} aria-label="Close messages" className="shrink-0">
            <Icon name="close" size={20} />
          </JzButton>
        </header>
      }
    >
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          <ul
            ref={list}
            data-scrollable
            onScroll={() => {
              const el = list.current;
              if (!el) return;
              savedListTop.current = el.scrollTop;
              atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
              if (atBottom.current) setNewBelow(false);
            }}
            className="chat-scroll h-0 min-h-0 flex-1 px-3 py-2"
          >
            {!chat.messages.length && (
              <li className="py-6 text-center jz-text-caption text-muted-foreground">Quiet in here.</li>
            )}
            {chat.messages.map((message) => (
              <MessageRow
                key={message.id}
                message={message}
                mine={(senderKey(message) ?? "") === myUserId}
                look={lookOf(senderKey(message) ?? "")}
                slot={slotOf(senderKey(message) ?? "")}
                onLongPress={() => openMenu(message)}
              />
            ))}
          </ul>
          {newBelow && (
            <JzButton variant="secondary" onClick={toBottom} className="absolute bottom-2 left-1/2 -translate-x-1/2 jz-text-caption">
              New messages ↓
            </JzButton>
          )}
        </div>
        <footer className="chat-sheet-footer min-h-0 shrink-0 border-t border-border px-2 pt-2">
          {composer}
          {(chat.notice || chat.error) && (
            <p className="pt-1 text-center jz-text-caption text-muted-foreground">
              {chat.error ?? chat.notice}
            </p>
          )}
        </footer>
    </Sheet>
  );
  const menu = menuFor ? (
    <DialogScrim
      data-chat-message-menu
      className="fixed inset-0 z-[60] flex items-end justify-center bg-background/70 p-4"
      // The chat sheet is a modal: it turns pointer events off outside itself, so the menu (drawn beside it) turns
      // them back on, and the sheet's ownLayers keeps a tap here from closing it (iOS: the reasons did nothing).
      style={{ pointerEvents: "auto" }}
      onClick={() => openMenu(null)}
    >
      <div
        className="w-full max-w-[400px] rounded-md border border-border bg-card p-2"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="px-3 py-2 text-center font-mono jz-text-caption uppercase text-muted-foreground">
          {menuFor.sender_name}
        </p>
        {reported ? null : (
        <JzButton
          variant="quiet"
          block
          onClick={() => {
            chat.toggleLocalMute(senderKey(menuFor) ?? "");
            openMenu(null);
          }}
          className="justify-start text-foreground"
        >
          {chat.mutedUserIds.includes(senderKey(menuFor) ?? "")
            ? `Unmute ${menuFor.sender_name}`
            : `Mute ${menuFor.sender_name}`}
        </JzButton>
        )}
        {/* Safety (10 Nov 2026): the second tap is the reason (offensive name, abusive chat, cheating). */}
        {reported ? (
          <p role="status" data-report-thanks className="px-3 py-3 text-center jz-text-label text-foreground">
            {reported}
          </p>
        ) : (senderKey(menuFor) ?? "") !== myUserId ? (
          <ReportReasons
            onPick={(reason) => {
              setReported(REPORT_THANKS);
              void chat
                .report(menuFor.id, reason)
                .then((message) => {
                  if (typeof message === "string" && message) setReported(message);
                })
                .catch(() => setReported("Couldn’t send that report."))
                .finally(() => {
                  closeTimer.current = window.setTimeout(() => openMenu(null), 1500);
                });
            }}
          />
        ) : null}
        {reported ? null : (
          <p className="px-3 py-2 jz-text-caption text-muted-foreground">
            {MUTE_HELP} {REPORT_HELP}
          </p>
        )}
        {reported ? null : (
          <JzButton variant="quiet" block data-chat-menu-cancel onClick={() => openMenu(null)} className="justify-start">
            Cancel
          </JzButton>
        )}
      </div>
    </DialogScrim>
  ) : null;
  const toastCard = toast && !open ? (
    <Toast
      as="button"
      tone="live"
      key={toast.id}
      ref={toastRef as never}
      data-chat-toast={toast.id}
      data-skin="room"
      aria-label={`New message from ${toast.sender_name}: ${toast.text}. Open messages`}
      onClick={() => {
        setToast(null);
        setSheetOpen(true);
      }}
      className="chat-toast chat-toast-up text-left"
      style={{
        bottom: toastBottom === null ? "calc(env(safe-area-inset-bottom, 0px) + 8px)" : `${toastBottom}px`,
        visibility: toastBottom === null ? "hidden" : undefined,
        borderLeftColor: playerColourHex(lookOf(senderKey(toast) ?? "")),
      }}
    >
      <RoomMiniCard slot={slotOf(senderKey(toast) ?? "")} look={lookOf(senderKey(toast) ?? "")} name={toast.sender_name} size={24} />
      {/* Never cut (Joe, 4 Dec 2026: no "…" anywhere): the name and the first words wrap; the words are already short. */}
      <span className="min-w-0 flex-1 break-words jz-text-label leading-tight" data-wrap-ok="">
        <span className="font-display font-semibold text-foreground" data-wrap-ok="">{toast.sender_name}</span>{" "}
        <span className="text-muted-foreground">{chatToastText(toast.text)}</span>
      </span>
      <Icon name="chat" size={18} className="-m-px shrink-0 text-muted-foreground" />
    </Toast>
  ) : null;
  return (
    <>
      <ReactionLayer chat={chat} />
      {bar ? (
        <RoomChatSlot.Provider value={<RoomChatButton chat={chat} available />}>
          <RoomFooter className={open ? "invisible pointer-events-none" : ""} />
        </RoomChatSlot.Provider>
      ) : null}
      {!open && chat.error && (
        <p className="shrink-0 text-center jz-text-caption text-warn">{chat.error}</p>
      )}
      {mounted &&
        createPortal(
          <>
            {toastCard}
            {sheet}
            {menu}
          </>,
          document.body,
        )}
    </>
  );
}
