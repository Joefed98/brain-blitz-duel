import type { ReactNode } from "react";
import * as C from "./career";
import * as F from "./feed";
import * as W from "./watch";
import { Cancelled, Search } from "./search";
import * as D from "./daily";
import { Radar } from "./radar2";
import * as V from "./watch2";
import * as L from "./line";
import { Watch3, type W3 } from "./watch3";
import { Round3, type F3 } from "./line3";
import { Round4, TickerOnly, type T4 } from "./line4";
export interface Page { into?: ["after" | "before" | "replace", string]; draw: (o: never) => ReactNode }
type S = { solo?: boolean };
const HOME = ".hp-home .hp-banner", ROOMS = ".hp-home .hp-friends-play", COMP = ".cp-page .rt-home";
export const PAGES: Record<string, Page> = {
  search: { draw: (o: { dir: "A"; t: number }) => <Search {...o} /> },
  cancelled: { into: ["after", COMP], draw: () => <Cancelled /> },
  "1A-home": { into: ["after", HOME], draw: (o: S) => <F.WireStrip {...o} /> },
  "1A-compete": { into: ["after", COMP], draw: (o: S) => <F.WirePanel {...o} /> },
  "1A-page": { draw: (o: S & { open?: boolean }) => <F.WirePage {...o} /> },
  "1B-home": { into: ["after", ROOMS], draw: (o: S) => <F.HiShelf {...o} /> },
  "1B-compete": { into: ["after", COMP], draw: (o: S) => <F.HiStack {...o} /> },
  "1B-tap": { draw: () => <F.HiTap /> },
  "1C-home": { into: ["after", HOME], draw: (o: S) => <F.RivBox {...o} /> },
  "1C-compete": { into: ["after", COMP], draw: (o: S) => <F.RivBox {...o} rows={o.solo ? 2 : 4} /> },
  "1C-tap": { draw: () => <F.RivTap /> },
  "2A-find": { into: ["after", COMP], draw: () => <W.AFind /> }, "2B-find": { draw: (o: { empty?: boolean }) => <W.BFind {...o} /> }, "2C-find": { into: ["after", HOME], draw: () => <W.CFind /> },
  "2A-empty": { into: ["after", COMP], draw: () => <W.EmptyRow /> }, "2C-empty": { into: ["after", HOME], draw: () => <W.EmptyRow /> },
  "2A-ranked": { draw: (o: { mode?: W.Mode }) => <W.ARanked {...o} /> }, "2B-ranked": { draw: (o: { mode?: W.Mode }) => <W.BRanked {...o} /> }, "2C-ranked": { draw: (o: { mode?: W.Mode }) => <W.CRanked {...o} /> },
  "2A-room": { draw: (o: { mode?: W.Mode }) => <W.ARoom {...o} /> }, "2B-room": { draw: (o: { mode?: W.Mode }) => <W.BRoom {...o} /> }, "2C-room": { draw: (o: { mode?: W.Mode }) => <W.CRoom {...o} /> },
  "3A-career": { draw: (o: object) => <C.ACareer {...o} /> }, "3B-career": { draw: (o: object) => <C.BCareer {...o} /> }, "3C-career": { draw: (o: object) => <C.CCareer {...o} /> },
  "3A-report": { draw: (o: object) => <C.AReport {...o} /> }, "3B-report": { draw: (o: object) => <C.BReport {...o} /> }, "3C-report": { draw: (o: object) => <C.CReport {...o} /> },
  radar: { draw: (o: { dir: "A"; t: number }) => <Radar {...o} /> },
  daily: { draw: (o: { dir: "A" }) => <D.DailyPage {...o} /> }, "daily-card": { draw: (o: { dir: "A" }) => <D.DailyCardOnly {...o} /> }, "daily-chat": { draw: (o: { dir: "A" }) => <D.DailyChat {...o} /> },
  watch: { draw: (o: V.WP) => <V.Watch {...o} /> }, round: { draw: (o: L.LP) => <L.Round {...o} /> },
  watch3: { draw: (o: W3) => <Watch3 {...o} /> }, round3: { draw: (o: F3) => <Round3 {...o} /> },
  round4: { draw: (o: T4) => <Round4 {...o} /> },
  proof: { into: ["after", "[data-game-frame-header]"], draw: (o: T4) => <TickerOnly {...o} /> },
  items: { draw: (o: { dir: string }) => <F.Items {...o} /> },
};
