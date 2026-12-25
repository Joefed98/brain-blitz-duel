/* Clips play while on screen, rest a second on the last frame, then start again together. Nothing here is app code. */
(() => {
  const REST = 1100, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fmt = (s) => s.toFixed(1) + " s";
  const setup = (box) => {
    const v = box.querySelector("video"), bar = box.querySelector("input"), out = box.querySelector("output"); let held = still, timer = 0;
    const show = () => { if (bar && v.duration) { bar.max = v.duration; bar.value = v.currentTime; } if (out && v.duration) out.textContent = fmt(v.currentTime) + " of " + fmt(v.duration); };
    const play = () => { if (!held && box.dataset.seen === "1") v.play().catch(() => {}); };
    v.addEventListener("timeupdate", show); v.addEventListener("loadedmetadata", show);
    v.addEventListener("ended", () => { show(); clearTimeout(timer); timer = setTimeout(() => { if (box.dataset.seen === "1" && !held && !v.hasAttribute("data-once")) { v.currentTime = 0; play(); } }, REST); });
    v.addEventListener("click", () => { if (v.paused) { held = false; if (v.ended) v.currentTime = 0; play(); } else { held = true; v.pause(); } });
    bar?.addEventListener("input", () => { held = true; v.pause(); v.currentTime = Number(bar.value); show(); });
    new IntersectionObserver(([e]) => { box.dataset.seen = e.isIntersecting ? "1" : "0"; if (e.isIntersecting) { if (!v.src && v.dataset.src) v.src = v.dataset.src; play(); } else v.pause(); }, { threshold: 0.2 }).observe(box);
    box.restart = () => { held = false; clearTimeout(timer); v.currentTime = 0; play(); };
    box.load = (src) => { const none = box.querySelector(".none"); if (none) none.style.display = src ? "none" : "grid"; v.style.visibility = src ? "visible" : "hidden"; if (!src) return v.pause(); clearTimeout(timer); v.dataset.src = src; v.src = src; held = still; play(); };
  };
  document.querySelectorAll("[data-clip]").forEach(setup);
  document.querySelectorAll(".modes").forEach((m) => m.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return; const boxes = [...(m.closest("section") || document).querySelectorAll(".dirs [data-clip]")];
    if (b.dataset.mode === "again") return boxes.forEach((x) => x.restart());
    m.querySelectorAll("[data-mode]:not([data-mode=again])").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    boxes.forEach((x) => x.load(JSON.parse(x.dataset.clips)[b.dataset.mode] || ""));
  }));
  const mv = document.querySelector(".match video"); if (mv) {
    const lists = [...document.querySelectorAll(".beats")]; let list = lists[0];
    mv.addEventListener("timeupdate", () => { let on = null; list.querySelectorAll("button").forEach((b) => { if (Number(b.dataset.t) <= mv.currentTime + 0.05) on = b; b.removeAttribute("aria-current"); }); on?.setAttribute("aria-current", "true"); });
    lists.forEach((l) => l.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { mv.currentTime = Number(b.dataset.t); mv.play().catch(() => {}); } }));
    document.querySelectorAll("[data-film]").forEach((b) => b.addEventListener("click", () => { document.querySelectorAll("[data-film]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); lists.forEach((l) => { l.hidden = l.dataset.for !== b.dataset.film; if (!l.hidden) list = l; }); mv.closest("[data-clip]").load(b.dataset.src); }));
  }
})();
