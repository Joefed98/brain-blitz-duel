// title: Number galleries: today beside the proposal
// body: cmp
// compare.html?g=<game>: today's Normal frame from the Dec 2026 audit (PR 704) beside the proposal's Normal frame.
const GAMES = {
  exact: { name: "Exact", note: "Brass tiles round a lit target; the chain of steps fills in as you build it, with par marked." },
  ballpark: { name: "Ballpark", note: "A tall vertical ruler in place of the short line; a gap bar after every place." },
  pyramid: { name: "Integer Pyramid", note: "Stone blocks centred between header and tray; a gold seam on every right sum." },
  counterweight: { name: "Counterweight", note: "A beam that tilts on chains; two force bars meet when it balances; no pill over play." },
  kakuro: { name: "Kakuro", note: "Tap a clue for its digit sets; notes in a clear 3 × 3 at 11 px or more." },
  checkout: { name: "Checkout", note: "Tap the lit board itself; the ring you must finish on glows." },
};
(() => {
  const g = Q.get("g") || "exact";
  const G = GAMES[g];
  window.__mock = { ready: false, setT() {} };
  const app = document.getElementById("app");
  const frameBox = h("div", { class: "cmp-box" });
  app.append(
    h("div", { class: "cmp-wrap" },
      h("div", { class: "cmp-h" }, h("i"), G.name, ": today and proposed"),
      h("div", { class: "cmp-cols" },
        h("div", { class: "cmp-col" }, h("h3", {}, "Today (audit, Normal)"), h("div", { class: "cmp-box" }, h("img", { src: `assets/today/${g}-normal.png`, alt: "" }))),
        h("div", { class: "cmp-col" }, h("h3", { class: "new" }, "Proposed (Normal)"), frameBox),
      ),
      h("div", { class: "cmp-notes" }, G.note),
    ),
  );
  const r = frameBox.getBoundingClientRect();
  // the proposal is drawn at a real phone size and scaled into the box
  const pw = 390, ph = 844;
  const k = Math.min(r.width / pw, r.height / ph);
  const f = h("iframe", { src: `${g}.html?s=normal`, width: pw, height: ph, style: { transform: `scale(${k})`, left: `${(r.width - pw * k) / 2}px`, top: `${(r.height - ph * k) / 2}px` } });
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
