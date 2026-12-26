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
  let ws: WebSocket;
  const send = (msg: FieldClientMessage | null): void => {
    const line = ws;
    if (msg) later(() => line.readyState === WebSocket.OPEN && line.send(JSON.stringify(msg)));
  };
  const connect = (): void => {
    const line = (ws = new WebSocket(`${location.origin.replace("http", "ws")}/ws?id=${id}${query.has("bot") ? "&bot=1" : ""}`));
    line.onmessage = (e) => later(() => line === ws && send(phone.receive(e.data, now())));
    line.onclose = () => phone.phase !== "done" && setTimeout(connect, 500);
  };
  connect();
  setInterval(() => send(phone.outgoing(now())), 25);
  return { phone, now, send };
}
