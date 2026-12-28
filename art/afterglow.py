"""Rebuild the Afterglow coupe with Blender 4.3 in background mode.

blender -b --factory-startup -P art/afterglow.py [-- --save]
Dimensions are in metres, in the game's X-right Y-up Z-forward coordinates.
"""
import bpy
import bmesh
import sys
import json
import base64
import struct
from pathlib import Path
from math import sin, cos, pi, sqrt
from mathutils import Vector

root = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
colors = dict(paint=0x222936, glass=0x0c1b29, rim=0x8c9ab2, carbon=0x17181c,
              vent=0x05060b, tyre=0x101117, tail=0xff005e, heart=0xff85ae,
              ice=0xbeedff, heat=0xff8024, boost=0x51f6ff)
mats = {}
for name, color in colors.items():
    mat = mats[name] = bpy.data.materials.new(name)
    mat.diffuse_color = [((color >> i & 255)/255)**2.2 for i in (16, 8, 0)] + [1]
    mat.roughness = .16 if name in ('paint', 'glass') else .4
    mat.metallic = .64 if name in ('paint', 'rim') else .2
    mat.use_nodes = True
    bs = mat.node_tree.nodes.get("Principled BSDF")
    bs.inputs['Base Color'].default_value = mat.diffuse_color
    bs.inputs['Metallic'].default_value = mat.metallic
    bs.inputs['Roughness'].default_value = mat.roughness
    if name in ('tail', 'heart', 'ice', 'heat', 'boost'):
        bs.inputs['Emission Color'].default_value = mat.diffuse_color
        bs.inputs['Emission Strength'].default_value = 3

wheels = False
objects = []
def make(mat, points, faces, smooth=False, bevel=0, closed=False):
    mesh = bpy.data.meshes.new(mat)
    mesh.from_pydata([(x, -z, y) for x,y,z in points], [], faces)
    if closed:
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
    for f in mesh.polygons:
        f.use_smooth = smooth
    obj = bpy.data.objects.new(mat, mesh)
    obj['wheel'] = wheels
    objects.append(obj)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mats[mat])
    if bevel:
        mod = obj.modifiers.new('Edge rolls', 'BEVEL')
        mod.width = bevel
        mod.segments = 2
        mod.harden_normals = True
        mod.limit_method = 'ANGLE'
    return obj

def skin(mat, rows, smooth=True, cap=False, bevel=0):
    n = len(rows[0])
    faces = []
    for j in range(len(rows)-1):
        for i in range(n if cap else n-1):
            a,b = j*n+i, j*n+(i+1)%n
            faces.append((a,a+n,b+n,b))
    if cap:
        faces += [list(range(n)), list(reversed(range(n*(len(rows)-1),n*len(rows))))]
    return make(mat, sum(rows, []), faces, smooth, bevel, cap)

def blade(mat, path, thick, deep, bevel=0):
    rows = []
    for x,y,z,*k in path:
        h = .5 * thick * (k[0] if k else 1)
        rows.append([(x,y+h,z-deep/2), (x,y+h,z+deep/2),
                     (x,y-h,z+deep/2), (x,y-h,z-deep/2)])
    skin(mat, rows, False, True, bevel)

def interpolate(z, table):
    for a,b in zip(table, table[1:]):
        if z <= b[0]:
            return [x+(y-x)*(z-a[0])/(b[0]-a[0]) for x,y in zip(a[1:], b[1:])]
    return table[-1][1:]

# Centre spine, outside shoulder, body width. Leave the wheels exposed underneath.
stations = [(-2.29,.808,.858,.918),(-2.12,.86,.953,1.006),
            (-1.75,.904,.988,1.065),(-1.43,.92,.994,1.075),
            (-1.16,.89,.955,1.06),(-.78,.827,.871,1.009),
            (-.42,.792,.802,.976),(.41,.743,.764,.968),
            (.98,.705,.824,.997),(1.4,.663,.867,1.024),
            (1.65,.613,.83,1.02),(1.94,.565,.719,.995),
            (2.16,.504,.584,.959),(2.317,.457,.479,.87)]
zs = [s[0] for s in stations]
for centre in [-1.43,1.43]:
    zs.extend([centre + s*d for s in [-1,1] for d in (.421,.408,.386,.357,.31,.25,.18,.09)])
zs = sorted(set(zs))
hood, lining = [], []
for z in zs:
    c, h, w = interpolate(z,stations)
    d = abs(abs(z)-1.43)
    y = .16 if d > .412 else .364 + sqrt(max(0,.41**2-d**2))
    a = min(1, max(0, (.58-d)*6))
    hood.append([(0,c,z),(.27*w,c,z),(.53*w,c-.021,z),
                 (.636*w,c+.015,z),(.73*w,c+.73*(h-c),z),
                 (.818*w,h,z),(.901*w,h-.012,z),(.963*w,max(y+.062,h-.047),z),
                 (.994*w,max(y+.041,h-.138),z),(w,max(y+.034,h-.21),z),
                 (w-.004,max(y+.028,h-.242),z),(w-.055*(1-a),y+.18*(h-y),z),
                 (w-.05*(1-a),y,z)])
    lining.append([hood[-1][-1],(.703,min(y,c-.04),z),(.692,.16,z)])
skin('paint', hood)
skin('vent', lining, False)
skin('carbon', [[(0,.16,-2.29),(.692,.16,-2.29)],[(0,.16,2.317),(.692,.16,2.317)]])
for z,row in [(-2.29,hood[0]),(2.317,hood[-1])]:
    make('vent', row+[(0,.16,z)], [list(range(len(row)+1))])

# Canopy and swept buttress.
roof = [(-1.59,.399,.888,.847),(-1.24,.563,.99,.863),(-.84,.66,1.122,.851),
        (-.55,.715,1.194,.805),(-.27,.77,1.222,.771),(.06,.8,1.202,.754),
        (.266,.82,1.144,.751),(.65,.82,.989,.721),(.977,.79,.827,.70),(1.28,.69,.651,.591)]
canopy = []
for z,w,h,y in roof:
    canopy.append([(0,h,z),(.47*w,h,z),(.73*w,h-.037,z),
        (.794*w,h-.061,z),(.885*w,y+.51*(h-y),z),(.985*w,y+.09*(h-y),z),
        (w,y,z),(.89*w,y-.09,z)])
skin('glass', canopy)
skin('paint', [[(x,y+.008,z) for x,y,z in row[:4]] for row in canopy[2:7]])
skin('paint', [[(x+.009,y+.009,z) for x,y,z in row[2:]] for row in canopy[5:7]])
skin('carbon', [[(x+.007,y+.007,z) for x,y,z in row[2:4]] for row in canopy[6:10]])
skin('paint', [[(x+.012,y+.01,z) for x,y,z in row[2:]] for row in canopy[2:4]])
skin('paint', [[(x,y,z) for x,y in pts] for z,pts in [
    (-2.16,[(.378,.838),(.476,.886),(.574,.916),(.678,.899),(.713,.867)]),
    (-1.83,[(.299,.886),(.409,.963),(.488,.987),(.591,.972),(.682,.893)]),
    (-1.31,[(.283,.921),(.36,1.057),(.461,1.071),(.55,1.035),(.68,.875)]),
    (-.88,[(.306,1.066),(.379,1.135),(.48,1.146),(.577,1.078),(.695,.859)]),
    (-.59,[(.327,1.141),(.414,1.18),(.51,1.166),(.614,1.034),(.737,.798)]),
    (-.424,[(.35,1.177),(.443,1.185),(.558,1.156),(.685,.951),(.745,.791)])]])
# Louvered engine cover, glowing copper fins.
for i in range(8):
    z=-2.01+i*.137
    y=.9+.014*i+.00195*i*i
    x=.345-.006*i
    blade('vent',[(0,y,z),(x,y-.013,z+.045)],.054,.117,.007)
    blade('carbon',[(0,y+.03,z-.026),(x,y+.018,z+.021)],.024,.077,.006)
    blade('heat',[(x*.59,y+.011,z-.061),(x*.96,y,z-.018)],.009,.012)
# Side scoops, skirt and wing mirrors
skin('carbon', [[(.80,.242,z),(w,.229,z),(w+.01,.137,z),(.81,.122,z)]
                for z,w in [(-1.01,1.021),(-.73,1.034),(.21,.984),(.983,1.003)]],False,True,.012)
skin('vent', [[(w,y,z),(w-.032,.295,z)] for w,y,z in
              [(1.037,.72,-.97),(1.046,.734,-.89),(1.006,.63,-.721),(.984,.321,.58)]])
skin('paint', [[(w,y,z),(w+.032,y-.07,z),(w-.011,y-.15,z)] for w,y,z in
              [(1.036,.802,-.947),(1.015,.727,-.89),(.979,.362,-.607),(.952,.248,-.205)]])
blade('carbon',[(.73,.815,.525),(1.073,.921,.48)],.03,.06,.009)
blade('paint',[(.972,.923,.5,.6),(1.09,.951,.499),(1.167,.988,.512,.26)],.093,.139,.013)
blade('glass',[(.98,.92,.428),(1.081,.948,.427),(1.143,.98,.441,.33)],.067,.013,.004)

# Rear pressure lip and full width grille
blade('paint',[(0,.835,-2.31),(.342,.849,-2.32),(.67,.887,-2.296),(.907,.93,-2.244,.48)],.064,.169,.013)
blade('rim',[(0,.838,-2.399),(.342,.853,-2.408),(.668,.89,-2.384),(.905,.93,-2.332,.5)],.01,.009)
blade('carbon',[(0,.779,-2.307),(.46,.79,-2.323),(.897,.838,-2.262)],.053,.126,.009)
for i in range(5):
    blade('carbon',[(.146,.574+.037*i,-2.304),(.78,.599+.037*i,-2.305)],.012,.013)
# Layered tapered blades with razor bright centres.
for path in [[(.134,.645,-2.346,.09),(.315,.67,-2.348,.83),(.744,.735,-2.344,1),(.828,.749,-2.341,.16)],
             [(.771,.717,-2.339,.45),(.854,.77,-2.34,1),(.93,.842,-2.314,.12)],
             [(.776,.709,-2.339,.35),(.845,.637,-2.348,.87),(.922,.59,-2.333,.07)],
             [(.0,.538,-2.36,.5),(.086,.631,-2.363,1),(.099,.659,-2.362,.25)]]:
    blade('tail',path,.036,.024)
    blade('heart',[(x,y+.003,z-.013,k) for x,y,z,k in path],.011,.004)
blade('rim',[(0,.675,-2.352),(.063,.676,-2.35,.33)],.017,.02)
blade('paint',[(.516,.315,-2.293,.17),(.82,.41,-2.315),(.929,.437,-2.274,1.38),(.986,.548,-2.1,.96)],.235,.188,.017)
blade('paint',[(.889,.424,-2.308),(.943,.506,-2.288),(.991,.681,-2.154,.72)],.178,.126,.015)
skin('paint', [[(x,y,z) for x,y in pts] for z,pts in [
    (-2.385,[(.843,.575),(.886,.557),(.903,.486),(.894,.393),(.822,.324)]),
    (-2.325,[(.855,.598),(.915,.607),(.955,.517),(.943,.359),(.874,.282)]),
    (-2.203,[(.913,.768),(.955,.747),(.997,.567),(.966,.352),(.91,.213)]),
    (-2.095,[(.95,.849),(.984,.8),(1.015,.594),(.998,.378),(.94,.241)]),
    (-1.942,[(.962,.82),(.998,.753),(1.018,.63),(1.013,.477),(.937,.218)])]])
blade('carbon',[(.695,.255,-2.313,.2),(.839,.274,-2.295),(.971,.298,-2.212)],.094,.22,.008)
blade('carbon',[(.704,.241,-2.266),(.896,.235,-2.255),(.961,.204,-2.101)],.119,.204,.013)
# Angled air exits, diffuser ribs and exhaust ring.
blade('carbon',[(0,.24,-2.29),(.39,.225,-2.299),(.742,.197,-2.265),(.955,.154,-2.216,.42)],.104,.281,.016)
blade('rim',[(0,.243,-2.437),(.39,.227,-2.446),(.738,.199,-2.412),(.944,.154,-2.363,.23)],.022,.017)
for x in (.106,.344,.609,.729):
    blade('carbon',[(x-.015,.177,-2.302),(x+.015,.177,-2.302)],.156,.41,.005)
for i in range(4):
    blade('carbon',[(.49,.352+i*.049,-2.364,.65),(.804,.464+i*.031,-2.346)],.015,.054)

def ring(mat, cx,cy, z, rx,ry, width, depth=.088):
    rows=[]
    for i in range(9):
        a=2*pi*(i+.5)/8
        rows.append([(cx+(rx+u)*cos(a),cy+(ry+u)*sin(a),z+t)
                     for u,t in [(width,depth),(width,0),(0,-.004),(0,depth)]])
    skin(mat,rows,False,True)
ring('rim',.318,.443,-2.399,.139,.087,.014)
ring('carbon',.318,.443,-2.408,.11,.064,.028)
ring('heat',.318,.443,-2.387,.097,.049,.01,.008)
ring('boost',.318,.443,-2.417,.103,.054,.009,.008)
# Nose, air channels and luminous blades
blade('paint',[(0,.406,2.313),(.41,.422,2.304),(.82,.469,2.248)],.11,.108,.014)
blade('carbon',[(0,.143,2.331),(.57,.159,2.317),(.939,.137,2.15)],.068,.168,.009)
blade('paint',[(.258,.307,2.319),(.493,.248,2.3),(.926,.295,2.183)],.112,.178,.012)
blade('ice',[(.428,.452,2.371,.1),(.773,.491,2.35),(.924,.548,2.19,.23)],.033,.036)
blade('ice',[(.582,.414,2.376,.24),(.779,.464,2.353)],.019,.022)
# Vents follow the curvature of the hood. Raised centre lip and nose fins.
def slot(x,z,offset):
    c,h,w = interpolate(z,stations)
    return (x, c+interpolate(x/w, [(0,0),(.27,0),(.53,-.021),(.636,.015)])[0]+offset, z)
skin('vent',[[slot(x,z,.009) for x in (a,b)] for a,b,z in [
    (.271,.467,1.225),(.304,.5,1.349),(.382,.501,1.631),(.438,.478,1.77)]])
for j in range(4):
    z=1.27+.082*j
    blade('carbon',[slot(.3+.024*j,z,.012),slot(.473,z-.02,.012)],.012,.042,.002)
blade('carbon',[(.404,.202,2.359),(.626,.245,2.353),(.87,.33,2.298)],.077,.153,.009)
blade('paint',[(.753,.345,2.287),(.889,.407,2.285),(.96,.497,2.14,.54)],.168,.107,.014)
for i in range(3):
    blade('carbon',[(0,.234+i*.046,2.349),(.273+i*.08,.233+i*.046,2.341)],.012,.023)
# Paired angular chevrons on the rear quarter panels.
for z in (-1.785,-1.71):
    skin('tail', [[(x,y,z+offset),(x,y,z+offset+.043)] for x,y,offset in
                  [(.768,.977,.03),(.832,.995,-.017),(.904,.995,.03)]])
blade('tail',[(.982,.204,-.956),(1.026,.219,-.921),(1.042,.219,-.76,.2)],.019,.027)


# Machined alloy rims and split, swept spokes. One wheel is instanced four times.
wheels = True
def lathe(mat, section, n=32):
    rows = []
    for i in range(n+1):
        a = 2*pi*i/n
        rows.append([(x,r*cos(a),r*sin(a)) for x,r in section])
    skin(mat, rows)
lathe('tyre',[(-.143,.001),(-.143,.327),(-.126,.356),(-.096,.367),
              (.09,.367),(.123,.359),(.147,.332),(.152,.281),(.142,.265)])
lathe('rim',[(.096,.256),(.149,.257),(.154,.267),(.151,.278),(.111,.281)])
lathe('carbon',[(.047,.002),(.061,.248),(.11,.236),(.11,.01)])
lathe('rim',[(.114,.001),(.114,.198),(.081,.198)])
lathe('carbon',[(.099,.067),(.146,.065),(.157,.05),(.157,0)],16)
lathe('tail',[(.149,.045),(.159,.044),(.159,.032),(.149,.032)],16)
for i in range(6):
    a=i*pi/3
    for sign in (-1,1):
        rows=[]
        for r,w,t in [(.044,.019,0),(.149,.016,.16),(.262,.012,.23+sign*.206)]:
            rows.append([(x,r*cos(a+t)-d*sin(a+t),r*sin(a+t)+d*cos(a+t))
                         for x,d in [(.122,-w),(.154,-w),(.157,w),(.117,w)]])
        skin('rim',rows,False,True)

# Bake Blender bevels and split normals. Each part is indexed and deduplicated
# after quantization. Right side only, mirrored by the runtime.
depsgraph = bpy.context.evaluated_depsgraph_get()
parts = {}
for obj in objects:
    part = ('w.' if obj['wheel'] else '') + obj.data.materials[0].name
    lookup,coords,indices = parts.setdefault(part, ({},bytearray(),bytearray()))
    mesh = obj.evaluated_get(depsgraph).data
    normals = mesh.corner_normals
    for tri in mesh.loop_triangles:
        for l in tri.loops:
            v = mesh.vertices[mesh.loops[l].vertex_index].co
            n = normals[l].vector
            vertex = struct.pack('<hhhbbb',*(round(x*10000) for x in (v.x,v.z,-v.y)),
                                 *(round(x*127) for x in (n.x,n.z,-n.y)))
            if vertex not in lookup:
                lookup[vertex]=len(lookup)
                coords.extend(vertex)
            indices.extend(struct.pack('<H',lookup[vertex]))
data = {name:[len(lookup),base64.b64encode(verts+indices).decode()]
        for name,(lookup,verts,indices) in parts.items()}
print('Afterglow:',sum(len(x[2])//6 for x in parts.values()), 'source triangles')
js = (root/'runtime.js').read_text().replace('/* BLENDER_MESHES */ {}', json.dumps(data, separators=(',',':')))
(root.parent/'car.js').write_text('// Generated by art/afterglow.py. Edit art/ instead.\n'+js)
if '--save' in sys.argv:
    for obj in objects:
        if obj['wheel']:
            for s in [-1,1]:
                for t in [-1,1]:
                    piece=obj.copy()
                    piece.scale.x=s
                    piece.location=(s*(.852 if t > 0 else .907),-t*1.43,.367)
                    bpy.context.collection.objects.link(piece)
            bpy.data.objects.remove(obj,do_unlink=True)
        else:
            obj.modifiers.new('Symmetry','MIRROR')
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            view = area.spaces.active
            view.overlay.show_overlays = False
            view.shading.color_type = 'MATERIAL'
            view.region_3d.view_distance = 6.8
            view.region_3d.view_location = (0,0,.63)
            view.region_3d.view_rotation = Vector((-2.7,-5.6,-1.96)).to_track_quat('-Z','Y')
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'Afterglow.blend'), compress=True)
