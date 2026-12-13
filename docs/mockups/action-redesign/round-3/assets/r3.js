/* Round 3's frame and picture sheets. AR.r3phone wraps AR.phone with today's header: the name and
   "Arcade · Round n of N" with the category dot, the timer ring centred (the five timer colours, no numbers),
   the score on the right; the arena carries the thin category edge. AR.r3sheet lays out today and round 3. */
(function () {
  "use strict";
  const AR = window.AR;
  const C = 2 * Math.PI * 21;
  const TIMER = ["--jz-timer-1", "--jz-timer-2", "--jz-timer-3", "--jz-timer-4", "--jz-timer-5"];
  AR.r3phone = function (mount, spec) {
    const draw = spec.draw;
    let ring = null;
    const p = AR.phone(mount, Object.assign({}, spec, {
      setup(p) {
        p.el.classList.add("r3");
        const gf = p.el.querySelector(".gf");
        gf.innerHTML = `<div class="gf-l"><div class="gf-name">${spec.game}</div><div class="gf-sub"><span class="gf-dot"></span>Arcade · ${spec.sub || "Round 3 of 6"}</div></div>` +
          `<svg class="gf-ring" viewBox="0 0 48 48" role="img" aria-label="Time left"><circle class="trk" cx="24" cy="24" r="21"/><circle class="run" cx="24" cy="24" r="21" stroke-dasharray="${C}"/></svg>` +
          `<div class="gf-r"><div class="gf-score"><small>${spec.scoreLabel || "Score"}</small><b data-score>${spec.score == null ? 0 : spec.score}</b></div>` +
          `<div class="gf-menu" aria-label="Menu"><i></i><i></i><i></i></div></div>`;
        ring = gf.querySelector(".run");
        const edge = document.createElement("div");
        edge.className = "r3-edge"; edge.style.top = "60px";
        p.el.appendChild(edge);
        if (spec.setup) spec.setup(p);
      },
      draw(p, t) {
        draw(p, t);
        const k = AR.clamp(spec.timeLeft ? spec.timeLeft(t) : 0.6, 0, 1);
        const secs = k * (spec.roundS || 60);
        const col = secs <= 10 ? 4 : k > 0.75 ? 0 : k > 0.5 ? 1 : k > 0.25 ? 2 : 3;
        ring.style.strokeDashoffset = String(C * (1 - k));
        ring.style.stroke = `var(${TIMER[col]})`;
      },
    }));
    p.scoreEl = p.el.querySelector("[data-score]");
    return p;
  };
  /* A sheet: today's picture (a full capture, or a header plus an arena render) then the round-3 phones. */
  AR.r3sheet = function (mountId, o) {
    const mount = document.getElementById(mountId);
    const s = document.createElement("div");
    s.className = "sheet"; s.id = o.id;
    const tw = 390, th = 844;
    let today;
    if (o.arena) {
      today = `<div class="today3" style="width:${tw}px;height:${th}px"><div class="tgf"><div><div class="n">${o.name}</div><div class="s"><i></i>Arcade, Practice</div></div>` +
        `<svg class="gf-ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" stroke="#E5484D" stroke-width="5" fill="none"/></svg><div class="b">Best<br>–</div></div>` +
        `<div class="arena" style="top:60px"><img src="${o.arena}" alt="${o.name} today"></div></div>`;
    } else {
      today = `<div class="today3" style="width:${tw}px;height:${th}px"><img src="${o.today}" alt="${o.name} today"></div>`;
    }
    s.innerHTML = `<div class="dev"><div class="dev-label"><b>Today</b>${o.todayNote || "390 × 844"}</div>${today}</div>`;
    mount.appendChild(s);
    return s;
  };
})();
