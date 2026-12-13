// title: Logic galleries: today beside the proposal
// body: cmp
// compare.html?g=<game>: today's Normal frame from the Dec 2026 audit (PR 704) beside the proposal's Normal frame.
const GAMES = {
  shikaku: { name: "Shikaku", note: "Cards on a felt table; each rectangle is laid as a card. The board sits in the middle of the space." },
  flood: { name: "Colour Flood", note: "Liquid paint; cells 34 px or more, the board taller rather than the cells smaller." },
  mosaic: { name: "Mosaic", note: "The board grows instead of the cells shrinking; a clear cross; the picture fills in colour on a win." },
  lamplighter: { name: "Lamplighter", note: "Three states you can't mix up: dark stone walls, pale unlit floor, crisp lit floor." },
  tents: { name: "Tents and Trees", note: "A campsite: canvas tents, pines, a mown grass mark, wooden signposts." },
  islandlink: { name: "Island Link", note: "Sea, sand islands and wooden bridges; each island's count goes down as you build." },
  loopline: { name: "Loopline", note: "A neon wire on a dark board; the board grows with the level." },
  regions: { name: "Regions", note: "Every region size appears as a starting number at least once; the pad holds only the sizes used." },
  trail: { name: "Trail", note: "A glowing path from 1 to 36, numbered stepping stones." },
  polypotions: { name: "Polypotions", note: "Glass flasks with liquid, meniscus and highlights." },
  safecracker: { name: "Safe Cracker", note: "A 3D vault door; the dials always fit the screen." },
  minefield: { name: "Minefield", note: "The board fills the old empty strip; a big Reveal / Flag toggle." },
  hanoi: { name: "Hanoi", note: "Scattered starting discs and a gold target post; the board centred and taller." },
  boxsix: { name: "Box Six", note: "Today's sudoku beside a Killer Sudoku version on the same space rules." },
};
(() => {
  const g = Q.get("g") || "shikaku";
  const pg = Q.get("p") || g;
  const G = GAMES[g];
  window.__mock = { ready: false, setT() {} };
  const app = document.getElementById("app");
  const frameBox = h("div", { class: "cmp-box" });
  app.append(
    h("div", { class: "cmp-wrap" },
      h("div", { class: "cmp-h" }, h("i"), G.name, ": today and proposed"),
      h("div", { class: "cmp-cols" },
        h("div", { class: "cmp-col" }, h("h3", {}, "Today (audit, Normal)"), h("div", { class: "cmp-box" }, h("img", { src: `assets/today/${g}-normal.jpg`, alt: "" }))),
        h("div", { class: "cmp-col" }, h("h3", { class: "new" }, "Proposed (Normal)"), frameBox),
      ),
      h("div", { class: "cmp-notes", "data-fit": "11" }, G.note),
    ),
  );
  const r = frameBox.getBoundingClientRect();
  const pw = 390, ph = 844;
  const k = Math.min(r.width / pw, r.height / ph);
  const f = h("iframe", { src: `${pg}.html?s=normal`, width: pw, height: ph, style: { transform: `scale(${k})`, left: `${(r.width - pw * k) / 2}px`, top: `${(r.height - ph * k) / 2}px` } });
  frameBox.append(f);
  const img = app.querySelector("img");
  Promise.all([
    new Promise((res) => (img.complete ? res() : (img.onload = res))),
    new Promise((res) => (f.onload = res)),
  ]).then(() => {
    const poll = () => (f.contentWindow.__mock && f.contentWindow.__mock.ready ? (window.__mock.ready = true) : setTimeout(poll, 50));
    poll();
  });
})();
