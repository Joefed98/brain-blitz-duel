import { useEffect, useLayoutEffect, useRef, useState } from "react";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * The Solution / Yours switch (3 Nov 2026, Joe's audit; display only). Twelve reveals drew the solution and the
 * player's board side by side at half size; they now show one board at full size and a switch between the two. The
 * games' own Reveal components are unchanged: the switch finds their two labelled columns (the "Solution" / "Yours"
 * labels each Reveal draws) and shows one at a time, its label hidden (the switch says which), and the reveal's fit
 * (AnswerReveal useRevealFit) then grows the board to the space.
 */
export const SOLUTION_SWITCH_TYPES: ReadonlySet<string> = new Set([
  "pipes",
  "laser",
  "flow",
  "blockparty",
  "nonogram",
  "tilegrid",
  // Gridlock (3 Nov 2026, puzzle polish): the shortest solution playing back, and a solved player's own board.
  "unblock",
  // 4 Nov 2026 (Joe's review): the three that still drew "Solution" / "Yours" headings without the switch. Integer
  // Pyramid left on 15 Nov 2026: its reveal draws its own Yours / Solution switch (the Number overhaul, RevealParts.tsx).
  // Bomb Defusal left 15 Nov 2026 (the Attention overhaul): its reveal draws the right order and yours on one step track.
  // The Logic overhaul, session 1 (15 Nov 2026): Box Six's solution and your grid, one at a time.
  "sudoku",
  // Skid (15 Nov 2026, the Pattern overhaul, slideRev 5): the shortest route, and the player's own final board.
  "iceslide",
  // Heave (15 Nov 2026, the Pattern overhaul): the minimum solution playing back, and the player's own final warehouse.
  "push",
  // The Word overhaul's reveals (15 Nov 2026, WordReveal.tsx BoardPair): Slider, Cryptogrid and Swapword (live stamps).
  "wordslide",
  "codeword",
  "swapword",
]);
// The Logic overhaul (15 Nov 2026): Tents and Trees, Shikaku, Lamplighter, Trail, Loopline, Regions and Island Link draw
// their own switch (src/puzzles/logic2Reveal.tsx: your answer marked against the solution), so they left this list.

const SOLUTION_LABEL = /^(solution|solved|one solution|the solution|answer|one valid plan)$/i;
const YOURS_LABEL = /^(yours|your board|your grid|you)$/i;

type View = "solution" | "yours";

function findPair(root: HTMLElement): { solution: HTMLElement; yours: HTMLElement; labels: HTMLElement[] } | null {
  const leaves = Array.from(root.querySelectorAll<HTMLElement>("span, p, div")).filter(
    (el) => el.children.length === 0 && !el.closest("[data-solution-switch]"),
  );
  const sol = leaves.find((el) => SOLUTION_LABEL.test(el.textContent?.trim() ?? ""));
  const mine = leaves.find((el) => YOURS_LABEL.test(el.textContent?.trim() ?? ""));
  if (!sol || !mine) return null;
  // The lowest element holding both labels; the columns are its children on each label's path.
  let common: HTMLElement | null = sol.parentElement;
  while (common && !common.contains(mine)) common = common.parentElement;
  if (!common || !root.contains(common)) return null;
  const columnOf = (el: HTMLElement) => {
    let c: HTMLElement = el;
    while (c.parentElement && c.parentElement !== common) c = c.parentElement;
    return c;
  };
  const solution = columnOf(sol);
  const yours = columnOf(mine);
  if (solution === yours) return null;
  return { solution, yours, labels: [sol, mine] };
}

type SwitchRowProps = Parameters<typeof SwitchRow>[0];

/**
 * The switch as the reveal draws it. `off`: the game passes its own views to the template (P2 hook 1, the Word pairs),
 * so the shared switch is not drawn at all (unmounted, as before `off` existed). The reveal draws it in one place
 * whether or not the board has arrived, so the same row carries on when the board lands.
 */
export function SolutionSwitch({ off = false, ...props }: SwitchRowProps & { off?: boolean }) {
  return off ? null : <SwitchRow {...props} />;
}

function SwitchRow({
  type,
  root,
  onChange,
  pending = false,
}: {
  type: string;
  root: { current: HTMLElement | null };
  /** The reveal's heading follows the board shown (revealHeading.ts): told the view and whether both columns were found. */
  onChange?: (state: { found: boolean; view: View }) => void;
  /**
   * The board hasn't arrived yet (a room's reveal says "Revealing" until its puzzle is fetched). The switch's row is
   * held from the first frame (P2, 22 Nov 2026, Joe: nothing moves when the board lands), and a reveal that held it
   * keeps it, blank, if its board turns out to have no pair, so the board never jumps up into it.
   */
  pending?: boolean;
}) {
  const [view, setView] = useState<View>("solution");
  const [found, setFound] = useState(false);
  // A reveal with more than the two boards draws its own switch in this row's place (Swapword's Repair).
  const [own, setOwn] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  const held = useRef(pending);
  if (pending) held.current = true;
  const on = SOLUTION_SWITCH_TYPES.has(type);
  useIsoLayoutEffect(() => {
    if (on && !pending) onChange?.({ found, view });
  }, [on, pending, found, view, onChange]);
  // Before paint, and again in the same microtask as the board's own DOM lands (a MutationObserver, not a frame later),
  // so the board is never drawn with both columns first.
  useIsoLayoutEffect(() => {
    // A reveal that opens with its board already here runs this before React has filled the board's own ref: the row stands
    // straight inside the board, so its parent is the board (25 Dec 2026: both boards stayed side by side).
    const node = root.current ?? row.current?.parentElement;
    if (!on || !node || pending) return;
    // What the switch wrote, taken back when it goes: a game that then passes its own views to the template (Gridlock) would
    // else keep a column hidden for good, and its Yours, or a winner's whole reveal, stood empty (30 Dec 2026).
    const wrote = new Set<HTMLElement>();
    const apply = () => {
      const drawsOwn = node.querySelector("[data-own-board-switch]") !== null;
      setOwn(drawsOwn);
      if (drawsOwn) return setFound(false);
      const pair = findPair(node);
      setFound(!!pair);
      if (!pair) return;
      // Shown now, not on the next render: the reveal's own fit measures straight after this and must count the row.
      if (row.current) row.current.hidden = false;
      for (const label of pair.labels) {
        label.style.display = "none";
        wrote.add(label);
      }
      const show = view === "solution" ? pair.solution : pair.yours;
      const hide = view === "solution" ? pair.yours : pair.solution;
      wrote.add(show).add(hide);
      hide.style.display = "none";
      show.style.display = "";
      show.style.flex = "1 1 100%";
      show.style.maxWidth = "100%";
      // In a two-column grid (Bomb Defusal) the column shown takes the whole row.
      show.style.gridColumn = "1 / -1";
      show.dataset["solutionView"] = view;
      // Pattern overhaul (15 Nov 2026): a line about the player's own board (their count, "You: 0 / 9") is marked
      // `data-yours-only` and shown only under Yours, so nothing below the Solution reads as the solution's.
      for (const line of Array.from(node.querySelectorAll<HTMLElement>("[data-yours-only]"))) {
        line.style.display = view === "solution" ? "none" : "";
        wrote.add(line);
      }
    };
    apply();
    const watch = new MutationObserver(apply);
    watch.observe(node, { childList: true, subtree: true });
    return () => {
      watch.disconnect();
      for (const el of wrote) {
        el.style.display = "";
        el.style.flex = "";
        el.style.maxWidth = "";
        el.style.gridColumn = "";
        delete el.dataset["solutionView"];
      }
    };
  }, [on, root, view, pending]);
  if (!on) return null;
  // The held row: the switch's exact box (.solution-switch-space, reveal-screen.css), drawn while the board loads and
  // until its pair is found, and kept if a board that loaded late has none.
  if (own && !pending) return null;
  if (pending || (held.current && !found)) return <div aria-hidden="true" data-solution-switch-space="" className="solution-switch-space" />;
  return (
    <div ref={row} data-solution-switch={view} role="tablist" aria-label="Board shown" className="solution-switch" hidden={!found}>
      {(["solution", "yours"] as const).map((v) => (
        <button
          key={v}
          type="button"
          role="tab"
          aria-selected={view === v}
          data-active={view === v ? "" : undefined}
          onClick={() => setView(v)}
          className="press solution-switch-btn"
        >
          {v === "solution" ? "Solution" : "Yours"}
        </button>
      ))}
    </div>
  );
}
