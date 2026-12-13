"""Screen 1: Home as a game client (rank card, one big PLAY, today's three, the rival line)."""
from kit import *

SCREEN = "1 Home"

HEAD = f"""<header style="display:flex;align-items:center;gap:12px;padding:8px 20px 0;height:56px">
  {disc(ME, 40)}<div class="t-title" style="flex:1">Home</div>
  <span class="chip" style="color:var(--jz-gold)"><span style="width:14px;height:14px;border-radius:50%;background:var(--jz-metal-gold)"></span><span class="num">2,480</span></span>
</header>"""


def today_cards(style="cards"):
    items = [
        ("Daily Puzzle", "742", True, '<img src="assets/art/dailyPuzzle-2x.webp" alt="">', "var(--category-word)"),
        ("Daily Arcade", "3 rounds", False, '<img src="assets/art/dailyArcade-2x.webp" alt="">', "var(--jz-cyan)"),
        ("Gemstone", "Featured, best 171", False, '<img src="assets/tiles/matchup.webp" alt="" style="border-radius:10px">', "var(--group-strategy)"),
    ]
    if style == "cards":
        out = ""
        for i, (t, line, done, img, light) in enumerate(items):
            tick = '<span class="tick" style="position:absolute;top:8px;right:8px;background:var(--jz-cyan)"></span>' if done else ""
            out += (f'<div class="panel a-rise d{i + 3}" style="position:relative;flex:1;padding:10px;border:1px solid color-mix(in srgb,{light} 35%,transparent);'
                    f'background:radial-gradient(120% 80% at 50% 0%,color-mix(in srgb,{light} 22%,transparent),transparent 70%),var(--jz-surface)">'
                    f'{tick}<div style="width:56px;height:56px;margin:2px auto 8px">{img.replace("<img", "<img style=\"width:56px;height:56px;object-fit:contain\"", 1)}</div>'
                    f'<div class="t-caption" style="color:var(--jz-text);text-align:center" data-fit>{t}</div>'
                    f'<div class="t-caption c3 num" style="text-align:center;font-weight:700">{line}</div></div>')
        return f'<div style="display:flex;gap:10px">{out}</div>'
    return items


RIVAL_TEXT = "Kez is 12 ahead of you. One win passes them."


# ------------------------------------------------------------------ A: the rank card
def dir_a():
    css = """
    .rank{position:relative;margin:8px 20px 0;height:178px;border-radius:16px;overflow:hidden;border:1.5px solid var(--jz-tier-volt)}
    .rank .art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.55}
    .rank .sh{position:absolute;inset:0;background:linear-gradient(90deg,var(--jz-card-base) 30%,rgba(10,16,34,.55))}
    .bar{height:8px;border-radius:4px;background:var(--jz-surface-2);overflow:hidden}
    .bar i{display:block;height:100%;width:61%;background:var(--jz-tier-volt);transform-origin:left;animation:grow 1.1s .4s var(--jz-ease) both}
    """
    body = f"""<div class="phone">{STATUS}{HEAD}
  <section class="rank a-rise">
    <img class="art" src="assets/card/galaxy.webp" alt=""><div class="sh"></div>
    <div style="position:relative;display:flex;gap:16px;padding:18px 18px 0">
      {emblem('volt', 86)}
      <div style="flex:1">
        <div class="t-caption c3">Joulz Rating, Season 1</div>
        <div class="num" style="font-size:44px;line-height:48px">1,342</div>
        <div class="t-body" style="color:var(--jz-tier-volt)">Volt II</div>
      </div>
    </div>
    <div style="position:relative;padding:12px 18px 0">
      <div class="bar"><i></i></div>
      <div style="display:flex;justify-content:space-between;margin-top:6px" class="t-caption"><span class="c2">58 to Volt I</span><span class="c3">23 days left in the season</span></div>
    </div>
  </section>
  <div style="padding:20px 20px 0">
    <div class="btn-gold a-pop d2" style="height:76px;font-size:28px;letter-spacing:.06em"><span class="up">Play</span></div>
    <div style="display:flex;justify-content:center;gap:8px;margin-top:12px" class="a-fade d3"><span class="chip">Ranked</span><span class="chip">Best of 3</span><span class="chip">Mixed</span><span class="chip" style="color:var(--jz-cyan)">Change</span></div>
  </div>
  <div style="padding:22px 20px 0"><div class="t-heading a-fade d3" style="margin-bottom:10px">Today</div>{today_cards()}</div>
  <div class="panel a-rise d6" style="margin:16px 20px 0;padding:12px 14px;display:flex;align-items:center;gap:12px">
    {disc(KEZ, 40)}<div style="flex:1"><div class="t-label" style="color:var(--jz-text)">{RIVAL_TEXT}</div><div class="t-caption c3">Kez, Volt I 1,354</div></div>
    <span class="t-caption cc" style="font-weight:700">View</span>
  </div>
  {tabbar('Home')}{HOME}</div>"""
    return page("1A Home: rank card", (SCREEN, "A", "The rank card first: your tier, rating and the bar to the next division, then one big PLAY with the mode as chips. Closest to today's Home; the hero becomes the rank card."), body, css)


# ------------------------------------------------------------------ B: the client lobby
def dir_b():
    css = """
    .bg{position:absolute;left:0;right:0;top:0;height:520px;width:100%;object-fit:cover;opacity:.75}
    .bgfade{position:absolute;left:0;right:0;top:0;height:560px;background:linear-gradient(180deg,rgba(6,8,15,.4) 0%,rgba(6,8,15,.1) 30%,var(--jz-bg) 92%)}
    .seg{display:flex;background:#06080F;border-radius:12px;padding:3px;box-shadow:inset 0 2px 3px rgba(0,0,0,.5)}
    .seg span{flex:1;height:36px;display:flex;align-items:center;justify-content:center;border-radius:9px;font-size:15px;font-weight:700;color:var(--jz-text-3)}
    .seg .on{background:var(--jz-surface-3);color:var(--jz-text)}
    .dock{position:absolute;left:0;right:0;bottom:84px;padding:12px 20px 14px;background:linear-gradient(180deg,rgba(11,15,28,0),var(--jz-bg-raised) 30%)}
    .pulse{width:8px;height:8px;border-radius:50%;background:var(--jz-cyan);animation:pulse 1.6s infinite}
    @keyframes pulse{50%{opacity:.35}}
    .float{animation:rise .6s var(--jz-ease) both,bob 5s 1s ease-in-out infinite}
    @keyframes bob{50%{transform:translateY(-4px)}}
    """
    strip = ""
    for t, line, done, img, light in today_cards("list"):
        tk = '<span class="tick" style="background:var(--jz-cyan);width:18px;height:18px"></span>' if done else '<span style="width:18px"></span>'
        strip += (f'<div style="flex:1;display:flex;align-items:center;gap:8px;min-width:0">'
                  f'<div style="width:34px;height:34px;flex:none">{img.replace("<img", "<img style=\"width:34px;height:34px;object-fit:contain\"", 1)}</div>'
                  f'<div style="min-width:0;flex:1"><div class="t-caption" style="color:var(--jz-text)" data-fit>{t}</div><div class="t-caption c3 num" data-fit>{line}</div></div></div>')
    body = f"""<div class="phone">
  <img class="bg" src="assets/card/galaxy.webp" alt=""><div class="bgfade"></div>
  <div style="position:relative">{STATUS}{HEAD}</div>
  <div style="position:relative;margin:4px 20px 0;padding:8px 12px;border-radius:12px;background:rgba(6,8,15,.72);display:flex;align-items:center;gap:10px" class="a-fade d2">
    {disc(KEZ, 26)}<span class="t-caption" style="color:var(--jz-text)">{RIVAL_TEXT}</span>
  </div>
  <div style="position:relative;display:flex;justify-content:center;margin-top:18px">
    <div class="float">{full_card(ME, 196)}</div>
  </div>
  <div style="position:relative;text-align:center;margin-top:12px" class="a-fade d4">
    <div class="t-caption c2">58 to Volt I</div>
  </div>
  <div style="position:relative;margin:16px 20px 0" class="a-fade d3"><div class="seg"><span class="on">Ranked</span><span>Rooms</span><span>Practice</span></div></div>
  <div style="position:relative;margin:12px 20px 0;padding:10px 12px;display:flex;gap:10px;border-radius:12px;background:var(--jz-surface)" class="a-rise d5">{strip}</div>
  <div class="dock">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px" class="t-caption">
      <span class="c2">Best of 3, Mixed</span><span style="display:flex;align-items:center;gap:6px" class="cc"><i class="pulse"></i><span class="num">1,206</span> playing now</span>
    </div>
    <div class="btn-gold a-pop d6" style="height:68px;font-size:26px;letter-spacing:.08em"><span class="up">Play</span></div>
  </div>
  {tabbar('Home')}{HOME}</div>"""
    return page("1B Home: client lobby", (SCREEN, "B", "A game-client lobby: your card stands centre stage on its own art, the modes as one switch, PLAY docked above the tabs like a launcher, today's three as a strip."), body, css)


# ------------------------------------------------------------------ C: the broadcast
def dir_c():
    css = """
    .ticker{height:30px;background:var(--jz-surface);border-top:1px solid var(--jz-line);border-bottom:1px solid var(--jz-line);overflow:hidden;position:relative;display:flex;align-items:center}
    .ticker .run{display:flex;gap:28px;white-space:nowrap;padding-left:62px;animation:tick 24s linear infinite}
    @keyframes tick{to{transform:translateX(-50%)}}
    .ticker .tag{position:absolute;left:0;top:0;bottom:0;display:flex;align-items:center;padding:0 8px;background:var(--jz-red);color:var(--jz-bg);font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;z-index:1}
    .ring{position:relative;width:212px;height:212px;margin:14px auto 0}
    .ring svg{position:absolute;inset:0}
    .ring .arc{stroke-dasharray:540;stroke-dashoffset:211;animation:charge 1.4s .3s var(--jz-ease) both}
    @keyframes charge{from{stroke-dashoffset:540}}
    .sched{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--jz-line)}
    .lower{display:flex;align-items:stretch;height:52px;border-radius:12px;overflow:hidden;background:var(--jz-surface)}
    """
    tick_items = ["Kez is 12 ahead of you", "Priya_P reached Surge III", "Today's featured game: Gemstone", "1,206 playing now", "Daily Puzzle best today: 1,108"]
    run = "".join(f'<span class="t-caption" style="color:var(--jz-text-2)">{t}</span>' for t in tick_items * 2)
    rows = ""
    for t, line, done, img, light in today_cards("list"):
        right = '<span class="tick" style="background:var(--jz-cyan)"></span>' if done else '<span class="t-caption c2" style="font-weight:700">Play</span>'
        rows += (f'<div class="sched"><div style="width:40px;height:40px;flex:none">{img.replace("<img", "<img style=\"width:40px;height:40px;object-fit:contain\"", 1)}</div>'
                 f'<div style="flex:1"><div class="t-label" style="color:var(--jz-text)">{t}</div><div class="t-caption c3 num">{line}</div></div>{right}</div>')
    body = f"""<div class="phone">{STATUS}{HEAD}
  <div class="ticker a-fade"><span class="tag">Live</span><div class="run">{run}</div></div>
  <div class="ring a-pop d1">
    <svg viewBox="0 0 212 212"><circle cx="106" cy="106" r="86" fill="none" stroke="var(--jz-surface-2)" stroke-width="8"/>
      <circle class="arc" cx="106" cy="106" r="86" fill="none" stroke="var(--jz-tier-volt)" stroke-width="8" stroke-linecap="round" transform="rotate(-90 106 106)"/></svg>
    <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">
      {emblem('volt', 70)}
      <div class="num" style="font-size:40px;line-height:44px;margin-top:4px">1,342</div>
      <div class="t-label" style="color:var(--jz-tier-volt)">Volt II</div>
    </div>
  </div>
  <div class="t-caption c2" style="text-align:center;margin-top:4px">58 to Volt I</div>
  <div style="padding:14px 20px 0"><div class="btn-gold a-pop d3" style="height:64px;font-size:24px;letter-spacing:.06em"><span class="up">Play ranked</span></div></div>
  <div style="padding:14px 20px 0" class="a-rise d4">
    <div class="lower">
      <div style="flex:1;display:flex;align-items:center;gap:8px;padding:0 10px">{disc(ME, 32)}<div><div class="t-caption c2">You</div><div class="num" style="font-size:17px">1,342</div></div></div>
      <div style="width:84px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--jz-cyan-panel)"><div class="t-caption cc" style="font-weight:800">Rival</div><div class="num cc" style="font-size:15px">12 gap</div></div>
      <div style="flex:1;display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:0 10px;text-align:right"><div><div class="t-caption c2">Kez</div><div class="num" style="font-size:17px">1,354</div></div>{disc(KEZ, 32)}</div>
    </div>
  </div>
  <div style="padding:10px 20px 0" class="a-rise d5"><div style="display:flex;justify-content:space-between;align-items:baseline"><div class="t-heading">Today</div><span class="t-caption c3">Ends in 7 h 12 min</span></div>{rows}</div>
  {tabbar('Home')}{HOME}</div>"""
    return page("1C Home: broadcast", (SCREEN, "C", "A sports broadcast: a LIVE ticker of rivals and records, your rank in a charge ring, PLAY under it, the rival as a head-to-head lower third and today's three as tonight's schedule."), body, css)


PAGES = {"01-home-a": dir_a, "01-home-b": dir_b, "01-home-c": dir_c}
