"""The second shift. Original AZRA miniature animation studio, generated in Blender.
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
rng=random.Random(2817)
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
    'Baked enamel':(.31,.38), 'Brushed brass':(.33,.74), 'Card and fabric':(.87,.02),
    'Workshop wood':(.61,.08),'Set lights':(.8,0),'Cut steel':(.37,.56),
    'Paper and chalk':(.75,.03), 'Smoked rubber':(.58,.1), 'Blueprint':(.68,.01)}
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
floor=-3.55
# distressed timber table, lines of grain around the pen and paper
box((0,floor-.56,-1),(30,.48,14),walnut)
for i in range(14):
    z=-7.5+i
    top=tint(oak,rr(.48,.65))
    box((0,floor-.18,z),(30,.36,.991),top)
    for j in range(134):
        x=rr(-14,14);length=min(15-abs(x),rr(.4,5))
        if abs(x)<5.7 and z<3.4:continue
        z1=z+rr(-.48,.48);d=rr(.004,.023)
        add([(x-length,floor+.002,z1),(x,floor+.002,z1+d),(x+length,floor+.002,z1+.012)],[(0,1,2)],tint(top,rr(.59,1.34)))
    for j in (-1,1):
        drum((14.14*j,floor,z),.06,.015,bronze,me,Y,8)
for y in (-4.19,-4.3):
    box((0,y,6.01),(30,.036,.05),brass,me)
# Rear wall: horizontal wainscot, ribs and crown
box((0,0,-9.3),(54,26,.4),'13222c')
for i in range(22):
    x=(i-10.5)*1.9
    box((x,0,-9.04),(1.86,26,.13),tint('234046',rr(.81,1.19)))
for x in (-16,-12,-7,7,12,16):
    box((x,0,-8.85),(.31,23,.34),'162e32')
    box((x-.125,0,-8.65),(.04,23,.045),'416361')
for y in (6.7,7.38,-1.8):
    box((0,y,-8.7),(45,.2,.3),'243133')
    box((0,y+.12,-8.59),(45,.041,.15),bronze,me)
def cabinet(x,top,z,w,cols,rows):
    h=.54
    box((x,top-rows*h/2,z),(w+.1,rows*h+.1,1.31),'321f1b')
    box((x,top+.065,z),(w+.21,.13,1.45),walnut)
    ww=w/cols
    for i in range(cols):
        for j in range(rows):
            x1=x+(i+.5-cols/2)*ww;y=top-(j+.5)*h;z1=z+rr(.65,.69)
            box((x1,y,z1),(ww-.023,h-.029,.12),tint('77402b',rr(.65,1.2)))
            box((x1,y+.02,z1+.064),(.54,.223,.03),brass,me)
            box((x1,y+.035,z1+.082),(.43,.132,.018),tint(cream,rr(.33,.79)),pa)
            box((x1,y+.042,z1+.093),(rr(.09,.31),.023,.006),bronze,pa)
            box((x1,y-.106,z1+.14),(.35,.045,.15),brass,me)
def bottle(x,y,z,h,c):
    u=V((x,y,z));r=h*rr(.21,.35)
    spin(u,Y,[(0,r*.9),(.08*h,r),(.65*h,r),(.77*h,r*.66),(.8*h,r*.66)],c,en,12)
    drum(u+Y*h*.88,r*.75,h*.16,pick([bronze,iron,brass]),me,Y,12)
    drum(u+Y*h*.34,r*1.012,h*.32,tint(cream,rr(.56,.94)),pa,Y,12)
    box(u+Y*h*.36+Z*(r*1.023),(r*.66,.054,.01),c,pa)
def journal(x,y,z,w,h,c):
    box((x,y+h/2,z),(w,h,.78),c,fa)
    for j in (.12,.19,.84):
        box((x,y+h*j,z+.396),(w*.98,.028,.03),tint(brass,rr(.55,1.2)),pa)
    box((x,y+h*.68,z+.398),(w*.67,h*.13,.025),tint(cream,rr(.35,.79)),pa)
for side in (-1,1):
    x=side*11.24
    cabinet(x,-.08,-7.62,7.56,6,6)
    for i,y in enumerate((-.01,2.33,4.64)):
        box((x,y,-7.93),(8.05,.19,1.92),walnut)
        box((x,y-.024,-6.94),(8.05,.09,.07),bronze)
        x1=x-3.8
        while x1<x+3.54:
            w=rr(.22,.46)
            if i==2 and side<0 and x1>-10.95:break
            if (i==0 and side>0) or (i==1 and side<0) or i==2:
                journal(x1+w*.5,y+.1,rr(-7.78,-7.45),w,rr(.84,1.96),pick(palette))
                x1+=w+rr(.013,.095)
            else:
                bottle(x1+.36,y+.1,rr(-7.92,-7.4),rr(.65,1.54),pick(palette))
                x1+=.86
    for q in (-3.9,3.9):
        box((x+q,2.43,-7.91),(.177,5.12,1.9),walnut)
# old observatory clock
C=V((-8.83,5.8,-7.82))
drum(C,1.14,.38,'331c16',wo,Z,48)
drum(C+Z*.209,1.037,.12,brass,me,Z,48)
drum(C+Z*.28,.962,.023,'dfc593',pa,Z,48)
hoop(C+Z*.297,Z,.974,.028,bronze,me,44)
for i in range(60):
    a=i*tau/60
    box(C+V((.825*sin(a),.825*cos(a),.3)),(.043 if i%5==0 else .013,.169 if i%5==0 else .057,.027),iron,pa,rot(-a,Z))
for ang,r in [(.93,.58),(-1.92,.78)]:
    box(C+V((sin(ang)*r*.35,cos(ang)*r*.35,.325)),(.05,r,.057),cord,st,rot(-ang,Z))
drum(C+Z*.36,.083,.07,bronze,me,Z,16)
# twin articulated lamps. Light and shadow are attached by host as quality budget permits.
lights=[]
for side in (-1,1):
    left=side<0
    coat='146877' if left else 'a0442c'
    opening=V((-7.25,3.85,0) if left else (7.5,3.1,-1))
    target=V((-2.2,-2,-2.5) if left else (2.4,-1,-3))
    ray=(target-opening).normalized()
    lights.append((opening+ray*.35,target))
    rear=opening-ray*1.41
    foot=V((side*8.98,floor,-1.57 if left else -2.28))
    spin(foot,Y,[(0,1.03),(.1,1.061),(.18,1),(.235,.78),(.289,.42),(.379,.29),(.58,.28)],coat,en,32)
    hoop(foot+Y*.089,Y,1.046,.033,brass,me,30)
    drum(foot+Y*.56,.292,.099,brass,me)
    drum(foot+Y*.777,.156,.4,iron,st)
    A=foot+Y*.953;B=V((side*10.37,1.31 if left else .52,-1.44));D=rear-ray*.24
    for P,Q in [(A,B),(B,D)]:
        vec=Q-P;v=vec.normalized();off=v.cross(Z).normalized()
        for sign in (-1,1):
            rod(P+off*sign*.146,Q+off*sign*.146,.075,coat,en)
            rod(P+off*sign*.146+Z*.146,Q+off*sign*.146+Z*.146,.044,brass,me)
        wire([P+vec*(.16+.55*i/84)+off*.062*cos(i*tau/4)+Z*(.2+.062*sin(i*tau/4)) for i in range(85)],.017,silver,st,4)
    for P in (A,B,D):
        drum(P,.295,.36,coat,en,Z)
        drum(P+Z*.218,.213,.143,iron,st,Z)
        drum(P+Z*.296,.156,.044,brass,me,Z)
        drum(P+Z*.348,.09,.091,silver,st,Z,6)
        box(P+Z*.4,(.112,.019,.01),cord,ru,rot(.7,Z))
    wire([A,B+X*side*.38,B+X*side*.5+Y*.31,B+X*side*.43+Y*.62,D+Y*.46,D,opening-ray*.86],.041,cord)
    spin(rear,ray,[(-.23,.206),(-.091,.319),(.159,.349),(.27,.356),(.35,.44),(.44,.521),(.61,.539),(.89,.617),(1.24,.92),(1.38,1.07),(1.41,1.08)],coat,en,36,True,False)
    for z,r in [(.018,.356),(.29,.391),(.567,.542),(1.4,1.07)]:
        hoop(rear+ray*z,ray,r,.028,brass,me,36)
    spin(rear,ray,[(1.405,1.027),(1.38,1.022),(1.24,.88),(.89,.582),(.77,.51)],cream,pa,32,True,False)
    drum(rear+ray*.95,.562,.237,iron,st,ray)
    orb(rear+ray*1.285,.322,'ffd499',li)
    hoop(rear+ray*1.394,ray,1.03,.033,'ffa657',li,32)
    # prop cabinets behind the lamps
    cabinet(side*8.08,-.97,-4.25,3.35,3,5)
    for j in range(4):
        bottle(side*(6.86+j*.75),-.82,-4.25,rr(.7,1.09),pick(palette))
# brass wire ferry carrying stars along the wall
def drop(x):return 6.32+.005*x*x+.153*sin(.8*x)
wire([(x,drop(x),-5.71) for x in range(-19,20)],.026,cord)
for i in range(-11,12):
    if i==-6: continue
    v=i*1.44+.25;P=V((v,drop(v),-5.71))
    w=rr(.122,.49)
    rod(P,P-Y*w,.021,cord,ru)
    drum(P-Y*w,.078,.139,bronze,me,Y,8)
    orb(P-Y*(w+.127),rr(.072,.129),'ffbc59',li,8)
def star(x,y,z,r):
    P=V((x,y,z));rod((x,9,z),P,.012,brass,me,6)
    pts=[P+V((r*cos(i*pi/4),r*sin(i*pi/4),0))*(1 if i%2==0 else .31) for i in range(8)]
    for i in range(8):add([pts[i],pts[(i+1)%8],P+Z*r*.29],[(0,1,2)],brass if i%2 else gold,me)
    orb(P+Z*r*.29,.065,'ffe79e',li,8)
for x,y,z,r in [(-5.8,5.56,-3.6,.36),(-6.37,5.85,-2,.21),(6.95,4.82,-3,.39),(7.65,5.79,-3,.27),(10.4,4.44,-.5,.55),(-11.3,3.6,-2,.59)]:
    star(x,y,z,r)
# Paint bench, brushes, chalk, plans
def mug(x,z,h,r,c,tools=8):
    p=V((x,floor,z));spin(p,Y,[(0,r*.9),(.03,r),(.97*h,r),(h,r*1.04),(h,r*.943),(.72*h,r*.94)],c,en,22,True,False)
    hoop(p+Y*h,Y,r,.024,silver,st)
    drum(p+Y*.74*h,.94*r,.02,iron,st)
    for j in range(tools):
        a=j*tau/tools
        u=V((sin(a),0,cos(a)))
        v=(Y+u*rr(.11,.4)).normalized();start=p+Y*h*.82+u*r*.52
        end=start+v*rr(.58*h,1.37*h)
        rod(start,end,.04,pick([red,sea,gold,brass,walnut]),wo,8,.054)
        rod(end,end+v*.23,.062,pick([silver,bronze]),st,8,.075)
        spin(end+v*.2,v,[(0,.068),(.17,.079),(.26,.049),(.33,.005)],pick([walnut,bronze,cream]),fa,8)
mug(-7.52,.42,1.49,.52,'1f697a',11)
mug(-8.65,.97,1.09,.37,'913823',7)
mug(8.09,.47,1.3,.45,'b47b34',9)
for i,c in enumerate([red,sea,gold]):
    p=V((-8.23+i*.707,floor,2.07+.23*sin(i*3)))
    drum(p+Y*.29,.288,.58,c,en)
    drum(p+Y*.291,.294,.211,cream,pa)
    drum(p+Y*.58,.308,.059,silver,st)
    drum(p+Y*.616,.254,.023,c,en)
    drum(p+Y*.038,.303,.048,silver,st)
# yarn on turned bobbins, loose wound thread
for x,z,h,r,c in [(7,1.74,1.28,.387,red),(7.86,2.03,.86,.28,sea),(7.21,2.69,.79,.27,'dd9f4d')]:
    p=V((x,floor,z));drum(p+Y*h*.5,r*.56,h,oak,wo)
    for j in (.06,h-.06):
        drum(p+Y*j,r*1.17,.114,oak,wo)
    drum(p+Y*h,.084,.012,iron,ru)
    drum(p+Y*h*.5,r*.991,h-.22,c,fa)
    for j in range(14):
        q=p+Y*(.15+(h-.30)*j/13)
        hoop(q,(Y+X*rr(-.174,.174)+Z*rr(-.16,.16)).normalized(),r,.018,tint(c,rr(.8,1.25)),fa,14)
wire([(7.04,floor+.17,2.74),(6.88,floor+.043,3.2),(6.49,floor+.039,3.85),(5.68,floor+.03,4.03),(5.31,floor+.03,4.26),(5.46,floor+.03,4.52),(6.35,floor+.03,4.57),(7.4,floor+.03,4.93)],.018,gold,fa)
for side in (-1,1):
    p=V((side*5.25,floor+.023,4.68));M=rot(-.13*side)
    box(p,(3.57,.032,1.62),blue,bp,M)
    def mark(x,z,dx,dz):
        box(p+M@V((x,.019,z)),(dx,.005,dz),cream,pa,M)
    for k in (-1,1):
        mark(0,k*.72,3.38,.014)
        mark(1.68*k,0,.015,1.44)
    for j in range(16):
        mark(.79,-.5+j*.052,rr(.19,.83),.008)
    for r in ([.15,.39,.54] if side<0 else [.19,.34,.45,.56]):
        hoop(p+M@V((-.64,.027,0)),Y,r,.009,cream,pa,24)
    mark(-.64,0,1.65,.009);mark(-.64,0,.009,1.34)
    for k in (-1,1):
        box(p+M@V((1.645*k,.032,.6*k)),(.48,.012,.133),'caae7a',pa,rot(.75))
# Long ruler with tick marks and HB pencils
p=V((-1.84,floor+.05,4.05));M=rot(.121)
box(p,(4.45,.07,.356),'cb9456',wo,M)
for i in range(81):
    box(p+M@V((2.02-i*.05,.039,-.075)),(.012,.017,.166 if i%5==0 else .074),iron,pa,M)
for a,q,c in [((.7,0,4.12),(2.84,0,4.33),gold),((1.09,0,4.71),(2.88,0,4.53),red),((-7.96,0,3.4),(-6.71,0,2.66),sea)]:
    u=V(a)+Y*(floor+.065);v=V(q)+Y*(floor+.065);dir=(v-u).normalized()
    rod(u,v,.068,c,wo,6)
    rod(v,v+dir*.15,.068,cream,wo,6,.018);rod(v+dir*.15,v+dir*.21,.018,iron,me,6,.001)
    rod(u,u-dir*.107,.07,silver,st);rod(u-dir*.107,u-dir*.232,.064,'df8468',ru)
# Pinned paper, miniature brass eyelets, scuffs in the enamel
def postcard(x,y,z,size,roll,sky):
    p=V((x,y,z));M=rot(roll,Z)
    def at(u,v,d):return p+M@V((size*u,size*v,d))
    box(p,(1.35*size,1.49*size,.019),cream,pa,M)
    box(at(0,.107,.014),(size*1.2,size*1.1,.014),sky,pa,M)
    drum(at(-.14,.271,.029),size*.176,.015,'fbba53',pa,Z,16)
    for j in range(5):
        low=-.36;xx=-.589+j*.21
        add([at(xx,low,.046+j*.002),at(min(xx+.34,.585),low,.046+j*.002),at(xx+.157,.04+rr(-.12,.234),.046+j*.002)],[(0,1,2)],pick(['28353e','354453','49556d']),pa)
    box(at(0,-.414,.038),(size*1.19,size*.132,.012),iron,pa,M)
    for j in range(3):
        box(at(-.24,-.542-.047*j,.026),(size*rr(.21,.48),.011,.011),bronze,pa,M)
    orb(at(0,.67,.064),.067,red,en,8)
postcard(10.75,2.04,-6.74,1.11,-.185,blue)
postcard(11.45,1.87,-6.58,.79,.103,'bd6752')
postcard(-11.41,4.245,-6.72,.832,.173,sea)
# woodcut labels, warm post-its on cabinet handles
for i,(x,y,z) in enumerate([(-7.01,-1.35,-3.31),(-7.99,-1.43,-3.34),(7.84,-1.313,-3.29)]):
    M=rot(rr(-.17,.17),Z)
    p=V((x,y,z))
    box(p,(.715,.874,.028),pick(['edb963','bfbd95','f2c174']),pa,M)
    box(p+M@V((0,.387,.028)),(.32,.14,.032),'bd965d',pa,M)
    for j in range(4):
        box(p+M@V((-.031,.151-j*.096,.016)),(rr(.16,.52),.019,.009),walnut,pa,M)
# narrow decorative metal triangular bracing on lamp shades
for side in (-1,1):
    L=side<0
    p=V((-7.25,3.85,0) if L else (7.5,3.1,-1))
    target=V((-2.2,-2,-2.5) if L else (2.4,-1,-3))
    beam=(target-p).normalized()
    u,v,w=basis(beam)
    for i in range(16):
        d=u*cos(i*tau/16)+v*sin(i*tau/16)
        pt=p-.594*w+d*.602
        rod(pt-w*.061,pt+w*.051,.028,iron,ru,6)
        drum(p-.116*w+d*.988,.019,.028,brass,me,d,8)
    hoop(p-.41*w,w,.731,.014,bronze,me,36)
    hoop(p-.46*w,w,.688,.013,brass,me,36)
# Planner's loupe lying over a plan and the minute brass fasteners spilled beside it.
pp=V((4.69,floor+.142,4.708))
spin(pp,Y,[(-.088,.422),(.016,.422),(.028,.417),(.028,.394),(-.088,.394),(-.088,.422)],bronze,me,36,True,False)
hoop(pp+Y*.029,Y,.411,.016,brass,me,36)
rod(pp+X*.402,pp+X*.71,.077,brass,me,12)
rod(pp+X*.701,pp+X*1.67,.104,walnut,wo,12,.143)
drum(pp+X*1.657,.147,.076,brass,me,X,18)
for x,z in [(6.15,3.67),(6.36,3.79),(-6.82,4.44),(-6.58,3.58),(-2.52,5.24),(-2.19,5.39),(-1.95,5.11),(-6.81,4.86),(6.82,3.26)]:
    q=V((x,floor+.031,z))
    hoop(q,Y,rr(.049,.117),.027,pick([brass,bronze,silver]),me,12)
# Cut card, pencil sketches of a bending wing on the right-hand plan
p=V((5.25,floor+.052,4.68));M=rot(-.13,Y)
for j in range(6):
    a=j*.26
    rod(p+M@V((.013,0,.41)),p+M@V((.144+1.03*cos(a),0,.39+.17*sin(a))),.007,cream,pa,6)
# Soft occlusion around the bases and lower shelves is baked into the vertex tint.
stats={}
for kind,(rough,metallic) in materials.items():
    vs,fs,cs,ns=batch[kind]
    if not fs: continue
    mesh=b.data.meshes.new(kind);mesh.from_pydata(vs,[],fs)
    at=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    def shade(p,c):
        x,z,y=p[0],-p[1],p[2]
        k=1
        if z<-5.9:
            k*=max(.32,.67-.032*max(0,abs(x)-8))
            if abs(x)>7 and y>0:k*=.81+.13*sin((y-.15)*tau/2.31)
        if floor-.015<y<floor+.145 and abs(x)>6.32 and kind!=wo:k*=.52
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
    if kind==li:
        node.inputs["Emission Color"].default_value=(1,.54,.135,1)
        node.inputs["Emission Strength"].default_value=5.25
    ob=b.data.objects.new(kind,mesh);s.collection.objects.link(ob)
    ob.data.materials.append(mat)
    stats[kind]=sum(len(f)-2 for f in fs)
target=here.parent/'game/assets/studio.glb'
b.ops.export_scene.gltf(filepath=str(target),export_format="GLB",export_yup=True,export_vertex_color='MATERIAL',export_cameras=False,export_lights=False)
def light(p,c,power,size,target):
    d=b.data.lights.new("Fill","AREA");d.energy=power;d.color=rgb(c);d.size=size
    ob=b.data.objects.new("Fill",d);s.collection.objects.link(ob)
    ob.location=blender(p);ob.rotation_euler=(V(blender(target))-ob.location).to_track_quat('-Z','Y').to_euler()
light((-4,8,3),'ffcf92',1700,7,(0,0,0))
light((9,9,-3),'77aaff',2200,6,(0,0,0))
light((0,3,11),'fff0d4',1100,11,(0,0,0))
for p,q in lights:light(p,'ffbe79',1150,1.45,q)
s.world=b.data.worlds.new("Blue night");s.world.color=(.052,.089,.128)
cam=b.data.cameras.new("Reveal camera");cam.sensor_fit='VERTICAL';cam.angle=math.radians(34)
ob=b.data.objects.new("Reveal",cam);s.collection.objects.link(ob)
ob.location=blender((0,4,21));ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler();s.camera=ob
s.render.engine='CYCLES'
p=b.context.preferences.addons['cycles'].preferences
p.compute_device_type='METAL';p.refresh_devices()
for d in p.devices:d.use=d.type=='METAL'
s.cycles.device="GPU"
s.cycles.samples=8;s.cycles.max_bounces=4;s.cycles.use_denoising=True
s.render.resolution_x=1440;s.render.resolution_y=810;s.render.resolution_percentage=100
s.view_settings.look='AgX - Medium High Contrast'
s.render.filepath=str(here/'review.png')
with target.open('rb') as f:
    f.seek(12)
    length,_=struct.unpack('<II',f.read(8));gltf=json.loads(f.read(length))
prim=[p for mesh in gltf['meshes'] for p in mesh['primitives']]
assert all('COLOR_0' in p['attributes'] for p in prim)
metrics={'triangles':sum(gltf['accessors'][p['indices']]['count']//3 for p in prim),'draws':len(prim),'bytes':target.stat().st_size,'breakdown':stats}
print(metrics,flush=True)
(here/'studio.json').write_text(json.dumps(metrics,indent=2)+'\n')
b.ops.render.render(write_still=True)
