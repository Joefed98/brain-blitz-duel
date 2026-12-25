// Shared drawing kit for the puzzle-twist gallery (docs only, never imported by the app).
// Every frame is one phone screen: the signed header (#739 option B: Hybrid A, red digits in
// the last ten seconds), the goal line, the puzzle frame's one big figure, the board centred
// on the category gradient, the controls, and the finish on the board's edge (gold for a win,
// red for a loss). The answer reveal is #745 option B (the score strip at the top).
// Colours are copied from src/design/tokens.css and the games' redesign CSS (named in each
// game file); they live here only because these are pictures, not app code.

export const T = {
  bg: "#06080F", raised: "#0B0F1C", surface: "#101A33", surface2: "#1C2A52", surface3: "#26376B",
  line: "#1E2640", text: "#EEF2FF", text2: "#B5C6DD", text3: "#8F9BBF", gold: "#E2C07A",
  goldMetal: "linear-gradient(165deg,#FBEDC4 0%,#E6C67E 34%,#D2AC5E 68%,#EED79C 100%)", goldLedge: "#A8843E",
  onGold: "#06080F", cyan: "#22E4FF", red: "#FF3B5C", win: "#16C35B", loss: "#E5243F",
  timer: ["#2FBF71", "#8BD86A", "#F2D04B", "#F28C38", "#E5484D"],
  cat: { number: "#3DDC84", pattern: "#B26BFF", logic: "#2ED3B7", attention: "#FF6BD6" },
};

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The 46 px whole-round ring with the game's 28 px motif, or red digits in the last 10 s. */
function ring(game, f) {
  const left = f.secondsLeft ?? 70;
  const total = game.clock;
  const frac = Math.max(0, left / total);
  const q = left <= 10 ? 4 : Math.min(3, Math.floor((1 - (left - 10) / (total - 10)) * 4));
  const col = T.timer[q];
  const r = 20, c = 2 * Math.PI * r;
  const inner = left <= 10
    ? `<text x="23" y="31.5" text-anchor="middle" font-size="24" font-weight="900" fill="${T.timer[4]}" style="font-variant-numeric:tabular-nums">${Math.ceil(left)}</text>`
    : `<g transform="translate(9 9)">${game.motif(28)}</g>`;
  return `<svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
    <circle cx="23" cy="23" r="${r}" fill="${T.bg}" stroke="${left <= 10 ? "#3a1518" : T.surface2}" stroke-width="4"/>
    <circle cx="23" cy="23" r="${r}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round"
      stroke-dasharray="${(c * frac).toFixed(2)} ${c.toFixed(2)}" transform="rotate(-90 23 23)"/>
    ${inner}</svg>`;
}

function race(f) {
  if (!f.race) return "";
  // Hybrid A's race strip: 22 px row, 12 px rivals, 16 px gold-ringed player, finish flag.
  const dots = f.race.rivals.map((p, i) => `<span class="rv" style="left:calc(${p * 100}% - 6px);background:${["#4D8CFF", "#FF8A3D", "#FF6BD6", "#2ED3B7"][i % 4]}"></span>`).join("");
  return `<div class="race"><div class="track"></div>${dots}<span class="me" style="left:calc(${f.race.me * 100}% - 8px)"></span><span class="flag">⚑</span></div>`;
}

export function header(game, f) {
  const score = f.score ?? { label: "Best", value: game.best ?? 160 };
  return `<header class="hd">
    ${ring(game, f)}
    <div class="nm"><div class="title">${esc(game.name)}</div>${race(f)}</div>
    <div class="sc"><span class="sl">${esc(score.label)}</span><span class="sv">${esc(score.value)}</span></div>
    <div class="kb" data-hit>⋮</div>
  </header>`;
}

export function screen(game, f, W, H) {
  const cat = T.cat[game.category];
  const fig = f.figure ? `<div class="fig"><div class="fv">${f.figure.value}${f.figure.of ? `<small> / ${esc(f.figure.of)}</small>` : ""}</div><div class="fl">${esc(f.figure.label ?? "")}${f.figure.sub ? `<br><span>${esc(f.figure.sub)}</span>` : ""}</div>${f.figure.side ?? ""}</div>` : "";
  const finish = f.finish === "win" ? "win" : f.finish === "loss" ? "loss" : "";
  const board = typeof f.board === "function" ? f.board(W, H) : f.board;
  return `<div class="screen" style="width:${W}px;height:${H}px;--cat:${cat}">
    ${header(game, f)}
    <div class="goal"><span>${esc(f.goal ?? game.goal)}</span><span class="st">${esc(f.status ?? "")}</span></div>
    ${fig}
    ${f.above ?? ""}
    <div class="stage"><div class="bd ${finish}">${board}</div>${f.toast ? `<div class="toast ${f.toast.tone ?? ""}">${f.toast.text}</div>` : ""}</div>
    ${f.below ?? ""}
    <div class="ctl">${f.controls ?? ""}</div>
  </div>`;
}

/** #745 option B: score strip at the top, tabs, summary row, board, legend, footer. */
export function reveal(game, r, W, H) {
  const cat = T.cat[game.category];
  const board = typeof r.board === "function" ? r.board(W, H) : r.board;
  return `<div class="screen rv" style="width:${W}px;height:${H}px;--cat:${cat}">
    <header class="hd"><svg width="46" height="46" viewBox="0 0 46 46"><circle cx="23" cy="23" r="20" fill="${T.bg}" stroke="${cat}" stroke-width="4"/><g transform="translate(9 9)">${game.motif(28)}</g></svg>
      <div class="nm"><div class="title">${esc(game.name)}</div><div class="sub">${esc(r.round ?? "Round 1 of 1")}</div></div>
      <div class="sc"><span class="sv cl">${esc(r.clock ?? "7s")}</span></div><div class="kb" data-hit>⋮</div></header>
    <div class="strip" data-hit><div class="big">${r.score}<small>/ 200</small></div><div class="tier"><b>${esc(r.tier)}</b><span>${esc(r.detail)}</span></div><div class="bk" data-hit>Breakdown ›</div></div>
    <div class="prog"><i style="width:${(r.score / 200) * 100}%"></i></div>
    <div class="tabs"><span class="on" data-hit>Compare</span><span data-hit>Yours</span><span data-hit>${esc(r.third ?? "Solution")}</span></div>
    <div class="sum">${r.summary.map((s, i) => `<span class="${i === 1 ? "mid" : ""}">${esc(s)}</span>`).join("")}</div>
    <div class="stage"><div class="bd plain">${board}</div></div>
    <div class="legend">${r.legend.map((l) => `<span>${l}</span>`).join("")}</div>
    <div class="foot"><span>${esc(r.foot ?? "1 of 2 finished")}</span><span>Results in 7s →</span></div>
  </div>`;
}

export const btn = (label, opts = {}) => `<div class="btn ${opts.gold ? "gold" : ""} ${opts.on ? "on" : ""} ${opts.off ? "off" : ""}" style="${opts.style ?? ""}" data-hit>${label}</div>`;

export function css(fontUrl) {
  return `@font-face{font-family:Archivo;src:url(${fontUrl}) format("woff2");font-weight:100 900;font-stretch:62% 125%}
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:#070709;font-family:Archivo,sans-serif;color:${T.text};-webkit-font-smoothing:antialiased}
  .screen{position:relative;overflow:hidden;display:flex;flex-direction:column;
    background:linear-gradient(180deg,${T.bg} 0%,${T.bg} 30%,color-mix(in srgb,var(--cat) 26%,${T.bg}) 100%)}
  .hd{height:52px;flex:none;display:flex;align-items:center;gap:10px;padding:0 4px 0 8px;background:${T.bg}}
  .nm{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center}
  .title{font-size:20px;font-weight:800;letter-spacing:-.01em;white-space:nowrap}
  .sub{font-size:12px;color:${T.text3};font-weight:600}
  .sc{display:flex;align-items:baseline;gap:6px;padding-right:6px;border-right:1px solid ${T.line}}
  .sl{font-size:12px;color:${T.text3};font-weight:600}.sv{font-size:24px;font-weight:900;color:${T.gold};font-variant-numeric:tabular-nums}
  .sv.cl{color:${T.text};font-size:20px}
  .kb{width:44px;height:44px;display:grid;place-items:center;font-size:22px;color:${T.text2}}
  .race{position:relative;height:22px;margin-top:1px;width:calc(100% - 4px)}
  .race .track{position:absolute;left:0;right:14px;top:10px;height:2px;background:${T.surface2}}
  .race .rv{position:absolute;top:5px;width:12px;height:12px;border-radius:50%;border:1.5px solid ${T.bg}}
  .race .me{position:absolute;top:3px;width:16px;height:16px;border-radius:50%;background:var(--cat);border:2.5px solid ${T.gold}}
  .race .flag{position:absolute;right:0;top:2px;font-size:12px;color:${T.text3}}
  .goal{display:flex;justify-content:space-between;gap:8px;padding:2px 14px 6px;font-size:13px;line-height:16px;color:${T.text2};font-weight:600}
  .goal .st{color:${T.text3};white-space:nowrap;font-size:12px}
  .fig{height:72px;flex:none;margin:0 12px;display:flex;align-items:center;gap:12px}
  .fv{font-size:40px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1}
  .fv small{font-size:16px;color:${T.text3};font-weight:700}
  .fl{font-size:13px;font-weight:700;color:${T.text2};line-height:16px;flex:1}
  .fl span{color:${T.text3};font-weight:600;font-size:12px}
  .stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;position:relative;padding:4px 10px}
  .bd{border-radius:14px;border:3px solid transparent;line-height:0;position:relative}
  .bd svg{display:block}
  .bd.win{border-color:${T.gold};box-shadow:0 0 0 1px #00000060,0 0 22px color-mix(in srgb,${T.gold} 45%,transparent)}
  .bd.win::after{content:"";position:absolute;inset:-3px;border-radius:14px;background:linear-gradient(115deg,transparent 35%,#ffffff30 50%,transparent 65%);pointer-events:none}
  .bd.loss{border-color:${T.loss};filter:saturate(.75) brightness(.86)}
  .bd.plain{border:0}
  .toast{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);background:${T.surface};border:1px solid ${T.surface2};padding:7px 12px;border-radius:10px;font-size:13px;font-weight:700;white-space:nowrap;line-height:16px}
  .toast.bad{border-color:${T.loss};color:#FFB3BE}.toast.good{border-color:${T.gold};color:${T.gold}}
  .ctl{flex:none;display:flex;flex-wrap:wrap;gap:8px;padding:8px 12px 14px}
  .btn{flex:1;min-height:48px;min-width:44px;border-radius:12px;background:${T.surface2};display:flex;align-items:center;justify-content:center;gap:6px;font-weight:800;font-size:16px;color:${T.text};text-align:center;line-height:18px;padding:4px 6px}
  .btn.on{background:${T.surface3};box-shadow:inset 0 0 0 2px var(--cat)}
  .btn.off{opacity:.45}
  .btn.gold{background:${T.goldMetal};color:${T.onGold};box-shadow:0 4px 0 ${T.goldLedge}}
  .btn small{display:block;font-size:11px;font-weight:700;color:${T.text3}}
  .strip{display:flex;align-items:center;gap:10px;padding:6px 12px 8px;background:color-mix(in srgb,var(--cat) 12%,${T.bg})}
  .big{font-size:52px;font-weight:900;line-height:1;font-variant-numeric:tabular-nums}
  .big small{font-size:14px;color:${T.text3};font-weight:700;margin-left:2px}
  .tier{flex:1;display:flex;flex-direction:column;font-size:12px;color:${T.text2};line-height:15px}
  .tier b{font-size:16px;color:${T.text};line-height:20px}
  .bk{border:1.5px solid ${T.text3};border-radius:10px;padding:0 10px;height:44px;display:flex;align-items:center;font-weight:800;font-size:14px}
  .prog{height:3px;background:${T.surface2}}.prog i{display:block;height:3px;background:var(--cat)}
  .tabs{display:flex;margin:10px 12px 0;background:${T.surface};border-radius:12px;padding:3px}
  .tabs span{flex:1;height:44px;display:grid;place-items:center;font-weight:800;font-size:14px;color:${T.text2};border-radius:10px}
  .tabs .on{background:var(--cat);color:${T.bg}}
  .sum{display:flex;justify-content:space-between;margin:8px 12px 0;padding:9px 12px;background:${T.surface};border-radius:10px;font-size:13px;font-weight:700}
  .sum .mid{color:var(--cat)}
  .legend{display:flex;justify-content:space-between;gap:8px;padding:2px 14px 6px;font-size:12px;color:${T.text2};font-weight:600}
  .foot{display:flex;justify-content:space-between;border-top:1px solid ${T.line};padding:12px 14px 14px;font-size:13px;font-weight:700;color:${T.text2}}
  .chips{display:flex;gap:6px;margin:0 12px 4px;flex:none}
  .chip{flex:1;min-height:44px;border-radius:10px;background:${T.surface};border:1.5px solid ${T.surface2};display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;font-size:18px;line-height:20px;position:relative}
  .chip i{font-style:normal;font-size:10px;font-weight:700;color:${T.text3};line-height:12px}
  .chip.done{background:color-mix(in srgb,var(--cat) 22%,${T.surface});border-color:var(--cat)}
  .chip.act{border-color:${T.gold};box-shadow:0 0 0 1px ${T.gold}}
  .chip.dead{border-color:${T.loss};color:#FFB3BE}
  `;
}
