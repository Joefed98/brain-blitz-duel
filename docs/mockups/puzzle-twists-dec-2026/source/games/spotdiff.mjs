// Double Take · linked differences: the same change made to two copies of the same object
// (both lanterns turn blue, both boat flags gone). Tap one, then its partner next.
// The scene is a flat stand-in for today's painted "Harbour at dusk"; the ring colours are
// doubleTakePaintedStage.tsx's gold #F2C75C and red #FF4D5E.
import { btn, T } from "../kit.mjs";

const GOLD = "#F2C75C", RED = "#FF4D5E";
// differences: id, kind, spots in world units (400 × 230)
const DIFFS = {
  sail: { spots: [[150, 112]], label: "Big sail" },
  stripe: { spots: [[352, 62]], label: "Lighthouse stripe" },
  cloud: { spots: [[250, 40]], label: "Cloud" },
  window: { spots: [[58, 150]], label: "Hut window" },
  lanterns: { spots: [[92, 168], [196, 168]], pair: true, label: "Both lanterns" },
  flags: { spots: [[150, 70], [284, 100]], pair: true, label: "Both flags" },
};

function scene(changed) {
  const c = (k) => changed && true;
  let s = `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2350"/><stop offset=".7" stop-color="#c76b6b"/><stop offset="1" stop-color="#f29a6b"/></linearGradient></defs>`;
  s += `<rect width="400" height="230" fill="url(#sky)"/><circle cx="210" cy="120" r="26" fill="#ffc27a" opacity=".85"/>`;
  s += `<ellipse cx="80" cy="44" rx="36" ry="11" fill="#f6c7b8" opacity=".75"/>`;
  if (changed) s += `<ellipse cx="250" cy="40" rx="30" ry="9" fill="#f6c7b8" opacity=".75"/>`;
  s += `<rect y="128" width="400" height="102" fill="#1d4e6e"/><path d="M0 140h400M0 156h400M0 176h400" stroke="#3f7ea3" stroke-width="2" stroke-dasharray="18 14" opacity=".7"/>`;
  // lighthouse
  s += `<path d="M338 130l6-86h16l6 86z" fill="#f4efe6"/>${[0, 1, 2].map((i) => (changed && i === 0 ? "" : `<path d="M${341 - i * 1.2} ${58 + i * 24}h${22 + i * 2.4}v10h-${22 + i * 2.4}z" fill="#d3343f"/>`)).join("")}<rect x="342" y="34" width="20" height="12" fill="#ffd45c"/><path d="M338 34h28l-14-10z" fill="#3a3f4b"/>`;
  // pier and hut
  s += `<rect x="20" y="160" width="210" height="10" fill="#6b3f1f"/>${[30, 70, 110, 150, 190, 220].map((x) => `<rect x="${x}" y="168" width="6" height="40" fill="#4a2a12"/>`).join("")}`;
  s += `<rect x="30" y="126" width="56" height="34" fill="#8a5a2b"/><path d="M24 128l34-22 34 22z" fill="#5c3a1a"/>${changed ? "" : `<rect x="50" y="138" width="16" height="13" fill="#ffd45c"/>`}<rect x="36" y="140" width="9" height="20" fill="#3a2410"/>`;
  // lanterns (posts on the pier)
  for (const x of [92, 196]) s += `<rect x="${x - 1.5}" y="150" width="3" height="12" fill="#2a1a0a"/><rect x="${x - 6}" y="138" width="12" height="13" rx="2" fill="${changed ? "#4F8BFF" : "#ffd45c"}" stroke="#2a1a0a" stroke-width="1.5"/>`;
  // boats
  s += `<path d="M110 128h84l-10 16h-64z" fill="#7c4a1c"/><rect x="149" y="66" width="3" height="62" fill="#3a2410"/><path d="M152 70v52h36z" fill="${changed ? "#d3343f" : "#f4efe6"}"/><path d="M149 76v46h-28z" fill="#e8dcc6"/>${changed ? "" : `<path d="M152 66l14 4-14 4z" fill="#E2A04A"/>`}`;
  s += `<path d="M250 138h62l-8 12h-46z" fill="#5c3a1a"/><rect x="282" y="96" width="2.5" height="42" fill="#3a2410"/><path d="M284.5 100v34h22z" fill="#f4efe6"/>${changed ? "" : `<path d="M284.5 96l12 4-12 4z" fill="#E2A04A"/>`}`;
  // gulls
  for (const [x, y] of [[60, 80], [120, 60], [300, 70]]) s += `<path d="M${x - 8} ${y}q4-5 8 0q4-5 8 0" fill="none" stroke="#1b1d22" stroke-width="2"/>`;
  return s;
}
/** marks: {id: "found"|"half"|"broken"|"missed"}; first: which spot index of a pair is half-found */
function panel(changed, marks, W) {
  let s = `<svg viewBox="0 0 400 230" data-maxw="${W}" style="display:block;border-radius:10px">${scene(changed)}`;
  for (const [id, st] of Object.entries(marks)) {
    const d = DIFFS[id];
    const spots = st === "half" || st === "broken" ? [d.spots[0]] : d.spots;
    const col = st === "missed" ? "#ffffff" : st === "broken" ? RED : GOLD;
    for (const [x, y] of spots) s += `<circle cx="${x}" cy="${y}" r="16" fill="none" stroke="${col}" stroke-width="3.5" ${st === "half" || st === "broken" || st === "missed" ? 'stroke-dasharray="6 4"' : ""}/>`;
    if (d.pair && st === "found") s += `<line x1="${d.spots[0][0]}" y1="${d.spots[0][1]}" x2="${d.spots[1][0]}" y2="${d.spots[1][1]}" stroke="${GOLD}" stroke-width="2" stroke-dasharray="3 5"/>`;
    if (st === "half") s += `<rect x="${spots[0][0] + 12}" y="${spots[0][1] - 32}" width="56" height="22" rx="5" fill="${T.bg}" stroke="${GOLD}"/><text x="${spots[0][0] + 40}" y="${spots[0][1] - 16}" text-anchor="middle" font-size="15" font-weight="800" fill="${GOLD}">1 of 2</text>`;
  }
  return s + "</svg>";
}
function boards(marks) {
  return (W, H) => `<div style="display:flex;flex-direction:column;gap:8px;line-height:0">${panel(false, {}, W)}${panel(true, marks, W)}</div>`;
}
const found = (marks) => Object.values(marks).filter((v) => v === "found").length;
const pairPips = (marks) => `<div class="chips">${Object.entries(DIFFS).map(([id, d]) => { const st = marks[id]; return `<div class="chip ${st === "found" ? "done" : st === "half" ? "act" : st === "broken" ? "dead" : ""}" style="font-size:14px">${d.pair ? "◎◎" : "◎"}<i>${d.pair ? "pair" : "single"}</i></div>`; }).join("")}</div>`;
const CTL = btn("Next picture ›");
const motif = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 28 28"><rect x="2" y="6" width="11" height="16" rx="2" fill="none" stroke="${T.cat.attention}" stroke-width="2.2"/><rect x="15" y="6" width="11" height="16" rx="2" fill="none" stroke="${T.cat.attention}" stroke-width="2.2"/><circle cx="20.5" cy="14" r="2.6" fill="${T.cat.attention}"/></svg>`;

// The board slot holds both panels; the kit's FIT sizes one SVG, so these frames size by width.
const frame = (o) => ({ ...o, board: o.board });
const M1 = { sail: "found", lanterns: "half" };
const M2 = { sail: "found", lanterns: "found", stripe: "found" };
const M3 = { sail: "found", lanterns: "broken", cloud: "found" };
const MW = { sail: "found", lanterns: "found", stripe: "found", cloud: "found", window: "found", flags: "found" };
const ML = { sail: "found", stripe: "found", cloud: "found", window: "found", lanterns: "missed", flags: "missed" };
export default {
  id: "spotdiff", name: "Double Take", category: "attention", clock: 60, motif, best: 170,
  twist: "Linked differences",
  goal: "Find six differences; a pair is two taps in a row",
  frames: [
    frame({
      id: "twist", title: "The twist: some differences are linked: the same change made to two copies of the same thing (both lanterns turned blue). Tap one, and your next tap must be its partner.",
      secondsLeft: 47, status: "Picture 1 of 2",
      figure: { value: "1", of: "6", label: "Found · 2 pairs, 4 singles", sub: "Half a pair: now tap the other lantern" },
      above: pairPips(M1), board: boards(M1), controls: CTL,
    }),
    frame({
      id: "great", title: "Great move: spot both lanterns before tapping, then tap them one after the other. The pair joins with a gold thread.",
      secondsLeft: 38, status: "Picture 1 of 2", race: { me: 0.25, rivals: [0.17, 0.33, 0.08] }, score: { label: "You", value: "3/12" },
      figure: { value: "3", of: "6", label: "Found", sub: "Pair joined: lanterns" },
      above: pairPips(M2), board: boards(M2), controls: CTL,
    }),
    frame({
      id: "average", title: "Average move: tap one lantern, then the new cloud. The cloud is a real difference and counts, but the pair breaks: the lantern half drops and costs a miss.",
      secondsLeft: 40, status: "Picture 1 of 2",
      figure: { value: "2", of: "6", label: "Found · 1 miss", sub: "The lantern pair starts again" },
      above: pairPips(M3), board: boards(M3), toast: { text: "Pair broken: one miss", tone: "bad" }, controls: CTL,
    }),
    frame({
      id: "win", title: "Win: all six, both pairs joined, no miss. The scene comes alive as today, and the edge lights gold.",
      secondsLeft: 21, status: "Picture 2 of 2", finish: "win", score: { label: "Best", value: 192 },
      figure: { value: "12", of: "12", label: "Found in both pictures", sub: "No miss: full clean bonus" },
      above: pairPips(MW), board: boards(MW), controls: btn("Done", { gold: true }),
    }),
    frame({
      id: "loss", title: "Loss: four singles found, both pairs left; the dashed white rings show where they were.",
      secondsLeft: 0, status: "Picture 1 of 2", finish: "loss",
      figure: { value: "4", of: "12", label: "Time up", sub: "Both pairs missed" },
      above: pairPips(ML), board: boards(ML), controls: CTL,
    }),
    {
      id: "reveal", title: "Answer reveal (#745 B): the changed picture with every difference ringed and each pair threaded.",
      reveal: {
        score: 192, tier: "Clean taps", detail: "150 + 22 speed + 20 clean taps", third: "Original",
        summary: ["12 of 12 found", "0 misses", "4 pairs joined"],
        board: (W) => panel(true, MW, W),
        legend: ["Gold thread · a linked pair", "Ring · one difference"],
      },
    },
  ],
};
