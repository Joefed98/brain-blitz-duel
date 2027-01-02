import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { boardBox } from "@/lib/boardBox";
import { BOARD_TRAY_PAD, PLAY_COUNT_H, planCentre, setBoardFinishHandlers, type BoardFinishHandlers } from "@/lib/frame/puzzleFrame";

export { playBoardFinish } from "@/lib/frame/boardFinish";

/**
 * The puzzle frame's React side (lib/frame/puzzleFrame.ts has the rules): GameLayout mounts `PuzzleFrameHost` round a
 * puzzle's live round on a phone; a stage uses `useFrameFigure` and `useBoardFinish`. Presentation only.
 */

/** A game's main live figure: "18 / 46 par", "3 of 6 found", "Working 42". */
export interface FrameFigure {
  /** The figure itself, short ("18", "42", "3"). */
  value: string | number;
  /** What it is, said before it ("Moves", "Working"). */
  label?: string;
  /** Out of what ("46" draws "/ 46"). */
  of?: string | number;
  /** The unit after it ("par", "found"). */
  unit?: string;
  /** One quiet working line under it ("Drag the gold line, then Place"). */
  sub?: string;
  /** "warn" draws the figure in the alert colour (one move left…); "caution" in the warm orange (running low). */
  tone?: "warn" | "caution" | "gold";
  /**
   * "row" (opt-in; the Word galleries, 14 Dec 2026): the figure at the slot's left ("4 / 53 words", no label before it)
   * and `side` on its right. "lead" (opt-in; the comebacks galleries, 18 Dec 2026, kit.css `.figure`): the figure at the
   * left ("1 / par 2"), its label in bold and `sub` under it on its right. Without either the figure is centred, as every
   * other game draws it.
   */
  layout?: "row" | "lead";
  /** With `layout: "row"`: what stands on the right, in order (pills, or one big figure such as "par 11"). */
  side?: FrameSide[];
  /**
   * Columns beside the centred figure, each a small label over its value, divided by a thin rule (the new-games
   * gallery's kit, Dec 2026: "254 km | Best 442 km | Towns 7 / 11"). Not with `layout: "row"`.
   */
  cols?: FrameCol[];
}

/** One column beside a centred figure: a small label (set in capitals by CSS) over its value. */
export interface FrameCol {
  label: string;
  value: string | number;
  tone?: "gold" | "warn" | "caution";
}

/** One item on the right of a row figure. */
export interface FrameSide {
  /** "pill" (the default): a dark pill, label then value. "big": the label small, then the value at the figure's size. */
  kind?: "pill" | "big";
  label?: string;
  value: string | number;
  /** Words after a big value ("strikes left"), in two short lines when they need them. */
  unit?: string;
  /** "gold" draws the value in gold; "warn" / "caution" as the figure's tones. */
  tone?: "gold" | "warn" | "caution";
  /** Pips before the item: `on` of `of` lit (Strikeout's vowel guesses). */
  pips?: { on: number; of: number };
  /** A small picture before the value (a public file's URL, decorative). */
  icon?: string;
}

interface FrameApi {
  setFigure: (figure: FrameFigure | null) => void;
  setFinish: (handlers: BoardFinishHandlers | null) => void;
  /** The slot is showing the game's own figure (so its twin on the board is hidden). */
  ownShown: boolean;
  /** The frame is on (a phone's or tablet's live puzzle round). */
  on: boolean;
  /** The count's own strip at the play space's top (Placement.tsx PlayCount), and how a count takes or leaves it. */
  countHost: HTMLElement | null;
  setCount: (on: boolean) => void;
}

const FrameApiContext = createContext<FrameApi | null>(null);

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * The one small API for a game's big figure. Pass the figure (or null); it is drawn in the frame's slot whenever the board
 * leaves room for it. Returns true while it shows there: the game then hides its own copy (or marks that copy
 * `data-figure-twin`, which the frame hides for it), so a number is never on screen twice. Outside a live round (an
 * intro demo, a reveal) it does nothing and returns false.
 */
export function useFrameFigure(figure: FrameFigure | null): boolean {
  const api = useContext(FrameApiContext);
  const key = figure ? JSON.stringify(figure) : "";
  useIsoLayoutEffect(() => {
    if (!api) return;
    api.setFigure(figure);
  }, [api, key]); // eslint-disable-line react-hooks/exhaustive-deps
  useIsoLayoutEffect(() => (api ? () => api.setFigure(null) : undefined), [api]);
  return Boolean(api && figure && api.ownShown);
}

/** The strip a game's count is drawn in (Placement.tsx PlayCount), kept while the count is mounted; null outside the frame. */
export function usePlayCountHost(): HTMLElement | null {
  const api = useContext(FrameApiContext);
  const setCount = api?.on ? api.setCount : null;
  useIsoLayoutEffect(() => {
    if (!setCount) return;
    setCount(true);
    return () => setCount(false);
  }, [setCount]);
  return api?.on ? api.countHost : null;
}

/** True while the puzzle frame is on round this stage (a phone's or tablet's live round; never a demo or reveal). */
export function usePuzzleFrameOn(): boolean {
  return Boolean(useContext(FrameApiContext)?.on);
}

/**
 * A stage's own in-world finishes (lib/frame/puzzleFrame.ts BoardFinishHandlers). Without this hook, or for a kind it
 * leaves out, the frame plays its default on the board.
 */
export function useBoardFinish(handlers: BoardFinishHandlers): void {
  const api = useContext(FrameApiContext);
  const latest = useRef(handlers);
  latest.current = handlers;
  useIsoLayoutEffect(() => {
    if (!api) return;
    const set: BoardFinishHandlers = {};
    if (handlers.win) set.win = (ctx) => latest.current.win?.(ctx);
    if (handlers.loss) set.loss = (ctx) => latest.current.loss?.(ctx);
    if (handlers.replacesTally) set.replacesTally = true;
    if (handlers.lossOnVerdict) set.lossOnVerdict = true;
    api.setFinish(set);
    return () => api.setFinish(null);
  }, [api, Boolean(handlers.win), Boolean(handlers.loss), Boolean(handlers.replacesTally), Boolean(handlers.lossOnVerdict)]); // eslint-disable-line react-hooks/exhaustive-deps
}

// ------------------------------------------------------------------ centring (DOM only, before every paint)

interface Box {
  top: number;
  bottom: number;
}

const visible = (el: Element) => {
  const cs = getComputedStyle(el);
  return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity) > 0;
};

/** The drawn extent of an element: its highest and lowest visible leaf (a canvas, button, image or drawing is a leaf). */
function drawn(el: Element, skip: (el: Element) => boolean): Box | null {
  if (skip(el)) return null;
  const cs = getComputedStyle(el);
  if (cs.display === "none" || cs.visibility === "hidden") return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) {
    if (cs.display === "contents") return merge(Array.from(el.children).map((c) => drawn(c, skip)));
    return null;
  }
  const leaf = el.children.length === 0 || el.matches("canvas, button, img, svg, [role='button']");
  if (leaf) return { top: r.top, bottom: r.bottom };
  return merge(Array.from(el.children).map((c) => drawn(c, skip)));
}

/** How far an element's outer box shadows reach past its box (down, up), read from the computed style. */
function shadowReach(el: Element): { down: number; up: number } {
  const v = getComputedStyle(el).boxShadow;
  if (!v || v === "none") return { down: 0, up: 0 };
  let down = 0;
  let up = 0;
  for (const part of v.split(/,(?![^(]*\))/)) {
    if (/\binset\b/.test(part)) continue;
    const n = (part.replace(/(rgba?|oklab|oklch|color|hsla?)\([^)]*\)/g, "").match(/-?[\d.]+px/g) ?? []).map((x) => parseFloat(x));
    const [, y = 0, blur = 0, spread = 0] = n;
    down = Math.max(down, y + blur + spread);
    up = Math.max(up, blur + spread - y);
  }
  return { down, up };
}

/** The board's drawn box with its outer shadows (a board's drop shadow must not be cut by the play space's clip). */
function shadowed(arena: Element, box: Box, k = 1): Box {
  let { top, bottom } = box;
  for (const el of [arena, ...Array.from(arena.querySelectorAll("*"))].slice(0, 400)) {
    const cs = getComputedStyle(el);
    // Hidden pieces too: a board that hides itself while it fits (Box Six) has the same shadow once it shows.
    if (cs.boxShadow === "none" || cs.display === "none") continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const { down, up } = shadowReach(el);
    // The shadow's reach is in the element's own px; the box is on screen (`k` screen px to one).
    if (down > 4) bottom = Math.max(bottom, r.bottom + down * k);
    if (up > 4) top = Math.min(top, r.top - up * k);
  }
  return { top, bottom };
}

/** An arena that paints itself (boardBox's own test) or has something shown in flow inside it. */
function showsAnything(arena: Element): boolean {
  const cs = getComputedStyle(arena);
  const clear = (c: string) => c === "" || c === "transparent" || /rgba\([^)]*,\s*0\)$/.test(c);
  if (/^(CANVAS|svg|IMG)$/i.test(arena.tagName) || !clear(cs.backgroundColor) || cs.backgroundImage !== "none") return true;
  const walk = (el: Element, depth: number): boolean => {
    const s = getComputedStyle(el);
    if (s.display === "none" || s.visibility === "hidden" || s.position === "absolute" || s.position === "fixed") return false;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    if (el.children.length === 0 || depth > 12) return true;
    return Array.from(el.children).some((c) => walk(c, depth + 1));
  };
  return Array.from(arena.children).some((c) => walk(c, 1));
}

/** Where an element's pieces are laid out, shown or not (display: none aside): a row whose text toggles its visibility or
    opacity reads the same either way. */
function laidOut(el: Element, skip: (el: Element) => boolean): Box | null {
  if (skip(el) || getComputedStyle(el).display === "none") return null;
  const r = el.getBoundingClientRect();
  const leaf = el.children.length === 0 || el.matches("canvas, button, img, svg, [role='button']");
  if (leaf) return r.width > 0 && r.height > 0 ? { top: r.top, bottom: r.bottom } : null;
  return merge(Array.from(el.children).map((c) => laidOut(c, skip)));
}

function merge(boxes: (Box | null)[]): Box | null {
  const real = boxes.filter((b): b is Box => b !== null);
  if (!real.length) return null;
  return { top: Math.min(...real.map((b) => b.top)), bottom: Math.max(...real.map((b) => b.bottom)) };
}

/** A column child that is (or holds) the controls; the board's own arena never is (a sign tray on the board is the board's). */
const isControls = (el: Element) => el.matches("[data-game-controls]") || (!el.matches("[data-game-arena]") && el.querySelector("[data-game-controls]") !== null);
const positioned = (el: Element) => {
  const p = getComputedStyle(el).position;
  return p === "absolute" || p === "fixed";
};

export interface FrameState {
  /** The slot's room is kept, and what fills it ("room": nothing yet, so nothing is hidden for it). */
  slot: "own" | "default" | "room" | null;
}

/**
 * Centres the board group and decides the slot, before every paint: once at mount, then on every DOM change in the stage
 * (a MutationObserver's callback runs before the frame is drawn) and every size change (a ResizeObserver's too). The
 * group moves by `translate` alone, so nothing it holds changes size and no observer is woken by the move.
 */
function attachCentring(layout: HTMLElement, region: HTMLElement, hasOwn: () => boolean, hasCount: () => boolean, onState: (s: FrameState) => void): () => void {
  let shift = 0;
  let moved: HTMLElement[] = [];
  let last = "";
  /** The placement applied (shift and the slot's room), once the board has first been placed. */
  let placed: { shift: number; room: boolean } | null = null;
  // The play space the placement was made for: a change of the space itself (the viewport or insets settling, the
  // controls' height) re-places at once; only a change in what the board shows waits for a second reading.
  let placedSpace = "";
  /** A different placement read once, applied only if the next frame reads it too (boardBox can misread a board for
      one update while its cells settle; a real change, a resize or a new board, reads the same again). */
  let pending: { shift: number; room: boolean; ripe: boolean } | null = null;
  let confirm = 0;
  const clear = () => {
    for (const el of moved) el.style.removeProperty("translate");
    moved = [];
  };
  const update = () => {
    const stage = region.querySelector<HTMLElement>("[data-game-stage]");
    // A finish belongs to its board: a new board on the same screen starts clean.
    if (layout.hasAttribute("data-board-finish") && !stage?.querySelector("[data-board-finished]")) {
      layout.removeAttribute("data-board-finish");
      region.querySelector("[data-board-finish-fx]")?.remove();
    }
    const column = stage?.querySelector<HTMLElement>("[data-stage-column]") ?? stage;
    if (!stage || !column) return apply(0, [], null, []);
    const kids = Array.from(column.children).filter((el) => !el.matches("[data-thumb-row]"));
    const firstControls = kids.findIndex(isControls);
    const group = (firstControls < 0 ? kids : kids.slice(0, firstControls)).filter((el): el is HTMLElement => el instanceof HTMLElement && !positioned(el));
    const arena = group.find((el) => el.matches("[data-game-arena]") || el.querySelector("[data-game-arena]"));
    const arenaEl = arena?.matches("[data-game-arena]") ? arena : arena?.querySelector("[data-game-arena]");
    if (!arenaEl) {
      placed = null;
      return apply(0, [], null, []);
    }
    const r = region.getBoundingClientRect();
    // Readings are on screen; an intro demo's copy of the play screen is drawn scaled (PuzzleDemo.tsx), so screen px are
    // turned into the region's own px (`k` screen px to one; 1 on a live round) before anything is placed or measured.
    const k = region.offsetHeight > 0 && r.height > 0 ? r.height / region.offsetHeight : 1;
    // A board that fills its space refuses the move in its own styles (Chain: `translate: none`): nothing is taken off its readings,
    // or each one would add the same few px again.
    const sh = moved.some((el) => getComputedStyle(el).translate !== "none") ? shift * k : 0;
    // On layout's 1/64 px grid, so a scaled copy decides exactly as the live round does at a threshold (the slot's room).
    const own_ = (y: number) => (k === 1 ? y : r.top + Math.round(((y - r.top) / k) * 64) / 64);
    // At rest: every reading taken through the current shift has it taken off again.
    // The figures the board shows above itself: the status pills (they move into the slot when it shows by default).
    // (all of them, above or under the board: the slot carries every one, so none is on screen twice).
    const pills = Array.from(stage.querySelectorAll<HTMLElement>("[data-hud-pills]")).filter((el) => !el.closest("[data-game-controls]") && el.getBoundingClientRect().height > 0);
    const progress = layout.querySelector("[data-goal-progress]");
    // A game with a count (Placement.tsx) has no slot: its strip stands at the space's top, and the board is centred under it.
    const count = hasCount();
    const own = !count && hasOwn();
    const candidates = own || count ? [] : pills;
    // The board's box with the pills on it set aside or not: boardBox counts shown pills, and whether they show depends on
    // the slot, so the plan reads the board the same either way (the pills hidden for the reading, then put back).
    const boardOf = (skipPills: boolean) => {
      const hide = skipPills ? candidates.filter((c) => arenaEl.contains(c)) : [];
      const kept = hide.map((c) => c.style.visibility);
      for (const c of hide) c.style.visibility = "hidden";
      // A board that shows nothing for a moment (Box Six's square hides itself while it fits) is read where it is laid
      // out: boardBox would fall back to the whole arena.
      const read = (showsAnything(arenaEl) ? boardBox(arenaEl) : laidOut(arenaEl, (e) => hide.includes(e as HTMLElement))) ?? boardBox(arenaEl);
      const b = shadowed(arenaEl, read, k);
      hide.forEach((c, i) => (c.style.visibility = kept[i] ?? ""));
      return { top: Math.max(r.top + sh, Math.min(b.top, read.top - BOARD_TRAY_PAD * k)) - sh, bottom: Math.max(b.bottom, read.bottom + BOARD_TRAY_PAD * k) - sh };
    };
    const measure = (skipPills: boolean) => {
      const skip = (el: Element) => skipPills && candidates.includes(el as HTMLElement);
      const { top: boardTop, bottom: boardBottom } = boardOf(skipPills);
      // The board by what it draws (boardBox, above); its wrapper's other parts by what they draw; every other row by
      // where its pieces are laid out, shown or not, so a hint or count that comes and goes never moves the board.
      const box = merge(
        group.map((el) => {
          if (el === arenaEl || el.contains(arenaEl)) return drawn(el, (e) => e === arenaEl || skip(e));
          return laidOut(el, skip);
        }),
      );
      return {
        top: Math.min(boardTop, box ? box.top - sh : Infinity),
        bottom: Math.max(boardBottom, box ? box.bottom - sh : -Infinity),
      };
    };
    // The first control below (or the thumb row, once a game moves its buttons into it), else the play space's foot.
    const after = firstControls < 0 ? [] : kids.slice(firstControls);
    const thumb = stage.querySelector("[data-thumb-row]");
    // The controls' own boxes, not what they draw: what they show can change with the slot (a pill they hold hidden while
    // the slot carries it), and the space must not change with it.
    const boxOf = (el: Element | null): Box | null => {
      if (!el || getComputedStyle(el).display === "none") return null;
      const b = el.getBoundingClientRect();
      return b.height > 0 ? { top: b.top, bottom: b.bottom } : null;
    };
    const below = merge([...after.map(boxOf), thumb && thumb.children.length ? boxOf(thumb) : null]);
    const cs = getComputedStyle(column);
    const foot = column.getBoundingClientRect().bottom - (parseFloat(cs.paddingBottom) || 0) * k;
    const bottomLimit = below ? below.top : Math.min(foot, r.bottom);
    // The slot's room is kept wherever the board leaves it, whatever fills it and whenever that arrives (a goal's progress
    // publishes after the first frame): the board's place never waits on a figure.
    const hasFigure = !count;
    const filled = own || Boolean(progress) || candidates.length > 0;
    let at = measure(true);
    // A row the stage lays over the top of its column (Slider's and Interlock's status rows, absolutely placed): the
    // space starts under it, and so does the slot.
    const topRows = kids.filter((el) => !group.includes(el as HTMLElement) && positioned(el) && !isControls(el)).map((el) => drawn(el, () => false));
    const spaceTop = Math.max(r.top + (count ? PLAY_COUNT_H * k : 0), ...topRows.filter((b): b is Box => b !== null && b.bottom <= at.top + 1).map((b) => b.bottom));
    region.style.setProperty("--figure-top", `${Math.round((spaceTop - r.top) / k)}px`);
    let plan = planCentre({ regionTop: own_(spaceTop), bottomLimit: own_(bottomLimit), groupTop: own_(at.top), groupBottom: own_(at.bottom), hasFigure });
    if (!plan.slot && candidates.length) {
      // No slot: the pills stay on the board, so they are part of what is centred.
      at = measure(false);
      plan = planCentre({ regionTop: own_(spaceTop), bottomLimit: own_(bottomLimit), groupTop: own_(at.top), groupBottom: own_(at.bottom), hasFigure: false });
    }
    // Nothing the group lays out (absolutely placed pieces included: Nucleus's letter tiles, which boardBox leaves out)
    // may leave the play space: the shift is held inside it.
    const extent = merge(group.map((el) => laidOut(el, () => false)));
    if (extent && plan.shift !== 0) {
      const lo = Math.ceil(own_(r.top - (extent.top - sh) + r.top) - r.top);
      const hi = Math.floor(own_(Math.min(r.bottom, bottomLimit) - (extent.bottom - sh) + r.top) - r.top);
      plan = { ...plan, shift: lo > hi ? 0 : Math.min(Math.max(plan.shift, Math.min(0, lo)), Math.max(0, hi)) };
    }
    const slot: FrameState["slot"] = plan.slot ? (own ? "own" : filled ? "default" : "room") : null;
    const want = { shift: plan.shift, room: plan.slot };
    // While a home-screen app's round is still held hidden (PhoneShell's geometry hold) nothing is seen: place at once.
    const held = region.closest("[data-geometry-hold]") !== null;
    const space = `${Math.round(r.top)},${Math.round(r.bottom)},${Math.round(spaceTop)},${Math.round(bottomLimit)}`;
    if (!held && placed && space === placedSpace && (Math.abs(want.shift - placed.shift) > 2 || want.room !== placed.room)) {
      // A new placement is read once, then again on a later frame (`ripe`, set by the frame callback) before it applies.
      if (!pending || Math.abs(pending.shift - want.shift) > 2 || pending.room !== want.room) {
        pending = { ...want, ripe: false };
        // PhoneShell's geometry hold keeps a home-screen app's round hidden while a placement is still being confirmed.
        region.setAttribute("data-frame-pending", "");
      }
      if (!pending.ripe) {
        if (!confirm)
          confirm = requestAnimationFrame(() => {
            confirm = 0;
            if (pending) pending.ripe = true;
            update();
          });
        return;
      }
    }
    pending = null;
    region.removeAttribute("data-frame-pending");
    // The placement, for the geometry hold's reading (a hold ends only once the board has stopped moving).
    region.setAttribute("data-frame-placed", `${want.shift}${want.room ? "r" : ""}`);
    placed = want;
    placedSpace = space;
    apply(plan.shift, group, slot, slot === "default" ? candidates : []);
  };
  const apply = (nextShift: number, group: HTMLElement[], slot: FrameState["slot"], mirrored: HTMLElement[]) => {
    let next = nextShift;
    for (const el of Array.from(region.querySelectorAll("[data-game-stage] [data-hud-pills]"))) el.toggleAttribute("data-phone-mirrored", mirrored.includes(el as HTMLElement));
    // A change of a pixel or two (rounding, a sub-pixel font) keeps the board where it is.
    const sameGroup = shift === 0 || (group.length === moved.length && group.every((el, i) => el === moved[i]));
    if (sameGroup && Math.abs(next - shift) <= 2) next = shift;
    if (next !== shift || (next !== 0 && !sameGroup)) {
      clear();
      shift = next;
      if (shift !== 0) {
        for (const el of group) el.style.setProperty("translate", `0 ${shift}px`);
        moved = group;
      }
      region.style.setProperty("--board-shift", `${shift}px`);
      // The tray (GameFrame useBoardTray) follows the board it hugs.
      region.dispatchEvent(new Event("duelz-board-moved"));
    }
    if (slot && slot !== "room") layout.setAttribute("data-figure-slot", slot);
    else layout.removeAttribute("data-figure-slot");
    // Where the slot's room is kept (shown or still empty), for the checks' reading of the space.
    region.toggleAttribute("data-figure-room", Boolean(slot));
    const key = `${slot}`;
    if (key !== last) {
      last = key;
      onState({ slot });
    }
  };
  update();
  const stage = region.querySelector("[data-game-stage]");
  const mutations = new MutationObserver(update);
  mutations.observe(stage ?? region, { childList: true, subtree: true, characterData: true });
  const sizes = new ResizeObserver(update);
  // Re-observing a stable box schedules a fresh initial measurement. Updating
  // a word or an SVG inside it already invokes the mutation measurement above.
  let observed = new Set<Element>();
  const watchSizes = () => {
    const next = new Set<Element>([region]);
    const column = region.querySelector("[data-game-stage] [data-stage-column]") ?? region.querySelector("[data-game-stage]");
    if (column) {
      next.add(column);
      for (const child of Array.from(column.children)) {
        next.add(child);
        for (const inner of Array.from(child.children)) next.add(inner);
      }
    }
    for (const el of observed) if (!next.has(el)) sizes.unobserve(el);
    for (const el of next) if (!observed.has(el)) sizes.observe(el);
    observed = next;
  };
  watchSizes();
  const rewatch = new MutationObserver(watchSizes);
  rewatch.observe(stage ?? region, { childList: true, subtree: true });
  window.addEventListener("resize", update);
  stage?.addEventListener("animationend", update);
  stage?.addEventListener("transitionend", update);
  document.fonts?.addEventListener?.("loadingdone", update);
  return () => {
    cancelAnimationFrame(confirm);
    mutations.disconnect();
    rewatch.disconnect();
    sizes.disconnect();
    window.removeEventListener("resize", update);
    stage?.removeEventListener("animationend", update);
    stage?.removeEventListener("transitionend", update);
    document.fonts?.removeEventListener?.("loadingdone", update);
    clear();
    region.style.removeProperty("--board-shift");
    region.style.removeProperty("--figure-top");
    layout.removeAttribute("data-figure-slot");
    region.removeAttribute("data-figure-room");
    region.removeAttribute("data-frame-pending");
    region.removeAttribute("data-frame-placed");
    layout.removeAttribute("data-board-finish");
    region.querySelector("[data-board-finish-fx]")?.remove();
  };
}

// ------------------------------------------------------------------ the slot

/** The board's own figures the default slot carries: the goal's progress, then the status pills above the board. */
function useDefaultFigures(layout: { current: HTMLElement | null }, on: boolean): { label: string; value: string; tone: string | null }[] {
  const [figures, setFigures] = useState<{ label: string; value: string; tone: string | null }[]>([]);
  useIsoLayoutEffect(() => {
    const root = layout.current;
    if (!on || !root) return setFigures((prev) => (prev.length ? [] : prev));
    let frame = 0;
    const read = () => {
      frame = 0;
      const progress = root.querySelector("[data-goal-progress]")?.textContent?.trim();
      const pills = Array.from(root.querySelectorAll("[data-game-stage] [data-hud-pills][data-phone-mirrored] .hud-pill")).map((el) => ({
        label: el.querySelector(".hud-pill-label")?.textContent?.trim() ?? "",
        value: el.querySelector(".hud-pill-value")?.textContent?.trim() ?? "",
        tone: el.getAttribute("data-tone"),
      }));
      // A pill that says what the progress already says ("Pairs 0 / 10" beside "0 / 10 pairs") is left out.
      const digits = (t: string) => t.replace(/[^0-9/]/g, "");
      const said = progress ? digits(progress) : "";
      const kept = pills.filter((p) => !said || digits(p.value) !== said);
      const next = [...(progress ? [{ label: "Progress", value: progress, tone: null }] : []), ...kept];
      setFigures((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    read();
    const watch = new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(read);
    });
    watch.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["data-phone-mirrored"] });
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [on]);
  return figures;
}

/** Fits a line on one line down to 10 px, then lets it take two (never "…"). */
function FitLine({ className, children, max }: { className: string; children: ReactNode; max: number }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.removeAttribute("data-two-lines");
    let size = max;
    el.style.fontSize = `${size}px`;
    while (size > 10 && el.scrollWidth > el.clientWidth + 0.5) {
      size -= 1;
      el.style.fontSize = `${size}px`;
    }
    if (el.scrollWidth > el.clientWidth + 0.5) el.setAttribute("data-two-lines", "");
  });
  return (
    <span ref={ref} className={className}>
      {children}
    </span>
  );
}

function SideItem({ item }: { item: FrameSide }) {
  return (
    <span className="figure-side-item" data-kind={item.kind ?? "pill"} data-tone={item.tone}>
      {item.pips ? (
        <span className="figure-side-pips" aria-label={`${item.pips.on} of ${item.pips.of}`}>
          {Array.from({ length: item.pips.of }, (_, i) => (
            <i key={i} data-on={i >= item.pips!.of - item.pips!.on ? "" : undefined} />
          ))}
        </span>
      ) : null}
      {item.icon ? <img className="figure-side-icon" src={item.icon} alt="" aria-hidden="true" /> : null}
      {item.label ? <span className="figure-side-label">{item.label}</span> : null}
      <span className="figure-side-value">{item.value}</span>
      {item.unit ? <span className="figure-side-unit">{item.unit}</span> : null}
    </span>
  );
}

function OwnFigure({ figure }: { figure: FrameFigure }) {
  if (figure.layout === "lead")
    return (
      <div data-figure-own="" data-figure-lead="" data-tone={figure.tone}>
        <div className="figure-line">
          <span className="figure-value" data-figure-value="">
            {figure.value}
          </span>
          {figure.of !== undefined ? <span className="figure-of">/ {figure.of}</span> : null}
        </div>
        <div className="figure-lead-words">
          {figure.label ? <FitLine className="figure-label" max={15}>{figure.label}</FitLine> : null}
          {figure.sub ? <FitLine className="figure-sub" max={13}>{figure.sub}</FitLine> : null}
        </div>
      </div>
    );
  if (figure.layout === "row")
    return (
      <div data-figure-own="" data-figure-row="" data-tone={figure.tone}>
        <div className="figure-line">
          <span className="figure-value" data-figure-value="">
            {figure.value}
          </span>
          {figure.of !== undefined ? <span className="figure-of">/{figure.of}</span> : null}
          {figure.unit ? <span className="figure-unit">{figure.unit}</span> : null}
        </div>
        {figure.side?.length ? (
          <div className="figure-side">
            {figure.side.map((item, i) => (
              <SideItem key={`${item.label ?? ""}-${i}`} item={item} />
            ))}
          </div>
        ) : null}
      </div>
    );
  if (figure.cols?.length)
    return (
      <div data-figure-own="" data-figure-cols="" data-tone={figure.tone}>
        <div className="figure-line">
          {figure.label ? <FitLine className="figure-label" max={15}>{figure.label}</FitLine> : null}
          <span className="figure-value" data-figure-value="">
            {figure.value}
          </span>
          {figure.of !== undefined ? <span className="figure-of">/ {figure.of}</span> : null}
          {figure.unit ? <FitLine className="figure-unit" max={15}>{figure.unit}</FitLine> : null}
        </div>
        {figure.cols.map((col, i) => (
          <div key={`${col.label}-${i}`} className="figure-col" data-tone={col.tone}>
            <FitLine className="figure-col-label" max={13}>{col.label}</FitLine>
            <span className="figure-col-value">{col.value}</span>
          </div>
        ))}
      </div>
    );
  return (
    <div data-figure-own="" data-tone={figure.tone}>
      <div className="figure-line">
        {figure.label ? <FitLine className="figure-label" max={15}>{figure.label}</FitLine> : null}
        <span className="figure-value" data-figure-value="">
          {figure.value}
        </span>
        {figure.of !== undefined ? <span className="figure-of">/ {figure.of}</span> : null}
        {figure.unit ? <FitLine className="figure-unit" max={15}>{figure.unit}</FitLine> : null}
      </div>
      {figure.sub ? <FitLine className="figure-sub" max={15}>{figure.sub}</FitLine> : null}
    </div>
  );
}

function DefaultFigures({ figures }: { figures: { label: string; value: string; tone: string | null }[] }) {
  return (
    <dl data-figure-default="">
      {figures.map((f, i) => (
        <div key={`${f.label}-${i}`} className="figure-cell" data-main={i === 0 ? "" : undefined} data-tone={f.tone ?? undefined}>
          <dt>
            <FitLine className="figure-cell-label" max={13}>{f.label}</FitLine>
          </dt>
          <dd data-figure-value="">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Round a puzzle's live round on a phone (GameLayout): the figure slot at the top of the play space, the centring, and
 * the stage's figure and finishes. `on` false (a computer's arena, an arcade screen): children only.
 */
export function PuzzleFrameHost({
  on,
  type,
  children,
}: {
  on: boolean;
  type: string | undefined;
  children: ReactNode;
}) {
  const [figure, setFigure] = useState<FrameFigure | null>(null);
  const [state, setState] = useState<FrameState>({ slot: null });
  const ownRef = useRef(false);
  ownRef.current = Boolean(figure);
  const [counting, setCount] = useState(false);
  const [countHost, setCountHost] = useState<HTMLElement | null>(null);
  const countRef = useRef(false);
  countRef.current = counting;
  const layout = useRef<HTMLElement | null>(null);
  // The slot's own box: its parent is the game region (a parent's ref is not yet attached when a child's layout effect runs).
  const box = useRef<HTMLDivElement | null>(null);
  useIsoLayoutEffect(() => {
    const host = box.current?.parentElement ?? null;
    // The live round's layout, or an intro demo's copy of the practice screen (PuzzleDemo.tsx, data-frame-root): the
    // demo lays its board out exactly as the live round does, so a demo recorded in the frame lands every touch.
    const root = host?.closest<HTMLElement>("[data-round-layout], [data-frame-root]") ?? null;
    layout.current = root;
    if (!on || !root || !host) return;
    return attachCentring(root, host, () => ownRef.current, () => countRef.current, setState);
  }, [on]);
  // A row figure (the Word gallery's) keeps its slot's room above the board (puzzle-frame.css data-figure-reserve), so the
  // board is laid out under it and the figure always shows, as the gallery draws it. Opt-in: other figures as before.
  const reserve = on && figure?.layout === "row";
  useIsoLayoutEffect(() => {
    box.current?.parentElement?.toggleAttribute("data-figure-reserve", reserve);
  }, [reserve]);
  useIsoLayoutEffect(() => {
    box.current?.parentElement?.toggleAttribute("data-play-count-room", on && counting);
  }, [on, counting]);
  // A figure arriving or leaving can open or close the slot: decide again before the frame is drawn.
  useIsoLayoutEffect(() => {
    const stage = box.current?.parentElement?.querySelector("[data-game-stage]");
    stage?.dispatchEvent(new Event("animationend"));
  }, [Boolean(figure), reserve, counting]);
  const api = useMemo<FrameApi>(
    () => ({
      setFigure: (f) => setFigure((prev) => (JSON.stringify(prev) === JSON.stringify(f) ? prev : f)),
      setFinish: (h) => {
        if (type) setBoardFinishHandlers(type, h);
      },
      ownShown: state.slot === "own",
      on,
      countHost,
      setCount,
    }),
    [type, state.slot, on, countHost],
  );
  const defaults = useDefaultFigures(layout, on && state.slot === "default");
  return (
    <FrameApiContext.Provider value={api}>
      {children}
      {on ? <div ref={setCountHost} className="play-count-host" /> : null}
      {on ? (
        <div ref={box} data-figure-slot-box="" aria-live="polite" className="figure-slot" hidden={state.slot !== "own" && !(state.slot === "default" && defaults.length)}>
          {state.slot === "own" && figure ? <OwnFigure figure={figure} /> : state.slot === "default" && defaults.length ? <DefaultFigures figures={defaults} /> : null}
        </div>
      ) : null}
    </FrameApiContext.Provider>
  );
}
