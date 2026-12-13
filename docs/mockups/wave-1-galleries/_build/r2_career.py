"""Round 2, screen 7: C's top (four stats, Overview / Games / Rivals) over A's chart, best-score tiles and friends."""
from kit import *
import s7_career as c7

SCREEN = "Round 2: 7 Career profile"
OUTDIR = "round-2"
ST = ["overview", "games", "rivals"]
STATES = {"r2-career": ST}
ME7 = dict(ME, rating=1358)

MORE = c7.BESTS + [("homerun", "Home Run", "var(--group-sports)", 158), ("wordsmith", "Nucleus", "var(--category-word)", 155),
                   ("freecell", "Free Cell", "var(--group-cards)", 149), ("reaction", "Flash", "var(--category-speed)", 141)]

CSS = c7.CSS + """
.seg{display:flex;margin:0 20px;background:#06080F;border-radius:12px;padding:3px;box-shadow:inset 0 2px 3px rgba(0,0,0,.5)}
.seg span{flex:1;height:36px;display:flex;align-items:center;justify-content:center;border-radius:9px;font-size:15px;font-weight:700;color:var(--jz-text-3)}
html[data-state=overview] .seg [data-t=overview],html[data-state=games] .seg [data-t=games],html[data-state=rivals] .seg [data-t=rivals]{background:var(--jz-surface-3);color:var(--jz-text)}
.tiles4{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:12px 20px}
.tiles4>div{background:var(--jz-surface);border-radius:12px;padding:8px 6px;text-align:center}
.pane{display:none}
html[data-state=overview] .pane-overview,html[data-state=games] .pane-games,html[data-state=rivals] .pane-rivals{display:block}
.grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:12px 8px;padding:0 20px}
.rv{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--jz-line)}
.scroll{top:47px}
"""
JS = "document.querySelectorAll('.seg span').forEach(function(s){s.onclick=function(){location.hash=s.dataset.t}})"


def tiles(items, size=74):
    return "".join(f'<div class="a-rise d{i % 4 + 2}" style="text-align:center">{tile(g, size, c, style="margin:0 auto")}<div class="t-caption c2" style="margin-top:4px" data-fit>{n}</div>'
                   f'<div style="display:flex;align-items:center;justify-content:center;gap:3px"><span class="num" style="font-size:15px">{s}</span>{"<span class=star></span>" if s >= 175 else ""}</div></div>'
                   for i, (g, n, c, s) in enumerate(items))


def rivals():
    meta = {"Kez": ("Last met yesterday", "W"), "Marlowe": ("Last met today", "W"), "Tomas": ("Last met 6 days ago", "L"), "Priya_P": ("Last met 3 days ago", "L")}
    out = ""
    for i, (p, w, l) in enumerate(c7.FRIENDS):
        last, res = meta[p["name"]]
        out += (f'<div class="rv a-rise d{i + 2}">{disc(p, 44)}<div style="flex:1;min-width:0"><div class="t-body" style="color:var(--jz-text-2)">{p["name"]}</div>'
                f'<div class="t-caption" style="color:{TIERS[p["tier"]][1]}">{tier_label(p)}, {p["rating"]:,}</div>'
                f'<div class="wl" style="margin-top:6px;width:170px"><b style="flex:{w}"></b><s style="flex:{l}"></s></div>'
                f'<div class="t-caption c3" style="margin-top:4px">{last}</div></div>'
                f'<div style="text-align:right"><div class="num" style="font-size:22px"><span class="{"cg" if w > l else ""}">{w}</span><span class="c3">–</span>{l}</div>'
                f'<div style="display:flex;justify-content:flex-end;margin-top:6px"><span class="{"tick" if res == "W" else "cross"}" style="width:18px;height:18px"></span></div></div></div>')
    return out


def career():
    stat = [("1,358", "Rating"), ("1,421", "Peak"), ("59%", "Win rate"), ("46", "Matches")]
    stats = "".join(f'<div><div class="num" style="font-size:18px">{v}</div><div class="t-caption c3">{l}</div></div>' for v, l in stat)
    body = f"""<div class="phone">{STATUS}<div class="scroll">
  <div style="display:flex;align-items:center;gap:12px;padding:8px 20px 12px">{disc(ME7, 44)}<div style="flex:1"><div class="t-title">Career</div><div class="t-caption" style="color:var(--jz-tier-volt)">Volt II, player {ME['num']}</div></div><span class="chip">Season 1</span></div>
  <div class="seg"><span data-t="overview">Overview</span><span data-t="games">Games</span><span data-t="rivals">Rivals</span></div>
  <div class="tiles4">{stats}</div>
  <div class="pane pane-overview">
    <div class="panel a-rise" style="margin:0 20px;padding:10px 12px 6px"><div class="t-caption c3">Joulz Rating, last 46 matches</div>{c7.chart(326, 150)}</div>
    <div class="sec"><span class="t-heading">Best scores</span><span class="t-caption cc">See all</span></div>
    <div class="grid4">{tiles(c7.BESTS[:4])}</div>
    <div class="sec"><span class="t-heading">Against friends</span><span class="t-caption cc">See all</span></div>
    <div style="padding:0 20px">{c7.friend_rows()}</div>
  </div>
  <div class="pane pane-games">
    <div class="sec" style="margin-top:4px"><span class="t-heading">Best scores</span><span class="t-caption c3">12 of 92 played, 6 stars</span></div>
    <div style="display:flex;gap:8px;padding:0 20px 12px"><span class="chip" style="background:var(--jz-text);color:var(--jz-bg)">Best first</span><span class="chip">Puzzles</span><span class="chip">Arcade</span></div>
    <div class="grid4">{tiles(MORE)}</div>
  </div>
  <div class="pane pane-rivals">
    <div class="sec" style="margin-top:4px"><span class="t-heading">Against friends</span><span class="t-caption c3">Ranked matches</span></div>
    <div style="padding:0 20px">{rivals()}</div>
    <div class="panel a-fade d7" style="margin:14px 20px 0;padding:12px 14px"><div class="t-caption c3">Most played</div><div class="t-body">Marlowe, 8 matches</div></div>
  </div>
</div>{tabbar('You')}{HOME}</div>"""
    return page("7: Career, C's top over A", (SCREEN, "A", "C's top stays put (the four stats and the tabs). Overview is A: the rating chart with the tier lines and the peak, the top four best scores and the friends' win–loss bars, each with See all. Games is every best as a tile with its star; Rivals is each friend's record, tier, last meeting and its result."), body, CSS, JS, states=ST, default_state="overview")


PAGES = {"r2-career": career}
