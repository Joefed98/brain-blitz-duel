"""Screen 7: the career profile (rating history, per-game bests, record against friends)."""
import random
from kit import *

SCREEN = "7 Career profile"

rng = random.Random(7)
HIST = [1180]
for i in range(45):
    HIST.append(HIST[-1] + rng.choice([14, 12, 16, -11, -13, 10, 15, -9, 18, -15]))
# Shape it: a climb to the peak, a dip, back up to today's 1,358.
HIST = [round(1180 + (h - 1180) * 0.9) for h in HIST]
HIST[-1] = 1358
PEAK = max(HIST[:-1] + [1421])
HIST = [min(h, 1405) for h in HIST]
HIST[30] = 1421
HIST[-1] = 1358
ME = dict(ME, rating=1358)
BESTS = [("snake", "Meteor", "var(--group-retro)", 200), ("strikeout", "Strikeout", "var(--category-word)", 196),
         ("blockfall", "Blockzone", "var(--group-retro)", 191), ("matchup", "Gemstone", "var(--group-strategy)", 188),
         ("racing", "Apex", "var(--group-sports)", 181), ("tilt", "Tilt", "var(--group-strategy)", 179),
         ("codeword", "Cryptogrid", "var(--category-word)", 174), ("orbit", "Orbit", "var(--category-arcade)", 162)]
FRIENDS = [(KEZ, 6, 4), (OPP, 5, 3), (TOMAS, 3, 3), (PRIYA, 2, 5)]


def chart(w, h, bands=True, pad=6):
    lo, hi = 1100, 1550
    xs = [pad + i * (w - 2 * pad) / (len(HIST) - 1) for i in range(len(HIST))]
    y = lambda v: h - pad - (v - lo) * (h - 2 * pad) / (hi - lo)
    d = " ".join(f"{'M' if i == 0 else 'L'}{x:.1f} {y(v):.1f}" for i, (x, v) in enumerate(zip(xs, HIST)))
    area = d + f" L{xs[-1]:.1f} {h} L{xs[0]:.1f} {h} Z"
    out = f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
    if bands:
        out += (f'<rect x="0" y="{y(1550):.1f}" width="{w}" height="{y(1500) - y(1550):.1f}" fill="var(--jz-tier-surge)" opacity=".10"/>'
                f'<line x1="0" x2="{w}" y1="{y(1500):.1f}" y2="{y(1500):.1f}" stroke="var(--jz-tier-surge)" stroke-dasharray="3 4" opacity=".6"/>'
                f'<text x="{w - 4}" y="{y(1500) - 5:.1f}" text-anchor="end" font-size="12" font-weight="700" fill="var(--jz-tier-surge)">Surge 1,500</text>'
                f'<line x1="0" x2="{w}" y1="{y(1400):.1f}" y2="{y(1400):.1f}" stroke="var(--jz-tier-volt)" stroke-dasharray="3 4" opacity=".5"/>'
                f'<text x="{w - 4}" y="{y(1400) - 5:.1f}" text-anchor="end" font-size="12" font-weight="700" fill="var(--jz-tier-volt)">Volt I 1,400</text>')
    out += (f'<path d="{area}" fill="var(--jz-tier-volt)" opacity=".10" class="a-fade d4"/>'
            f'<path d="{d}" fill="none" stroke="var(--jz-gold)" stroke-width="2.5" stroke-linejoin="round" class="draw"/>'
            f'<circle cx="{xs[30]:.1f}" cy="{y(1421):.1f}" r="5" fill="var(--jz-bg)" stroke="var(--jz-text)" stroke-width="2"/>'
            f'<text x="{xs[30]:.1f}" y="{y(1421) - 10:.1f}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--jz-text)">Peak 1,421</text>'
            f'<circle cx="{xs[-1]:.1f}" cy="{y(HIST[-1]):.1f}" r="5" fill="var(--jz-gold)"/></svg>')
    return out


CSS = """
.draw{stroke-dasharray:1400;animation:dash 1.6s .2s var(--jz-ease) both}
@keyframes dash{from{stroke-dashoffset:1400}}
.star{display:inline-block;width:14px;height:14px;background:var(--jz-gold);clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)}
.sec{display:flex;justify-content:space-between;align-items:baseline;margin:18px 20px 8px}
.wl{height:8px;border-radius:4px;overflow:hidden;display:flex;background:var(--jz-surface-2)}
.wl b{background:var(--jz-win)}.wl s{background:var(--jz-loss)}
.scroll{position:absolute;left:0;right:0;top:47px;bottom:84px;overflow:hidden}
"""


def friend_rows(big=False):
    out = ""
    for i, (p, w, l) in enumerate(FRIENDS):
        lead = w > l
        out += (f'<div class="a-rise d{i + 5}" style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--jz-line)">{disc(p, 34)}'
                f'<div style="flex:1;min-width:0"><div class="t-label" style="color:var(--jz-text-2)">{p["name"]}</div>'
                f'<div class="wl" style="margin-top:4px;width:150px"><b style="flex:{w}"></b><s style="flex:{l}"></s></div></div>'
                f'<div class="num" style="font-size:17px"><span class="{"cg" if lead else ""}">{w}</span><span class="c3">–</span>{l}</div></div>')
    return out


# ------------------------------------------------------------------ A: the rating chart first
def a_phone():
    bests = "".join(f'<div class="a-rise d{i % 4 + 3}" style="text-align:center">{tile(g, 74, c, style="margin:0 auto")}<div class="t-caption c2" style="margin-top:4px" data-fit>{n}</div>'
                    f'<div style="display:flex;align-items:center;justify-content:center;gap:3px"><span class="num" style="font-size:15px">{s}</span>{"<span class=star></span>" if s >= 175 else ""}</div></div>' for i, (g, n, c, s) in enumerate(BESTS))
    body = f"""<div class="phone">{STATUS}<div class="scroll">
  <div style="display:flex;align-items:center;gap:12px;padding:8px 20px" class="a-fade">{disc(ME, 52)}<div style="flex:1"><div class="t-title">NovaByte</div><div class="t-caption c2">Player {ME['num']}, rated since 2 Nov</div></div>{emblem('volt', 46)}</div>
  <div class="panel a-rise d1" style="margin:6px 20px 0;padding:12px 12px 6px">
    <div style="display:flex;justify-content:space-between;align-items:flex-end"><div><div class="t-caption c3">Joulz Rating, last 46 matches</div><div class="num" style="font-size:30px">1,358</div></div>
      <div style="text-align:right"><div class="t-caption" style="color:var(--jz-tier-volt)">Volt II</div><div class="t-caption c2">27 W, 19 L</div></div></div>
    {chart(326, 150)}
  </div>
  <div class="sec"><span class="t-heading">Best scores</span><span class="t-caption c3">8 of 92 games</span></div>
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px 8px;padding:0 20px">{bests}</div>
  <div class="sec"><span class="t-heading">Against friends</span><span class="t-caption c3">Ranked only</span></div>
  <div style="padding:0 20px">{friend_rows()}</div>
</div>{tabbar('You')}{HOME}</div>"""
    return page("7A Career: the rating chart", (SCREEN, "A", "Rating history leads: a line over the season with the tier lines marked and the peak dotted, then best scores as a tile grid with stars at 175+, then a win–loss bar for each friend."), body, CSS)


# ------------------------------------------------------------------ B: the season story
def b_phone():
    css = CSS + """
    .tl{position:relative;margin:0 20px;padding-left:26px}
    .tl:before{content:"";position:absolute;left:8px;top:6px;bottom:6px;width:2px;background:var(--jz-line)}
    .m{position:relative;padding:6px 0 10px}
    .m:before{content:"";position:absolute;left:-24px;top:9px;width:14px;height:14px;border-radius:50%;background:var(--jz-bg);border:2px solid var(--c,var(--jz-text-3))}
    .sum{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 20px}
    .sum>div{background:var(--jz-surface);border-radius:12px;padding:8px 10px}
    .best{display:flex;align-items:center;gap:10px;margin-bottom:6px}
    .best .b{height:10px;border-radius:5px;background:var(--jz-surface-2);flex:1;overflow:hidden}
    .best .b i{display:block;height:100%;background:var(--c);transform-origin:left;animation:grow .9s var(--jz-ease) both}
    """
    miles = [("var(--jz-gold)", "Today", "Won 2–1 against Marlowe, +16", ""),
             ("var(--jz-tier-volt)", "28 Nov", "Peak: 1,421, Volt I", ""),
             ("var(--group-retro)", "21 Nov", "A perfect 200 in Meteor", tile("snake", 26, "var(--group-retro)")),
             ("var(--jz-tier-volt)", "12 Nov", "Reached Volt", emblem("volt", 22)),
             ("var(--jz-text-3)", "2 Nov", "Placed in Charge I after 5 matches", emblem("charge", 22))]
    ms = "".join(f'<div class="m a-rise d{i + 2}" style="--c:{c}"><div class="t-caption c3">{d}</div><div style="display:flex;align-items:center;gap:8px"><span class="t-label" style="color:var(--jz-text)">{t}</span>{x}</div></div>' for i, (c, d, t, x) in enumerate(miles))
    bests = "".join(f'<div class="best a-fade d{i + 4}" style="--c:{c}">{tile(g, 28, c)}<span class="t-caption c2" style="width:76px">{n}</span><div class="b"><i style="width:{s / 2}%"></i></div><span class="num" style="font-size:15px;width:34px;text-align:right">{s}</span></div>' for i, (g, n, c, s) in enumerate(BESTS[:5]))
    body = f"""<div class="phone">{STATUS}<div class="scroll">
  <div style="margin:6px 20px 12px" class="a-fade">{mini_card(ME, 350, 100)}</div>
  <div class="sum a-rise d1"><div><div class="t-caption c3">Matches</div><div class="num" style="font-size:20px">46</div></div><div><div class="t-caption c3">Win rate</div><div class="num" style="font-size:20px">59%</div></div><div><div class="t-caption c3">Peak</div><div class="num" style="font-size:20px">1,421</div></div></div>
  <div class="sec"><span class="t-heading">Season 1 so far</span><span class="t-caption c3">23 days left</span></div>
  <div class="tl">{ms}</div>
  <div class="sec"><span class="t-heading">Top five games</span></div>
  <div style="padding:0 20px">{bests}</div>
</div>{tabbar('You')}{HOME}</div>"""
    return page("7B Career: the season story", (SCREEN, "B", "Your season told as a story: three headline numbers, then milestones on a timeline (placed, reached Volt, a perfect 200, the peak, today), then the top five games as bars. Friends move to their own tab (Friends already shows each record)."), body, css)


# ------------------------------------------------------------------ C: the stats dashboard
def c_phone():
    css = CSS + """
    .seg{display:flex;margin:0 20px;background:#06080F;border-radius:12px;padding:3px;box-shadow:inset 0 2px 3px rgba(0,0,0,.5)}
    .seg span{flex:1;height:34px;display:flex;align-items:center;justify-content:center;border-radius:9px;font-size:15px;font-weight:700;color:var(--jz-text-3)}
    .seg .on{background:var(--jz-surface-3);color:var(--jz-text)}
    .tiles4{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:12px 20px 0}
    .tiles4>div{background:var(--jz-surface);border-radius:12px;padding:8px 6px;text-align:center}
    table{width:calc(100% - 40px);margin:0 20px;border-collapse:collapse;font-variant-numeric:tabular-nums}
    td,th{padding:7px 4px;border-bottom:1px solid var(--jz-line);font-size:14px;text-align:right}
    th{font-size:13px;color:var(--jz-text-3);font-weight:600}
    td:first-child,th:first-child{text-align:left}
    """
    stat = [("1,358", "Rating"), ("1,421", "Peak"), ("59%", "Win rate"), ("46", "Matches")]
    tiles = "".join(f'<div class="a-rise d{i + 1}"><div class="num" style="font-size:18px">{v}</div><div class="t-caption c3">{l}</div></div>' for i, (v, l) in enumerate(stat))
    rows = "".join(f'<tr class="a-fade d{i % 6 + 3}"><td><span style="display:inline-flex;align-items:center;gap:8px">{tile(g, 24, c)}<span style="font-weight:700">{n}</span></span></td>'
                   f'<td class="num" style="font-weight:800">{s}</td><td class="c2">{["4", "3", "6", "2", "5", "3", "2", "1"][i]}–{["1", "2", "2", "2", "3", "1", "2", "2"][i]}</td>'
                   f'<td>{"<span class=star></span>" if s >= 175 else "<span class=c3>–</span>"}</td></tr>' for i, (g, n, c, s) in enumerate(BESTS))
    body = f"""<div class="phone">{STATUS}<div class="scroll">
  <div style="display:flex;align-items:center;gap:12px;padding:8px 20px 12px" class="a-fade">{disc(ME, 44)}<div style="flex:1"><div class="t-title">Career</div></div><span class="chip">Season 1</span></div>
  <div class="seg"><span class="on">Overview</span><span>Games</span><span>Rivals</span></div>
  <div class="tiles4">{tiles}</div>
  <div class="panel a-rise d3" style="margin:10px 20px 0;padding:8px">{chart(326, 110, bands=False)}</div>
  <div class="sec"><span class="t-heading">By game</span><span class="t-caption c3">Best, ranked W–L</span></div>
  <table><tr><th>Game</th><th>Best</th><th>W–L</th><th>Star</th></tr>{rows}</table>
  <div class="sec"><span class="t-heading">Rivals</span></div>
  <div style="padding:0 20px">{friend_rows()}</div>
</div>{tabbar('You')}{HOME}</div>"""
    return page("7C Career: stats dashboard", (SCREEN, "C", "A pro stats page: Overview, Games and Rivals tabs, four stat tiles, a compact chart, then a table of every game (best, ranked record by game, star) and the rivals. Most information; per-game ranked records are a new stored figure."), body, css)


PAGES = {"07-career-a": a_phone, "07-career-b": b_phone, "07-career-c": c_phone}
