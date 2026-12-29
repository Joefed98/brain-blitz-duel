/**
 * A game's painted pictures, with the drawn ones standing in until the files are there (Matchmaker, Common Ground, Double Take;
 * docs/build-dec-2026/assets-needed/attention.md). A round is drawn with one kind or the other, never a mix, and never
 * changes kind once it has shown a face. Display only.
 */
import { useEffect, useState } from "react";

export type PaintedKind = "waiting" | "painted" | "drawn";

export interface PaintedSet {
  kind: PaintedKind;
  /** Starts the loading (once). One file is asked for first, so a set that is not there costs one request. */
  load: () => Promise<PaintedKind>;
}

function picture(url: string, keep?: Map<string, HTMLImageElement>): Promise<boolean> {
  return new Promise((done) => {
    const img = new Image();
    img.onload = () => {
      keep?.set(url, img);
      done(img.naturalWidth > 0);
    };
    img.onerror = () => done(false);
    img.src = url;
  });
}

/** `keep` holds the loaded pictures by their address, for a game that draws them on a canvas (Double Take). */
export function paintedSet(urls: readonly string[], keep?: Map<string, HTMLImageElement>): PaintedSet {
  let job: Promise<PaintedKind> | null = null;
  const set: PaintedSet = {
    kind: "waiting",
    load: () =>
      (job ??= (async () => {
        const first = await picture(urls[0]!, keep);
        const all = first && (await Promise.all(urls.slice(1).map((u) => picture(u, keep)))).every(Boolean);
        return (set.kind = all ? "painted" : "drawn");
      })()),
  };
  return set;
}

/** Which kind this round is drawn with; "waiting" (draw no face yet) for at most `waitMs`. Not loaded while `on` is false. */
export function usePaintedSet(set: PaintedSet, waitMs = 900, on = true): PaintedKind {
  const [kind, setKind] = useState<PaintedKind>(set.kind);
  useEffect(() => {
    if (!on || kind !== "waiting") return;
    let live = true;
    const settle = (k: PaintedKind) => {
      if (!live) return;
      live = false;
      setKind(k);
    };
    void set.load().then(settle);
    const id = window.setTimeout(() => settle("drawn"), waitMs);
    return () => {
      live = false;
      window.clearTimeout(id);
    };
  }, [set, kind, waitMs, on]);
  // Already here (fetched by the intro, or while an earlier scene was played): shown at once, with no empty frame.
  return on && kind === "waiting" ? set.kind : kind;
}
