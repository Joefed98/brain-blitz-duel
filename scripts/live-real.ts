/** A live server at a real address, and a screen at a real socket to it (docs/live/go-live.md). For the rehearsal and the two-phone test; not a check. */
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { FieldPhone } from "../src/lib/live/field/phone";
import type { FieldClientMessage } from "../src/lib/live/field/protocol";

/** The copies of Joulz there are, by address. The two have different secrets, in files of their own. */
export const LIVE_COPIES = { "https://test.joulz.uk": "the TEST copy", "https://joulz.uk": "the REAL joulz.uk" } as const;
const REAL = "https://joulz.uk";

/** Which copy an address is, in words; one on this machine is a local server. Any other address, or none, stops the script. */
export function copyAt(at: string | undefined): { at: string; what: string } {
  const address = (at ?? "").replace(/\/$/, "");
  if (/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(address)) return { at: address, what: "a live server on this machine" };
  const what = LIVE_COPIES[address as keyof typeof LIVE_COPIES] ?? stop(`Say which copy: ${Object.entries(LIVE_COPIES).map(([a, w]) => `${a} (${w})`).join(" or ")}.`);
  return { at: address, what };
}

/** Outside the repo, so it can't be committed. The test copy's is written by scripts/test-address/setup.ts live-key. */
export const keyFile = (at: string): string => join(homedir(), ".joulz", at === REAL ? "live-joulz.uk.env" : "live.env");

/** The secret of the copy at `at`, from its file. Stops the script, saying what to do, when there is none. */
export function liveSecret(at: string): string {
  const file = keyFile(at);
  const value = existsSync(file) ? (/^LIVE_HMAC_KEY=(\S+)\s*$/m.exec(readFileSync(file, "utf8"))?.[1] ?? "") : "";
  if (value.length < 32) stop(`There is no secret in ${file}. Make it first: ${at === REAL ? "bash scripts/live-server.sh joulz.uk key" : "bun scripts/test-address/setup.ts live-key"}`);
  return value;
}
export function stop(why: string): never {
  console.error(why);
  process.exit(1);
}

/** Whether the server there would let matches in; says what is wrong when it wouldn't. */
export async function askServer(at: string, kind: "field" | "crowd"): Promise<string | null> {
  try {
    const res = await fetch(`${at}/live/${kind}/supported`, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return `The live server isn't at ${at}/live (it answered ${res.status}). docs/live/go-live.md puts it there.`;
    const { on } = (await res.json()) as { on?: boolean };
    return on ? null : `The live server is there, and its ${kind === "field" ? "two-player games are" : "room games are"} off. scripts/live-server.sh turns them on.`;
  } catch {
    return `Nothing answered at ${at}/live. docs/live/go-live.md puts the live server there.`;
  }
}

/** Whether a socket to it opens from this machine: a cloud session's own network may refuse one that a phone's would not. */
export function askLine(at: string, kind: "field" | "crowd"): Promise<string | null> {
  return new Promise((resolve) => {
    const ws = new WebSocket(`${at.replace(/^http/, "ws")}/live/${kind}/ws?room=${crypto.randomUUID()}&gi=0&round=1`);
    const say = (why: string | null): void => {
      clearTimeout(timer);
      ws.onopen = ws.onclose = null;
      ws.close();
      resolve(why);
    };
    const no = `The live server is there and on, but a live line to it doesn't open from this machine. That may be this machine's own network, not the live server: try a phone (docs/live/go-live.md, two phones).`;
    const timer = setTimeout(() => say(no), 15_000);
    ws.onopen = () => say(null);
    ws.onclose = () => say(no);
  });
}

/** A two-seat phone, a room's, or its TV. */
export type AnyPhone = Pick<FieldPhone<{ tick: number }>, "phase" | "refusal" | "seat" | "desyncs" | "rtt" | "hello" | "outgoing" | "receive"> & { settled: { tick: number } | null; done: { record: string | null; result: unknown; kept: string } | null };

/** A phone or a TV at a real socket, coming back whenever the line drops. */
export class RealScreen {
  joins = 0;
  private ws!: WebSocket;
  private readonly timers: ReturnType<typeof setInterval>[];
  private stopped = false;
  constructor(private readonly url: string, private readonly ticket: string, readonly phone: AnyPhone, private readonly frame?: (now: number, dt: number) => FieldClientMessage | null | void) {
    this.connect();
    let last = this.now();
    this.timers = [
      setInterval(() => {
        const now = this.now();
        this.say(this.frame?.(now, now - last) ?? null);
        last = now;
      }, 17),
      setInterval(() => this.say(this.phone.outgoing(this.now())), 25),
      setInterval(() => this.ws.readyState === WebSocket.CLOSED && !this.over && this.connect(), 300),
    ];
  }
  /** It needs nothing more: refused, or told what the main app made of the match. */
  get over(): boolean {
    return this.phone.phase === "refused" || (this.phone.done !== null && this.phone.done.kept !== "pending");
  }
  private now(): number {
    return performance.timeOrigin + performance.now();
  }
  private say(msg: FieldClientMessage | null | void): void {
    if (msg && this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }
  private connect(): void {
    if (this.stopped) return;
    const ws = (this.ws = new WebSocket(this.url));
    ws.onopen = () => {
      this.joins++;
      this.say(this.phone.hello(this.ticket, this.now()));
    };
    ws.onmessage = (e) => ws === this.ws && this.say(this.phone.receive(String(e.data), this.now()));
    ws.onerror = () => {};
  }
  /** The line goes, as a phone's does between Wi-Fi and mobile data. */
  drop(): void {
    this.ws.close();
  }
  stop(): void {
    this.stopped = true;
    this.timers.forEach(clearInterval);
    this.ws.close();
  }
}
