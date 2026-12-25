/**
 * The puzzle frame's in-page measurement (components/frame/PuzzleFrame.tsx), shared by puzzle-frame-check and
 * phone-gap-check: the board's group (what the stage draws above its controls, and the board's tray), the space it is
 * centred in (from the figure slot's or count strip's foot, or the play space's top under any row the stage lays over it, down to the
 * first control or the column's foot), the slot, and any figure shown twice. Run with page.evaluate.
 */
export interface FrameSeen {
  /** The foot of a row the stage lays over its column's top, if any (the slot sits under it). */
  slotTopRow: number | null;
  region: { top: number; bottom: number; left: number } | null;
  slot: { top: number; bottom: number; left: number; right: number } | null;
  /** The shared count strip (components/frame/Placement.tsx PlayCount), which stands in the slot's place in a game that has one. */
  strip: { top: number; bottom: number; left: number; right: number } | null;
  /** The strip's own words, as shown. */
  stripText: string;
  /** What in the stage the strip covers (nothing may be, but wordless decoration marked aria-hidden that takes no input). */
  stripCovers: string[];
  groupTop: number;
  groupBottom: number;
  topLimit: number;
  bottomLimit: number;
  moved: boolean;
  covers: string[];
  twice: string[];
  slotFigures: string[];
}

export function probeFrame(): FrameSeen {
  const regionEl = document.querySelector("[data-game-region]");
  const region = regionEl ? regionEl.getBoundingClientRect() : null;
  const slotEl = document.querySelector(".figure-slot:not([hidden])");
  const slot = slotEl ? slotEl.getBoundingClientRect() : null;
  const stage = document.querySelector("[data-game-stage]");
  const column = stage?.querySelector("[data-stage-column]") ?? stage;
  const shown = (el: Element) => {
    for (let e: Element | null = el; e && e !== document.body; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) return false;
    }
    return true;
  };
  const leaves = [...(column?.querySelectorAll<HTMLElement>("*") ?? [])].filter((el) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    if (!(el.children.length === 0 || el.matches("canvas, button, img, svg"))) return false;
    if (el.closest("svg") && el.tagName.toLowerCase() !== "svg") return false;
    return shown(el);
  });
  // A control on the board itself (a sign tray inside the arena) is part of the board's group.
  const isControl = (el: Element) => {
    const c = el.closest("[data-game-controls], [data-thumb-row]");
    return Boolean(c && !c.closest("[data-game-arena]"));
  };
  const controls = leaves.filter(isControl).map((el) => el.getBoundingClientRect());
  const tray = document.querySelector("[data-game-tray][data-placed]")?.getBoundingClientRect() ?? null;
  // The group: what the stage draws above its controls (or all of it with none), and the board's tray.
  // The controls by their blocks' own boxes (what the frame reads), each block shown in the stage outside the board.
  const blocks = [...(column?.querySelectorAll("[data-game-controls], [data-thumb-row]") ?? [])]
    .filter((el) => !el.closest("[data-game-arena]") && getComputedStyle(el).display !== "none" && el.children.length > 0)
    .map((el) => el.getBoundingClientRect())
    .filter((b) => b.height > 0);
  const firstControl = blocks.length ? Math.min(...blocks.map((b) => b.top)) : controls.length ? Math.min(...controls.map((b) => b.top)) : Infinity;
  // A row the stage lays over its column's top (an absolutely placed status row): not part of the board's group; the
  // space starts under it.
  const overlaid = (el: Element) => {
    for (let e: Element | null = el; e && e !== column; e = e.parentElement) if (e.parentElement === column && getComputedStyle(e).position === "absolute") return true;
    return false;
  };
  const group = leaves.filter((el) => !isControl(el) && !overlaid(el)).map((el) => el.getBoundingClientRect()).filter((b) => b.bottom <= firstControl + 1);
  // Hidden row-figure trays have an empty rect at the viewport origin.
  if (tray && tray.width > 0 && tray.height > 0) group.push(tray);
  // A board's outer drop shadow is part of what the frame centres (so the play space's clip never cuts it).
  const arenaEl = column?.querySelector("[data-game-arena]");
  for (const el of arenaEl ? [arenaEl, ...arenaEl.querySelectorAll("*")].slice(0, 400) : []) {
    const v = getComputedStyle(el).boxShadow;
    if (!v || v === "none" || !shown(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    for (const part of v.split(/,(?![^(]*\))/)) {
      if (/\binset\b/.test(part)) continue;
      const [, y = 0, blur = 0, spread = 0] = (part.replace(/(rgba?|oklab|oklch|color|hsla?)\([^)]*\)/g, "").match(/-?[\d.]+px/g) ?? []).map((x) => parseFloat(x));
      if (y + blur + spread > 4) group.push({ top: r.top, bottom: r.bottom + y + blur + spread } as DOMRect);
      if (blur + spread - y > 4) group.push({ top: r.top - (blur + spread - y), bottom: r.bottom } as DOMRect);
    }
  }
  const groupTopNow = group.length ? Math.min(...group.map((b) => b.top)) : 0;
  const rowFoot = Math.max(-Infinity, ...leaves.filter((el) => !isControl(el) && overlaid(el)).map((el) => el.getBoundingClientRect().bottom).filter((y) => y <= groupTopNow + 1));
  const cs = column ? getComputedStyle(column) : null;
  const columnFoot = column ? column.getBoundingClientRect().bottom - (Number.parseFloat(cs?.paddingBottom ?? "0") || 0) : 0;
  // The slot's room is kept wherever the board leaves it (data-figure-room), shown or still empty: 72 px under the play
  // space's top, or under a row the stage lays over it.
  const roomKept = Boolean(regionEl?.hasAttribute("data-figure-room"));
  const underSlot = slot ? slot.bottom : roomKept ? Math.max(region?.top ?? 0, rowFoot) + 72 : Math.max(region?.top ?? 0, rowFoot);
  // The shared count strip is drawn over the play space's top, outside the stage: the board is centred under it, and it
  // covers nothing, as the slot.
  const stripEl = [...document.querySelectorAll(".play-count-host")].find((el) => el.childElementCount > 0 && shown(el));
  const strip = stripEl ? stripEl.getBoundingClientRect() : null;
  const topLimit = strip ? Math.max(underSlot, strip.bottom) : underSlot;
  const slotTopRow = Number.isFinite(rowFoot) ? rowFoot : null;
  const bottomLimit = Number.isFinite(firstControl) ? firstControl : Math.min(columnFoot, region?.bottom ?? columnFoot);
  const moved = [...(column?.children ?? [])].some((el) => (el as HTMLElement).style.translate !== "");
  const coveredBy = (over: DOMRect | null, spared: (el: HTMLElement) => boolean = () => false) =>
    over
      ? leaves
          .filter((el) => !spared(el))
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.left < over.right - 0.5 && over.left < r.right - 0.5 && r.top < over.bottom - 0.5 && over.top < r.bottom - 0.5;
          })
          .map((el) => (el.textContent ?? el.tagName).trim().slice(0, 24) || el.tagName)
      : [];
  // Pure background decoration may run behind the count strip: no words, no input, and marked decorative (aria-hidden).
  // Never a canvas: a board painted on one is hidden from screen readers too, and nothing here can read what it paints.
  const decoration = (el: HTMLElement) =>
    !(el instanceof HTMLCanvasElement) &&
    !(el.textContent ?? "").trim() &&
    !el.getAttribute("aria-label") &&
    !el.closest("a, button, input, select, textarea, label, summary, [role=button], [tabindex], [contenteditable]") &&
    getComputedStyle(el).pointerEvents === "none" &&
    Boolean(el.closest('[aria-hidden="true"]'));
  const covers = coveredBy(slot);
  // The same figure twice: a figure in the slot whose digits any other shown text on screen also reads.
  const key = (t: string) => t.replace(/[^0-9/]/g, "");
  const slotFigures = slotEl ? [...slotEl.querySelectorAll("[data-figure-value]")].map((e) => (e.textContent ?? "").trim()) : [];
  const elsewhere = [...document.querySelectorAll<HTMLElement>("body *")]
    .filter((el) => !slotEl?.contains(el) && el.children.length === 0 && (el.textContent ?? "").trim() !== "")
    .filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && shown(el);
    })
    .map((el) => key(el.textContent ?? ""));
  const twice = slotFigures.filter((f) => key(f).length > 0 && key(f).includes("/") && elsewhere.includes(key(f)));
  return {
    region: region ? { top: region.top, bottom: region.bottom, left: region.left } : null,
    slotTopRow,
    slot: slot ? { top: slot.top, bottom: slot.bottom, left: slot.left, right: slot.right } : null,
    strip: strip ? { top: strip.top, bottom: strip.bottom, left: strip.left, right: strip.right } : null,
    stripText: (stripEl as HTMLElement | undefined)?.innerText ?? "",
    stripCovers: coveredBy(strip, decoration),
    groupTop: groupTopNow,
    groupBottom: group.length ? Math.max(...group.map((b) => b.bottom)) : 0,
    topLimit,
    bottomLimit,
    moved,
    covers,
    twice,
    slotFigures,
  };
}

