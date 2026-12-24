/**
 * The opening's dial (the front door, signed by Joe, Dec 2026): the numbers every place that draws it reads, so the
 * app's first paint (LaunchSplash) lies exactly over the iPhone launch image drawn before it (scripts/brand-icons.ts).
 * A 300 × 300 box: an outer ring, 60 ticks (every fifth longer and lighter), an inner ring, and the slim bolt
 * (logoGeometry.ts) DIAL_BOLT_H tall in the middle.
 */
import { LOGO_BOX } from "./logoGeometry";

export const DIAL = 300;
const C = DIAL / 2;
export const DIAL_RING_R = 149;
export const DIAL_INNER_R = 125;
/** The mark's 26 × 34 box, sized so the bolt itself stands 188 px. */
export const DIAL_BOLT_H = 194;
export const DIAL_BOLT_W = (DIAL_BOLT_H * LOGO_BOX.w) / LOGO_BOX.h;

const at = (deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(C + Math.cos(a) * r).toFixed(2)} ${(C + Math.sin(a) * r).toFixed(2)}`;
};
const ticks = (major: boolean) =>
  Array.from({ length: 60 }, (_, i) => i)
    .filter((i) => (i % 5 === 0) === major)
    .map((i) => `M${at(i * 6, major ? 143.5 : 142.5)}L${at(i * 6, major ? 129 : 134.5)}`)
    .join("");
/** The ticks as one path each, stroked 3.5 px (major) and 1.75 px (minor). */
export const DIAL_MAJOR = ticks(true);
export const DIAL_MINOR = ticks(false);
export const DIAL_MAJOR_W = 3.5;
export const DIAL_MINOR_W = 1.75;
export const DIAL_RING_W = 1.75;

/** The lit bolt's face sits this far up and left inside its outline (box units), leaving a lit edge along its right and foot. */
export const BOLT_FACE_SHIFT = [-0.6, -0.45] as const;

/**
 * The sparks as the bolt fills (the signed release frame): jagged lines off its tips and edges in the dial's own px,
 * each with a few short dashes at its end. `when`: 0 = as the fill nears the tip, 1 = at the release. `tone`: cyan or white.
 */
export const DIAL_SPARKS: readonly { when: 0 | 1; tone: "cyan" | "white"; d: string }[] = [
  { when: 0, tone: "cyan", d: "M184 62L180 48L190 44L194 24M182 40L183 28M196 40L201 34M203 30L206 26" },
  { when: 0, tone: "white", d: "M188 46L191 38M125 243L125 251L117 259L113 276M119 254L121 262" },
  { when: 0, tone: "cyan", d: "M118 256L113 264M124 262L126 272M108 266L106 271M125 275L125 278" },
  { when: 1, tone: "white", d: "M139 124L135 116L140 107L127 109L127 91M129 95L131 100M196 142L201 129L215 142L231 128M219 138L226 135" },
  { when: 1, tone: "cyan", d: "M120 101L125 106M137 90L138 98M223 126L228 122M227 147L232 148M112 163L102 165L95 160L94 174L73 169M73 156L78 157M81 181L84 179" },
  { when: 1, tone: "cyan", d: "M167 179L178 183L173 197L184 208M181 194L188 201M169 203L169 211" },
];
