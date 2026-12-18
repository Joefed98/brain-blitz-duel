"""Shared kit for the Wave 1 galleries: tokens, components and page shell.

Mockups only. Every value mirrors src/design/tokens.css; nothing here is app code. build.py writes each page as one
HTML file with this CSS and JS inlined; images come from ../assets (copies of public/, no network).
"""

TOKENS = """
:root{
  --jz-bg:#06080F;--jz-bg-raised:#0B0F1C;--jz-surface:#0F1424;--jz-surface-2:#1E2640;--jz-surface-3:#26376B;
  --jz-line:#1E2640;--jz-text:#EEF2FF;--jz-text-2:#B5C6DD;--jz-text-3:#8F9BBF;
  --jz-gold:#E2C07A;--jz-gold-ledge:#A8843E;--jz-on-gold:#06080F;--jz-cyan:#22E4FF;--jz-cyan-panel:#112A3A;
  --jz-red:#FF3B5C;--jz-win:#16C35B;--jz-loss:#E5243F;--jz-joules:#C6FF3D;
  --jz-place-1:#E2C07A;--jz-place-2:#D3DCEF;--jz-place-3:#E2AB76;
  --jz-metal-gold:linear-gradient(165deg,#FBEDC4 0%,#E6C67E 34%,#D2AC5E 70%,#EED79C 100%);
  --jz-metal-silver:linear-gradient(165deg,#FFFFFF 0%,#D3DCEF 34%,#97A4C0 70%,#E6ECF8 100%);
  --jz-tier-spark:#E2AB76;--jz-tier-charge:#D3DCEF;--jz-tier-volt:#E2C07A;--jz-tier-surge:#AEEAF7;
  --jz-tier-storm:#C79BFF;--jz-tier-lightning:#FBEDC4;
  --jz-stage-top:#0A1226;--jz-stage-bottom:#060A16;
  --category-word:#4D8CFF;--category-number:#3DDC84;--category-speed:#FF8A3D;--category-attention:#FF6BD6;
  --category-pattern:#B26BFF;--category-logic:#2ED3B7;--category-arcade:#FF4D4D;
  --group-retro:#36E2F5;--group-sports:#4CC24A;--group-cards:#FF5C93;--group-strategy:#8E80FF;
  --jz-player-you:#76F4F4;--jz-player-opp:#E3945F;
  --jz-card-base:#0A1022;--jz-card-edge:#2A3966;
  --jz-fast:120ms;--jz-base:200ms;--jz-slow:320ms;--jz-ease:cubic-bezier(.2,.8,.2,1);
  --jz-cut-lg:14px;--jz-cut-sm:8px;
}
"""

CSS = TOKENS + r"""
@font-face{font-family:Archivo;src:url(assets/archivo-var-latin.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:block}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#03040a;color:var(--jz-text);font-family:Archivo,sans-serif;-webkit-font-smoothing:antialiased}
body{position:relative;min-height:100vh}
img{display:block}
.num{font-variant-numeric:tabular-nums;font-weight:800;font-stretch:120%}
.wide{font-stretch:115%}
.up{text-transform:uppercase;letter-spacing:.04em}
/* frames */
.phone{position:absolute;left:0;top:0;width:var(--pw,390px);height:var(--ph,844px);overflow:hidden;background:var(--jz-bg)}
.tv{position:absolute;left:0;top:0;width:1920px;height:1080px;overflow:hidden;background:var(--jz-bg)}
.statusbar{height:47px;display:flex;align-items:flex-end;justify-content:space-between;padding:0 28px 6px 34px;font-size:15px;font-weight:700;position:relative;z-index:5}
.statusbar i{display:inline-block;width:24px;height:11px;border:1.5px solid var(--jz-text);border-radius:3px;position:relative}
.statusbar i:after{content:"";position:absolute;inset:1.5px;right:5px;background:var(--jz-text);border-radius:1px}
.homebar{position:absolute;bottom:8px;left:50%;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:var(--jz-text);opacity:.9;z-index:20}
/* the gallery label, outside the frame */
.glabel{position:absolute;left:calc(var(--pw,390px) + 20px);top:16px;width:300px;padding:14px 16px;border:1px solid var(--jz-line);border-radius:12px;background:var(--jz-surface);font-size:13px;line-height:18px;color:var(--jz-text-2)}
.tvpage .glabel{left:16px;top:1100px;width:auto;max-width:900px}
.glabel b{display:block;color:var(--jz-text);font-size:15px;margin-bottom:4px}
.glabel a{color:var(--jz-cyan)}
.glabel .states{margin-top:8px;display:flex;gap:8px;flex-wrap:wrap}
.glabel button{font:inherit;color:var(--jz-text);background:var(--jz-surface-2);border:0;border-radius:8px;padding:4px 10px;cursor:pointer}
/* type roles */
.t-display{font-size:32px;line-height:38px;font-weight:800;font-stretch:115%}
.t-title{font-size:24px;line-height:30px;font-weight:800;font-stretch:115%}
.t-heading{font-size:20px;line-height:26px;font-weight:800}
.t-body{font-size:17px;line-height:22px;font-weight:700}
.t-label{font-size:15px;line-height:20px;font-weight:600}
.t-caption{font-size:13px;line-height:18px;font-weight:600}
.t-moment{font-size:48px;line-height:52px;font-weight:800;font-stretch:120%}
.c2{color:var(--jz-text-2)}.c3{color:var(--jz-text-3)}.cg{color:var(--jz-gold)}.cc{color:var(--jz-cyan)}.cr{color:var(--jz-red)}
.cw{color:var(--jz-win)}.cl{color:var(--jz-loss)}.cj{color:var(--jz-joules)}
/* shapes */
.cut{clip-path:polygon(var(--jz-cut-lg) 0,100% 0,100% calc(100% - var(--jz-cut-lg)),calc(100% - var(--jz-cut-lg)) 100%,0 100%,0 var(--jz-cut-lg))}
.cut-sm{clip-path:polygon(var(--jz-cut-sm) 0,100% 0,100% calc(100% - var(--jz-cut-sm)),calc(100% - var(--jz-cut-sm)) 100%,0 100%,0 var(--jz-cut-sm))}
.panel{background:var(--jz-surface);border-radius:16px}
.btn-gold{display:flex;align-items:center;justify-content:center;gap:10px;height:60px;color:var(--jz-on-gold);background:var(--jz-gold);font-size:20px;font-weight:800;font-stretch:115%;position:relative;
  clip-path:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px);box-shadow:inset 0 -4px 0 var(--jz-gold-ledge)}
.btn-sec{display:flex;align-items:center;justify-content:center;height:48px;border-radius:12px;background:var(--jz-surface-2);box-shadow:0 4px 0 #03050A;font-size:17px;font-weight:700;color:var(--jz-text)}
.btn-quiet{color:var(--jz-text-2);font-size:15px;font-weight:700}
.chip{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border-radius:999px;background:var(--jz-surface-2);font-size:13px;font-weight:700;color:var(--jz-text-2)}
.live{display:inline-flex;align-items:center;height:22px;padding:0 8px;background:var(--jz-red);color:var(--jz-bg);font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)}
.joules{color:var(--jz-joules);font-weight:800;display:inline-flex;align-items:center;gap:3px}
.joules:before{content:"";width:9px;height:13px;background:var(--jz-joules);clip-path:polygon(60% 0,0 58%,45% 58%,35% 100%,100% 40%,55% 40%)}
.tick,.cross{display:inline-flex;width:22px;height:22px;border-radius:50%;align-items:center;justify-content:center;flex:none}
.tick,.cross{position:relative}.tick{background:var(--jz-win)}.cross{background:var(--jz-loss)}
.tick:after{content:"";width:9px;height:5px;border:2.5px solid var(--jz-bg);border-top:0;border-right:0;transform:translateY(-1px) rotate(-45deg)}
.cross:before,.cross:after{content:"";position:absolute;width:11px;height:2.5px;background:var(--jz-text);border-radius:2px;transform:rotate(45deg)}
.cross:after{transform:rotate(-45deg)}
.tile{border-radius:12px;overflow:hidden;border:2px solid var(--cat,var(--jz-line));background:#000}
.tile img{width:100%;height:100%;object-fit:cover}
.disc{border-radius:50%;overflow:hidden;background:var(--jz-card-base);border:2px solid var(--ring,var(--jz-gold));flex:none}
.disc img{width:100%;height:100%;object-fit:cover}
/* the mini player card (landscape band, stage 6's look) */
.mcard{position:relative;overflow:hidden;border-radius:12px;background:var(--jz-card-base);border:1.5px solid var(--metal,#E2C07A);flex:none}
.mcard .art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.mcard .shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(6,8,15,.92) 0%,rgba(6,8,15,.72) 45%,rgba(6,8,15,.15) 100%)}
.mcard .body{position:relative;display:flex;align-items:center;gap:12px;height:100%;padding:0 12px}
.mcard .nm{font-size:19px;font-weight:800;line-height:22px;color:var(--namec,var(--jz-text))}
.mcard .tt{font-size:13px;font-weight:600;color:var(--jz-text-2)}
/* the full card (portrait) */
.fcard{position:relative;border-radius:16px;overflow:hidden;background:var(--jz-card-base);border:2px solid var(--metal,#E2C07A);flex:none}
.fcard .art{position:absolute;left:0;right:0;top:0;height:58%;width:100%;object-fit:cover}
.fcard .fade{position:absolute;left:0;right:0;top:30%;height:30%;background:linear-gradient(180deg,rgba(10,16,34,0),var(--jz-card-base))}
.fcard .inner{position:relative;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:0 12px 14px;text-align:center}
.fcard .nm{font-weight:800;font-size:22px;line-height:26px;color:var(--namec,var(--jz-text))}
.fcard .tt{font-size:13px;color:var(--jz-text-2);font-weight:600}
.rankrow{display:flex;align-items:center;gap:6px}
.rankrow img{flex:none}
/* tab bar */
.tabbar{position:absolute;left:0;right:0;bottom:0;height:84px;background:var(--jz-bg-raised);border-top:1px solid var(--jz-line);display:flex;justify-content:space-around;padding-top:8px;z-index:10}
.tab{width:64px;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;font-weight:700;color:var(--jz-text-3)}
.tab svg{width:24px;height:24px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.tab.on{color:var(--jz-gold)}
.tab.on svg{fill:currentColor;fill-opacity:.25}
/* motion: every element ends where its CSS puts it; animations only run "from" */
@keyframes rise{from{opacity:0;transform:translateY(12px)}}
@keyframes fade{from{opacity:0}}
@keyframes popin{from{opacity:0;transform:scale(.9)}}
@keyframes slideL{from{opacity:0;transform:translateX(-60px)}}
@keyframes slideR{from{opacity:0;transform:translateX(60px)}}
@keyframes dropin{from{opacity:0;transform:translateY(-40px)}}
@keyframes grow{from{transform:scaleX(0)}}
.a-rise{animation:rise .5s var(--jz-ease) both}
.a-fade{animation:fade .5s var(--jz-ease) both}
.a-pop{animation:popin .45s var(--jz-ease) both}
.a-l{animation:slideL .55s var(--jz-ease) both}
.a-r{animation:slideR .55s var(--jz-ease) both}
.a-drop{animation:dropin .5s var(--jz-ease) both}
.d1{animation-delay:.08s}.d2{animation-delay:.16s}.d3{animation-delay:.24s}.d4{animation-delay:.32s}.d5{animation-delay:.4s}.d6{animation-delay:.5s}.d7{animation-delay:.65s}.d8{animation-delay:.8s}.d9{animation-delay:1s}.d10{animation-delay:1.3s}
@media (prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}
html.still *,html.still *:before,html.still *:after{animation:none!important;transition:none!important}
"""

JS = r"""
(function(){
  var q=new URLSearchParams(location.search);
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.STILL=q.has('still')||reduce;
  if(q.get('w'))document.documentElement.style.setProperty('--pw',q.get('w')+'px');
  if(q.get('h'))document.documentElement.style.setProperty('--ph',q.get('h')+'px');
  if(window.STILL)document.documentElement.classList.add('still');
  // Fit text: shrink to 10 px at the least, then allow two lines. Never an ellipsis.
  window.fitAll=function(root){
    (root||document).querySelectorAll('[data-fit]').forEach(function(el){
      var max=parseFloat(getComputedStyle(el).fontSize),w=el.parentElement.clientWidth||el.clientWidth;
      el.style.whiteSpace='nowrap';el.style.fontSize=max+'px';
      var s=max;while(el.scrollWidth>el.clientWidth+0.5&&s>10){s-=0.5;el.style.fontSize=s+'px'}
      if(el.scrollWidth>el.clientWidth+0.5){el.style.whiteSpace='normal'}
    });
  };
  window.replay=function(){location.reload()};
  window.setState=function(s){document.documentElement.dataset.state=s;if(window.onState)window.onState(s)};
  document.addEventListener('DOMContentLoaded',function(){
    fitAll();
    var st=(location.hash||'').slice(1)||q.get('state');
    if(st)setState(st);else if(window.DEFAULT_STATE)setState(window.DEFAULT_STATE);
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


def tabbar(on="Home"):
    tabs = "".join(
        f'<div class="tab{" on" if n == on else ""}"><svg viewBox="0 0 24 24">{p}</svg>{n}</div>' for n, p in TAB_ICONS.items()
    )
    return f'<nav class="tabbar">{tabs}</nav>'


STATUS = '<div class="statusbar"><span>9:41</span><i></i></div>'
HOME = '<div class="homebar"></div>'

# ------------------------------------------------------------------ the data: one season, one match, real names
TIERS = {
    "spark": ("Spark", "var(--jz-tier-spark)"),
    "charge": ("Charge", "var(--jz-tier-charge)"),
    "volt": ("Volt", "var(--jz-tier-volt)"),
    "surge": ("Surge", "var(--jz-tier-surge)"),
    "storm": ("Storm", "var(--jz-tier-storm)"),
    "lightning": ("Lightning", "var(--jz-tier-lightning)"),
}

ME = dict(name="NovaByte", title="Logician", av="captain-joulz", art="galaxy", metal="#E2C07A", tier="volt", div="II",
          rating=1342, colour="var(--jz-player-you)", num="#0418")
OPP = dict(name="Marlowe", title="Speed demon", av="apex", art="lava", metal="#C9CFEA", tier="volt", div="II",
           rating=1377, colour="var(--jz-player-opp)", num="#2291")
KEZ = dict(name="Kez", title="Night owl", av="meteor", art="tier.storm", metal="#C79BFF", tier="volt", div="I",
           rating=1354, colour="#8A65F0", num="#1107")
PRIYA = dict(name="Priya_P", title="Puzzler", av="gemstone", art="aurora", metal="#DDE7F2", tier="surge", div="III",
             rating=1561, colour="#D45389", num="#0907")
TOMAS = dict(name="Tomas", title="Rookie", av="orbit", art="sunset", metal="#E2AB76", tier="charge", div="I",
             rating=1032, colour="#A7E9A4", num="#3310")

# Best of 3, Mixed. Scores out of 200 (the round maximum).
GAMES = [
    dict(id="strikeout", name="Strikeout", cat="var(--category-word)", fam="Word", me=168, opp=142),
    dict(id="racing", name="Apex", cat="var(--group-sports)", fam="Sports", me=131, opp=177),
    dict(id="snake", name="Meteor", cat="var(--group-retro)", fam="Retro", me=189, opp=160),
]
RATING_BEFORE, RATING_AFTER, RATING_DELTA = 1342, 1358, 16
H2H = (4, 3)  # me, opp, before this match


def emblem(tier, size, cls=""):
    return f'<img class="{cls}" src="assets/emblems/{tier}.webp" width="{size}" height="{round(size * 578 / 503)}" alt="{TIERS[tier][0]}">'


def disc(p, size, ring=None):
    return (f'<div class="disc" style="width:{size}px;height:{size}px;--ring:{ring or p["metal"]}">'
            f'<img src="assets/avatars/{p["av"]}.webp" alt=""></div>')


def tier_label(p):
    return f'{TIERS[p["tier"]][0]} {p["div"]}'


def mini_card(p, w=300, h=96, extra="", rating=True, cls=""):
    em = 30 if h >= 90 else 24
    rk = (f'<div class="rankrow" style="margin-top:4px">{emblem(p["tier"], em - 8)}'
          f'<span class="t-caption" style="color:{TIERS[p["tier"]][1]}">{tier_label(p)}</span>'
          f'<span class="num t-caption" style="color:var(--jz-text)">{p["rating"]:,}</span></div>') if rating else ""
    return (f'<div class="mcard {cls}" style="width:{w}px;height:{h}px;--metal:{p["metal"]}">'
            f'<img class="art" src="assets/card/{p["art"]}.webp" alt=""><div class="shade"></div>'
            f'<div class="body">{disc(p, h - 30)}<div style="min-width:0;flex:1"><div class="nm" data-fit>{p["name"]}</div>'
            f'<div class="tt">{p["title"]}</div>{rk}</div>{extra}</div></div>')


def full_card(p, w=200, cls="", style=""):
    h = round(w * 1.5)
    av = round(w * 0.42)
    return (f'<div class="fcard {cls}" style="width:{w}px;height:{h}px;--metal:{p["metal"]};{style}">'
            f'<img class="art" src="assets/card/{p["art"]}.webp" alt=""><div class="fade"></div>'
            f'<div class="inner">{disc(p, av)}<div class="nm" data-fit style="margin-top:10px;width:100%;font-size:{max(18, round(w / 9))}px">{p["name"]}</div>'
            f'<div class="tt" style="font-size:{max(13, round(w / 15))}px">{p["title"]}</div>'
            f'<div class="rankrow" style="margin-top:10px">{emblem(p["tier"], round(w / 8))}'
            f'<div style="text-align:left"><div class="t-caption" style="color:{TIERS[p["tier"]][1]};font-size:{max(13, round(w / 16))}px;line-height:1.3">{tier_label(p)}</div>'
            f'<div class="num" style="font-size:{max(17, round(w / 11))}px">{p["rating"]:,}</div></div></div></div></div>')


def tile(gid, size, cat, cls="", style=""):
    return (f'<div class="tile {cls}" style="width:{size}px;height:{size}px;--cat:{cat};{style}">'
            f'<img src="assets/tiles/{gid}.webp" alt=""></div>')


def page(title, label, body, css="", js="", tv=False, states=None, default_state=None):
    """One self-contained page. `label` = (screen, direction, idea)."""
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
