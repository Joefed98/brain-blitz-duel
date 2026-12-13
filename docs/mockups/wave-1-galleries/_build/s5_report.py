"""Screen 5: the match report after a match (games won, each game's score, best moment, rating change)."""
from kit import *

SCREEN = "5 Match report"

BEST = dict(title="Comeback in Meteor", line="From 6 behind at 0:31 to win by 19, with Overcharge doubling 16 stars")

COUNT_JS = """
document.querySelectorAll('[data-count]').forEach(function(el){
  var to=+el.dataset.count,pre=el.dataset.pre||'',fmt=function(v){return pre+Math.round(v).toLocaleString('en-GB')};
  if(window.STILL){el.textContent=fmt(to);return}
  var from=+(el.dataset.from||0),d=+(el.dataset.delay||600),t0=null;el.textContent=fmt(from);
  setTimeout(function(){requestAnimationFrame(function f(t){t0=t0||t;var k=Math.min(1,(t-t0)/900);k=1-Math.pow(1-k,3);el.textContent=fmt(from+(to-from)*k);if(k<1)requestAnimationFrame(f)})},d);
});
"""


def game_rows(big=False):
    out = ""
    for i, g in enumerate(GAMES):
        won = g["me"] > g["opp"]
        sz = 28 if big else 17
        tl = 72 if big else 44
        out += (f'<div class="grow a-rise d{i + 4}">{tile(g["id"], tl, g["cat"])}'
                f'<div style="flex:1;min-width:0"><div class="t-caption c3" {"style=font-size:20px" if big else ""}>Game {i + 1}, {g["fam"]}</div>'
                f'<div class="t-body" {"style=font-size:30px;line-height:36px" if big else ""}>{g["name"]}</div></div>'
                f'<div class="num" style="font-size:{sz}px;text-align:right"><span style="color:{"var(--jz-gold)" if won else "var(--jz-text-2)"}">{g["me"]}</span>'
                f'<span class="c3">–</span><span style="color:{"var(--jz-text-2)" if won else "var(--jz-text)"}">{g["opp"]}</span></div>'
                f'<span class="{"tick" if won else "cross"}" style="{"width:34px;height:34px" if big else ""}"></span></div>')
    return out


ROW_CSS = """
.grow{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--jz-line)}
.delta{display:inline-flex;align-items:center;gap:6px;color:var(--jz-cyan);font-weight:800;font-variant-numeric:tabular-nums}
.delta:before{content:"";border:7px solid transparent;border-bottom-color:currentColor;margin-top:-7px}
.bar{height:8px;border-radius:4px;background:var(--jz-surface-2);overflow:hidden;position:relative}
.bar i{position:absolute;left:0;top:0;bottom:0;width:61%;background:var(--jz-tier-volt)}
.bar s{position:absolute;left:61%;top:0;bottom:0;width:11%;background:var(--jz-cyan);transform-origin:left;animation:grow .9s 1.4s var(--jz-ease) both}
"""


def rating_block(size=1.0):
    return f"""<div class="panel a-rise d7" style="padding:{round(14 * size)}px {round(16 * size)}px">
  <div style="display:flex;align-items:center;gap:{round(12 * size)}px">{emblem('volt', round(52 * size))}
    <div style="flex:1"><div class="t-caption c3" style="font-size:{round(13 * size)}px">Joulz Rating</div>
      <div style="display:flex;align-items:baseline;gap:10px"><span class="num" style="font-size:{round(30 * size)}px" data-count="{RATING_AFTER}" data-from="{RATING_BEFORE}" data-delay="900">{RATING_AFTER:,}</span>
      <span class="delta" style="font-size:{round(17 * size)}px">+{RATING_DELTA}</span></div></div>
    <span class="joules" style="font-size:{round(17 * size)}px">+180</span></div>
  <div class="bar" style="margin-top:{round(12 * size)}px;height:{round(8 * size)}px"><i></i><s></s></div>
  <div style="display:flex;justify-content:space-between;margin-top:6px" class="t-caption"><span style="color:var(--jz-tier-volt);font-size:{round(13 * size)}px">Volt II</span><span class="c2" style="font-size:{round(13 * size)}px">42 to Volt I</span></div>
</div>"""


# ------------------------------------------------------------------ A: the scoreline
def a_phone():
    css = ROW_CSS + """
    .hero{position:relative;padding:14px 20px 18px;background:linear-gradient(180deg,var(--jz-stage-top),var(--jz-bg))}
    .hero:before{content:"";position:absolute;inset:0;background:radial-gradient(60% 80% at 50% 0%,rgba(226,192,122,.16),transparent 70%)}
    """
    body = f"""<div class="phone">{STATUS}
  <section class="hero">
    <div style="position:relative;text-align:center" class="a-fade"><div class="t-caption c2">Ranked, best of 3, Mixed</div><div class="t-display cg a-pop d1" style="margin-top:2px">You win</div></div>
    <div style="position:relative;display:flex;align-items:center;justify-content:space-between;margin-top:12px">
      <div style="text-align:center;width:110px" class="a-l d2"><div style="display:flex;justify-content:center">{disc(ME, 64)}</div><div class="t-label" style="margin-top:6px">NovaByte</div></div>
      <div class="num a-pop d3" style="font-size:64px;line-height:64px;font-stretch:125%;white-space:nowrap"><span class="cg">2</span><span class="c3">–</span>1</div>
      <div style="text-align:center;width:110px" class="a-r d2"><div style="display:flex;justify-content:center">{disc(OPP, 64)}</div><div class="t-label c2" style="margin-top:6px">Marlowe</div></div>
    </div>
  </section>
  <div style="padding:0 20px">{game_rows()}</div>
  <div class="panel a-rise d6" style="margin:14px 20px 0;padding:12px 14px;border-left:3px solid var(--jz-gold)">
    <div class="t-caption cg" style="font-weight:800">Best moment</div><div class="t-body">{BEST['title']}</div><div class="t-caption c2">{BEST['line']}</div></div>
  <div style="margin:12px 20px 0">{rating_block()}</div>
  <div style="position:absolute;left:20px;right:20px;bottom:36px;display:flex;gap:10px" class="a-rise d8">
    <div class="btn-sec" style="flex:1">Rematch</div><div class="btn-gold" style="flex:1.4;height:56px;font-size:18px">Next match</div></div>{HOME}</div>"""
    return page("5A Match report: the scoreline", (SCREEN, "A", "A football final score: 2–1 big between the two avatars, the three games as rows with ticks and crosses, the best moment, then the rating counting up with its bar. Next match is the gold action."), body, css, COUNT_JS)


def a_tv():
    css = ROW_CSS + ".grow{padding:22px 0}"
    body = f"""<div class="tv" style="background:radial-gradient(50% 60% at 50% 0%,rgba(226,192,122,.14),transparent 70%),linear-gradient(180deg,var(--jz-stage-top),var(--jz-stage-bottom))">
  <div style="position:absolute;left:0;right:0;top:50px;text-align:center"><span class="t-heading c2">Full time, ranked best of 3</span><div class="t-moment cg a-pop d1" style="font-size:72px;line-height:80px">NovaByte wins</div></div>
  <div style="position:absolute;left:180px;top:220px" class="a-l d2">{full_card(ME, 330)}</div>
  <div style="position:absolute;right:180px;top:220px" class="a-r d2">{full_card(OPP, 330)}</div>
  <div class="num a-pop d3" style="position:absolute;left:0;right:0;top:220px;text-align:center;font-size:150px;line-height:150px;font-stretch:125%"><span class="cg">2</span><span class="c3">–</span>1</div>
  <div style="position:absolute;left:620px;right:620px;top:400px">{game_rows(True)}</div>
  <div style="position:absolute;left:620px;right:620px;top:850px" class="a-rise d6"><div class="t-title cg">Best moment</div><div class="t-moment" style="font-size:40px;line-height:46px">{BEST['title']}</div><div class="t-heading c2" style="font-weight:600">{BEST['line']}</div></div>
</div>"""
    return page("5A Match report: the scoreline (TV)", (SCREEN, "A", "TV: full time, both cards, 2–1 at 150 px, the games between."), body, css, COUNT_JS, tv=True)


# ------------------------------------------------------------------ B: the timeline
def spark(g, w=330, h=70):
    """A made-up but plausible lead line for a game: positive = NovaByte ahead."""
    import math
    seeds = {"strikeout": [0, 4, 9, 6, 12, 18, 14, 20, 26], "racing": [0, -3, 2, -8, -15, -22, -30, -38, -46], "snake": [0, 3, -2, -6, -4, 2, 8, 14, 29]}
    pts = seeds[g["id"]]
    m = 48
    xs = [round(i * w / (len(pts) - 1)) for i in range(len(pts))]
    ys = [round(h / 2 - p * (h / 2 - 4) / m) for p in pts]
    d = " ".join(f"{'M' if i == 0 else 'L'}{x} {y}" for i, (x, y) in enumerate(zip(xs, ys)))
    return (f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}"><line x1="0" x2="{w}" y1="{h // 2}" y2="{h // 2}" stroke="var(--jz-line)" stroke-width="1.5"/>'
            f'<path d="{d}" fill="none" stroke="var(--jz-text-2)" stroke-width="2.5" stroke-linejoin="round" class="draw"/>'
            f'<circle cx="{xs[-1]}" cy="{ys[-1]}" r="4" fill="{"var(--jz-gold)" if pts[-1] > 0 else "var(--jz-text)"}"/></svg>')


def b_phone():
    css = ROW_CSS + """
    .tl{position:relative;padding-left:22px}
    .tl:before{content:"";position:absolute;left:6px;top:8px;bottom:8px;width:2px;background:var(--jz-line)}
    .node{position:relative;padding-bottom:12px}
    .node:before{content:"";position:absolute;left:-21px;top:6px;width:12px;height:12px;border-radius:50%;background:var(--jz-bg);border:2px solid var(--c)}
    .draw{stroke-dasharray:800;animation:dash 1.2s var(--jz-ease) both}
    @keyframes dash{from{stroke-dashoffset:800}}
    .star{border-left:3px solid var(--jz-gold);background:var(--jz-surface);border-radius:12px;padding:10px 12px;margin-top:6px}
    """
    nodes = ""
    for i, g in enumerate(GAMES):
        won = g["me"] > g["opp"]
        extra = f'<div class="star"><div class="t-caption cg" style="font-weight:800">Best moment</div><div class="t-caption c2">{BEST["line"]}</div></div>' if i == 2 else ""
        nodes += (f'<div class="node a-rise d{2 + i * 2}" style="--c:{"var(--jz-gold)" if won else "var(--jz-text-3)"}">'
                  f'<div style="display:flex;align-items:center;gap:8px">{tile(g["id"], 30, g["cat"])}<span class="t-body" style="flex:1">{g["name"]}</span>'
                  f'<span class="num" style="font-size:17px"><span class="{"cg" if won else "c2"}">{g["me"]}</span><span class="c3">–</span>{g["opp"]}</span>'
                  f'<span class="{"tick" if won else "cross"}"></span></div>'
                  f'<div style="margin-top:4px">{spark(g, 320, 44)}</div>{extra}</div>')
    body = f"""<div class="phone">{STATUS}
  <div style="display:flex;align-items:center;gap:12px;padding:10px 20px 14px" class="a-fade">
    {disc(ME, 44)}<div style="flex:1"><div class="t-title">You win 2–1</div><div class="t-caption c2">against Marlowe, Volt II</div></div></div>
  <div style="padding:0 20px"><div class="t-caption c3" style="margin-bottom:8px">How it went (line above the middle: you ahead)</div><div class="tl">{nodes}</div></div>
  <div style="margin:4px 20px 0">{rating_block()}</div>
  <div style="position:absolute;left:20px;right:20px;bottom:36px;display:flex;gap:10px" class="a-rise d8">
    <div class="btn-sec" style="flex:1">Rematch</div><div class="btn-gold" style="flex:1.4;height:56px;font-size:18px">Next match</div></div>{HOME}</div>"""
    return page("5B Match report: the timeline", (SCREEN, "B", "The match told as a timeline: each game a node with its score and a lead line (above the middle, you were ahead), the best moment pinned where it happened, the rating at the foot."), body, css, COUNT_JS)


def b_tv():
    css = ROW_CSS + ".draw{stroke-dasharray:2000;animation:dash 1.4s var(--jz-ease) both}@keyframes dash{from{stroke-dashoffset:2000}}"
    cols = ""
    for i, g in enumerate(GAMES):
        won = g["me"] > g["opp"]
        cols += (f'<div class="panel a-rise d{2 + i * 2}" style="flex:1;padding:24px;{"border:2px solid var(--jz-gold)" if i == 2 else ""}">'
                 f'<div style="display:flex;align-items:center;gap:14px">{tile(g["id"], 64, g["cat"])}<div style="flex:1"><div class="t-heading c3">Game {i + 1}</div><div class="t-title">{g["name"]}</div></div><span class="{"tick" if won else "cross"}" style="width:40px;height:40px"></span></div>'
                 f'<div class="num" style="font-size:72px;margin:18px 0"><span class="{"cg" if won else "c2"}">{g["me"]}</span><span class="c3">–</span>{g["opp"]}</div>{spark(g, 480, 120)}</div>')
    body = f"""<div class="tv" style="background:linear-gradient(180deg,var(--jz-stage-top),var(--jz-stage-bottom));padding:60px">
  <div style="display:flex;align-items:center;gap:24px">{disc(ME, 110)}<div><div class="t-moment" style="font-size:72px;line-height:80px">NovaByte wins 2–1</div><div class="t-title c2">against Marlowe, ranked best of 3</div></div></div>
  <div style="display:flex;gap:30px;margin-top:50px">{cols}</div>
  <div class="panel a-rise d8" style="margin-top:30px;padding:24px;border-left:6px solid var(--jz-gold)"><div class="t-heading cg">Best moment</div><div class="t-title">{BEST['title']}: {BEST['line'].lower()}</div></div>
  <div style="margin-top:30px;width:760px">{rating_block(1.8)}</div>
</div>"""
    return page("5B Match report: the timeline (TV)", (SCREEN, "B", "TV: the three games side by side with their lead lines, the deciding game outlined in gold."), body, css, COUNT_JS, tv=True)


# ------------------------------------------------------------------ C: the stat sheet
STATS = [("Games won", "2", "1"), ("Total score", "488", "479"), ("Best game", "189", "177"), ("Longest combo", "×7", "×5"), ("Time in the lead", "61%", "39%")]


def c_phone():
    css = ROW_CSS + """
    .st{display:grid;grid-template-columns:1fr 120px 1fr;align-items:center;height:36px;border-bottom:1px solid var(--jz-line);font-variant-numeric:tabular-nums}
    .st .a{font-weight:800;color:var(--jz-gold)}.st .b{text-align:right;font-weight:800;color:var(--jz-text-2)}
    .st .l{text-align:center;font-size:13px;color:var(--jz-text-3);font-weight:600}
    .mini{display:flex;gap:8px}.mini>div{flex:1;border-radius:12px;background:var(--jz-surface);padding:8px;text-align:center}
    """
    stats = "".join(f'<div class="st a-fade d{i + 3}"><span class="a">{a}</span><span class="l">{l}</span><span class="b">{b}</span></div>' for i, (l, a, b) in enumerate(STATS))
    minis = "".join(f'<div class="a-rise d{i + 2}">{tile(g["id"], 48, g["cat"], style="margin:0 auto")}<div class="t-caption" style="margin-top:4px">{g["name"]}</div>'
                    f'<div class="num" style="font-size:15px"><span class="{"cg" if g["me"] > g["opp"] else "c2"}">{g["me"]}</span><span class="c3">–</span>{g["opp"]}</div></div>' for i, g in enumerate(GAMES))
    body = f"""<div class="phone">{STATUS}
  <div style="display:flex;gap:10px;margin:8px 16px 0;align-items:center">
    <div class="a-l">{mini_card(ME, 170, 76, rating=False)}</div><div class="a-r">{mini_card(OPP, 170, 76, rating=False)}</div></div>
  <div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-top:10px" class="a-pop d1"><span class="tick"></span><span class="t-title">Win, 2–1</span></div>
  <div class="mini" style="margin:12px 16px 0">{minis}</div>
  <div style="margin:10px 20px 0">{stats}</div>
  <div class="panel a-rise d7" style="margin:12px 20px 0;padding:10px 12px;display:flex;gap:10px;align-items:center">
    <span style="width:36px;height:36px;border-radius:50%;background:var(--jz-surface-2);display:flex;align-items:center;justify-content:center;flex:none">{tile('snake', 28, 'var(--group-retro)')}</span>
    <div><div class="t-caption cg" style="font-weight:800">Best moment</div><div class="t-caption c2">{BEST['title']}: from 6 behind to win by 19</div></div></div>
  <div style="margin:10px 20px 0">{rating_block(0.9)}</div>
  <div style="position:absolute;left:20px;right:20px;bottom:30px;display:flex;gap:10px" class="a-rise d8">
    <div class="btn-sec" style="flex:1">Share</div><div class="btn-gold" style="flex:1.4;height:56px;font-size:18px">Next match</div></div>{HOME}</div>"""
    return page("5C Match report: the stat sheet", (SCREEN, "C", "A post-match stat sheet: both mini cards, the result, the three games as tiles, then head-to-head stats read across (total, best game, combo, time in the lead). Densest; the stats need new stored figures."), body, css, COUNT_JS)


def c_tv():
    css = """
    .st{display:grid;grid-template-columns:1fr 360px 1fr;align-items:center;height:78px;border-bottom:1px solid var(--jz-line);font-variant-numeric:tabular-nums}
    .st .a{font-weight:800;color:var(--jz-gold);font-size:40px;text-align:right;padding-right:40px}.st .b{font-weight:800;color:var(--jz-text-2);font-size:40px;padding-left:40px}
    .st .l{text-align:center;font-size:26px;color:var(--jz-text-3);font-weight:600}
    """
    stats = "".join(f'<div class="st a-fade d{i + 3}"><span class="a">{a}</span><span class="l">{l}</span><span class="b">{b}</span></div>' for i, (l, a, b) in enumerate(STATS))
    body = f"""<div class="tv" style="background:linear-gradient(180deg,var(--jz-stage-top),var(--jz-stage-bottom))">
  <div style="position:absolute;left:0;right:0;top:50px;text-align:center"><div class="t-moment">Match stats</div></div>
  <div style="position:absolute;left:100px;top:180px" class="a-l">{full_card(ME, 360)}</div>
  <div style="position:absolute;right:100px;top:180px" class="a-r">{full_card(OPP, 360)}</div>
  <div style="position:absolute;left:560px;right:560px;top:220px">{stats}</div>
  <div style="position:absolute;left:560px;right:560px;top:700px;display:flex;justify-content:center;gap:30px">{''.join(tile(g['id'], 120, g['cat']) for g in GAMES)}</div>
</div>"""
    return page("5C Match report: the stat sheet (TV)", (SCREEN, "C", "TV: the stats read across between the full cards."), body, css, tv=True)


PAGES = {"05-report-a": a_phone, "05-report-a-tv": a_tv, "05-report-b": b_phone, "05-report-b-tv": b_tv, "05-report-c": c_phone, "05-report-c-tv": c_tv}
