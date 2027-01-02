// The drawing kit: the app's own tokens, classes, icons and pictures (served by serve.mjs), plus the few new parts these mockups need.
import fs from "fs"; import { qrSvg } from "./qr.mjs"; export { qrSvg };
const IC = JSON.parse(fs.readFileSync(new URL("./icons.json", import.meta.url)));
export const icon = (n, s = 22, st = "") => `<svg class="jz-icon" viewBox="0 0 24 24" width="${s}" height="${s}" style="width:${s}px;height:${s}px;flex:none;${st}">${IC[n] ?? (() => { throw new Error("icon " + n); })()}</svg>`;
export const bolt = (h, c = "var(--jz-gold)") => `<svg width="${h * 0.5}" height="${h}" viewBox="6 0 16 34" style="flex:none"><path d="M19 .5 7 18.5h6.5L14.2 13.5zM13.5 18.5 8 33.5 21 13.5h-6.8z" fill="${c}"/></svg>`;
export const wm = (s = 24) => `<span class="wm" style="font-size:${s}px">joulz ${bolt(s * 1.05)}</span>`;
// players: the TV show's cast, four of them with 16-character names
export const NAMES = { priya: "Priya", sam: "Sam", bart: "Bartholomew_Smit", jo: "Jo", nkechi: "Nkechi", ali: "AlexandriaRiver1", kit: "Kit", dev: "Dev", hana: "Hana", oskar: "TheInventor_2026", freya: "Freya", rowan: "Rowan", bilal: "Bilal", tamsin: "MontgomeryWilks1" };
export const COL = { priya: "#D45389", sam: "#00BF9F", ali: "#8A65F0", kit: "#0087C7", jo: "#679700", nkechi: "#E3945F", bart: "#A7E9A4", freya: "#D9A5E8", rowan: "#E58B8B", hana: "#76B7F4", bilal: "#C7B26A", oskar: "#6FD0D8", dev: "#F2A65A", tamsin: "#B58BE0", noor: "#4CC97A", leo: "#DFD855" };
NAMES.noor = "Noor"; NAMES.leo = "Leo";
export const coin = (id, s, st = "") => ["noor", "leo"].includes(id)
  ? `<span class="coin" style="width:${s}px;height:${s}px;background:${COL[id]};color:#0b1020;font-weight:800;font-size:${Math.max(13, s * 0.48)}px;${st}">${NAMES[id][0]}</span>`
  : `<span class="coin" style="width:${s}px;height:${s}px;box-shadow:0 0 0 ${Math.max(2, s * 0.045)}px ${COL[id]};${st}"><img src="/m/coins/${id}.webp"></span>`;
export const btn = (t, o = {}) => `<button type="button" data-jz="button" data-variant="${o.v ?? "gold"}" data-size="${o.size ?? 58}" ${o.block === false ? "" : 'data-block=""'} class="jz-btn ${o.cl ?? ""}" style="${o.st ?? ""}">${o.icon ? icon(o.icon, 22) : ""}${t}</button>`;
export const cap = (p, h, st = "", cl = "") => `<img class="cap ${cl}" src="/m/caps/${p}.webp" style="height:${h}px;${st}">`;
// devices, with a real screen inside
export const phone = (w, src, o = {}) => { const h = w * (o.r ?? 2.02); return `<span class="dev-ph" style="width:${w}px;height:${h}px;border-radius:${w * 0.15}px;padding:${w * 0.045}px;${o.st ?? ""}"><span style="border-radius:${w * 0.11}px;${src ? `background-image:url(/m/${src});background-position:50% ${o.y ?? 0}%` : `background:${o.bg ?? "#101A35"}`}">${o.html ?? ""}</span></span>`; };
// a phone as a party controller: the stick on the left, one big button in the player's colour (PR "party games", round 3)
export const padPhone = (w, c, o = {}) => phone(w, null, { r: o.r ?? 1.85, st: o.st, html: `<span class="pd" style="--p:${c}"><u></u><s><i></i><i></i></s></span>` });
export const tv = (w, src, o = {}) => { const h = w * 0.5625; return `<span class="dev-tv" style="width:${w}px;${o.st ?? ""}"><span class="dev-tv-in" style="height:${h - w * 0.04}px;border-width:${w * 0.02}px;border-radius:${w * 0.022}px;${src ? `background-image:url(/m/${src})` : `background:${o.bg ?? "#26324E"}`}">${o.html ?? ""}</span>${o.stand === false ? "" : `<i style="width:${w * 0.13}px;height:${w * 0.028}px"></i><i style="width:${w * 0.34}px;height:${w * 0.014}px;border-radius:${w}px"></i>`}</span>`; };
export const screen = (body, o = {}) => `<div class="ph ${o.cl ?? ""}" data-skin="${o.skin ?? "room"}" data-results-screen="" data-tab-screen="" style="${o.st ?? ""}"><div class="bg jz-results-bg"></div>${body}</div>`;
export const sub = (t, o = {}) => `<header class="sub">${o.back === false ? "<span></span>" : `<span class="ib">${icon("back", 22)}</span>`}<h1>${t}</h1><span class="ib">${o.right ?? ""}</span></header>`;
export const menu = icon("menu", 20);
export const frames = []; // {id, w, h, html, name}
export const add = (id, w, h, html, name = "") => frames.push({ id, w, h, html, name });
export const SIZES = [[390, 844], [375, 667]];
export const both = (id, f, name) => SIZES.forEach(([w, h]) => add(id, w, h, f({ w, h, s: h < 700 }), name));
