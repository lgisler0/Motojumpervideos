# ======================================================================  Szene: grosse Wiese (Schweizer Mittelland), Waldrand, Alpen fern, Bumerang
import numpy as np
w = bpy.data.worlds.new("welt"); sc.world = w; w.use_nodes = True
nt = w.node_tree; sky = nt.nodes.new("ShaderNodeTexSky"); sky.sky_type = "MULTIPLE_SCATTERING"
sky.sun_elevation = math.radians(30); sky.sun_rotation = math.radians(150); sky.air_density = 1.0; sky.aerosol_density = 1.3
sky.sun_disc = False
nt.links.new(sky.outputs[0], nt.nodes["Background"].inputs[0]); nt.nodes["Background"].inputs[1].default_value = .3
bpy.ops.object.light_add(type="SUN"); sonne = bpy.context.object; sonne.data.energy = 4.2; sonne.data.angle = math.radians(1.0)
sonne.rotation_euler = Euler((math.radians(90 - 30), 0, math.radians(150 + 90))); sonne.data.color = (1.0, .96, .9)

# Wiese mit sanften Huegeln aussen; in der Mitte flach
bpy.ops.mesh.primitive_grid_add(x_subdivisions=260, y_subdivisions=260, size=30000); boden = bpy.context.object; boden.name = "wiese"
boden.location = (120, 0, 0)
co_ = np.zeros(len(boden.data.vertices) * 3); boden.data.vertices.foreach_get("co", co_); co_ = co_.reshape(-1, 3)
rh = np.random.default_rng(11); z_ = np.zeros(len(co_))
for _ in range(80):
    hx, hy = rh.uniform(-14000, 14000, 2); hr = rh.uniform(500, 2500); hh = rh.uniform(20, 150)
    z_ += hh * np.exp(-((co_[:, 0] - hx) ** 2 + (co_[:, 1] - hy) ** 2) / (hr * hr))
z_ *= np.clip((np.hypot(co_[:, 0], co_[:, 1] * 1.4) - 420) / 900, 0, 1)
co_[:, 2] = z_; boden.data.vertices.foreach_set("co", co_.ravel()); boden.data.update()
for p_ in boden.data.polygons:
    p_.use_smooth = True
mg = bpy.data.materials.new("gras"); mg.use_nodes = True; n = mg.node_tree.nodes; l = mg.node_tree.links; b = n["Principled BSDF"]
tc = n.new("ShaderNodeTexCoord")
def rausch(skala, detail=6):
    t_ = n.new("ShaderNodeTexNoise"); t_.inputs["Scale"].default_value = skala; t_.inputs["Detail"].default_value = detail
    l.new(tc.outputs["Object"], t_.inputs["Vector"]); return t_
r1 = rausch(.004); r2 = rausch(.12); r3 = rausch(14.0, 8)
cr = n.new("ShaderNodeValToRGB"); el = cr.color_ramp.elements
el[0].position = .35; el[0].color = (*hexf("3f6a24"), 1); el[1].position = .7; el[1].color = (*hexf("7d9a3a"), 1)
mx = n.new("ShaderNodeMath"); mx.operation = "MULTIPLY_ADD"; mx.inputs[1].default_value = .5; l.new(r1.outputs["Fac"], mx.inputs[0]); l.new(r2.outputs["Fac"], mx.inputs[2])
sb = n.new("ShaderNodeMath"); sb.operation = "SUBTRACT"; sb.inputs[1].default_value = .25; l.new(mx.outputs[0], sb.inputs[0]); l.new(sb.outputs[0], cr.inputs[0])
l.new(cr.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .9
bu = n.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .5; bu.inputs["Distance"].default_value = .02; l.new(r3.outputs["Fac"], bu.inputs["Height"]); l.new(bu.outputs[0], b.inputs["Normal"])
lp = n.new("ShaderNodeLightPath"); dm = n.new("ShaderNodeMapRange"); l.new(lp.outputs["Ray Length"], dm.inputs[0])
dm.inputs[1].default_value = 400; dm.inputs[2].default_value = 12000; dm.inputs[3].default_value = 0; dm.inputs[4].default_value = .6
l.new(dm.outputs[0], b.inputs["Emission Strength"]); b.inputs["Emission Color"].default_value = (*hexf("b9c8da"), 1)
boden.data.materials.append(mg)
# Kreidelinien: Wurfkreis und Markierungen alle 50 m (Rasen gemaeht = hellere Streifen)
SL = Sammler(); KREIDE = mat("kreide", "f4f4f0", .9)
for k in range(40):
    a0 = 2 * P * k / 40; a1 = 2 * P * (k + 1) / 40
    SL.box((2 * P * 2.0 / 40 + .02, .06, .01), (2.0 * math.cos((a0 + a1) / 2), 2.0 * math.sin((a0 + a1) / 2), .006), KREIDE, rot=(0, 0, (a0 + a1) / 2 + P / 2))
for d in (50, 100, 150, 200, 250):
    for k in range(-6, 7):
        SL.box((.6, .08, .01), (d, k * 3.0, .006), KREIDE, rot=(0, 0, P / 2))
for o in SL.fertig("linien"):
    pass
# Waldraender (runde Baeume) und Alpen-Silhouette am Horizont
SB = Sammler(); rs = random.Random(21)
BAUM = [mat("baum%d" % i, f, .85) for i, f in enumerate(("234a1c", "2f5624", "1d3d17"))]; STAMM = mat("stamm", "4a3526", .9)
for _ in range(420):
    seite = rs.choice((-1, 1)); x = rs.uniform(-150, 520); y = seite * rs.uniform(150, 260)
    if rs.random() < .25:
        y = rs.uniform(-250, 250); x = rs.uniform(470, 600)
    h_ = rs.uniform(14, 26)
    SB.zyl(.35, h_ * .45, (x, y, h_ * .22), STAMM, v=8)
    for k in range(3):
        SB.kugel(h_ * rs.uniform(.16, .24), (x + rs.uniform(-1.5, 1.5), y + rs.uniform(-1.5, 1.5), h_ * (.55 + .14 * k)), rs.choice(BAUM), sub=2)
for o in SB.fertig("wald"):
    pass
bpy.ops.mesh.primitive_grid_add(x_subdivisions=400, y_subdivisions=30, size=1); alp = bpy.context.object; alp.name = "alpen"
co_ = np.zeros(len(alp.data.vertices) * 3); alp.data.vertices.foreach_get("co", co_); co_ = co_.reshape(-1, 3)
X = co_[:, 0] * 120000; Y = (co_[:, 1] + .5) * 6000
ra = np.random.default_rng(4); spitzen = ra.uniform(-60000, 60000, 60); hoehen = ra.uniform(1800, 3600, 60); breiten = ra.uniform(1500, 5000, 60)
Z = np.zeros(len(X))
for s_, h_, b_ in zip(spitzen, hoehen, breiten):
    Z = np.maximum(Z, h_ * np.clip(1 - np.abs(X - s_) / b_, 0, 1) ** 1.3)
Z *= np.sin(np.clip(Y / 6000, 0, 1) * P)
co_[:, 0] = X; co_[:, 1] = Y; co_[:, 2] = Z
alp.data.vertices.foreach_set("co", co_.ravel()); alp.data.update(); alp.location = (60000, 0, 0); alp.rotation_euler = (0, 0, P / 2)
ma_ = bpy.data.materials.new("alpen"); ma_.use_nodes = True; n = ma_.node_tree.nodes; l = ma_.node_tree.links; b = n["Principled BSDF"]
tc = n.new("ShaderNodeTexCoord"); sp = n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["Object"], sp.inputs[0])
cr = n.new("ShaderNodeValToRGB"); el = cr.color_ramp.elements; el[0].position = .5; el[0].color = (*hexf("6f7f98"), 1); el[1].position = .62; el[1].color = (*hexf("eef2f8"), 1)
dv = n.new("ShaderNodeMath"); dv.operation = "DIVIDE"; dv.inputs[1].default_value = 3600; l.new(sp.outputs["Z"], dv.inputs[0]); l.new(dv.outputs[0], cr.inputs[0])
l.new(cr.outputs[0], b.inputs["Base Color"]); l.new(cr.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = .35; b.inputs["Roughness"].default_value = .8
alp.data.materials.append(ma_)

# Bumerang: flaches, gebogenes Profil (Glasfaser, orange-gelb)
bm = bmesh.new(); pts = []
for k in range(25):
    u = -1 + 2 * k / 24
    a_ = u * 1.25
    pts.append(Vector((.16 * math.sin(a_), -.16 * math.cos(a_) + .1, 0)))
oben, unten = [], []
for i, p_ in enumerate(pts):
    u = abs(-1 + 2 * i / 24); br = .036 * (1 - .35 * u)
    tang = (pts[min(i + 1, 24)] - pts[max(i - 1, 0)]).normalized(); nrm = Vector((-tang.y, tang.x, 0))
    oben.append(bm.verts.new(p_ + nrm * br)); unten.append(bm.verts.new(p_ - nrm * br))
for i in range(24):
    bm.faces.new((oben[i], oben[i + 1], unten[i + 1], unten[i]))
me_b = bpy.data.meshes.new("bumerang"); bm.to_mesh(me_b); bm.free()
BUM = bpy.data.objects.new("bumerang", me_b); sc.collection.objects.link(BUM)
me_b.materials.append(mat("bumerang", "f29a1a", .25, Coat_Weight=1.0))
sl_ = BUM.modifiers.new("d", "SOLIDIFY"); sl_.thickness = .006
sub_ = BUM.modifiers.new("s", "SUBSURF"); sub_.levels = 1; sub_.render_levels = 2
BUM.rotation_mode = "QUATERNION"
print("ok szene")
