/**
 * Pull!'s double-barrelled gun, seen from the shooter's eye (clayRev 13, the Speed redesign, 14 Dec 2026; Joe's gallery
 * #718 round 4, "gun A"): blued barrels with a ventilated rib and a gold bead, a walnut fore-end, low in the frame
 * (the bottom sixth of the sky); broken open at the hinge while reloading, a shell sliding into the chamber. Display
 * only: it draws over the sky and takes no touches (the stage owns the gun zone's swipe). The markup is built once per
 * size and state (one `{ __html }` object each, CLAUDE.md working rule 6).
 */
import { useMemo } from "react";

/** The gun's zone: the bottom of the sky from this share of its height (the swipe down to reload starts here). */
export const CLAY_GUN_ZONE = 0.83;

const DEFS = `<defs>
<linearGradient id="cg-blue" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0B1020"/><stop offset="0.35" stop-color="#34425E"/><stop offset="0.5" stop-color="#8A9AB8"/><stop offset="0.62" stop-color="#3A4864"/><stop offset="1" stop-color="#0B1020"/></linearGradient>
<linearGradient id="cg-blueH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6A7A98"/><stop offset="0.35" stop-color="#2C3850"/><stop offset="1" stop-color="#0B1020"/></linearGradient>
<linearGradient id="cg-silverV" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5A647A"/><stop offset="0.3" stop-color="#C8D0DE"/><stop offset="0.5" stop-color="#F2F5FA"/><stop offset="0.7" stop-color="#B4BECE"/><stop offset="1" stop-color="#4A5468"/></linearGradient>
<linearGradient id="cg-silver" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E6ECF6"/><stop offset="0.5" stop-color="#A8B2C6"/><stop offset="1" stop-color="#5A647A"/></linearGradient>
<linearGradient id="cg-walnut" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A8602A"/><stop offset="0.6" stop-color="#6E3814"/><stop offset="1" stop-color="#3E1E0A"/></linearGradient>
<linearGradient id="cg-walnutH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B26A30"/><stop offset="0.55" stop-color="#7A3E16"/><stop offset="1" stop-color="#40200A"/></linearGradient>
<filter id="cg-bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter></defs>`;

/** The closed gun, ready to fire. */
function gunClosed(w: number, h: number): string {
  const bx = w * 0.62, by = h + 4, tx = w * 0.585, ty = h * 0.835, d0 = Math.min(30, w * 0.08);
  const barrel = (side: number) => {
    const xb = bx + side * d0, xt = tx + side * 7.2, wb = d0 * 0.96, wt = 6.6;
    return `<path d="M${xb - wb} ${by} L${xt - wt} ${ty} L${xt + wt} ${ty} L${xb + wb} ${by} Z" fill="url(#cg-blue)"/>
      <path d="M${xb - wb * 0.25} ${by} L${xt - wt * 0.25} ${ty}" stroke="#DCE6F8" stroke-width="1.6" opacity="0.55"/>
      <path d="M${xb + wb * 0.7} ${by} L${xt + wt * 0.7} ${ty}" stroke="#05070C" stroke-width="1.2" opacity="0.6"/>
      <ellipse cx="${xt}" cy="${ty}" rx="${wt}" ry="${wt * 0.5}" fill="#8C9AB6"/><ellipse cx="${xt}" cy="${ty}" rx="${wt * 0.68}" ry="${wt * 0.33}" fill="#020306"/>`;
  };
  let rib = `<path d="M${bx - 3.5} ${by} L${tx - 1.6} ${ty - 3} L${tx + 1.6} ${ty - 3} L${bx + 3.5} ${by} Z" fill="#2A3346"/>`;
  for (let k = 1; k < 9; k++) {
    const u = k / 9, y = by + (ty - by) * u, x = bx + (tx - bx) * u, ww = 3.5 - 1.9 * u;
    rib += `<rect x="${x - ww}" y="${y}" width="${ww * 2}" height="1.6" fill="#0A0E16"/>`;
  }
  rib += `<circle cx="${tx}" cy="${ty - 3}" r="2.6" fill="#FFD66B"/><circle cx="${tx - 0.7}" cy="${ty - 3.7}" r="0.9" fill="#fff"/>`;
  const fy = h * 0.95;
  const fe = `<path d="M${bx - d0 * 2.05} ${by} Q${bx - d0 * 2.0} ${fy + 2} ${bx - d0 * 1.75} ${fy} L${bx - d0 * 1.6} ${fy + 4} L${bx + d0 * 1.6} ${fy + 4} L${bx + d0 * 1.75} ${fy} Q${bx + d0 * 2.0} ${fy + 2} ${bx + d0 * 2.05} ${by} Z" fill="url(#cg-walnut)"/>
    <path d="M${bx - d0 * 1.75} ${fy} Q${bx - d0 * 2.0} ${fy + 2} ${bx - d0 * 2.05} ${by}" stroke="#E2A866" stroke-width="1.2" fill="none" opacity="0.7"/>
    <path d="M${bx + d0 * 1.75} ${fy} Q${bx + d0 * 2.0} ${fy + 2} ${bx + d0 * 2.05} ${by}" stroke="#E2A866" stroke-width="1.2" fill="none" opacity="0.5"/>`;
  return `<ellipse cx="${bx}" cy="${by}" rx="${d0 * 3.2}" ry="${h * 0.05}" fill="#000" opacity="0.25" filter="url(#cg-bl)"/>${fe}${barrel(-1)}${barrel(1)}${rib}`;
}

/** The gun broken open at the hinge, both chambers facing you, a shell about to slide in. */
function gunOpen(w: number, h: number): string {
  const d0 = Math.min(30, w * 0.08), k = d0 / 30;
  const B = { x: w * 0.56, y: h * 0.84 }, M = { x: w * 0.31, y: h * 0.775 };
  const L = Math.hypot(M.x - B.x, M.y - B.y), ax = (M.x - B.x) / L, ay = (M.y - B.y) / L, px = -ay, py = ax;
  const ang = (Math.atan2(py, px) * 180) / Math.PI, sep = 13 * k, rb = 12.5 * k, rm = 5.5 * k;
  const P = (t: number, o: number) => `${B.x + ax * L * t + px * o} ${B.y + ay * L * t + py * o}`;
  const tube = (sd: number) => {
    const o = sd * sep, ex = B.x + ax * L + px * o * 0.45, ey = B.y + ay * L + py * o * 0.45;
    return `<path d="M${P(0, o - rb)} L${P(1, o * 0.45 - rm)} L${P(1, o * 0.45 + rm)} L${P(0, o + rb)} Z" fill="url(#cg-blueH)"/>
      <path d="M${P(0.03, o - rb * 0.35)} L${P(0.97, o * 0.45 - rm * 0.35)}" stroke="#DCE6F8" stroke-width="${1.4 * k}" opacity="0.55"/>
      <ellipse cx="${ex}" cy="${ey}" rx="${rm}" ry="${rm * 0.5}" transform="rotate(${ang} ${ex} ${ey})" fill="#05070C"/>`;
  };
  const chamber = (sd: number) => {
    const cx = B.x + px * sd * sep, cy = B.y + py * sd * sep;
    return `<ellipse cx="${cx}" cy="${cy}" rx="${rb * 0.98}" ry="${rb * 0.62}" transform="rotate(${ang} ${cx} ${cy})" fill="#C9A24E"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${rb * 0.72}" ry="${rb * 0.44}" transform="rotate(${ang} ${cx} ${cy})" fill="#020306"/>`;
  };
  const F1 = { x: w * 0.62, y: h * 0.875 }, F2 = { x: w * 0.66, y: h * 0.925 }, G1 = { x: w * 0.84, y: h * 0.905 }, G2 = { x: w * 0.86, y: h * 0.965 };
  const cu = { x: B.x + px * sep, y: B.y + py * sep }, sl = 30 * k, sc = { x: cu.x - ax * (sl / 2 + 4 * k), y: cu.y - ay * (sl / 2 + 4 * k) };
  const sa = (Math.atan2(ay, ax) * 180) / Math.PI;
  const shell = `<g class="clay-gun-shell" transform="translate(${sc.x} ${sc.y}) rotate(${sa})">
      <rect x="${-sl / 2 + 8 * k}" y="${-5.5 * k}" width="${sl - 8 * k}" height="${11 * k}" rx="${2.5 * k}" fill="#C9283C"/><rect x="${-sl / 2 + 10 * k}" y="${-3.5 * k}" width="${sl - 12 * k}" height="${1.5 * k}" fill="#fff" opacity="0.3"/>
      <rect x="${-sl / 2}" y="${-6.5 * k}" width="${9 * k}" height="${13 * k}" rx="${2 * k}" fill="#D9A84E"/><rect x="${-sl / 2}" y="${-6.5 * k}" width="${2.5 * k}" height="${13 * k}" rx="${1 * k}" fill="#A8843E"/></g>`;
  return `<ellipse cx="${w * 0.62}" cy="${h * 0.97}" rx="${w * 0.42}" ry="${h * 0.05}" fill="#000" opacity="0.25" filter="url(#cg-bl)"/>
    <path d="M${G1.x} ${G1.y} Q${w * 0.95} ${h * 0.93} ${w + 30} ${h * 0.96} L${w + 30} ${h + 20} L${w * 0.82} ${h + 20} L${G2.x} ${G2.y} Z" fill="url(#cg-walnutH)"/>
    <path d="M${F1.x} ${F1.y} L${G1.x} ${G1.y} L${G2.x} ${G2.y} L${F2.x} ${F2.y} Z" fill="url(#cg-silver)"/>
    <path d="M${F2.x - 2 * k} ${F2.y - 3 * k} L${B.x - px * (sep + rb * 0.4) + 3 * k} ${B.y - py * (sep + rb * 0.4) + 4 * k}" stroke="url(#cg-silver)" stroke-width="${8 * k}" stroke-linecap="round"/>
    <path d="M${P(0.06, -sep - rb * 1.3)} L${P(0.42, -sep * 0.8 - rb * 1.1)} L${P(0.42, sep * 0.8 + rb * 1.1)} L${P(0.06, sep + rb * 1.3)} Z" fill="url(#cg-walnut)"/>
    ${tube(-1)}${tube(1)}
    <path d="M${P(0, 0)} L${P(1, 0)}" stroke="#2A3346" stroke-width="${3 * k}"/>
    <ellipse cx="${B.x}" cy="${B.y}" rx="${sep + rb * 1.25}" ry="${rb * 0.85}" transform="rotate(${ang} ${B.x} ${B.y})" fill="url(#cg-silverV)"/>
    ${chamber(-1)}${chamber(1)}
    ${shell}`;
}

const cache = new Map<string, { __html: string }>();
function markup(w: number, h: number, open: boolean): { __html: string } {
  const key = `${w}x${h}:${open ? 1 : 0}`;
  let m = cache.get(key);
  if (!m) {
    m = { __html: DEFS + (open ? gunOpen(w, h) : gunClosed(w, h)) };
    cache.set(key, m);
  }
  return m;
}

/** The gun over a sky box of `width` × `height` CSS px; `open` while reloading; `kick` changes on every shot (recoil). */
export function ClayGun({ width, height, open, kick }: { width: number; height: number; open: boolean; kick: number }) {
  const w = Math.round(width), h = Math.round(height);
  const html = useMemo(() => markup(w, h, open), [w, h, open]);
  if (w < 2 || h < 2) return null;
  return (
    <svg
      key={`k${kick}`}
      data-clay-gun={open ? "open" : "closed"}
      className={`clay-gun${kick > 0 && !open ? " is-kick" : ""}`}
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
      dangerouslySetInnerHTML={html}
    />
  );
}

/** One shell for the count: full (red hull, brass head) or spent (a dashed outline). */
export function ClayShell({ full }: { full: boolean }) {
  return full ? (
    <svg viewBox="0 0 14 32" aria-hidden="true">
      <rect x="1.5" y="1" width="11" height="21" rx="2.5" fill="#C9283C" />
      <rect x="1.5" y="1" width="11" height="3" rx="1.5" fill="#E8556A" />
      <rect x="4" y="4" width="1.6" height="17" fill="#fff" opacity="0.25" />
      <rect x="0.5" y="22" width="13" height="9" rx="1.5" fill="#D9A84E" />
      <rect x="0.5" y="27" width="13" height="4" rx="1" fill="#A8843E" />
    </svg>
  ) : (
    <svg viewBox="0 0 14 32" aria-hidden="true">
      <rect x="2" y="1.5" width="10" height="20" rx="2.5" fill="none" stroke="#8FA0C4" strokeWidth="1.4" strokeDasharray="3 2" />
      <rect x="1" y="22.5" width="12" height="8" rx="1.5" fill="none" stroke="#8FA0C4" strokeWidth="1.4" />
    </svg>
  );
}
