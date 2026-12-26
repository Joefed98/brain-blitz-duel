/* What each score box says and where: score first, then the parts, one line about the round, one button. */
globalThis.BOX = {
  bolt: { top: 240, w: 228, big: 82, col: "#ffe08a", line: s => `${s.total} robots, ${s.rooms.length} blasts`, img: 1 },
  bringdown: { top: 222, w: 226, big: 82, col: "#ffd0a0", line: s => `${s.total} towers, five charges`, img: 1 },
  fragile: { top: 262, w: 232, big: 82, col: "#ffe6b0", line: s => `${s.banked} of ${s.total} globes home`, img: 1 },
  nochute: { top: 306, w: 224, big: 74, col: "#9af2ff", line: s => `Opened at ${Math.round(s.alt)} m`, img: 1 },
  echo: { top: 252, w: 230, big: 70, col: "#ffd9a0", line: s => `Beaten with ${s.go + 1} of you`, img: 1 },
  stampede: { top: 226, w: 226, big: 84, col: "#bff2ff", line: s => `${s.n} made it over`, img: 1 },
};
globalThis.drawBox = async (x, i, g) => {
  const b = BOX[g], s = i.s, ui = i.ui, cv = i.cv; const c = A.cv(780, 1584); const y = c.getContext("2d"); y.filter = "blur(7px) brightness(.42) saturate(1.1)"; y.drawImage(cv, 0, 0); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(c, 0, 0); x.restore(); x.setTransform(2, 0, 0, 2, 0, 0);
  if (b.img) { const im = await A.img(`/tmp/plates/boxes-${g}.png`); x.save(); x.shadowColor = "rgba(0,0,0,.8)"; x.shadowBlur = 60; x.shadowOffsetY = 26; x.drawImage(im, 0, 0, 390, 792); x.restore(); const o = A.cv(780, 1584), z = o.getContext("2d"); z.filter = "brightness(.8) contrast(2.4) blur(12px)"; z.drawImage(im, 0, 0, 780, 1584); A.add(x, () => { x.globalAlpha = .45; x.drawImage(o, 0, 0, 390, 792); }); }
  const parts = i.parts, tot = i.total, C = b.col, row = ([l, got, max]) => `<div style="display:flex;justify-content:space-between;align-items:baseline;height:25px;font-size:15px;font-weight:600"><span>${l}</span><span class=n style="font-size:18px;font-weight:750;color:${C}">${got}<small style="font-size:12px;font-weight:600;color:#a9b3cf"> of ${max}</small></span></div>`;
  const btn = `<div style="margin:12px auto 0;width:172px;height:44px;border-radius:12px;background:linear-gradient(#f0d596,#d9b365);color:#14100a;font-size:16px;font-weight:800;display:flex;align-items:center;justify-content:center">Continue</div>`, line = `<div style="font-size:14px;font-weight:650;text-align:center;margin-top:9px;color:#eef2ff">${b.line(s)}</div>`;
  const big = `<div class=n style="font-size:${b.big}px;text-align:center;color:${C};text-shadow:${b.cut ? `0 0 26px ${C}cc,0 0 4px #fff` : `0 0 24px ${C}88`}">${tot}</div>`;
  ui.innerHTML = `<div style="position:absolute;left:${195 - b.w / 2}px;width:${b.w}px;top:${b.top}px">${big}<div style="height:12px"></div>${parts.map(row).join("")}${line}${btn}</div>`;
};
