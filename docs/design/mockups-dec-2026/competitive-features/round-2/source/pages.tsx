import type { ReactNode } from "react";
import { Games, Outcome, Report, Sides } from "../../source/parts";
import { Film, Replay } from "../../source/moment";
import * as A from "./mastery";
import * as M from "./moment";
import * as R from "./rivals";
import * as S from "./seasons";
import type { T } from "./parts";
export interface PageDef { into?: ["after", string]; draw: (o: never) => ReactNode }
const HOME = ".hp-home .hp-banner", CHART = ".cr-page .cr-chart";
const home = (D: () => ReactNode): PageDef => ({ into: ["after", HOME], draw: () => <D /> }), career = (D: () => ReactNode): PageDef => ({ into: ["after", CHART], draw: () => <D /> }), page = (D: () => ReactNode): PageDef => ({ draw: () => <D /> });
const All = () => <Report><Outcome /><Sides s={60} /><R.Band /><S.SeasonRating /><Replay /><Games only under={A.UNDER} /><div style={{ height: 40 }} /></Report>;
export const PAGES: Record<string, PageDef> = {
  "1a": page(S.Season), "1b": page(() => <S.Recap />), "1home": home(S.Home), "1career": career(S.Career), "1report": page(S.Rep),
  "2a": page(R.Before), "2b": page(R.Record), "2home": home(R.Home), "2career": page(R.Career), "2report": page(R.Rep),
  "3a": page(A.Game), "3b": page(A.Table), "3c": page(A.Few), "3d": page(A.First), "3home": home(A.Home), "3career": career(A.Career), "3report": page(A.Rep),
  "4a": page(M.Clip), "4b": page(M.Album), "4c": page(M.Landing), "4home": home(M.Home), "4career": career(M.Career), "4report": page(M.Rep),
  all: page(All), film: { draw: (o: Parameters<typeof Film>[0]) => <Film {...o} /> },
  ground: { draw: (o: { t: T; fixed?: boolean }) => <S.Recap {...o} /> },
};
