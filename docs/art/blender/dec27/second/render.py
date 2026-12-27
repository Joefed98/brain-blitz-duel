"""Run in Blender 4.3. Optional arguments after -- select individual asset keys."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from studio import *

small=os.getenv('SMALL')=='1'
if small:
    s.render.resolution_x=s.render.resolution_y=160
s.cycles.samples=int(os.getenv("SAMPLES","40"))
s.cycles.adaptive_threshold=.034
s.cycles.adaptive_min_samples=8
s.cycles.sample_clamp_indirect=3
s.camera.data.ortho_scale=2.24
s.world.color=(.115,.165,.31)
# Confine optical bloom to the coverage of the model, even on transparent edges.
s.use_nodes=True
tree=s.node_tree
tree.nodes.clear()
base=tree.nodes.new("CompositorNodeRLayers")
glow=tree.nodes.new("CompositorNodeGlare")
glow.glare_type='FOG_GLOW';glow.quality='HIGH';glow.threshold=1.65;glow.size=7;glow.mix=-.18
alpha=tree.nodes.new("CompositorNodeSetAlpha");alpha.mode='REPLACE_ALPHA'
out=tree.nodes.new("CompositorNodeComposite")
tree.links.new(base.outputs['Image'],glow.inputs[0])
tree.links.new(glow.outputs[0],alpha.inputs[0])
tree.links.new(base.outputs['Alpha'],alpha.inputs['Alpha'])
tree.links.new(alpha.outputs[0],out.inputs[0])

navy=mat("Blued steel",(.012,.035,.091),.77,.21)
gun=mat("Brushed graphite",(.038,.053,.094),.78,.33)
honey=mat("Electrum",(.94,.42,.039),.85,.27)
ray=mat("Amber light",(1,.42,.044),.2,.16,3)
cyan=mat("Arc",(.008,.69,1),.18,.15,4.6)
laser=mat("Charge",(.33,1,.002),.15,.18,2.1)
crystal=mat("Olivine",(.19,.89,.004),.25,.13,.18,.48)
sky=mat("Glacier",(.024,.41,1),.28,.13,.29,.36)
snow=mat("Crystal edge",(.54,.91,1),.18,.13,1.1,.18)
ruby=mat("Ruby",(.79,.008,.035),.18,.12,.23,.36)
orchid=mat("Ultraviolet",(.409,.014,1),.29,.23,1.6)
scarlet=mat("Hot line",(1,.012,.038),.22,.19,2.45)
pearl=mat("White hot",(1,.88,.54),.12,.18,3.4)
def arc(r,z,start,end,t,m,x=0,y=0):
    n=max(5,int((end-start)*24))
    a=[start+(end-start)*i/n for i in range(n+1)]
    p=[(x+k*sin(v),y+k*cos(v)) for k,seq in [(r+t,a),(r-t,a[::-1])] for v in seq]
    poly(p,z,t*1.6,m,t*.38)
def stud(x,y,z,r,m):
    disc(r,z,r*.7,black,.006,x,y,12)
    disc(r*.74,z+.007,r*.6,m,.004,x,y,8)
def gem(x,y,z,w,h,m,trim):
    p=[(x,y+h),(x+w,y),(x,y-h),(x-w,y)]
    poly(p,z,.06,trim,.01)
    ridge([(x+(a-x)*.8,y+(b-y)*.8) for a,b in p],z+.002,min(w,h)*.94,m,(x-.08*w,y+.15*h))
def ticks(count,r,z,w,h,m,skip=0):
    for i in range(count):
        if skip and not i%skip:continue
        a=i*2*pi/count
        poly(rect(r*sin(a),r*cos(a),w,h,-a),z,.024,m,min(.003,w*.5))
def facets(p,z,scale,d,metals):
    q=move(p,scale)
    for i,v in enumerate(p):
        j=(i+1)%len(p)
        mesh([(*v,z),(*q[i],z+d),(*q[j],z+d),(*p[j],z)],[(0,1,2,3)],metals[i%len(metals)])
def mint(B):
    # Raised, individually cut reeds, turned edge channels and alternating face cuts.
    disc(.965,.042,.297,brass,.044)
    for i in range(84):
        a=i*pi/42
        poly(rect(.963*sin(a),.963*cos(a),.023,.026,-a),.051,.275,gold,.009)
    disc(1,.105,.135,gold,.038);ring(.953,.102,.021,pale)
    disc(.915,.123,.042,brass,.012)
    ring(.881,.138,.024,gold)
    disc(.853,.145,.053,navy if B else honey,.016)
    if not small:ticks(72,.796,.158,.008,.039,brass if not B else gold,6)
    for i in range(12):
        a=i*pi/6
        poly(move(radial(4),.052,.795*sin(a),.795*cos(a),-a),.169,.04,pale,.006)
    ring(.715,.148,.012,pale)
    disc(.687,.155,.035,black if B else gold,.012)
    for i in range(0 if small else 48):
        a=i*pi/24
        poly(move([(-.017,.662),(.019,.662),(.063,.22)],1,0,0,a),.157,.006,gun if B else honey,0)
    for k in [-1,1]:
        arc(.718,.17,k*pi/2-.295,k*pi/2+.295,.012,ray)
    poly(move(bolt,.674),.211,.072,brass,.023)
    poly(move(bolt,.633),.266,.083,pale,.022)
    poly(move(bolt,.588),.292,.06,gold if B else black,.018)
    if B:facets(move(bolt,.556),.295,.76,.035,[pale,honey,gold]);poly(move(bolt,.424),.33,.042,pale,.009)
    else:poly(move(bolt,.472),.302,.026,navy,.008)
def charge(C):
    if not C:
        p=[(0,1.03),(.828,.47),(.712,-.427),(0,-1.03),(-.712,-.427),(-.828,.47)]
        poly(p,.044,.233,green,.052)
        poly(move(p,.953),.124,.115,crystal,.042)
        facets(move(p,.925),.124,.77,.109,[lime,crystal,green,lime,crystal,acid])
        poly(move(p,.724),.24,.138,green,.027)
        poly(move(p,.708),.258,.054,navy,.024)
        poly(move(bolt,.497),.321,.114,lime,.018)
        poly(move(bolt,.429),.337,.045,laser,.011)
    else:
        # A split annulus leaves the central bolt free of the bezel.
        for k in [0,pi]:
            arc(.778,.025,k+.48,k+2.78,.128,green)
            arc(.798,.06,k+.51,k+2.75,.082,crystal)
            arc(.832,.085,k+.55,k+2.71,.024,laser)
            for i in range(4):
                a=k+.5+i*.126
                arc(.728,.073,a,a+.069,.04,acid)
        p=[(.472,1.027),(-.07,.93),(-.62,-.147),(-.114,-.147),(-.41,-1.035),(.658,.204),(.117,.204)]
        poly(p,.15,.232,black,.042)
        poly(move(p,.924),.23,.126,crystal,.033)
        poly(move(p,.813),.261,.079,acid,.019)
        poly(move([(-.036,.715),(-.434,-.045),(-.276,-.011),(.17,.761)]),.276,.04,laser,.008)
def earned(B):
    if B:
        money("star",True)
        return
    p=move(radial(10,1,0,.526),1.055,0,-.083)
    poly(p,.035,.234,brass,.043)
    poly(move(p,.99),.124,.132,gold,.035)
    poly(move(p,.937),.146,.068,pale,.021)
    poly(move(p,.88),.171,.062,brass,.018)
    poly(move(p,.842),.194,.046,ray,.014)
    q=move(p,.808)
    for i in range(10):
        j=(i+1)%10
        a=(*q[i],.266 if i%2==0 else .213)
        c=(*q[j],.266 if j%2==0 else .213)
        mesh([a,(0,-.04,.57),c],[(0,1,2)],gold if i%2 else pale)
        mesh([a,c,(*q[j],.186),(*q[i],.186)],[(0,1,2,3)],honey)

def pass_piece(key):
    if key=='Aticket':
        p=[(-.986,.43),(-.917,.51),(.917,.51),(.986,.43),(.986,.14),(.894,.089),(.861,0),(.894,-.089),(.986,-.14),(.986,-.43),(.917,-.51),(-.917,-.51),(-.986,-.43),(-.986,-.14),(-.894,-.089),(-.861,0),(-.894,.089),(-.986,.14)]
        def plate(shape,z,h,m,bv=.015):poly(move(shape,1,0,0,.347),z,h,m,bv)
        for scale,z,m in [(1,0,brass),(.987,.077,gold),(.936,.104,pale),(.883,.128,navy)]:
            plate(move(p,scale),z,.147,m,.025)
        for k in (-1,1):
            plate(rect(-.165,k*.39,.555,.009),.14,.026,gold)
            for j in range(3):
                plate(rect(-.605+j*.073,k*.242,.016,.088,-.34),.149,.027,honey,.006)
        for i in range(-3,4):plate(rect(.377,i*.124,.023,.033),.151,.038,pale,.006)
        for i in range(6):plate(rect(.465+i*.054,0,.011,.27-(i%3)*.032),.155,.044,gold if i%2 else honey,.005)
        for r,z,m in [(.414,.181,brass),(.389,.23,pale),(.312,.246,ray)]:
            plate(move(bolt,r,-.147,0,-.16),z,.072,m)
    elif key=='Bfreeze':
        p=radial(6,1.014)
        for r,z,m in [(1,0,blue),(.97,.079,sky),(.904,.102,ice),(.839,.122,navy)]:
            poly(move(p,r),z,.184,m,.028)
        for i in range(6):
            a=i*pi/3
            tooth=[(-.064,.144),(-.064,.388),(-.246,.523),(-.19,.612),(-.064,.51),(-.064,.694),(0,.794),(.064,.694),(.064,.51),(.19,.612),(.246,.523),(.064,.388),(.064,.144)]
            poly(move(tooth,1,0,0,a),.226,.129,snow,.018)
            poly(move(rect(0,.497,.013,.172),1,0,0,a),.232,.023,ice,.008)
            gem(.572*sin(a+pi/6),.572*cos(a+pi/6),.165,.046,.069,cyan,sky)
        disc(.284,.254,.108,silver,.015,n=6)
        disc(.245,.267,.072,blue,.012,n=6)
        ridge(radial(6,.221),.27,.207,sky)
        ridge(radial(6,.102),.39,.115,cyan)
    else:
        B=key=='Btitle'
        m,l,c,g=(silver,sky,violet,cyan) if B else (gold,pale,brass,ruby)
        p=[(-.977,.46),(-.475,.142),(0,.817),(.475,.142),(.977,.46),(.708,-.447),(-.708,-.447)]
        for k in [-1,1]:
            poly([(k*x,y) for x,y in [(.02,.051),(.564,.606),(.603,-.173),(.074,-.301)]],-.073,.145,m,.023)
        for r,z,col in [(1,.046,m),(.896,.094,l),(.807,.134,c)]:
            poly(move(p,r),z,.142,col,.032)
        poly(rect(0,-.536,.718,.151),.186,.238,m,.057)
        poly(rect(0,-.538,.657,.074),.207,.081,navy if B else brass,.022)
        for i in range(-4,5):
            poly(rect(i*.139,-.536,.031,.031,.7854),.237,.052,g if i%2==0 else l,.007)
        gem(0,.042,.24,.348,.452,sky if B else g,m)
        for k in [-1,1]:
            gem(k*.51,-.112,.192,.104,.133,g,l)
            for j in range(3):
                poly(rect(k*(.33+.114*j),-.296,.033,.013,.3*k),.178,.054,l,.006)
            ball(.912*k,.406,.06,.073,.073,.073,l)

# Achievement, tier, silhouette. One to five lights always sit at six o'clock.
badges=[
    ('first-win',0,'shield'),('placed',0,'medal'),
    ('hot-streak',1,'ribbon'),('comeback-kid',1,'orbit'),
    ('clean-sweep',2,'hex'),('podium-regular',2,'ribbon'),
    ('unstoppable',3,'orbit'),('giant-slayer',3,'wing'),('storm-chaser',3,'prism'),
    ('lightning-strikes',4,'wing'),('top-500',4,'medal')]
def badge_model(spec):
    name,tier,form=spec
    m=[copper,silver,pale,silver,gold][tier]
    fill=[brass,mat("Sea glass",(.009,.52,.259)),red,violet,honey][tier]
    emit=[copper,mat("Jade",(.012,.95,.419),.29,.24,1.4),scarlet,orchid,ray][tier]
    ink=pale if tier in [2,4] else white
    ribbon=form=='ribbon'
    wing=form=='wing'
    orbit=form=='orbit'
    circle=form in ['medal','orbit','ribbon']
    legendary=tier==4
    size=.742 if wing else .704 if orbit else .784 if ribbon or legendary else .927
    y=.192 if ribbon else -.105 if legendary else 0
    shield=[(0,1),(.876,.677),(.821,-.268),(.54,-.693),(0,-1),(-.54,-.693),(-.821,-.268),(-.876,.677)]
    p=radial(96) if circle else radial(6,1,pi/6) if form=='hex' else radial(8,1.034,0,.82) if form=='prism' else shield
    if ribbon:
        for k in (-1,1):
            for f,z,col in [(1,-.133,m),(.853,-.104,fill),(.51,-.092,navy)]:
                poly([(k*(.486+(x-.486)*f),-.5+(v+.5)*f) for x,v in [(.08,-.199),(.573,-.037),(.892,-.882),(.573,-.794),(.362,-1.017)]],z,.083,col,.013)
    if wing:
        for k in [-1,1]:
            for j in range(3 if not legendary else 4):
                def feather(scale,z,col):
                    poly([(k*(.702+(x-.702)*scale),y-.292+j*.203+(v+.292)*scale) for x,v in [(.37,-.662),(.792,-.436),(1.032,-.073),(.604,-.201),(.37,-.22)]],z,.088,col,.014)
                feather(1,-.165+.045*j,m)
                feather(.72,-.142+.045*j,fill)
                feather(.44,-.126+.045*j,emit)
    if orbit:
        # The orbit is tilted in the picture plane behind the face.
        # The two spherical terminals are seated directly on its path.
        for r,t,col in [(.996,.055,m),(.917,.033,emit)]:
            b.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,location=(0,0,-.173))
            o=b.context.object
            o.scale.y=.68
            o.rotation_euler.z=.609
            b.ops.object.shade_smooth()
            finish(o,col)
        for k in [-1,1]:
            x=k*.948*cos(.609);v=k*.948*sin(.609)
            ball(x,v,-.106,.108,.108,.131,m)
            ball(x,v,-.017,.086,.086,.074,emit)
    if legendary:
        for k in [-1,1]:
            poly([(x*k,v) for x,v in [(.066,.52),(.199,.845),(.369,.666),(.627,.819),(.489,.415)]],.028,.2,gold)
        gem(0,.744,.17,.227,.295,cyan,pale)
    def face(r,z,col,bv=.021):
        poly(move(p,r*size,0,y),z,.116,col,bv)
    face(1,.095,m,.041)
    face(.925,.121,navy)
    face(.883,.155,fill)
    face(.749,.177,emit,.012)
    if small:
        enamel=[(.43,.12,.04),(.004,.48,.206),(.74,.007,.028),(.24,.013,.704),(.73,.314,.008)][tier]
        face(.789,.205,mat("Tier enamel",enamel,.4,.29,.33))
        if legendary:face(.643,.221,black)
    else:
        face(.716,.205,black if tier>=3 else navy)
    if small:pass
    elif circle:
        for i in range(32):
            a=i*pi/16
            poly(rect(.817*size*sin(a),y+.817*size*cos(a),.009,.027,-a),.172,.025,m,.004)
    else:
        for k in [-1,1]:
            stud(.643*size*k,y+.449*size,.192,.043,m)
    if tier>=2:
        for k in [-1,1]:
            gem(.703*size*k,y,.236,.065,.102,emit,m)
    # Graduated tier plate.
    poly(rect(0,y-.63*size,.098+.055*tier,.078),.273,.111,m,.027)
    poly(rect(0,y-.63*size,.088+.055*tier,.061),.29,.06,black,.017)
    for k in range(tier+1):
        poly(rect((k-tier*.5)*.11,y-.63*size,.033,.033,.785),.313,.05,emit if tier else pale,.007)
    u=size*(1.075 if small and not legendary else 1)
    def stamp(q,col=ink,z=.338):
        poly(move(q,u,0,y+.047),z,.136,col,.014)
    if name=='first-win':
        stamp([(-.54,.07),(-.359,.251),(-.123,.021),(.336,.46),(.508,.262),(-.126,-.362)])
    if name=='placed':
        for r in [.508,.294]:ring(r*u,.277,.048,m,0,y+.048)
        disc(.122,.329,.124,white,.024,0,y+.048)
        for k in range(5):
            a=k*2*pi/5
            ball(.505*u*sin(a),.047+.505*u*cos(a),.328,.055,.055,.042,white)
    if name in ('hot-streak','unstoppable'):
        flame=[(-.094,.59),(.226,.31),(.297,.08),(.419,.254),(.51,-.102),(.333,-.402),(.099,-.525),(-.216,-.493),(-.435,-.311),(-.474,-.002),(-.29,.303),(-.261,.037),(-.077,.243)]
        if name=='unstoppable':
            for k in [-1,1]:stamp(move(flame,.63,k*.32,-.137,-k*.35),orchid,.31)
            flame=move(flame,.89,0,.061)
        stamp(flame)
        stamp(move(bolt,.275,0,-.133),fill,.377)
    if name=='comeback-kid':
        arc(.379*u,.319,1.45,6.21,.073,ink,0,y+.029)
        stamp([(-.143,.527),(.242,.357),(-.143,.114)],ink,.341)
    if name=='clean-sweep':
        for k in [-1,0,1]:
            stamp(move([(-.054,.316),(.164,.316),(.044,-.312),(-.174,-.312)],1,.302*k,0,-.14))
    if name=='podium-regular':
        for j,h in enumerate([.641,.892,.461]):stamp(rect((j-1)*.345,h/2-.416,.148,h/2))
    if name=='giant-slayer':
        stamp(move([(-.113,.439),(0,.682),(.113,.439),(.113,-.207),(.332,-.207),(.332,-.333),(.086,-.333),(.086,-.565),(-.086,-.565),(-.086,-.333),(-.332,-.333),(-.332,-.207),(-.113,-.207)],1,0,0,-.672))
        stamp(move(rect(0,.094,.021,.315),1,0,0,-.672),violet,.36)
    if name=='storm-chaser':
        for x,v,r in [(-.276,.123,.19),(.244,.149,.217),(-.046,.245,.263)]:
            ball(x*u,y+v*u,.249,r*u,r*u,.147,white)
        stamp(move(bolt,.314,.015,-.327),cyan,.401)
    if name=='lightning-strikes':
        stamp(move(bolt,.562),pale)
        stamp(move(bolt,.431),ray,.364)
    if name=='top-500':
        # Seven-segment relief cast into the face.
        for j,d in enumerate('500'):
            for seg,(x,v,w,h) in enumerate([(0,.226,.101,.041),(-.097,.111,.037,.115),(.097,.111,.037,.115),(0,0,.101,.041),(-.097,-.111,.037,.115),(.097,-.111,.037,.115),(0,-.226,.101,.041)]):
                if seg in ([2,4] if d=='5' else [3]):continue
                stamp(rect(x+(j-1)*.33,v,w,h))
        stamp(move(star,.15,0,.421),ray)

crew=['captain-joulz','moon-climb','coral-pop','spacewalk','apex']
def pilot(pair):
    id,C=pair
    cap,ninja,fish,space,driver=[id==n for n in crew]
    paint,light,trim=[(pink,cyan,ice),(red,scarlet,red),(honey,ray,amber),(silver,cyan,sky),(red,ray,gold)][crew.index(id)]
    # A true circular mount. No portrait geometry beyond the inner chrome rim.
    disc(1.03,-.58,.13,gun,.033)
    disc(.991,-.551,.06,navy,.026)
    ring(.972,-.527,.009,steel)
    for i in range(4):
        a=i*pi/2
        arc(.924,-.52,a+.1,a+1.47,.013,trim)
        arc(.924,-.506,a+.26,a+.61,.014,light)
        for j in range(3):
            arc(.927,-.495,a+.004+j*.032,a+.024+j*.032,.026,silver)
    if small:
        ring(.857,-.472,.045,light)
    def side(q,z,d,col,bv=.018):
        for k in [-1,1]:poly([(k*x,y) for x,y in q],z,d,col,bv)
    def vents(x,y,count,w,angle,z):
        for k in [-1,1]:
            for j in range(count):
                poly(rect(k*x,y-j*.054,w,.014,k*angle),z,.045,black,.006)
    # Shoulder armour and breathing unit.
    ball(0,-.587,-.146,.581,.264,.254,gun)
    side([(.166,-.554),(.462,-.408),(.624,-.564),(.383,-.765),(.183,-.724)],.107,.15,paint,.036)
    side([(.233,-.57),(.459,-.483),(.52,-.56),(.273,-.704)],.125,.064,black)
    ball(0,-.609,.151,.374,.213,.207,navy)
    poly(move(bolt,.116,0,-.673),.391,.059,light,.01)
    if not C:
        ball(0,.096,.025,.728,.729,.616,mat("Black cherry",(.241,.004,.088),.81,.239) if cap else gun if ninja or space else paint)
        for k in [-1,1]:
            ball(k*.663,.031,.075,.167,.282,.213,black)
            ball(k*.707,.036,.214,.115,.207,.102,steel)
            stud(k*.721,.026,.321,.078,trim)
            for j in range(3):
                poly(rect(k*.736,.137+j*.029,.038,.007),.31,.03,light,.004)
        if ninja:
            side([(.483,.379),(.685,.539),(.717,.376),(.806,.302),(.535,.205)],.18,.108,red)
            ball(0,.415,.356,.667,.143,.257,red)
            ball(0,-.21,.231,.652,.396,.423,black)
            ball(0,.054,.356,.672,.349,.326,navy)
            side([(.052,-.078),(.511,.124),(.455,-.034),(.163,-.162)],.677,.143,pale,.023)
            side([(.085,-.079),(.449,.076),(.404,-.005),(.146,-.124)],.709,.076,ray,.008)
            side([(.011,-.148),(.48,-.08),(.58,-.232),(.181,-.551),(.012,-.487)],.686,.25,gun,.038)
            vents(.234,-.243,3,.133,.25,.696)
        elif fish:
            # Manta fins and diver's twin oculars, without a mouth.
            side([(.52,.236),(.781,.389),(.774,.057),(.613,-.034)],.382,.155,pink,.023)
            for k in [-1,1]:
                x=k*.284
                ball(x,.102,.477,.338,.31,.198,steel)
                ball(x,.102,.553,.277,.262,.177,black)
                ring(.244,.655,.023,honey,x,.102)
                ball(x+k*.016,.077,.716,.118,.132,.042,amber)
                ball(x+k*.016,.077,.752,.064,.106,.021,black)
                ball(x+.036,.143,.773,.028,.028,.013,pearl)
            poly([(-.298,-.221),(0,-.093),(.298,-.221),(.203,-.468),(0,-.57),(-.203,-.468)],.664,.226,navy,.043)
            for i in range(3):poly(rect(0,-.258-i*.073,.155-i*.02,.019),.681,.072,trim,.012)
        elif space:
            ball(0,.059,.256,.695,.574,.434,silver)
            ball(0,.083,.378,.638,.515,.397,black)
            ball(0,.099,.419,.579,.438,.389,mat("Smoked gold",(.67,.32,.024) if small else (.295,.107,.014),.94,.124))
            for k in [-1,1]:
                for j in range(3):stud(k*(.547-j*.045),-.221-j*.048,.618,.02,ice)
            ball(-.178,.277,.761,.181,.026,.024,pale).rotation_euler.z=.251
            side([(.109,-.401),(.415,-.338),(.338,-.477),(.173,-.5)],.644,.131,steel)
            vents(.221,-.426,1,.08,.18,.66)
        else:
            v=[(-.674,.297),(0,.224),(.674,.297),(.604,-.132),(.29,-.097),(0,-.345),(-.29,-.097),(-.604,-.132)] if cap else [(-.715,.287),(0,.27),(.715,.287),(.611,-.102),(.316,-.22),(-.316,-.22),(-.611,-.102)]
            for j,(r,m) in enumerate([(1,gun),(.93,black),(.802,light),(.721,ice if small and cap else navy if cap else black)]):
                poly(move(v,r),.641+j*.026,.232-j*.036,m,.028)
            side([(.052,.116),(.462,.154),(.432,.084),(.108,.048)],.729,.057,ice if cap else honey,.009)
            if driver:
                side([(.04,-.21),(.515,-.162),(.43,-.366),(.139,-.553)],.56,.123,gun)
                vents(.249,-.249,3,.112,.22,.588)
            else:
                vents(.202,-.332,2,.079,.29,.564)
        if not space:
            poly(move(bolt,.143,0,.526),.653,.21,light,.014)
            for k in [-1,1]:
                poly(rect(k*.176,.544,.016,.108,k*.2),.522,.12,navy,.009)
    else:
        # Faceted night masks. The outer plates carry the game colour.
        base=[(0,.817),(.453,.655),(.694,.339),(.648,-.213),(.378,-.483),(0,-.666),(-.378,-.483),(-.648,-.213),(-.694,.339),(-.453,.655)]
        poly(base,.12,.34,steel,.064)
        poly(move(base,.937),.172,.143,black,.032)
        if cap or ninja:
            side([(.257,.366),(.52,.674),(.71,.467),(.612,.067)],.202,.214,paint,.027)
            side([(.402,.341),(.512,.563),(.606,.452),(.576,.238)],.228,.086,gun,.012)
        if space:
            arc(.719,.218,-1.92,1.92,.091,silver)
            arc(.696,.294,-1.82,1.82,.019,cyan)
        if fish:
            side([(.422,.25),(.823,.235),(.654,-.357),(.427,-.089)],.255,.136,pink)
            poly([(0,.856),(.153,.545),(.027,.303),(-.171,.558)],.23,.116,honey)
        if ninja:
            poly([(-.67,.336),(0,.252),(.67,.336),(.584,.462),(0,.434),(-.584,.462)],.316,.122,red)
        if driver:
            side([(.643,.236),(.798,.361),(.835,-.098),(.535,-.246)],.259,.183,red)
            for k in [-1,1]:poly(rect(k*.097,.465,.046,.203),.236,.176,pale)
        side([(.1,-.131),(.674,.078),(.585,-.289),(.204,-.562)],.274,.186,paint,.026)
        side([(.098,-.188),(.541,-.046),(.467,-.274),(.229,-.42)],.32,.136,gun)
        vents(.327,-.182,3,.106,.366,.343)
        # Visor panes are tilted in plan, the central bridge is a separate cut gem.
        eye=[(.028,.03),(.555,.233),(.439,-.014),(.125,-.096)] if not fish else [(.07,.044),(.311,.317),(.55,.171),(.391,-.079),(.207,-.12)]
        if cap:eye=[(.008,.147),(.601,.223),(.508,-.029),(.274,-.009),(.048,-.172)]
        if space:eye=[(.024,.126),(.533,.132),(.44,-.096),(.191,-.079)]
        if driver:eye=[(.027,.031),(.242,.202),(.643,.16),(.357,-.009)]
        side(eye,.371,.146,light,.023)
        side(move(eye,.766,.062,.015),.385,.041,trim,.012)
        gem(0,-.238,.437,.13,.298,steel if not fish else honey,gun)
        if not driver:poly(move(bolt,.116,0,.451),.406,.186,light,.009)
        for k in [-1,1]:stud(.594*k,-.066,.397,.039,silver)
