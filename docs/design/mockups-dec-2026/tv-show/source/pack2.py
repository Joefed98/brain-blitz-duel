import subprocess,json,sys
from PIL import Image
from concurrent.futures import ThreadPoolExecutor as E
D=sys.argv[1]
TW,KY,EX=json.loads(subprocess.check_output(["node","-e","import('./sheets.mjs').then(m=>console.log(JSON.stringify([m.TW,m.KY,m.EX])))"]))
J=[(f"fd/{k}.png",f"frames/{i+1:02d}-{s}.webp") for i,(k,s,_) in enumerate(TW)]
J+=[(f"fd/{k}.png",f"key/{k}.webp") for _,l in KY for k in l]+[(f"fe/{k}.png",f"extras/{k}.webp") for k,_ in EX]+[("fd/titlep.png","key/title-puzzle.webp")]
J+=[(f"{k}.sheet.png",f"{k}.webp") for k in("contact-show","contact-key","contact-extras","three-way","poses")]
def f(j):Image.open(j[0]).convert("RGB").save(D+"/round-2/"+j[1],quality=88,method=4)
list(E(4).map(f,J));print(len(J))
