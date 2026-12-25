"""Screen 2: Match found and accept (a 10 s countdown, both cards)."""
from kit import *

SCREEN = "2 Match found and accept"

# Shared countdown: 10 → 0, the opponent accepts at 7; still mode shows 7 s left with the opponent's tick.
COUNT_JS = """
(function(){
  var left=10, oppAt=7;
  function draw(){
    document.querySelectorAll('[data-left]').forEach(function(e){e.textContent=left});
    document.querySelectorAll('[data-frac]').forEach(function(e){e.style.setProperty('--frac',left/10)});
    var acc=left<=oppAt;document.documentElement.classList.toggle('opp-ok',acc);
  }
  if(window.STILL){left=7;draw();return}
  draw();
  setInterval(function(){left=left<=0?10:left-1;draw()},1000);
})();
"""

BASE_CSS = """
.oppok{opacity:0;transform:scale(.6);transition:opacity .25s,transform .25s var(--jz-ease)}
html.opp-ok .oppok{opacity:1;transform:none}
html.opp-ok .oppwait{display:none}
html:not(.opp-ok) .oppdone{display:none}
"""


def opp_state(align="left"):
    return (f'<div class="t-caption" style="display:flex;align-items:center;gap:6px;justify-content:{align}">'
            f'<span class="oppwait c3">Waiting for Marlowe</span>'
            f'<span class="oppdone cc" style="display:inline-flex;align-items:center;gap:6px"><span class="tick oppok" style="background:var(--jz-cyan);width:18px;height:18px"></span>Marlowe accepted</span></div>')


# ------------------------------------------------------------------ A: the face-off ring
def dir_a():
    css = BASE_CSS + """
    .stage{position:absolute;inset:0;background:radial-gradient(70% 40% at 0% 20%,color-mix(in srgb,var(--jz-player-you) 22%,transparent),transparent 70%),
      radial-gradient(70% 40% at 100% 80%,color-mix(in srgb,var(--jz-player-opp) 24%,transparent),transparent 70%),linear-gradient(180deg,var(--jz-stage-top),var(--jz-stage-bottom))}
    .ring{position:relative;width:132px;height:132px;margin:0 auto}
    .ring svg{position:absolute;inset:0}
    .ring .arc{stroke-dasharray:377;stroke-dashoffset:calc(377 * (1 - var(--frac,1)));transition:stroke-dashoffset 1s linear}
    html.still .ring .arc{transition:none}
    """
    body = f"""<div class="phone"><div class="stage"></div><div style="position:relative">{STATUS}</div>
  <div style="position:relative;text-align:center;margin-top:18px" class="a-drop">
    <div class="t-caption c2">Ranked, best of 3, Mixed</div>
    <div class="t-display" style="margin-top:2px">Match found</div>
  </div>
  <div style="position:relative;margin:26px 20px 0" class="a-l d2">{mini_card(ME, 350, 112)}</div>
  <div style="position:relative;margin:22px 0" class="a-pop d3" data-frac>
    <div class="ring"><svg viewBox="0 0 132 132"><circle cx="66" cy="66" r="60" fill="none" stroke="var(--jz-surface-2)" stroke-width="6"/>
      <circle class="arc" cx="66" cy="66" r="60" fill="none" stroke="var(--jz-cyan)" stroke-width="6" stroke-linecap="round" transform="rotate(-90 66 66)"/></svg>
      <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">
        <div class="num" style="font-size:52px;line-height:54px;font-stretch:125%;font-weight:900" data-left>10</div><div class="t-caption c3">seconds</div></div>
    </div>
  </div>
  <div style="position:relative;margin:0 20px" class="a-r d4">{mini_card(OPP, 350, 112)}</div>
  <div style="position:relative;margin:14px 20px 0" class="a-fade d5">{opp_state('center')}
    <div class="t-caption c3" style="text-align:center;margin-top:4px">You lead your head-to-head 4–3</div></div>
  <div style="position:absolute;left:20px;right:20px;bottom:40px" class="a-rise d6">
    <div class="btn-gold" style="height:64px;font-size:24px;letter-spacing:.06em"><span class="up">Accept</span></div>
    <div class="btn-quiet" style="text-align:center;margin-top:16px">Decline</div>
  </div>{HOME}</div>"""
    return page("2A Match found: face-off ring", (SCREEN, "A", "Your card above, theirs below, the 10 s as a cyan ring between them (cyan = live, never a win). The opponent's accept lands as a tick; Accept is the one gold thing."), body, css, COUNT_JS)


# ------------------------------------------------------------------ B: the banner drop
def dir_b():
    css = BASE_CSS + """
    .banner{position:relative;margin:24px 0 0;height:92px;background:var(--jz-surface);border-top:2px solid var(--jz-gold);border-bottom:1px solid var(--jz-line);display:flex;flex-direction:column;align-items:center;justify-content:center}
    .drain{position:absolute;left:0;right:0;bottom:0;height:4px;background:var(--jz-surface-2)}
    .drain i{position:absolute;left:0;top:0;bottom:0;width:calc(100% * var(--frac,1));background:var(--jz-cyan);transition:width 1s linear}
    html.still .drain i{transition:none}
    .vs{font-size:34px;font-weight:900;font-stretch:125%;color:var(--jz-text-3)}
    """
    body = f"""<div class="phone">{STATUS}
  <div class="banner a-drop" data-frac>
    <div class="t-caption c2 up" style="letter-spacing:.12em">Ranked</div>
    <div class="t-display up" style="letter-spacing:.04em">Match found</div>
    <div class="drain"><i></i></div>
  </div>
  <div style="display:flex;align-items:center;justify-content:center;gap:6px;margin-top:30px">
    <div class="a-l d2">{full_card(ME, 148)}</div>
    <div class="vs a-pop d4">VS</div>
    <div class="a-r d3">{full_card(OPP, 148)}</div>
  </div>
  <div style="display:flex;justify-content:center;gap:8px;margin-top:22px" class="a-fade d5">
    <span class="chip">Best of 3</span><span class="chip">Mixed</span><span class="chip">Head-to-head 4–3</span></div>
  <div style="margin:18px 20px 0" class="a-fade d6">{opp_state('center')}</div>
  <div style="position:absolute;left:20px;right:20px;bottom:40px" class="a-rise d6" data-frac>
    <div class="btn-gold" style="height:64px;font-size:22px"><span class="up" style="letter-spacing:.06em">Accept</span><span class="num" style="font-size:20px;opacity:.75"><span data-left>10</span>s</span></div>
    <div class="btn-quiet" style="text-align:center;margin-top:16px">Decline</div>
  </div>{HOME}</div>"""
    return page("2B Match found: banner", (SCREEN, "B", "A broadcast banner drops with a draining cyan bar; both full cards side by side with VS; the seconds sit inside the Accept button so the eye needs one place."), body, css, COUNT_JS)


# ------------------------------------------------------------------ C: the arc
def dir_c():
    css = BASE_CSS + """
    .arcwrap{position:relative;height:300px;margin-top:40px}
    .arcwrap svg{position:absolute;left:0;top:0}
    .bolt{stroke:var(--jz-cyan);stroke-width:3;fill:none;stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:420;animation:strike .5s .5s ease-out both,flick 2.2s 1.1s steps(1) infinite}
    @keyframes strike{from{stroke-dashoffset:420}}
    @keyframes flick{0%,92%{opacity:1}94%{opacity:.4}96%{opacity:1}}
    .big{font-size:120px;line-height:120px;font-weight:900;font-stretch:125%}
    .pips{display:flex;gap:6px;justify-content:center}
    .pips i{width:20px;height:6px;border-radius:3px;background:var(--jz-surface-2)}
    .pips i.on{background:var(--jz-cyan)}
    """
    pips = "".join(f'<i data-pip="{i}"></i>' for i in range(10))
    js = COUNT_JS + """
    (function(){function p(){var l=+document.querySelector('[data-left]').textContent;document.querySelectorAll('[data-pip]').forEach(function(e){e.classList.toggle('on',+e.dataset.pip<l)})}
    p();setInterval(p,250)})();
    """
    body = f"""<div class="phone">{STATUS}
  <div style="text-align:center;margin-top:24px" class="a-fade"><div class="t-caption c2">Ranked, best of 3, Mixed</div><div class="t-title" style="margin-top:4px">Opponent found</div></div>
  <div class="arcwrap">
    <svg width="390" height="300" viewBox="0 0 390 300"><path class="bolt" d="M96 70 L150 92 L138 112 L200 132 L186 150 L248 176 L238 196 L294 226"/></svg>
    <div style="position:absolute;left:24px;top:0;text-align:center;width:150px" class="a-l d1">{disc(ME, 112, ME['metal'])}<div class="t-body" style="margin-top:8px">NovaByte</div><div class="t-caption" style="color:var(--jz-tier-volt)">Volt II, 1,342</div></div>
    <div style="position:absolute;right:24px;top:150px;text-align:center;width:150px" class="a-r d2"><div style="display:flex;justify-content:center">{disc(OPP, 112, OPP['metal'])}</div><div class="t-body" style="margin-top:8px">Marlowe</div><div class="t-caption" style="color:var(--jz-tier-volt)">Volt II, 1,377</div></div>
  </div>
  <div style="text-align:center;margin-top:6px" class="a-pop d4"><div class="big num" data-left>10</div><div class="pips" style="margin-top:8px">{pips}</div></div>
  <div style="margin:16px 20px 0" class="a-fade d5">{opp_state('center')}</div>
  <div style="position:absolute;left:20px;right:20px;bottom:40px" class="a-rise d6">
    <div class="btn-gold" style="height:64px;font-size:24px;letter-spacing:.06em"><span class="up">Accept</span></div>
    <div class="btn-quiet" style="text-align:center;margin-top:16px">Decline</div>
  </div>{HOME}</div>"""
    return page("2C Match found: the arc", (SCREEN, "C", "The bolt motif's Arc strikes between the two avatars; the countdown is a huge numeral over ten pips. Lightest to build: avatars, not cards, and stage 1's Arc."), body, css, js)


PAGES = {"02-found-a": dir_a, "02-found-b": dir_b, "02-found-c": dir_c}
