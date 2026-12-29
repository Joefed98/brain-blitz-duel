"""Review geometry only. Read the Cycles coverage, including the glow pass."""
from pathlib import Path
from PIL import Image

heads = ('captain-joulz','moon-climb','coral-pop','spacewalk','apex')
for folder,n in [('r2',512),('r2small',160)]:
    pngs = sorted((Path('/tmp') / folder).glob('*.png'))
    assert len(pngs) == 31
    margins = []
    radii = []
    for file in pngs:
        with Image.open(file) as im:
            assert im.mode == "RGBA" and im.size == (n,n)
            a = im.getchannel("A")
            l,t,r,b = a.getbbox()
            margin = min(l,t,n-r,n-b)
            assert margin > 0, file
            margins.append(margin)
            if file.stem[1:] in heads:
                center = (n-1)/2
                radius = max(((i%n-center)**2+(i//n-center)**2)**.5
                             for i,v in enumerate(a.tobytes()) if v)
                assert radius < n/2-1, file
                radii.append(radius)
    assert len(radii) == 10
    print(folder, 'minimum edge margin',min(margins),'px, largest avatar radius',round(max(radii),2),'px')
