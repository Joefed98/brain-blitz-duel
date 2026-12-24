/**
 * Outpost's models for the December 2026 look, as numbers (display only): the five raiders, the three towers with their
 * two upgrades each, the base and its crystal, a socket's stones and a bush. Drawn by outpostSolid.ts in its units (56 to
 * the sim's metre): x along the heading, y to the left, z up. Shapes and paint follow the signed pictures
 * (docs/design/signed-dec-2026/outpost: enemy-lineup.png, valley-mid).
 */
import { ball, bar, box, plate, spike, turned, type Solid, type V3 } from "./outpostSolid";

/* design-lint-ignore-start: game art */
const RED = "#E42A22";
const DEEP = "#8E1E18";
const BLACK = "#24282C";
const IRON = "#3C444A";
const CAMO = "#6A6C44";
const CREAM = "#F2E3BE";
const GLASS = "#22374A";
const VISOR = "#6BEBF5";
const LAMP = "#FFF0A6";
const YELLOW = "#E9A91C";
const BLUE = "#2C8FCB";
const ICE = "#7FE9F7";
const ORANGE = "#E2661A";
const STONE = "#A79468";
const WOOD = "#6B4A34";
/* design-lint-ignore-end */

const all = (...s: Solid[]): Solid => s.flat();
const sides = (f: (k: 1 | -1) => Solid): Solid => all(f(1), f(-1));

/* ================================ The raiders ================================ */

/** A soldier on foot; `step` −1 to 1 swings the legs. */
function trooper(x: number, y: number, step: number): Solid {
  const leg = (k: number) => {
    const s = step * k * 3.4;
    return all(bar([x, y + k * 2.7, 10], [x + s, y + k * 2.7, 2.6], 2.2, CAMO, 5, 2.2, undefined, 1), box(x + s + 1, y + k * 2.7, 0, 6, 3.8, 3, BLACK));
  };
  return all(
    leg(1), leg(-1),
    box(x, y, 9, 7.5, 9.5, 8.5, CAMO, 1, 0.6, 0.6),
    sides((k) => box(x + 0.4, y + k * 6.4, 11, 5.6, 3.6, 6.4, RED)),
    // The rifle, held across the front.
    bar([x + 2, y - 2, 12.5], [x + 13, y + 0.5, 11], 1.4, BLACK, 5), box(x + 5.4, y - 1.4, 9.4, 3, 2.4, 3, BLACK),
    box(x + 2.6, y, 17, 5, 6.4, 3.4, BLACK),
    ball(x, y, 20.5, 6.2, 6, 5.4, RED, 9, 5, 0, 0.3),
    box(x + 0.4, y, 25, 7, 1.8, 1.1, "#F0604E"),
  );
}
/** Infantry: three abreast, the point man ahead. */
export const infantry = (step: number): Solid => all(trooper(8.5, 0, step), trooper(-6, 9.5, -step), trooper(-6, -9.5, step * 0.7));

/** The shield carrier: a heavy soldier behind an eight-sided shield (`held` false once it is broken). */
export function carrier(step: number, held: boolean): Solid {
  const leg = (k: number) => {
    const s = step * k * 4.4;
    return all(bar([-1, k * 5, 14], [s - 1, k * 5, 5], 3.4, IRON, 6), box(s - 1, k * 5, 6.4, 7.4, 7.4, 2.4, RED), box(s + 0.8, k * 5, 0, 10, 6.4, 5, BLACK));
  };
  const o = 11.5, i = 5.2;
  const shield = [[-i, -o], [i, -o], [o, -i], [o, i], [i, o], [-i, o], [-o, i], [-o, -i]].map(([y, z]) => [y!, z! * 1.12 + 15] as const);
  const inner = shield.map(([y, z]) => [y * 0.83, (z - 15) * 0.83 + 15] as const);
  return all(
    leg(1), leg(-1),
    box(-1, 0, 13, 12, 15, 12, BLACK, 0, 1, 1), box(0.6, 0, 16, 11, 9, 7, DEEP),
    sides((k) => all(ball(-1, k * 10, 23.5, 5.6, 5.4, 5.6, RED, 8, 5), bar([-1, k * 10.5, 20], [6, k * 10, 14.5], 2.9, IRON, 6), ball(6.4, k * 10, 14, 3, 3, 3, BLACK, 6, 4))),
    box(2.6, 0, 25, 9, 11, 5.4, BLACK), box(7.3, 0, 27.2, 0.8, 8, 1.7, VISOR, 2),
    ball(0, 0, 30.4, 8.2, 8, 6.4, RED, 10, 5, 0, 0.32), box(0, 0, 36.2, 8, 2.4, 1.2, CREAM),
    held ? turned(all(
      plate(0, shield, 2, "#8A8F90"), plate(2, inner, 0.7, "#D63A34"),
      box(3, 0, 18.2, 0.8, 12.4, 3.4, IRON), box(3.5, 0, 19.1, 0.7, 10, 1.4, "#7FB4C2"),
      turned(box(3.2, 3.2, 11.6, 0.9, 7.6, 2.9, CREAM), { roll: 0.42, at: [3.2, 3.2, 12.6] }), turned(box(3.2, -3.2, 11.6, 0.9, 7.6, 2.9, CREAM), { roll: -0.42, at: [3.2, -3.2, 12.6] }),
    ), { yaw: 0.42, up: 0.1 }, [9.5, 6.5, 1.5]) : [],
  );
}

/** The armoured car. */
export function car(): Solid {
  return all(
    sides((k) => all(...[-16.5, 0, 16.5].map((x) => all(bar([x, k * 12.5, 7.2], [x, k * 19.5, 7.2], 7.4, BLACK, 10), bar([x, k * 19.4, 7.2], [x, k * 20, 7.2], 4, "#80868A", 8), bar([x, k * 19.9, 7.2], [x, k * 20.4, 7.2], 2.6, DEEP, 8))))),
    box(0, 0, 5, 50, 25, 9, BLACK), box(0, 0, 8, 51, 24, 6.5, RED, 0, 1, 0),
    sides((k) => all(box(0, k * 13, 14, 49, 6.4, 3.2, RED, 0, 1.4, 0.6), ...[-19, -9.5, 0, 9.5, 19].map((x) => box(x, k * 13.2, 17, 3.4, 3.2, 1.2, IRON)))),
    box(24.5, 0, 6.5, 3.5, 31, 5, BLACK), sides((k) => box(25.4, k * 11, 9.4, 2.6, 7, 4.4, LAMP, 2)),
    box(18, 0, 14, 12, 19, 3.4, CAMO, 1, 1.5, 0.5, -1),
    box(-1.5, 0, 14, 28, 19.4, 5.4, GLASS, 0, 1.6, 1.2), box(-2, 0, 18.6, 24, 18.6, 3.4, CAMO, 1, 1.4, 1),
    sides((k) => box(-19.5, k * 6, 14, 10, 3.6, 2.6, IRON)), box(-19.5, 0, 14, 10, 5, 3.2, IRON),
    bar([-2, 0, 21], [-2, 0, 25], 9.4, CAMO, 8, 8.6, undefined, 1), bar([-2, 0, 24.6], [-2, 0, 30], 8, RED, 8, 7.2),
    bar([4, 0, 23.4], [25, 0, 23.8], 1.9, BLACK, 6), bar([22, 0, 23.7], [26, 0, 23.9], 2.7, BLACK, 6),
    bar([-19, 11.5, 15], [-19.5, 12, 38], 0.75, BLACK, 4), bar([-19, -11.5, 15], [-19.5, -12, 34], 0.75, BLACK, 4),
  );
}

/** The motorbike and its rider, `lean` radians into a bend. */
export function bike(lean = 0): Solid {
  const wheel = (x: number) => all(bar([x, -3.2, 8.2], [x, 3.2, 8.2], 8.4, BLACK, 11), sides((k) => all(bar([x, k * 3, 8.2], [x, k * 3.8, 8.2], 4.8, "#8A9094", 9), bar([x, k * 3.6, 8.2], [x, k * 4.2, 8.2], 2.8, DEEP, 7))));
  const s = all(
    wheel(18.5), wheel(-18),
    box(0, 0, 7, 24, 7, 7, BLACK), sides((k) => bar([-3, k * 5.4, 8.6], [-22, k * 5.8, 10], 2.5, IRON, 7, 2.8, BLACK)),
    box(4, 0, 12.5, 19, 9.6, 7, RED, 0, 2.6, 1.6), box(15, 0, 13, 15, 11.5, 8.4, RED, 0, 3.4, 2, -2.4), box(22.2, 0, 14, 2, 6.4, 5, LAMP, 2, 0.4, 0.8),
    box(-15.5, 0, 14.4, 16, 8.6, 5, RED, 0, 1.6, 1.4, -2), box(-22.6, 0, 16, 3.6, 6.6, 6, RED, 0, 0.6, 1, -1.4),
    sides((k) => all(bar([1, k * 5, 16], [-5, k * 6.5, 9], 2.5, IRON, 6), bar([2, k * 6, 23.5], [13, k * 7, 20], 2.1, RED, 6), bar([11, k * 7.4, 20.4], [14.6, k * 7.4, 20], 1.9, BLACK, 5))),
    turned(box(-4, 0, 16, 14, 11.6, 10, DEEP, 0, 2.4, 1.8), { up: -0.36, at: [-6, 0, 16] }),
    ball(6.6, 0, 27, 6.4, 5.8, 5.8, RED, 9, 6), box(11.4, 0, 25.2, 2.4, 8.8, 3.6, BLACK), box(12.6, 0, 26, 0.9, 7.2, 2, VISOR, 2), box(6, 0, 32.2, 8.4, 2, 1, CREAM),
  );
  return lean ? turned(s, { roll: lean }) : s;
}

/** The helicopter's body, riding `HELI_Z` up; its rotor turns, so the renderer draws that itself. */
export const HELI_Z = 26;
export const HELI_HUB: V3 = [1, 0, HELI_Z + 25];
export const HELI_ROTOR = 27;
export function heli(): Solid {
  return turned(all(
    ball(4, 0, 10, 20, 10, 9.4, RED, 10, 7), ball(15.5, 0, 9, 10.6, 8.6, 8, GLASS, 9, 6), box(19.5, 4.6, 14, 4, 4, 3, "#9FE6EE", 2),
    bar([-10, 0, 12], [-38, 0, 17], 5, RED, 7, 2.2), box(-38, 0, 14, 7, 2, 13, RED, 0, 1, 0.2, -3), box(-34, 0, 16.4, 7, 17, 1.8, RED, 0, 1, 1),
    sides((k) => all(bar([-9, k * 10.6, 13], [7, k * 10.6, 13], 4.5, RED, 8), bar([-12, k * 10.6, 13], [-9, k * 10.6, 13], 3.9, BLACK, 8), bar([7, k * 10.6, 13], [10, k * 10.6, 13], 4, BLACK, 8), bar([-8, k * 12, 4.6], [9, k * 12, 4.6], 3, IRON, 7))),
    bar([15, 0, 1.6], [25, 0, 0.8], 1.9, BLACK, 6), box(1, 0, 18, 13, 8, 4, RED, 0, 2, 1.4), bar([1, 0, 20], [1, 0, 25], 1.7, BLACK, 6), bar([1, 0, 24], [1, 0, 28], 3.8, RED, 8, 3.2),
  ), {}, [0, 0, HELI_Z]);
}

/* ================================ The towers ================================ */

/** The turntable a tower stands on. */
export const mount = (): Solid => all(bar([0, 0, 4], [0, 0, 7], 20, IRON, 14, 19), bar([0, 0, 7], [0, 0, 12], 15.5, CAMO, 10, 13.5, undefined, 1));

/** A tower's gun at rest pointing along +x. `path` −1 plain, 0 or 1 its upgrade. */
export function gun(kind: number, path: number): Solid {
  const out: Solid[] = [box(-1, 0, 11, 17, 21, 6, CAMO, 1, 1, 1)];
  if (kind === 0) {
    // Bolt: a yellow twin gun, its plates toothed along the top. Lance: one long gun. Arc: three, ringed.
    out.push(
      box(-2, 0, 16, 18, 13, 8.5, YELLOW, 0, 1.4, 1), box(-3, 0, 24.4, 10, 7, 1.2, IRON), ...[-6, -3, 0].map((x) => box(x, 0, 25.4, 1.6, 7.6, 1, YELLOW)),
      sides((k) => all(box(-1, k * 9.6, 13, 17, 5, 12.5, YELLOW, 0, 1.6, 0.8), ...[-6, -1.6, 2.8].map((x) => box(x, k * 9.8, 25.3, 2.8, 4.6, 2.2, YELLOW)))),
    );
    const barrel = (y: number, r: number, l: number, z = 21) => all(bar([5, y, z], [10, y, z], r + 1.3, YELLOW, 8), bar([8, y, z], [8 + l, y, z], r, "#7A6A4A", 8), bar([6 + l, y, z], [10 + l, y, z], r + 0.7, "#8F7E5C", 8, r + 0.7, BLACK));
    if (path === 1) out.push(turned(all(barrel(0, 3.2, 26), box(12, 0, 23.6, 12, 3, 2.4, YELLOW)), { up: 0.2, at: [4, 0, 20] }));
    else if (path === 0) out.push(turned(all(barrel(4.8, 2.1, 13, 19.6), barrel(-4.8, 2.1, 13, 19.6), barrel(0, 2.1, 15, 24.4), ...[13, 17].flatMap((x) => [4.8, -4.8].map((y) => bar([x, y, 19.6], [x + 1.6, y, 19.6], 3.6, "#FFE07A", 9, 3.6, undefined, 2)))), { up: 0.3, at: [4, 0, 20] }));
    else out.push(turned(all(barrel(4.4, 2.5, 13), barrel(-4.4, 2.5, 13)), { up: 0.3, at: [4, 0, 20] }));
  } else if (kind === 1) {
    // Frost: two cold tanks and a blue nozzle bristling with ice. Glacier: a great crystal. Shatter: a crown of shards.
    out.push(
      box(-1, 0, 16, 16, 11, 9, BLUE, 0, 1.6, 1), box(-4, 0, 25, 8, 7, 1.2, "#8ED8F2"),
      sides((k) => all(bar([-9, k * 10.5, 18], [8, k * 10.5, 18], 5.4, "#4FB4E2", 9), bar([-6, k * 10.5, 18], [-4, k * 10.5, 18], 5.9, IRON, 9), bar([3.4, k * 10.5, 18], [5.4, k * 10.5, 18], 5.9, "#BDEFFA", 9))),
      bar([6, 0, 20.5], [15, 0, 23], 4.2, BLUE, 8, 3), bar([14, 0, 22.7], [17, 0, 23.6], 3.9, "#BDEFFA", 8, 3.9, GLASS),
    );
    const ice = (list: readonly (readonly [number, number, number, number, number, number, number])[]) => list.map(([x, y, z, a, b, c, r]) => spike([x, y, z], [a, b, c], r, ICE, 5));
    if (path === 0) out.push(...ice([[1, 0, 24, 2, 0, 47, 6.4], [-5, 5, 24, -9, 10, 38, 3.8], [-5, -5, 24, -9, -10, 38, 3.8], [6, 5, 22, 12, 9, 33, 3], [6, -5, 22, 12, -9, 33, 3]]));
    else if (path === 1) out.push(...ice([[7, 0, 24, 20, 0, 40, 3], [4, 6, 24, 11, 15, 39, 3], [4, -6, 24, 11, -15, 39, 3], [-3, 7, 24, -8, 18, 37, 3], [-3, -7, 24, -8, -18, 37, 3], [-7, 0, 24, -18, 0, 39, 3], [1, 0, 24, 2, 0, 44, 3.4]]));
    else out.push(...ice([[7, 3.4, 23, 15, 7, 34, 2.7], [7, -3.4, 23, 15, -7, 34, 2.7], [3, 0, 24, 7, 0, 38, 3.2], [-2, 4.6, 24, -4, 9, 33, 2.4], [-2, -4.6, 24, -4, -9, 33, 2.4]]));
  } else {
    // Mortar: a wide orange pipe held up at an angle. Cluster: three pipes. Skyburst: a long one with fins.
    out.push(
      box(-3, 0, 15, 15, 17, 5, ORANGE, 0, 1.2, 1), ...[-8, -3, 2].map((x) => box(x, 0, 19.6, 2.4, 14, 1.4, "#8F3E14")),
      sides((k) => all(bar([-9, k * 10, 14.5], [-9 + 6, k * 10, 14.5], 4, ORANGE, 8), bar([-2, k * 10, 14.5], [4, k * 10, 14.5], 4, ORANGE, 8), bar([5, k * 10, 14.5], [10, k * 10, 14.5], 4, ORANGE, 8))),
    );
    const pipe = (y: number, r: number, l: number, x = 2) => {
      const p = (t: number): V3 => [x + t * 0.5, y, 14 + t * 0.87];
      return all(bar(p(0), p(l * 0.45), r, ORANGE, 11), bar(p(l * 0.43), p(l * 0.57), r + 0.6, IRON, 11), bar(p(l * 0.55), p(l), r, ORANGE, 11), bar(p(l - 2.4), p(l + 0.4), r + 1, "#C25412", 11, r + 1, BLACK));
    };
    if (path === 0) out.push(pipe(6.2, 5, 22), pipe(-6.2, 5, 22), pipe(0, 5, 25, 8));
    else if (path === 1) out.push(pipe(0, 6.2, 36), sides((k) => all(turned(box(8, k * 8.4, 22, 9, 3, 11, "#FFB23C", 0, 2, 0.6), { up: 0.5, at: [8, k * 8, 24] }))), ball(20.5, 0, 46, 4.4, 4.4, 4.4, "#FFD15A", 8, 5, 2));
    else out.push(pipe(0, 8.4, 27));
  }
  return out.flat();
}

/* ================================ The place ================================ */

/** A socket's ring of stones round a dirt floor. */
export function socket(): Solid {
  const n = 15;
  const stones = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const tint = ["#A8916B", "#8F7A58", "#B7A27A", "#99845F"][(i * 7) % 4]!;
    return turned(box(25.4, 0, 0, 7.2, 10.3, 5.4 + ((i * 5) % 3) * 0.5, tint, 3, 0.9, 0.8), { yaw: a });
  });
  return all(...stones, bar([0, 0, 0], [0, 0, 2.4], 23, "#4A4630", 18, 22.6, undefined, 3));
}

export const bush = (): Solid => all(ball(0, 0, 6, 11, 10, 9, "#3E5A26", 9, 6, 3), ball(7, 4, 5, 7, 7, 7, "#33501F", 8, 5, 3), ball(-7, 3, 5, 7.4, 7, 7, "#456329", 8, 5, 3), ball(1, -6, 4, 8, 7, 6.4, "#4C6B2C", 8, 5, 3));

/** Faces that look at the player catch the light off the grass: without it a wall is only its own shade. */
const facing = (s: Solid): Solid => s.map((f) => (f.n[1] < -0.9 ? { ...f, n: [-0.2, -0.62, 0.76] as V3 } : f));
/** The same solid with its depth on the ground squeezed. */
const squat = (s: Solid, k: number): Solid => s.map((f) => ({ ...f, p: f.p.map((v) => [v[0], v[1] * k, v[2]]) as unknown as (typeof f)["p"] }));

/**
 * The base: a camouflaged bunker facing the player (the camera's side), dish and aerials on its two crates, the crystal's
 * bowl between them, and a hull below that the hearts are set in. Its origin is the sim's core. Built facing down the
 * screen, so x is screen right.
 */
export function base(): Solid {
  /** The crates stand forward, on the deck's slope: built level, then moved up the same line of sight. */
  const forward = (o: Solid): Solid => turned(o, {}, [0, -6, 9.3]);
  const crate = (k: number) => all(
    forward(all(
      facing(box(k * 42, 0, -2.6, 26.2, 19.7, 40, CAMO, 4)),
      facing(box(k * 42, -10, 30.2, 26.6, 0.8, 7.3, "#FFB01C")),
      ...[24.6, 17.4, 11].map((z) => box(k * 42, -10.2, z, 17.4, 0.7, 1.3, "#2A2C1E")),
      box(k * 42, -10.3, -3.4, 26.6, 0.9, 2.6, "#1E2018"),
    )),
    // The small wing at its side, the lamp and the dark slot by it.
    box(k * 56.4, -10, -3, 5, 10, 12, CAMO, 4, 2, 3),
    box(k * 48, -20.4, -1.4, 6.4, 1, 4, "#141C38"), box(k * 52.6, -20.6, -1.4, 3, 1, 3, LAMP, 2),
    // Its two posts.
    box(k * 49.6, -20.6, -16.6, 2.8, 1.6, 13.4, "#6A6660"), box(k * 42.4, -20.6, -12, 2.4, 1.6, 9, "#6A6660"),
    box(k * 53.4, -19, -12.6, 3, 4, 13, CAMO, 4),
  );
  // The hull under the front: square at the sides, down to a point in the middle.
  const hull = (l: number) => turned(plate(0, [[-l, -23.4], [0, -42.6], [l, -23.4], [l, -13.4], [-l, -13.4]], 1.2, "#4A4E32", 4), { yaw: -Math.PI / 2 }, [0, -19, 0]);
  return all(
    // Its round footing.
    bar([0, 0, -45], [0, 0, -41], 25, "#4A3226", 24, 23, "#6E4C3A", 3),
    hull(42.6),
    facing(box(0, -18, -13.6, 100, 4, 6.6, "#3E4028", 4)), box(0, -17.4, -7.4, 98, 4, 8.4, "#2A2C1E"),
    // The deck, sloping to the front edge.
    facing(box(0, 0, 0.4, 110, 41, 11.6, "#4A4E32", 4, 0, 9.4)), box(0, 8, 0, 80, 28, 12.4, "#626643", 4),
    box(0, -20.4, 0, 90, 0.8, 1.2, "#8E875E"),
    crate(1), crate(-1),
    // The dish, looking up and to the left, and the aerials.
    forward(all(
      box(-39.4, -3, 37.4, 5, 4, 8, "#1C2030"),
      bar([-44.2, 0.4, 44.6], [-45, 0.3, 45.4], 11.4, "#A6ACB6", 22, 11.4), bar([-45, 0.3, 45.4], [-45.8, 0.2, 46.2], 10.2, "#3E4456", 22, 10.2, "#3E4456"), bar([-45.8, 0.2, 46.2], [-48.4, -0.1, 48.8], 0.6, "#8E949E", 5),
      ball(-52, 8, 41, 1.7, 1.7, 1.7, "#FFB02E", 6, 4, 2),
      ...[[41.9, -2.9, 71], [49.8, -0.2, 61]].map(([x, y, z]) => all(bar([x!, y!, 37.4], [x!, y!, z!], 1, BLACK, 6), ball(x!, y!, z!, 2, 2, 2, LAMP, 8, 5, 2))),
    )),
    // The bowl, on its eight-sided gold plate.
    squat(all(bar([0, 0, 12], [0, 0, 13.4], 27, "#D8901A", 8, 26.4, "#E09A20"), bar([0, 0, 13.2], [0, 0, 14], 25, "#33382C", 8, 25, "#33382C")), 0.84),
    bar([0, 0, 12], [0, 0, 15.5], 22.6, IRON, 24, 22),
  );
}
