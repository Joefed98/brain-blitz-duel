/** Live Curl Champ as the room's TV shows it (docs/live/server-plan.md section 21): what the ice, the clock and the line under it say at a moment. */
import { CU, CURL_SLIDE, CURL_TRAVEL, curlHeldAt } from "@/lib/arcade/curling";
import type { Watched } from "../../field/watch";
import type { TvGameRead, TvGameView } from "../../match/tvGames";
import { curlTurnTicks, type CurlChampLiveState } from "./game";
import { countedOf } from "./look";
import { drawCurlTv, TV_HOUSE, tvFrom } from "./sheetTv.renderer";
import { curlTvLine } from "./tv";
import { CURL_CHAMP_LIVE_TUNING_V2 as T } from "./tuning";

/** A point's flash, and how fast the picture goes along the ice, ms. */
const WON_MS = 1_200;
const PAN_MS = 260;

export function tvView(names: readonly [string, string], inks: readonly [string, string]): TvGameView {
  let counted = "";
  let won: { seat: 0 | 1 | null; at: number } = { seat: null, at: -Infinity };
  let from = TV_HOUSE;
  let drawnAt: number | null = null;
  return {
    read(w, now): TvGameRead {
      const { a: s, over } = w as Watched<CurlChampLiveState>;
      const { table, tick, since, moving } = s.play;
      const count = s.openedAt ? countedOf(s) : null;
      const shown = count && (count.what === "end" || table.over) ? table.points : table.banked;
      const key = count ? `${s.play.turns}` : "";
      if (key && key !== counted) won = { seat: count!.gain[0] ? 0 : count!.gain[1] ? 1 : null, at: now };
      counted = key;
      const shot = s.openedAt ? (moving || count ? null : Math.ceil((curlTurnTicks(T) - T.graceTicks - (tick - since)) / 60)) : s.opener.winner === null ? Math.ceil(T.openerSeconds - (s.opener.tick - s.opener.since) / 60) : null;
      const left = shot === null ? null : Math.max(0, Math.min(T.shotSeconds, shot));
      const [p, q] = [shown[0], shown[1]];
      return {
        points: [p, q], clock: left === null ? "" : `0:${String(left).padStart(2, "0")}`, last: left !== null && left <= 3,
        line: over ? (table.points[0] === table.points[1] ? `Level at ${p}–${q}` : `${names[table.points[0] > table.points[1] ? 0 : 1]} wins ${Math.max(...table.points)}–${Math.min(...table.points)}`) : curlTvLine(s, names),
        won: now - won.at < WON_MS ? won.seat : null,
      };
    },
    draw(ctx, w, now, size) {
      const { a: s, over } = w as Watched<CurlChampLiveState>;
      const { opener: o, play: { table, turn } } = s;
      // The first stones are two sheets at once: both are seen on one, each in its player's colour, and nobody at home throws by it.
      const open = s.openedAt > 0;
      const all = <K extends "x" | "y" | "live">(k: K): number[] => o.sheets.flatMap((sheet) => sheet[k]);
      const sheet = open ? table.sheet : { ...o.sheets[0]!, x: all("x"), y: all("y"), live: all("live"), frost: [o.sheets[0]!.frost?.[0] ?? [], o.sheets[0]!.frost?.[0] ?? [], o.sheets[0]!.frost?.[0] ?? []] };
      const owner = open ? table.owner : o.sheets.flatMap((one, seat) => one.x.map(() => seat));
      const sliding = open && sheet.phase === CURL_SLIDE && table.sheet.held ? curlHeldAt(table.sheet, { broomX: 0, broomY: 0 }) : null;
      const going = open ? (sheet.phase === CURL_TRAVEL ? sheet.y[sheet.active]! / CU : (sliding?.y ?? null)) : Math.max(...o.sheets.map((one) => (one.phase === CURL_TRAVEL ? one.y[0]! / CU : -Infinity)));
      const to = over ? TV_HOUSE : tvFrom(going !== null && Number.isFinite(going) ? going : null);
      from = drawnAt === null ? to : from + (to - from) * (1 - Math.exp(-(now - drawnAt) / PAN_MS));
      drawnAt = now;
      const count = open ? countedOf(s) : null;
      const mark = count?.what === "pair" && table.mark ? table.mark : null;
      drawCurlTv(ctx, {
        sheet: mark ? { ...sheet, x: [...sheet.x, mark.x], y: [...sheet.y, mark.y], live: [...sheet.live, 1] } : sheet,
        inks: [...owner, ...(mark ? [mark.seat] : [])].map((seat) => inks[seat]!),
        held: sliding && { x: sliding.x, y: sliding.y, ink: inks[turn]! }, counting: count?.stones ?? [], from,
      }, size);
    },
  };
}
