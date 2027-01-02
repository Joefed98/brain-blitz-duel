"""Each one's colours. own: a player's colours and card frame, or none, as sold. `mine` is what a player's colours change."""
from coats import *
METAL4 = {"steel": "#3b4047", "dark": "#23272d"}
def base(e, own, plate, cloth, st="#3b4047", wear=1.0, web="#3a3428", canvas="#4a4234", metal=.10, leather="#2a211a", steelb="#aeb6bd"):
    wear *= 2.0; pl = own["c"] if own else plate; tr = own and own.get("frame") not in (None, "plain", "gold")
    return dict(mine=coat(pl, wear, metal=metal), pale=coat("#d8d3c6", wear), steel=steel(st, steelb), steel_=steel(st, steelb), dark=mat("#08090b", .6, .2), cloth=stuff(cloth, 420, .82, .35, .35, .22), web=stuff(web, 460, .8, .2, fray=.6), canvas=stuff(canvas, 260, .88, .25, fray=.5), rubber=rubber(), glaze=glaze(), brass=framemat(own["frame"]) if tr else steel("#8a6430", "#e8c487", .30, .15), copper=steel("#8a4a28", "#f0a878", .30, .12), glove=stuff(leather, 180, .7, .1), boot=stuff(leather, 150, .75, .1, .5), visor=pane(e), glassdark=mat("#030507", .06, coat=1), light=charge(e, 1.8), cell=charge(e, 3.0), mark=spray("#e9e4d6"), seam=mat("#07080a", .7), seal=rubber("#1d2024"))
def look_ohm(own, e): return base(e, own, "#1f5a45", "#23302b", "#39403f", 1.0, "#4b4433", "#55503c", leather="#33261b")
def look_volta(own, e): return {**base(e, own, "#1a49b4", "#59626e", "#434a55", 1.0, "#2b2e33", "#3b4048", leather="#22252b"), "pale": coat("#dfe0dc", .8), "braid": stuff("#2a3040", 120, .6, .2)}
def look_amp(own, e): return {**base(e, own, "#d95210", "#26292e", "#3c4047", 1.0, "#2a2a2c", "#36383c", leather="#1f2023"), "pale": coat("#e9e4d8", .8), "dark": mat("#0b0c0e", .5, .2)}
def look_farad(own, e): c = own["c"] if own else "#8a0f20"; return {**base(e, own, "#8a0f20", "#17171c", "#2b2d33", 1.0, "#26211f", "#2c2624", leather="#1b1517", steelb="#c9ccd2"), "drape": stuff(own["c"] if own else "#4d0b15", 240, .72, .35, fray=.5), "lining": stuff("#111114", 300), "lacquer": coat("#17171b", .8, .26, .3, .7, dust=.25, edge="#4a4d55")}
def look_gauss(own, e): return {**base(e, own, "#dcd8cd", "#43347a", "#4a4a55", 1.1, "#3a3350", "#57507a", leather="#2a2440"), "violet": coat("#5b3bb4", .8), "rubber": rubber("#26222f")}
