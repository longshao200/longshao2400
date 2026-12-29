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
colors = dict(paint=0x273543, bronze=0xc99054, glass=0x0c1b29, rim=0x8c9ab2, carbon=0x17181c,
              vent=0x05060b, tyre=0x101117, tail=0xff1305, heart=0xffc9a7,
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
        # Exclude the longitudinal symmetry plane from edge rounding to avoid
        # a vertical join across both bumpers when mirroring the half mesh.
        if not wheels and any(v.co.x == 0 for v in mesh.vertices):
            weights = mesh.attributes.new('bevel_weight_edge','FLOAT','EDGE')
            for edge in mesh.edges:
                if any(mesh.vertices[v].co.x > 0 for v in edge.vertices):
                    weights.data[edge.index].value = 1.0
            mod.limit_method = 'WEIGHT'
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

# Meridian coupe. Three distinct volumes, an undercut waist and flared arches.
# Values are longitudinal station, deck height, shoulder height, and half width.
stations = [
    (-2.296,.927,.865,.947),(-2.225,.942,.906,.984),(-2.012,.94,.924,1.01),
    (-1.75,.923,.936,1.022),(-1.415,.91,.943,1.028),(-1.08,.893,.932,1.018),
    (-.855,.874,.909,.998),(-.626,.849,.889,.972),(.595,.811,.84,.965),
    (.907,.803,.846,.98),(1.245,.795,.852,1.006),(1.57,.769,.849,1.008),
    (1.86,.736,.815,.998),(2.122,.696,.755,.97),(2.301,.656,.676,.932)]
def section(z):
    c,h,w = interpolate(z,stations)
    d = abs(abs(z)-1.43)
    lip = 1-min(1,max(0,(d-.452)/.23))
    return c,h,w,lip

zs = [t[0] for t in stations]
for axle in [-1.43,1.43]:
    for s in [-1,1]:
        zs.extend([axle+s*d for d in [0,.145,.244,.324,.372,.405,.428,.447,.47,.566]])
hull, lining = [], []
for z in sorted(set(zs)):
    c,h,w,k = section(z)
    d = abs(abs(z)-1.43)
    y = .165 if d>.436 else .36+sqrt(max(0,.425**2-d*d))
    f = w+.038*k
    hull.append([(0,c,z),(.23,c,z),(.55,c-.012,z),(.754,h-.024,z),
        (w-.154,h,z),(w-.061,h-.009,z),(w-.023,h-.023,z),
        (w,max(h-.061,y+.044),z),(f,max(h-.095,y+.026),z),
        (f-.003,max(h-.11,y+.02),z),(w-.025+.029*k,y+.245*(h-y),z),
        (w-.051+.048*k,y,z)])
    lining.append([hull[-1][-1],(.695,y,z),(.68,.16,z)])
skin('paint',hull)
skin('vent',lining)
skin('carbon', [[(0,.16,z),(.68,.16,z)] for z in [-2.296,2.301]])
for row in (hull[0],hull[-1]):
    make('vent',row+[(0,.16,row[0][-1])],[list(range(len(row)+1))])

# Riveted fender arch. A higher secondary flange stands proud of the fairing.
for axle in [-1.43,1.43]:
    rows=[]
    for j in range(23):
        a=pi*(j-1)/20
        z=axle+.428*cos(a)
        c,h,w,k = section(z)
        rows.append([(w+dx,.36+r*sin(a),axle+r*cos(a))
                     for dx,r in [(-.071,.4),(.03,.404),(.042,.424),(.041,.437),(-.006,.453)]])
    skin('carbon',rows)
    skin('rim', [[row[2],row[3]] for row in rows])

# Curved panoramic canopy. Roof rails follow the A/C pillars into the beltline.
greenhouse = [ # z, w, roof, belt, half-width of roof skin
    (-1.72,.757,.917,.864,.735),(-1.59,.81,.968,.872,.706),
    (-1.43,.825,1.069,.88,.687),(-1.21,.838,1.196,.869,.664),
    (-1.01,.84,1.299,.859,.642),(-.89,.846,1.328,.851,.64),
    (-.54,.855,1.34,.835,.651),(-.168,.86,1.337,.817,.658),
    (.128,.86,1.305,.809,.673),(.24,.865,1.263,.806,.69),
    (.577,.883,1.06,.79,.736),(.964,.873,.806,.772,.787)]
canopy=[]
for z,w,h,y,u in greenhouse:
    canopy.append([(0,h,z),(.4,h-.009,z),(u-.034,h-.027,z),
        (u,h-.039,z),(u+.039,h-.065,z),(w-.029,(h-y)*.212+y,z),
        (w,y+.015,z),(w-.014,y-.049,z)])
def overlay(mat, rows, offset):
    skin(mat,[[(x+offset if x>.46 else x,y+offset,z) for x,y,z in row] for row in rows])
skin('glass', canopy)
overlay('paint',[r[:4] for r in canopy[4:9]],.008)
overlay('paint',[r[2:5] for r in canopy[1:]],.011)
overlay('carbon',[r[5:7] for r in canopy[2:]],.007)
overlay('carbon',[r[3:] for r in canopy[5:7]],.008)
overlay('paint',[r[2:] for r in canopy[:6]],.017)
# Tapered black A pillar seals.
overlay('carbon',[[(x,y,z) for x,y,z in (row[3],row[4])] for row in canopy[8:]],.016)
for idx in (4,8):
    r = canopy[idx]
    blade('carbon',[(x,y+.011,z) for x,y,z in r[:4]],.014,.032,.003)
# Louvered rear glass reveals smoked glazing between the blades.
for i in range(6):
    z = -1.52+i*.086
    w,h,y,u=interpolate(z,greenhouse)
    blade('carbon',[(0,h+.024,z),(u-.066,h-.001,z)],.024,.049,.004)
    blade('paint',[(0,h+.037,z+.009),(u-.069,h+.015,z+.009)],.009,.026)
blade('tail',[(0,1.285,-1.121),(.215,1.284,-1.123)],.015,.014)
blade('paint',[(0,1.311,.105),(.372,1.304,.105),(.665,1.278,.105)],.035,.041,.007)

# Lower doors and flanks. Separate rubber weather seal, flush handle, mirrors.
def trim(mat, table, r, depth, bevel=0):
    rows=[]
    for x,y,z in table:
        rows.append([(x+dx,y+dy,z) for dx,dy in
                     [(0,r/2),(depth,r/2),(depth,-r/2),(0,-r/2)]])
    skin(mat,rows,False,True,bevel)
trim('carbon',[(.933,.216,-1.013),(1.015,.199,-.839),(.98,.18,.614),(.993,.22,.988)], .121,.044,.01)
trim('rim',[(1.006,.188,-.884),(1.025,.159,-.83),(.99,.143,.683),(1.005,.167,.953)], .012,.036)
trim('vent',[(.985,.648,-.896),(.961,.645,-.636),(.955,.692,.62),(.991,.74,.916)],.013,.011)
trim('carbon',[(.947,.672,-.613),(.947,.676,-.418)],.042,.025,.006)
trim('rim',[(.97,.678,-.596),(.969,.682,-.439)],.006,.003)
# Lower flank carries an enamel coach line and three alloy appliques.
trim('bronze',[(1.012,.296,-.935),(.944,.274,-.609),(.935,.266,.61),(.977,.293,.907)],.012,.017)
for i in range(3):
    z=-.796+i*.055
    rows=[]
    for y,w,t in [(.298,.969-.007*i,0),(.373,.97-.007*i,.044)]:
        rows.append([(w+dx,y,z+t+dz) for dx,dz in [(-.023,0),(.008,0),(.008,.029),(-.023,.029)]])
    skin('bronze',rows,False,True,.002)
for z in (-.734,.723):
    # Follow the curved door skin with a small rubber reveal.
    _,h,w,k = section(z)
    blade('vent',[(w-.044+.051*k,.218,z),
                  (w-.023+.036*k,.352,z),
                  (w+.037*k,.757,z+.026),
                  (w+.038*k,h-.094,z+.028)],.012,.011)
trim('heat',[(1.047,.56,-1.985),(1.038,.562,-1.913)],.026,.009)
trim('heat',[(1.031,.531,1.923),(1.011,.514,2.041)],.023,.015)
blade('carbon',[(.818,.866,.568),(1.012,.956,.484)],.043,.066,.01)
blade('paint',[(.944,.968,.484,.67),(1.091,.979,.494),(1.15,.98,.502,.27)],.091,.156,.013)
blade('rim',[(.953,.966,.404,.68),(1.078,.976,.41),(1.119,.98,.416,.48)],.068,.018,.006)
blade('glass',[(.962,.963,.391,.72),(1.078,.973,.399),(1.114,.979,.403,.53)],.058,.009,.004)
# Body-colour rear-quarter intakes backed by dark mesh.
for i in range(3):
    z=-1.054+.062*i
    blade('vent',[(1.029-.015*i,.704,z),(1.006-.01*i,.422,z+.058)],.06,.038,.004)
    blade('rim',[(1.04-.015*i,.715,z+.005),(1.017-.01*i,.444,z+.063)],.009,.007)

# Kamm tail, wide horizontal spoiler, chipped steps in the rear bumper.
blade('paint',[(0,.925,-2.297),(.781,.921,-2.269),(.948,.87,-2.217,.7)],.085,.154,.014)
blade('carbon',[(0,.968,-2.285),(.809,.96,-2.269),(.949,.899,-2.198,.75)],.039,.191,.007)
blade('paint',[(0,.994,-2.342),(.798,.986,-2.33),(.955,.921,-2.247,.64)],.025,.084,.004)
blade('rim',[(0,.986,-2.386),(.795,.98,-2.374),(.952,.916,-2.291,.5)],.009,.009)
blade('carbon',[(0,.674,-2.303),(.86,.677,-2.302),(.98,.65,-2.228,.89)],.412,.07,.017)
blade('vent',[(0,.718,-2.337),(.885,.715,-2.338),(.979,.684,-2.24,.84)],.231,.028,.008)
for i in range(6):
    blade('carbon',[(0,.635+i*.034,-2.36),(.509,.635+i*.034,-2.356)],.015,.017)
blade('paint',[(0,.86,-2.332),(.898,.86,-2.31),(.992,.798,-2.181)],.049,.064,.009)
# Prism-array LED clusters. Red enclosure, individual light guides and hot cores.
blade('tail',[(.509,.709,-2.353,.85),(.92,.718,-2.351),(1.001,.706,-2.216,.66)],.177,.052,.01)
blade('vent',[(.517,.708,-2.383,.96),(.813,.714,-2.383)],.178,.019,.004)
for j in range(5):
    x=.535+.061*j
    def guide(mat,z,h,w):
        # skewed trapezoids, the outer bar nearly solid
        rows=[]
        for side in (-1,1):
            yy=.706+.0016*j+side*h*.5
            center=x+.015*side
            rows.append([(center+dx,yy,z+t) for dx,t in
                         [(-w,.032),(w,.032),(w,0),(-w,0)]])
        skin(mat,rows,False,True,.002)
    guide('tail',-2.395,.155,.0235)
    guide('heart',-2.4,.118,.0115 if j<4 else .018)
blade('heart',[(.828,.715,-2.383,.95),(.918,.724,-2.379),(.99,.704,-2.258,.51)],.128,.021,.009)
for j in range(3):
    blade('tail',[(.83,.67+j*.036,-2.397),(.934,.68+j*.036,-2.374)],.006,.005)
# Reverse lamps, stamp and brushed horizontal ribs.
blade('rim',[(.54,.591,-2.352),(.818,.599,-2.352)],.024,.024,.002)
blade('paint',[(0,.722,-2.367),(.069,.722,-2.366)],.126,.036,.008)
blade('rim',[(0,.682,-2.39),(.049,.748,-2.39)],.021,.011)
blade('rim',[(0,.725,-2.39),(.026,.761,-2.39)],.012,.009)
blade('paint',[(0,.539,-2.335),(.817,.543,-2.336),(.959,.55,-2.29),(1.005,.583,-2.13)],.093,.106,.014)
blade('rim',[(0,.552,-2.393),(.824,.552,-2.394),(.966,.566,-2.338)],.009,.012)
blade('carbon',[(0,.389,-2.286),(.817,.396,-2.282),(.947,.402,-2.254),(.966,.37,-2.109)],.219,.161,.022)
blade('paint',[(.218,.459,-2.354),(.71,.459,-2.36),(.898,.463,-2.327),(.993,.49,-2.153)],.069,.103,.013)
blade('bronze',[(.215,.453,-2.413),(.725,.453,-2.413),(.893,.457,-2.38)],.017,.014)
blade('vent',[(0,.386,-2.391),(.237,.386,-2.39)],.174,.063,.012)
for x in [.041,.105,.169]:
    blade('tail',[(x-.024,.393,-2.427),(x+.024,.393,-2.427)],.087,.022,.005)
    blade('heart',[(x-.016,.393,-2.441),(x+.016,.393,-2.441)],.055,.012,.002)
# Recessed undertray, quad machined exhaust tips, aero fins, tie downs.
blade('carbon',[(0,.209,-2.285),(.38,.218,-2.284),(.46,.212,-2.219),(.926,.225,-2.169)],.102,.31,.016)
blade('rim',[(0,.173,-2.439),(.376,.178,-2.44),(.472,.181,-2.369)],.016,.021)
for x in (.112,.225,.347):
    blade('carbon',[(x-.011,.164,-2.184),(x+.011,.164,-2.184)],.106,.538,.005)
blade('paint',[(.805,.306,-2.316),(.937,.324,-2.28),(.991,.368,-2.061,.63)],.175,.166,.019)
blade('carbon',[(.829,.173,-2.316),(.948,.204,-2.25),(.977,.256,-2.016)],.092,.215,.009)
for x in [.407,.845]:
    blade('bronze',[(x-.02,.281,-2.382),(x+.02,.281,-2.382)],.166,.055,.009)
    for y in [.321,.247]:
        blade('vent',[(x-.012,y,-2.415),(x+.012,y,-2.415)],.022,.017,.004)
def exhaust(mat, x,z,r,depth,width):
    rows=[]
    for j in range(17):
        a=j*pi/8
        rows.append([(x+(r+dr)*cos(a),.265+(r+dr)*sin(a),z+dz)
                     for dr,dz in [(width,depth),(width,0),(0,-.001),(0,depth)]])
    skin(mat,rows,True,True)
for x in [.56,.743]:
    exhaust('carbon',x,-2.4,.076,.2,.014)
    exhaust('rim',x,-2.433,.071,.051,.013)
    exhaust('vent',x,-2.425,.004,.026,.068)
    exhaust('heat',x,-2.427,.059,.007,.005)
    exhaust('boost',x,-2.434,.011,.009,.049)

# Recessed headlights, split intakes, splitter and extractor slots.
blade('paint',[(0,.646,2.295),(.824,.648,2.292),(.948,.663,2.207)],.062,.113,.012)
blade('carbon',[(0,.549,2.306),(.86,.571,2.301),(.952,.567,2.2)],.162,.061,.009)
for i in range(4):
    blade('vent',[(0,.505+i*.031,2.341),(.542,.514+i*.031,2.342)],.016,.017)
for x in [.615,.748,.881]:
    blade('rim',[(x-.059,.58,2.334),(x+.051,.58,2.334)],.093,.042,.011)
    blade('ice',[(x-.03,.582,2.359),(x+.029,.582,2.36)],.044,.021,.008)
blade('ice',[(.512,.637,2.361),(.916,.639,2.358),(.952,.634,2.247)],.019,.023,.004)
blade('paint',[(0,.442,2.323),(.819,.469,2.315),(.969,.446,2.2)],.08,.113,.012)
blade('vent',[(0,.3,2.304),(.766,.312,2.305),(.963,.325,2.16)],.21,.065)
blade('carbon',[(0,.163,2.288),(.686,.168,2.273),(.965,.16,2.176)],.071,.296,.012)
blade('bronze',[(.27,.137,2.438),(.701,.14,2.417),(.958,.153,2.33,.4)],.012,.018)
blade('paint',[(.512,.317,2.344),(.61,.355,2.346,.45)],.262,.113,.015)
blade('paint',[(.892,.328,2.268),(.959,.334,2.199)],.238,.181,.014)
for i in range(3):
    blade('carbon',[(0,.236+i*.061,2.353),(.489,.236+i*.061,2.353)],.028,.044)
    blade('rim',[(.643,.264+i*.05,2.352),(.83,.277+i*.05,2.351)],.009,.036)
for j in range(6):
    z=1.391+.081*j
    c,h,w,_=section(z)
    blade('vent',[(.29,c+.007,z),(.561,c-.001,z-.066)],.027,.054,.004)
    blade('carbon',[(.285,c+.026,z+.03),(.566,c+.017,z-.036)],.015,.032,.004)

# Deep-dish rotor and five directional aero blades on each wheel.
wheels=True
def lathe(mat,section,n=40):
    rows=[]
    for i in range(n+1):
        a = 2*pi*i/n
        rows.append([(x,r*cos(a),r*sin(a)) for x,r in section])
    skin(mat, rows)
lathe('tyre',[(-.147,.001),(-.143,.309),(-.139,.335),(-.106,.356),
              (-.076,.36),(-.072,.354),(-.063,.36),(-.006,.36),(0,.354),
              (.006,.36),(.063,.36),(.072,.354),(.076,.36),(.106,.356),
              (.135,.339),(.151,.315),(.154,.292),(.152,.269)])
lathe('rim',[(.081,.248),(.143,.25),(.151,.259),(.151,.269),(.137,.274)])
lathe('carbon',[(.042,.001),(.057,.248),(.113,.251),(.11,.002)])
lathe('rim',[(.103,.183),(.115,.187),(.115,.201),(.107,.211)])
lathe('bronze',[(.148,.221),(.152,.221),(.152,.226),(.145,.227)])
lathe('carbon',[(.109,.065),(.156,.067),(.16,.055),(.16,.001)],24)
lathe('bronze',[(.152,.04),(.164,.04),(.164,.031),(.152,.031)],20)
for i in range(5):
    a=i*2*pi/5
    for mat,depth,width in [('carbon',.151,.063),('rim',.155,.017)]:
        rows=[]
        for r,w,t in [(.051,.027,0),(.168,width,.133),(.252,width*.56,.39)]:
            rows.append([(x,r*cos(a+t)-d*sin(a+t),r*sin(a+t)+d*cos(a+t))
                         for x,d in [(depth-.034,-w),(depth,-w),(depth,w),(depth-.034,w)]])
        skin(mat,rows,False,True)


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
                    piece.location=(s*(.866 if t > 0 else .90),-t*1.43,.36)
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
