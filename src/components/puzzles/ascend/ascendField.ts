/**
 * Ascend's signed look (December 2026): where the coins stand and how big they are drawn. Display only: the dealt places
 * (percent of the board) are mapped to the stage, then any two coins that would touch are eased apart. The server reads
 * a tap by its number, never by a place.
 */
export interface AscendField {
  /** A coin's face, across (px). */
  size: number;
  /** Each coin's centre, in the dealt order (px). */
  places: { x: number; y: number }[];
  /** The reshuffle dial, or null on a board that never moves. */
  dial: { x: number; y: number; r: number; arrow: number } | null;
}

/** The signed pictures' coin sizes by count, on a 615 px and a 792 px tall stage (Hard has no picture: between). */
const SIZES: readonly (readonly [count: number, small: number, tall: number])[] = [[16, 78, 94], [24, 58, 71], [32, 52, 64], [40, 47, 57.5]];
const SMALL_H = 615, TALL_H = 792, EDGE = 8;

function pictureSize(count: number, w: number, h: number): number {
  const at = SIZES.findIndex(([n]) => n >= count), b = SIZES[at < 0 ? SIZES.length - 1 : at]!, a = SIZES[Math.max(0, (at < 0 ? SIZES.length : at) - 1)]!;
  const t = b === a || at <= 0 ? 1 : (count - a[0]) / (b[0] - a[0]), small = a[1] + (b[1] - a[1]) * t, tall = a[2] + (b[2] - a[2]) * t;
  const byHeight = h < SMALL_H ? (small * h) / SMALL_H : small + ((tall - small) * (h - SMALL_H)) / (TALL_H - SMALL_H);
  // A narrow stage holds the picture's coins across; a wide one never grows them past the height's share.
  return Math.min(byHeight, (tall * w) / 390);
}

/** The places of a board in rows (ascendRev 3), by their own number, from where each number started. */
export function ascendPlaces(spots: readonly { x: number; y: number }[], cells: readonly number[]): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  cells.forEach((cell, i) => (out[cell] = { x: spots[i]!.x, y: spots[i]!.y }));
  return out;
}

/** One pass: discs closer than `apart` push each other half the way, inside the field. */
export function easeApart(places: { x: number; y: number }[], apart: number, box: { l: number; r: number; t: number; b: number }): number {
  let closest = Infinity;
  for (let i = 0; i < places.length; i++) {
    const a = places[i]!;
    for (let j = i + 1; j < places.length; j++) {
      const b = places[j]!, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01;
      if (d < closest) closest = d;
      if (d >= apart) continue;
      const push = (apart - d) / 2 / d;
      a.x -= dx * push;
      a.y -= dy * push;
      b.x += dx * push;
      b.y += dy * push;
    }
    a.x = Math.min(box.r, Math.max(box.l, a.x));
    a.y = Math.min(box.b, Math.max(box.t, a.y));
  }
  return closest;
}

export function ascendField(spots: readonly { x: number; y: number }[], w: number, h: number, moves: boolean): AscendField {
  const k = Math.min(1.3, h / TALL_H, w / 340), r = Math.min(46, Math.max(24, 28.5 + (9 * (h - SMALL_H)) / (TALL_H - SMALL_H)));
  const dial = moves ? { x: w / 2 + 14, y: r + 5, r, arrow: w / 2 - 48.5 } : null;
  const top = dial ? 83 * k - 5 : 22 * k, bottom = h - Math.max(16, 0.045 * h - 16.8);
  const middle = (top + (dial ? 5 : 0) + bottom) / 2, tall = Math.min(h * 0.9385, (bottom - top) * 1.08);
  let size = pictureSize(spots.length, w, h);
  for (let attempt = 0; ; attempt++) {
    const half = size / 2, apart = size * (spots.length > 24 ? 1.1 : spots.length > 16 ? 1.155 : 1.12);
    const box = { l: EDGE + half, r: w - EDGE - half, t: top + half, b: bottom - half };
    const places = spots.map((s) => ({ x: Math.min(box.r, Math.max(box.l, (s.x / 100) * w)), y: Math.min(box.b, Math.max(box.t, middle + ((s.y - 50) / 100) * tall)) }));
    let closest = 0;
    for (let i = 0; i < 240 && closest < apart - 0.5; i++) closest = easeApart(places, apart, box);
    if (closest >= size * 1.05 || attempt === 12) return { size, places, dial };
    size *= 0.97;
  }
}

/** The loss's last picture: the coins found in a line that turns at each row's end, the ones left a step below. */
export function ascendLine(count: number, found: number, size: number, w: number, h: number): { x: number; y: number }[] {
  const cols = count <= 16 ? 3 : count <= 24 ? 4 : 5, rows = Math.ceil(count / cols), k = h / TALL_H;
  const top = Math.max(72 * k, size / 2 + 8), step = found < count ? 48 * k : 0, bottom = h - Math.max(67 * k, size / 2 + 8);
  const row = rows > 1 ? (bottom - top - step) / (rows - 1) : 0, side = Math.max(57 * (w / 390), size / 2 + 8), col = (w - 2 * side) / (cols - 1);
  const at = (r: number, c: number, down: number) => ({ x: side + c * col, y: top + r * row + down });
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < found; i++) {
    const r = Math.floor(i / cols), c = i % cols;
    out.push(at(r, r % 2 ? cols - 1 - c : c, 0));
  }
  // The rest fill the line's open cells, left to right, then the rows under it.
  const last = Math.floor(found / cols), used = found % cols, cells: { x: number; y: number }[] = [];
  for (let c = 0; c < cols; c++) if (used === 0 || (last % 2 ? c < cols - used : c >= used)) cells.push(at(last, c, step));
  for (let r = last + 1; r < rows; r++) for (let c = 0; c < cols; c++) cells.push(at(r, c, step));
  for (let i = 0; i < count - found; i++) out.push(cells[i]!);
  return out;
}
