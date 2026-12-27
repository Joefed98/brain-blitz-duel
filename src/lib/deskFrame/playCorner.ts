/**
 * How far the play area's edges lie past a button's own box, for a button that stands in the play area's corner rather
 * than the world's (Apex's push to pass, Downhill's tilt). The play area is the whole screen on a phone; on the framed
 * game screen (a computer) it is the board, not the window behind it. Its top is the game's own region, under the
 * header: what stands above that is covered. In the box's own px, whatever scale it is drawn at.
 */
export interface PlayCorner {
  /** The element whose edges count: watch it for size changes with the box. */
  area: HTMLElement;
  measure(): { right: number; bottom: number; top: number };
}

export function playCornerOf(node: HTMLElement, box: HTMLElement): PlayCorner | null {
  const play = node.closest<HTMLElement>("[data-arcade-play]");
  if (!play) return null;
  const area = (play.hasAttribute("data-desk-frame") ? node.closest<HTMLElement>('[data-shell-column="game"]') : null) ?? play;
  const region = node.closest<HTMLElement>("[data-game-region]") ?? area;
  return {
    area,
    measure() {
      const b = box.getBoundingClientRect();
      const a = area.getBoundingClientRect();
      const scale = box.offsetWidth > 0 && b.width > 0 ? b.width / box.offsetWidth : 1;
      return { right: (a.right - b.right) / scale, bottom: (a.bottom - b.bottom) / scale, top: (b.top - region.getBoundingClientRect().top) / scale };
    },
  };
}
