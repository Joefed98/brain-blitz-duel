"""Screen 3: the VS screen before a match (both cards, ratings, tiers, head-to-head). Phone and TV."""
from kit import *

SCREEN = "3 VS screen"

FORM_ME, FORM_OPP = "WWLWW", "LWWLW"
H2H_LAST = "WLWWLLW"  # the last seven meetings, oldest first, from NovaByte's side (4–3)
G1 = GAMES[0]


def form(s, size=20):
    return "".join(f'<span class="{"tick" if c == "W" else "cross"}" style="width:{size}px;height:{size}px"></span>' for c in s)


def next_game(size=40, cls=""):
    return (f'<div class="{cls}" style="display:flex;align-items:center;gap:10px">{tile(G1["id"], size, G1["cat"])}'
            f'<div><div class="t-caption c3">Game 1 of 3</div><div class="t-body">{G1["name"]}</div></div></div>')


VS_BG = """
.vsbg{position:absolute;inset:0;background:linear-gradient(180deg,var(--jz-stage-top),var(--jz-stage-bottom))}
.vsbg:before,.vsbg:after{content:"";position:absolute;inset:0}
.vsbg:before{background:radial-gradient(60% 60% at 0% 30%,color-mix(in srgb,var(--jz-player-you) 26%,transparent),transparent 70%)}
.vsbg:after{background:radial-gradient(60% 60% at 100% 70%,color-mix(in srgb,var(--jz-player-opp) 26%,transparent),transparent 70%)}
.vsmark{font-weight:900;font-stretch:125%;color:var(--jz-text);letter-spacing:-.02em}
.grule{height:2px;background:var(--jz-gold);transform-origin:center;animation:grow .7s .3s var(--jz-ease) both}
"""


# ------------------------------------------------------------------ A: the split
def a_phone():
    css = VS_BG + """
    .split{position:absolute;left:0;right:0;top:0;bottom:0;background:linear-gradient(118deg,transparent 49.6%,var(--jz-gold) 49.8%,var(--jz-gold) 50.2%,transparent 50.4%);opacity:.5}
    """
    body = f"""<div class="phone"><div class="vsbg"></div><div class="split a-fade d3"></div><div style="position:relative">{STATUS}</div>
  <div style="position:relative;text-align:center;margin-top:8px" class="a-fade"><span class="chip">Ranked, best of 3, Mixed</span></div>
  <div style="position:absolute;left:16px;top:96px" class="a-l d1">{full_card(ME, 190)}</div>
  <div style="position:absolute;right:16px;top:370px" class="a-r d2">{full_card(OPP, 190)}</div>
  <div class="vsmark a-pop d4" style="position:absolute;left:228px;top:210px;font-size:64px">VS</div>
  <div style="position:absolute;left:24px;top:470px;width:150px" class="a-fade d5">
    <div class="t-caption c3">Head-to-head</div>
    <div class="num" style="font-size:40px;line-height:44px"><span class="cg">4</span><span class="c3">–</span>3</div>
    <div class="t-caption c2">Last met 2 days ago, you won 2–1</div>
  </div>
  <div style="position:absolute;left:20px;right:20px;bottom:44px" class="a-rise d6">
    <div class="grule" style="margin-bottom:14px"></div>
    <div style="display:flex;justify-content:space-between;align-items:center">{next_game(44)}<div class="t-caption c3" style="text-align:right">Starts in<div class="num" style="font-size:24px;color:var(--jz-text)">3</div></div></div>
  </div>{HOME}</div>"""
    return page("3A VS: the split", (SCREEN, "A", "A gold diagonal splits the screen; each side lit in its player's colour (StageBackdrop's versus mode). Full cards top-left and bottom-right, the head-to-head in the gap, the first game under a gold rule."), body, css)


def a_tv():
    css = VS_BG + """
    .split{position:absolute;inset:0;background:linear-gradient(105deg,transparent 49.85%,var(--jz-gold) 49.9%,var(--jz-gold) 50.1%,transparent 50.15%);opacity:.5}
    """
    body = f"""<div class="tv"><div class="vsbg"></div><div class="split a-fade d3"></div>
  <div style="position:absolute;left:0;right:0;top:48px;text-align:center" class="a-fade"><span class="live">Live</span> <span class="t-heading" style="margin-left:10px">Ranked, best of 3, Mixed</span></div>
  <div style="position:absolute;left:220px;top:170px" class="a-l d1">{full_card(ME, 400)}</div>
  <div style="position:absolute;right:220px;top:170px" class="a-r d2">{full_card(OPP, 400)}</div>
  <div class="vsmark a-pop d4" style="position:absolute;left:0;right:0;top:330px;text-align:center;font-size:180px;line-height:180px">VS</div>
  <div style="position:absolute;left:0;right:0;top:560px;text-align:center" class="a-fade d5">
    <div class="t-heading c3">Head-to-head</div><div class="num" style="font-size:96px;line-height:100px"><span class="cg">4</span><span class="c3">–</span>3</div>
    <div class="t-heading c2" style="font-weight:600">Last met 2 days ago</div></div>
  <div style="position:absolute;left:620px;right:620px;bottom:70px" class="a-rise d6"><div class="grule" style="margin-bottom:20px"></div>
    <div style="display:flex;justify-content:center;transform:scale(1.6);transform-origin:top center">{next_game(48)}</div></div>
</div>"""
    return page("3A VS: the split (TV)", (SCREEN, "A", "TV: the same split at 1920×1080, cards at 400 px, the VS at 180 px for the back of the room."), body, css, tv=True)


# ------------------------------------------------------------------ B: tale of the tape
TAPE = [
    ("Joulz Rating", "1,342", "1,377", 0),
    ("Tier", "Volt II", "Volt II", None),
    ("Season record", "31–22", "38–30", None),
    ("Win rate", "58%", "56%", 1),
    ("Best game", "Strikeout 196", "Apex 199", 0),
    ("Last five", "FORM_ME", "FORM_OPP", None),
]


def tape_rows(size=1.0):
    out = ""
    for i, (lab, a, b, fav) in enumerate(TAPE):
        fa = form(FORM_ME, round(16 * size)) if a == "FORM_ME" else a
        fb = form(FORM_OPP, round(16 * size)) if b == "FORM_OPP" else b
        ca = "var(--jz-text)" if fav in (1, None) else "var(--jz-text-2)"
        cb = "var(--jz-text)" if fav in (0, None) else "var(--jz-text-2)"
        if lab == "Tier":
            ca = cb = "var(--jz-tier-volt)"
        out += (f'<div class="trow a-rise d{i + 3}"><div class="ta" style="color:{ca}">{fa}</div>'
                f'<div class="tl">{lab}</div><div class="tb" style="color:{cb}">{fb}</div></div>')
    return out


def b_phone():
    css = """
    .trow{display:grid;grid-template-columns:1fr 112px 1fr;align-items:center;min-height:44px;border-bottom:1px solid var(--jz-line)}
    .ta,.tb{font-weight:800;font-size:16px;font-variant-numeric:tabular-nums;display:flex;gap:3px}
    .ta{justify-content:flex-start}.tb{justify-content:flex-end;text-align:right}
    .tl{text-align:center;font-size:13px;font-weight:600;color:var(--jz-text-3)}
    .h2h{display:flex;align-items:center;justify-content:center;gap:14px;margin:14px 20px 0;padding:14px;border-radius:16px;background:var(--jz-cyan-panel)}
    """
    body = f"""<div class="phone">{STATUS}
  <div style="text-align:center;margin-top:6px" class="a-fade"><div class="t-caption c2 up" style="letter-spacing:.12em">Tale of the tape</div></div>
  <div style="display:flex;gap:10px;margin:12px 16px 0">
    <div class="a-l d1">{mini_card(ME, 174, 84, rating=False)}</div><div class="a-r d1">{mini_card(OPP, 174, 84, rating=False)}</div></div>
  <div style="margin:10px 20px 0">{tape_rows()}</div>
  <div class="h2h a-pop d9">
    <div style="display:flex;gap:4px">{form(H2H_LAST, 18)}</div>
    <div><div class="t-caption cc" style="font-weight:800">Head-to-head</div><div class="num" style="font-size:24px"><span class="cg">4</span>–3</div></div>
  </div>
  <div style="position:absolute;left:20px;right:20px;bottom:40px;display:flex;justify-content:space-between;align-items:center" class="a-fade d10">{next_game(44)}<span class="t-caption c3">Starting</span></div>{HOME}</div>"""
    return page("3B VS: tale of the tape", (SCREEN, "B", "A boxing broadcast's tale of the tape: both mini cards, then a stat table read across (rating, tier, record, best game, form), the stronger side in white. The head-to-head's last seven meetings as ticks and crosses."), body, css)


def b_tv():
    css = """
    .trow{display:grid;grid-template-columns:1fr 260px 1fr;align-items:center;min-height:84px;border-bottom:1px solid var(--jz-line)}
    .ta,.tb{font-weight:800;font-size:32px;white-space:nowrap;font-variant-numeric:tabular-nums;display:flex;gap:6px}
    .ta{justify-content:flex-end;padding-right:40px}.tb{justify-content:flex-start;padding-left:40px}
    .tl{text-align:center;font-size:24px;font-weight:600;color:var(--jz-text-3)}
    """
    body = f"""<div class="tv" style="background:linear-gradient(180deg,var(--jz-stage-top),var(--jz-stage-bottom))">
  <div style="position:absolute;left:0;right:0;top:40px;text-align:center" class="a-fade"><span class="live">Live</span><span class="t-title up" style="margin-left:14px;letter-spacing:.12em">Tale of the tape</span></div>
  <div style="position:absolute;left:70px;top:130px" class="a-l d1">{full_card(ME, 380)}</div>
  <div style="position:absolute;right:70px;top:130px" class="a-r d1">{full_card(OPP, 380)}</div>
  <div style="position:absolute;left:520px;right:520px;top:140px">{tape_rows(2)}
    <div class="a-pop d9" style="display:flex;align-items:center;justify-content:center;gap:24px;margin-top:30px;padding:20px;border-radius:16px;background:var(--jz-cyan-panel)">
      <div style="display:flex;gap:6px">{form(H2H_LAST, 30)}</div><div class="num" style="font-size:52px"><span class="cg">4</span>–3</div></div>
  </div>
  <div style="position:absolute;left:0;right:0;bottom:60px;display:flex;justify-content:center;transform:scale(1.6)" class="a-fade d10">{next_game(48)}</div>
</div>"""
    return page("3B VS: tale of the tape (TV)", (SCREEN, "B", "TV: full cards flank the tape; rows at 36 px read from across a room."), body, css, tv=True)


# ------------------------------------------------------------------ C: the card duel
def c_phone():
    css = VS_BG + """
    .fan{position:relative;height:400px;margin-top:70px}
    .fan .l{position:absolute;left:22px;top:10px;transform:rotate(-5deg);animation:inL .7s .1s var(--jz-ease) both}
    .fan .r{position:absolute;right:22px;top:60px;transform:rotate(5deg);animation:inR .7s .25s var(--jz-ease) both}
    @keyframes inL{from{opacity:0;transform:translateX(-140px) rotate(-20deg)}}
    @keyframes inR{from{opacity:0;transform:translateX(140px) rotate(20deg)}}
    .chev{position:absolute;left:50%;top:150px;width:64px;height:64px;margin-left:-32px;border-radius:50%;background:var(--jz-bg);border:2px solid var(--jz-gold);display:flex;align-items:center;justify-content:center;z-index:3}
    .meet{display:flex;justify-content:center;gap:6px}
    """
    body = f"""<div class="phone"><div class="vsbg"></div><div style="position:relative">{STATUS}</div>
  <div class="fan"><div class="l">{full_card(ME, 172)}</div><div class="r">{full_card(OPP, 172)}</div>
    <div class="chev a-pop d6"><span class="vsmark" style="font-size:26px">VS</span></div></div>
  <div style="position:relative;text-align:center" class="a-rise d7">
    <div class="t-caption c3">Your last seven against Marlowe</div>
    <div class="meet" style="margin-top:8px">{form(H2H_LAST, 26)}</div>
    <div class="t-label c2" style="margin-top:10px">You lead <span class="num cg">4–3</span>. Marlowe is 35 higher.</div>
  </div>
  <div style="position:absolute;left:20px;right:20px;bottom:40px;display:flex;justify-content:center" class="a-fade d8">{next_game(44)}</div>{HOME}</div>"""
    return page("3C VS: card duel", (SCREEN, "C", "The two full cards fly in and fan like a hand of trading cards, a VS seal between them. Few words: the last seven meetings and one line that names the gap."), body, css)


def c_tv():
    css = VS_BG + """
    .l{position:absolute;left:430px;top:110px;transform:rotate(-6deg);animation:inL .7s .1s var(--jz-ease) both}
    .r{position:absolute;right:430px;top:150px;transform:rotate(6deg);animation:inR .7s .25s var(--jz-ease) both}
    @keyframes inL{from{opacity:0;transform:translateX(-300px) rotate(-20deg)}}
    @keyframes inR{from{opacity:0;transform:translateX(300px) rotate(20deg)}}
    """
    body = f"""<div class="tv"><div class="vsbg"></div>
  <div class="l">{full_card(ME, 440)}</div><div class="r">{full_card(OPP, 440)}</div>
  <div class="a-pop d6" style="position:absolute;left:880px;top:350px;width:160px;height:160px;border-radius:50%;background:var(--jz-bg);border:3px solid var(--jz-gold);display:flex;align-items:center;justify-content:center"><span class="vsmark" style="font-size:64px">VS</span></div>
  <div style="position:absolute;left:0;right:0;bottom:70px;text-align:center" class="a-rise d7">
    <div style="display:flex;justify-content:center;gap:10px">{form(H2H_LAST, 40)}</div>
    <div class="t-title c2" style="margin-top:14px">NovaByte leads <span class="num cg">4–3</span></div></div>
</div>"""
    return page("3C VS: card duel (TV)", (SCREEN, "C", "TV: the fan at 440 px cards, the meetings row under it."), body, css, tv=True)


PAGES = {"03-vs-a": a_phone, "03-vs-a-tv": a_tv, "03-vs-b": b_phone, "03-vs-b-tv": b_tv, "03-vs-c": c_phone, "03-vs-c-tv": c_tv}
