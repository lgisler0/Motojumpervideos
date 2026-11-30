# ======================================================================  Szene: Texas-Ebene von oben, Kumuluswolken, Haengegleiter
import numpy as np
w = bpy.data.worlds.new("welt"); sc.world = w; w.use_nodes = True
nt = w.node_tree; sky = nt.nodes.new("ShaderNodeTexSky"); sky.sky_type = "MULTIPLE_SCATTERING"
sky.sun_elevation = math.radians(22); sky.sun_rotation = math.radians(250); sky.air_density = 1.0; sky.aerosol_density = 1.5
sky.altitude = 2400
sky.sun_disc = False
nt.links.new(sky.outputs[0], nt.nodes["Background"].inputs[0]); nt.nodes["Background"].inputs[1].default_value = .3
bpy.ops.object.light_add(type="SUN"); sonne = bpy.context.object; sonne.data.energy = 4.0; sonne.data.angle = math.radians(1.0)
sonne.rotation_euler = Euler((math.radians(90 - 22), 0, math.radians(250 + 90))); sonne.data.color = (1.0, .93, .82)
FLUG_Z = 2400.0

# Boden: Felder-Flickenteppich (Voronoi), Strassen, leichte Huegel; Dunst nach Entfernung
bpy.ops.mesh.primitive_grid_add(x_subdivisions=200, y_subdivisions=200, size=120000); boden = bpy.context.object; boden.name = "boden"
co_ = np.zeros(len(boden.data.vertices) * 3); boden.data.vertices.foreach_get("co", co_); co_ = co_.reshape(-1, 3)
rh = np.random.default_rng(7); z_ = np.zeros(len(co_))
for _ in range(120):
    hx, hy = rh.uniform(-60000, 60000, 2); hr = rh.uniform(2000, 8000); hh = rh.uniform(20, 120)
    z_ += hh * np.exp(-((co_[:, 0] - hx) ** 2 + (co_[:, 1] - hy) ** 2) / (hr * hr))
co_[:, 2] = z_; boden.data.vertices.foreach_set("co", co_.ravel()); boden.data.update()
for p_ in boden.data.polygons:
    p_.use_smooth = True
mb = bpy.data.materials.new("felder"); mb.use_nodes = True; n = mb.node_tree.nodes; l = mb.node_tree.links; b = n["Principled BSDF"]
tc = n.new("ShaderNodeTexCoord")
vo = n.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = .0018; vo.voronoi_dimensions = "2D"; l.new(tc.outputs["Object"], vo.inputs["Vector"])
nzv = n.new("ShaderNodeTexNoise"); nzv.inputs["Scale"].default_value = .0004; nzv.inputs["Detail"].default_value = 3; l.new(tc.outputs["Object"], nzv.inputs["Vector"])
sv = n.new("ShaderNodeVectorMath"); sv.operation = "SCALE"; sv.inputs["Scale"].default_value = 900; l.new(nzv.outputs["Color"], sv.inputs[0])
av = n.new("ShaderNodeVectorMath"); av.operation = "ADD"; l.new(tc.outputs["Object"], av.inputs[0]); l.new(sv.outputs[0], av.inputs[1])
ma = n.new("ShaderNodeMapping"); ma.inputs["Scale"].default_value = (1, 1.8, 1); l.new(av.outputs[0], ma.inputs["Vector"]); l.new(ma.outputs[0], vo.inputs["Vector"])
sp = n.new("ShaderNodeSeparateColor"); l.new(vo.outputs["Color"], sp.inputs[0])
cr = n.new("ShaderNodeValToRGB"); el = cr.color_ramp.elements
el[0].position = .1; el[0].color = (*hexf("7a6a45"), 1); el[1].position = .9; el[1].color = (*hexf("a89060"), 1)
for p_, f_ in ((.3, "5c6b32"), (.5, "8b7a4e"), (.7, "6f7a3a")):
    e_ = el.new(p_); e_.color = (*hexf(f_), 1)
l.new(sp.outputs[0], cr.inputs[0])
nz_ = n.new("ShaderNodeTexNoise"); nz_.inputs["Scale"].default_value = .02; l.new(tc.outputs["Object"], nz_.inputs["Vector"])
mx = n.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = .35
l.new(cr.outputs[0], mx.inputs[6]); l.new(nz_.outputs["Color"], mx.inputs[7])
# Feldwege: Ränder der Voronoi-Zellen
vo2 = n.new("ShaderNodeTexVoronoi"); vo2.feature = "DISTANCE_TO_EDGE"; vo2.inputs["Scale"].default_value = .0018; l.new(ma.outputs[0], vo2.inputs["Vector"])
rd = n.new("ShaderNodeMath"); rd.operation = "LESS_THAN"; rd.inputs[1].default_value = .0035; l.new(vo2.outputs["Distance"], rd.inputs[0])
mw = n.new("ShaderNodeMix"); mw.data_type = "RGBA"; l.new(rd.outputs[0], mw.inputs[0]); l.new(mx.outputs[2], mw.inputs[6]); mw.inputs[7].default_value = (*hexf("a3977e"), 1)
lp = n.new("ShaderNodeLightPath"); dm = n.new("ShaderNodeMapRange"); l.new(lp.outputs["Ray Length"], dm.inputs[0])
dm.inputs[1].default_value = 2500; dm.inputs[2].default_value = 40000; dm.inputs[3].default_value = .05; dm.inputs[4].default_value = .85
mh = n.new("ShaderNodeMix"); mh.data_type = "RGBA"; l.new(dm.outputs[0], mh.inputs[0]); l.new(mw.outputs[2], mh.inputs[6]); mh.inputs[7].default_value = (*hexf("a9bad0"), 1)
l.new(mh.outputs[2], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .95
em = n.new("ShaderNodeMath"); em.operation = "MULTIPLY"; em.inputs[1].default_value = .7; l.new(dm.outputs[0], em.inputs[0])
l.new(mh.outputs[2], b.inputs["Emission Color"]); l.new(em.outputs[0], b.inputs["Emission Strength"])
boden.data.materials.append(mb)

# Kumuluswolken: Haufen aus weichen Kugeln, flache Unterseite
WOLKE = bpy.data.materials.new("wolke"); WOLKE.use_nodes = True; b = WOLKE.node_tree.nodes["Principled BSDF"]
b.inputs["Base Color"].default_value = (.97, .97, .98, 1); b.inputs["Roughness"].default_value = 1
b.inputs["Emission Color"].default_value = (1, .97, .94, 1); b.inputs["Emission Strength"].default_value = .25
SW = Sammler(); rw = random.Random(3)
WOLKEN = []
for i in range(70):
    cx = rw.uniform(-9000, 9000); cy = rw.uniform(-6000, 14000)
    if abs(cx) < 400 and -600 < cy < 900:
        continue
    gr = rw.uniform(180, 520); basis = FLUG_Z + rw.uniform(250, 700)
    WOLKEN.append((cx, cy, basis, gr))
    for k in range(14):
        dx = rw.gauss(0, gr * .7); dy = rw.gauss(0, gr * .5); r_ = gr * rw.uniform(.35, .7)
        dz = abs(rw.gauss(0, gr * .35)) + r_ * .35
        SW.kugel(r_, (cx + dx, cy + dy, basis + dz), WOLKE, skala=(1, 1, .8), sub=3)
for o in SW.fertig("wolken"):
    pass

# ---------------------------------------------------------------- Haengegleiter (lokal: +y vorne, z hoch; Aufhaengepunkt = Ursprung)
GL = leer("drachen")
SEGEL = bpy.data.materials.new("segel"); SEGEL.use_nodes = True; n = SEGEL.node_tree.nodes; l = SEGEL.node_tree.links; b = n["Principled BSDF"]
tc = n.new("ShaderNodeTexCoord"); sp = n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["Object"], sp.inputs[0])
ab = n.new("ShaderNodeMath"); ab.operation = "ABSOLUTE"; l.new(sp.outputs["X"], ab.inputs[0])
cr = n.new("ShaderNodeValToRGB"); cr.color_ramp.interpolation = "CONSTANT"; el = cr.color_ramp.elements
el[0].position = 0; el[0].color = (*hexf("f2f2f2"), 1); el[1].position = .62; el[1].color = (*hexf("1f4fbf"), 1)
for p_, f_ in ((.25, "d81e2a"), (.42, "f2f2f2"), (.85, "f2c230")):
    e_ = el.new(p_); e_.color = (*hexf(f_), 1)
sk_ = n.new("ShaderNodeMath"); sk_.operation = "MULTIPLY"; sk_.inputs[1].default_value = 1 / 5.2; l.new(ab.outputs[0], sk_.inputs[0]); l.new(sk_.outputs[0], cr.inputs[0])
l.new(cr.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .35; b.inputs["Sheen Weight"].default_value = .3
NASE = Vector((0, 2.7, .12)); SPITZE = Vector((5.1, -.7, .38)); HINTEN = Vector((0, -1.25, .02)); SPITZE_H = Vector((5.1, -1.05, .38))
bm = bmesh.new(); NU, NV = 48, 12; vs = {}
for i in range(NU + 1):
    u = -1 + 2 * i / NU; au = abs(u); sx = 1 if u >= 0 else -1
    le_ = NASE.lerp(Vector((SPITZE.x * sx, SPITZE.y, SPITZE.z)), au)
    te_ = HINTEN.lerp(Vector((SPITZE_H.x * sx, SPITZE_H.y, SPITZE_H.z)), au)
    te_.y += .25 * math.sin(P * au) * (1 - au)                   # leicht geschwungene Hinterkante
    for j in range(NV + 1):
        v = j / NV
        p_ = le_.lerp(te_, v)
        p_.z += .14 * math.sin(P * min(1, v * 1.15)) * (1 - au * au) + .0 * v      # Woelbung
        vs[i, j] = bm.verts.new(p_)
for i in range(NU):
    for j in range(NV):
        bm.faces.new((vs[i, j], vs[i + 1, j], vs[i + 1, j + 1], vs[i, j + 1]))
me_s = bpy.data.meshes.new("segel"); bm.to_mesh(me_s); bm.free(); me_s.materials.append(SEGEL)
seg_ = bpy.data.objects.new("segel", me_s); sc.collection.objects.link(seg_); seg_.parent = GL
sol = seg_.modifiers.new("d", "SOLIDIFY"); sol.thickness = .05; sol.offset = 0
for p_ in me_s.polygons:
    p_.use_smooth = True
ALU = mat("alu", "b9bcc2", .3, metal=1.0); SCHW = mat("schwarz", "15161a", .5)
SG = Sammler()
SG.rohr(NASE + Vector((0, 0, -.04)), HINTEN + Vector((0, 0, -.04)), .03, ALU)                       # Kiel
for sx in (-1, 1):
    SG.rohr(NASE + Vector((0, 0, .02)), Vector((SPITZE.x * sx, SPITZE.y, SPITZE.z)), .028, ALU)      # Vorderkante
    SG.rohr((0, .25, -.03), (sx * 2.6, .35, .18), .026, ALU)                                          # Querrohr
# Steuerbuegel (A-Rahmen) und Basisrohr
BASIS_Z = -1.3; BASIS_Y = .3
for sx in (-1, 1):
    SG.rohr((0, .25, -.05), (sx * .72, BASIS_Y, BASIS_Z), .022, ALU)
    SG.rohr((sx * .72, BASIS_Y, BASIS_Z), (sx * 4.0, -.2, .25), .004, SCHW)                          # Seile
    SG.rohr((sx * .72, BASIS_Y, BASIS_Z), NASE, .004, SCHW)
SG.rohr((-.72, BASIS_Y, BASIS_Z), (.72, BASIS_Y, BASIS_Z), .02, ALU)
SG.rohr((0, -.05, -.04), (0, -.15, -.75), .008, SCHW)                                                 # Aufhaengung
for o in SG.fertig("gestaenge"):
    o.parent = GL
# Gurtzeug (Liegesack) um den Koerper: wird im Ablauf an den Koerper gehaengt
SACK = dreh_koerper("gurtzeug", [(-.95, .02), (-.85, .16), (-.4, .22), (.1, .25), (.45, .23), (.62, .14), (.68, .02)], mat("gurtzeug", "1d232c", .55, Sheen_Weight=.4))
print("ok szene")
