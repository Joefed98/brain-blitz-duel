// title: Logic galleries round 3: today beside the upgrade
// body: pic
// pair.html?g=<game>&s=<easy|normal|expert|win|loss>&w=<375|390>&h=<667|844>: today (a frame from the Dec 2026 audit,
// PR 704) at one phone size beside the round-3 upgrade at the same size. Win and loss pair with today's Normal.
const NAMES = { shikaku: "Shikaku", flood: "Colour Flood", mosaic: "Mosaic", lamplighter: "Lamplighter", tents: "Tents and Trees", islandlink: "Island Link", loopline: "Loopline", regions: "Regions", trail: "Trail", polypotions: "Polypotions", safecracker: "Safe Cracker", minefield: "Minefield", hanoi: "Hanoi", boxsix: "Box Six" };
const STATE_NAMES = { easy: "Easy", normal: "Normal", expert: "Expert", win: "Win", loss: "Loss" };
function phoneToday(g, lv, w, hh, scale = 1) {
  return h("div", { class: "ph", style: { width: w * scale + "px", height: hh * scale + "px" } },
    h("img", { src: `assets/today/${g}-${lv}-${w === 375 ? 375 : 390}.jpg`, alt: `Today's ${NAMES[g]}, ${lv}` }));
}
function phoneNew(g, st, w, hh, scale = 1) {
  const f = h("iframe", { src: `${g}.html?s=${st}`, width: w, height: hh, style: { transform: `scale(${scale})` } });
  return [h("div", { class: "ph", style: { width: w * scale + "px", height: hh * scale + "px" } }, f), f];
}
function whenReady(frames) {
  window.__mock = { ready: false, setT() {} };
  const imgs = [...document.images];
  Promise.all([
    ...imgs.map((i) => new Promise((r) => (i.complete ? r() : (i.onload = i.onerror = r)))),
    ...frames.map((f) => new Promise((r) => {
      const poll = () => (f.contentWindow && f.contentWindow.__mock && f.contentWindow.__mock.ready ? r() : setTimeout(poll, 50));
      poll();
    })),
  ]).then(() => setTimeout(() => (window.__mock.ready = true), 120));
}
(() => {
  const g = Q.get("g"), st = Q.get("s") || "normal", w = +Q.get("w") || 390, hh = +Q.get("h") || 844;
  const end = st === "win" || st === "loss";
  const lv = end ? "normal" : st;
  const [box, f] = phoneNew(g, st, w, hh);
  document.getElementById("app").replaceWith(h("div", { class: "pr" },
    h("div", { class: "side" }, h("div", { class: "tag" }, `Today · ${STATE_NAMES[lv]}${end ? " (no finish today)" : ""}`), phoneToday(g, lv, w, hh)),
    h("div", { class: "side" }, h("div", { class: "tag", html: `<b>Round 3</b> · ${STATE_NAMES[st]}` }), box),
  ));
  whenReady([f]);
})();
