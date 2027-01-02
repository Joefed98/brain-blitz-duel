import subprocess,json,sys
from PIL import Image
from concurrent.futures import ThreadPoolExecutor as E
D=sys.argv[1]+"/round-3/"
TW,KY=json.loads(subprocess.check_output(["node","-e","import('./sheets3.mjs').then(m=>console.log(JSON.stringify([m.TW,m.KY])))"]))
J=[(f"fr3/{k}.png",f"frames/{i+1:02d}-{s}.webp") for i,(k,s,_) in enumerate(TW)]+[(f"fr3/{k}.png",f"key/{k}.webp") for k,_ in KY]
J+=[(f"fr3/{a}_{n}.png",f"compare/{b}-{n}.webp") for n in(4,8,16) for a,b in(("r2","round-2"),("cx","codex-lanes"))]
J+=[(f"{k}.sheet.png",f"{k}.webp") for k in("contact-show","contact-key","three-way-4","three-way-8","three-way-16")]+[("fr3/names.png","names-16.webp"),("fr3/live8.png","clip-poster.webp"),("../cx/11.png","codex-original.webp")]
def f(j):Image.open(j[0]).convert("RGB").save(D+j[1],quality=88,method=4)
list(E(4).map(f,J));print(len(J))
