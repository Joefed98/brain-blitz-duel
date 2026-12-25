"""Shared kit for the Wave 2 galleries: the real tokens, components, the one invented match and the page shell.

Mockups only; nothing here is app code. The tokens are src/design/tokens.css itself, read at build time and inlined
(its font URLs pointed at ../assets), so every --jz-* value is the app's own. Images come from assets/ (copies of
public/); no page loads anything from the network.
"""
import os, re

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "../../../.."))


def _tokens():
    css = open(os.path.join(REPO, "src/design/tokens.css")).read()
    css = css.replace('url("/fonts/', 'url("assets/').replace("font-display: swap", "font-display: block")
    return css


CSS = _tokens() + r"""
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#020309;color:var(--jz-text);font-family:Archivo,sans-serif;-webkit-font-smoothing:antialiased}
body{position:relative;min-height:100vh}
img{display:block}
.num{font-variant-numeric:tabular-nums;font-weight:800;font-stretch:120%}
.wide{font-stretch:115%}
.up{text-transform:uppercase;letter-spacing:.06em}
.phone{position:absolute;left:0;top:0;width:var(--pw,390px);height:var(--ph,844px);overflow:hidden;background:var(--jz-bg);display:flex;flex-direction:column}
.tv{position:absolute;left:0;top:0;width:1920px;height:1080px;overflow:hidden;background:var(--jz-bg)}
.statusbar{height:var(--sb,47px);flex:none;display:flex;align-items:flex-end;justify-content:space-between;padding:0 28px 6px 34px;font-size:15px;font-weight:700;position:relative;z-index:5}
.short .statusbar{--sb:22px;padding-bottom:2px;font-size:13px}
.statusbar i{display:inline-block;width:24px;height:11px;border:1.5px solid var(--jz-text);border-radius:3px;position:relative}
.statusbar i:after{content:"";position:absolute;inset:1.5px;right:5px;background:var(--jz-text);border-radius:1px}
.homebar{position:absolute;bottom:8px;left:50%;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:var(--jz-text);opacity:.9;z-index:20}
.short .homebar{display:none}
.glabel{position:absolute;left:calc(var(--pw,390px) + 20px);top:16px;width:320px;padding:14px 16px;border:1px solid var(--jz-line);border-radius:12px;background:var(--jz-surface);font-size:13px;line-height:18px;color:var(--jz-text-2)}
.tvpage .glabel{left:16px;top:1100px;width:auto;max-width:900px}
.glabel b{display:block;color:var(--jz-text);font-size:15px;margin-bottom:4px}
.glabel a{color:var(--jz-cyan)}
.glabel .states{margin-top:8px;display:flex;gap:8px;flex-wrap:wrap}
.glabel button{font:inherit;color:var(--jz-text);background:var(--jz-surface-2);border:0;border-radius:8px;padding:4px 10px;cursor:pointer}
.t-display{font-size:32px;line-height:38px;font-weight:800;font-stretch:115%}
.t-title{font-size:24px;line-height:30px;font-weight:800;font-stretch:115%}
.t-heading{font-size:20px;line-height:26px;font-weight:800}
.t-body{font-size:17px;line-height:22px;font-weight:700}
.t-label{font-size:15px;line-height:20px;font-weight:600}
.t-caption{font-size:13px;line-height:18px;font-weight:600}
.t-small{font-size:12px;line-height:16px;font-weight:600}
.c2{color:var(--jz-text-2)}.c3{color:var(--jz-text-3)}.cg{color:var(--jz-gold)}.cc{color:var(--jz-cyan)}.cr{color:var(--jz-loss-text)}
.cw{color:var(--jz-win)}.cl{color:var(--jz-loss-text)}.cj{color:var(--jz-joules)}
.cut{clip-path:polygon(var(--jz-cut-lg) 0,100% 0,100% calc(100% - var(--jz-cut-lg)),calc(100% - var(--jz-cut-lg)) 100%,0 100%,0 var(--jz-cut-lg))}
.cut-sm{clip-path:polygon(var(--jz-cut-sm) 0,100% 0,100% calc(100% - var(--jz-cut-sm)),calc(100% - var(--jz-cut-sm)) 100%,0 100%,0 var(--jz-cut-sm))}
.panel{background:var(--jz-surface);border-radius:var(--jz-radius-lg)}
.btn-gold{display:flex;align-items:center;justify-content:center;gap:10px;height:56px;color:var(--jz-on-gold);background:var(--jz-button-gold-face);font-size:20px;font-weight:800;font-stretch:115%;position:relative;flex:none;
  clip-path:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px);box-shadow:inset 0 -4px 0 var(--jz-gold-ledge)}
.btn-sec{display:flex;align-items:center;justify-content:center;height:48px;border-radius:12px;background:var(--jz-surface-2);box-shadow:var(--jz-elev-1);font-size:17px;font-weight:700;color:var(--jz-text)}
.chip{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border-radius:999px;background:var(--jz-surface-2);font-size:13px;font-weight:700;color:var(--jz-text-2);white-space:nowrap}
.chip.on{background:var(--jz-surface-3);color:var(--jz-text)}
.live{display:inline-flex;align-items:center;height:20px;padding:0 8px;background:var(--jz-cyan);color:var(--jz-bg);font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)}
.joules{color:var(--jz-joules);font-weight:800;display:inline-flex;align-items:center;gap:3px}
.joules:before{content:"";width:9px;height:13px;background:var(--jz-joules);clip-path:polygon(60% 0,0 58%,45% 58%,35% 100%,100% 40%,55% 40%)}
.tick,.cross{display:inline-flex;width:20px;height:20px;border-radius:50%;align-items:center;justify-content:center;flex:none;position:relative}
.tick{background:var(--jz-win)}.cross{background:var(--jz-loss)}
.tick:after{content:"";width:8px;height:4.5px;border:2.5px solid var(--jz-bg);border-top:0;border-right:0;transform:translateY(-1px) rotate(-45deg)}
.cross:before,.cross:after{content:"";position:absolute;width:10px;height:2.5px;background:var(--jz-text);border-radius:2px;transform:rotate(45deg)}
.cross:after{transform:rotate(-45deg)}
.tile{border-radius:12px;overflow:hidden;border:2px solid var(--cat,var(--jz-line));background:#000;flex:none;position:relative}
.tile img{width:100%;height:100%;object-fit:cover}
.disc{border-radius:50%;overflow:hidden;background:var(--jz-card-base);border:2px solid var(--ring,var(--jz-gold));flex:none}
.disc img{width:100%;height:100%;object-fit:cover}
.mcard{position:relative;overflow:hidden;border-radius:12px;background:var(--jz-card-base);border:1.5px solid var(--metal,#E2C07A);flex:none}
.mcard .art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.mcard .shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(4,6,12,.92) 0%,rgba(4,6,12,.72) 45%,rgba(4,6,12,.15) 100%)}
.mcard .body{position:relative;display:flex;align-items:center;gap:10px;height:100%;padding:0 10px}
.mcard .nm{font-size:18px;font-weight:800;line-height:22px;color:var(--namec,var(--jz-text))}
.mcard .tt{font-size:13px;font-weight:600;color:var(--jz-text-2)}
.rankrow{display:flex;align-items:center;gap:6px}
.rankrow img{flex:none}
.tabbar{flex:none;height:84px;background:var(--jz-raised);border-top:1px solid var(--jz-line);display:flex;justify-content:space-around;padding-top:8px;z-index:10}
.short .tabbar{height:60px;padding-top:6px}
.tab{width:64px;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;font-weight:700;color:var(--jz-text-3)}
.tab svg{width:24px;height:24px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.tab.on{color:var(--jz-gold)}
.tab.on svg{fill:currentColor;fill-opacity:.25}
.scroll{flex:1;min-height:0;overflow:hidden;position:relative}
.bar{height:6px;border-radius:3px;background:var(--jz-surface-2);overflow:hidden}
.bar>i{display:block;height:100%;border-radius:3px;background:var(--c,var(--jz-gold))}
.ghost{opacity:.45}
.stage-bg{background:radial-gradient(120% 60% at 50% 0%,rgba(226,192,122,.10),transparent 60%),linear-gradient(180deg,var(--jz-stage-top),var(--jz-stage-bottom))}
@keyframes rise{from{opacity:0;transform:translateY(12px)}}
@keyframes fade{from{opacity:0}}
@keyframes popin{from{opacity:0;transform:scale(.9)}}
@keyframes slideL{from{opacity:0;transform:translateX(-60px)}}
@keyframes slideR{from{opacity:0;transform:translateX(60px)}}
@keyframes grow{from{transform:scaleX(0)}}
@keyframes growY{from{transform:scaleY(0)}}
.a-rise{animation:rise .5s var(--jz-ease) both}
.a-fade{animation:fade .5s var(--jz-ease) both}
.a-pop{animation:popin .45s var(--jz-ease) both}
.a-l{animation:slideL .55s var(--jz-ease) both}
.a-r{animation:slideR .55s var(--jz-ease) both}
.a-grow{animation:grow .7s var(--jz-ease) both;transform-origin:left}
.d1{animation-delay:.08s}.d2{animation-delay:.16s}.d3{animation-delay:.24s}.d4{animation-delay:.32s}.d5{animation-delay:.4s}.d6{animation-delay:.5s}.d7{animation-delay:.65s}.d8{animation-delay:.8s}
@media (prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}
html.still *,html.still *:before,html.still *:after{animation:none!important;transition:none!important}
[data-show]:not(.on){display:none!important}
"""

JS = r"""
(function(){
  var q=new URLSearchParams(location.search);
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.STILL=q.has('still')||reduce;
  var w=+(q.get('w')||390),h=+(q.get('h')||844);
  document.documentElement.style.setProperty('--pw',w+'px');
  document.documentElement.style.setProperty('--ph',h+'px');
  if(h<700)document.documentElement.classList.add('short');
  if(window.STILL)document.documentElement.classList.add('still');
  // Fit text: shrink to 10 px at the least, then take two lines. Never an ellipsis.
  window.fitAll=function(root){
    (root||document).querySelectorAll('[data-fit]').forEach(function(el){
      if(!el.offsetParent&&getComputedStyle(el).position!=='fixed')return;
      if(!el.dataset.max)el.dataset.max=parseFloat(getComputedStyle(el).fontSize);
      var max=+el.dataset.max;
      el.style.whiteSpace='nowrap';el.style.fontSize=max+'px';
      var s=max;while(el.scrollWidth>el.clientWidth+0.5&&s>10){s-=0.5;el.style.fontSize=s+'px'}
      if(el.scrollWidth>el.clientWidth+0.5){el.style.whiteSpace='normal';el.style.lineHeight='1.15'}
    });
  };
  window.replay=function(){location.reload()};
  window.setState=function(s){
    document.documentElement.dataset.state=s;
    document.querySelectorAll('[data-show]').forEach(function(e){e.classList.toggle('on',e.dataset.show.split(' ').indexOf(s)>=0)});
    if(window.onState)window.onState(s);
    fitAll();
  };
  document.addEventListener('DOMContentLoaded',function(){
    var st=(location.hash||'').slice(1)||q.get('state')||window.DEFAULT_STATE;
    if(st)setState(st);else fitAll();
  });
  window.addEventListener('hashchange',function(){setState(location.hash.slice(1))});
})();
"""

TAB_ICONS = {
    "Home": '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    "Games": '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
    "Compete": '<path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M12 13v4M8 21h8M5 5H3v2a3 3 0 0 0 4 3M19 5h2v2a3 3 0 0 1-4 3"/>',
    "Shop": '<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
    "You": '<path d="M5 20a7 7 0 0 1 14 0"/><circle cx="12" cy="9" r="4"/>',
}


def tabbar(on="You"):
    return '<nav class="tabbar">' + "".join(
        f'<div class="tab{" on" if n == on else ""}"><svg viewBox="0 0 24 24">{p}</svg>{n}</div>' for n, p in TAB_ICONS.items()) + "</nav>"


STATUS = '<div class="statusbar"><span>9:41</span><i></i></div>'
HOME = '<div class="homebar"></div>'

# ------------------------------------------------------------------ tiers (words from src/lib/words/tiers.ts)
TIERS = {
    "spark": ("Spark", "var(--jz-tier-spark)"),
    "charge": ("Charge", "var(--jz-tier-charge)"),
    "volt": ("Volt", "var(--jz-tier-volt)"),
    "surge": ("Surge", "var(--jz-tier-surge)"),
    "storm": ("Storm", "var(--jz-tier-storm)"),
    "lightning": ("Lightning", "var(--jz-tier-lightning)"),
    "top500": ("Top 500", "var(--jz-tier-lightning)"),
}
# Division floors from src/lib/rated/tiers.ts (TIER_DEFS), III, II, I.
TIER_AT = {"spark": (100, 300, 500), "charge": (700, 850, 1000), "volt": (1100, 1250, 1400),
           "surge": (1500, 1650, 1800), "storm": (1900, 2050, 2200), "lightning": (2400, 2550, 2700)}


def tier_of(r):
    best = ("spark", "III")
    for t, at in TIER_AT.items():
        for d, f in zip(("III", "II", "I"), at):
            if r >= f:
                best = (t, d)
    return best


def tier_word(r):
    t, d = tier_of(r)
    return f"{TIERS[t][0]} {d}"


def tier_col(r):
    return TIERS[tier_of(r)[0]][1]


# ------------------------------------------------------------------ the one invented match, through every screen
# Ranked best of 3, All arcade. NovaByte (you) against Kez. Each bans one, each picks one, the decider is drawn
# from the rest. Game 1 Meteor (NovaByte's pick), game 2 Grappler (Kez's pick, raced against a recorded run's
# ghost: NovaByte's own season best), game 3 Orbit (the decider, the tug-of-war). NovaByte wins 2–1.
ME = dict(name="NovaByte", title="Logician", av="captain-joulz", art="galaxy", metal="#E2C07A", rating=1358,
          colour="var(--jz-player-7)", num="#0418")
OPP = dict(name="Kez", title="Night owl", av="meteor", art="tier.storm", metal="#C79BFF", rating=1412,
           colour="var(--jz-player-4)", num="#1107")
RATING_AFTER = 1377
RATING_DELTA = 19
OPP_DELTA = -14

# The ranked roster: every arcade game in the ranked pool, with NovaByte's per-game rating (illustrative: the app keeps
# Puzzles, Arcade and category ratings, not one per game), games played, win–loss and best score.
# (id, name, group token, group word, my rating, played, wins, losses, best, Kez rating)
ROSTER = [
    ("snake", "Meteor", "var(--group-retro)", "Retro", 1486, 23, 16, 7, 200, 1371),
    ("orbit", "Orbit", "var(--group-action)", "Action", 1402, 14, 8, 6, 191, 1390),
    ("blockfall", "Blockzone", "var(--group-retro)", "Retro", 1391, 18, 10, 8, 193, 1302),
    ("matchup", "Gemstone", "var(--group-strategy)", "Strategy", 1344, 11, 6, 5, 188, 1540),
    ("swing", "Grappler", "var(--group-action)", "Action", 1297, 9, 4, 5, 176, 1440),
    ("flip", "Roofbound", "var(--group-action)", "Action", 1263, 7, 3, 4, 171, 1398),
    ("hover", "Hover", "var(--group-retro)", "Retro", 1218, 6, 2, 4, 164, 1336),
]
ARCADE_RATING = 1358  # NovaByte's stored Arcade pool rating (exists today)

MATCH = [  # game, how it got here, my score, Kez's score
    dict(id="snake", name="Meteor", grp="var(--group-retro)", fam="Retro", how="Your pick", me=176, opp=158),
    dict(id="swing", name="Grappler", grp="var(--group-action)", fam="Action", how="Kez's pick", me=142, opp=171),
    dict(id="orbit", name="Orbit", grp="var(--group-action)", fam="Action", how="Decider", me=164, opp=151),
]
BANS = dict(me="matchup", opp="blockfall")  # NovaByte bans Gemstone, Kez bans Blockzone
GAME = {r[0]: r for r in ROSTER}


def emblem(tier, size, cls=""):
    return f'<img class="{cls}" src="assets/emblems/{tier}.webp" width="{size}" height="{round(size * 578 / 503)}" alt="{TIERS[tier][0]}">'


def disc(p, size, ring=None):
    return (f'<div class="disc" style="width:{size}px;height:{size}px;--ring:{ring or p["metal"]}">'
            f'<img src="assets/avatars/{p["av"]}.webp" alt=""></div>')


def tile(gid, size, cat, cls="", style="", inner=""):
    return (f'<div class="tile {cls}" style="width:{size}px;height:{size}px;--cat:{cat};{style}">'
            f'<img src="assets/tiles/{gid}.webp" alt="">{inner}</div>')


def mini_card(p, w=300, h=84, rating=None, cls=""):
    r = rating or p["rating"]
    t, d = tier_of(r)
    return (f'<div class="mcard {cls}" style="width:{w}px;height:{h}px;--metal:{p["metal"]}">'
            f'<img class="art" src="assets/card/{p["art"]}.webp" alt=""><div class="shade"></div>'
            f'<div class="body">{disc(p, h - 26)}<div style="min-width:0;flex:1"><div class="nm" data-fit>{p["name"]}</div>'
            f'<div class="rankrow" style="margin-top:3px">{emblem(t, 18)}'
            f'<span class="t-caption" style="color:{TIERS[t][1]}">{TIERS[t][0]} {d}</span>'
            f'<span class="num t-caption">{r:,}</span></div></div></div></div>')


def phone(body, cls=""):
    return f'<div class="phone {cls}">{STATUS}{body}{HOME}</div>'


def page(title, label, body, css="", js="", tv=False, states=None, default_state=None):
    """One self-contained page. label = (screen, direction, idea)."""
    scr, d, idea = label
    st = ""
    if states:
        st = '<div class="states">' + "".join(f'<button onclick="location.hash=\'{s}\'">{s}</button>' for s in states) + "</div>"
    lab = (f'<aside class="glabel"><b>{scr} · Direction {d}</b>{idea}{st}'
           f'<div class="states"><button onclick="replay()">Replay</button><a href="index.html">All screens</a></div></aside>')
    ds = f"window.DEFAULT_STATE={default_state!r};" if default_state else ""
    return f"""<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<style>{CSS}
{css}</style>
<script>{ds}{JS}</script></head>
<body class="{'tvpage' if tv else 'phonepage'}">
{body}
{lab}
<script>{js}</script>
</body></html>
"""
