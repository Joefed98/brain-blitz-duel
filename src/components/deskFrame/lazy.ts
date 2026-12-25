import { lazy } from "react";

/** The framed game screen's parts (lib/deskFrame/): one chunk, fetched on a computer only, when a round or its intro asks. */
const parts = () => import("./DeskFrame");
export const preloadDeskParts = parts;
export const DeskFrameArt = lazy(() => parts().then((m) => ({ default: m.DeskFrameArt })));
export const DeskFrameBoards = lazy(() => parts().then((m) => ({ default: m.DeskFrameBoards })));
export const DeskFigures = lazy(() => parts().then((m) => ({ default: m.DeskFigures })));
export const DeskRoom = lazy(() => parts().then((m) => ({ default: m.DeskRoom })));
