/** The Divide live's swipe: the solo game's own numbers (divideThumb, src/puzzles/divide.tsx). A turn can follow a turn in one stroke; a tap stops you on your land. */
const WORLD = 16;
const LEAD = 1.25;
const TAP_MS = 300;

export function divideLiveThumb() {
  let at: { x: number; y: number } | null = null;
  let since = 0;
  let last = 0;
  return {
    down(x: number, y: number, ms: number): void {
      at = { x, y };
      since = ms;
      last = 0;
    },
    /** In field px. 1 up, 2 right, 3 down, 4 left; 0: nothing new. */
    move(x: number, y: number): number {
      if (!at) return 0;
      const dx = x - at.x;
      const dy = y - at.y;
      const long = Math.max(Math.abs(dx), Math.abs(dy));
      if (long < WORLD || long < Math.min(Math.abs(dx), Math.abs(dy)) * LEAD) return 0;
      const dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 2 : 4) : dy > 0 ? 3 : 1;
      at = { x, y };
      if (dir === last) return 0;
      last = dir;
      return dir;
    },
    up(x: number, y: number, ms: number): number {
      if (!at) return 0;
      const dir = this.move(x, y);
      const tap = !dir && !last && ms - since <= TAP_MS;
      at = null;
      return dir || (tap ? 5 : 0);
    },
    drop(): void {
      at = null;
    },
  };
}
