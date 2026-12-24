// The plain stand-in for the TV show's dressing: 944 px of game over a 136 px strip of everyone's places (the show session's own split), and the phone.
import { css, rgba, mix, ring, timerColour, add, at, mid, BOLT, ICON, rr, linear, canvas } from "../../source/kit.js";
import { CAST, col, nm, inkOf } from "./cast.js";
import { cell, shoot, T, V, loadArt, face } from "./world.js";
export { add, at, mid, css, rgba, mix, col, nm };
export const GH = 944;
export const disc = (id, size, { off, style = "" } = {}) => `<span class="disc" style="width:${size}px;height:${size}px;background:${off ? mix(col(id), "#101935", 0.72) : col(id)};color:${off ? "#B7C3DD" : inkOf(id)};font-size:${Math.max(size > 50 ? 28 : 13, Math.round(size * (CAST[id].mark ? 0.42 : 0.56)))}px;${style}">${CAST[id].mark ?? nm(id)[0]}</span>`;
const BUG = BOLT(36, "var(--jz-gold)");
/** The head: the TV show session's round 2 furniture (its panels, room code and the line of time along the top edge). */
export const bug = (t, c, clock) => `<div class="bug"><span class="wm">joulz ${BUG}</span><span class="what" style="background:${mix(c, "#141b30", 0.62)};box-shadow:inset 0 -5px 0 ${c}">${t}</span>${clock === undefined ? "" : `<b class="num">0:${String(clock).padStart(2, "0")}</b>`}</div>`;
export const code = `<div class="code"><small>joulz.uk</small><b class="wide up">zk4p</b></div>`;
export const head = (game, clock) => `<div class="time"><i style="width:${(100 * clock[0]) / clock[1]}%;background:${timerColour(clock[0] / clock[1], clock[0])}"></i></div>${bug(game.name, game.colour, clock[0])}${code}`;
/** Everyone's place, as the feet of the show's stacks: a solid block in your colour. list: [id, points, role?]; a role (what you do now you're out) dims it. */
export function strip(list) { const few = list.length <= 6; return `<div class="strip ${few ? "few" : ""}">${list.map(([id, n, role], i) => `<span class="${role ? "off" : ""}" style="--c:${col(id)};--k:${inkOf(id)}">${disc(id, few ? 84 : 54, { off: role })}${few ? `<i>${nm(id)}${role ? `<small>${role}</small>` : ""}</i><b class="num ">${n}</b>` : `<b class="num ">${n}</b><i>${nm(id)}</i>`}</span>`).join("")}</div>`; }
export const shout = (t, { top = 40, size = 112, sub, left } = {}) => `<div class="shout" data-over style="top:${top}px;${left === undefined ? "" : `left:${left}px;text-align:left;`}"><b style="font-size:${size}px">${t}</b>${sub ? `<i>${sub}</i>` : ""}</div>`;
export const tag = ([x, y], id) => `<div class="nametag" style="left:${x}px;top:${y}px">${nm(id)}</div>`;
export const note = ([x, y], t, c = "#ffffff") => `<div class="floater" style="left:${x}px;top:${y}px;color:${c}">${t}</div>`;

/* ---- the phone: one controller for all eight games. Left half steers, right half is the one button. ---- */
export async function phone(root, w, h, { id = "sam", game, score = 0, left = 0.6, line, say, sub, btn, bsub, stick = [0.55, -0.35], press = 0, off = false, pose = {}, wide = false, drag = "Drag to run" }) {
  const c = off ? mix(col(id), "#101935", 0.6) : col(id), tall = h > 700, padTop = tall ? 420 : 330, top = 52;
  await loadArt([id]);
  add(root, `<div class="abs" style="inset:${top}px 0 0 0;background:linear-gradient(${mix(c, "#070709", 0.25)},${mix(c, "#070709", 0.72)})"></div>`);
  const sc = new T.Scene(), who = cell(id, { halo: false, yaw: 0.25, capTilt: 0.85, ...pose }); sc.add(who);
  shoot(root, w, padTop - top - 74, sc, { at: [0, 1.9, 4.6], look: [0, 0.76, 0], fov: tall ? 24 : 25 }, { clear: true, y: top + 78, env: 0.8, key: { size: 3 } });
  add(root, `<div class="ph-head">${ring(46, left, timerColour(left, 60 * left), `<svg width="26" height="26" viewBox="0 0 24 24" fill="${game.colour}" fill-rule="evenodd"><path d="${game.motif}"/></svg>`, 4)}<span><span class="ph-name" style="display:block">${game.name}</span>${line ? `<span class="ph-line" style="display:block">${line}</span>` : ""}</span><span class="ph-score num">${score}</span><span class="ph-menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="#8a94b4"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg></span></div>`);
  add(root, `<div class="ph-say" style="top:${top + 14}px"><b style="font-size:${say.length > 18 ? 24 : 29}px">${say}</b>${sub ? `<i>${sub}</i>` : ""}</div>`);
  const b = 14, pw = wide ? w - 28 : (w - 38) / 2, ph = h - padTop - b, R = Math.min(pw * 0.4, ph * 0.28), cy = padTop + ph * 0.46, cx = 14 + pw / 2;
  const pad = (x, extra, inner) => `<div class="ph-pad ${extra}" style="left:${x}px;top:${padTop}px;width:${pw}px;height:${ph}px;--c:${c}">${inner}</div>`;
  add(root, pad(14, "", `<span style="bottom:18px">${drag}</span>`) + mid(cx, cy, "", `width:${R * 2}px;height:${R * 2}px;border-radius:50%;border:3px solid ${rgba("#ffffff", 0.35)}`) + mid(cx + stick[0] * R, cy + stick[1] * R, "", `width:${R * 1.02}px;height:${R * 1.02}px;border-radius:50%;background:#fff;box-shadow:0 6px 18px #0007,0 0 0 9px ${rgba("#ffffff", 0.22)}`));
  if (!wide) add(root, pad(14 + pw + 10, press ? "on" : "btn2", `<b>${btn}</b>${bsub ? `<span style="top:calc(50% + 26px)">${bsub}</span>` : ""}`) + (press ? mid(14 + pw + 10 + pw / 2, cy + ph * 0.24, "", `width:${R * 1.1}px;height:${R * 1.1}px;border-radius:50%;background:${rgba("#ffffff", 0.35)};box-shadow:0 0 0 12px ${rgba("#ffffff", 0.16)}`) : ""));
}
/** One TV frame: draw the scene, then the head, the name tags, the strip and anything on top. */
export async function tv(root, game, o, { S, marks }, cam, light = {}) {
  const P = shoot(root, 1920, GH, S, { ...cam, ...o.cam }, light);
  add(root, head(game, o.clock) + (o.names === false ? "" : Object.entries(marks).map(([id, v]) => tag(P(v), id)).join("")) + strip(o.strip) + (o.over?.(P) ?? ""));
}
export const art = (o) => loadArt([...new Set((o.strip ?? []).map((s) => s[0]))]);
export const phones = (play, out) => ({ "phone-375x667": { kind: "ph", w: 375, h: 667, draw: (r, w, h) => phone(r, w, h, play) }, "phone-390x844": { kind: "ph", w: 390, h: 844, draw: (r, w, h) => phone(r, w, h, play) }, "phone-out": { kind: "ph", w: 390, h: 844, draw: (r, w, h) => phone(r, w, h, out) } });
/** A four-player strip: [[id, points]...] with roles by id, highest first. */
export const four = (pts, roles = {}) => Object.entries(pts).sort((a, b) => b[1] - a[1]).map(([id, n]) => [id, n, roles[id]]);
