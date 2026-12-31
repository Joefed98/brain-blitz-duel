/**
 * Keep the frame and tray watching the host, the board root and two levels below it.
 * Disconnecting on every DOM mutation asks the browser for fresh initial size reports even
 * if no box changed. Keep existing observations, add new boxes and let removed ones go.
 */
export function watchBoardSizes(
  host: Element,
  findBoard: () => Element | null,
  onResize: () => void,
) {
  const sizes = new ResizeObserver(onResize);
  let watched = new Set<Element>();
  const refresh = () => {
    const next = new Set<Element>([host]);
    const board = findBoard();
    if (board) {
      next.add(board);
      for (const child of board.children) {
        next.add(child);
        for (const inner of child.children) next.add(inner);
      }
    }
    for (const el of watched) if (!next.has(el)) sizes.unobserve(el);
    for (const el of next) if (!watched.has(el)) sizes.observe(el);
    watched = next;
  };
  refresh();
  return { refresh, disconnect: () => sizes.disconnect() };
}
