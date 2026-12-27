/** The show channel's line on a real browser: the socket and the clock openShowLine (client.ts) is given. */
import { APP_URL } from "@/config/appUrl";
import { openShowLine, type ShowLineDeps } from "./client";

export const showUrl = (room: string): string => `${APP_URL.replace(/^http/, "ws")}/live/show/ws?room=${encodeURIComponent(room)}`;

export function openBrowserLine(deps: Omit<ShowLineDeps, "open" | "clock">, urlOf: (room: string) => string = showUrl): ReturnType<typeof openShowLine> {
  return openShowLine({
    ...deps,
    clock: { now: () => Date.now(), setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>) },
    open: (room, on) => {
      const ws = new WebSocket(urlOf(room));
      ws.onopen = () => on.open();
      ws.onmessage = (e) => on.message(String(e.data));
      ws.onclose = (e) => on.close(e.code);
      return { send: (text) => ws.send(text), close: () => ws.close() };
    },
  });
}
