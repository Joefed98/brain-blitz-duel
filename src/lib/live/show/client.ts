/**
 * A screen's line to the show channel (docs/live/server-plan.md section 13): it connects, says its ticket, pings, notices a
 * dead line and tries again after 1, 2, 4 and then every 8 seconds, for as long as it is wanted. The socket, the clock and the
 * ticket are the caller's, so a check runs it with no network. The TV and the phones use the same one.
 */
import { readShowMessage, SHOW_ENDED, SHOW_PING, SHOW_PING_MS, SHOW_PONG, SHOW_REFUSED, SHOW_REPLACED, SHOW_RETRY_MS, SHOW_SILENT_MS, type ShowClientMessage, type ShowServerMessage } from "./protocol";

export interface ShowSocket {
  send(text: string): void;
  close(): void;
}

export interface ShowLineDeps {
  /** Opens a socket to the room's show; the callbacks are only called while it is the current one. */
  open(room: string, on: { open(): void; message(text: string): void; close(code: number): void }): ShowSocket;
  /** Asks the app for a ticket. Null: refused for now (tried again); "off": the channel isn't there, so give up. */
  ticket(): Promise<{ room: string; ticket: string } | "off" | null>;
  clock: { now(): number; setTimeout(fn: () => void, ms: number): unknown; clearTimeout(handle: unknown): void };
  /** The TV's sound, said with its ticket. */
  sound?(): boolean;
  onMessage(msg: ShowServerMessage): void;
  /** The line works (the server has answered on it), or no longer does. */
  onHealth(healthy: boolean): void;
}

/** A ticket is only good for connecting for a few minutes (app.server.ts), so an older one isn't tried again. */
const TICKET_KEPT_MS = 3 * 60_000;

/**
 * Keeps a line up until the returned `stop`. `send` drops what it can't send: every message is only news. Replaced by the same
 * player's newer screen, it stays down until `again`, which only the player's own return to this screen calls: two screens
 * that each came back by themselves would take the seat from one another for ever.
 */
export function openShowLine(deps: ShowLineDeps): { send(msg: ShowClientMessage): void; stop(): void; again(): void } {
  const { clock } = deps;
  let stopped = false;
  let healthy = false;
  let socket: ShowSocket | null = null;
  let held: { room: string; ticket: string; at: number } | null = null;
  let replaced = false;
  let tries = 0;
  let heardAt = 0;
  let timer: unknown = null;
  /** Names the current socket: a late word from an older one is nobody's. */
  let turn = 0;

  const health = (now: boolean): void => {
    if (healthy === now) return;
    healthy = now;
    deps.onHealth(now);
  };
  const later = (fn: () => void, ms: number): void => {
    if (timer !== null) clock.clearTimeout(timer);
    timer = clock.setTimeout(() => {
      timer = null;
      if (!stopped) fn();
    }, ms);
  };
  const retry = (): void => later(() => void connect(), SHOW_RETRY_MS[Math.min(tries++, SHOW_RETRY_MS.length - 1)]!);

  const lost = (code: number): void => {
    turn++;
    socket = null;
    health(false);
    if (stopped || code === SHOW_ENDED) return;
    if (code === SHOW_REPLACED) {
      replaced = true;
      if (timer !== null) clock.clearTimeout(timer);
      timer = null;
      return;
    }
    if (code === SHOW_REFUSED) held = null;
    retry();
  };
  const put = (text: string): void => {
    try {
      socket?.send(text);
    } catch {
      // It closed meanwhile, and says so itself.
    }
  };
  const ping = (): void => {
    if (!socket) return;
    if (clock.now() - heardAt >= SHOW_SILENT_MS) {
      const dead = socket;
      lost(0);
      return dead.close();
    }
    put(SHOW_PING);
    later(ping, SHOW_PING_MS);
  };

  async function connect(): Promise<void> {
    const mine = ++turn;
    if (!held || clock.now() - held.at >= TICKET_KEPT_MS) {
      const got = await deps.ticket().catch(() => null);
      if (stopped || turn !== mine || got === "off") return;
      if (!got) return retry();
      held = { ...got, at: clock.now() };
    }
    const { room, ticket } = held;
    heardAt = clock.now();
    try {
      socket = deps.open(room, {
        open: () => {
          if (turn !== mine) return;
          put(JSON.stringify({ v: 1, m: "hello", ticket, ...(deps.sound ? { sound: deps.sound() } : {}) } satisfies ShowClientMessage));
        },
        message: (text) => {
          if (turn !== mine) return;
          heardAt = clock.now();
          if (text === SHOW_PONG) return;
          const msg = readShowMessage(text);
          if (!msg) return;
          tries = 0;
          health(true);
          deps.onMessage(msg);
        },
        close: (code) => {
          if (turn === mine) lost(code);
        },
      });
      // The first ping also catches a socket that never opens.
      later(ping, SHOW_PING_MS);
    } catch {
      lost(0);
    }
  }

  void connect();
  return {
    send(msg) {
      if (healthy) put(JSON.stringify(msg));
    },
    again() {
      if (stopped || !replaced) return;
      replaced = false;
      tries = 0;
      void connect();
    },
    stop() {
      if (stopped) return;
      stopped = true;
      turn++;
      if (timer !== null) clock.clearTimeout(timer);
      socket?.close();
      socket = null;
      health(false);
    },
  };
}
