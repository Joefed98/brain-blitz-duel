/* Phones for the gallery: an iframe of a screen, or today's screenshot, at the exact phone size. */
(function () {
  const SIZES = [[375, 667], [390, 844]];
  window.phones = (rowId, items) => {
    const row = document.getElementById(rowId);
    for (const it of items) {
      const [w, h] = it.size || SIZES[0];
      const f = document.createElement("figure");
      const ph = document.createElement("div"); ph.className = "phone";
      let el;
      if (it.img) { el = document.createElement("img"); el.src = it.img; el.alt = it.label; }
      else { el = document.createElement("iframe"); el.src = it.src; el.title = it.label; el.loading = "eager"; }
      el.width = w; el.height = h; el.style.width = w + "px"; el.style.height = h + "px";
      ph.appendChild(el); f.appendChild(ph);
      const c = document.createElement("figcaption"); c.innerHTML = `<b>${it.label}</b>, ${w} × ${h}${it.note ? `. ${it.note}` : ""}`;
      f.appendChild(c); row.appendChild(f);
    }
  };
  window.SIZES = SIZES;
})();
