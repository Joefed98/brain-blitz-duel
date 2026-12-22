/*
 * The deck, one for all four card games: the Opus faces and the Codex back (Joe, 22 December). The look Joe approved in Codex's round 2 (5:7 cards, rank over suit in two corners, standard pip layouts,
 * double-ended courts, the blue back with the lightning mark), redrawn as vectors because Codex's branch holds only
 * flat pictures. Faces are drawn on a 250 × 350 card. Cards are 0–51: suit × 13 + rank − 1, suits ♠ ♥ ♦ ♣.
 */
const INK = "#14202F", RED = "#B71C34", STOCK = "#FFFCF2";
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const suitOf = (c) => Math.floor(c / 13), rankOf = (c) => (c % 13) + 1, isRed = (c) => suitOf(c) === 1 || suitOf(c) === 2;

/* Suits on a 100 × 100 box centred on 0,0. */
const SUIT = [
  "M0-46C8-30 42-10 42 13C42 29 30 36 19 36C12 36 7 33 4 28C5 38 9 44 16 47H-16C-9 44-5 38-4 28C-7 33-12 36-19 36C-30 36-42 29-42 13C-42-10-8-30 0-46Z",
  "M0 46C-7 32-44 9-44-16C-44-32-33-42-20-42C-11-42-4-37 0-28C4-37 11-42 20-42C33-42 44-32 44-16C44 9 7 32 0 46Z",
  "M0-47C9-30 22-13 35 0C22 13 9 30 0 47C-9 30-22 13-35 0C-22-13-9-30 0-47Z",
  "M0-46A20.5 20.5 0 0 1 16-12.500A20.5 20.500 0 1 1 4 17C5 33 9 42 17 47H-17C-9 42-5 33-4 17A20.500 20.500 0 1 1-16-12.500A20.500 20.500 0 0 1 0-46Z",
];
const suitPath = (s, x, y, size, fill, flip) => `<path transform="translate(${x} ${y})${flip ? " rotate(180)" : ""} scale(${size / 100})" d="${SUIT[s]}" fill="${fill}"/>`;

/* The standard pip places: column (−1, 0, 1) and height (0 top … 1 bottom). */
const PIPS = {
  2: [[0, 0], [0, 1]],
  3: [[0, 0], [0, 0.5], [0, 1]],
  4: [[-1, 0], [1, 0], [-1, 1], [1, 1]],
  5: [[-1, 0], [1, 0], [0, 0.5], [-1, 1], [1, 1]],
  6: [[-1, 0], [1, 0], [-1, 0.5], [1, 0.5], [-1, 1], [1, 1]],
  7: [[-1, 0], [1, 0], [0, 0.25], [-1, 0.5], [1, 0.5], [-1, 1], [1, 1]],
  8: [[-1, 0], [1, 0], [0, 0.25], [-1, 0.5], [1, 0.5], [0, 0.75], [-1, 1], [1, 1]],
  9: [[-1, 0], [1, 0], [-1, 1 / 3], [1, 1 / 3], [0, 0.5], [-1, 2 / 3], [1, 2 / 3], [-1, 1], [1, 1]],
  10: [[-1, 0], [1, 0], [0, 1 / 6], [-1, 1 / 3], [1, 1 / 3], [-1, 2 / 3], [1, 2 / 3], [0, 5 / 6], [-1, 1], [1, 1]],
};

/*
 * The index and the pips, by how large the card is drawn. `big` is for cards under 60 px wide (Summit, Free Cell, the
 * Five Hands grid): a larger corner number, the pips drawn in to clear it. `mid` is for cards of 90 px and more.
 * `mid2` lies between the two, for the Five Hands grid.
 * `xl` is the large print of Summit and Free Cell: the number and suit half as large again as `mid`.
 */
const LAYOUT = {
  xl: { font: 128, x: 9, base: 101, ten: 82, tenx: 3, suit: 60, sx: 41, sy: 143, col: 25, pip: 35, top: 0.15 },
  big: { font: 104, x: 13, base: 86, ten: 65, suit: 52, sx: 42, sy: 122, col: 35, pip: 41, top: 0.15 },
  mid2: { font: 84, x: 13, base: 72, ten: 56, suit: 44, sx: 39, sy: 106, col: 33, pip: 40, top: 0.152 },
  mid: { font: 66, x: 14, base: 60, ten: 47, suit: 36, sx: 34, sy: 88, col: 31, pip: 38, top: 0.155 },
};

/* ---- The courts ---- one half on a 134 × 145 panel, its bottom edge the card's middle; the other half is it turned round. */
const half = (rank, red) => {
  const robe = red ? "#B71C34" : "#1C5566", robe2 = red ? "#7E1024" : "#123B49", gold = "#C7923E", gold2 = "#E9C987", ink = INK, skin = "#FBEBD3", steel = "#C9D6DF";
  const strands = (n, f) => Array.from({ length: n }, (_, i) => `<path d="${f(i)}" fill="none" stroke="${gold2}" stroke-width="1.5"/>`).join("");
  const eye = `<path d="M49 56q5-4 10-1" fill="none" stroke="${ink}" stroke-width="2.200"/><circle cx="53.500" cy="58" r="1.900" fill="${ink}"/>`;
  // The face in profile, looking left: brow, nose, lips, chin.
  const face = `<path d="M50 40L48 53L39 66L46 68.500L44.500 73L48 75.500L46 79L50 88Q58 96 70 92L86 98V40Z" fill="${skin}" stroke="${ink}" stroke-width="1.800" stroke-linejoin="round"/><path d="M47 75.500h7" stroke="${robe}" stroke-width="2.200" stroke-linecap="round"/><path d="M62 66q5 2 6 8" stroke="#E2B48E" stroke-width="2" fill="none"/>${eye}`;
  const shoulders = `<path d="M0 146V124Q14 101 46 95L92 95Q122 102 134 126V146Z" fill="${ink}"/><path d="M6 146V127Q19 108 46 100L67 121L90 100Q116 107 128 129V146Z" fill="${robe}"/>`;
  const cape = `<path d="M6 146V127Q12 117 24 109L40 146Z" fill="${robe2}"/><path d="M128 146V129Q123 118 112 110L96 146Z" fill="${robe2}"/>${[14, 24].map((d) => `<path d="M${d - 2} 146L${d + 9} ${124 - d / 2}M${136 - d} 146L${125 - d} ${124 - d / 2}" stroke="${gold}" stroke-width="1.800"/>`).join("")}`;
  const collar = `<path d="M46 96L67 124L90 96L99 103L67 140L37 103Z" fill="${gold}" stroke="${ink}" stroke-width="1.600" stroke-linejoin="round"/><path d="M46 104L67 130L90 104" fill="none" stroke="${STOCK}" stroke-width="2.400" stroke-dasharray="2.500 4" stroke-linecap="round"/>`;
  if (rank === 13) {
    return `${shoulders}${cape}
      <path d="M66 40H92Q104 62 97 82Q104 92 96 108L80 100Q70 70 66 40Z" fill="${ink}"/>${strands(4, (i) => `M${72 + i * 6} 42Q${84 + i * 5} 70 ${78 + i * 5} 100`)}
      ${face}
      <path d="M46 80Q50 76 57 78Q66 74 70 62L82 66Q84 96 66 118Q50 112 46 80Z" fill="${ink}"/><path d="M42 74Q49 69 58 74Q52 78 44 78Z" fill="${ink}"/>${strands(4, (i) => `M${54 + i * 6} ${82 - i * 2}Q${58 + i * 5} 100 ${61 + i * 3} 113`)}
      ${collar.replace(/^<path/, '<path opacity="0"')}
      <path d="M40 104L52 98L66 122L82 98L96 104L67 141Z" fill="${gold}" stroke="${ink}" stroke-width="1.600"/><path d="M50 82Q54 112 66 120Q82 108 82 72Q74 92 58 80Z" fill="${ink}"/>${strands(3, (i) => `M${58 + i * 7} 88Q${61 + i * 4} 104 ${64 + i * 2} 114`)}
      <path d="M42 42L34 12L49 24L55 5L67 21L79 5L85 24L100 12L93 42Z" fill="${gold}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/><path d="M42 42L38 26L49 32L55 16L67 30Z" fill="${gold2}" opacity=".55"/>
      ${[[34, 11], [55, 4], [79, 4], [100, 11]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.400" fill="${gold2}" stroke="${ink}" stroke-width="1.400"/>`).join("")}
      <rect x="40" y="38" width="55" height="10" rx="2" fill="${robe}" stroke="${ink}" stroke-width="1.800"/>${[48, 58, 68, 78, 88].map((x) => `<circle cx="${x}" cy="43" r="1.900" fill="${STOCK}"/>`).join("")}
      <path d="M111 8L116 0L121 8V92H111Z" fill="${steel}" stroke="${ink}" stroke-width="1.600"/><path d="M116 4V90" stroke="#8EA2B0" stroke-width="1.600"/><rect x="101" y="91" width="30" height="7" rx="2.500" fill="${gold}" stroke="${ink}" stroke-width="1.600"/><rect x="112.500" y="98" width="7" height="20" fill="${robe2}" stroke="${ink}" stroke-width="1.400"/>`;
  }
  if (rank === 12) {
    return `${shoulders}${cape}
      <path d="M58 36H88Q108 48 103 78Q112 96 101 116L78 106Q72 70 58 36Z" fill="${ink}"/>${strands(5, (i) => `M${66 + i * 6} 38Q${84 + i * 5} 66 ${78 + i * 5} 108`)}
      ${face}
      <path d="M50 40Q66 38 74 54Q80 78 76 92L90 104V36H54Z" fill="${ink}"/>${strands(3, (i) => `M${62 + i * 7} 40Q${76 + i * 5} 62 ${80 + i * 4} 100`)}
      <circle cx="77" cy="82" r="3.600" fill="${gold}" stroke="${ink}" stroke-width="1.200"/>
      ${collar}<circle cx="67" cy="110" r="4" fill="${robe}" stroke="${STOCK}" stroke-width="1.500"/>
      <path d="M45 38L41 17L54 27L68 8L82 27L95 17L91 38Z" fill="${gold}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/><path d="M45 38L43 24L54 31L68 14V38Z" fill="${gold2}" opacity=".5"/>
      <circle cx="68" cy="7" r="3.800" fill="${robe}" stroke="${ink}" stroke-width="1.400"/><circle cx="41" cy="16" r="3" fill="${gold2}" stroke="${ink}" stroke-width="1.300"/><circle cx="95" cy="16" r="3" fill="${gold2}" stroke="${ink}" stroke-width="1.300"/>
      <rect x="43" y="35" width="50" height="8" rx="2" fill="${robe}" stroke="${ink}" stroke-width="1.700"/>${[50, 59, 68, 77, 86].map((x) => `<circle cx="${x}" cy="39" r="1.600" fill="${STOCK}"/>`).join("")}
      <path d="M117 122Q121 80 115 36" fill="none" stroke="#2F6B52" stroke-width="3"/><path d="M118 84q10-3 12-13q-11 1-12 13M118 66q-10-2-12-11q10 0 12 11" fill="#2F6B52"/>
      ${[0, 72, 144, 216, 288].map((a) => `<circle cx="115" cy="20" r="6" transform="rotate(${a} 115 27)" fill="${robe}" stroke="${ink}" stroke-width="1.200"/>`).join("")}<circle cx="115" cy="27" r="4" fill="${gold2}" stroke="${ink}" stroke-width="1.200"/>`;
  }
  return `${shoulders}${cape}
      <path d="M62 38H92Q102 56 97 86L80 92Q72 64 62 38Z" fill="${ink}"/>${strands(4, (i) => `M${70 + i * 6} 42Q${82 + i * 5} 62 ${80 + i * 4} 88`)}
      ${face}
      <path d="M50 41H78Q76 56 72 66L66 52Q58 46 49 50Z" fill="${ink}"/>${strands(2, (i) => `M${58 + i * 8} 43Q${68 + i * 4} 50 ${70 + i * 3} 58`)}
      ${collar}<path d="M52 98L67 118L84 98" fill="${STOCK}" stroke="${ink}" stroke-width="1.500"/>
      <path d="M38 40Q36 18 60 14Q92 10 101 36L98 42Z" fill="${robe}" stroke="${ink}" stroke-width="2"/><path d="M46 34Q48 22 64 20" fill="none" stroke="${gold2}" stroke-width="2"/>
      <path d="M36 37H100Q104 41 100 46H38Q32 42 36 37Z" fill="${gold}" stroke="${ink}" stroke-width="1.800"/>
      <path d="M84 36Q96 2 122 4Q116 24 90 38Z" fill="${STOCK}" stroke="${ink}" stroke-width="1.700"/><path d="M88 35Q100 14 118 7" stroke="${ink}" stroke-width="1.300" fill="none"/>
      <path d="M117 36V146" stroke="${gold}" stroke-width="4"/><path d="M117 36V146" stroke="${ink}" stroke-width="1" opacity=".5"/><path d="M117 28L125 46H109Z" fill="${steel}" stroke="${ink}" stroke-width="1.600"/><path d="M109 128l8-8l8 8M109 138l8-8l8 8" fill="none" stroke="${robe}" stroke-width="3"/>`;
};
const COURT_DEFS = [11, 12, 13].flatMap((r) => [false, true].map((red) => `<symbol id="court-${r}-${red ? "r" : "b"}" viewBox="0 0 134 290" overflow="hidden">
    <g clip-path="url(#court-half)">${half(r, red)}</g><g transform="rotate(180 67 145)"><g clip-path="url(#court-half)">${half(r, red)}</g></g>
    <g transform="rotate(24 67 145)"><rect x="-40" y="131" width="214" height="28" fill="${red ? "#B71C34" : "#1C5566"}" stroke="${INK}" stroke-width="2"/><path d="M-40 137H174M-40 153H174" stroke="#E9C987" stroke-width="3.200"/></g></symbol>`)).join("");

const court = (rank, suit) => {
  const red = suit === 1 || suit === 2;
  return `<rect x="62" y="27" width="126" height="296" rx="4" fill="${STOCK}" stroke="${INK}" stroke-width="2.600"/><rect x="66" y="31.500" width="118" height="287" rx="2" fill="#FBF3DF" stroke="#C7923E" stroke-width="1.800"/>
    <svg x="67.500" y="33" width="115" height="284" viewBox="0 0 134 290" preserveAspectRatio="none"><use href="#court-${rank}-${red ? "r" : "b"}"/></svg>
    <circle cx="125" cy="175" r="21" fill="${STOCK}" stroke="${INK}" stroke-width="2.200"/><circle cx="125" cy="175" r="17.500" fill="none" stroke="#C7923E" stroke-width="1.600"/>${suitPath(suit, 125, 175.500, 23, red ? RED : INK)}`;
};

/** One face as SVG. `layout` is big or mid. */
function faceSvg(card, layout = "big") {
  const L = LAYOUT[layout], r = rankOf(card), s = suitOf(card), ink = isRed(card) ? RED : INK, label = RANKS[r - 1];
  const wide = label === "10" ? L.ten : null;
  const index = `<text x="${wide ? (L.tenx ?? L.x - 7) : L.x}" y="${L.base}" font-size="${L.font}" fill="${ink}" class="ix${wide ? " ten" : ""}"${wide ? ` textLength="${wide}" lengthAdjust="spacingAndGlyphs"` : ""}>${label}</text>${suitPath(s, L.sx, L.sy, L.suit, ink)}`;
  let body;
  if (r === 1) body = suitPath(s, 125, 175, s === 0 ? 124 : 108, ink);
  else if (r > 10) body = court(r, s);
  else {
    const cx = 125, top = 350 * L.top, bot = 350 - top;
    // Nine and ten run four pips down each side: a size smaller, so none touch.
    const size = r === 10 ? L.pip - 7 : r === 9 ? L.pip - 4 : L.pip, col = r === 10 ? L.col - 1 : L.col;
    body = PIPS[r].map(([c, h]) => suitPath(s, cx + c * col, top + h * (bot - top), size, ink, h > 0.5)).join("");
  }
  // On the small cards a court's panel moves clear of the larger number.
  // Large print: the court's panel is notched round the corner index, as on a real pack, so nothing runs under it.
  if (r > 10 && layout === "xl") {
    const notch = `<path d="M55 20H88V160Q88 172 76 172H55Z" fill="${STOCK}"/><path d="M62 172H76Q88 172 88 160V27" fill="none" stroke="${INK}" stroke-width="2.600"/><path d="M62 176H78Q92 176 92 162V31.500" fill="none" stroke="#C7923E" stroke-width="1.800"/>`;
    body += `${notch}<g transform="rotate(180 125 175)">${notch}</g>`;
  }
  const inner = r > 10 && layout === "big" ? `<g transform="translate(125 175) scale(.98 .98) translate(-125 -175)">${body}</g>` : body;
  return `<svg class="art" viewBox="0 0 250 350" aria-hidden="true">${inner}${index}<g transform="rotate(180 125 175)">${index}</g></svg>`;
}

/* The back, redrawn from Codex's: a navy lattice in a double pale border, a long diamond, a ticked medallion, the lightning mark. */
const BOLT = "M17-50L-22 8H-3L-17 50L25-9H5Z";
const BACK = `<svg class="art" viewBox="0 0 250 350" aria-hidden="true"><use href="#card-back"/></svg>`;
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <clipPath id="court-half"><rect x="0" y="0" width="134" height="145.500"/></clipPath>${COURT_DEFS}
  <linearGradient id="bk" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#1B4366"/><stop offset=".5" stop-color="#133350"/><stop offset="1" stop-color="#0D263D"/></linearGradient>
  <pattern id="bk-l" x="125" y="175" width="22" height="32" patternUnits="userSpaceOnUse"><path d="M0 0L11 16L0 32M22 0L11 16L22 32" fill="none" stroke="#7FA9BE" stroke-width="1.700" opacity=".62"/><path d="M7 15L11 9.500L15 15" fill="none" stroke="#7FA9BE" stroke-width="1.500" opacity=".42"/></pattern>
  <symbol id="card-back" viewBox="0 0 250 350"><rect x="11" y="11" width="228" height="328" rx="13" fill="url(#bk)"/><rect x="24" y="24" width="202" height="302" rx="5" fill="url(#bk-l)"/>
    <rect x="17" y="17" width="216" height="316" rx="9" fill="none" stroke="#A9CFDB" stroke-width="2"/><rect x="23" y="23" width="204" height="304" rx="5.500" fill="none" stroke="#A9CFDB" stroke-width="3.200"/>
    <path d="M125 59L196 175L125 291L54 175Z" fill="#12304B" stroke="#A9CFDB" stroke-width="3.200" stroke-linejoin="round"/><path d="M125 74L187 175L125 276L63 175Z" fill="none" stroke="#A9CFDB" stroke-width="2.200" stroke-linejoin="round"/>
    <circle cx="125" cy="91" r="5.500" fill="#BFE3E2"/><circle cx="125" cy="259" r="5.500" fill="#BFE3E2"/>
    <circle cx="125" cy="175" r="78" fill="#12304B" stroke="#A9CFDB" stroke-width="3.200"/><circle cx="125" cy="175" r="68.500" fill="none" stroke="#A9CFDB" stroke-width="10" stroke-dasharray="3.200 5.768" opacity=".85"/><circle cx="125" cy="175" r="60" fill="#102B45" stroke="#A9CFDB" stroke-width="3"/>
    <path d="M93 150H124M126 201H156" stroke="#BFE3E2" stroke-width="3.200" stroke-linecap="round" opacity=".7"/><path transform="translate(125 175) scale(.9)" d="${BOLT}" fill="#FFF7E2"/></symbol></defs></svg>`;
const suitMark = (s) => `<svg viewBox="-50 -50 100 100"><path d="${SUIT[s]}"/></svg>`;
