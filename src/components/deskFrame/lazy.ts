import { createElement, use, type ComponentProps } from "react";

type Parts = typeof import("./DeskFrame");
let ready: Parts | undefined;
let loading: Promise<Parts> | undefined;

/** A single chunk, fetched on a computer only, when a round or its intro asks. */
export function preloadDeskParts(): Promise<Parts> {
  loading ??= import("./DeskFrame").then(
    (m) => (ready = m),
    (error: unknown) => {
      loading = undefined;
      throw error;
    },
  );
  return loading;
}

// Even a preloaded import suspends on the first render of React.lazy. Mount the
// timer and boards with the game if they arrived during the count.
function useDeskParts(): Parts {
  return ready ?? use(preloadDeskParts());
}

export function DeskFrameArt(props: ComponentProps<Parts["DeskFrameArt"]>) {
  return createElement(useDeskParts().DeskFrameArt, props);
}

export function DeskFrameBoards(props: ComponentProps<Parts["DeskFrameBoards"]>) {
  return createElement(useDeskParts().DeskFrameBoards, props);
}

export function DeskFigures(props: ComponentProps<Parts["DeskFigures"]>) {
  return createElement(useDeskParts().DeskFigures, props);
}

export function DeskRoom(props: ComponentProps<Parts["DeskRoom"]>) {
  return createElement(useDeskParts().DeskRoom, props);
}
