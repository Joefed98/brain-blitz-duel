"""Screen 1: the ranked roster and per-game ratings. Three directions, phone only (the TV never shows a profile)."""
from kit import *

SCREEN = "1. The ranked roster and per-game ratings"
PICK = "My pick: A, the ladder list (C's head-to-head reused inside the draft)."


def next_floor(r):
    floors = sorted(f for at in TIER_AT.values() for f in at)
    nxt = [f for f in floors if f > r]
    prev = [f for f in floors if f <= r]
    return (prev[-1] if prev else 100), (nxt[0] if nxt else r)


def div_share(r):
    lo, hi = next_floor(r)
    return max(0.04, min(1, (r - lo) / (hi - lo))) if hi > lo else 1


def header(title, sub):
    t, d = tier_of(ARCADE_RATING)
    return (f'<div class="hd a-rise">{disc(ME, 44)}<div style="flex:1;min-width:0"><div class="t-title" data-fit>{title}</div>'
            f'<div class="t-caption c2" data-fit>{sub}</div></div><span class="chip">Season 1</span></div>')


# ------------------------------------------------------------------ A: the ladder list
def page_a():
    t, d = tier_of(ARCADE_RATING)
    lo, hi = next_floor(ARCADE_RATING)
    rows = ""
    for i, (gid, nm, grp, fam, r, pl, w, l, best, _) in enumerate(ROSTER):
        gt, gd = tier_of(r)
        mark = ""
        if i == 0:
            mark = '<span class="tag cg">Strongest</span>'
        elif i == len(ROSTER) - 1:
            mark = '<span class="tag c3">Weakest</span>'
        rows += (f'<div class="row a-rise d{min(i + 2, 8)}">{tile(gid, 44, grp)}'
                 f'<div class="mid"><div class="nmrow"><b class="t-body" data-fit>{nm}</b>{mark}</div>'
                 f'<div class="rankrow">{emblem(gt, 14)}<span class="t-small" style="color:{TIERS[gt][1]}">{TIERS[gt][0]} {gd}</span>'
                 f'<span class="t-small c3">· {w}–{l}</span></div>'
                 f'<div class="bar" style="margin-top:5px;width:100%"><i style="width:{div_share(r) * 100:.0f}%;--c:{TIERS[gt][1]}"></i></div></div>'
                 f'<div class="rt num">{r:,}</div></div>')
    body = phone(f"""
{header("Ranked roster", "Arcade · every game you can be dealt")}
<div class="hero a-rise d1">
  {emblem(t, 44)}
  <div style="flex:1;min-width:0"><div class="t-caption c2">Arcade rating</div>
    <div style="display:flex;align-items:baseline;gap:8px"><span class="num big">{ARCADE_RATING:,}</span><span class="t-label" style="color:{TIERS[t][1]}">{TIERS[t][0]} {d}</span></div>
    <div class="bar" style="margin-top:6px"><i style="width:{div_share(ARCADE_RATING) * 100:.0f}%;--c:{TIERS[t][1]}"></i></div>
    <div class="t-small c3" style="margin-top:4px">{hi - ARCADE_RATING} to {tier_word(hi)}</div></div>
</div>
<div class="sort"><span class="chip on">By rating</span><span class="chip">Most played</span><span class="chip">Best score</span></div>
<div class="scroll"><div class="list">{rows}</div></div>
{tabbar("You")}""")
    css = """
.hd{display:flex;align-items:center;gap:12px;padding:10px 20px 8px}
.hero{margin:0 16px;padding:12px 14px;display:flex;gap:14px;align-items:center;background:var(--jz-surface);border-radius:var(--jz-radius-lg);border:1px solid var(--jz-line)}
.big{font-size:30px;line-height:34px}
.sort{display:flex;gap:8px;padding:12px 16px 6px}
.list{padding:0 16px}
.row{display:flex;align-items:center;gap:12px;padding:9px 0;border-bottom:1px solid var(--jz-line)}
.mid{flex:1;min-width:0}
.nmrow{display:flex;align-items:center;gap:8px}.nmrow b{min-width:0}
.tag{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;flex:none}
.rt{font-size:20px;width:64px;text-align:right}
.short .hd{padding:4px 16px 4px}.short .hero{padding:8px 12px}.short .big{font-size:24px;line-height:28px}
.short .row{padding:6px 0}.short .row .tile{width:38px!important;height:38px!important}
.short .sort{padding:8px 16px 2px}
"""
    return page("1 A · The ladder list", (SCREEN, "A", "<i>The ladder list.</i> Your Arcade rating on top, then every ranked arcade game as a row: its own rating, tier word and division bar, your win–loss, sorted strongest first. Plain, scannable, one tap to a game's history."), body, css)


# ------------------------------------------------------------------ B: the roster wall
def page_b():
    cards = ""
    for i, (gid, nm, grp, fam, r, pl, w, l, best, _) in enumerate(ROSTER[:6]):
        gt, gd = tier_of(r)
        cards += (f'<div class="gc a-pop d{i + 1}" style="--cat:{grp}"><img class="bg" src="assets/tiles/{gid}.webp" alt=""><div class="sh"></div><div class="em">{emblem(gt, 30)}</div>'
                  f'<div class="in"><div class="t-body" data-fit>{nm}</div>'
                  f'<div class="num rr">{r:,}</div><div class="t-small" style="color:{TIERS[gt][1]}">{TIERS[gt][0]} {gd}</div>'
                  f'<div class="t-small c2">Best {best} · {pl} played</div></div></div>')
    gid, nm, grp, fam, r, *_ = ROSTER[6]
    body = phone(f"""
{header("Ranked roster", "Every game has its own rating")}
<div class="chips"><span class="chip on">All 7</span><span class="chip">Retro</span><span class="chip">Action</span><span class="chip">Strategy</span></div>
<div class="scroll"><div class="wall">{cards}</div>
<div class="more a-fade d7">{tile(gid, 32, grp)}<span class="t-label" style="flex:1">{nm}</span><span class="num t-label">{r:,}</span></div></div>
{tabbar("You")}""")
    css = """
.hd{display:flex;align-items:center;gap:12px;padding:10px 20px 8px}
.chips{display:flex;gap:8px;padding:4px 16px 10px}
.wall{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:0 16px}
.gc{position:relative;height:168px;border-radius:14px;overflow:hidden;border:2px solid var(--cat);background:#000}
.gc .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.gc .sh{position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,6,12,.1) 0%,rgba(4,6,12,.55) 40%,rgba(4,6,12,.95) 72%)}
.gc .in{position:absolute;left:0;right:0;bottom:0;padding:10px}
.gc .em{position:absolute;right:8px;top:8px}
.gc .rr{font-size:26px;line-height:28px}
.more{display:flex;align-items:center;gap:10px;margin:10px 16px;padding:8px 10px;border-radius:12px;background:var(--jz-surface)}
.short .hd{padding:4px 16px 4px}.short .chips{padding:2px 16px 6px}
.short .gc{height:136px}.short .gc .rr{font-size:22px;line-height:24px}
"""
    return page("1 B · The roster wall", (SCREEN, "B", "<i>The roster wall.</i> Each game is a card on its own tile art with its rating big, its tier emblem and best score: a collection to grow, filtered by arcade group."), body, css)


# ------------------------------------------------------------------ C: the scouting report (you against Kez, game by game)
def page_c():
    lo, hi = 1150, 1550
    rows = ""
    for i, (gid, nm, grp, fam, r, pl, w, l, best, kr) in enumerate(ROSTER):
        a = (r - lo) / (hi - lo) * 100
        b = (kr - lo) / (hi - lo) * 100
        edge = r - kr
        ec = "var(--jz-win)" if edge > 0 else "var(--jz-loss-text)"
        rows += (f'<div class="sr a-rise d{min(i + 2, 8)}"><div class="side l"><span class="num t-label">{r:,}</span><div class="lb"><i style="width:{a:.0f}%"></i></div></div>'
                 f'<div class="gm">{tile(gid, 34, grp)}<div class="t-small" data-fit>{nm}</div></div>'
                 f'<div class="side r"><div class="rb"><i style="width:{b:.0f}%"></i></div><span class="num t-label">{kr:,}</span></div>'
                 f'<div class="edge num" style="color:{ec}">{"+" if edge > 0 else "−"}{abs(edge)}</div></div>')
    body = phone(f"""
<div class="top a-rise">
  <div class="who">{disc(ME, 40)}<div><div class="t-body">{ME['name']}</div><div class="t-small" style="color:{tier_col(ME['rating'])}">{tier_word(ME['rating'])}</div></div></div>
  <div class="vs t-caption c3">VS</div>
  <div class="who r"><div style="text-align:right"><div class="t-body">{OPP['name']}</div><div class="t-small" style="color:{tier_col(OPP['rating'])}">{tier_word(OPP['rating'])}</div></div>{disc(OPP, 40)}</div>
</div>
<div class="sub t-caption c2 a-fade d1">Scouting report · Arcade ratings, game by game</div>
<div class="scroll"><div class="tbl">{rows}</div>
<div class="note a-fade d8"><b class="cg">Your edge:</b> Meteor (+115) and Blockzone (+89). <b class="cl">Theirs:</b> Gemstone (−196) and Grappler (−143). <span class="c3">Ban Gemstone; pick Meteor.</span></div></div>
<div style="padding:10px 16px 14px" class="foot"><div class="btn-gold">Go to the draft</div></div>
""")
    css = f"""
.top{{display:flex;align-items:center;justify-content:space-between;padding:10px 16px 4px}}
.who{{display:flex;align-items:center;gap:10px}}
.who .disc:first-child{{--ring:var(--jz-player-7)}}.who.r .disc{{--ring:var(--jz-player-4)}}
.sub{{padding:6px 16px 8px}}
.tbl{{padding:0 12px}}
.sr{{display:grid;grid-template-columns:1fr 70px 1fr 40px;align-items:center;gap:6px;padding:6px 0;border-bottom:1px solid var(--jz-line)}}
.side{{display:flex;align-items:center;gap:6px}}.side.l{{flex-direction:row}}
.lb,.rb{{flex:1;height:10px;background:var(--jz-surface-2);border-radius:5px;overflow:hidden;display:flex}}
.lb{{justify-content:flex-end}}.lb i{{background:var(--jz-player-7);border-radius:5px}}.rb i{{background:var(--jz-player-4);border-radius:5px}}
.gm{{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0}}.gm .t-small{{width:100%;text-align:center}}
.edge{{font-size:13px;text-align:right}}
.note{{margin:10px 16px 0;padding:10px 12px;border-radius:12px;background:var(--jz-surface);font-size:13px;line-height:18px;font-weight:600;color:var(--jz-text-2)}}
.short .top{{padding:4px 16px 0}}.short .sub{{padding:4px 16px 4px}}.short .sr{{padding:3px 0}}.short .gm .tile{{width:28px!important;height:28px!important}}
.short .note{{margin-top:6px;padding:8px 10px}}.short .foot{{padding:6px 16px 8px!important}}
"""
    return page("1 C · The scouting report", (SCREEN, "C", "<i>The scouting report.</i> The roster read against your next opponent: your rating and Kez's for every game as a butterfly chart, the edge in points, and a one-line read before the draft."), body, css)


PAGES = {"01-roster-a": page_a, "01-roster-b": page_b, "01-roster-c": page_c}
