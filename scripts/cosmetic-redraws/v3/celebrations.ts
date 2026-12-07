/**
 * The third pass's celebrations (stage 12 A1, docs/stage12-game-identity/art-pass.md): all seven rendered on the
 * Captain rig in the studio (scripts/identity-art/celebrations.py, render_all.py → public/cosmetics/redrawn/cel4.*),
 * the winner's own avatar on a gold medallion mount on the winner's drum (Joe, 4 Dec 2026), Captain Joulz cheering
 * beside it, the place drawn live on the drum's front. The avatar is the app's (cosmetics.ts celebrationScene() puts it
 * in the box x 102, y 56, 36 x 36), and the render's mount is solved to that box, so the avatar sits on its face. They
 * replace the second pass's three (cel3, whose dust motes were sparkle) and give the four flat ones (Confetti Pop,
 * Fireworks, Gold Rush, Power Surge) their first render.
 *
 * Motion (stage 12's rule: calm; light moving on real things, never sparkle): slow, one layer a scene, kept above the
 * drum's front so nothing moves over the place, and stopped under prefers-reduced-motion and Battery saver (a scene
 * that has played rests too: cosmeticsArt's `.jzc[data-rest] *`). Confetti Pop and Fireworks are stills.
 */
const IMG = (piece: string) => `/cosmetics/redrawn/${piece}.webp`;

const GOLD_GRAD = `<linearGradient id="{{p}}r3g" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#FFF3C4"></stop><stop offset="0.35" stop-color="#EDB43E"></stop><stop offset="0.7" stop-color="#B07A1E"></stop><stop offset="1" stop-color="#FFE08A"></stop></linearGradient>`;
// The scene's moving light is clipped to the stage above the drum's front (y < 112), so it never crosses the place.
const ABOVE = `<clipPath id="{{p}}r3a"><rect width="240" height="112"></rect></clipPath>`;
const SAMPLE =
  `<circle cx="120" cy="74" r="18" fill="#1E2640" stroke="#06080F" stroke-width="2"></circle><path d="M108 78c0-8 5-13 12-13s12 5 12 13c0 6-4 9-12 11-8-2-12-5-12-11z" fill="#FF6BD6" stroke="#06080F" stroke-width="1.5"></path><path d="M111 74h18l-2 5-4-2-3 3-3-3-4 2z" fill="#22E4FF"></path>`;

function stage(piece: string, defs: string, motion: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150" width="100%" height="100%" style="display: block" aria-hidden="true">` +
    `<defs><clipPath id="{{p}}r3c"><rect width="240" height="150" rx="10"></rect></clipPath>${GOLD_GRAD}${ABOVE}${defs}</defs>` +
    `<g clip-path="url(#{{p}}r3c)"><image href="${IMG(piece)}" x="0" y="0" width="240" height="150" preserveAspectRatio="xMidYMid slice"></image>` +
    (motion ? `<g clip-path="url(#{{p}}r3a)">${motion}</g>` : "") +
    // The winner's own avatar on the mount's face (over the moving light, so it stays crisp).
    `{{avatar}}` +
    // The place on the drum's front (the rig's drum, scripts/identity-art/celebrations.py).
    `<text x="120" y="133" text-anchor="middle" font-family="Archivo, system-ui, sans-serif" font-weight="900" font-size="16" fill="url(#{{p}}r3g)" stroke="#06080F" stroke-width="2.4" paint-order="stroke">{{place}}</text>` +
    `</g>` +
    `<rect x="1" y="1" width="238" height="148" rx="10" fill="none" stroke="#2A3352" stroke-width="2"></rect></svg>`
  );
}

const glow = (id: string, colour: string, opacity: number) =>
  `<radialGradient id="{{p}}${id}"><stop offset="0" stop-color="${colour}" stop-opacity="${opacity}"></stop><stop offset="1" stop-color="${colour}" stop-opacity="0"></stop></radialGradient>`;

export const V3_CELEBRATIONS: Record<string, { svg: string; sample: string }> = {
  "celebration.spotlight": {
    // Two stage spots through a little haze; the pool of light on the drum's top breathes slowly.
    svg: stage("cel4.spotlight", glow("r3p", "#FFE2A8", 0.5), `<ellipse class="rd3-pool" cx="120" cy="92" rx="62" ry="16" fill="url(#{{p}}r3p)"></ellipse>`),
    sample: SAMPLE,
  },
  "celebration.shockwave": {
    // Rings of light in the glass floor; one slow ring leaves the drum's foot and fades.
    svg: stage(
      "cel4.shockwave",
      `<radialGradient id="{{p}}r3w"><stop offset="0.8" stop-color="#9FEFFF" stop-opacity="0"></stop><stop offset="0.95" stop-color="#D6FAFF" stop-opacity="0.7"></stop><stop offset="1" stop-color="#9FEFFF" stop-opacity="0"></stop></radialGradient>`,
      `<ellipse class="rd3-wave" cx="120" cy="104" rx="62" ry="12" fill="url(#{{p}}r3w)" style="transform-origin: 120px 104px"></ellipse>`,
    ),
    sample: SAMPLE,
  },
  "celebration.circuit-overload": {
    // The board's traces charging: a slow swell of warm light across the floor behind the drum.
    svg: stage("cel4.circuit", glow("r3s", "#FFD98A", 0.45), `<ellipse class="rd3-surge" cx="120" cy="80" rx="130" ry="40" fill="url(#{{p}}r3s)"></ellipse>`),
    sample: SAMPLE,
  },
  "celebration.confetti-pop": {
    // Satin ribbons drifting down round him: a still (no confetti; stage 12's rule).
    svg: stage("cel4.confetti-pop", "", ""),
    sample: SAMPLE,
  },
  "celebration.fireworks": {
    // Three shells as long exposures over the terrace: a still (no sparkle bursts).
    svg: stage("cel4.fireworks", "", ""),
    sample: SAMPLE,
  },
  "celebration.gold-rush": {
    // Minted coins round the drum, a crown in his hands; a slow band of light crosses the stage now and then.
    svg: stage(
      "cel4.gold-rush",
      `<linearGradient id="{{p}}r3b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF1D0" stop-opacity="0"></stop><stop offset="0.5" stop-color="#FFF1D0" stop-opacity="0.22"></stop><stop offset="1" stop-color="#FFF1D0" stop-opacity="0"></stop></linearGradient>`,
      `<rect class="rd3-sweep" x="-60" y="-20" width="44" height="150" fill="url(#{{p}}r3b)" transform="skewX(-18)"></rect>`,
    ),
    sample: SAMPLE,
  },
  "celebration.power-surge": {
    // One strike landing on the drum's rim; its light swells where it lands, then settles.
    svg: stage("cel4.power-surge", glow("r3f", "#BFF4FF", 0.55), `<ellipse class="rd3-flash" cx="136" cy="96" rx="40" ry="16" fill="url(#{{p}}r3f)"></ellipse>`),
    sample: SAMPLE,
  },
};

const STOP = (cls: string, still: string) =>
  `@media (prefers-reduced-motion: reduce){.jzc .${cls}{animation:none;${still}}}\nhtml[data-battery-saver] .jzc .${cls}{animation:none;${still}}`;

export const V3_COSMETICS_CSS: Record<string, string> = {
  "celebration.spotlight": `.jzc .rd3-pool{animation:jzc-rd3Pool 4.8s ease-in-out infinite}
@keyframes jzc-rd3Pool{0%,100%{opacity:.35}50%{opacity:.85}}
${STOP("rd3-pool", "opacity:.6")}`,
  "celebration.shockwave": `.jzc .rd3-wave{animation:jzc-rd3Wave 4.2s cubic-bezier(.2,.7,.3,1) infinite}
@keyframes jzc-rd3Wave{0%{transform:scale(.8);opacity:0}15%{opacity:.9}100%{transform:scale(2.1);opacity:0}}
${STOP("rd3-wave", "opacity:0")}`,
  "celebration.circuit-overload": `.jzc .rd3-surge{animation:jzc-rd3Surge 3.6s ease-in-out infinite}
@keyframes jzc-rd3Surge{0%,100%{opacity:.2}50%{opacity:.8}}
${STOP("rd3-surge", "opacity:.4")}`,
  "celebration.gold-rush": `.jzc .rd3-sweep{animation:jzc-rd3Sweep 5.4s ease-in-out infinite}
@keyframes jzc-rd3Sweep{0%,30%{transform:skewX(-18deg) translateX(0);opacity:0}35%{opacity:1}75%{transform:skewX(-18deg) translateX(360px);opacity:1}80%,100%{transform:skewX(-18deg) translateX(360px);opacity:0}}
${STOP("rd3-sweep", "opacity:0")}`,
  "celebration.power-surge": `.jzc .rd3-flash{animation:jzc-rd3Flash 3.6s ease-out infinite}
@keyframes jzc-rd3Flash{0%,55%{opacity:.2}62%{opacity:1}100%{opacity:.2}}
${STOP("rd3-flash", "opacity:.4")}`,
};

/**
 * The Neon Captain Joulz special edition (stage 12 A1, Joe's approval of 4 Dec 2026): the helmet rendered on the rig
 * on a blue-black medallion with a gold rim (scripts/identity-art/celebrations.py neon_captain), drawn in the
 * avatar's 100 x 100 box, clipped to its circle, as the approved special edition is. A still.
 */
export const V3_SPECIAL_EDITIONS: Record<string, string> = {
  "avatar-special-edition.neon-captain-joulz":
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%" style="overflow: visible" aria-hidden="true">` +
    `<defs><clipPath id="{{p}}se4c"><circle cx="50" cy="50" r="50"></circle></clipPath></defs>` +
    `<image href="${IMG("se4.neon-captain")}" x="0" y="0" width="100" height="100" clip-path="url(#{{p}}se4c)"></image></svg>`,
};

const pieceOf = (markup: string) => /\/cosmetics\/redrawn\/([\w.-]+)\.webp/.exec(markup)![1]!;
/** The pieces these draw (public/cosmetics/redrawn/<piece>.webp). */
export const V3_PIECES: readonly string[] = [...Object.values(V3_CELEBRATIONS).map((c) => pieceOf(c.svg)), ...Object.values(V3_SPECIAL_EDITIONS).map(pieceOf)];
