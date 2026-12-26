"""What each design is made of, as sold (own is None) or in a player's colours (own: c, c2, frame).
The suit is cloth on every one of them, woven and matt like the Captain's, in a colour of its own. The plates shine. Only glass, one emblem and one piece of kit are lit."""
from paint import *
from paint import _p, _math, _attr
def suit(base, a=None, sheen=.5, line=None, n=300):
    """Heavy woven cloth, with a second colour down the outside of the legs, the arms and the ribs."""
    def mk():
        m = weave(base, .78, n, .34, sheen, mix(base, "#ffffff", .45), .14).copy(); t, N, L, b = _p(m); col = b.inputs["Base Color"].links[0].from_socket if b.inputs["Base Color"].links else None
        for c, sh in ((line, .0032), (a, 0)):
            if not c: continue
            q = _math(N, L, "MULTIPLY_ADD", _math(N, L, "SUBTRACT", _attr(N, "a"), sh), -900., .5, True); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(q, x.inputs[0]); x.inputs[7].default_value = lin(c)
            if col is None: x.inputs[6].default_value = b.inputs["Base Color"].default_value
            else: L.new(col, x.inputs[6])
            col = x.outputs[2]
        if col is not None: L.new(col, b.inputs["Base Color"])
        return m
    return fresh(("suit", base, a, line, sheen), mk)
def plate(c, k=.45, border=None, edge=None, wear=.45): return candy(c, mix(c, "#05060a", .62), .18, .22, k, edge or mix(c, "#ffffff", .6), wear, border=border or mix(c, "#07080a", .80), grime=.7)
def white(c="#e9e8e4", a="#c9ccd4", z="#7c8494"): return pearl(c, a, z, .22, .10, .4, "#ffffff", "#22252d")
def base(e, own, steel="#c9d0d8"): return dict(armour=worn("#1a1d23"), heavy=worn("#2a2f38", .36, .6, .4, "#97a3b0", .45), dark=mat("#090b0e", .55, .2), seal=mat("#22262d", .6, sheen=.3), glove=leather_("#17191e"), boot=leather_("#1a1c21", .42), sole=mat("#0c0d10", .7), visor=glass(e), light=lite(e, 1.25, .35), trim=chrome(steel, .16), helm=worn("#1b1e24", .26, .4, .7))
def look_ohm_trooper(own, e):
    pl = own["c"] if own else "#0f6b45"; return {**base(e, own), "cloth": suit("#1f3b33", "#14251f"), "mine": plate(pl, .45), "trim": metal("copper"), "heavy": worn("#22302c", .38, .55, .4, "#8fb0a2", .4), "helm": worn("#15211d", .26, .4, .7), "glove": leather_("#2b1d14"), "boot": leather_("#2b1d14", .42)}
def look_static_duel(own, e):
    pl = own["c"] if own else "#eceae5"; return {**base(e, own, "#aeb5c0"), "cloth": suit("#4d0d18", "#17131a"), "mine": plate(pl, .3) if own else white(), "helm": white(), "crest": plate("#9c0e1e", .5), "light": lite(e, 1.2, .06), "drape": weave(own["c"] if own else "#17161b", .8, 380, .25, .4, "#8a8f9c", .2), "lining": satin("#a80f22", "#4a0610"), "glove": leather_("#19171b"), "boot": leather_("#241015")}
def look_spark_racer(own, e):
    pl = own["c"] if own else "#93dd0a"; return {**base(e, own), "cloth": suit("#d9ddd8", "#23272b", .3, "#8fd60c" if not own else own["c"]), "mine": plate(pl, .4, "#16200a" if not own else None), "pale": white("#f1f3ef", "#d3dad2", "#8b968c"), "helm": white("#f1f3ef", "#d3dad2", "#8b968c"), "heavy": worn("#272c31", .34, .6, .5), "glove": leather_("#1a1d1f"), "boot": leather_("#22272a")}
def look_flux_nav(own, e):
    pl = own["c"] if own else "#6a3ad0"; return {**base(e, own, "#dcd6e8"), "cloth": suit("#33215c", "#171026"), "mine": plate(pl, .5), "pale": white("#eee9f7", "#cfc0ee", "#7a62b4"), "helm": worn("#1d1430", .26, .4, .7), "drape": weave(pl if own else "#43259a", .7, 380, .22, .6, "#c9b2ff", .16), "lining": satin("#1c0f38", "#0a0518"), "heavy": worn("#2a2340", .36, .6, .4, "#a99cc8", .4), "glove": leather_("#1a1424"), "boot": leather_("#241a38")}
def look_ember_breach(own, e):
    pl = own["c"] if own else "#e2560c"; return {**base(e, own, "#d2c4b4"), "cloth": suit("#40302a", "#1a1412", .35), "mine": plate(pl, .35, "#1a0f0a" if not own else None, wear=.75, edge="#d9cabb"), "trim": metal("brass"), "heavy": worn("#33302e", .40, .65, .3, "#a89c90", .6), "armour": worn("#231f1d", .36, .55, .5, "#a89c90", .55), "helm": worn("#231f1d", .3, .5, .6), "glove": leather_("#5a3418"), "boot": leather_("#4a2c16", .42)}
def look_coil_mark(own, e):
    pl = own["c"] if own else "#1b49c4"; return {**base(e, own), "cloth": suit("#5b6472", "#39414d", .35), "mine": plate(pl, .5), "drape": weave(pl if own else "#1c3676", .82, 340, .32, .5, "#8fb0ff", .22), "lining": weave("#0e1730", .85, 340, .3, .2), "heavy": worn("#29303c", .36, .6, .4), "glove": leather_("#20242c"), "boot": leather_("#262b35", .42)}
def look_static_coat(own, e):
    pl = own["c"] if own else "#8d1220"; return {**base(e, own, "#b9bfc9"), "cloth": suit("#23242b", "#101116"), "mine": plate(pl, .55), "drape": leather_(own["c"] if own else "#5e0c17", .42), "light": lite(e, 1.2, .06), "lining": satin("#17161b", "#060607"), "heavy": worn("#1d1f26", .28, .6, .6, "#8a929f", .4), "armour": worn("#15171c", .24, .5, .8), "boot": leather_("#16161a", .34)}
def look_spark_runner(own, e):
    pl = own["c"] if own else "#8fd60c"; return {**base(e, own), "cloth": suit("#2b3135", "#171b1d", .35, "#8fd60c" if not own else own["c"]), "mine": plate(pl, .4, "#16200a" if not own else None), "pale": white("#f1f3ef", "#d3dad2", "#8b968c"), "helm": white("#f1f3ef", "#d3dad2", "#8b968c"), "drape": weave(pl if own else "#7fbf0e", .8, 340, .3, .5, "#eaffb0", .2), "lining": weave(mix(pl, "#0a1206", .45), .8, 340, .3, .3), "heavy": worn("#272c31", .34, .6, .5)}
def look_flux_mag(own, e):
    pl = own["c"] if own else "#6a3ad0"; return {**base(e, own, "#e2deea"), "cloth": suit("#3a3a48", "#1d1c28", .35), "mine": plate(pl, .55), "heavy": worn("#2a2736", .36, .6, .4, "#a99cc8", .4), "helm": worn("#1d1430", .26, .4, .7), "glove": leather_("#1a1424"), "boot": leather_("#221c30", .42)}
def look_ember_fire(own, e):
    pl = own["c"] if own else "#d64a0a"; return {**base(e, own, "#d2c4b4"), "cloth": suit("#6e4522", "#4a2d16", .35), "mine": plate(pl, .35, "#1a0f0a" if not own else None, wear=.6, edge="#d9cabb"), "drape": weave(pl if own else "#8f5626", .86, 260, .42, .4, "#ffd9a8", .28), "lining": weave("#2a1c14", .85, 300, .3, .2), "pale": white("#dfe3e2", "#bfc6c8", "#7d868a"), "trim": metal("brass"), "heavy": worn("#33302e", .40, .6, .3, "#a89c90", .6), "armour": worn("#1f1d1c", .40, .4, .5, "#a89c90", .5), "helm": worn("#231f1d", .3, .5, .6), "glove": leather_("#4a2c16"), "boot": leather_("#241d1a", .42)}
def look_coil_charge(own, e):
    pl = own["c"] if own else "#1b49c4"; return {**base(e, own), "cloth": suit("#1c2740", "#0f1626"), "mine": plate(pl, .5), "heavy": worn("#29303c", .36, .6, .4), "trim": metal("copper") if False else chrome("#c9d3de", .14), "boot": leather_("#1c2230", .42)}
