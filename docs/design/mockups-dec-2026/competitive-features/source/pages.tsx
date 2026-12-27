import type { ReactNode } from "react";
import * as A from "./mastery";
import * as M from "./moment";
import * as R from "./rivals";
import * as S from "./seasons";
import { Cells, Games, Outcome, Rating, Report, Season, Sides } from "./parts";
export interface Page { into?: ["after" | "before" | "replace", string]; draw: (o: never) => ReactNode }
const HOME = ".hp-home .hp-banner", CHART = ".cr-page .cr-chart";
const All = () => <Report><Outcome /><Sides s={60} /><R.Band /><Rating emblem={<Season tier="volt" season={3} studs={2} s={60} />} /><M.Replay /><Games only under={{ wordsmith: <><Cells on={5} c="var(--category-word)" /><em>Master</em></>, hover: <><Cells on={2} c="var(--group-action)" /><em>Next, the Hard star</em></>, freekick: <><Cells on={4} fresh /><em data-new="">New cell, Proven</em></> }} /><div style={{ height: 58 }} /></Report>;
export const PAGES: Record<string, Page> = {
  "1a1": { draw: () => <S.Placing /> }, "1a2": { draw: () => <S.Struck /> }, "1b1": { draw: () => <S.Story /> }, "1b2": { draw: () => <S.Recap /> },
  "1home": { into: ["after", HOME], draw: () => <S.SeasonHome /> }, "1career": { into: ["after", CHART], draw: () => <S.SeasonCabinet /> }, "1report": { draw: () => <S.SeasonReport /> },
  "2a1": { draw: () => <R.Before /> }, "2a2": { draw: () => <R.Record /> }, "2b1": { draw: () => <R.SetPoint /> }, "2b2": { draw: () => <R.Taken /> },
  "2home": { into: ["after", HOME], draw: () => <R.RivalHome /> }, "2career": { draw: () => <R.RivalCareer /> }, "2report": { draw: () => <R.RivalReport /> },
  "3a1": { draw: () => <A.Ladder /> }, "3a2": { draw: () => <A.Wall /> }, "3b1": { draw: () => <A.Average /> }, "3b2": { draw: () => <A.Table /> },
  "3home": { into: ["after", HOME], draw: () => <A.MasteryHome /> }, "3career": { into: ["after", CHART], draw: () => <A.MasteryCareer /> }, "3report": { draw: () => <A.MasteryReport /> },
  "4a1": { draw: () => <M.Clip /> }, "4a2": { draw: () => <M.Landing /> }, "4b1": { draw: () => <M.CardPage /> }, "4b2": { draw: () => <M.Album /> },
  "4home": { into: ["after", HOME], draw: () => <M.MomentHome /> }, "4career": { into: ["after", CHART], draw: () => <M.MomentCareer /> }, "4report": { draw: () => <M.MomentReport /> },
  film: { draw: (o: Parameters<typeof M.Film>[0]) => <M.Film {...o} /> },
  all: { draw: () => <All /> },
};

