"""The Loom. Original AZRA miniature cabin, generated in Blender.
    Units and arguments are Three.js world units. Convert to Blender at mesh creation.
    Shapes are batched immediately, each finish emits just one mesh into the GLB.
"""
import bpy as b, math, random, time, json, struct
from pathlib import Path
from mathutils import Vector as V, Matrix
from math import pi, tau, sin, cos
here=Path(__file__).resolve().parent
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
rng=random.Random(4831)
rr=rng.uniform
pick=rng.choice
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
def blender(q):return (q[0],-q[2],q[1])
def rgb(h):
    return tuple((v/255)**2.2 for v in bytes.fromhex(h))
def paint(h):
    return h if isinstance(h,tuple) else rgb(h)
def tint(h,k):
    return tuple(min(1,x*k) for x in paint(h))
brass='c58945';bronze='885032';iron='25363d';cord='1b1b21';silver='adad98';cream='f0dcb1';walnut='70432f';oak='ac6837';lamp='096273';red='aa3429';gold='d29035';sea='409986';blue='254468'
palette=[lamp,red,gold,blue,sea,'7d4054','546757','596577','a87946']
materials={
    'Baked enamel':(.31,.38), 'Brushed brass':(.36,.6), 'Card and fabric':(.87,.02),
    'French polish':(.49,.05),'Fireflies':(.8,0),'Cut steel':(.37,.56),
    'Paper and chalk':(.75,.03), 'Smoked rubber':(.58,.1), 'Deep sea':(.68,.01)}
en,me,fa,wo,li,st,pa,ru,bp=materials.keys()
batch={name:([],[],[],[]) for name in materials}
def add(coords,faces,c,kind=wo,smooth=False,colors=None):
    vs,fs,cs,ns=batch[kind]
    off=len(vs)
    vs.extend(map(blender,coords));fs.extend(tuple(v+off for v in face) for face in faces)
    if colors: cs.extend(colors)
    else: cs.extend([paint(c)]*len(coords))
    ns.extend([smooth]*len(faces))
I=Matrix.Identity(3)
def rot(rad,axis=Y):return Matrix.Rotation(rad,3,axis)
def box(p,d,c,kind=wo,A=I):
    a=V(p);x,y,z=d[0]*.5,d[1]*.5,d[2]*.5
    vs=[a+A@V((i*x,j*y,k*z)) for k in (-1,1) for j in (-1,1) for i in (-1,1)]
    add(vs,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],c,kind)
def basis(axis):
    w=V(axis).normalized();u=w.cross(Z if abs(w.z)<.91 else X).normalized();return u,w.cross(u),w
def spin(p,axis,profile,c,kind=me,n=20,smooth=True,caps=True):
    # profile from bottom to top, closed rings use caps=False and repeat first point
    a=V(p);u,v,w=basis(axis);vs=[];fs=[]
    rays=[u*cos(i*tau/n)+v*sin(i*tau/n) for i in range(n)]
    for j,(h,r) in enumerate(profile):
        vs.extend(a+w*h+ray*r for ray in rays)
        if j:
            for i in range(n):
                ii=i+(j-1)*n;kk=(i+1)%n+(j-1)*n
                fs.append((ii,kk,kk+n,ii+n))
    add(vs,fs,c,kind,smooth)
    if caps:
        add(vs[:n]+vs[-n:],[tuple(reversed(range(n))),tuple(range(n,n*2))],c,kind)
def rod(a,bpnt,r,c,kind=me,n=10,tip=None):
    q=V(bpnt)-V(a)
    spin(a,q,[(0,r),(q.length,tip if tip else r)],c,kind,n)
def drum(p,r,h,c,kind=me,axis=Y,n=20):
    rod(V(p)-axis*h*.5,V(p)+axis*h*.5,r,c,kind,n)
def orb(p,r,c,kind=en,n=14):
    spin(p,Y,[(r*sin(v*pi/8),r*cos(v*pi/8)) for v in range(-4,5)],c,kind,n,True,False)
def hoop(p,axis,r,sz,c,kind=me,n=24):
    spin(p,axis,[(sz*sin(tau*i/6),r+sz*cos(tau*i/6)) for i in range(7)],c,kind,n,True,False)
def wire(pts,r,c,kind=ru,n=6):
    pts=list(map(V,pts));vs=[];fs=[]
    for i,p in enumerate(pts):
        w=(pts[min(len(pts)-1,i+1)]-pts[max(i-1,0)]).normalized()
        if i==0:u,v,_=basis(w)
        else:u=(u-u.dot(w)*w).normalized();v=w.cross(u)
        vs.extend(p+(u*cos(j*tau/n)+v*sin(j*tau/n))*r for j in range(n))
        if i:
            for j in range(n):
                q=(i-1)*n+j;z=(i-1)*n+(j+1)%n
                fs.append((q,z,z+n,q+n))
    add(vs,fs,c,kind,True)

import numpy as np
def pz(a):return V((cos(a),sin(a),0))
def arc(p,r,low,high,t,c,k=me,steps=24,n=6):
    wire([p+pz(low+(high-low)*i/steps)*r for i in range(steps+1)],t,c,k,n)
def petal(p,u,v,length,width,c,kind=me,n=8):
    start=len(batch[kind][0])
    off=V(u).cross(v).normalized()*width*.39
    pts=[];faces=[];cols=[]
    for i in range(n+1):
        t=i/n;d=sin(pi*t)
        q=p+length*t*u+width*(.67*sin(pi*t)+.28*sin(tau*t))*v
        pts.extend([q-v*width*d,q+off*d,q+v*width*d])
        cols.extend([tint(c,.71),tint(c,1.16),tint(c,.94)])
        if i:
            j=3*i
            faces.extend([(j-3,j,j+1,j-2),(j-2,j+1,j+2,j-1)])
    add(pts,faces,c,kind,False,cols)
def star(p,r,c=gold):
    for i in range(8):
        a=i*pi/4;u=pz(a);v=pz(a+pi/2)
        d=r*(1 if i%2==0 else .6)
        add([p+u*d,p-v*r*.118,p+v*r*.118,p+Z*r*.19],[(0,2,3),(3,1,0)],c,me,False,[paint(c),tint(c,1.43),tint(c,.49),paint(c)])
def rivet(p,r=.018,c=gold):
    drum(p,r*1.22,r*.46,cord,st,Z,10)
    spin(p,Z,[(0,r),(.46*r,r),(.68*r,r*.75),(.82*r,r*.27)],c,me,10,True,False)
    drum(p+r*.82*Z,r*.28,.002,bronze,me,Z,6)
navy='122738';hull='1e3c4e';teal='17505b';sun='f0bc69';wine='902e29';pepper='1a1616';blackwood='452922';linen='dab885'
# Actual open porthole cut through irregularly panelled navy bulkhead.
C=V((.6,1.31,-.9))
# Ray from center to wall edge. Break quads at every corner.
angles=sorted(set([tau*i/144 for i in range(144)]+[math.atan2(y-1.31,x-.6)%tau for x in (-5.2,5.2) for y in (-.13,4.15)]))
def towall(a):
    v=pz(a);d=min((5.2-abs(.6) if v.x>0 else 5.8)/max(abs(v.x),.00001),(2.84 if v.y>0 else 1.44)/max(abs(v.y),.00001))
    return C+v*d
for i,a in enumerate(angles):
    a1=angles[(i+1)%len(angles)]
    add([C+pz(a)*1.19,towall(a),towall(a1),C+pz(a1)*1.19],[(0,1,2,3)],hull,bp)
for i in range(-22,23):
    x=i*.199
    h=math.sqrt(max(0,1.238**2-(x-.6)**2))
    for bottom,top in [(0,1.31-h),(1.31+h,4.09)]:
        box((x,(top+bottom)/2,-.893),(.012,top-bottom,.017),navy,ru)
        box((x+.009,(top+bottom)/2,-.888),(.004,top-bottom,.01),tint(teal,.91),en)
# Gasket, sculpted brass frame, knurled inner trim and flush screw heads.
def rim(profile,c,k=me,n=112):
    spin(C,Z,profile,c,k,n,True,False)
rim([(-.16,1.08),(.01,1.08),(.025,1.24),(.01,1.30)],iron,ru)
rim([(.009,1.283),(.044,1.275),(.075,1.254),(.082,1.23),(.082,1.106),(.067,1.087),(.024,1.08),(-.135,1.08)],brass)
rim([(.084,1.218),(.088,1.202),(.088,1.145),(.084,1.132)],'935431')
rim([(.091,1.227),(.092,1.22),(.092,1.209)],cord,ru)
for z,r,t,c in [(.064,1.263,.009,bronze),(.081,1.241,.009,sun),(.09,1.212,.005,gold),(.09,1.128,.007,'f3c884'),(.076,1.111,.011,bronze),(.055,1.095,.009,sun)]:
    hoop(C+Z*z,Z,r,t,c,me,96)
for i in range(42):
    a=tau*(i+.5)/42
    p=C+pz(a)*1.172+Z*.088
    drum(p,.034,.008,'47271b',me,Z,12)
    drum(p+Z*.012,.027,.019,brass,me,Z,8)
    box(p+Z*.022,(.028,.004,.003),cord,st,rot(a+rr(-.48,.48),Z))
    arc(C+Z*.09,1.17,a+.046,a+.105,.0039,'af7547',me,3,4)
for i in range(90):
    a=rr(0,tau);r=rr(1.148,1.196)
    box(C+pz(a)*r+Z*.0895,(rr(.008,.044),rr(.001,.004),.002),pick([bronze,gold,'52331f']),me,rot(a+rr(.9,1.95),Z))
# Five openwork crescent rosettes and rising ribs in the outer cove.
for a in [pi*.85,pi*1.04,pi*1.29,pi*1.655,-.22,.27]:
    p=C+pz(a)*1.297+.086*Z
    for h in (-1,1):
        u=pz(a+h*1.77);v=pz(a)
        petal(p,u,v,.226,.029,'c88439')
        petal(p+u*.027,pz(a+h*1.49),v,.141,.02,bronze)
    drum(p,.066,.042,bronze,me,Z,20)
    drum(p+.024*Z,.052,.026,teal,en,Z,20)
    hoop(p+.035*Z,Z,.054,.006,sun,me,20)
    star(p+Z*.039,.046,sun)
for d,r,t,c in [(.03,1.367,.024,bronze),(.038,1.424,.036,'b96936'),(.03,1.504,.017,brass)]:
    arc(C+Z*d,r,-.251,3.41,t,c,me,52,8)
    for i in range(8):
        a=.083+i*.418;u=pz(a);v=pz(a+pi/2)
        drum(C+Z*d+u*r,t+.009,.046,brass,me,v,10)
    for sign in [-1,1]:
        x=.60+sign*r*.968
        rod((x,.24,-.9+d),(x,.978,-.9+d),t,c,me,10)
# Side ribs, brass skirting and floor.
for i in range(-10,11):
    box((0,-.052,i*.238),(10,.104,.236),tint(blackwood,rr(.77,1.2)),wo)
for sign in (-1,1):
    box((sign*2.48,1.696,-.014),(.123,3.47,1.88),navy,bp)
    for z in [-.701,-.28,.116,.522,.84]:
        rod((sign*2.397,.09,z),(sign*2.397,3.24,z),.028,bronze,me)
box((0,.023,-.817),(6,.042,.12),bronze,me)
# Splayed handbound ledgers. Each spine has gold leaf and one worn title plate.
def book(x,y,z,w,h,t,c):
    p=V((x,y,z));u=V((sin(t),cos(t),0));A=rot(-t,Z)
    box(p+u*h*.5,(w,h,.245),c,fa,A)
    for f in [.092,.148,.77,.88]:
        box(p+u*(h*f)+Z*.124,(w*.97,.008,.01),tint(sun,rr(.65,1.03)),me,A)
    box(p+u*(h*.571)+Z*.125,(w*.82,.12,.008),tint(c,.45),wo,A)
    for f in [-.025,.009,.029]:
        box(p+u*(h*.57+f)+Z*.13,(w*rr(.26,.75),.007,.004),linen,pa,A)
def drawer(p,w,h,c):
    box(p,(w-.013,h-.014,.114),c)
    box(p+Z*.062,(w-.06,h-.06,.018),tint(c,.72))
    box(p+Z*.078,(.14,.055,.02),brass,me)
    box(p+Z*.091,(.112,.037,.007),linen,pa)
    for j in (-1,1):
        box(p+Z*.096+Y*(j*.007),(.05+.015*j,.004,.003),blackwood,pa)
    arc(p+Z*.119-Y*.033,.056,pi,tau,.009,brass,me,10,5)
    for k in (-1,1):drum(p+X*(.056*k)-Y*.035+Z*.094,.014,.066,gold,me,Z,8)
def board(p,w,d):
    box(p,(w,.061,d),walnut)
    box(p+Z*(d*.5),(w,.025,.018),bronze)
    box(p+Z*(d*.5+.012)+Y*.011,(w,.005,.006),gold,me)
for x,w in [(-1.65,1.379),(2.194,.416)]:
    box((x,1.227,-.831),(w,2.454,.13),tint(blackwood,.57))
    for j in (-1,1):
        box((x+j*w*.5,1.155,-.64),(.076,2.315,.41),walnut)
        box((x+j*w*.5,1.155,-.439),(.035,2.315,.027),bronze)
    for y in [.195,.777,1.219,1.941,2.31]:board(V((x,y,-.642)),w+.095,.44)
for r in range(2):
    for i in range(4):
        drawer(V((-2.137+.325*i,.362+r*.261,-.496)),.325,.262,tint(walnut,rr(.77,1.25)))
for i in range(6):
    book(-2.22+i*.113,.813,-.581,.10,rr(.273,.364),rr(-.028,.028),pick(palette))
for i in range(4):
    book(-2.236+i*.114,1.253,-.618,.108,rr(.39,.592),rr(-.052,.039),pick(palette))
for i in range(3):
    book(-1.405+.134*i,.812,-.584,.123,rr(.268,.333),-.095-i*.065,pick(palette))
for i in range(3):book(2.071+.121*i,.81,-.617,.101,rr(.28,.37),-.05,pick(palette))
# Needle charts, not text decals. One stitched patch and a pencilled chart of the passage.
for x,y,z,w,h,ang in [(-1.539,1.552,-.425,.492,.537,.103),(-1.176,1.445,-.386,.325,.438,-.126),(2.131,1.52,-.433,.33,.472,.125)]:
    p=V((x,y,z));A=rot(ang,Z)
    def flat(u,v,d):return p+A@V((u*w,v*h,d))
    box(p,(w,h,.009),linen,pa,A)
    box(p+Z*.006,(w*.903,h*.875,.007),blue if x< -1.3 else 'c28b52',pa,A)
    orb(flat(0,.438,.017),.024,red,en,8)
    col=cream if x< -1.3 else blackwood
    for j in range(2):
        hoop(flat(0,.07,.011),Z,w*(.216+j*.111),.002,col,pa,21)
    for k in range(4):
        a=k*pi*.25
        box(flat(0,.069,.012),(w*.761,.0021,.003),col,pa,rot(a+ang,Z))
    star(flat(0,.075,.015),.074,gold)
    for j in range(3):
        box(flat(-.194,-.34+.033*j,.013),(w*rr(.28,.38),.005,.003),col,pa,A)
# Small chronometers with milled bezels
def dial(p,r,ang):
    drum(p,r,.078,bronze,me,Z,28)
    drum(p+Z*.044,r*.92,.029,'dac49e',pa,Z,32)
    hoop(p+Z*.058,Z,r*.935,r*.079,brass,me,30)
    for j in range(24):
        a=tau*j/24
        box(p+pz(a)*r*.74+Z*.061,(r*(.16 if j%3==0 else .072),r*.046,.004),cord,pa,rot(a,Z))
    box(p+pz(ang)*r*.244+Z*.067,(r*.86,r*.052,.008),wine,en,rot(ang,Z))
    drum(p+Z*.071,r*.112,.01,iron,st,Z,10)
for p,r,a in [(V((-.922,1.741,-.361)),.143,2.471),(V((-.806,1.51,-.361)),.093,.89)]:
    rod(p-Z*.425,p-Z*.05,.037,bronze,me)
    dial(p,r,a)
# 1930s milk glass pendants with a deep teal overlapping scalloped skirt.
def lampAt(p,siz):
    def at(h):return p+Y*(siz*h)
    def shade(profile,c,k):
        spin(p,Y,[(d*siz,r*siz) for d,r in profile],c,k,28,True,False)
    shade([(-.143,.008),(-.138,.062),(-.098,.123),(-.03,.145),(.066,.142),(.17,.041)],cream,li)
    shade([(-.015,.218),(-.002,.219),(.031,.177),(.068,.156),(.151,.11),(.189,.063),(.209,.015)],teal,en)
    for h,r,t in [(-.011,.22,.009),(.02,.194,.005),(.168,.089,.011),(.21,.047,.01)]:
        hoop(at(h),Y,r*siz,t*siz,brass,me,28)
    for j in range(10):
        a=tau*j/10
        v=V((cos(a),0,sin(a)))
        wire([at(h)+v*(r*siz) for h,r in [(-.011,.221),(.039,.174),(.087,.15),(.172,.092)]],.004*siz,sun,me,5)
        if j%2:continue
        wire([at(h)+v*(r*siz) for h,r in [(.042,.149),(-.05,.157),(-.128,.122),(-.156,.046)]],.006*siz,bronze,me,5)
    hoop(at(-.132),Y,.113*siz,.006*siz,brass,me,20)
    drum(at(-.161),.048*siz,.021*siz,brass,me)
    orb(at(-.185),.022*siz,bronze,me,8)
    rod(at(.188),at(.38),.023*siz,brass,me)
    rod(at(.348),V((p.x,3,p.z)),.013,cord,ru)
    for h in (.277,.335):drum(at(h),.037*siz,.021,brass,me)
lampAt(V((-1.46,1.69,-.012)),1.055)
lampAt(V((1.65,1.56,-.15)),.804)
# Walnut bench. Glulam edge, brass bands, cherry inlays and hardware.
box((0,.583,.555),(2.84,.098,.716),walnut)
for j in range(4):
    box((0,.64,.282+j*.182),(2.84,.02,.181),tint('aa6239',rr(.86,1.05)))
for side in (-1,1):
    for z in [.291,.822]:
        spin((side*1.263,0,z),Y,[(0,.075),(.021,.082),(.06,.073),(.126,.046),(.398,.072),(.471,.094),(.534,.08)],walnut,wo,12)
        for h in [.034,.403]:drum((side*1.263,h,z),.08,.031,brass,me)
    # scarlet hand-sewn braid crossing the worktop edge
    x=side*1.222
    box((x,.654,.558),(.372,.008,.728),wine,fa)
    box((x,.495,.927),(.375,.324,.013),wine,fa)
    for edge in [-1,1]:
        for j in range(15):
            box((x+.161*edge,.66,.224+j*.048),(.006,.005,.025),linen,fa,rot(rr(-.05,.05)))
        for j in range(7):
            box((x+.161*edge,.64-j*.047,.936),(.006,.023,.005),linen,fa)
    star(V((x,.507,.937)),.087)
    for j in range(9):
        wire([(x-.153+j*.038,.336,.929),(x-.155+j*.038,.29,.928),(x-.15+j*.038,rr(.243,.27),.922)],.007,wine,fa,4)
for yy in [.559,.626]:
    box((0,yy,.915),(2.825,.009,.006),brass,me)
for j in range(-6,7):rivet(V((j*.155,.594,.916)),.011)
def spool(p,r,h,c):
    drum(p+Y*h*.5,r*.51,h,oak,wo,Y,11)
    for ph in [.018,h-.018]:
        drum(p+Y*ph,r*1.12,.027,oak,wo,Y,14)
    drum(p+Y*(h-.003),r*.44,.011,blackwood,wo,Y,10)
    drum(p+Y*h*.5,r*.991,h-.048,c,fa,Y,14)
    for i in range(7):
        hh=.039+i*(h-.078)/6
        hoop(p+Y*hh,(Y+X*rr(-.178,.17)+Z*rr(-.174,.24)).normalized(),r,.0029,tint(c,rr(.7,1.15)),fa,11)
for x,z,r,h,c in [(-1.308,.477,.072,.182,teal),(-1.123,.391,.071,.277,red),(-1.106,.574,.056,.155,'d7a347'),(-1.291,.683,.062,.195,lamp),(1.302,.367,.064,.25,'446098'),(1.109,.316,.061,.164,'a57c95')]:
    spool(V((x,.663,z)),r,h,c)
board(V((-1.65,.788,-.337)),1.401,.247)
for j in [-1,1]:
    q=V((-1.65+j*.637,.825,-.229))
    rod(q,q+Y*.106,.009,brass,me,7)
    orb(q+Y*.108,.019,sun,me,8)
    rod(q-Z*.193-Y*.179,q-Y*.03,.019,bronze,me)
rod((-2.287,.894,-.229),(-1.013,.894,-.229),.008,brass,me)
for j,c in enumerate([sea,'c55331',wine,'cd9569','60394b','435588']):
    spool(V((-2.162+.204*j,.822,-.327)),.067,rr(.201,.261),c)
# Pin cushion of sewn wool, hatpins with tiny beads.
P=V((1.2,.666,.663))
spin(P,Y,[(0,.132),(.022,.144),(.042,.136)],brass,me,24)
spin(P,Y,[(.028,.125),(.079,.121),(.103,.098),(.128,.064),(.134,.001)],red,fa,24)
for j in range(9):
    a=tau*j/9;v=V((cos(a),0,sin(a)))
    wire([P+Y*h+v*r for h,r in [(.033,.125),(.079,.122),(.103,.099),(.128,.064),(.136,0)]],.003,bronze,fa,4)
    q=P+rr(.18,.295)*Y+v*rr(.067,.145)
    rod(P+Y*.077,q,.0029,silver,st,6)
    orb(q,.013,pick([teal,sun,wine,cream]),en,7)
# Brass shears stowed in a stitched leather sleeve.
p=V((-1.296,.673,.295))
for i in (-1,1):
    q=p+X*.051*i+Y*.32
    hoop(q,Z,.046,.009,brass,me,16)
    rod(q-.042*Y,p+Y*.173,.012,brass,me,8)
    rod(p+Y*.173,p+X*.022*i,.018,silver,st,7,.002)
drum(p+Y*.173,.019,.036,brass,me,Z,10)
box(p+Y*.055,(.099,.112,.056),bronze,fa)

# Upturned wooden feet for a shelf of rolled dropcloths above the ledgers.
for i,c in enumerate([sea,'aa4029','ae7239','4b6574','73465b','bd8359']):
    p=V((-2.218+i*.225,2.089,-.564))
    drum(p,.108,.299,c,fa,Z,14)
    hoop(p+Z*.15,Z,.089,.007,tint(c,.5),fa,16)
    drum(p+Z*.152,.04,.003,blackwood,wo,Z,10)
# Two strands from the bobbins held above the velvet by their own tension.
for x,z,r,c in [(-1.123,.391,.071,red),(1.302,.367,.064,blue)]:
    wire([V((x+(r+.003)*cos(j*.238),.825-.0019*j,z+(r+.002)*sin(j*.238))) for j in range(62)],.0028,c,fa,4)
# Spindle buttons on the desktop.
for x,z,r,c in [(-1.168,.82,.041,sea),(-1.071,.758,.027,brass),(-1.266,.786,.028,linen),(1.078,.497,.035,red),(1.133,.52,.034,cream)]:
    p=V((x,.666,z));drum(p,r,.012,c,en,Y,14)
    hoop(p+Y*.007,Y,r*.79,.002,bronze,me,12)
    for p0 in [-1,1]:drum(p+Y*.007+X*.238*r*p0,r*.105,.004,blackwood,ru,Y,7)
# Tile a small woodcut and offset-weave pattern in local UV space. Generation
# happens at build time. Both albedo maps are stored inside the GLB.
def bake_grain(mat,mesh,kind):
    linen=kind==fa
    n=256 if linen else 512
    im=b.data.images.new("Over-under" if linen else "Burr",n,n,alpha=False,float_buffer=False)
    rngPixels=np.random.default_rng(33)
    i,j=np.indices((n,n));u=j*tau/n;v=i*tau/n
    if linen:
        shape=.79+.086*np.cos(u*41)*np.sin(v*31)+.081*np.cos(u*32)+.07*np.sin(v*32)
        shape+=.044*rngPixels.normal(size=u.shape)
    else:
        # Harmonic growth lines swirl near filled knots. Drier cracks absorb more stain.
        d=np.hypot(np.sin(.5*u-.68),np.sin(.5*v-.89)*2.21)
        knot=np.exp(-49*d*d)
        warp=v+.067*np.sin(u+v)+.023*np.sin(2*u-4*v)+.004*np.sin(4*u+10*v)+.143*knot
        veins=np.sin(36*warp+.31*np.sin(4*u+22*v))
        shape=.77+.034*np.sin(6*warp)+.079*veins-.21*(veins>.89)
        shape-=.039*np.sin(178*warp+np.sin(4*u+32*v))
        shape+=.044*rngPixels.normal(size=u.shape)-.27*knot
        shape+=.04*np.sin(145*d)*np.exp(-12*d*d)
    pix=np.ones((n,n,4),dtype=np.float32)
    pix[:,:,:3]=np.clip(shape[...,None],.05,1)
    im.pixels.foreach_set(pix.ravel());im.update()
    im.filepath_raw=str(here/('weave.png' if linen else 'burr.png'))
    im.file_format='PNG';im.save()
    im=b.data.images.load(im.filepath_raw)
    tex=mat.node_tree.nodes.new('ShaderNodeTexImage');tex.image=im;tex.location=(-530,170)
    bs=mat.node_tree.nodes.get('Principled BSDF')
    mat.node_tree.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
    uv=mesh.uv_layers.new(name="grain")
    for face in mesh.polygons:
        x,y,z=map(abs,face.normal)
        for idx in face.loop_indices:
            a,b0,h=mesh.vertices[mesh.loops[idx].vertex_index].co
            u,v=(a,b0) if z>=max(x,y) else ((a,h) if y>=x else (b0,h))
            if linen:u,v=(u*3.85,v*3.85)
            else:u,v=(u*.63,v*.949)
            uv.data[idx].uv=(u+.28,v+.17)
# Finish batches and bake coarse edge occlusion into color.
stats={}
for kind,(rough,metallic) in materials.items():
    vs,fs,cs,ns=batch[kind]
    if not fs:continue
    mesh=b.data.meshes.new(kind);mesh.from_pydata(vs,[],fs)
    at=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    def shade(p,c):
        x,z,y=p[0],-p[1],p[2]
        k=rr(.81,1.084)
        if z<-.38 and (x<-.92 or x>1.96):
            k*=max(.42,1-(abs(z)-.38)*1.2)
        if kind==li:k=1
        return tint(c,k)
    at.data.foreach_set('color',[v for p,col in zip(vs,cs) for v in (*shade(p,col),1)])
    mesh.polygons.foreach_set('use_smooth',ns)
    mesh.update()
    mat=b.data.materials.new(kind)
    node=mat.node_tree.nodes.get("Principled BSDF")
    node.inputs['Roughness'].default_value=rough
    node.inputs['Metallic'].default_value=metallic
    col=mat.node_tree.nodes.new("ShaderNodeVertexColor");col.layer_name='Color';col.location=(-460,180)
    mat.node_tree.links.new(col.outputs[0],node.inputs["Base Color"])
    if kind in [wo,fa]:bake_grain(mat,mesh,kind)
    if kind==li:
        node.inputs["Emission Color"].default_value=(1,.421,.097,1)
        node.inputs["Emission Strength"].default_value=4.7
    ob=b.data.objects.new(kind,mesh);s.collection.objects.link(ob)
    ob.data.materials.append(mat)
    stats[kind]=sum(len(f)-2 for f in fs)
target=here.parent/'game/assets/cabin.glb'
b.ops.export_scene.gltf(filepath=str(target),export_format="GLB",export_yup=True,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
with target.open('rb') as f:
    f.seek(12)
    length,_=struct.unpack('<II',f.read(8));gltf=json.loads(f.read(length))
prim=[p for mesh in gltf['meshes'] for p in mesh['primitives']]
assert all('COLOR_0' in p['attributes'] for p in prim)
metrics={'triangles':sum(gltf['accessors'][p['indices']]['count']//3 for p in prim),'draws':len(prim),'bytes':target.stat().st_size,'breakdown':stats}
print(metrics,flush=True)
(here/'cabin.json').write_text(json.dumps(metrics,indent=2)+'\n')
