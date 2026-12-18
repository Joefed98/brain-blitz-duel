"""Round 2, screen 4: B's top bar, nothing ever over the arena, one event at a time as a slim line under the bar."""
from kit import *
from s4_bug import games_dots

SCREEN = "Round 2: 4 Score bug and event line"
OUTDIR = "round-2"
ST = ["combo", "lead", "overcharge", "theirs", "quiet"]
STATES = {"r2-bug-a": ST, "r2-bug-b": ST, "r2-bug-tv": [None]}

EVENTS_JS = """
var EV={
 opp:{me:86,opp:92,who:'opp',k:'lead',w:'Marlowe takes the lead',s:'by 6'},
 combo:{me:98,opp:96,who:'me',k:'combo',w:'CHARGED',s:'Combo ×3, +12'},
 lead:{me:112,opp:104,who:'me',k:'lead',w:'Lead change',s:'You’re ahead by 8'},
 overcharge:{me:128,opp:109,who:'me',k:'oc',w:'Overcharge',s:'Double points for 8 s'},
 quiet:{me:131,opp:113,who:null}
};EV.theirs=EV.opp;
var ICON={oc:'<svg viewBox="0 0 12 16" width="11" height="15"><path d="M7 0 0 9h5l-1 7 7-10H6z" fill="currentColor"/></svg>',
 lead:'<svg viewBox="0 0 16 12" width="15" height="11"><path d="M1 11 6 6l3 3 6-7M11 2h4v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 combo:'<span style="font-weight:900;font-size:12px">×3</span>'};
function show(e,animate){
  document.querySelectorAll('[data-me]').forEach(function(x){x.textContent=e.me});document.querySelectorAll('[data-opp]').forEach(function(x){x.textContent=e.opp});
  document.querySelectorAll('[data-tug]').forEach(function(x){x.style.setProperty('--share',e.me/(e.me+e.opp))});
  var slot=document.querySelector('[data-line]');if(slot){slot.innerHTML='';if(e.who){var d=document.createElement('div');
    d.className='ev '+e.who+(animate?' live':'');d.innerHTML=renderEv(e);slot.appendChild(d)}}
  var f=document.querySelector('[data-feed]');if(f&&e.who){var t=document.createElement('div');t.className='fi feedi '+(e.k==='oc'?'oc':'');
    t.innerHTML='<b class="ev-'+e.who+'">'+e.w+'</b><span>'+e.s+'</span>';f.prepend(t);while(f.children.length>4)f.lastChild.remove()}
}
window.onState=function(s){if(window.STILL||location.hash){var f=document.querySelector('[data-feed]');if(f)f.innerHTML='';
  if(f)['opp','combo','lead','overcharge'].forEach(function(k){show(EV[k],false)});show(EV[s],false)}};
(function(){if(window.STILL||location.hash)return;var order=['opp','combo','lead','overcharge','quiet'],i=0;
  (function next(){show(EV[order[i]],true);i=(i+1)%order.length;if(i===0){var f=document.querySelector('[data-feed]');setTimeout(function(){if(f)f.innerHTML='';next()},3200)}else setTimeout(next,3200)})()})();
"""

CSS = """
.arena{position:absolute;left:0;right:0;bottom:0;overflow:hidden;background:#000}
.arena img{width:100%;height:100%;object-fit:cover;opacity:.6}
.arena .note{position:absolute;right:10px;bottom:16px;font-size:13px;font-weight:600;color:var(--jz-text-3);background:rgba(6,8,15,.7);padding:2px 8px;border-radius:999px}
.timer{height:4px;border-radius:2px;background:var(--jz-surface-2);overflow:hidden}.timer i{display:block;height:100%;width:42%;background:#F2D04B}
.tug{position:relative;height:12px;border-radius:6px;overflow:hidden;background:var(--jz-player-opp)}
.tug i{position:absolute;left:0;top:0;bottom:0;width:calc(var(--share,.5) * 100%);background:var(--jz-player-you);transition:width .5s var(--jz-ease)}
.tug b{position:absolute;left:50%;top:-2px;bottom:-2px;width:2px;margin-left:-1px;background:var(--jz-text)}
html.still .tug i{transition:none}
.bar{background:var(--jz-bg);padding:4px 14px 8px}
.slot{height:30px;position:relative;background:var(--jz-bg);border-bottom:1px solid var(--jz-line);overflow:hidden}
.ev.live{animation:evlife 2.6s linear both}
@keyframes evlife{0%{opacity:0}8%{opacity:1}77%{opacity:1}100%{opacity:0}}
.ev-me{color:var(--jz-gold)}.ev-opp{color:var(--jz-text)}
.feed .fi{display:flex;flex-direction:column;padding:14px 20px;margin-bottom:14px;border-radius:12px;background:var(--jz-surface);border-left:6px solid var(--jz-cyan)}
.feed .fi b{font-size:30px;font-weight:800}.feed .fi span{font-size:22px;font-weight:600;color:var(--jz-text-2)}
.feed .fi.oc{border-left-color:var(--jz-gold)}
.feedi{animation:feedin .35s var(--jz-ease) both}@keyframes feedin{from{opacity:0;transform:translateX(-24px)}}
"""


def topbar(scale=1):
    return f"""<div class="bar">
    <div style="display:flex;align-items:flex-end;justify-content:space-between">
      <div style="display:flex;align-items:center;gap:8px">{disc(ME, 32)}<div><div class="t-caption c2">NovaByte</div><div class="num cg" style="font-size:26px;line-height:28px" data-me>98</div></div></div>
      <div style="text-align:center"><div class="t-caption c3">Game 3 of 3</div>{games_dots(8, 4)}</div>
      <div style="display:flex;align-items:center;gap:8px;text-align:right"><div><div class="t-caption c2">Marlowe</div><div class="num" style="font-size:26px;line-height:28px" data-opp>96</div></div>{disc(OPP, 32)}</div>
    </div>
    <div class="tug" data-tug style="margin-top:8px"><i></i><b></b></div>
    <div class="timer" style="margin-top:6px"><i></i></div></div>"""


def phone(line_css, render_js, d, title, idea):
    body = f"""<div class="phone" style="display:flex;flex-direction:column">{STATUS}{topbar()}
  <div class="slot" data-line></div>
  <div class="arena" style="position:relative;flex:1"><img src="assets/posters/snake.webp" alt=""></div>{HOME}</div>"""
    return page(title, (SCREEN, d, idea), body, CSS + line_css, render_js + EVENTS_JS, states=ST, default_state="lead")


# ------------------------------------------------------------------ A: the caption strip
A_CSS = """
.ev{position:absolute;inset:0;display:flex;align-items:center;gap:8px;padding:0 14px;font-size:14px;font-weight:600;color:var(--jz-text-2);background:var(--jz-surface)}
.ev:before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--jz-gold)}
.ev.opp:before{background:var(--jz-player-opp)}
.ev b{font-weight:800}
"""
A_JS = "function renderEv(e){return '<b class=\"ev-'+e.who+'\">'+e.w+'</b><span>'+e.s+'</span>'}"


def a_phone():
    return phone(A_CSS, A_JS, "A", "4 A: the caption strip",
                 "B's top bar unchanged; under it, a 30 px slot that is always there. An event fills it as a caption strip, left edge in the player's colour (gold for you), its word and one detail, and fades after 2 s. The arena (Meteor's art as a stand-in) starts below the slot, so it never moves.")


# ------------------------------------------------------------------ B: the sided line
B_CSS = """
.ev{position:absolute;inset:0;display:flex;align-items:center;gap:7px;padding:0 14px;font-size:14px;font-weight:600;color:var(--jz-text-2)}
.ev .ic{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:20px;padding:0 4px;border-radius:999px;background:var(--jz-surface-2);color:var(--jz-gold)}
.ev.opp .ic{color:var(--jz-player-opp)}
.ev b{font-weight:800}
.ev .rule{flex:1;height:1px;background:var(--jz-line)}
"""
B_JS = "function renderEv(e){var ic='<span class=\"ic\">'+ICON[e.k]+'</span>',t='<b class=\"ev-'+e.who+'\">'+e.w+'</b><span>'+e.s+'</span>',r='<span class=\"rule\"></span>';return e.who==='opp'?r+t+ic:ic+t+r}"


def b_phone():
    return phone(B_CSS, B_JS, "B", "4 B: the sided line",
                 "The same reserved slot, but the line sits on the side of the player it belongs to: yours from the left under your score, Marlowe's from the right under theirs, each with a small icon (bolt for Overcharge, rising line for a lead change, ×3 for a combo). You can tell whose moment it is before reading it.")


# ------------------------------------------------------------------ TV: B's bar over A's full feed beside the game
def tv():
    css = CSS + ".bar{padding:30px 60px 24px}.tug{height:26px;border-radius:13px}.timer{height:10px;border-radius:5px}"
    tiles = "".join(f'<div style="display:flex;align-items:center;gap:14px">{tile(g["id"], 72, g["cat"])}<div><div class="t-heading c3">Game {i + 1}, {g["name"]}</div>'
                    f'<div class="num" style="font-size:32px">{(str(g["me"]) + "–" + str(g["opp"])) if i < 2 else "Live"}</div></div></div>' for i, g in enumerate(GAMES))
    bar = f"""<div class="bar">
    <div style="display:flex;align-items:center;justify-content:space-between">
      <div style="display:flex;align-items:center;gap:20px">{disc(ME, 84)}<div><div class="t-heading c2" style="font-size:28px">NovaByte</div><div class="num cg" style="font-size:64px;line-height:68px" data-me>98</div></div></div>
      <div style="text-align:center"><span class="live" style="height:30px;font-size:18px">Live</span><div class="t-heading c3" style="margin:8px 0">Game 3 of 3, Meteor</div>{games_dots(18, 10)}</div>
      <div style="display:flex;align-items:center;gap:20px;text-align:right"><div><div class="t-heading c2" style="font-size:28px">Marlowe</div><div class="num" style="font-size:64px;line-height:68px" data-opp>96</div></div>{disc(OPP, 84)}</div>
    </div>
    <div class="tug" data-tug style="margin-top:16px"><i></i><b></b></div><div class="timer" style="margin-top:10px"><i></i></div></div>"""
    body = f"""<div class="tv">{bar}
  <div class="arena" style="top:236px;left:520px;right:520px"><img src="assets/posters/snake.webp" alt=""><span class="note" style="font-size:18px">Meteor (game art)</span></div>
  <div style="position:absolute;left:40px;top:266px;width:440px"><div class="t-heading c3" style="margin-bottom:14px">Match feed</div><div class="feed" data-feed></div></div>
  <div style="position:absolute;right:40px;top:266px;width:440px;display:flex;flex-direction:column;gap:26px"><div class="t-heading c3">The series</div>{tiles}</div>
</div>"""
    js = "function renderEv(){return ''}" + EVENTS_JS + "if(window.STILL){var f=document.querySelector('[data-feed]');f.innerHTML='';['opp','combo','lead','overcharge'].forEach(function(k){show(EV[k],false)})}"
    return page("4 TV: the bar and the full feed", (SCREEN, "TV", "TV: B's bar across the top, the game in the middle and nothing over it, A's full feed in the left wing (newest first, four at most) and the series in the right."), body, css, js, tv=True)


PAGES = {"r2-bug-a": a_phone, "r2-bug-b": b_phone, "r2-bug-tv": tv}
