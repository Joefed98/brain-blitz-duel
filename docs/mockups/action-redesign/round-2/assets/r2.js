/* Round 2's layout: for each phone size a row holding today's capture (scaled to the phone's height) and the
   upgraded phone beside it. AR.r2mount(w) answers the row a phone of width w goes in. */
(function () {
  "use strict";
  const AR = window.AR;
  const rows = {};
  AR.r2pairs = function (mountId, todaySrc, gameName, sizes) {
    const mount = document.getElementById(mountId);
    mount.classList.add("pairs");
    for (const [w, h] of sizes || [[375, 667], [390, 844]]) {
      const row = document.createElement("div");
      row.className = "pair";
      const tw = Math.round((h * 360) / 779);
      row.innerHTML = `<div class="dev"><div class="dev-label"><b>Today</b><span class="was">capture at ${h} px high</span></div>` +
        `<div class="today" style="height:${h}px;width:${tw}px"><img src="${todaySrc}" alt="${gameName} today" width="${tw}" height="${h}"></div></div>`;
      mount.appendChild(row);
      rows[mountId + ":" + w] = row;
    }
  };
  AR.r2mount = function (mountId, w) { return rows[mountId + ":" + w]; };
})();
