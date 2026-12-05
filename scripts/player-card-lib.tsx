/**
 * The player card's page harness (stage 6): the five test players Joe asked for, plus Valkyrie and Nova, and a tiny
 * static server that draws React markup with the app's own tokens and card styles over public/. Used by
 * card-art-fit-check, card-frame-windows.ts and the shots (scripts/shots/player-card-shots.ts). No dev server: cards are
 * mounted by React in the browser (clientPage, player-card-client.tsx), so measured names fit as in the app.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import type { CardPlayer } from "../src/design/identity/card";
import type { CardSpec } from "./player-card-spec";

export type { CardSpec } from "./player-card-spec";
import { CARD_CHROME_CSS, CARD_MOTION_CSS } from "../src/design/identity/liveArt";

const ROOT = join(import.meta.dir, "..");

/** Chromium for the checks (the pre-installed browser; PLAYWRIGHT_CHROMIUM overrides). */
export const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p) => p && existsSync(p));

export const TEST_PLAYERS: Record<"long" | "guest" | "hidden" | "newPlayer" | "decorated" | "valkyrie" | "nova", CardPlayer> = {
  long: {
    kind: "card",
    name: "Bartholomew_Quix",
    look: { cardArt: "card-art.neon-city", frame: "frame.gold", nameColour: null, avatar: { id: "orbit", colour: 7, gem: null } },
    playerNumber: 420,
    title: "Night Owl",
    signature: "Retro expert",
    rank: { tier: "volt", rating: 1842 },
    pins: ["hot-streak", "retro-master"],
    constellation: { game: "Meteor", marks: [true, true, true, false] },
  },
  guest: { kind: "guest", name: "Swift Comet", guestColour: 0 },
  hidden: { kind: "hidden", name: "Hidden player" },
  newPlayer: {
    kind: "card",
    name: "Sam",
    look: { cardArt: "card-art.joulz-navy", frame: "frame.plain", nameColour: null, avatar: { id: "captain-joulz", colour: 3, gem: null } },
    playerNumber: 1302,
    title: "Rookie",
    signature: null,
    rank: null,
    pins: [],
    constellation: null,
  },
  decorated: {
    kind: "card",
    name: "Valkyrie",
    look: { cardArt: "card-art.neon-pulse", frame: "frame.obsidian", nameColour: "name-colour.chrome", avatar: { id: "captain-joulz", colour: 5, gem: null, finish: "avatar-finish.chrome" } },
    playerNumber: 17,
    title: "Puzzle Royalty",
    signature: "Logic master",
    rank: { tier: "storm", rating: 2214 },
    pins: ["champion", "unstoppable", "logic-master"],
    constellation: { game: "Gridlock", marks: [true, true, true, true] },
  },
  valkyrie: {
    kind: "card",
    name: "Valkyrie",
    look: { cardArt: "card-art.neon-pulse", frame: "frame.obsidian", nameColour: null, avatar: { id: "captain-joulz", colour: 5, gem: null, finish: "avatar-finish.chrome" } },
    playerNumber: 17,
    title: "Puzzle Royalty",
    signature: "Logic master",
    rank: { tier: "storm", rating: 2214 },
    pins: ["champion", "unstoppable", "logic-master"],
    constellation: { game: "Gridlock", marks: [true, true, true, true] },
  },
  nova: {
    kind: "card",
    name: "Nova",
    look: { cardArt: "card-art.tier.lightning", frame: "frame.s1-lightning", nameColour: null, avatar: { id: "meteor", colour: 5, gem: null } },
    playerNumber: 3,
    title: "Season 1 Lightning",
    signature: "Gridlock master",
    rank: { tier: "lightning", rating: 2488 },
    pins: ["flawless", "swiss-champion", "completionist"],
    constellation: { game: "Gridlock", marks: [true, true, true, true] },
  },
};

/** The page's own styles: the tokens, the card's stylesheet, today's card chrome and items' motion. */
export function harnessCss(): string {
  const tokens = readFileSync(join(ROOT, "src/design/tokens.css"), "utf8");
  const card = readFileSync(join(ROOT, "src/design/identity/card/card.css"), "utf8");
  return `${tokens}\n${card}\n${CARD_CHROME_CSS}\n${CARD_MOTION_CSS}\nhtml,body{margin:0;background:var(--jz-bg);color:var(--jz-text);font-family:var(--jz-font)}`;
}

export function harnessPage(body: string | ReactElement, opts: { theme?: "dark" | "light"; extraCss?: string } = {}): string {
  const html = typeof body === "string" ? body : renderToStaticMarkup(body);
  return `<!doctype html><html lang="en-GB"${opts.theme === "light" ? ' data-theme="light"' : ""}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${harnessCss()}\n${opts.extraCss ?? ""}</style></head><body>${html}</body></html>`;
}

let clientJs: string | null = null;
/** The harness client (player-card-client.tsx) for the browser, built once a run. */
export async function buildHarnessClient(): Promise<string> {
  if (clientJs) return clientJs;
  const out = await Bun.build({ entrypoints: [join(import.meta.dir, "player-card-client.tsx")], target: "browser", minify: false, define: { "process.env.NODE_ENV": '"production"' } });
  if (!out.success) throw new Error(`the card harness client did not build: ${out.logs.map(String).join("\n")}`);
  clientJs = await out.outputs[0]!.text();
  return clientJs;
}

/** A page whose cards are mounted by React in the browser (so names fit as in the app); wait for html[data-ready]. */
export function clientPage(spec: CardSpec[], opts: { theme?: "dark" | "light"; extraCss?: string; rootClass?: string } = {}): string {
  const json = JSON.stringify(spec).replace(/</g, "\\u003c");
  return harnessPage(`<div id="root" class="${opts.rootClass ?? ""}"></div><script>window.__SPEC=${json}</script><script type="module" src="/__card-client.js"></script>`, opts);
}

const TYPES: Record<string, string> = { webp: "image/webp", png: "image/png", svg: "image/svg+xml", woff2: "font/woff2", css: "text/css", js: "text/javascript", json: "application/json" };

/** A static server over public/ that answers "/" (and "/page") with whatever page was last set. */
export function startHarnessServer(): { url: string; setPage: (html: string) => void; stop: () => void } {
  let page = "<!doctype html><p>empty</p>";
  const server = Bun.serve({
    port: 0,
    fetch(req) {
      const path = new URL(req.url).pathname;
      if (path === "/" || path === "/page") return new Response(page, { headers: { "content-type": "text/html; charset=utf-8" } });
      if (path === "/__card-client.js") return buildHarnessClient().then((js) => new Response(js, { headers: { "content-type": "text/javascript" } }));
      const file = Bun.file(join(ROOT, "public", decodeURIComponent(path)));
      const ext = path.split(".").pop() ?? "";
      return file.exists().then((ok) => (ok ? new Response(file, { headers: { "content-type": TYPES[ext] ?? "application/octet-stream" } }) : new Response("not found", { status: 404 })));
    },
  });
  return { url: `http://localhost:${server.port}`, setPage: (html) => (page = html), stop: () => server.stop(true) };
}
