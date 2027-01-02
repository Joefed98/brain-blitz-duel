/**
 * The drawn art of Don't Break the Chain's signed look (December 2026): gem charms in gold bezels and the chain's links, as
 * SVG. One source for the page (pictures and inline SVG) and for the finish's canvas. Pure: no rule, no random.
 */
import type { ChainColour, ChainShape } from "@/lib/duel/types";

/** A gem's light, body, deep and edge. */
const GEMS: Record<ChainColour, readonly [string, string, string, string]> = {
  BLUE: ["#74c0ff", "#2f6bf5", "#1539cc", "#0b1465"],
  RED: ["#ff9080", "#f7304a", "#d30f35", "#6e0320"],
  GREEN: ["#5cffc8", "#16dda2", "#03a878", "#00563e"],
  YELLOW: ["#fff884", "#ffd91c", "#f8b400", "#a66000"],
};

/** The outline of a shape, `r` from the middle to its edge (a circle's radius). */
function outline(shape: ChainShape, r: number): string {
  if (shape === "circle") return `<circle r='${r}'`;
  if (shape === "square") return `<rect x='${-r * 0.97}' y='${-r * 0.97}' width='${r * 1.94}' height='${r * 1.94}' rx='${r * 0.36}'`;
  return `<path d='M0 ${-r * 1.03}L${r * 1.16} ${r}H${-r * 1.16}Z' stroke-linejoin='round'`;
}
const GLINT: Record<ChainShape, string> = {
  circle: "M-23-8C-20-19-12-24 1-23.500C11-23 6-19-3-15C-11-11.500-15-10-23-8Z",
  square: "M-23.500-9C-24-20-22-23-12-23H4C9-23 9-21 3-18L-10-12.500C-15-10-18-9.500-23.500-9Z",
  triangle: "M-2-20L-5.500 3C-8 10-10.500 14-14.500 19Z",
};

/** A charm in a 104 x 112 box whose middle is (52, 58); a gem is 70 across with its rim. `hung` adds the loop and shadow. */
export function charmSvg(shape: ChainShape, colour: ChainColour, hung = true): string {
  const [light, body, deep, edge] = GEMS[colour], tri = shape === "triangle";
  const loop = tri ? "<circle cy='-35' r='7.700' fill='none' stroke='url(#l)' stroke-width='4.200'/>" : "<path d='M-7.600-33V-35.500A7.600 7.600 0 0 1 7.600-35.500V-33' fill='none' stroke='url(#l)' stroke-width='4'/>";
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 104 112'><defs>`
    + `<radialGradient id='g' cx='.29' cy='.24' r='.91'><stop stop-color='${light}'/><stop offset='.32' stop-color='${body}'/><stop offset='.74' stop-color='${deep}'/><stop offset='1' stop-color='${edge}'/></radialGradient>`
    + `<linearGradient id='b' x1='.2' x2='.7' y1='0' y2='1'><stop stop-color='#fff4c4'/><stop offset='.5' stop-color='#ffe3a0'/><stop offset='1' stop-color='#f0b75f'/></linearGradient>`
    + `<linearGradient id='l' x1='0' x2='1' y1='0' y2='.9'><stop stop-color='#ffd36c'/><stop offset='.25' stop-color='#ffebae'/><stop offset='.54' stop-color='#c98324'/><stop offset='1' stop-color='#8a5010'/></linearGradient>`
    + `<linearGradient id='w' x1='0' x2='1' y1='.6' y2='.1'><stop stop-color='#fff' stop-opacity='.95'/><stop offset='1' stop-color='#fff' stop-opacity='.5'/></linearGradient></defs>`
    + `<g transform='translate(52 58)'>${hung ? `<ellipse cx='6' cy='8' rx='40' ry='38.500' fill='#01050f' fill-opacity='.56'/>${loop}` : ""}`
    + `${outline(shape, tri ? 32.5 : 34)} fill='#3f2318' stroke='#3f2318' stroke-width='3'/>${outline(shape, tri ? 30.8 : 32.4)} fill='url(#b)' stroke='url(#b)' stroke-width='.800'/>`
    + `${outline(shape, tri ? 28.3 : 30.6)} fill='url(#g)'/>`
    + (tri ? "<path d='M0-23.500L26.300 21H-26.300Z' fill='none' stroke='#fff' stroke-opacity='.42' stroke-width='.900'/>" : `${outline(shape, shape === "circle" ? 23.5 : 22.8)} fill='none' stroke='#fff' stroke-opacity='.42' stroke-width='.900'/>`)
    + `<path d='${GLINT[shape]}' fill='url(#w)' opacity='${tri ? 0.55 : 0.82}'/></g></svg>`;
}
/** The box a charm's picture is drawn in, for a gem `size` px across its rim. */
export const charmBox = (size: number) => ({ w: (size * 104) / 70, h: (size * 112) / 70, cx: (size * 52) / 70, cy: (size * 58) / 70 });

const made = new Map<string, string>();
const dataUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg.replace(/(\.\d*?)0+(?=[^\d])/g, "$1"))}`;
/** A charm's picture as an address. */
export function charmUrl(shape: ChainShape, colour: ChainColour, hung = true): string {
  const key = `${shape}-${colour}-${hung}`;
  let url = made.get(key);
  if (!url) made.set(key, (url = dataUri(charmSvg(shape, colour, hung))));
  return url;
}

export const LINK_GOLD = "<linearGradient id='cg' x1='0' x2='1' y1='0' y2='.8'><stop stop-color='#ffeeb0'/><stop offset='.22' stop-color='#f3bd52'/><stop offset='.5' stop-color='#a1601a'/><stop offset='.72' stop-color='#efb44c'/><stop offset='1' stop-color='#93541a'/></linearGradient>";
/** One link lying along x, its middle at 0,0, on a pitch of 100: seen flat (`face`) or on its edge. */
export function linkMarkup(face: boolean, gold: boolean): string {
  const w = face ? 118 : 108, h = face ? 96 : 54, rx = face ? 42 : 27, wide = face ? 32 : 27;
  const rect = (grow: number, rest: string) => `<rect x='${-w / 2 - grow}' y='${-h / 2 - grow}' width='${w + 2 * grow}' height='${h + 2 * grow}' rx='${rx + grow}' fill='none' ${rest}/>`;
  return gold
    ? `${rect(0, `stroke='#0a0a10' stroke-width='${wide + 11}'`)}${rect(0, `stroke='url(#cg)' stroke-width='${wide}'`)}<path d='M${-w / 2 - 5} ${h * 0.18}V${-h / 2 + rx * 0.8}Q${-w / 2 - 5} ${-h / 2 - 5} ${-w / 2 + rx * 0.8} ${-h / 2 - 5}H${w * 0.12}' fill='none' stroke='#fff3bf' stroke-width='7' stroke-linecap='round' opacity='.8'/>`
    : `${rect(0, `stroke='#050d1c' stroke-width='${wide + 14}'`)}${rect(wide / 2 - 3, "stroke='#536a88' stroke-width='8'")}${rect(-wide / 2 + 3, "stroke='#435875' stroke-width='6'")}`;
}
/** A gold link of the win's necklace as a picture, 120 x 100 on a pitch of 100: flat under a charm (`face`) or on its edge between two. */
export function linkUrl(face: boolean): string {
  const key = `link-${face}`, [w, h, rx, wide] = face ? [73, 54.5, 21, 16.5] : [74, 30, 15, 15.5];
  const rect = (width: number, stroke: string) => `<rect x='${-w / 2}' y='${-h / 2}' width='${w}' height='${h}' rx='${rx}' fill='none' stroke='${stroke}' stroke-width='${width}'/>`;
  const shine = "<path d='M-7.500-24.500Q-21-21-28-8' fill='none' stroke='#ffeeaa' stroke-width='4.600'/>";
  let url = made.get(key);
  if (!url) made.set(key, (url = dataUri(`<svg xmlns='http://www.w3.org/2000/svg' width='240' height='200' viewBox='-60 -50 120 100'><defs>${face ? LINK_GOLD : LINK_GOLD.replace("x1='0' x2='1' y1='0' y2='.8'", "gradientUnits='userSpaceOnUse' x1='-12' x2='12' y1='-24' y2='24'")}</defs>${rect(wide + 6, "#04060e")}${rect(wide, "url(#cg)")}${shine}</svg>`)));
  return url;
}
/** One of the loose links that fall as the clock runs out (100 x 130). */
export function looseLinkUrl(): string {
  let url = made.get("loose");
  if (!url) made.set("loose", (url = dataUri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='-50 -65 100 130'><defs>${LINK_GOLD}</defs><ellipse rx='31' ry='47' fill='none' stroke='#0a0a10' stroke-width='18'/><ellipse rx='31' ry='47' fill='none' stroke='url(#cg)' stroke-width='11'/></svg>`)));
  return url;
}
