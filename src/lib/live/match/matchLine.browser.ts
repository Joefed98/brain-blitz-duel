/** A player's line to their live match on a real browser (line.ts): the socket, the clock, and the page's own comings and goings. */
import { APP_URL } from "@/config/appUrl";
import { openMatchLine, type MatchLine, type MatchLineDeps } from "./line";

/** Where a ticket's match is. The ticket says so itself: nothing here trusts it, the server checks it. */
export function matchUrl(kind: "field" | "crowd", ticket: string): string {
  const [payload = ""] = ticket.split(".");
  const { room, gi, round } = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as { room: string; gi: number; round: number };
  return `${APP_URL.replace(/^http/, "ws")}/live/${kind}/ws?${new URLSearchParams({ room, gi: String(gi), round: String(round) })}`;
}

export function openBrowserMatch(kind: "field" | "crowd", deps: Omit<MatchLineDeps, "open" | "clock">): MatchLine {
  const line = openMatchLine({
    ...deps,
    clock: { now: () => Date.now(), setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>) },
    open: (ticket, on) => {
      const ws = new WebSocket(matchUrl(kind, ticket));
      ws.onopen = () => on.open();
      ws.onmessage = (e) => on.message(String(e.data));
      ws.onclose = (e) => on.close(e.code);
      return { send: (text) => ws.send(text), close: () => ws.close() };
    },
  });
  const seen = (): void => (document.visibilityState === "visible" ? line.show() : line.hide());
  document.addEventListener("visibilitychange", seen);
  window.addEventListener("pageshow", seen);
  window.addEventListener("pagehide", line.hide);
  if (document.visibilityState !== "visible") line.hide();
  return {
    get state() {
      return line.state;
    },
    send: line.send,
    hide: line.hide,
    show: line.show,
    retry: line.retry,
    again: line.again,
    stop() {
      document.removeEventListener("visibilitychange", seen);
      window.removeEventListener("pageshow", seen);
      window.removeEventListener("pagehide", line.hide);
      line.stop();
    },
  };
}
