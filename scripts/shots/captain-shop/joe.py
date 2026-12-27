"""Lay out the Cycles prints and same-camera triangle masks. No image references go into the model."""
import csv
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

out = Path("docs/design/captain-shop-dec26/joe")
tmp = Path(sys.argv[1])
navy, gold, ice, white = "#0B1222", "#FFCB51", "#60F1FF", "#EFF6FF"
font = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def label(im, x, y, s, size, color=white):
    ImageDraw.Draw(im).text((x, y), s, fill=color, font=ImageFont.truetype(font, size), anchor="mm")


def add(im, path, x, y, w, h):
    a = Image.open(path).convert("RGBA").resize((w, h), Image.Resampling.LANCZOS)
    im.paste(a, (round(x - w/2), round(y - h/2)), a)


def plates(w, h):
    gap = (h-667)/2
    flat = Image.new("RGB", (4*w, h), navy)
    model = Image.new("RGB", (3*w, h), navy)
    for j, title in enumerate(["Today", "First pass", "Option A", "Option B"]):
        x = int((j+.5)*w)
        for sheet in ([flat, model] if j < 3 else [flat]):
            ImageDraw.Draw(sheet).rectangle((j*w, 0, (j+1)*w-1, 55), fill="#152037")
            label(sheet, x, 28, "Revised" if j == 2 and sheet is model else title, 20, ice if j>=2 else white)
        for k, pose in enumerate(["ready","win"]):
            y = 78 + k*(292+gap)
            label(flat,x,y,pose.upper(),13,gold)
            path = ([tmp/"before/public/identity/captain", tmp/"first/public/identity/captain"][j]/(pose+".webp") if j<2
                    else out/(pose+("-a.webp" if j==2 else "-b.webp")))
            scale = 171 if h<700 else 228
            add(flat, path, x-32, y+140+gap/2, scale, int(scale*4/3))
            add(flat, path, x+118, y+140+gap/2, 54, 72)
        if j>=3:
            continue
        path = [tmp/"before/docs/design/room-moments/captain",tmp/"first/docs/design/room-moments/captain",tmp/"endjoe"][j]
        label(model,x,80,"HELD SALUTE",13,gold)
        side = 360 if h<700 else 418
        add(model,path/"land-39.webp",x,246+gap*.45,side,side)
        label(model,x,428+gap,"READY    /    STRIDE",13,gold)
        for i, n in enumerate(["08","20"]):
            add(model,tmp/("show-"+["today","first","new"][j])/(n+".webp"),x+(i-.5)*w/2,519+gap*1.45,233,233)
        add(model,path/"land-14.webp",x-46,h-54,102,102)
        add(model,path/"land-39.webp",x+46,h-54,90,90)
    flat.save(out/f"flat-{w}x{h}.webp",lossless=True)
    model.save(out/f"model-{w}x{h}.webp",lossless=True)


def overlays():
    records = json.loads((tmp/"outline/outline.json").read_text())
    csvfile = (out/"edges.csv").open("w",newline="")
    table = csv.writer(csvfile, lineterminator="\n")
    table.writerow(["width","tier","game","sample",*[f"{v}_{k}" for v in ("today","new") for k in ("left","top","right","bottom")],"max_edge_delta","disc_left","disc_right","lateral_overhang"])
    for w,h in ((375,667),(390,844)):
        # Two panels per phone, drawn at 2x for the small edge differences.
        im = Image.new("RGB",(4*w,2*h),navy)
        label(im,2*w,50,f"Captain Joulz    /    {w} × {h}    /    projected outlines",32)
        label(im,w,110,"Today   ·   gold",25,gold)
        label(im,3*w,110,"Revised   ·   cyan",25,ice)
        for index, game in enumerate(["Roofbound","Downhill","Slipstream","Golf"]):
            pair = [[r for r in records if r["game"]==game and r["W"]==w and r["n"]==n] for n in (0,1)]
            worst, disc = 0,0
            for a,b in zip(*pair,strict=True):
                if (a["key"],a["lite"]) != (b["key"],b["lite"]):
                    raise ValueError("unpaired pose")
                d=max(abs(x-y) for x,y in zip(a["box"],b["box"]))
                worst=max(worst,d)
                extra=[]
                if "disc" in b:
                    l,r=b["disc"]
                    over=max(l-b["box"][0],b["box"][2]-r,0)
                    if b["key"].endswith("/0"):
                        disc=max(disc,over)
                    extra=[l,r,over]
                table.writerow([w,"lite" if b["lite"] else "full",game,b["key"],*a["box"],*b["box"],d,*extra])
            x = w*(1+2*(index%2))
            height = (2*h-210)//2
            top = 148 + index//2*height
            label(im,x,top+22,"Crazy Golf" if game=="Golf" else game,30)
            coords = [np.fromfile(tmp/f"outline/{game}-{w}-{n}",dtype=np.float32).reshape(-1,2) for n in [0,1]]
            lo,hi = np.vstack(coords).min(0),np.vstack(coords).max(0)
            scale = min((height-185)/(hi-lo)[1],(w*1.6)/(hi-lo)[0])
            shape=(int(w*1.75),height-156)
            def pixel(f):
                return (f-(lo+hi)/2)*scale + np.array(shape)/2
            layers=[]
            for xy in coords:
                mask=Image.new('L',shape)
                ink=ImageDraw.Draw(mask)
                for tri in pixel(xy).reshape(-1,6).tolist():
                    ink.polygon(tri,fill=255)
                layers.append(mask)
            panel=Image.new("RGB",shape,navy)
            panel.paste(gold,mask=layers[0].filter(ImageFilter.MaxFilter(9)))
            panel.paste("#192943",mask=layers[0])
            panel.paste(ice,mask=layers[1])
            panel.paste("#26445F",mask=layers[1].filter(ImageFilter.MinFilter(7)))
            if game=="Downhill":
                for limit in pair[1][0]["disc"]:
                    col=pixel(np.array([limit,0]))[0]
                    for k in range(0,shape[1],16):
                        ImageDraw.Draw(panel).line((col,k,col,k+8),fill="white",width=2)
            im.paste(panel,(x-shape[0]//2,top+55))
            label(im,x,top+height-65,f"Max edge shift   {worst:.2f} px",25,white)
            note={"Roofbound":"Face and tick decide contact","Downhill":f"Upright beyond disc   {disc:.2f} px","Slipstream":"Same lane and wheel gap","Golf":"Opening only   ·   ball collides"}[game]
            label(im,x,top+height-26,note,22,gold)
        label(im,2*w,2*h-32,"Enlarged crops   ·   common origin per pair   ·   measurements in CSS pixels",21)
        im.save(out/f"outlines-{w}x{h}.webp",lossless=True)
    csvfile.close()


if "edges" in sys.argv:
    overlays()
if "plates" in sys.argv:
    for size in [(375,667),(390,844)]:
        plates(*size)
