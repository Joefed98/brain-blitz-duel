"""Round 3: Joe's final picks with four changes. Match found A with the opponent's card clear of the diagonal, the
tale of the tape (A's layout on B's background), the sided event line with round 1's Overcharge callout, and the
career page with a slight gradient behind each tab. Phone pages draw at 375×667 and 390×844."""
from kit import *
import r2_found as f2
import r2_bug as b2
import r2_career as c2
from s3_vs import VS_BG

SCREEN = "Round 3: Joe's final picks"
OUTDIR = "round-3"
BOTH = [[375, 667], [390, 844]]
SIZES = {"r3-found": BOTH, "r3-bug": BOTH, "r3-career": BOTH}
STATES = {"r3-found": ["found", "accepted", "tape"], "r3-bug": ["combo", "lead", "overcharge", "theirs", "quiet"],
          "r3-career": ["overview", "games", "rivals"], "r3-tape-tv": [None]}

# ------------------------------------------------------------------ 1+2: Match found (A, the cut) into the tape
LAYOUT_JS = """
window.layout=function(){
  var ph=document.querySelector('.phone'),W=ph.clientWidth,H=ph.clientHeight,pr=ph.getBoundingClientRect();
  var hdr=document.getElementById('hdr').getBoundingClientRect(),btn=document.getElementById('btns').getBoundingClientRect();
  var top0=hdr.bottom-pr.top+14,bot=btn.top-pr.top-14,M=16,CW=156,CH=234,TARGET=32;
  var dx=-0.55*W,dy=H,dl=Math.hypot(dx,dy);dx/=dl;dy/=dl;var nx=dy,ny=-dx; // n points to the lower-right (the opponent's side)
  function rect(x,y,w,h){return [[x,y],[x+w,y],[x,y+h],[x+w,y+h]]}
  var best=null;
  for(var s=1;s>=0.5;s-=0.01){
    var w=CW*s,h=CH*s,me=[M,top0],op=[W-M-w,bot-h];
    var A=[me[0]+w,me[1]+h],B=[op[0],op[1]],mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2;
    var dist=function(p){return (p[0]-mx)*nx+(p[1]-my)*ny};
    var c1=Math.min.apply(null,rect(me[0],me[1],w,h).map(function(p){return -dist(p)}));
    var c2=Math.min.apply(null,rect(op[0],op[1],w,h).map(function(p){return dist(p)}));
    best={s:s,w:w,h:h,me:me,op:op,mx:mx,my:my,clear:Math.min(c1,c2)};
    if(best.clear<TARGET)continue;
    // VS sits on the line between the cards: at least 8 px clear of both, shrinking its type first (32 to 20 px)
    var vs=document.getElementById('vs');best.vsgap=-1;
    for(var fs=32;fs>=20;fs--){vs.style.fontSize=fs+'px';var vw=vs.offsetWidth,vh=vs.offsetHeight;
      var vx0=mx-vw/2,vy0=my-vh/2,vx1=mx+vw/2,vy1=my+vh/2;
      var gap=function(r){var gx=Math.max(r[0]-vx1,vx0-(r[0]+w),0),gy=Math.max(r[1]-vy1,vy0-(r[1]+h),0);return Math.hypot(gx,gy)};
      best.vsgap=Math.min(gap(me),gap(op));best.fs=fs;if(best.vsgap>=14)break}
    if(best.vsgap>=14)break;
  }
  window.CLEARANCE=Math.round(best.clear*10)/10+' px from the line, VS '+Math.round(best.vsgap*10)/10+' px clear at '+best.fs+' px, cards at '+Math.round(best.w)+'×'+Math.round(best.h);
  function put(id,x,y,sc){var e=document.getElementById(id);e.style.left=x+'px';e.style.top=y+'px';if(sc)e.style.transform='scale('+sc+')'}
  put('cme',best.me[0],best.me[1],best.s);put('copp',best.op[0],best.op[1],best.s);
  var L=document.getElementById('gline');var t0=-best.my/dy,t1=(H-best.my)/dy;
  L.setAttribute('x1',best.mx+dx*t0);L.setAttribute('y1',0);L.setAttribute('x2',best.mx+dx*t1);L.setAttribute('y2',H);
  L.parentNode.setAttribute('viewBox','0 0 '+W+' '+H);
  var vs=document.getElementById('vs');vs.style.left=best.mx+'px';vs.style.top=best.my+'px';
  // the ring: top right, above the opponent's card, on the opponent's side of the line
  var lx=function(y){return best.mx+dx*(y-best.my)/dy};
  var rs=Math.min(1,(best.op[1]-top0-16)/112);
  while(rs>0.6&&(W-M-112*rs)-lx(top0+2+112*rs)<16)rs-=0.01;
  var rw=112*rs;put('ring',W-M-rw,top0+2,rs);
  // the status: under your card, on your side of the line
  put('status',20,best.me[1]+best.h+14);
  document.getElementById('status').style.width=(best.mx-40)+'px';
};
window.addEventListener('resize',function(){layout()});
document.addEventListener('DOMContentLoaded',function(){layout()});
"""

FOUND_CSS = f2.BASE + """
#cme,#copp,#ring{position:absolute;transform-origin:top left}
#vs{position:absolute;transform:translate(-50%,-50%);font-size:32px;line-height:1;white-space:nowrap}
#status{position:absolute}
.gl{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.L-tape .vsbg{position:absolute;inset:0}
"""


def found():
    body = f"""<div class="phone">
  <div class="L L-found"><div class="vsbg"></div><svg class="gl a-fade d3"><line id="gline" stroke="var(--jz-gold)" stroke-width="2" opacity=".5"/></svg>
    <div style="position:relative">{STATUS}</div>
    <div id="hdr" style="position:relative;margin:6px 20px 0" class="a-drop"><div class="t-caption c2">Ranked, best of 3, Mixed</div><div class="t-display">Match found</div></div>
    <div id="cme"><div class="a-l d1">{full_card(ME, 156)}</div></div>
    <div id="copp"><div class="a-r d2">{full_card(OPP, 156)}</div></div>
    <div id="ring"><div class="a-pop d3">{f2.ring()}</div></div>
    <div id="vs" class="vsmark">VS</div>
    <div id="status" class="a-fade d5">{f2.status_lines()}
      <div class="t-caption c3" style="margin-top:8px">Head-to-head</div><div class="num" style="font-size:24px"><span class="cg">4</span><span class="c3">–</span>3</div></div>
    <div id="btns" style="position:absolute;left:0;right:0;bottom:0;height:156px">{f2.buttons()}</div>
  </div>
  <div class="L L-tape"><div class="vsbg"></div><div style="position:relative">{STATUS}
    <div style="text-align:center;margin:4px 0 10px" class="a-fade"><div class="t-caption c2 up" style="letter-spacing:.12em">Tale of the tape</div></div>
    {f2.tape_block()}</div>{f2.countdown_foot()}<div class="surge"></div></div>
  {f2.game_start()}{HOME}</div>"""
    return page("Round 3: Match found, A (the cut)", (SCREEN, "1+2", "Match found A, laid out for the screen it's on: both cards the same size (smaller on a 667 px phone), the opponent's card low enough that no part of either card comes within 32 px of the gold line (the label's measured figure, per size, is in the screenshot log). The tale of the tape keeps A's layout on B's background. Then game 1."),
                body, FOUND_CSS, LAYOUT_JS + f2.SEQ_JS, states=STATES["r3-found"], default_state="found")


def tape_tv():
    html = f2.tape_tv()
    html = html.replace('<div class="tv" style="background:linear-gradient(180deg,var(--jz-stage-top),var(--jz-stage-bottom))">', '<div class="tv"><div class="vsbg"></div>')
    html = html.replace("</style>", VS_BG + "</style>", 1)
    html = html.replace("<title>2+3 TV: the tale of the tape</title>", "<title>Round 3: the tale of the tape (TV)</title>")
    html = html.replace("<b>Round 2: 2+3 Match found, into the tale of the tape · Direction TV</b>", f"<b>{SCREEN} · TV</b>")
    return html


# ------------------------------------------------------------------ 3: the sided line, with round 1's Overcharge callout
BUG_JS = """
var EV={opp:{me:86,opp:92,who:'opp',k:'lead',w:'Marlowe takes the lead',s:'by 6'},
 combo:{me:98,opp:96,who:'me',k:'combo',w:'CHARGED',s:'Combo ×3, +12'},
 lead:{me:112,opp:104,who:'me',k:'lead',w:'Lead change',s:'You’re ahead by 8'},
 overcharge:{me:128,opp:109,who:'me',k:'oc',w:'Overcharge',s:'Double points, 8 s'},
 quiet:{me:131,opp:113,who:null}};EV.theirs=EV.opp;
var ICON={lead:'<svg viewBox="0 0 16 12" width="15" height="11"><path d="M1 11 6 6l3 3 6-7M11 2h4v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 combo:'<span style="font-weight:900;font-size:12px">×3</span>'};
function render(e){
  if(e.k==='oc')return '<div class="ocline"><span class="ocw">'+e.w+'</span><span class="ocs">Double points · 8s</span></div>';
  var ic='<span class="ic">'+ICON[e.k]+'</span>',t='<b class="ev-'+e.who+'">'+e.w+'</b><span>'+e.s+'</span>',r='<span class="rule"></span>';
  return '<div class="ev '+e.who+'">'+(e.who==='opp'?r+t+ic:ic+t+r)+'</div>';
}
function show(e,live){
  document.querySelectorAll('[data-me]').forEach(function(x){x.textContent=e.me});document.querySelectorAll('[data-opp]').forEach(function(x){x.textContent=e.opp});
  document.querySelectorAll('[data-tug]').forEach(function(x){x.style.setProperty('--share',e.me/(e.me+e.opp))});
  var slot=document.querySelector('[data-line]');slot.innerHTML='';if(!e.who)return;
  var d=document.createElement('div');d.className='hold'+(live?(e.k==='oc'?' live-oc':' live'):'');d.innerHTML=render(e);slot.appendChild(d);
}
window.onState=function(s){if(window.STILL||location.hash)show(EV[s],false)};
(function(){if(window.STILL||location.hash)return;var order=['opp','combo','lead','overcharge','quiet'],i=0;
  (function next(){var k=order[i];show(EV[k],true);i=(i+1)%order.length;setTimeout(next,k==='overcharge'?8600:3200)})()})();
"""
BUG_CSS = b2.CSS + """
.slot{height:30px}
.ocline{display:flex;align-items:center;justify-content:center;gap:10px;height:30px;white-space:nowrap;padding:0 10px}
.ocw{font-size:28px;line-height:30px;font-weight:800;font-stretch:100%;color:var(--jz-gold);text-transform:uppercase;letter-spacing:.01em}
.ocs{font-size:15px;line-height:20px;font-weight:700;color:var(--jz-text)}
.live-oc .ocline{animation:callp .6s var(--jz-ease) both}
.hold{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
.hold.live{animation:evlife 2.6s linear both}
.hold.live-oc{animation:oclife 8.6s linear both}
@keyframes oclife{0%{opacity:0}3%{opacity:1}93%{opacity:1}100%{opacity:0}}
.ev{width:100%;display:flex;align-items:center;gap:7px;padding:0 14px;font-size:14px;font-weight:600;color:var(--jz-text-2)}
.ev .ic{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:20px;padding:0 4px;border-radius:999px;background:var(--jz-surface-2);color:var(--jz-gold)}
.ev.opp .ic{color:var(--jz-player-opp)}
.ev b{font-weight:800}.ev .rule{flex:1;height:1px;background:var(--jz-line)}
.callout{text-align:center}
.callw{font-size:40px;line-height:44px;font-weight:900;font-stretch:125%;color:var(--jz-gold)}
.calls{font-size:15px;line-height:18px;font-weight:700;color:var(--jz-text)}
.live-oc .callout{animation:callp .6s var(--jz-ease) both}
@keyframes callp{from{opacity:0;transform:scale(1.25)}}
"""


def bug():
    body = f"""<div class="phone" style="display:flex;flex-direction:column">{STATUS}{b2.topbar()}
  <div class="slot" data-line></div>
  <div class="arena" style="position:relative;flex:1"><img src="assets/posters/snake.webp" alt=""></div>{HOME}</div>"""
    return page("Round 3: score bug, the sided line", (SCREEN, "3", "B's bar over round 2's 30 px slot, always reserved, so the arena (Meteor's art as a stand-in) never moves and is never shorter than round 2's. Overcharge is the one event that fills the slot: OVERCHARGE in big gold capitals (Archivo 800, as tall as 30 px allows) with “Double points · 8s” beside it on one line, held for the 8 s window. Every other event is round 2's sided line, fading after 2 s."),
                body, BUG_CSS, BUG_JS, states=STATES["r3-bug"], default_state="overcharge")


# ------------------------------------------------------------------ 4: the career page with a gradient per tab
TAB_CSS = """
.phone{transition:background .3s}
html[data-state=overview] .phone{background:radial-gradient(130% 55% at 50% 0%,color-mix(in srgb,var(--jz-tier-volt) 11%,var(--jz-bg)),var(--jz-bg) 75%)}
html[data-state=games] .phone{background:radial-gradient(130% 55% at 50% 0%,color-mix(in srgb,var(--jz-cyan) 10%,var(--jz-bg)),var(--jz-bg) 75%)}
html[data-state=rivals] .phone{background:radial-gradient(130% 55% at 50% 0%,color-mix(in srgb,var(--jz-tier-storm) 12%,var(--jz-bg)),var(--jz-bg) 75%)}
"""


def career():
    html = c2.career()
    html = html.replace("</style>", TAB_CSS + "</style>", 1)
    html = html.replace("<title>7: Career, C's top over A</title>", "<title>Round 3: career, a gradient per tab</title>")
    html = html.replace(f"<b>{c2.SCREEN} · Direction A</b>", f"<b>{SCREEN} · 4</b>Career as drawn in round 2, with a slight gradient behind each tab (Overview the Volt gold, Games cyan, Rivals Storm violet, at most 12 % at the top over --jz-bg, fading out by three quarters down). Every line keeps 4.5:1 on the lightest point. ")
    return html


PAGES = {"r3-found": found, "r3-tape-tv": tape_tv, "r3-bug": bug, "r3-career": career}
