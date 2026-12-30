/** The page's half of live-play-server.ts: the phone code joined to a socket, with `?lag=` added. Not app code. */
import type { FieldGame } from "../src/lib/live/field/game";
import { FieldPhone } from "../src/lib/live/field/phone";
import type { FieldClientMessage } from "../src/lib/live/field/protocol";

/** What the play script passed as `data`. */
export const fieldPlayData = <T>(): T => JSON.parse(document.querySelector("#data")!.textContent) as T;

export interface PlayLine<S extends { tick: number }> {
  phone: FieldPhone<S>;
  /** The page's clock, for every `phone` call. */
  now(): number;
  /** Sends what `phone.show` made. */
  send(msg: FieldClientMessage | null): void;
}

export function connectFieldPlay<S extends { tick: number }>(game: FieldGame<S>): PlayLine<S> {
  const query = new URLSearchParams(location.search);
  const lag = Math.min(1000, Math.max(0, Number(query.get("lag")) || 0));
  const id = crypto.getRandomValues(new Uint32Array(2)).join("-");
  const phone = new FieldPhone(game);
  const now = (): number => performance.timeOrigin + performance.now();
  /** Half the asked round trip on each way. */
  const later = (work: () => void): void => void (lag ? setTimeout(work, lag / 2) : work());
  let ws: WebSocket | undefined;
  const send = (msg: FieldClientMessage | null): void => {
    const line = ws;
    if (msg && line) later(() => line.readyState === WebSocket.OPEN && line.send(JSON.stringify(msg)));
  };
  const mine = `id=${id}${query.has("bot") ? "&bot=1" : ""}`;
  /** On a real live server (LIVE_AT): its address and this phone's ticket, asked for once, so a phone may then change networks. */
  let seat: { url: string; ticket: string } | null = null;
  const connect = (): void => {
    const line = (ws = new WebSocket(seat?.url ?? `${location.origin.replace("http", "ws")}/ws?${mine}`));
    if (seat) line.onopen = () => send(phone.hello(seat!.ticket, now()));
    line.onmessage = (e) => later(() => line === ws && send(phone.receive(e.data, now())));
    line.onclose = () => phone.phase !== "done" && setTimeout(connect, 500);
  };
  if (document.querySelector("canvas[data-real]")) void fetch(`/seat?${mine}`).then(async (res) => ((seat = (await res.json()) as typeof seat), connect()));
  else connect();
  setInterval(() => send(phone.outgoing(now())), 25);
  return { phone, now, send };
}
