/**
 * Double Take's painted scenes (spotRev 5 on), in Joe's December 2026 look: two pictures edge to edge, the lower one with
 * the changes (mirrored on old Expert deals), the count and a dot a miss over them, a gold ring on every find. The finishes
 * are doubleTakeEnd.ts, the pictures doubleTakePictures.ts. The answer and its grading are unchanged ("cells|cells" on the
 * tap grid, doubleTakePainted.ts). Display only.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useShownState } from "@/lib/duel/stageState";
import { useGoalProgress, useGoalText } from "@/components/duel/GameFrame";
import { PlayActions, PlayButton } from "@/components/frame/Placement";
import { attnSound } from "@/components/puzzles/attention/attentionFx";
import { LooksStage, type StageBox } from "@/components/puzzles/attention/LooksStage";
import { looksEndMoving, looksEndSeconds, useLooksEnd } from "@/components/puzzles/attention/looksEnd";
import { usePaintedSet, type PaintedKind } from "@/components/puzzles/attention/paintedSet";
import { RevealLegend, RevealStats } from "@/components/puzzles/attention/RevealParts";
import { useRevealViews } from "@/components/duel/revealContext";
import { gameFx } from "@/lib/fx/kit";
import { useGameKeys } from "@/lib/desktop";
import { canvasRatio } from "@/lib/battery";
import { parseSpotTaps, SPOT_TWO_WRONG_LIMIT } from "@/lib/duel/attentionRev";
import { spotMissLimit, spotMirrored, spotPerPicture } from "@/lib/duel/attentionLevels";
import { spotPlay } from "@/lib/duel/attentionPlay/doubleTake";
import {
  PAINT_PLAY_H,
  PAINT_SCENES,
  PAINT_W,
  PAINT_Y0,
  PAINT_Y1,
  paintCellAt,
  paintCellsOf,
  paintDiff,
  usesPaintedSpot,
  type PaintDiff,
  type PaintedPicture,
} from "@/lib/duel/doubleTakePainted";
import { showSpotPicture } from "./doubleTakeBox";
import { drawFound, drawLoss, drawWin, drawWrong, placeOf, ringR, SPOT_FINISH_MS, type PanelFit } from "./doubleTakeEnd";
import { drawScene, SCENE_SETS } from "./doubleTakePictures";
import "./doubleTakeLook.css";
import type { PuzzleStageProps } from "./types";
import type { SpotPuzzleData } from "@/lib/duel/types";
import "@/polish-attention/attention-redesign.css";

const GAP = 6;
/** The line over the pictures, and the seam between them (CSS px). */
const TOP = 28;
const SEAM = 8;
/** The strip under the pictures while a button stands there: 8 px, the 44 px button, 14 px clear of the screen's foot. */
const FOOT = 66;
/** The missed ring's red on the reveal (canvas art; the tokens' red). */
const RED = "#FF4D5E";
const POP_MS = 260;
const WRONG_MS = 900;

interface PictureInfo {
  pic: PaintedPicture;
  counted: PaintDiff[];
  hidden: PaintDiff | null;
}

export function paintedPictures(p: SpotPuzzleData): PictureInfo[] {
  return (p.painted ?? []).map((pic) => {
    const all = pic.changes.map((id) => paintDiff(pic.scene, id)).filter((d): d is PaintDiff => !!d);
    return { pic, counted: all.filter((d) => d.id !== pic.hidden), hidden: all.find((d) => d.id === pic.hidden) ?? null };
  });
}

/** Whether an answer holds every counted difference of both pictures (which ended the round; the verdict is the server's). */
export function paintedAllFound(puzzle: unknown, answer: string | null | undefined): boolean {
  if (!usesPaintedSpot(puzzle)) return false;
  const taps = parseSpotTaps(answer, 2);
  return paintedPictures(puzzle).every((p, i) => p.counted.every((d) => paintCellsOf(d).some((c) => taps[i]?.includes(c))));
}

/** Panel size for a box: both panels full width, never shorter than 1.6 : 1, grown up and down into the space. */
export function panelFit(w: number, h: number): { w: number; h: number; y0: number; s: number } {
  let pw = Math.floor(w);
  const most = (pw / PAINT_W) * (PAINT_Y1 - PAINT_Y0);
  let ph = Math.floor(Math.min((h - GAP) / 2, most));
  if (ph < pw / 1.6) {
    // Too short for full width: narrow the panels instead (they stay centred).
    ph = Math.floor(Math.max(80, (h - GAP) / 2));
    pw = Math.min(pw, Math.floor(ph * 1.6));
    ph = Math.floor(pw / 1.6);
  }
  const s = pw / PAINT_W;
  const visH = ph / s;
  const y0 = Math.max(PAINT_Y0, Math.min(PAINT_Y1 - visH, PAINT_PLAY_H / 2 - visH / 2));
  return { w: pw, h: ph, y0, s };
}

type Ring = { d: PaintDiff; mode: "found" | "missed" };

/** The reveal's ring on a missed difference, with a cross so the colour is never the only signal. */
function drawMissed(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = RED;
  ctx.lineWidth = 3;
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  const bx = x + r * 0.72;
  const by = y - r * 0.72;
  ctx.shadowBlur = 0;
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.arc(bx, by, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx - 3.5, by - 3.5);
  ctx.lineTo(bx + 3.5, by + 3.5);
  ctx.moveTo(bx + 3.5, by - 3.5);
  ctx.lineTo(bx - 3.5, by + 3.5);
  ctx.stroke();
  ctx.restore();
}

/** What is drawn over a picture: `paint` at a frame's time, again each frame while `moving` says so. */
interface Over {
  paint: (g: CanvasRenderingContext2D, now: number) => void;
  moving?: (now: number) => boolean;
}

function sizeCanvas(c: HTMLCanvasElement | null, fit: PanelFit, ratio: number): CanvasRenderingContext2D | null {
  if (!c) return null;
  const w = Math.round(fit.w * ratio);
  const h = Math.round(fit.h * ratio);
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  const g = c.getContext("2d");
  g?.setTransform(ratio, 0, 0, ratio, 0, 0);
  g?.clearRect(0, 0, fit.w, fit.h);
  return g;
}

/** One painted panel: the scene (with `changes` when it is the lower panel) and, on its own canvas, what lies over it. */
export function ScenePanel({
  scene,
  changes,
  mirrored,
  fit,
  kind,
  over,
  onTap,
  label,
}: {
  scene: PaintedPicture["scene"];
  changes: readonly string[];
  mirrored: boolean;
  fit: PanelFit;
  kind: PaintedKind;
  /** Kept the same while nothing over the picture changes. */
  over: Over;
  onTap?: (x: number, y: number, el: HTMLElement) => void;
  label: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const top = useRef<HTMLCanvasElement>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const changeKey = changes.join(",");
  const { w, h, y0, s } = fit;
  useLayoutEffect(() => {
    const g = kind === "waiting" ? null : sizeCanvas(ref.current, { w, h, y0, s }, canvasRatio());
    if (!g) return;
    g.save();
    if (mirrored) {
      g.translate(w, 0);
      g.scale(-1, 1);
    }
    g.scale(s, s);
    g.translate(0, -y0);
    drawScene(g, scene, changeKey ? changeKey.split(",") : [], kind);
    g.restore();
  }, [scene, changeKey, mirrored, kind, w, h, y0, s]);
  useLayoutEffect(() => {
    let raf = 0;
    const frame = (now: number) => {
      const g = sizeCanvas(top.current, { w, h, y0, s }, canvasRatio());
      if (!g) return;
      over.paint(g, now);
      if (over.moving?.(now)) raf = requestAnimationFrame(() => frame(performance.now()));
    };
    frame(performance.now());
    return () => cancelAnimationFrame(raf);
  }, [over, w, h, y0, s]);
  return (
    <div
      className="dt-paint-panel"
      data-dt-paint-panel={mirrored ? "mirrored" : ""}
      tabIndex={onTap ? 0 : undefined}
      role={onTap ? "group" : undefined}
      aria-label={
        onTap
          ? `${label}. Move with the arrow keys and press Space to mark a difference.`
          : undefined
      }
      onBlur={() => setCursor(null)}
      onKeyDown={(event) => {
        if (!onTap) return;
        const { key } = event;
        const point = cursor ?? { x: fit.w / 2, y: fit.h / 2 };
        if (key === " " || key === "Enter") {
          event.preventDefault();
          event.stopPropagation();
          setCursor(point);
          if (!event.repeat) onTap(point.x, point.y, event.currentTarget);
        } else if (key.startsWith("Arrow")) {
          event.preventDefault();
          setCursor({
            x: Math.max(
              1,
              Math.min(
                fit.w - 1,
                point.x + (key === "ArrowRight" ? 10 : key === "ArrowLeft" ? -10 : 0),
              ),
            ),
            y: Math.max(
              1,
              Math.min(
                fit.h - 1,
                point.y + (key === "ArrowDown" ? 10 : key === "ArrowUp" ? -10 : 0),
              ),
            ),
          });
        }
      }}
      style={{ width: fit.w, height: fit.h }}
      onPointerDown={
        onTap
          ? (e) => {
              setCursor(null);
              const r = e.currentTarget.getBoundingClientRect();
              onTap(e.clientX - r.left, e.clientY - r.top, e.currentTarget);
            }
          : undefined
      }
    >
      {cursor ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white ring-2 ring-black"
          style={{ left: cursor.x, top: cursor.y }}
        />
      ) : null}
      <canvas ref={ref} role="img" aria-label={label} style={{ width: fit.w, height: fit.h, display: "block" }} />
      <canvas ref={top} aria-hidden="true" className="dt-paint-over" style={{ width: fit.w, height: fit.h }} />
    </div>
  );
}

const prefersReduced = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function PaintedStage({ puzzle, phaseStartedAt, now, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const data = puzzle.type === "spotdiff" ? puzzle : null;
  const pictures = useMemo(() => (data ? paintedPictures(data) : []), [data]);
  const key = JSON.stringify(data?.painted ?? null);
  const mirrored = spotMirrored(data);
  const [scene, setScene] = useShownState(stateKey, "scene", 0);
  const [taps, setTaps] = useShownState<number[][]>(stateKey, "taps", () => pictures.map(() => []));
  const [wrong, setWrong] = useState<{ panel: number; x: number; y: number; at: number } | null>(null);
  const [foundAt, setFoundAt] = useState<Readonly<Record<string, number>>>({});
  const submitted = useRef("");
  const combo = useRef(0);
  const lastFind = useRef(-Infinity);
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setScene(0);
    setTaps(pictures.map(() => []));
    setWrong(null);
    setFoundAt({});
    submitted.current = "";
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const info = pictures[scene];
  const sceneTaps = taps[scene] ?? [];
  const cellsOf = (d: PaintDiff) => paintCellsOf(d);
  const foundDiffs = (info?.counted ?? []).filter((d) => cellsOf(d).some((c) => sceneTaps.includes(c)));
  const hiddenFound = !!info?.hidden && cellsOf(info.hidden).some((c) => sceneTaps.includes(c));
  const perPicture = spotPerPicture(data);
  const total = info?.counted.length || perPicture;
  const limit = spotMissLimit(data) ?? SPOT_TWO_WRONG_LIMIT;
  const known = new Set([...(info?.counted ?? []).flatMap(cellsOf), ...(info?.hidden ? cellsOf(info.hidden) : [])]);
  const misses = sceneTaps.filter((c) => !known.has(c)).length;
  const lastScene = scene >= pictures.length - 1;
  const sceneFinished = foundDiffs.length >= total;
  const answer = taps.map((t) => t.join(",")).join("|");
  const limitMs = data?.timeLimitMs ?? 60_000;

  // One count leaves the full board height for the painted scenes.
  useGoalText(data ? `Picture ${scene + 1}/${pictures.length}` : null);
  useGoalProgress({
    done: foundDiffs.length,
    total,
    text: `${foundDiffs.length}/${total} found`,
  });

  useEffect(() => {
    onDraftAnswer?.(answer);
  }, [answer, onDraftAnswer]);

  // The last picture locks in by itself only when it holds nothing more to find (the hidden one found, or none).
  const lastAll = sceneFinished && (!info?.hidden || hiddenFound);
  useEffect(() => {
    if (!info || locked || submitted.current === key) return;
    const timeUp = now >= phaseStartedAt + limitMs - 400;
    if (!(lastScene && lastAll) && !timeUp) return;
    submitted.current = key;
    onSubmit(answer);
  }, [foundDiffs.length, total, locked, now, key, lastScene, lastAll]); // eslint-disable-line react-hooks/exhaustive-deps

  // Both scenes are fetched from the start; the short wait for one runs only once it is on the screen.
  useEffect(() => {
    void (async () => {
      for (const p of pictures) await SCENE_SETS[p.pic.scene].load();
    })();
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = info?.pic.scene;
  const kinds = { harbour: usePaintedSet(SCENE_SETS.harbour, 450, shown === "harbour"), market: usePaintedSet(SCENE_SETS.market, 450, shown === "market"), camp: usePaintedSet(SCENE_SETS.camp, 450, shown === "camp") };
  const kind = info ? kinds[info.pic.scene] : "waiting";

  const end = useLooksEnd("spotdiff", SPOT_FINISH_MS, (outcome) => {
    if (outcome.result === "loss") attnSound("spotdiff.miss", { volume: 0.4 });
  });
  const over = useMemo<[Over, Over] | null>(() => {
    if (!info) return null;
    const found = info.counted.filter((d) => cellsOf(d).some((c) => sceneTaps.includes(c)));
    const rings = info.hidden && hiddenFound ? [...found, info.hidden] : found;
    const missed = info.counted.filter((d) => !found.includes(d));
    const still = prefersReduced();
    const make = (panel: number): Over => {
      const flip = panel === 1 && mirrored;
      if (end)
        return {
          paint: (g, t) => {
            const sec = looksEndSeconds(end, SPOT_FINISH_MS, t);
            const p = { scene: info.pic.scene, fit: fitRef.current, mirrored: flip, all: info.counted, missed };
            if (end.outcome.result === "win") drawWin(g, p, sec);
            else drawLoss(g, p, sec, found);
          },
          moving: (t) => looksEndMoving(end, t),
        };
      const cross = wrong?.panel === panel ? wrong : null;
      const last = Math.max(cross ? cross.at + WRONG_MS : 0, still ? 0 : Math.max(0, ...rings.map((d) => (foundAt[d.id] ?? -POP_MS) + POP_MS)));
      return {
        paint: (g, t) => {
          const fit = fitRef.current;
          for (const d of rings) drawFound(g, placeOf(d, fit, flip), ringR(d, fit), still ? 1 : Math.max(0.05, Math.min(1, (t - (foundAt[d.id] ?? -POP_MS)) / POP_MS)));
          if (cross) drawWrong(g, cross, still ? Number(t < cross.at + WRONG_MS) : Math.max(0, Math.min(1, (cross.at + WRONG_MS - t) / 250)));
        },
        moving: (t) => t <= last,
      };
    };
    return [make(0), make(1)];
  }, [info, sceneTaps, hiddenFound, wrong, foundAt, end, mirrored]);
  const fitRef = useRef<PanelFit>({ w: 1, h: 1, y0: 0, s: 1 });
  useEffect(() => {
    if (end && info) showSpotPicture({ scene: info.pic.scene, changes: info.pic.changes });
  }, [end, info]);

  const skip = () => {
    if (locked || lastScene) return;
    attnSound("spotdiff.pictureOut");
    setScene(scene + 1);
    combo.current = 0;
    requestAnimationFrame(() => gameFx("slide", boardRef.current, { from: { x: boardRef.current?.clientWidth ?? 300, y: 0 }, silent: true }));
  };
  const done = () => {
    if (locked || !lastScene || submitted.current === key) return;
    submitted.current = key;
    onSubmit(answer);
  };
  // spotRev 6: the first picture moves on by itself with its last difference; the second ends the run (above).
  const autoAdvance = spotPlay(data) !== null;
  useEffect(() => {
    if (autoAdvance && sceneFinished && !lastScene && !locked && !end) skip();
  }, [autoAdvance, sceneFinished, lastScene, locked, end]); // eslint-disable-line react-hooks/exhaustive-deps
  useGameKeys((kind, pressed, event) => {
    if ((event.target as HTMLElement | null)?.closest?.("[data-dt-paint-panel]")) return false;
    if (!data || (pressed !== "Enter" && pressed !== "n")) return false;
    if (kind === "down" && !event.repeat && !locked) {
      if (!lastScene) skip();
      else if (sceneFinished) done();
    }
    return true;
  });

  if (!data || !info) return null;

  const tap = (panel: number, fit: PanelFit) => (px: number, py: number, el: HTMLElement) => {
    if (locked || end) return;
    const wx = (panel === 1 && mirrored ? fit.w - px : px) / fit.s;
    const wy = py / fit.s + fit.y0;
    // At a cropped edge the grid can leave less than 44 CSS px of a
    // difference visible to touch. Shift its minimum target inside the panel,
    // keeping the server's existing cell IDs and every direct hit.
    const raw = paintCellAt(wx, wy);
    const targets = info.hidden ? [...info.counted, info.hidden] : info.counted;
    const centre = (v: number, size: number) => Math.max(22, Math.min(size - 22, v));
    const near =
      raw !== null && known.has(raw)
        ? undefined
        : targets.find(
            (d) =>
              Math.abs(wx * fit.s - centre(d.x * fit.s, fit.w)) <= 22 &&
              Math.abs(py - centre((d.y - fit.y0) * fit.s, fit.h)) <= 22,
          );
    const cell = near ? paintCellAt(near.x, near.y) : raw;
    if (cell === null || sceneTaps.includes(cell)) return;
    const hitDiff = info.counted.find((d) => cellsOf(d).includes(cell));
    const hitHidden = info.hidden && cellsOf(info.hidden).includes(cell) ? info.hidden : null;
    if ((hitDiff && foundDiffs.includes(hitDiff)) || (hitHidden && hiddenFound)) return;
    const add = (prev: number[][]) => prev.map((t, i) => (i === scene && !t.includes(cell) ? [...t, cell] : t));
    setTaps(add);
    const hit = hitDiff ?? hitHidden;
    if (hit) setFoundAt((prev) => ({ ...prev, [hit.id]: performance.now() }));
    if (hitHidden) {
      attnSound("spotdiff.hidden");
      gameFx("combo", el, { count: 3, silent: true });
    } else if (hitDiff) {
      const t = performance.now();
      combo.current = t - lastFind.current <= 2000 ? combo.current + 1 : 1;
      lastFind.current = t;
      attnSound("spotdiff.found");
      gameFx("tap", el, { silent: true });
    } else {
      attnSound("spotdiff.miss", { volume: 0.5 });
      setWrong({ panel, x: px, y: py, at: performance.now() });
      combo.current = 0;
      // A small shake on the panel tapped (none under reduced motion: the kit's own rule).
      gameFx("wrong", el, { silent: true });
    }
  };

  const title = PAINT_SCENES[info.pic.scene].title;
  const board = (box: StageBox) => {
    // On to the second picture early; old rounds end the second with Done. A new round's second picture has no button.
    const button = !lastScene || !autoAdvance;
    const taken = TOP + SEAM + (button ? FOOT : 0);
    const fit = panelFit(box.w, Math.max(200, box.h - taken + GAP));
    fitRef.current = fit;
    const spare = Math.max(0, box.h - taken - fit.h * 2);
    return (
      <div ref={boardRef} key={scene} data-dt-paint-board="" data-dt-scene={info.pic.scene} className="dt-look" style={{ width: fit.w, paddingTop: spare / 2 }}>
        <div className="dt-top" data-dt-paint-controls="" style={{ height: TOP }}>
          <span className="sr-only" role="status">
            Picture {scene + 1}, {foundDiffs.length} of {total} found
          </span>
          <b className="looks-count" aria-hidden="true" data-dt-found={foundDiffs.length}>
            {foundDiffs.length} / {total}
          </b>
          {info.hidden ? (
            <span className="dt-bonus" data-dt-hidden={hiddenFound ? "found" : "open"}>
              {hiddenFound ? "Bonus found" : "Hidden bonus"}
            </span>
          ) : null}
          {/* A dot a miss allowed, red once used, the newest ringed. */}
          <span className="dt-misses" data-dt-misses={misses} data-over={misses > limit ? "" : undefined} role="img" aria-label={`Misses ${misses} of ${limit} allowed`}>
            {misses > limit ? <b aria-hidden="true">+{misses - limit}</b> : null}
            {limit <= 12
              ? Array.from({ length: limit }, (_, i) => <i key={i} data-on={i < misses ? "" : undefined} data-last={i === Math.min(misses, limit) - 1 ? "" : undefined} />)
              : `${misses} / ${limit}`}
          </span>
        </div>
        <ScenePanel scene={info.pic.scene} changes={[]} mirrored={false} fit={fit} kind={kind} over={over![0]} onTap={tap(0, fit)} label={`${title}, the first picture`} />
        <div style={{ height: SEAM }} />
        <ScenePanel scene={info.pic.scene} changes={info.pic.changes} mirrored={mirrored} fit={fit} kind={kind} over={over![1]} onTap={tap(1, fit)} label={`${title}, the picture with the differences${mirrored ? ", mirrored" : ""}`} />
        {button ? (
          <div className="dt-foot" style={{ height: FOOT }}>
            <PlayActions>
              {lastScene ? (
                <PlayButton tone="violet" onClick={done} disabled={locked || !sceneFinished} data-dt-done="">
                  Done
                </PlayButton>
              ) : (
                <PlayButton tone="violet" onClick={skip} disabled={locked || !!end}>
                  Next picture
                </PlayButton>
              )}
            </PlayActions>
          </div>
        ) : null}
      </div>
    );
  };
  return (
    <LooksStage data-polish="spotdiff" data-dt-painted="" className="dt-stage">
      {board}
    </LooksStage>
  );
}

const NOTHING_OVER: Over = { paint: () => undefined };
/** Rings that stand still, for the reveal and the intro's still. */
function useRings(rings: readonly Ring[], fit: PanelFit): Over {
  const key = rings.map((r) => `${r.d.id}:${r.mode}`).join(",");
  const { w, h, y0, s } = fit;
  return useMemo(
    () =>
      key === ""
        ? NOTHING_OVER
        : {
            paint: (g) => {
              const at = { w, h, y0, s };
              for (const { d, mode } of rings) {
                const c = placeOf(d, at, false);
                if (mode === "found") drawFound(g, c, ringR(d, at), 1, 1);
                else drawMissed(g, c.x, c.y, ringR(d, at));
              }
            },
          },
    [key, w, h, y0, s], // eslint-disable-line react-hooks/exhaustive-deps
  );
}

/** The painted reveal: each picture's lower panel with every difference ringed (found gold, missed red), the numbers. */
export function PaintedReveal({ puzzle, myAnswer }: { puzzle: SpotPuzzleData; myAnswer: string | null | undefined }) {
  const pictures = paintedPictures(puzzle);
  const taps = parseSpotTaps(myAnswer, 2);
  const rows = pictures.map((info, i) => {
    const t = taps[i] ?? [];
    const found = info.counted.filter((d) => paintCellsOf(d).some((c) => t.includes(c)));
    const hiddenGot = !!info.hidden && paintCellsOf(info.hidden).some((c) => t.includes(c));
    const known = new Set([...info.counted.flatMap((d) => paintCellsOf(d)), ...(info.hidden ? paintCellsOf(info.hidden) : [])]);
    return { info, found, hiddenGot, misses: t.filter((c) => !known.has(c)).length };
  });
  const first = rows.findIndex((r) => r.found.length < r.info.counted.length);
  const open = Number(
    useRevealViews(
      rows.map((r, i) => ({ id: String(i), label: PAINT_SCENES[r.info.pic.scene].title, tone: r.found.length === r.info.counted.length ? ("good" as const) : ("bad" as const) })),
      { initial: String(Math.max(0, first)), label: "Pictures" },
    ),
  );
  const row = rows[open] ?? rows[0];
  const [width, setWidth] = useState(340);
  const holder = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = holder.current;
    if (!el) return;
    const read = () => setWidth((w) => (Math.abs(w - el.clientWidth) < 1 ? w : el.clientWidth));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fit = panelFit(Math.max(200, width), (width / 1.6) * 2 + GAP);
  const rings: Ring[] = row
    ? [
        ...row.info.counted.map((d): Ring => ({ d, mode: row.found.includes(d) ? "found" : "missed" })),
        ...(row.info.hidden ? [{ d: row.info.hidden, mode: row.hiddenGot ? ("found" as const) : ("missed" as const) }] : []),
      ]
    : [];
  const over = useRings(rings, fit);
  const kind = usePaintedSet(SCENE_SETS[row?.info.pic.scene ?? "harbour"], 450);
  if (!row) return null;
  const totalFound = rows.reduce((n, r) => n + r.found.length, 0);
  const totalDiffs = rows.reduce((n, r) => n + r.info.counted.length, 0);
  const misses = rows.reduce((n, r) => n + r.misses, 0);
  const hiddenRow = rows.find((r) => r.info.hidden);
  return (
    <div className="attn-rv min-h-0 flex-1" data-attn-reveal="spotdiff" data-dt-painted="">
      <div ref={holder} className="w-full">
        <ScenePanel scene={row.info.pic.scene} changes={row.info.pic.changes} mirrored={false} fit={fit} kind={kind} over={over} label={`${PAINT_SCENES[row.info.pic.scene].title} with its differences ringed`} />
      </div>
      <ul className="dt-rv-paint-list" aria-label="The differences" data-dt-diffs="">
        {[...row.info.counted].sort((a, b) => Number(row.found.includes(a)) - Number(row.found.includes(b))).map((d) => (
          <li key={d.id} data-got={row.found.includes(d) ? "" : undefined}>
            {row.found.includes(d) ? "Found: " : "Missed: "}
            {d.what}
          </li>
        ))}
        {row.info.hidden ? (
          <li data-got={row.hiddenGot ? "" : undefined}>
            Hidden: {row.info.hidden.what}
          </li>
        ) : null}
      </ul>
      <RevealLegend
        items={[
          { mark: "found", label: "Found" },
          { mark: "missed", label: "Missed" },
        ]}
      />
      <RevealStats
        game="spotdiff"
        items={[
          { id: "found", label: "Found", value: `${totalFound} of ${totalDiffs}`, tone: totalFound === totalDiffs ? "good" : undefined },
          { id: "misses", label: "Wrong taps", value: misses, tone: misses ? "bad" : undefined },
          hiddenRow ? { id: "hidden", label: "Hidden one", value: hiddenRow.hiddenGot ? "Found" : "Missed", tone: hiddenRow.hiddenGot ? "good" : undefined } : null,
        ]}
      />
    </div>
  );
}

/** The painted intro still: the market's two panels, a few changes ringed. */
export function PaintedIntroExample() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(300);
  useLayoutEffect(() => {
    if (ref.current) setWidth(ref.current.clientWidth || 300);
  }, []);
  const fit = panelFit(width, (width / 1.6) * 2 + GAP);
  const market = PAINT_SCENES.market.diffs;
  const changes = ["awning", "apples", "sign", "cat", "lantern2", "barrel"];
  const rings: Ring[] = market.filter((d) => d.id === "awning" || d.id === "sign").map((d) => ({ d, mode: "found" as const }));
  const over = useRings(rings, fit);
  const kind = usePaintedSet(SCENE_SETS.market, 450);
  // The still's own scene first, then the other two: a round deals any two of the three.
  useEffect(() => {
    void SCENE_SETS.market.load().then(() => Promise.all([SCENE_SETS.harbour.load(), SCENE_SETS.camp.load()]));
  }, []);
  return (
    <div ref={ref} className="dt-paint-board w-full" data-dt-painted="">
      <ScenePanel scene="market" changes={[]} mirrored={false} fit={fit} kind={kind} over={over} label="A night market" />
      <ScenePanel scene="market" changes={changes} mirrored={false} fit={fit} kind={kind} over={over} label="The same market with six differences" />
    </div>
  );
}
