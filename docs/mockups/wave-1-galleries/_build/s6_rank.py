"""Screen 6: the rank-up and rank-down moments (tier crossing, division up, the kind drop). Three states a page."""
from kit import *

SCREEN = "6 Rank-up and rank-down"
ST = ["tier", "division", "drop"]
STATES = {s: ST for s in ["06-rank-a", "06-rank-b", "06-rank-c"]}

SHOW_CSS = """
.st{display:none}
html[data-state=tier] .st-tier,html[data-state=division] .st-division,html[data-state=drop] .st-drop{display:block}
.bar{height:8px;border-radius:4px;background:var(--jz-surface-2);overflow:hidden;position:relative}
.bar i{position:absolute;left:0;top:0;bottom:0;background:var(--c,var(--jz-tier-volt));transform-origin:left;animation:grow 1s .9s var(--jz-ease) both}
"""
COUNT_JS = """
window.onState=function(){document.querySelectorAll('[data-count]').forEach(function(el){
  if(!el.offsetParent)return;var to=+el.dataset.count,from=+el.dataset.from,t0=null;
  if(window.STILL){el.textContent=to.toLocaleString('en-GB');return}
  el.textContent=from.toLocaleString('en-GB');
  setTimeout(function(){requestAnimationFrame(function f(t){t0=t0||t;var k=Math.min(1,(t-t0)/800);el.textContent=Math.round(from+(to-from)*k).toLocaleString('en-GB');if(k<1)requestAnimationFrame(f)})},500)})};
"""
CONT = '<div style="position:absolute;left:20px;right:20px;bottom:40px"><div class="btn-sec">Continue</div></div>'


def rating(frm, to, size=40):
    return f'<span class="num" style="font-size:{size}px" data-count="{to}" data-from="{frm}">{to:,}</span>'


# ------------------------------------------------------------------ A: the forge
def a_phone():
    css = SHOW_CSS + """
    .spot{position:absolute;inset:0;background:radial-gradient(60% 45% at 50% 30%,color-mix(in srgb,var(--tc) 26%,transparent),transparent 70%),linear-gradient(180deg,var(--jz-stage-top),var(--jz-stage-bottom))}
    .surge{position:absolute;inset:0;background:var(--jz-gold);opacity:0;animation:flash 1s .55s ease-out both;pointer-events:none}
    @keyframes flash{0%{opacity:0}25%{opacity:.55}100%{opacity:0}}
    .old{position:absolute;left:50%;top:150px;margin-left:-70px;animation:shatter .6s .15s ease-in both}
    @keyframes shatter{0%{opacity:1;transform:none}100%{opacity:0;transform:scale(1.4);filter:blur(6px)}}
    html.still .old{display:none}
    .new{animation:strike .7s .6s var(--jz-ease) both}
    @keyframes strike{from{opacity:0;transform:translateY(-30px) scale(.7)}}
    .ray{position:absolute;left:50%;top:110px;width:2px;height:260px;margin-left:-1px;background:linear-gradient(180deg,transparent,var(--tc),transparent);opacity:.5;transform-origin:50% 130px}
    .pips{display:flex;gap:10px;justify-content:center}
    .pips i{width:18px;height:18px;transform:rotate(45deg);border:2px solid var(--jz-tier-volt);border-radius:3px}
    .pips i.on{background:var(--jz-tier-volt)}
    .pips i.lit{animation:litup .5s 1s var(--jz-ease) both}
    @keyframes litup{from{background:transparent;transform:rotate(45deg) scale(1.6)}}
    """
    rays = "".join(f'<span class="ray a-fade d7" style="transform:rotate({a}deg)"></span>' for a in range(0, 180, 30))
    body = f"""<div class="phone">
  <div class="st st-tier" style="position:absolute;inset:0;--tc:var(--jz-tier-surge)">
    <div class="spot"></div>{rays}<div class="old">{emblem('volt', 140)}</div><div class="surge"></div>
    <div style="position:relative">{STATUS}</div>
    <div style="position:relative;text-align:center;margin-top:20px" class="a-fade d8"><div class="t-caption c2 up" style="letter-spacing:.14em">New tier</div></div>
    <div style="position:relative;display:flex;justify-content:center;margin-top:24px" class="new">{emblem('surge', 190)}</div>
    <div style="position:relative;text-align:center;margin-top:18px" class="a-rise d9">
      <div class="t-moment" style="color:var(--jz-tier-surge)">Surge III</div>
      <div style="margin-top:6px">{rating(1488, 1503)}<span class="cc num" style="font-size:20px;margin-left:8px">+15</span></div>
      <div class="t-label c2" style="margin-top:8px">You’re in the top 24% of rated players</div>
    </div>
    <div style="position:relative;margin:26px 40px 0" class="a-fade d10"><div class="bar" style="--c:var(--jz-tier-surge)"><i style="width:2%"></i></div>
      <div class="t-caption c2" style="display:flex;justify-content:space-between;margin-top:6px"><span>Surge III</span><span>147 to Surge II</span></div></div>
    <div style="position:absolute;left:20px;right:20px;bottom:40px" class="a-rise d10"><div class="btn-gold" style="height:60px">Continue</div></div>
  </div>
  <div class="st st-division" style="position:absolute;inset:0;--tc:var(--jz-tier-volt)">
    <div class="spot" style="opacity:.6"></div><div style="position:relative">{STATUS}</div>
    <div style="position:relative;text-align:center;margin-top:60px" class="a-fade"><div class="t-caption c2 up" style="letter-spacing:.14em">Division up</div></div>
    <div style="position:relative;display:flex;justify-content:center;margin-top:24px" class="a-pop d1">{emblem('volt', 150)}</div>
    <div class="pips a-fade d2" style="position:relative;margin-top:22px"><i class="on"></i><i class="on"></i><i class="on lit"></i></div>
    <div style="position:relative;text-align:center;margin-top:18px" class="a-rise d4">
      <div class="t-display" style="color:var(--jz-tier-volt)">Volt I</div>
      <div style="margin-top:6px">{rating(1392, 1404, 34)}<span class="cc num" style="font-size:18px;margin-left:8px">+12</span></div>
      <div class="t-label c2" style="margin-top:8px">96 to Surge, the next tier</div>
    </div>{CONT}
  </div>
  <div class="st st-drop" style="position:absolute;inset:0">
    <div style="position:absolute;inset:0;background:linear-gradient(180deg,var(--jz-stage-top),var(--jz-stage-bottom))"></div><div style="position:relative">{STATUS}</div>
    <div style="position:relative;display:flex;justify-content:center;align-items:flex-end;gap:18px;margin-top:80px" class="a-fade">
      <div style="opacity:.45;text-align:center">{emblem('surge', 80)}<div class="t-caption c2" style="margin-top:6px">Surge III</div></div>
      <div style="text-align:center">{emblem('volt', 120)}<div class="t-caption" style="margin-top:6px;color:var(--jz-tier-volt)">Volt I</div></div>
    </div>
    <div style="position:relative;text-align:center;margin:28px 28px 0" class="a-rise d3">
      <div class="t-title">Back to Volt I for now</div>
      <div style="margin-top:8px">{rating(1507, 1491, 30)}<span class="c2 num" style="font-size:17px;margin-left:8px">−16</span></div>
      <div class="t-label c2" style="margin-top:14px">9 points takes you back to Surge.</div>
      <div class="t-label c2">Your season peak stays Surge III.</div>
    </div>{CONT}
  </div>{HOME}</div>"""
    return page("6A Rank moments: the forge", (SCREEN, "A", "Today's three moments made bigger. A new tier: the old emblem breaks, a gold surge, the new one strikes in under rays of the tier's colour. A division: one diamond pip lights. The drop: the old emblem fades behind the new, the way back in points, no red and never ‘demoted’."), body, css, COUNT_JS, states=ST, default_state="tier")


# ------------------------------------------------------------------ B: the ladder
LADDER = [("lightning", "Lightning", 2400), ("storm", "Storm", 1900), ("surge", "Surge", 1500), ("volt", "Volt", 1100), ("charge", "Charge", 700), ("spark", "Spark", 100)]


def ladder(you_at, peak=None, lit=None):
    """Rows of the six tiers, divisions as ticks; the marker at `you_at` (row index, fraction down the row)."""
    rows = ""
    for i, (t, n, at) in enumerate(LADDER):
        on = "on" if lit == t else ""
        rows += (f'<div class="rung {on}" style="--tc:var(--jz-tier-{t})">{emblem(t, 40)}<div style="flex:1"><div class="t-body" style="color:var(--tc)">{n}</div>'
                 f'<div class="t-caption c3">from {at:,}</div></div><div class="divs"><i></i><i></i><i></i></div></div>')
    r, frac = you_at
    peak_html = ""
    if peak:
        pr, pf = peak
        peak_html = f'<div class="peak" style="top:{pr * 76 + pf * 76}px"><span>Peak</span></div>'
    return (f'<div class="ladder">{rows}{peak_html}<div class="you" style="top:{r * 76 + frac * 76}px">{disc(ME, 34)}</div></div>')


def b_phone():
    css = SHOW_CSS + """
    .ladder{position:relative;margin:0 20px 0 60px}
    .rung{display:flex;align-items:center;gap:12px;height:76px;padding:0 12px;border-bottom:1px solid var(--jz-line);border-radius:12px}
    .rung.on{background:color-mix(in srgb,var(--tc) 16%,transparent);border:1px solid var(--tc);animation:rungon .8s .9s var(--jz-ease) both}
    @keyframes rungon{from{background:transparent;border-color:transparent}}
    .divs{display:flex;gap:4px}.divs i{width:8px;height:8px;transform:rotate(45deg);background:var(--jz-surface-2)}
    .you{position:absolute;left:-52px;margin-top:-17px;display:flex;align-items:center}
    .you:after{content:"";width:10px;height:2px;background:var(--jz-gold)}
    .peak{position:absolute;left:-60px;margin-top:-10px;font-size:13px;font-weight:700;color:var(--jz-text-2)}
    .peak span{display:inline-block;padding:0 6px;border:1px dashed var(--jz-text-3);border-radius:999px}
    .climb{animation:climb 1.1s .3s var(--jz-ease) both}
    @keyframes climb{from{transform:translateY(var(--dy))}}
    """
    def screen(state, title, sub, frm, to, delta, ld, foot, tone="cc"):
        return f"""<div class="st st-{state}" style="position:absolute;inset:0">{STATUS}
    <div style="padding:10px 20px 14px" class="a-fade"><div class="t-title">{title}</div><div class="t-label c2">{sub}</div>
      <div style="margin-top:6px">{rating(frm, to, 30)}<span class="{tone} num" style="font-size:17px;margin-left:8px">{delta}</span></div></div>
    {ld}<div class="t-label c2 a-fade d8" style="margin:14px 20px 0">{foot}</div>{CONT}</div>"""
    tier_l = ladder((2, 0.95), lit="surge").replace('class="you"', 'class="you climb" style="--dy:60px;', 1).replace('style="--dy:60px; style="', 'style="--dy:60px;')
    div_l = ladder((3, 0.05)).replace('class="you"', 'class="you climb" style="--dy:24px;', 1).replace('style="--dy:24px; style="', 'style="--dy:24px;')
    drop_l = ladder((3, 0.5), peak=(2, 0.5)).replace('class="you"', 'class="you climb" style="--dy:-60px;', 1).replace('style="--dy:-60px; style="', 'style="--dy:-60px;')
    body = f"""<div class="phone">
  {screen('tier', 'Up to Surge', 'A new tier, Surge III', 1488, 1503, '+15', tier_l, '147 to Surge II. Surge’s frame is yours at the season’s end if you’re still here.')}
  {screen('division', 'Volt I', 'Up a division', 1392, 1404, '+12', div_l, '96 to Surge.')}
  {screen('drop', 'Volt I for now', 'Surge is 9 points away', 1507, 1491, '−16', drop_l, 'Your season peak stays Surge III, marked on the ladder.', 'c2')}
  {HOME}</div>"""
    return page("6B Rank moments: the ladder", (SCREEN, "B", "Every move shown on the whole tier ladder: your avatar climbs to the new rung, a new tier's rung lights in its colour, and on a drop the marker slides down one step while a dashed Peak tag stays where you were. Calmest; the ladder is today's /tiers."), body, css, COUNT_JS, states=ST, default_state="tier")


# ------------------------------------------------------------------ C: on your card
def c_phone():
    css = SHOW_CSS + """
    .flip{perspective:900px}
    .flip .in{animation:flipin 1s .4s var(--jz-ease) both;transform-style:preserve-3d}
    @keyframes flipin{0%{transform:rotateY(180deg);opacity:.3}49%{opacity:.3}50%{opacity:1}100%{transform:none}}
    .pillpulse{animation:pp .7s .7s var(--jz-ease) both}
    @keyframes pp{0%{transform:scale(1);box-shadow:0 0 0 0 var(--jz-tier-volt)}50%{transform:scale(1.08)}100%{transform:none}}
    .note{border-radius:12px;padding:10px 14px;background:var(--jz-surface)}
    """
    surge_me = dict(ME, tier="surge", div="III", rating=1503, art="tier.surge", metal="#AEEAF7")
    volt1 = dict(ME, tier="volt", div="I", rating=1404)
    drop_me = dict(ME, tier="volt", div="I", rating=1491)
    body = f"""<div class="phone">
  <div class="st st-tier" style="position:absolute;inset:0;background:radial-gradient(60% 40% at 50% 35%,rgba(174,234,247,.18),transparent 70%),var(--jz-bg)">{STATUS}
    <div style="text-align:center;margin-top:16px" class="a-fade d8"><div class="t-caption c2 up" style="letter-spacing:.14em">New tier</div><div class="t-display" style="color:var(--jz-tier-surge)">Surge III</div></div>
    <div class="flip" style="display:flex;justify-content:center;margin-top:18px"><div class="in">{full_card(surge_me, 240)}</div></div>
    <div class="note a-rise d9" style="margin:18px 20px 0;display:flex;gap:10px;align-items:center"><img src="assets/card/tier.surge.webp" style="width:64px;height:24px;object-fit:cover;border-radius:4px" alt="">
      <div class="t-caption c2">Your card wears Surge’s art while you hold the tier. <span class="cc">+15</span> to {rating(1488, 1503, 13)}</div></div>
    <div style="position:absolute;left:20px;right:20px;bottom:40px"><div class="btn-gold" style="height:60px">Show my card</div></div>
  </div>
  <div class="st st-division" style="position:absolute;inset:0">{STATUS}
    <div style="padding:10px 20px 0" class="a-fade"><div class="t-title">Match won, 2–1</div><div class="t-label c2">against Marlowe</div></div>
    <div style="margin:20px 20px 0" class="a-rise d1">{mini_card(volt1, 350, 112).replace('class="rankrow"', 'class="rankrow pillpulse"', 1)}</div>
    <div class="a-rise d3" style="margin:14px 20px 0;display:flex;align-items:center;gap:10px"><span class="tick" style="background:var(--jz-cyan)"></span><span class="t-body">Up to Volt I</span><span class="cc num" style="margin-left:auto">+12</span></div>
    <div style="margin:10px 20px 0" class="a-fade d4"><div class="bar"><i style="width:2%"></i></div><div class="t-caption c2" style="margin-top:6px">96 to Surge</div></div>
    <div class="t-caption c3" style="margin:30px 20px 0">The rest of the match report follows here (screen 5).</div>{CONT}
  </div>
  <div class="st st-drop" style="position:absolute;inset:0">{STATUS}
    <div style="padding:10px 20px 0" class="a-fade"><div class="t-title">Match lost, 1–2</div><div class="t-label c2">against Priya_P</div></div>
    <div style="margin:20px 20px 0" class="a-rise d1">{mini_card(drop_me, 350, 112)}</div>
    <div class="note a-rise d3" style="margin:14px 20px 0">
      <div class="t-body">Volt I for now</div>
      <div class="t-label c2" style="margin-top:4px">−16, to {rating(1507, 1491, 15)}. Surge is 9 points away, and your card keeps its Surge art for 2 more matches.</div>
      <div class="t-caption c3" style="margin-top:6px">Season peak: Surge III</div></div>
    {CONT}
  </div>{HOME}</div>"""
    return page("6C Rank moments: on your card", (SCREEN, "C", "The moment happens on your own card. A new tier flips the card to its tier art (the seven tier arts exist); a division pulses the card's tier line inside the match report; a drop is a quiet note under the card with the way back and the art's grace."), body, css, COUNT_JS, states=ST, default_state="tier")


PAGES = {"06-rank-a": a_phone, "06-rank-b": b_phone, "06-rank-c": c_phone}
