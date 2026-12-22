import glob,os
from PIL import Image
from multiprocessing import Pool
R='docs/design/mockups-dec-2026/claude/retro'
def f(p):
    im=Image.open(p).convert('RGB'); o=p[:-4]+'.webp'; im.save(o,quality=93,method=4); return os.path.getsize(o)
if __name__=='__main__':
    ps=glob.glob(R+'/*/*.png')+glob.glob(R+'/*/*/*.png')
    with Pool(4) as P: r=P.map(f,ps)
    for p in ps: os.remove(p)
    print(len(r),sum(r)/1e6,'MB')
