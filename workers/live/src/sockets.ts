/**
 * A match object's sockets (docs/live/audit-fixes-dec26.md, findings 12 and 15): who is at each, kept with the socket so it
 * outlives the object's sleep, and an index by seat, so a message goes to its seats without a look at every socket.
 */

/** A socket's match, its seat once its ticket is taken (-1 for someone watching), when it came, and when its seat was last heard. */
export interface Attachment {
  name: string;
  seat: number | null;
  at: number;
  heard: number;
}

/** A socket has this long to show its ticket. */
export const HELLO_MS = 10_000;
/** So many may be waiting to, at once. */
const MOST_WAITING = 24;
/** A seat may come back so many times in ten seconds: each time is the whole match sent again. */
const MOST_JOINS = 12;
const JOINS_MS = 10_000;
/** The time last heard is kept with the socket at most this often. */
const HEARD_MS = 500;
export const FULL = (): Response => new Response("too many connections", { status: 503 });

export class Sockets {
  private readonly seats = new Map<number, Set<WebSocket>>();
  private readonly waiting = new Map<WebSocket, number>();

  private readonly joins = new Map<number, number[]>();

  constructor(private readonly ctx: DurableObjectState) {
    for (const ws of ctx.getWebSockets()) this.index(ws, this.at(ws));
  }

  at(ws: WebSocket): Attachment {
    return ws.deserializeAttachment() as Attachment;
  }

  private index(ws: WebSocket, { seat, at }: Attachment): void {
    if (seat === null) this.waiting.set(ws, at);
    else (this.seats.get(seat) ?? this.seats.set(seat, new Set()).get(seat)!).add(ws);
  }

  /** The seats whose sockets outlived the object, and when each was last heard. */
  seated(): { present: number[]; heard: (number | undefined)[] } {
    const heard: (number | undefined)[] = [];
    const present = [...this.seats].flatMap(([seat, set]) => (seat >= 0 && set.size ? [seat] : []));
    for (const seat of present) heard[seat] = Math.max(...this.of(seat).map((ws) => this.at(ws).heard));
    return { present, heard };
  }

  /** A new connection, not yet anybody's; null when too many wait already. */
  open(name: string, now: number): WebSocket | null {
    if (this.waiting.size >= MOST_WAITING) this.sweep(now);
    if (this.waiting.size >= MOST_WAITING) return null;
    const [client, server] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket];
    this.ctx.acceptWebSocket(server);
    const attachment = { name, seat: null, at: now, heard: now };
    server.serializeAttachment(attachment satisfies Attachment);
    this.index(server, attachment);
    return client;
  }

  /** Whether this seat may connect again now. Asked before it takes the seat, so the connection it has stays. */
  mayJoin(seat: number, now: number): boolean {
    const lately = (this.joins.get(seat) ?? []).filter((at) => now - at < JOINS_MS);
    const ok = lately.length < MOST_JOINS;
    this.joins.set(seat, ok ? [...lately, now] : lately);
    return ok;
  }

  /** It is this seat's now. A player's older connection makes way: its phone is told so, and doesn't come back by itself. */
  seat(ws: WebSocket, name: string, seat: number, now: number): void {
    if (seat >= 0)
      for (const old of this.of(seat)) {
        this.gone(old);
        old.serializeAttachment({ name, seat: null, at: now, heard: now } satisfies Attachment);
        old.close(4000, "replaced");
      }
    this.gone(ws);
    const attachment = { name, seat, at: now, heard: now };
    ws.serializeAttachment(attachment satisfies Attachment);
    this.index(ws, attachment);
  }

  heard(ws: WebSocket, at: number): void {
    const was = this.at(ws);
    if (at - was.heard >= HEARD_MS) ws.serializeAttachment({ ...was, heard: at } satisfies Attachment);
  }

  gone(ws: WebSocket): void {
    this.waiting.delete(ws);
    for (const set of this.seats.values()) set.delete(ws);
  }

  /** Its phone has closed it. The close is answered: until it is, the phone's own side stays half closed and it can't tell. */
  closed(ws: WebSocket): void {
    this.gone(ws);
    try {
      ws.close(1000, "closed");
    } catch {
      // Already closed.
    }
  }

  of(seat: number): WebSocket[] {
    return [...(this.seats.get(seat) ?? [])];
  }

  everybody(): WebSocket[] {
    return [...this.seats.values()].flatMap((set) => [...set]);
  }

  /** Closes whoever never showed a ticket. */
  sweep(now: number): void {
    for (const [ws, at] of this.waiting) {
      if (now - at < HELLO_MS) continue;
      this.gone(ws);
      ws.close(4408, "no ticket");
    }
  }
  nextSweep(): number | null {
    return this.waiting.size ? Math.min(...this.waiting.values()) + HELLO_MS : null;
  }

  send(ws: WebSocket, text: string): void {
    try {
      ws.send(text);
    } catch {
      // The socket closed meanwhile: the phone or screen comes back and says hello.
    }
  }
}
