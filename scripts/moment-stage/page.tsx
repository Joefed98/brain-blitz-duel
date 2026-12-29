/**
 * One of the app's moments on a page of its own, with the signed mockups' players, held at any time:
 * /stage.html?scene=prepare&n=2&r=1&mode=full|short|battery. `window.seek(ms)` draws it; `window.play()` runs it live.
 */
import "../../src/styles.css";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

import { MomentStage, stageClock } from "@/components/moments/stage/MomentStage";
import { captainNow, unpackCaptain } from "@/components/moments/stage/captainSheet";
import type { Scene } from "@/components/moments/stage/engine";
import { finalScene } from "@/components/moments/stage/scenes/final";
import { foundScene } from "@/components/moments/stage/scenes/found";
import { handScene } from "@/components/moments/stage/scenes/hand";
import { leadScene } from "@/components/moments/stage/scenes/lead";
import { prepareGroup, preparePair, preparePictures } from "@/components/moments/stage/scenes/prepare";
import { demotionScene, divisionUpScene, forgeSceneFor } from "@/components/moments/stage/scenes/rank";
import { sealScene } from "@/components/moments/stage/scenes/seal";
import { startScene, type StartRow } from "@/components/moments/stage/scenes/start";
import { titleScene } from "@/components/moments/stage/scenes/title";
import { finalWords, leadWords, marginWords } from "@/components/moments/stage/words";
import type { MomentSeat } from "@/components/moments/stage/pieces";
import { PLAYER_COLOURS } from "@/lib/duel/playerLook";

import { PLAYERS, cardPlayer, total } from "./players";

const q = new URLSearchParams(location.search);
const id = q.get("scene")!, n = Number(q.get("n") ?? 2), r = Number(q.get("r") ?? 1), mode = q.get("mode") ?? "full", short = mode.startsWith("short");
const W = innerWidth, H = innerHeight, size = `${W}x${H}`;
const CATS = [
  { type: "sudoku", category: "Logic", c: "#2ED3B7" },
  { type: "breaker", category: "Arcade", c: "#FF4D4D" },
  { type: "wordsearch", category: "Word", c: "#4D8CFF" },
  { type: "flow", category: "Pattern", c: "#B26BFF" },
  { type: "rally", category: "Arcade", c: "#FF4D4D" },
  { type: "matchup", category: "Arcade", c: "#FF4D4D" },
] as const;
const seat = (i: number, tier?: string): MomentSeat => ({ slot: i + 1, name: PLAYERS[i]!.name, card: cardPlayer(i, tier) as never, c: PLAYER_COLOURS[PLAYERS[i]!.colour]!.hex });
const seats = Array.from({ length: n }, (_, i) => seat(i));
const order = (rounds: number) => seats.map((_, i) => i).sort((a, b) => total(b, rounds) - total(a, rounds));
const still = (name: string, m = Math.max(2, n)) => `/stills/${m}-${size}/${name}.webp`;

let under: string[] = [];
async function made(): Promise<{ scene: Scene<never>; data: unknown; overlay?: boolean; inline?: boolean }> {
  const cat = CATS[r - 1]!;
  switch (id) {
    case "start": {
      under = [still("lobby-last")];
      const rects = (await fetch("/stills/rects.json").then((x) => x.json())) as Record<string, { k: string; l: string; x: number; y: number; w: number; h: number }[]>;
      const rows: StartRow[] = (rects[`${n}-${size}/lobby-last`] ?? [])
        .filter((x) => /min-h-11/.test(x.k) && x.y + x.h < H - 90)
        .slice(0, n)
        .map((x, i) => {
          const w = /you/.test(x.l) ? x.w - (n > 10 ? 100 : 96) : x.w, h = n > 10 ? x.h : 60;
          const from = document.createElement("div");
          Object.assign(from.style, { backgroundImage: `url(${still("lobby-last")})`, backgroundSize: `${W}px ${H}px`, backgroundPosition: `${-x.x}px ${-x.y}px`, borderRadius: "10px" });
          return { x: x.x, y: x.y, w, h, c: seats[i]!.c, from };
        });
      return { scene: startScene as never, data: { rounds: 6, rows }, overlay: true };
    }
    case "prepare":
      // As the room does, unless ?pics=0: the cards painted before the moment.
      if (q.get("pics") !== "0") for (const job of preparePictures({ W, H, top: 0 }, seats, short)) await job();
      return { scene: (n === 2 ? preparePair : prepareGroup(n, short)) as never, data: { top: "Room K7MQ", rounds: 6, seats } };
    case "title":
      return { scene: titleScene as never, data: { round: r, rounds: 6, ...cat } };
    case "final": {
      if (q.get("captain") !== "0") await unpackCaptain();
      const w = finalWords(order(5).map((i) => ({ slot: i + 1, name: seats[i]!.name, points: total(i, 5) })), "total")!;
      return { scene: finalScene as never, data: { rounds: 6, ...CATS[5], seats: w.slots.map((s) => seats[s - 1]), line: w.line, under: w.under, captain: captainNow() } };
    }
    case "hand":
      under = [still(`r${r}-end-last`, 2), still(`r${r}-reveal-first`, 2)];
      return { scene: handScene as never, data: { x: 23, y: 28, c: cat.c }, overlay: true };
    case "lead": {
      const was = order(2)[0]!, now = order(3)[0]!;
      return { scene: leadScene as never, data: { was: { seat: seats[was], from: total(was, 2), to: total(was, 3) }, now: { seat: seats[now], from: total(now, 2), to: total(now, 3) }, level: false, headline: leadWords(seats[now]!.name, seats[was]!.name, false), margin: marginWords(total(now, 3) - total(was, 3)), round: 3, rounds: 6 } };
    }
    case "seal":
      under = [still("winner-first")];
      // The line-up's cards are the pictures painted in the lobby.
      if (q.get("pics") !== "0") for (const job of preparePictures({ W, H, top: 0 }, seats, true)) await job();
      return { scene: sealScene(n) as never, data: { seats }, overlay: true };
    case "found":
      return { scene: foundScene as never, data: { me: seat(0), them: seat(1), line: "Volt II 1,278 v Volt II 1,291" } };
    case "rank": {
      const em = (t: string) => `/identity/emblems/${t}.webp`;
      return { scene: forgeSceneFor((q.get("tier") ?? "surge") as never) as never, data: { oldEmblem: em("volt"), newEmblem: em(q.get("tier") ?? "surge"), oldC: "#E2C07A", newC: "#5FE6F5", tier: "Surge", line: "Surge III, Joulz Rating 1,512", before: seat(0, "volt"), after: seat(0, "surge") } };
    }
    default: {
      const up = id === "rank-up";
      return { scene: (up ? divisionUpScene : demotionScene) as never, inline: true, data: { emblem: "/identity/emblems/volt.webp", c: "#E2C07A", bars: 3, title: up ? "Up to Volt I" : "You’re in Volt I", line: up ? "98 to Surge III" : "12 points from Surge again" } };
    }
  }
}

const w = window as never as Record<string, unknown>;
if (mode.endsWith("battery")) localStorage.setItem("duelz-battery-saver:v1", "1");
let now = 0;
stageClock.now = () => now;
const m = await made();
const root = document.getElementById("root")!;
flushSync(() =>
  createRoot(root).render(
    <>
      {under.map((src, i) => (
        <img key={src} id={`under${i}`} src={src} alt="" style={{ position: "fixed", inset: 0, width: W, height: H, maxWidth: "none", visibility: i ? "hidden" : "visible" }} />
      ))}
      <MomentStage scene={m.scene} data={m.data as never} startedAt={0} short={short} overlay={!!m.overlay} inline={!!m.inline} label="" />
    </>,
  ),
);
const frames = () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));
w["seek"] = async (t: number) => {
  now = t;
  const swap = under.length > 1 ? (short ? 238 : 400) : 0;
  if (swap) {
    document.getElementById("under0")!.style.visibility = t < swap ? "visible" : "hidden";
    document.getElementById("under1")!.style.visibility = t < swap ? "hidden" : "visible";
  }
  await frames();
};
w["play"] = () => {
  const from = performance.now() - now;
  stageClock.now = () => performance.now() - from;
};
await document.fonts.ready;
await Promise.all([...document.images].map((i) => i.decode().catch(() => undefined)));
await (w["seek"] as (t: number) => Promise<void>)(0);
w["ready"] = 1;
