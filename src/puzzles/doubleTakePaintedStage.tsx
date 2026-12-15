/**
 * Double Take spotRev 5's stage and reveal (the Attention redesign, 14 Dec 2026; Joe's gallery, round 3): two painted,
 * lit scenes, each shown as two full-width panels (the lower one with the changes, mirrored on Expert) growing up and
 * down into the play space, every difference tappable over 44 px, a gold ring per find, "found x of n" as the frame's
 * figure. Win: every ring flashes gold in turn, then the scene comes alive in both panels. Loss: the missed ones circled
 * red. The answer and its grading are today's ("cells|cells" on the tap grid, doubleTakePainted.ts). Display only.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useBoardFinish, useFrameFigure } from "@/components/frame/PuzzleFrame";
import { useGoalProgress, useLevelGoal } from "@/components/duel/GameFrame";
import { attnSound, lightBoardFinish } from "@/components/puzzles/attention/attentionFx";
import { RevealLegend, RevealStats } from "@/components/puzzles/attention/RevealParts";
import { useRevealViews } from "@/components/duel/revealContext";
import { gameFx } from "@/lib/fx/kit";
import { useGameKeys } from "@/lib/desktop";
import { canvasRatio } from "@/lib/battery";
import { BOARD_TRAY_PAD, FIGURE_GAP, FIGURE_SLOT_H } from "@/lib/frame/puzzleFrame";
import { parseSpotTaps, SPOT_TWO_WRONG_LIMIT } from "@/lib/duel/attentionRev";
import { spotMissLimit, spotMirrored, spotPerPicture } from "@/lib/duel/attentionLevels";
import {
  PAINT_PLAY_H,
  PAINT_SCENES,
  PAINT_W,
  PAINT_Y0,
  PAINT_Y1,
  paintCellAt,
  paintCellsOf,
  paintDiff,
  paintTapR,
  type PaintDiff,
  type PaintedPicture,
} from "@/lib/duel/doubleTakePainted";
import { SCENE_PAINTERS } from "./doubleTakeScenes";
import type { PuzzleStageProps } from "./types";
import type { SpotPuzzleData } from "@/lib/duel/types";
import "@/polish-attention/attention-redesign.css";

const GAP = 6;
/** The rings' colours (canvas art; the tokens' gold and red). */
const GOLD = "#F2C75C";
const RED = "#FF4D5E";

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

type Ring = { d: PaintDiff; mode: "found" | "missed" | "hidden"; t?: number };

function drawRing(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, mode: Ring["mode"], t = 1): void {
  ctx.save();
  if (mode === "missed") {
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = RED;
    ctx.lineWidth = 3;
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // A cross badge on the ring, so the colour is never the only signal.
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
  } else {
    ctx.globalAlpha = Math.min(1, t * 1.4);
    const rr = r * (0.75 + 0.25 * Math.min(1, t));
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3.5;
    if (mode === "hidden") ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "rgba(255,244,210,0.9)";
    ctx.beginPath();
    ctx.arc(x, y, rr - 2.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** One painted panel: the scene (with `changes` when it is the lower panel), the rings, the win's waking light. */
export function ScenePanel({
  scene,
  changes,
  mirrored,
  fit,
  rings,
  alive,
  wrongAt,
  onTap,
  label,
}: {
  scene: PaintedPicture["scene"];
  changes: readonly string[];
  mirrored: boolean;
  fit: { w: number; h: number; y0: number; s: number };
  rings: Ring[];
  /** The win's waking scene: seconds since it woke and how far its lights have come up. */
  alive?: { t: number; p: number } | null;
  wrongAt?: { x: number; y: number } | null;
  onTap?: (x: number, y: number, el: HTMLElement) => void;
  label: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const set = useMemo(() => new Set(changes), [changes]);
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ratio = canvasRatio();
    const { w, h, y0, s } = fit;
    if (c.width !== Math.round(w * ratio) || c.height !== Math.round(h * ratio)) {
      c.width = Math.round(w * ratio);
      c.height = Math.round(h * ratio);
    }
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (mirrored) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.scale(s, s);
    ctx.translate(0, -y0);
    const painter = SCENE_PAINTERS[scene];
    painter.paint(ctx, set);
    if (alive && alive.p > 0) painter.alive?.(ctx, alive.t, alive.p);
    ctx.restore();
    // Soft lens light over the painting, lifting as the scene wakes.
    const vg = ctx.createRadialGradient(w / 2, h * 0.45, h * 0.3, w / 2, h / 2, w * 0.75);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, `rgba(0,0,0,${0.35 - 0.15 * (alive?.p ?? 0)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
    for (const ring of rings) {
      const x = mirrored ? w - ring.d.x * s : ring.d.x * s;
      drawRing(ctx, x, (ring.d.y - y0) * s, paintTapR(ring.d) * s, ring.mode, ring.t ?? 1);
    }
    if (wrongAt) {
      ctx.save();
      ctx.strokeStyle = RED;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(wrongAt.x - 7, wrongAt.y - 7);
      ctx.lineTo(wrongAt.x + 7, wrongAt.y + 7);
      ctx.moveTo(wrongAt.x + 7, wrongAt.y - 7);
      ctx.lineTo(wrongAt.x - 7, wrongAt.y + 7);
      ctx.stroke();
      ctx.restore();
    }
  });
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
    </div>
  );
}

const prefersReduced = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function PaintedStage({ puzzle, phaseStartedAt, now, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = puzzle.type === "spotdiff" ? puzzle : null;
  const pictures = useMemo(() => (data ? paintedPictures(data) : []), [data]);
  const key = JSON.stringify(data?.painted ?? null);
  const mirrored = spotMirrored(data);
  const [scene, setScene] = useState(0);
  const [taps, setTaps] = useState<number[][]>(() => pictures.map(() => []));
  const [wrong, setWrong] = useState<{ panel: number; x: number; y: number } | null>(null);
  const [finish, setFinish] = useState<{ kind: "win" | "loss"; at: number } | null>(null);
  const [clock, setClock] = useState(0);
  const submitted = useRef("");
  const combo = useRef(0);
  const lastFind = useRef(-Infinity);
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setScene(0);
    setTaps(pictures.map(() => []));
    setWrong(null);
    setFinish(null);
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

  useLevelGoal("spotdiff", data && perPicture !== 6 ? `Find ${perPicture} differences in each` : null);
  useGoalProgress(null);
  const figureShown = useFrameFigure(
    data
      ? {
          value: foundDiffs.length,
          label: "found",
          of: total,
          unit: `Picture ${scene + 1} of ${pictures.length}`,
          ...(finish?.kind === "loss" ? { tone: "warn" as const } : finish?.kind === "win" ? { tone: "gold" as const } : {}),
        }
      : null,
  );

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

  useEffect(() => {
    if (!wrong) return;
    const t = setTimeout(() => setWrong(null), 500);
    return () => clearTimeout(t);
  }, [wrong]);

  // The board's size: the stage's own box less the controls and the figure's slot.
  const space = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = space.current;
    if (!el) return;
    const region = el.closest<HTMLElement>("[data-game-stage]") ?? el;
    const read = () => {
      const r = region.getBoundingClientRect();
      // The play space as the frame measures it: the region less one row of controls (the gallery's dock, 44 px and its
      // gap) and the tray's padding. Never the controls' own height: their found chip shows only while the figure's slot
      // is closed, and measuring it would keep the slot closed.
      const w = el.getBoundingClientRect().width;
      const h = r.height - 64 - 2 * BOARD_TRAY_PAD - 8;
      setBox((prev) => (prev && Math.abs(prev.w - w) < 1 && Math.abs(prev.h - h) < 1 ? prev : { w, h }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(region);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Full width first (Joe's gallery): the figure's slot keeps its room only where full-width panels still fit under it;
  // otherwise the frame drops the slot and the count shows in the controls row instead.
  const fullW = Math.max(200, (box?.w ?? 360) - 4);
  const roomH = Math.max(260, box?.h ?? 480);
  // (16 px more for the found rings' and panels' drawn edges, which the frame's measure counts)
  const withSlot = roomH - FIGURE_SLOT_H - 2 * FIGURE_GAP - 16;
  const fit = panelFit(fullW, 2 * Math.floor(fullW / 1.6) + GAP <= withSlot ? withSlot : roomH);

  // The win: each ring flashes gold in turn, then the rings fade and the scene wakes (a frame loop for its length only).
  useEffect(() => {
    if (finish?.kind !== "win" || prefersReduced()) return;
    let raf = 0;
    const tick = () => {
      setClock(performance.now());
      if (performance.now() - finish.at < 4000) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [finish]);

  useBoardFinish(
    data
      ? {
          win: (fin) => {
            lightBoardFinish(fin);
            const { reduced } = fin;
            setFinish({ kind: "win", at: performance.now() });
            if (!reduced) gameFx("win", boardRef.current, { silent: true });
            return reduced ? 240 : 1800;
          },
          loss: (fin) => {
            lightBoardFinish(fin);
            const { reduced } = fin;
            setFinish({ kind: "loss", at: performance.now() });
            attnSound("spotdiff.miss", { volume: 0.4 });
            return reduced ? 240 : 900;
          },
        }
      : {},
  );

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

  const tap = (panel: number) => (px: number, py: number, el: HTMLElement) => {
    if (locked || finish) return;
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
      setWrong({ panel, x: px, y: py });
      combo.current = 0;
      // A small shake on the panel tapped (none under reduced motion: the kit's own rule).
      gameFx("wrong", el, { silent: true });
    }
  };

  // Rings: found gold; the win flashes every one in turn; the loss circles the missed red.
  const since = finish ? (clock || finish.at) - finish.at : 0;
  const reduced = prefersReduced();
  const step = 200;
  const wake = (foundDiffs.length + 1) * step + 350;
  const fade = finish?.kind === "win" && !reduced ? Math.max(0, 1 - Math.max(0, since - wake) / 500) : 1;
  const rings: Ring[] = [
    ...info.counted.map((d, i): Ring | null => {
      if (foundDiffs.includes(d) || finish?.kind === "win") return { d, mode: "found", t: finish?.kind === "win" && !reduced ? Math.max(0, Math.min(1, (since - i * step) / 220)) * fade : 1 };
      return finish?.kind === "loss" ? { d, mode: "missed" } : null;
    }),
    info.hidden && hiddenFound ? { d: info.hidden, mode: "hidden" as const, t: fade } : null,
  ].filter((r): r is Ring => !!r);
  const alive = finish?.kind === "win" ? (reduced ? { t: 0, p: 1 } : { t: Math.max(0, (since - wake) / 1000), p: Math.max(0, Math.min(1, (since - wake) / 1100)) }) : null;
  const title = PAINT_SCENES[info.pic.scene].title;

  return (
    <div data-stage-column="2" data-polish="spotdiff" data-dt-painted="" className="spot-difference-stage relative flex min-h-0 flex-1 flex-col items-center gap-2">
      <div ref={space} className="flex w-full flex-col items-center">
        <div ref={boardRef} key={scene} data-game-arena="tall" data-dt-paint-board="" data-dt-scene={info.pic.scene} className="dt-paint-board">
          <ScenePanel scene={info.pic.scene} changes={[]} mirrored={false} fit={fit} rings={rings} alive={alive} wrongAt={wrong?.panel === 0 ? wrong : null} onTap={tap(0)} label={`${title}, the first picture`} />
          <ScenePanel scene={info.pic.scene} changes={info.pic.changes} mirrored={mirrored} fit={fit} rings={rings} alive={alive} wrongAt={wrong?.panel === 1 ? wrong : null} onTap={tap(1)} label={`${title}, the picture with the differences${mirrored ? ", mirrored" : ""}`} />
        </div>
      </div>
      <div data-game-controls="actions" data-dt-paint-controls="" className="dt-paint-controls">
        {figureShown ? null : (
          <span className="dt-paint-chip" data-dt-found={foundDiffs.length}>
            Found {foundDiffs.length} of {total}
          </span>
        )}
        {/* The gallery's misses chip: one pip a miss allowed, lit red as they're used (the words for screen readers). */}
        <span
          className="dt-paint-chip"
          data-dt-misses={misses}
          data-over={misses > limit ? "" : undefined}
          role="img"
          aria-label={`Misses ${misses} of ${limit} allowed`}
        >
          Misses
          {/* While the figure's slot is closed the found chip joins this row: the misses go to words, so the row
              stays one line (a second row would keep the slot closed). */}
          {limit <= 12 && figureShown ? (
            <span className="dt-paint-pips" aria-hidden="true">
              {Array.from({ length: limit }, (_, i) => (
                <i key={i} data-on={i < misses ? "" : undefined} />
              ))}
            </span>
          ) : (
            <b aria-hidden="true">
              {misses} / {limit}
            </b>
          )}
        </span>
        {info.hidden ? (
          <span className="dt-paint-chip" data-dt-hidden={hiddenFound ? "found" : "open"}>
            {hiddenFound ? "Hidden one found" : "One more is hidden"}
          </span>
        ) : null}
        {!lastScene ? (
          <button type="button" onClick={skip} disabled={locked} data-attn-action={sceneFinished ? "primary" : "secondary"} className="attn-action dt-paint-next tap-target rounded-xl font-display text-sm font-bold tracking-wide disabled:opacity-40">
            Next picture
          </button>
        ) : (
          <button type="button" onClick={done} disabled={locked || !sceneFinished} data-dt-done="" data-attn-action="primary" className="attn-action dt-paint-next tap-target rounded-xl font-display text-sm font-bold tracking-wide disabled:opacity-40">
            Done
          </button>
        )}
      </div>
    </div>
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
  if (!row) return null;
  const fit = panelFit(Math.max(200, width), (width / 1.6) * 2 + GAP);
  const rings: Ring[] = [
    ...row.info.counted.map((d): Ring => ({ d, mode: row.found.includes(d) ? "found" : "missed" })),
    ...(row.info.hidden ? [{ d: row.info.hidden, mode: row.hiddenGot ? ("hidden" as const) : ("missed" as const) }] : []),
  ];
  const totalFound = rows.reduce((n, r) => n + r.found.length, 0);
  const totalDiffs = rows.reduce((n, r) => n + r.info.counted.length, 0);
  const misses = rows.reduce((n, r) => n + r.misses, 0);
  const hiddenRow = rows.find((r) => r.info.hidden);
  return (
    <div className="attn-rv min-h-0 flex-1" data-attn-reveal="spotdiff" data-dt-painted="">
      <div ref={holder} className="w-full">
        <ScenePanel scene={row.info.pic.scene} changes={row.info.pic.changes} mirrored={false} fit={fit} rings={rings} label={`${PAINT_SCENES[row.info.pic.scene].title} with its differences ringed`} />
      </div>
      <ul className="dt-rv-paint-list" aria-label="The differences" data-dt-diffs="">
        {row.info.counted.map((d) => (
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
  return (
    <div ref={ref} className="dt-paint-board w-full" data-dt-painted="">
      <ScenePanel scene="market" changes={[]} mirrored={false} fit={fit} rings={rings} label="A night market" />
      <ScenePanel scene="market" changes={changes} mirrored={false} fit={fit} rings={rings} label="The same market with six differences" />
    </div>
  );
}
