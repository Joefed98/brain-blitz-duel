/**
 * A player's one line to their live match, for a pair (../field/phone.ts) or a room (../crowd/phone.ts); docs/live/server-plan.md
 * section 16. It owns the socket and nothing else does: it asks for the ticket, says hello, sends what the phone has to say,
 * notices a dead line, comes back by itself, and tells the screen where things stand. The socket, the clock and the ticket are
 * the caller's (matchLine.browser.ts gives the real ones), so a check runs it with no network.
 *
 *  - **One screen a player.** The match keeps the newest. The other is told it was replaced and stays down ("elsewhere")
 *    until the player takes it back (`again`): two that each came back by themselves would fight for the seat for ever.
 *  - **Out of sight** (`hide`) it says nothing, as a phone's sleeping page does, so it is away by the same ten seconds
 *    everywhere. In sight again (`show`) it is back at once: a line that may have died asleep isn't waited on.
 *  - **Over isn't won.** At the end it is "pending" until the main app's word (`LiveKept`) comes down the line.
 */
import type { FieldClientMessage, LiveKept } from "../field/protocol";

/** Close codes (workers/live/src/): this player's newer screen has the seat; the ticket was refused. */
export const MATCH_REPLACED = 4000;
export const MATCH_REFUSED = 4401;
/** The app's one refusal that may pass by itself (its database didn't answer): every other means there is no match here for this player. */
export const TICKET_AGAIN = "Something went wrong. Try again.";
/** How long after each failure in a row it tries again. Ten seconds away loses the match, so never long. */
export const MATCH_RETRY_MS = [200, 500, 1_000, 2_000] as const;
/** While it plays the server speaks all the time, and it answers a hello at once: this long without a word is a dead line. Otherwise, longer. */
export const MATCH_SILENT_MS = 2_500;
const QUIET_SILENT_MS = 8_000;
/** How often it looks whether the phone has something to say. */
const PUMP_MS = 25;
const STOOD_STILL_MS = 1_000;

export type MatchLineState =
  /** Not in yet. */
  | "connecting"
  /** In: the phone's own `phase` says whether it waits or plays. */
  | "live"
  /** It was in and is coming back. */
  | "lost"
  /** Out of sight: silent. */
  | "hidden"
  /** Another screen of this player has the seat. */
  | "elsewhere"
  /** The match is over and the app hasn't said yet what it came to. */
  | "pending"
  /** The app's word is in (`phone.done.kept`). Final. */
  | "settled"
  /** There is no match here for this player (`why`). Final. */
  | "refused";

export interface MatchSocket {
  send(text: string): void;
  close(): void;
}
/** What it needs of a FieldPhone or a CrowdPhone. */
export interface MatchPhone {
  readonly phase: "joining" | "waiting" | "playing" | "done" | "refused";
  readonly done: { kept: LiveKept } | null;
  hello(ticket: string, now: number): FieldClientMessage;
  outgoing(now: number): FieldClientMessage | null;
  receive(raw: unknown, now: number): FieldClientMessage | null;
}
export interface MatchLineDeps {
  phone: MatchPhone;
  /** Asks the app for the round's ticket. `over`: there will be none; without it a refusal is tried again. */
  ticket(): Promise<{ ok: true; ticket: string } | { ok: false; message: string; over?: boolean }>;
  /** Opens a socket to the match the ticket is for; the callbacks count only while it is the current one. */
  open(ticket: string, on: { open(): void; message(text: string): void; close(code: number): void }): MatchSocket;
  clock: { now(): number; setTimeout(fn: () => void, ms: number): unknown; clearTimeout(handle: unknown): void };
  onState(state: MatchLineState, why: string): void;
}
export interface MatchLine {
  readonly state: MatchLineState;
  /** Something that isn't the phone's own to send (`phone.show`). Dropped when the line is down. */
  send(msg: FieldClientMessage | null): void;
  hide(): void;
  show(): void;
  /** The player asks to be let back in: the next try is made now. */
  retry(): void;
  /** The player wants the seat on this screen. */
  again(): void;
  stop(): void;
}

export function openMatchLine({ phone, ticket, open, clock, onState }: MatchLineDeps): MatchLine {
  let state: MatchLineState = "connecting";
  let stopped = false;
  let hidden = false;
  let socket: MatchSocket | null = null;
  let opened = false;
  /** The server has spoken on this socket. */
  let answered = false;
  let held: string | null = null;
  let wasIn = false;
  let fails = 0;
  let refusals = 0;
  let refusal = "";
  let heardAt = 0;
  let pumpedAt = 0;
  let retryTimer: unknown = null;
  let pumpTimer: unknown = null;
  /** Names the current try: a late word from an older one is nobody's. */
  let turn = 0;

  const final = (): boolean => stopped || state === "settled" || state === "refused";
  const say = (next: MatchLineState, why = ""): void => {
    if (state === next) return;
    state = next;
    onState(next, why);
  };
  const down = (): void => {
    turn++;
    for (const t of [retryTimer, pumpTimer]) if (t !== null) clock.clearTimeout(t);
    retryTimer = pumpTimer = null;
    const old = socket;
    socket = null;
    opened = false;
    old?.close();
  };
  const end = (next: MatchLineState, why = ""): void => {
    down();
    say(next, why);
  };
  const put = (msg: FieldClientMessage | null): void => {
    if (!msg || !opened) return;
    try {
      socket?.send(JSON.stringify(msg));
    } catch {
      // It closed meanwhile, and says so itself.
    }
  };

  const failed = (): void => {
    down();
    if (state !== "pending") say(hidden ? "hidden" : wasIn ? "lost" : "connecting");
    if (hidden) return;
    retryTimer = clock.setTimeout(() => {
      retryTimer = null;
      void connect();
    }, MATCH_RETRY_MS[Math.min(fails++, MATCH_RETRY_MS.length - 1)]!);
  };
  const closed = (code: number, why: string): void => {
    if (code === MATCH_REPLACED) return end("elsewhere");
    if (code === MATCH_REFUSED) {
      // Once on a new ticket: the one in hand may have run out. Twice, and the match won't have this player.
      if (++refusals >= 2) return end("refused", why);
      held = null;
    }
    failed();
  };

  const pump = (): void => {
    const now = clock.now();
    // A pump this late means the page itself stood still (a 3D world being built): what came meanwhile is still to be read, so the line gets a second more.
    if (now - pumpedAt >= STOOD_STILL_MS) heardAt = Math.max(heardAt, now - MATCH_SILENT_MS + STOOD_STILL_MS);
    pumpedAt = now;
    if (now - heardAt >= (!answered || phone.phase === "playing" ? MATCH_SILENT_MS : QUIET_SILENT_MS)) return failed();
    put(phone.outgoing(now));
    pumpTimer = clock.setTimeout(pump, PUMP_MS);
  };

  const heard = (text: string): void => {
    heardAt = clock.now();
    answered = true;
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      return;
    }
    // The close that follows says what to do about it; the phone itself isn't refused for good by one old ticket.
    if ((raw as { m?: unknown } | null)?.m === "err") return void (refusal = String((raw as { why?: unknown }).why ?? ""));
    put(phone.receive(text, heardAt));
    if (phone.phase === "joining") return;
    fails = refusals = 0;
    wasIn = true;
    if (!phone.done) return say("live");
    if (phone.done.kept === "pending") return say("pending");
    end("settled");
  };
  async function connect(): Promise<void> {
    const mine = ++turn;
    if (held === null) {
      const got = await ticket().catch(() => ({ ok: false as const, message: "", over: false }));
      if (stopped || turn !== mine) return;
      if (!got.ok) return got.over ? end("refused", got.message) : failed();
      held = got.ticket;
    }
    const mineTicket = held;
    heardAt = clock.now();
    answered = false;
    try {
      socket = open(mineTicket, {
        open: () => {
          if (turn !== mine) return;
          opened = true;
          put(phone.hello(mineTicket, clock.now()));
        },
        message: (text) => {
          if (turn === mine) heard(text);
        },
        close: (code) => {
          if (turn === mine) closed(code, refusal);
        },
      });
      // It also catches a socket that never opens.
      pumpedAt = clock.now();
      pumpTimer = clock.setTimeout(pump, PUMP_MS);
    } catch {
      failed();
    }
  }

  void connect();
  return {
    get state() {
      return state;
    },
    send: put,
    hide() {
      if (final() || hidden) return;
      hidden = true;
      if (state === "elsewhere") return;
      down();
      if (state !== "pending") say("hidden");
    },
    show() {
      if (final() || !hidden) return;
      hidden = false;
      if (state === "elsewhere") return;
      fails = 0;
      if (state !== "pending") say(wasIn ? "lost" : "connecting");
      void connect();
    },
    retry() {
      if (final() || hidden || retryTimer === null) return;
      clock.clearTimeout(retryTimer);
      retryTimer = null;
      void connect();
    },
    again() {
      if (final() || state !== "elsewhere") return;
      fails = refusals = 0;
      say(phone.done ? "pending" : "lost");
      if (!hidden) void connect();
    },
    stop() {
      if (stopped) return;
      stopped = true;
      down();
    },
  };
}
