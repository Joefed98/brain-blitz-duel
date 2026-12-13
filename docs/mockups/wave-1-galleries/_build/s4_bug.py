"""Screen 4: the broadcast score bug and event feed during a round (phone and TV)."""
from kit import *

SCREEN = "4 Score bug and event feed"
G = GAMES[2]  # Meteor, game 3 of 3, games level 1–1

# One scripted stretch of game 3: Marlowe leads, NovaByte combos, the lead changes, Overcharge starts.
SEQ_JS = """
var SEQ=[
 {t:0,me:86,opp:92,ev:{k:'lead',who:'opp',text:'Marlowe takes the lead'}},
 {t:1600,me:98,opp:96,ev:{k:'combo',who:'me',text:'CHARGED',sub:'Combo ×3, +12'}},
 {t:3200,me:112,opp:104,ev:{k:'lead',who:'me',text:'Lead change',sub:'NovaByte ahead by 8'}},
 {t:4800,me:128,opp:109,ev:{k:'oc',who:'me',text:'Overcharge',sub:'Double points, 8 s'}}
];
function runSeq(apply){
  if(window.STILL){SEQ.forEach(function(s,i){apply(s,i,true)});return}
  var i=0;function next(){apply(SEQ[i],i,false);i++;if(i<SEQ.length)setTimeout(next,SEQ[i].t-SEQ[i-1].t);else setTimeout(function(){document.querySelectorAll('[data-feed]').forEach(function(f){f.innerHTML=''});i=0;next()},4000)}
  next();
}
function count(el,to,still){if(!el)return;var from=+el.textContent||0;if(still||from===to){el.textContent=to;return}
  var t0=performance.now();(function f(t){var k=Math.min(1,(t-t0)/500);el.textContent=Math.round(from+(to-from)*k);if(k<1)requestAnimationFrame(f)})(t0)}
"""

FRAME_CSS = """
.arena{position:absolute;left:0;right:0;bottom:0;overflow:hidden;background:#000}
.arena img{width:100%;height:100%;object-fit:cover;opacity:.6}
.arena .note{position:absolute;right:10px;bottom:16px;font-size:13px;font-weight:600;color:var(--jz-text-3);background:rgba(6,8,15,.7);padding:2px 8px;border-radius:999px}
.timer{height:6px;border-radius:3px;background:var(--jz-surface-2);overflow:hidden}
.timer i{display:block;height:100%;width:42%;background:#F2D04B}
.feedi{animation:feedin .35s var(--jz-ease) both}
@keyframes feedin{from{opacity:0;transform:translateX(-24px)}}
.ev-me{color:var(--jz-gold)}.ev-opp{color:var(--jz-text)}
"""


def games_dots(size=10, gap=5):
    # game 1 won (gold: yours), game 2 lost (opponent), game 3 live (cyan)
    return (f'<span style="display:inline-flex;gap:{gap}px;align-items:center">'
            f'<i style="width:{size}px;height:{size}px;border-radius:50%;background:var(--jz-gold)"></i>'
            f'<i style="width:{size}px;height:{size}px;border-radius:50%;background:var(--jz-text-2)"></i>'
            f'<i style="width:{size}px;height:{size}px;border-radius:50%;border:2px solid var(--jz-cyan)"></i></span>')


# ------------------------------------------------------------------ A: the broadcast bug
A_JS = SEQ_JS + """
runSeq(function(s,i,still){
  count(document.querySelector('[data-me]'),s.me,still);count(document.querySelector('[data-opp]'),s.opp,still);
  document.documentElement.classList.toggle('me-leads',s.me>s.opp);
  var f=document.querySelector('[data-feed]');var d=document.createElement('div');d.className='fi feedi '+(s.ev.k==='oc'?'oc':'');
  d.innerHTML='<b class="ev-'+s.ev.who+'">'+s.ev.text+'</b>'+(s.ev.sub?'<span>'+s.ev.sub+'</span>':'');
  f.prepend(d);while(f.children.length>3)f.lastChild.remove();
});
"""
A_CSS = FRAME_CSS + """
.bug{display:flex;align-items:stretch;height:44px;border-radius:10px;overflow:hidden;background:var(--jz-bg-raised);border:1px solid var(--jz-line)}
.bug .side{display:flex;align-items:center;gap:6px;padding:0 8px}
.bug .sc{font-weight:800;font-stretch:120%;font-variant-numeric:tabular-nums;min-width:40px;text-align:right}
.bug .me .sc{color:var(--jz-gold)}
.bug .mid{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 8px;background:var(--jz-surface)}
.lead{width:4px;align-self:stretch;background:transparent}
html.me-leads .me .lead,html:not(.me-leads) .opp .lead{background:var(--jz-cyan)}
.feed .fi{display:flex;flex-direction:column;padding:6px 10px;margin-bottom:6px;border-radius:10px;background:rgba(11,15,28,.88);border-left:3px solid var(--jz-cyan);max-width:240px}
.feed .fi b{font-size:15px;font-weight:800}
.feed .fi span{font-size:13px;font-weight:600;color:var(--jz-text-2)}
.feed .fi.oc{border-left-color:var(--jz-gold)}
"""


def a_phone():
    body = f"""<div class="phone">{STATUS}
  <div style="padding:6px 12px 0;display:flex;align-items:center;gap:8px">
    <div class="bug">
      <div class="side me"><span class="lead"></span>{disc(ME, 26)}<span class="t-caption c2">NOV</span><span class="sc" style="font-size:20px" data-me>86</span></div>
      <div class="mid"><span class="t-caption c3" style="line-height:14px">G3</span>{games_dots(7, 3)}</div>
      <div class="side opp"><span class="sc" style="font-size:20px;text-align:left" data-opp>92</span><span class="t-caption c2">MAR</span>{disc(OPP, 26)}<span class="lead"></span></div>
    </div>
    <div style="flex:1"></div><span class="chip" style="width:36px;justify-content:center">?</span>
  </div>
  <div style="padding:8px 12px 0"><div class="timer"><i></i></div></div>
  <div class="arena" style="top:117px"><img src="assets/posters/snake.webp" alt=""><span class="note">Meteor (game art)</span></div>
  <div class="feed" data-feed style="position:absolute;left:12px;top:130px;z-index:4"></div>{HOME}</div>"""
    return page("4A Score bug: broadcast bug", (SCREEN, "A", "A TV sports bug in the header: avatar, three-letter tag and score each side, the game number and the series dots between, a cyan edge on the leader. Events stack under it as broadcast toasts (newest on top, three at most)."), body, A_CSS, A_JS)


def a_tv():
    css = A_CSS + """
    .tvbug{transform:scale(2.2);transform-origin:top left}
    .feed .fi{max-width:520px;padding:14px 20px;margin-bottom:14px;border-left-width:6px}
    .feed .fi b{font-size:30px}.feed .fi span{font-size:22px}
    """
    tiles = "".join(f'<div style="display:flex;align-items:center;gap:10px">{tile(g["id"], 64, g["cat"])}<div><div class="t-caption c3" style="font-size:18px">Game {i + 1}</div>'
                    f'<div class="num" style="font-size:26px">{g["me"] if i < 2 else "Live"}{"–" + str(g["opp"]) if i < 2 else ""}</div></div></div>' for i, g in enumerate(GAMES))
    body = f"""<div class="tv">
  <div class="arena" style="top:0;left:420px;right:420px"><img src="assets/posters/snake.webp" alt="" style="object-fit:cover"><span class="note" style="font-size:18px">Meteor (game art)</span></div>
  <div style="position:absolute;left:40px;top:40px" class="tvbug">
    <div class="bug">
      <div class="side me"><span class="lead"></span>{disc(ME, 26)}<span class="t-caption c2">NOV</span><span class="sc" style="font-size:20px" data-me>86</span></div>
      <div class="mid"><span class="t-caption c3" style="line-height:14px">G3</span>{games_dots(7, 3)}</div>
      <div class="side opp"><span class="sc" style="font-size:20px;text-align:left" data-opp>92</span><span class="t-caption c2">MAR</span>{disc(OPP, 26)}<span class="lead"></span></div>
    </div>
    <div class="timer" style="margin-top:6px;width:100%"><i></i></div>
  </div>
  <div class="feed" data-feed style="position:absolute;left:40px;top:220px"></div>
  <div style="position:absolute;right:40px;top:40px;width:340px;display:flex;flex-direction:column;gap:22px"><span class="live" style="align-self:flex-start;height:30px;font-size:18px">Live</span>{tiles}</div>
  <div style="position:absolute;left:40px;bottom:40px">{mini_card(ME, 340, 100)}</div>
  <div style="position:absolute;right:40px;bottom:40px">{mini_card(OPP, 340, 100)}</div>
</div>"""
    return page("4A Score bug: broadcast bug (TV)", (SCREEN, "A", "TV: the game in the middle, the bug and the feed in the left wing, the series in the right wing, both cards at the foot."), body, css, A_JS, tv=True)


# ------------------------------------------------------------------ B: the tug of war
B_JS = SEQ_JS + """
runSeq(function(s,i,still){
  count(document.querySelector('[data-me]'),s.me,still);count(document.querySelector('[data-opp]'),s.opp,still);
  var share=s.me/(s.me+s.opp);document.querySelectorAll('[data-tug]').forEach(function(e){e.style.setProperty('--share',share)});
  document.documentElement.classList.toggle('me-leads',s.me>s.opp);
  var c=document.querySelector('[data-call]');
  if(s.ev.k!=='lead'||s.ev.who==='me'){c.innerHTML='<div class="callw">'+s.ev.text+'</div><div class="calls">'+(s.ev.sub||'')+'</div>';c.classList.remove('pulse');void c.offsetWidth;c.classList.add('pulse')}
  var f=document.querySelector('[data-feed]');var d=document.createElement('div');d.className='feedi';d.innerHTML='<span class="dot '+s.ev.who+'"></span>'+s.ev.text;f.prepend(d);while(f.children.length>4)f.lastChild.remove();
});
"""
B_CSS = FRAME_CSS + """
.tug{position:relative;height:12px;border-radius:6px;overflow:hidden;background:var(--jz-player-opp)}
.tug i{position:absolute;left:0;top:0;bottom:0;width:calc(var(--share,.5) * 100%);background:var(--jz-player-you);transition:width .5s var(--jz-ease)}
.tug b{position:absolute;left:50%;top:-2px;bottom:-2px;width:2px;margin-left:-1px;background:var(--jz-text)}
html.still .tug i{transition:none}
.callout{position:absolute;left:0;right:0;text-align:center;z-index:4}
.callw{font-size:40px;line-height:44px;font-weight:900;font-stretch:125%;color:var(--jz-gold);text-shadow:0 2px 0 rgba(0,0,0,.6)}
.calls{font-size:15px;font-weight:700;color:var(--jz-text);text-shadow:0 1px 3px #000}
.pulse{animation:callp .6s var(--jz-ease) both}
@keyframes callp{from{opacity:0;transform:scale(1.25)}}
.mini-feed .feedi{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700;color:var(--jz-text);background:rgba(6,8,15,.75);padding:3px 8px;border-radius:999px;margin-bottom:4px;width:max-content;margin-left:auto}
.dot{width:8px;height:8px;border-radius:50%}.dot.me{background:var(--jz-player-you)}.dot.opp{background:var(--jz-player-opp)}
"""


def b_phone():
    body = f"""<div class="phone">{STATUS}
  <div style="padding:4px 14px 0">
    <div style="display:flex;align-items:flex-end;justify-content:space-between">
      <div style="display:flex;align-items:center;gap:8px">{disc(ME, 32)}<div><div class="t-caption c2">NovaByte</div><div class="num cg" style="font-size:26px;line-height:28px" data-me>86</div></div></div>
      <div style="text-align:center"><div class="t-caption c3">Game 3 of 3</div>{games_dots(8, 4)}</div>
      <div style="display:flex;align-items:center;gap:8px;text-align:right"><div><div class="t-caption c2">Marlowe</div><div class="num" style="font-size:26px;line-height:28px" data-opp>92</div></div>{disc(OPP, 32)}</div>
    </div>
    <div class="tug" data-tug style="margin-top:8px"><i></i><b></b></div>
    <div class="timer" style="margin-top:6px;height:4px"><i></i></div>
  </div>
  <div class="arena" style="top:142px"><img src="assets/posters/snake.webp" alt=""><span class="note">Meteor (game art)</span></div>
  <div class="callout" data-call style="top:170px"></div>
  <div class="mini-feed" data-feed style="position:absolute;right:12px;top:260px;z-index:4"></div>{HOME}</div>"""
    return page("4B Score bug: tug of war", (SCREEN, "B", "Both scores at the header's ends with a tug-of-war bar between them in the players' colours, the middle line marking even. Your big moments land as a combo word over the arena; everything else is a quiet feed of pills on the right."), body, B_CSS, B_JS)


def b_tv():
    css = B_CSS + """
    .tug{height:28px;border-radius:14px}
    .callw{font-size:110px;line-height:116px}.calls{font-size:34px}
    .mini-feed .feedi{font-size:26px;padding:8px 18px;margin-bottom:10px}.dot{width:16px;height:16px}
    """
    body = f"""<div class="tv">
  <div class="arena" style="top:200px"><img src="assets/posters/snake.webp" alt="" style="object-position:center 40%"><span class="note" style="font-size:18px">Meteor (game art)</span></div>
  <div style="position:absolute;left:60px;right:60px;top:36px">
    <div style="display:flex;align-items:center;justify-content:space-between">
      <div style="display:flex;align-items:center;gap:20px">{disc(ME, 96)}<div><div class="t-heading c2" style="font-size:30px">NovaByte</div><div class="num cg" style="font-size:72px;line-height:76px" data-me>86</div></div></div>
      <div style="text-align:center"><span class="live" style="height:30px;font-size:18px">Live</span><div class="t-heading c3" style="margin:8px 0">Game 3 of 3, Meteor</div>{games_dots(18, 10)}</div>
      <div style="display:flex;align-items:center;gap:20px;text-align:right"><div><div class="t-heading c2" style="font-size:30px">Marlowe</div><div class="num" style="font-size:72px;line-height:76px" data-opp>92</div></div>{disc(OPP, 96)}</div>
    </div>
    <div class="tug" data-tug style="margin-top:16px"><i></i><b></b></div>
  </div>
  <div class="callout" data-call style="top:420px"></div>
  <div class="mini-feed" data-feed style="position:absolute;right:60px;top:250px;z-index:4"></div>
</div>"""
    return page("4B Score bug: tug of war (TV)", (SCREEN, "B", "TV: the tug of war across the top of the screen, the combo word at 110 px over the game."), body, css, B_JS, tv=True)


# ------------------------------------------------------------------ C: the gap
C_JS = SEQ_JS + """
runSeq(function(s,i,still){
  count(document.querySelector('[data-me]'),s.me,still);count(document.querySelector('[data-opp]'),s.opp,still);
  var g=s.me-s.opp,e=document.querySelector('[data-gap]');e.textContent=(g>0?'+':g<0?'−':'')+Math.abs(g);
  document.documentElement.classList.toggle('me-leads',g>0);
  var f=document.querySelector('[data-feed]');f.innerHTML='<span class="feedi"><b class="ev-'+s.ev.who+'">'+s.ev.text+'</b> '+(s.ev.sub||'')+'</span>';
  document.querySelectorAll('[data-log]').forEach(function(l){var d=document.createElement('div');d.className='feedi lg';d.innerHTML='<span class="t">'+['0:31','0:38','0:44','0:49'][i]+'</span><b class="ev-'+s.ev.who+'">'+s.ev.text+'</b><span class="s">'+(s.ev.sub||'')+'</span>';l.prepend(d)});
});
"""
C_CSS = FRAME_CSS + """
.gap{display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 10px;border-radius:999px;font-weight:800;font-variant-numeric:tabular-nums;background:var(--jz-surface-2);color:var(--jz-red)}
.gap:before{content:"";border:6px solid transparent;border-top-color:currentColor;margin-top:6px}
html.me-leads .gap{color:var(--jz-cyan)}
html.me-leads .gap:before{border-top-color:transparent;border-bottom-color:currentColor;margin-top:-6px}
.line{height:34px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;color:var(--jz-text-2);background:var(--jz-bg-raised);border-bottom:1px solid var(--jz-line)}
.line b{font-weight:800;margin-right:4px}
.lg{display:grid;grid-template-columns:70px 1fr;gap:2px 14px;padding:16px 0;border-bottom:1px solid var(--jz-line)}
.lg .t{grid-row:span 2;font-size:24px;color:var(--jz-text-3);font-variant-numeric:tabular-nums;font-weight:700}
.lg b{font-size:30px}.lg .s{font-size:22px;color:var(--jz-text-2);font-weight:600}
"""


def c_phone():
    body = f"""<div class="phone">{STATUS}
  <div style="height:60px;display:flex;align-items:center;gap:10px;padding:0 14px;background:var(--jz-bg)">
    <div><div class="t-caption c3" style="line-height:14px">You</div><div class="num cg" style="font-size:30px;line-height:32px" data-me>86</div></div>
    <span class="gap" data-gap>−6</span>
    <div style="flex:1;padding:0 6px"><div class="timer" style="height:8px"><i></i></div><div class="t-caption c3" style="text-align:center;margin-top:2px">Game 3 of 3</div></div>
    <div style="text-align:right"><div class="t-caption c3" style="line-height:14px">Marlowe</div><div class="num" style="font-size:22px;line-height:32px;color:var(--jz-text-2)" data-opp>92</div></div>
  </div>
  <div class="line" data-feed></div>
  <div class="arena" style="top:141px"><img src="assets/posters/snake.webp" alt=""><span class="note">Meteor (game art)</span></div>{HOME}</div>"""
    return page("4C Score bug: the gap", (SCREEN, "C", "The game header as today, made for a duel: your score big, theirs small, and between them the gap as a chip (cyan arrow up when you lead, red down when behind). One line under the header names the latest event. Least on screen while you play."), body, C_CSS, C_JS)


def c_tv():
    css = C_CSS + ".gap{height:60px;font-size:34px;padding:0 22px}.gap:before{border-width:12px}"
    body = f"""<div class="tv">
  <div class="arena" style="top:0;left:0;right:640px"><img src="assets/posters/snake.webp" alt=""><span class="note" style="font-size:18px">Meteor (game art)</span></div>
  <aside style="position:absolute;right:0;top:0;bottom:0;width:640px;background:var(--jz-bg-raised);border-left:1px solid var(--jz-line);padding:40px">
    <div style="display:flex;justify-content:space-between;align-items:center"><span class="live" style="height:30px;font-size:18px">Live</span><span class="t-heading c3">Game 3 of 3, Meteor</span></div>
    <div style="display:flex;align-items:center;justify-content:space-between;margin-top:30px">
      <div>{disc(ME, 80)}<div class="t-heading c2" style="margin-top:8px">NovaByte</div><div class="num cg" style="font-size:80px;line-height:84px" data-me>86</div></div>
      <span class="gap" data-gap>−6</span>
      <div style="text-align:right"><div style="display:flex;justify-content:flex-end">{disc(OPP, 80)}</div><div class="t-heading c2" style="margin-top:8px">Marlowe</div><div class="num" style="font-size:80px;line-height:84px" data-opp>92</div></div>
    </div>
    <div class="timer" style="margin-top:24px;height:12px;border-radius:6px"><i></i></div>
    <div class="t-heading" style="margin-top:36px">Match log</div>
    <div data-log></div><div data-feed hidden></div>
  </aside>
</div>"""
    return page("4C Score bug: the gap (TV)", (SCREEN, "C", "TV: the game on the left, a commentary panel on the right: both scores, the gap, the timer and a timed match log."), body, css, C_JS, tv=True)


PAGES = {"04-bug-a": a_phone, "04-bug-a-tv": a_tv, "04-bug-b": b_phone, "04-bug-b-tv": b_tv, "04-bug-c": c_phone, "04-bug-c-tv": c_tv}
