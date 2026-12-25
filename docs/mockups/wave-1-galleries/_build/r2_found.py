"""Round 2, screens 2+3 as one: Match found (03 A's split, 02 B's cards, 02 A's ring and tick) → accepted →
03 B's tale of the tape (about 4 s, counting into game 1) → game 1 starting. One animated page a direction."""
from kit import *
from s3_vs import tape_rows, form, H2H_LAST, VS_BG, G1, FORM_ME, FORM_OPP

SCREEN = "Round 2: 2+3 Match found, into the tale of the tape"
OUTDIR = "round-2"
ST = ["found", "accepted", "tape", "start"]
STATES = {"r2-found-a": ST, "r2-found-b": ST, "r2-tape-tv": [None]}

# The timeline: found (ring from 10, Marlowe accepts at 7), you accept, both in, the tape for 4 s, then game 1.
SEQ_JS = """
(function(){
  var ring=10,gc=4,timers=[];
  function draw(){document.querySelectorAll('[data-left]').forEach(function(e){e.textContent=ring});
    document.querySelectorAll('[data-frac]').forEach(function(e){e.style.setProperty('--frac',ring/10)});
    document.querySelectorAll('[data-gc]').forEach(function(e){e.textContent=gc})}
  var still={found:[7,true,false,4],accepted:[6,true,true,4],tape:[6,true,true,3],start:[6,true,true,0]};
  function fix(s){var v=still[s];ring=v[0];gc=v[3];draw();var h=document.documentElement.classList;h.toggle('opp-ok',v[1]);h.toggle('me-ok',v[2])}
  window.onState=function(s){if(window.STILL||location.hash)fix(s)};
  if(window.STILL||location.hash)return;
  function at(ms,f){timers.push(setTimeout(f,ms))}
  function run(){
    var h=document.documentElement.classList;h.remove('opp-ok','me-ok');ring=10;gc=4;draw();setState('found');
    for(var i=1;i<=4;i++)(function(i){at(i*1000,function(){ring=10-i;draw()})})(i);
    at(3000,function(){h.add('opp-ok')});
    at(4200,function(){h.add('me-ok');setState('accepted')});
    at(5600,function(){setState('tape')});
    for(var j=1;j<=4;j++)(function(j){at(5600+j*1000,function(){gc=4-j;draw()})})(j);
    at(9600,function(){setState('start')});
    at(12600,function(){timers=[];run()});
  }
  run();
})();
"""

BASE = VS_BG + """
.L{position:absolute;inset:0;display:none}
html[data-state=found] .L-found,html[data-state=accepted] .L-found,html[data-state=tape] .L-tape,html[data-state=start] .L-start{display:block}
.ring{position:relative;width:112px;height:112px}
.ring svg{position:absolute;inset:0}
.ring .arc{stroke-dasharray:327;stroke-dashoffset:calc(327 * (1 - var(--frac,1)));transition:stroke-dashoffset 1s linear}
.oppok{display:none}html.opp-ok .oppok{display:inline-flex}html.opp-ok .oppwait{display:none}
.meok{display:none}html.me-ok .meok{display:flex}html.me-ok .meacc{display:none}
.trow{display:grid;grid-template-columns:1fr 112px 1fr;align-items:center;min-height:42px;border-bottom:1px solid var(--jz-line)}
.ta,.tb{font-weight:800;font-size:16px;font-variant-numeric:tabular-nums;display:flex;gap:3px}
.ta{justify-content:flex-start}.tb{justify-content:flex-end;text-align:right}
.tl{text-align:center;font-size:13px;font-weight:600;color:var(--jz-text-3)}
.h2h{display:flex;align-items:center;justify-content:center;gap:14px;padding:12px;border-radius:16px;background:var(--jz-cyan-panel)}
.gcount{font-size:28px;font-weight:900;font-stretch:125%;font-variant-numeric:tabular-nums;color:var(--jz-text)}
.surge{position:absolute;inset:0;background:var(--jz-gold);pointer-events:none;opacity:0;animation:flash .7s ease-out both}
@keyframes flash{0%{opacity:0}30%{opacity:.4}100%{opacity:0}}
.big{animation:bigin .7s var(--jz-ease) both}
@keyframes bigin{from{opacity:0;transform:scale(.6)}}
"""


def ring():
    return f"""<div class="ring" data-frac><svg viewBox="0 0 112 112"><circle cx="56" cy="56" r="52" fill="none" stroke="var(--jz-surface-2)" stroke-width="6"/>
  <circle class="arc" cx="56" cy="56" r="52" fill="none" stroke="var(--jz-cyan)" stroke-width="6" stroke-linecap="round" transform="rotate(-90 56 56)"/></svg>
  <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">
    <div class="num" style="font-size:42px;line-height:44px;font-stretch:125%;font-weight:900" data-left>10</div><div class="t-caption c3">seconds</div></div></div>"""


def status_lines():
    return ('<div class="t-caption" style="display:flex;flex-direction:column;gap:6px">'
            '<span style="display:flex;align-items:center;gap:6px"><span class="oppwait c3">Waiting for Marlowe</span>'
            '<span class="oppok cc" style="align-items:center;gap:6px"><span class="tick" style="background:var(--jz-cyan);width:18px;height:18px"></span>Marlowe accepted</span></span>'
            '<span class="meok cc" style="align-items:center;gap:6px"><span class="tick" style="background:var(--jz-cyan);width:18px;height:18px"></span>You accepted</span></div>')


def buttons():
    return """<div style="position:absolute;left:20px;right:20px;bottom:40px">
  <div class="meacc"><div class="btn-gold" style="height:64px;font-size:24px;letter-spacing:.06em"><span class="up">Accept</span></div>
    <div class="btn-quiet" style="text-align:center;margin-top:16px">Decline</div></div>
  <div class="meok" style="flex-direction:column;align-items:center"><div class="btn-sec" style="width:100%;height:64px;color:var(--jz-cyan)">Both in, starting</div><div style="height:36px"></div></div>
</div>"""


def tape_block():
    return f"""<div style="display:flex;gap:10px;margin:0 16px">
    <div class="a-l">{mini_card(ME, 174, 84, rating=False)}</div><div class="a-r">{mini_card(OPP, 174, 84, rating=False)}</div></div>
  <div style="margin:8px 20px 0">{tape_rows()}</div>
  <div class="h2h a-pop d9" style="margin:12px 20px 0"><div style="display:flex;gap:4px">{form(H2H_LAST, 18)}</div>
    <div><div class="t-caption cc" style="font-weight:800">Head-to-head</div><div class="num" style="font-size:24px"><span class="cg">4</span>–3</div></div></div>"""


def game_start():
    return f"""<div class="L L-start"><div class="vsbg"></div><div style="position:relative">{STATUS}</div>
  <div style="position:relative;text-align:center;margin-top:150px">
    <div class="t-caption c2 a-fade">Game 1 of 3</div>
    <div class="big" style="display:flex;justify-content:center;margin-top:18px">{tile(G1['id'], 168, G1['cat'])}</div>
    <div class="t-moment a-rise d3" style="margin-top:20px">{G1['name']}</div>
    <div class="t-label c2 a-fade d5" style="margin-top:6px">Word game</div>
    <div class="t-caption c3 a-fade d7" style="margin-top:40px">The round intro takes over from here</div>
  </div></div>"""


def countdown_foot():
    return (f'<div style="position:absolute;left:20px;right:20px;bottom:40px;display:flex;justify-content:space-between;align-items:center" class="a-fade d10">'
            f'<div style="display:flex;align-items:center;gap:10px">{tile(G1["id"], 44, G1["cat"])}<div><div class="t-caption c3">Game 1 of 3</div><div class="t-body">{G1["name"]}</div></div></div>'
            f'<div style="text-align:right"><div class="t-caption c3">Starts in</div><div class="gcount" data-gc>4</div></div></div>')


# ------------------------------------------------------------------ A: the cut
def dir_a():
    css = BASE + ".split{position:absolute;inset:0;background:linear-gradient(118deg,transparent 49.6%,var(--jz-gold) 49.8%,var(--jz-gold) 50.2%,transparent 50.4%);opacity:.5}"
    body = f"""<div class="phone">
  <div class="L L-found"><div class="vsbg"></div><div class="split"></div><div style="position:relative">{STATUS}</div>
    <div style="position:relative;margin:10px 20px 0" class="a-drop"><div class="t-caption c2">Ranked, best of 3, Mixed</div><div class="t-display">Match found</div></div>
    <div style="position:absolute;left:16px;top:150px" class="a-l d1">{full_card(ME, 156)}</div>
    <div style="position:absolute;right:16px;top:376px" class="a-r d2">{full_card(OPP, 156)}</div>
    <div style="position:absolute;right:38px;top:196px" class="a-pop d3">{ring()}</div>
    <div class="vsmark a-pop d4" style="position:absolute;left:196px;top:318px;font-size:44px">VS</div>
    <div style="position:absolute;left:24px;top:420px;width:160px" class="a-fade d5">{status_lines()}
      <div class="t-caption c3" style="margin-top:10px">Head-to-head</div><div class="num" style="font-size:26px"><span class="cg">4</span><span class="c3">–</span>3</div></div>
    {buttons()}
  </div>
  <div class="L L-tape"><div style="position:absolute;inset:0;background:var(--jz-bg)"></div><div style="position:relative">{STATUS}
    <div style="text-align:center;margin:4px 0 10px" class="a-fade"><div class="t-caption c2 up" style="letter-spacing:.12em">Tale of the tape</div></div>
    {tape_block()}</div>{countdown_foot()}<div class="surge"></div></div>
  {game_start()}{HOME}</div>"""
    return page("2+3 A: the cut", (SCREEN, "A", "Match found on 03 A's split with 02 B's cards, 02 A's ring and Marlowe's tick; Accept. When both are in, a soft gold flash cuts to the tale of the tape, which counts 4, 3, 2, 1 into game 1. Each step is its own frame, so the build is four simple screens."), body, css, SEQ_JS, states=ST, default_state="found")


# ------------------------------------------------------------------ B: the cards travel
def dir_b():
    css = BASE + """
    .mv{position:absolute;transition:transform .8s var(--jz-ease),opacity .5s var(--jz-ease);transform-origin:top left}
    .cme{left:16px;top:150px}.copp{left:218px;top:376px}
    html[data-state=tape] .cme,html[data-state=start] .cme{transform:translate(4px,-70px) scale(.56)}
    html[data-state=tape] .copp,html[data-state=start] .copp{transform:translate(65px,-296px) scale(.56)}
    html[data-state=start] .cme,html[data-state=start] .copp{opacity:0}
    .line{position:absolute;left:194px;top:-80px;width:2px;height:1000px;background:var(--jz-gold);opacity:.5;transform:rotate(28deg);transition:transform .8s var(--jz-ease),top .8s var(--jz-ease),height .8s var(--jz-ease)}
    html[data-state=tape] .line,html[data-state=start] .line{transform:none;top:228px;height:268px;opacity:.35}
    html[data-state=start] .line{opacity:0}
    .found-only{transition:opacity .35s}
    html[data-state=tape] .found-only,html[data-state=start] .found-only{opacity:0;pointer-events:none}
    .tape-only{opacity:0;transition:opacity .5s .5s}
    html[data-state=tape] .tape-only{opacity:1}
    .tape-only .trow{opacity:0;transform:translateY(8px);transition:opacity .35s,transform .35s var(--jz-ease)}
    html[data-state=tape] .tape-only .trow{opacity:1;transform:none}
    .tape-only .trow:nth-child(1){transition-delay:.7s}.tape-only .trow:nth-child(2){transition-delay:.8s}.tape-only .trow:nth-child(3){transition-delay:.9s}
    .tape-only .trow:nth-child(4){transition-delay:1s}.tape-only .trow:nth-child(5){transition-delay:1.1s}.tape-only .trow:nth-child(6){transition-delay:1.2s}
    .trow .tl{background:var(--jz-bg)}
    """
    tape = tape_rows().replace(' a-rise', ' x').replace('class="trow ', 'class="trow ')
    body = f"""<div class="phone"><div class="vsbg"></div><div class="line"></div>
  <div style="position:relative">{STATUS}</div>
  <div class="found-only" style="position:relative;margin:10px 20px 0"><div class="t-caption c2">Ranked, best of 3, Mixed</div><div class="t-display">Match found</div></div>
  <div class="tape-only" style="position:absolute;left:0;right:0;top:56px;text-align:center"><div class="t-caption c2 up" style="letter-spacing:.12em">Tale of the tape</div></div>
  <div class="mv cme">{full_card(ME, 156)}</div><div class="mv copp">{full_card(OPP, 156)}</div>
  <div class="found-only">
    <div style="position:absolute;right:38px;top:196px">{ring()}</div>
    <div class="vsmark" style="position:absolute;left:196px;top:318px;font-size:44px">VS</div>
    <div style="position:absolute;left:24px;top:420px;width:160px">{status_lines()}
      <div class="t-caption c3" style="margin-top:10px">Head-to-head</div><div class="num" style="font-size:26px"><span class="cg">4</span><span class="c3">–</span>3</div></div>
    {buttons()}
  </div>
  <div class="tape-only" style="position:absolute;left:20px;right:20px;top:228px">{tape}
    <div class="h2h" style="margin-top:14px"><div style="display:flex;gap:4px">{form(H2H_LAST, 18)}</div>
      <div><div class="t-caption cc" style="font-weight:800">Head-to-head</div><div class="num" style="font-size:24px"><span class="cg">4</span>–3</div></div></div></div>
  <div class="tape-only">{countdown_foot()}</div>
  {game_start().replace('<div class="vsbg"></div>', '')}{HOME}</div>"""
    return page("2+3 B: the cards travel", (SCREEN, "B", "One continuous scene: when both accept, the two cards slide up and shrink into the tape's header while the gold diagonal swings upright to become the tape's centre line and the rows read in; then the cards step aside for game 1. Nothing cuts; more motion work to build."), body, css, SEQ_JS, states=ST, default_state="found")


# ------------------------------------------------------------------ the TV tale of the tape
def tape_tv():
    css = """
    .trow{display:grid;grid-template-columns:1fr 260px 1fr;align-items:center;min-height:84px;border-bottom:1px solid var(--jz-line)}
    .ta,.tb{font-weight:800;font-size:32px;font-variant-numeric:tabular-nums;display:flex;gap:6px;white-space:nowrap}
    .ta{justify-content:flex-end;padding-right:40px}.tb{justify-content:flex-start;padding-left:40px}
    .tl{text-align:center;font-size:24px;font-weight:600;color:var(--jz-text-3)}
    """
    js = """(function(){var n=4,e=document.querySelector('[data-gc]');if(window.STILL){e.textContent=3;return}
      setInterval(function(){n=n<=1?4:n-1;e.textContent=n},1000)})();"""
    body = f"""<div class="tv" style="background:linear-gradient(180deg,var(--jz-stage-top),var(--jz-stage-bottom))">
  <div style="position:absolute;left:0;right:0;top:40px;text-align:center" class="a-fade"><span class="live">Live</span><span class="t-title up" style="margin-left:14px;letter-spacing:.12em">Tale of the tape</span></div>
  <div style="position:absolute;left:70px;top:130px" class="a-l d1">{full_card(ME, 380)}</div>
  <div style="position:absolute;right:70px;top:130px" class="a-r d1">{full_card(OPP, 380)}</div>
  <div style="position:absolute;left:520px;right:520px;top:140px">{tape_rows(2)}
    <div class="a-pop d9" style="display:flex;align-items:center;justify-content:center;gap:24px;margin-top:30px;padding:20px;border-radius:16px;background:var(--jz-cyan-panel)">
      <div style="display:flex;gap:6px">{form(H2H_LAST, 30)}</div><div class="num" style="font-size:52px"><span class="cg">4</span>–3</div></div>
  </div>
  <div style="position:absolute;left:0;right:0;bottom:60px;display:flex;justify-content:center;align-items:center;gap:30px" class="a-fade d10">
    {tile(G1['id'], 90, G1['cat'])}<div><div class="t-heading c3">Game 1 of 3</div><div class="t-moment" style="font-size:44px;line-height:48px">{G1['name']}</div></div>
    <div style="margin-left:40px;text-align:center"><div class="t-heading c3">Starts in</div><div class="num" style="font-size:72px;line-height:76px;font-weight:900" data-gc>4</div></div></div>
</div>"""
    return page("2+3 TV: the tale of the tape", (SCREEN, "TV", "The tale of the tape on the TV for its 4 s: full cards flanking the rows, the meetings, and game 1 counting in at the foot."), body, css, js, tv=True)


PAGES = {"r2-found-a": dir_a, "r2-found-b": dir_b, "r2-tape-tv": tape_tv}
