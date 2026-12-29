"""Generate the original Harbor City courier and her game mesh.
blender -b --factory-startup -P art/runner.py [-- --save]
Geometry uses millimetres, +Y vertical, +Z forward before Blender conversion.
"""
import bpy, random, sys, json, struct, base64
from math import pi, sin, cos, exp, sqrt, atan2
from mathutils import Vector
from pathlib import Path
root = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
rng = random.Random(2089)
bones = {'body':['root',0,0,0],'spine':['body',0,1005,0],'head':['spine',0,1640,9]}
for sign,suffix in ((1,'L'),(-1,'R')):
    bones.update({'hip'+suffix:['body',sign*92,910,0],
                  'knee'+suffix:['hip'+suffix,sign*92,482,0],
                  'sh'+suffix:['spine',sign*184,1445,0],
                  'el'+suffix:['sh'+suffix,sign*184,1155,0],
                  'hand'+suffix:['el'+suffix,sign*184,878,0]})

mats={}
def surface(hexcode,finish='matte'):
    m=bpy.data.materials.new(finish+' '+hexcode)
    key=len(mats)
    c=int(hexcode,16)
    mats[key]=(m,c,finish)
    m.diffuse_color=[((c>>k & 255)/255)**2.2 for k in (16,8,0)]+[1]
    m.roughness={'matte':.66,'shell':.4,'lit':.32,'alloy':.27}[finish]
    m.metallic={'matte':0,'shell':.32,'lit':0,'alloy':.72}[finish]
    if finish=='lit':
        m.use_nodes=True
        node=m.node_tree.nodes.get('Principled BSDF')
        node.inputs['Emission Color'].default_value=m.diffuse_color
        node.inputs['Emission Strength'].default_value=3
    return key
skin=surface('da9a7b')
shade=surface('b8755d')
ink=surface('2c202c')
red=surface('872231')
black=surface('110e18')
lip=surface('8a1939','shell')
blush=surface('b83251','shell')
ivory=surface('f8ece2','shell')
iris=surface('427978','shell')
olive=surface('385e52')
hair=surface('211833','shell')
buzz=surface('4e3042')
aqua=surface('157d88','shell')
aqua2=surface('38d4bd','shell')
aqua3=surface('154455','shell')
violet=surface('733362','shell')
rose=surface('e6327e','shell')
tank=surface('b6b8bc')
trim=surface('777d86')
seam=surface('393945')
leather=surface('1c1c28','shell')
panel=surface('383745','shell')
rubber=surface('17151f')
metal=surface('98adbb','alloy')
dark=surface('455061','alloy')
brass=surface('d18b5b','alloy')
cyan=surface('73fff8','lit')
pink=surface('ff206b','lit')
light=surface('ffffee','lit')
objects=[]
def model(mat,pts,faces,smooth=True,bevel=0):
    name=bone+'_'+str(mat)
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([(x*.001,-z*.001,y*.001) for x,y,z in pts],[],faces)
    for poly in mesh.polygons: poly.use_smooth=smooth
    ob=bpy.data.objects.new(name,mesh)
    ob.data.materials.append(mats[mat][0])
    bpy.context.collection.objects.link(ob)
    objects.append((ob,bone,mat))
    if bevel:
        b=ob.modifiers.new('Rolled edge','BEVEL')
        b.width=bevel*.001
        b.segments=2
        b.harden_normals=True

def loft(mat,rows,closed=True,smooth=True,cap=True):
    n=len(rows[0])
    faces=[]
    for j in range(len(rows)-1):
        for i in range(n if closed else n-1):
            a=j*n+i; b=j*n+(i+1)%n
            faces.append([a,b,b+n,a+n])
    if closed and cap:
        faces.extend([list(range(n))[::-1],list(range(n*(len(rows)-1),n*len(rows)))])
    model(mat,[p for ring in rows for p in ring],faces,smooth)

def ring(y,w,d,z=0,x=0,n=20):
    return [(x+w*sin(t*2*pi/n),y,z+d*cos(t*2*pi/n)) for t in range(n)]
def form(mat,rows,n=20):
    loft(mat,[ring(*r,n=n) for r in rows])
def ell(mat,x,y,z,w,h,d,n=12,m=8):
    rows=[]
    for j in range(m+1):
        t=pi*(j/m-.5)
        a=max(.025,cos(t))
        rows.append(ring(y+h*sin(t),w*a,d*a,z,x,n))
    loft(mat,rows)
def box(mat,x,y,z,w,h,d,b=1):
    vs=[(x+i*w/2,y+j*h/2,z+k*d/2) for k in (-1,1) for j in (-1,1) for i in (-1,1)]
    model(mat,vs,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],False,b)
def tube(mat,points,r,n=6):
    pts=list(map(Vector,points))
    rings=[]
    u=None
    for i,p in enumerate(pts):
        t=(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized()
        if u is None: u=Vector((0,1,0)) if abs(t.y)<.9 else Vector((1,0,0))
        v=t.cross(u).normalized();u=v.cross(t).normalized()
        a=r[i] if isinstance(r,list) else r
        rings.append([p+a*(cos(k*2*pi/n)*u+sin(k*2*pi/n)*v) for k in range(n)])
    loft(mat,rings)
def circ(mat,x,y,z,r,t,side=False):
    tube(mat,[(x if side else x+r*cos(k*pi/10),y+r*sin(k*pi/10),z+r*cos(k*pi/10) if side else z) for k in range(21)],t)
def along(rows,y):
    for a,b in zip(rows,rows[1:]):
        if y<=b[0]:
            f=max(0,(y-a[0])/(b[0]-a[0]))
            return [v+(w-v)*f for v,w in zip(a[1:],b[1:])]
    return rows[-1][1:]

# Sculpted face with orbital hollows, cheekbones, brow and nose bridge.
bone='head'
face=[(1528,8,13,57),(1532,24,27,48),(1540,36,38,39),(1554,48,56,25),
      (1565,57,68,17),(1582,63,81,4),(1598,68,89,-3),(1611,72,94,-6),
      (1622,74,97,-10),(1632,74,97,-11),(1640,73,96,-12),(1647,72,98,-10),
      (1655,72,100,-8),(1666,74,101,-8),(1680,76,100,-7),(1700,76,95,-7),
      (1720,71,88,-8),(1737,60,75,-9),(1752,43,56,-10),(1760,26,37,-10),(1765,8,15,-10)]
def shape(y,x,f):
    def bump(tx,ty,dx,dy):return exp(-((abs(x)-tx)/dx)**2-((y-ty)/dy)**2)
    return max(f,0)**.5 * (8*bump(40,1610,19,13)-7*bump(32,1634,19,11)+
        9*bump(31,1653,22,10)+6*bump(12,1570,23,10)+13*bump(0,1621,10,23)+
        20*bump(0,1599,9,11)+9*bump(10,1598,7,6))
def front(y,x):
    w,d,z=along(face,y)
    f=sqrt(max(0,1-(x/w)**2))
    return z+f*d+shape(y,x,f)
rows=[]
for y,w,d,z in face:
    rows.append([(x,y,v+shape(y,x,(v-z)/d)) for x,_,v in ring(y,w,d,z,n=56)])
loft(skin,rows)
for s in [-1,1]:
    ell(shade,s*7,1595,97,7,4.4,6)
    ell(ink,s*6,1593,102,3.4,1.6,1.3)
    # Lids and brow follow the cheek surface, with dark lashes.
    eye=[(14,1632),(20,1636),(28,1638),(35,1639),(42,1638),(49,1635)]
    base=[1632,1629,1627,1627,1630,1635]
    def eyeZ(x,y):
        return front(1633,x)+2+5*max(0,1-((x-31)/18)**2-((y-1633)/10)**2)
    eyelid=[(x*s,y,eyeZ(x,y)) for x,y in eye]
    lower=[(x*s,yy,eyeZ(x,yy)) for (x,y),yy in zip(eye,base)]
    loft(ivory,[lower,[(x*s,1633,eyeZ(x,1633)) for x,y in eye],eyelid],False)
    cx=31*s;cz=eyeZ(31,1633)
    ell(iris,cx,1633,cz,6,6,2,16)
    ell(black,cx,1633,cz+1.3,3.9,4.4,1.5)
    ell(light,cx+1.9,1635,cz+2.8,1.3,1.4,1)
    tube(black,eyelid+[(56*s,1641,front(1641,56)+1)],[.4,1,1.5,1.8,2,2.5,.15])
    tube(ink,lower,[.4,.6,.6,.7,1,1.5])
    tube(ink,[(x*s,y,front(y,x)+.8) for x,y in [(12,1651),(22,1653),(35,1655),(43,1654),(55,1648)]],[1.3,3.4,3.5,2.8,.4])
    ell(skin,74*s,1612,0,10,25,15)
    ell(shade,81*s,1612,0,4,17,9)
    circ(metal,80*s,1576,5,15,1.7,True)
    ell(brass,81*s,1593,7,4,4,4)
# Vermilion lips with a dark centre line.
mouth=[-22,-15,-8,0,8,15,22]
def row(ys,off):
    return [(x,y,front(y,x)+off) for x,y in zip(mouth,ys)]
mid=row([1570,1570,1571,1570,1571,1570,1570],5)
loft(lip,[mid,row([1570,1574,1579,1576,1579,1574,1570],1)],False)
loft(blush,[row([1570,1565,1562,1561,1562,1565,1570],1),mid],False)
tube(ink,mid,[.15,.8,1,1.2,1,.8,.15])

# Temple prosthesis and subdermal tracer.
for ax,z in [(1,16),(-1,-14)]:
    box(dark,ax*75,1651,z,10,40,18,3)
    box(metal,ax*81,1654,z,4,23,15)
    for h in [1645,1652,1659]:box(cyan,ax*84,h,z,2,2,10,.3)
tube(dark,[(x,y,front(y,x)+1.3) for x,y in [(47,1617),(54,1614),(56,1596),(49,1585)]],.92)
ell(cyan,47,1617,front(1617,47)+2,1.5,1.5,1.5)
# Hair cap follows the skull and ends in a shaved undercut above the right ear.
rows=[]
for j in range(15):
    row0=[]
    for i in range(40):
        a=2*pi*i/40
        t=(1.7-.59*cos(a) + .27*max(-sin(a),0))*(1-.997*j/14)
        row0.append((81*sin(t)*sin(a),1654+118*cos(t),-9+108*sin(t)*cos(a)))
    rows.append(row0)
loft(buzz,rows,cap=False)
# Swept and tapered locks styled into an asymmetric bob.
for i in range(49):
    a=.55+4.88*i/48
    side=sin(a);f=cos(a)
    length=55+75*(1-side)-24*f+rng.uniform(-13,14)
    p=[(35,1756,-8+32*f),(19+32*side,1770,56*f-8),(6+64*side,1740,90*f-10),
       (88*side,1682,109*f-10),(92*side,1620,109*f-13),
       (95*side-7,1615-length*.48,106*f-10), (92*side-13,1607-length*.8,96*f-4),
       (86*side-21,1601-length,83*f+9)]
    if side>.58 and f>.05:continue
    if f>0 and side<0:
        p[-4:]=[(x-7,y,z+17) for x,y,z in p[-4:]]
    tube(rng.choice([hair,aqua3,hair,violet]),p,[9,13,13,13,12,11,7.5,.2],8)
    outer=[(x+side*11,y+(8 if k<3 else 0),z+f*11) for k,(x,y,z) in enumerate(p)]
    tube(rng.choice([aqua2,aqua,aqua,aqua3]),outer[:6],[.4,3,3.2,2.5,2,.2],5)
    tube(rng.choice([rose,rose,violet]),outer[3:],[.1,2.8,3.6,2,.15],5)
for i in range(18):
    a=i/17
    points=[(48,1756-27*a,14),(20,1766-32*a,59),(-18,1747-42*a,84),
            (-53,1714-48*a,86),(-68,1650-38*a,81),(-73,1550+50*a,79),(-84,1475+60*a,82)]
    tube(aqua3 if i%3 else hair,points,[6,10,9,9,8,6,.5])
    tube(aqua if i%3 else aqua2,[(x,y+1,z+8) for x,y,z in points[:5]],[.5,1.8,1.9,1.7,.15],5)
    tube(rose if i%3 else violet,[(x,y,z+7) for x,y,z in points[3:]],[.25,2.2,2,.05],5)

bone='spine'
# Upper torso, collarbones and neck.
neck=[(1250,125,92,3),(1360,146,103,6),(1390,157,109,4),(1423,164,101,0),
      (1440,167,90,-4),(1458,170,80,-8),(1475,148,73,-8),(1490,90,66,-7),
      (1501,66,58,-3),(1516,55,54,-2),(1540,48,54,-4),(1566,48,54,-6),(1590,43,45,-10)]
form(skin,neck,32)
for s in (-1,1):
    tube(skin,[(12*s,1458,70),(60*s,1461,69),(98*s,1466,57),(139*s,1468,32)],[3,5,6,3])
    # Inlaid contact ports on either side of the neck.
    tube(ink,[(s*34,1482,44),(s*38,1504,36),(s*38,1530,33)],2)
    box(dark,s*54,1517,0,9,24,14,1.6)
    box(pink,s*59,1517,0,1.8,12,3,.5)
# Fitted knit tank, shaped armholes and dropped neckline.
tankRows=[(1042,158,109,0),(1058,158,107,0),(1083,142,101,0),(1100,136,97,0),
    (1130,125,94,0),(1147,122,94,0),(1174,122,95,0),(1212,125,99,-1),
    (1253,134,105,1),(1272,138,106,1),(1297,143,119,8),(1325,151,132,10),
    (1358,157,134,13),(1380,159,123,10),(1409,160,106,4),(1430,164,101,0),
    (1461,163,88,-3),(1489,105,74,-5)]
def tankpos(y,t,lift=0):
    w,d,z=along(tankRows,y)
    return ((w+lift)*sin(t),y,z+(d+lift)*cos(t))
def topEdge(t):
    a=abs(sin(t))
    # Interpolate strap width with extra cloth across shoulders.
    if a<.5: return 1393+min(78,78*(a/.5)**2.3) if cos(t)>0 else 1445+26*(a/.5)**2
    if a<.79:return 1471+6*sin((a-.5)*pi/.29)
    return 1471-136*((a-.79)/.21)**1.48
rows=[]
for j in range(22):
    row1=[]
    for i in range(64):
        t=2*pi*i/64
        y=1042+(topEdge(t)-1042)*j/21
        crease=sin(y*.165+t*2+4*sin(t*3))*1.9*exp(-((y-1181)/105)**2)
        row1.append(tankpos(y,t,crease))
    rows.append(row1)
loft(tank,rows,cap=False)
tube(trim,rows[-1]+[rows[-1][0]],3.5)
for s in (-1,1):
    tube(tank,[(93*s,1469,62),(102*s,1479,39),(107*s,1489,5),(104*s,1478,-55),(96*s,1458,-83)],15)
    for t in [1.26,1.31]:
        tube(trim,[tankpos(y,s*t,2.2) for y in range(1060,1370,15)],1.3,4)
    for k in range(4):
        tube(trim,[tankpos(1100+k*29+17*sin(i/4),s*(.4+i/14),2) for i in range(15)],
             [0.2]+[1.2]*13+[0.2],4)
# Textile sling, worn over one shoulder. Back profile deliberately legible in play.
def sling(t,forward,width):
    y=1103+370*t
    lateral=-.89+1.51*t+width
    return tankpos(y,lateral if forward else pi-lateral,8)
for frontSide in (True,False):
    pts=[[sling(k/20,frontSide,t) for t in [-.182,-.08,.08,.182]] for k in range(21)]
    loft(rubber,pts,False)
    for u in [-.17,.17]:
        tube(panel,[sling(k/20,frontSide,u) for k in range(21)],2)
tube(rubber,[(88,1452,83),(98,1486,49),(104,1491,-4),(98,1484,-56),(89,1458,-88)],20)
# Spine-mounted battery and id badge.
for s in (-1,1):
    box(panel,s*51,1327,-119,8,170,13,2)
box(leather,0,1329,-123,103,183,39,6)
box(dark,0,1325,-145,91,157,11,4)
box(panel,0,1324,-153,79,142,8,2)
for i in range(7):
    box(metal if i%4 else brass,0,1268+i*9,-159,60,3,5,.6)
for x in [-27,27]:
    box(cyan,x,1361,-160,4,44,3,.6)
box(pink,0,1380,-160,26,4,3,.5)
box(metal,0,1327,154,52,50,11,3)
box(rubber,0,1327,162,39,35,10,2)
for i in range(3):box(cyan,-9+9*i,1326,169,4,15,4,.35)

# Tattoo tracery on exposed arms. Draw closed petal loops and graphite vines
# directly on the contours, with two contrasting geometric bands.
def tattoos(profile,s,isUpper):
    def point(t,y,off=1.5):
        w,d,z,x=along(profile,y)
        return (x+s*(w+off)*cos(t),y,z+(d+off)*sin(t))
    def vine(points,color=ink,r=1.6):
        tube(color,[point(*p) for p in points],r,5)
    y=1382 if isUpper else 1058
    a= -.55 if s==1 else .4
    vine([(a+.52*sin(k*.56),y+52-k*8) for k in range(22)],r=1.85)
    for j in range(4):
        y0=y-26*j+7
        a0=a+.52*sin(((y+52-y0)/8)*.56)
        f=(-1)**j
        vine([(a0,y0),(a0+.26*f,y0-4),(a0+.48*f,y0-28),(a0+.18*f,y0-20),(a0,y0)],r=1.9)
    for count,amp,col in [(7,31,red),(5,17,ink)]:
        for j in range(count):
            t=2*pi*j/count
            pts=[]
            for k in range(9):
                f=pi*k/8
                rr=amp*sin(f)**.54
                pts.append((a+rr*cos(t+.66*cos(f))/46,y+rr*sin(t+.66*cos(f))))
            vine(pts,col,2.5)
    a=1.36 if s==1 else -1.6
    for k in range(3):
        vine([(a-.48,y+22-k*18),(a,y+1-k*18),(a+.48,y+22-k*18)],ink,2.4)
    for dy,r in [(-134,1.9),(-144,3.8)] if isUpper else [(-61,2.7),(-77,1.4)]:
        vine([(k*pi/16,y+dy) for k in range(33)],ink,r)

for s,suffix in ((1,'L'),(-1,'R')):
    x=s*184
    bone='sh'+suffix
    upper=[(1122,23,23,-6,x),(1135,32,34,-6,x),(1152,35,38,-5,x),
           (1185,37,40,-5,x),(1225,40,44,-3,x),(1270,48,51,-2,x),
           (1320,48,51,-4,x),(1362,49,53,-6,x),(1414,56,59,-1,x),
           (1447,54,60,1,x),(1470,41,49,1,x-s*5),(1483,23,32,1,x-s*10),
           (1486,8,11,2,x-s*12)]
    form(skin,upper,24)
    tattoos(upper,s,True)
    bone='el'+suffix
    fore=[(875,26,26,0,x),(925,28,31,0,x),(978,32,36,1,x),
          (1017,37,42,1,x),(1067,42,46,0,x),(1108,43,44,-5,x),
          (1145,35,36,-7,x),(1161,34,36,-8,x),(1184,18,15,-8,x)]
    form(skin,fore,24)
    tattoos(fore,s,False)
    # Segmented cybernetic cuffs.
    form(leather,[(880,32,35,0,x),(897,34,37,0,x),(939,36,39,0,x),(962,36,39,0,x)])
    for y in [891,948,956]:
        form(metal,[(y,37,40,0,x),(y+3,37,40,0,x)])
    box(dark,x+s*33,924,-5,16,53,47,4)
    box(panel,x+s*41,924,-5,7,43,41,2)
    for k in range(4):
        box(pink if s<0 else cyan,x+s*46,912+k*7,-4,3,4,24,.5)
    bone='hand'+suffix
    form(rubber,[(825,16,35,1,x),(837,25,46,2,x),(855,25,43,0,x),
                 (877,23,32,0,x),(894,20,28,0,x)])
    for k in range(4):
        z=-25+18*k
        height=812+abs(k-2)*4
        tube(panel,[(x,849,z),(x+s*9,822,z),(x+s*5,height,z+2),
                    (x-s*15,height-8,z+1),(x-s*29,height,z)],
             [10,10,9,8,6],8)
        box(dark,x+s*17,826,z,9,14,13,1)
    tube(leather,[(x,861,24),(x-s*15,840,41),(x-s*25,818,33)],[15,12,10],8)

bone='body'
form(leather,[(850,133,88,0),(875,167,110,-4),(905,188,121,-9),
      (949,190,125,-10),(989,180,120,-7),(1030,168,113,-3),
      (1056,151,98,-3),(1061,145,94,-2),(1064,136,89,-1)])
form(rubber,[(1010,178,120,-3),(1038,174,120,-3),(1064,167,116,-3)])
for i in range(14):
    a=2*pi*i/14
    tube(dark,[(178*sin(a),1012,120*cos(a)-3),(168*sin(a),1066,116*cos(a)-3)],5,6)
box(metal,0,1034,122,77,45,10,4)
box(rubber,0,1034,129,61,32,9,2)
for i in range(6):
    box(brass,i*8-20,1034,134,4,20,4,.5)
for s in [-1,1]:
    bone='body'
    circ(metal,155*s,996,75,25,3.5)
    box(panel,s*102,1035,-109,82,78,40,5)
    box(leather,s*102,1044,-126,84,46,20,3)
    box(metal,s*102,1029,-138,14,17,5,1)
    tube(panel,[(s*13,991,-124),(s*71,988,-125),(s*125,980,-102),(s*161,973,-77)],3)
    if s == -1:
        box(leather,0,1037,-136,78,47,23,4)
        box(dark,0,1037,-150,58,26,10,2)
    box(cyan,s*14,1037,-156,22,4,2,.5)
    # Soft-armored fitted trousers. Separate articulated knee and ankle pieces.
    x=92*s
    bone='hip'+('L' if s>0 else 'R')
    leg=[(437,36,38,3,x),(465,54,57,1,x),(485,62,66,-4,x),
         (514,61,66,-2,x),(537,65,69,-3,x),(558,65,68,-1,x),
         (617,72,82,3,x),(684,77,93,7,x),(750,87,101,7,x),
         (798,91,110,-1,x),(860,98,118,-8,x),(900,98,117,-10,x),
         (935,86,105,-6,x),(977,62,71,-5,x)]
    form(leather,leg,24)
    def strip(profile,t0,t1,lift,mat):
        loft(mat,[[(x+s*(w+lift)*cos(t),y,z+(d+lift)*sin(t)) for t in
                   [t0+(t1-t0)*k/6 for k in range(7)]] for y,w,d,z,x in profile],False)
    strip(leg[2:-2],-.6,.28,2,panel)
    strip(leg[3:-2],-.5,-.45,3,trim)
    for y in [673,800] if s==1 else [719]:
        w,d,z,x=along(leg,y)
        form(rubber,[(y-11,w+3,d+3,z,x),(y+13,w+7,d+8,z,x)])
        box(dark,x+s*w,y,0,16,23,39,2)
    if s==1:
        box(leather,x+s*80,740,-34,45,170,114,5)
        box(panel,x+s*105,770,-34,11,87,106,3)
        for i in range(3):
            box(pink,x+s*113,774,-45+i*13,3,43,6,.4)
    bone='knee'+('L' if s>0 else 'R')
    shin=[(98,35,39,0,x),(136,41,46,-10,x),(206,43,48,-12,x),
          (278,52,59,-14,x),(344,61,69,-15,x),(391,64,71,-11,x),
          (439,56,60,0,x),(480,60,65,-3,x),(501,51,58,-6,x),(524,28,37,2,x)]
    form(leather,shin,24)
    strip(shin[1:8],-.51,.25,3,panel)
    ell(panel,x,467,48,53,75,23,12,8)
    box(dark,x,479,70,69,58,14,5)
    for y in [457,467,477]:box(rubber,x,y,77,43,4,3,.7)
    # Layered leather boots with armored caps, tread, heel and ankle straps.
    form(rubber,[(1,55,133,55,x),(13,57,136,55,x),(32,55,132,55,x),(38,54,132,55,x)])
    form(leather,[(34,54,131,54,x),(54,55,127,54,x),(69,54,119,48,x),
                  (80,51,109,40,x),(95,49,84,23,x),(116,48,70,2,x),
                  (138,48,62,-5,x),(184,50,60,-8,x),(224,48,57,-12,x),(237,46,54,-12,x)])
    for y,z,d in [(101,23,86),(147,-8,65),(208,-10,63),(224,-9,63)]:
        form(panel,[(y,53,d,z,x),(y+12,53,d,z,x)])
        box(metal,x+s*52,y+6,z,8,13,26,2)
    for y in [61,74,87]:
        box(pink,x,y,-74,45,5,4,.6)
    for i in range(5):
        box(rubber,x,14,i*40-28,106,17,26,1)


# Bake split normals and rounded details. Each animated joint uses its local pivot.
graph = bpy.context.evaluated_depsgraph_get()
parts = {}
for ob, joint, material in objects:
    _, x, y, z = bones[joint]
    mesh = ob.evaluated_get(graph).data
    normals = mesh.corner_normals
    key = (joint, mats[material][2])
    lookup, verts, indices = parts.setdefault(key, ({}, bytearray(), bytearray()))
    for tri in mesh.loop_triangles:
        for corner in tri.loops:
            v = mesh.vertices[mesh.loops[corner].vertex_index].co
            n = normals[corner].vector
            coords = (v.x - x*.001, v.z - y*.001, -v.y - z*.001)
            data = struct.pack('<hhhbbbB', *(round(c*20000) for c in coords),
                               *(round(c*127) for c in (n.x, n.z, -n.y)), material)
            if data not in lookup:
                lookup[data] = len(lookup)
                verts.extend(data)
            indices.extend(struct.pack('<H', lookup[data]))
groups = [[joint, finish, len(lookup), base64.b64encode(verts + indices).decode()]
          for (joint,finish), (lookup,verts,indices) in parts.items()]
payload = dict(bones=bones, colors=[c for _,c,_ in mats.values()], groups=groups)
template = (root/'runner.js').read_text()
js = template.replace('/* RUNNER_GEOMETRY */ {}', json.dumps(payload, separators=(',',':')))
(root.parent/'runner.js').write_text('// Generated by art/runner.py. Edit art/ instead.\n'+js)
print('Runner:', sum(len(part[2])//6 for part in parts.values()), 'triangles')
if '--save' in sys.argv:
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            view = area.spaces.active
            view.overlay.show_overlays = False
            view.shading.color_type = 'MATERIAL'
            view.region_3d.view_distance = 2.5
            view.region_3d.view_location = (0,0,.94)
            view.region_3d.view_rotation = Vector((.24,1,-.1)).to_track_quat('-Z','Y')
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'Runner.blend'), compress=True)
