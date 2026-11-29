# ======================================================================  Szene: Wiese am Abend, Kanone auf Anhaenger, Landekissen
import numpy as np
w = bpy.data.worlds.new("welt"); sc.world = w; w.use_nodes = True
nt = w.node_tree; sky = nt.nodes.new("ShaderNodeTexSky"); sky.sky_type = "MULTIPLE_SCATTERING"
sky.sun_elevation = math.radians(16); sky.sun_rotation = math.radians(200); sky.air_density = 1.1; sky.aerosol_density = 1.8
sky.sun_disc = False
nt.links.new(sky.outputs[0], nt.nodes["Background"].inputs[0]); nt.nodes["Background"].inputs[1].default_value = .3
bpy.ops.object.light_add(type="SUN"); sonne = bpy.context.object; sonne.data.energy = 4.0; sonne.data.angle = math.radians(1.0)
sonne.rotation_euler = Euler((math.radians(90 - 16), 0, math.radians(200 + 90))); sonne.data.color = (1.0, .9, .78)

# Wiese: grosse Flaeche, sanfte Huegel aussen, Gras-Farben, Relief
bpy.ops.mesh.primitive_grid_add(x_subdivisions=300, y_subdivisions=300, size=20000); boden = bpy.context.object; boden.name = "wiese"
boden.location = (30, 0, 0)
co_ = np.zeros(len(boden.data.vertices) * 3); boden.data.vertices.foreach_get("co", co_); co_ = co_.reshape(-1, 3)
rh = np.random.default_rng(5); z_ = np.zeros(len(co_))
for _ in range(90):
    hx, hy = rh.uniform(-9000, 9000, 2); hr = rh.uniform(400, 1800); hh = rh.uniform(20, 160)
    z_ += hh * np.exp(-((co_[:, 0] - hx) ** 2 + (co_[:, 1] - hy) ** 2) / (hr * hr))
z_ *= np.clip((np.hypot(co_[:, 0], co_[:, 1]) - 300) / 700, 0, 1)
co_[:, 2] = z_; boden.data.vertices.foreach_set("co", co_.ravel()); boden.data.update()
for p_ in boden.data.polygons:
    p_.use_smooth = True
mg = bpy.data.materials.new("gras"); mg.use_nodes = True; n = mg.node_tree.nodes; l = mg.node_tree.links; b = n["Principled BSDF"]
tc = n.new("ShaderNodeTexCoord")
def rausch(skala, detail=6):
    t_ = n.new("ShaderNodeTexNoise"); t_.inputs["Scale"].default_value = skala; t_.inputs["Detail"].default_value = detail
    l.new(tc.outputs["Object"], t_.inputs["Vector"]); return t_
r1 = rausch(.002); r2 = rausch(.08); r3 = rausch(9.0, 8)
cr = n.new("ShaderNodeValToRGB"); el = cr.color_ramp.elements
el[0].position = .35; el[0].color = (*hexf("3d5a22"), 1); el[1].position = .7; el[1].color = (*hexf("7c8a3a"), 1)
mx = n.new("ShaderNodeMath"); mx.operation = "MULTIPLY_ADD"; mx.inputs[1].default_value = .5; l.new(r1.outputs["Fac"], mx.inputs[0]); l.new(r2.outputs["Fac"], mx.inputs[2])
sb = n.new("ShaderNodeMath"); sb.operation = "SUBTRACT"; sb.inputs[1].default_value = .25; l.new(mx.outputs[0], sb.inputs[0]); l.new(sb.outputs[0], cr.inputs[0])
l.new(cr.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .9
bu = n.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .5; bu.inputs["Distance"].default_value = .02; l.new(r3.outputs["Fac"], bu.inputs["Height"]); l.new(bu.outputs[0], b.inputs["Normal"])
lp = n.new("ShaderNodeLightPath"); dm = n.new("ShaderNodeMapRange"); l.new(lp.outputs["Ray Length"], dm.inputs[0])
dm.inputs[1].default_value = 300; dm.inputs[2].default_value = 9000; dm.inputs[3].default_value = 0; dm.inputs[4].default_value = .6
l.new(dm.outputs[0], b.inputs["Emission Strength"]); b.inputs["Emission Color"].default_value = (*hexf("b9c4d0"), 1)
boden.data.materials.append(mg)
# Baeume am Rand (rund), Zaun
SB = Sammler(); rs = random.Random(8)
BAUM = [mat("baum%d" % i, f, .85) for i, f in enumerate(("2f4a1f", "3b5726", "28401b"))]; STAMM = mat("stamm", "4a3526", .9)
for _ in range(260):
    a_ = rs.uniform(-P * .9, P * .9); r_ = rs.uniform(140, 420)
    x, y = 30 + r_ * math.cos(a_), r_ * math.sin(a_) * .8
    h_ = rs.uniform(6, 14)
    SB.zyl(.25, h_ * .45, (x, y, h_ * .22), STAMM, v=8)
    for k in range(3):
        SB.kugel(h_ * rs.uniform(.22, .32), (x + rs.uniform(-1, 1), y + rs.uniform(-1, 1), h_ * (.55 + .14 * k)), rs.choice(BAUM), sub=2)
for o in SB.fertig("baeume"):
    pass

# Kanone (Zirkus-Look, rot mit goldenen Ringen) auf einem Anhaenger; Muendung bei MUENDUNG
WINKEL = math.radians(48)
ACHSE = Vector((math.cos(WINKEL), 0, math.sin(WINKEL)))
MUENDUNG = Vector((0, 0, 6.0))
L_ROHR = 8.0
FUSS = MUENDUNG - ACHSE * L_ROHR
ROT_K = mat("kanone", "b3121a", .28, Coat_Weight=1.0)
GOLD = mat("gold", "d9a62e", .25, metal=1.0)
DUNKEL = mat("dunkel", "1a1a1c", .5)
rohr_ = dreh_koerper("kanonenrohr", [(0, .62), (.4, .66), (.6, .62), (3, .55), (7.4, .5), (7.6, .56), (8.0, .56), (8.0, .44), (2, .44)], ROT_K)
rohr_.rotation_euler = (0, 0, 0)
rohr_.matrix_world = Matrix.Translation(FUSS) @ ACHSE.to_track_quat("Y", "Z").to_matrix().to_4x4()
for y_ in (1.2, 3.4, 5.6, 7.7):
    ring = dreh_koerper("ring", [(y_ - .08, .0), (y_ - .08, .6 - .012 * y_), (y_ + .08, .6 - .012 * y_), (y_ + .08, 0)], GOLD)
    ring.matrix_world = rohr_.matrix_world
SK2 = Sammler()
AN = FUSS + Vector((1.2, 0, 0)); AN.z = 1.2
SK2.box((11, 2.5, .45), (AN.x + 1.5, 0, 1.15), mat("anhaenger", "2a2c30", .6))
for dx in (-2.8, -1.6, 4.2, 5.4):
    for dy in (-1.15, 1.15):
        SK2.zyl(.48, .32, (AN.x + 1.5 + dx, dy, .48), DUNKEL, rot=(P / 2, 0, 0))
        SK2.zyl(.26, .34, (AN.x + 1.5 + dx, dy, .48), mat("felge", "c2c4c8", .3, metal=1), rot=(P / 2, 0, 0))
PIV = FUSS + ACHSE * 2.5
SK2.box((1.2, 1.6, PIV.z - 1.3), (PIV.x, 0, (PIV.z + 1.3) / 2), ROT_K)
SK2.zyl(.3, 1.9, (PIV.x, 0, PIV.z), GOLD, rot=(P / 2, 0, 0))
STAHL_K = mat("stahl_k", "9a9da3", .35, metal=1)
SK2.rohr((PIV.x + 2.2, 0, 1.35), FUSS + ACHSE * 5.0 - Vector((0, 0, .45)), .16, STAHL_K)
for o in SK2.fertig("anhaenger", bevel=.04):
    pass

# Landekissen (grosses Luftkissen), weich nachgebend
G_ = 9.81; V0 = 23.6
VX = V0 * math.cos(WINKEL); VZ = V0 * math.sin(WINKEL)
KISSEN_Z = 2.6
T_LAND = (VZ + math.sqrt(VZ * VZ + 2 * G_ * (MUENDUNG.z - KISSEN_Z - .3))) / G_
X_LAND = MUENDUNG.x + VX * T_LAND
print("Landung bei t =", round(T_LAND, 2), "x =", round(X_LAND - MUENDUNG.x, 2), "m; Scheitel", round(MUENDUNG.z + VZ * VZ / 2 / G_, 1), "m")
bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
me_k = bpy.data.meshes.new("kissen"); bm.to_mesh(me_k); bm.free()
KISSEN = bpy.data.objects.new("kissen", me_k); sc.collection.objects.link(KISSEN)
KISSEN.location = (X_LAND + 1.5, 0, KISSEN_Z / 2); KISSEN.scale = (14, 9, KISSEN_Z)
bv = KISSEN.modifiers.new("b", "BEVEL"); bv.width = .55; bv.segments = 6; bv.affect = "EDGES"
sub_ = KISSEN.modifiers.new("s", "SUBSURF"); sub_.levels = 1; sub_.render_levels = 2
km = bpy.data.materials.new("kissen"); km.use_nodes = True; n = km.node_tree.nodes; l = km.node_tree.links; b = n["Principled BSDF"]
tc = n.new("ShaderNodeTexCoord"); wv = n.new("ShaderNodeTexWave"); wv.wave_type = "BANDS"; wv.bands_direction = "X"; wv.inputs["Scale"].default_value = 3.0
l.new(tc.outputs["Generated"], wv.inputs["Vector"])
st_ = n.new("ShaderNodeMath"); st_.operation = "GREATER_THAN"; st_.inputs[1].default_value = .5; l.new(wv.outputs["Fac"], st_.inputs[0])
mc = n.new("ShaderNodeMix"); mc.data_type = "RGBA"; l.new(st_.outputs[0], mc.inputs[0])
mc.inputs[6].default_value = (*hexf("1f4fbf"), 1); mc.inputs[7].default_value = (*hexf("f2c230"), 1); l.new(mc.outputs[2], b.inputs["Base Color"])
b.inputs["Roughness"].default_value = .45; b.inputs["Coat Weight"].default_value = .3
KISSEN.data.materials.append(km)
for p_ in me_k.polygons:
    p_.use_smooth = True

# Rauch beim Abschuss (weiche Kugeln, wachsen und verblassen)
RAUCH_M = bpy.data.materials.new("rauch"); RAUCH_M.use_nodes = True; RAUCH_M.blend_method = "HASHED"
n = RAUCH_M.node_tree.nodes; l = RAUCH_M.node_tree.links; b = n["Principled BSDF"]; out = n["Material Output"]
b.inputs["Base Color"].default_value = (.92, .92, .9, 1); b.inputs["Roughness"].default_value = 1
tr = n.new("ShaderNodeBsdfTransparent"); RAUCH_MIX = n.new("ShaderNodeMixShader"); RAUCH_MIX.inputs[0].default_value = 0
l.new(tr.outputs[0], RAUCH_MIX.inputs[1]); l.new(b.outputs[0], RAUCH_MIX.inputs[2]); l.new(RAUCH_MIX.outputs[0], out.inputs["Surface"])
RAUCH = []; rr = random.Random(2)
for i in range(16):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1, location=(0, 0, -900)); o = bpy.context.object; o.data.materials.append(RAUCH_M)
    for p_ in o.data.polygons:
        p_.use_smooth = True
    RAUCH.append((o, Vector((rr.uniform(-.8, 1.6), rr.uniform(-1, 1), rr.uniform(-.6, .8))), rr.uniform(.6, 1.4)))
print("ok szene")
