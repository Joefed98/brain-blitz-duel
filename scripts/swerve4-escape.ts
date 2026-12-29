/**
 * Swerve swerveRev 4's escape path (docs/gameplay/games/swerve.md, "Preserve an escape path"): on a dealt field, is there a
 * way through for a ship that never fires? It walks every place the ship can be on a 4 u grid over the flying box (the
 * ship steers SV_STEER u a tick each way), rock by rock along the track, and drops the places inside each rock's touch
 * circle (half a cell wider, so a kept cell is safe whole). Returns the fewest open cells at any rock and where the way
 * closed, if it did. `rev` is the field's stamp (4 unless it says 5).
 */
import { SV_BOX_X, SV_BOX_Y, SV_SHIP_R, SV_STEER, SV_V, svRockAt, svSetup, SWERVE_REV_LANCE, type SvLevel } from "../src/lib/arcade/swerve2";

const CELL = SV_STEER;
const NX = Math.floor(SV_BOX_X / CELL) * 2 + 1;
const NY = Math.floor(SV_BOX_Y / CELL) * 2 + 1;
const X0 = -Math.floor(SV_BOX_X / CELL) * CELL;
const Y0 = -Math.floor(SV_BOX_Y / CELL) * CELL;

export function swerve4Escape(seed: number, level: SvLevel, fromTick = 0, startAll = false, rev: number = SWERVE_REV_LANCE): { open: number; closedAt: number | null } {
  const { rocks } = svSetup(seed, level, rev);
  let here = new Uint8Array(NX * NY);
  if (startAll) here.fill(1);
  else here[((NY - 1) / 2) * NX + (NX - 1) / 2] = 1;
  let tick = fromTick;
  let least = NX * NY;
  for (const rock of rocks) {
    const t = Math.ceil(rock.z / SV_V);
    if (t < fromTick) continue;
    // The ship spreads one cell a tick each way (a box): a row pass, then a column pass, `k` cells wide.
    const k = Math.min(NX, t - tick);
    if (k > 0) {
      const rows = new Uint8Array(NX * NY);
      for (let j = 0; j < NY; j++) {
        let last = -1e9;
        for (let i = 0; i < NX; i++) { if (here[j * NX + i]) last = i; if (i - last <= k) rows[j * NX + i] = 1; }
        last = 1e9;
        for (let i = NX - 1; i >= 0; i--) { if (here[j * NX + i]) last = i; if (last - i <= k) rows[j * NX + i] = 1; }
      }
      const cols = new Uint8Array(NX * NY);
      for (let i = 0; i < NX; i++) {
        let last = -1e9;
        for (let j = 0; j < NY; j++) { if (rows[j * NX + i]) last = j; if (j - last <= k) cols[j * NX + i] = 1; }
        last = 1e9;
        for (let j = NY - 1; j >= 0; j--) { if (rows[j * NX + i]) last = j; if (last - j <= k) cols[j * NX + i] = 1; }
      }
      here = cols;
      tick = t;
    }
    const at = svRockAt(rock, t);
    const touch = rock.r + SV_SHIP_R + CELL / 2;
    const cx = at.x / 256;
    const cy = at.y / 256;
    let open = 0;
    for (let j = 0; j < NY; j++) {
      const dy = Y0 + j * CELL - cy;
      for (let i = 0; i < NX; i++) {
        const n = j * NX + i;
        if (!here[n]) continue;
        const dx = X0 + i * CELL - cx;
        if (dx * dx + dy * dy < touch * touch) here[n] = 0;
        else open++;
      }
    }
    if (open < least) least = open;
    if (open === 0) return { open: 0, closedAt: t };
  }
  return { open: least, closedAt: null };
}
