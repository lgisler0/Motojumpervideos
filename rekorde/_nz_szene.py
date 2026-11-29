# ======================================================================  Szene: Simi Valley, Netz, Flugzeug
NZ = 22.0                 # Hoehe des Netzes
NB = 15.0                 # halbe Netzbreite (30 m)
# Himmel (Nishita) + Sonne am spaeten Nachmittag
w = bpy.data.worlds.new("welt"); sc.world = w; w.use_nodes = True
nt = w.node_tree; sky = nt.nodes.new("ShaderNodeTexSky"); sky.sky_type = "MULTIPLE_SCATTERING"
sky.sun_elevation = math.radians(24); sky.sun_rotation = math.radians(250); sky.air_density = 1.2; sky.aerosol_density = 2.0
sky.sun_disc = False
nt.links.new(sky.outputs[0], nt.nodes["Background"].inputs[0]); nt.nodes["Background"].inputs[1].default_value = .32
bpy.ops.object.light_add(type="SUN"); sonne = bpy.context.object; sonne.data.energy = 4.2; sonne.data.angle = math.radians(1.2)
sonne.rotation_euler = Euler((math.radians(90 - 24), 0, math.radians(250 + 90)))
sonne.data.color = (*hexf("fff1dc"), 1)[:3]

# Boden: grosse Ebene, sanfte runde Huegel aussen, flach beim Netz; Farbe trockenes Gras/Erde; Luftperspektive
bpy.ops.mesh.primitive_grid_add(x_subdivisions=400, y_subdivisions=400, size=120000)
boden = bpy.context.object; boden.name = "boden"
rh = random.Random(3)
HUEGEL = [(rh.uniform(-50000, 50000), rh.uniform(-50000, 50000), rh.uniform(900, 4000), rh.uniform(60, 420)) for _ in range(400)]
HUEGEL += [(rh.uniform(-5000, 5000), rh.uniform(-5000, 5000), rh.uniform(700, 1600), rh.uniform(40, 120)) for _ in range(40)]
import numpy as np
co_ = np.zeros(len(boden.data.vertices) * 3); boden.data.vertices.foreach_get("co", co_); co_ = co_.reshape(-1, 3)
z_ = np.zeros(len(co_))
for hx, hy, hr, hh in HUEGEL:
    z_ += hh * np.exp(-((co_[:, 0] - hx) ** 2 + (co_[:, 1] - hy) ** 2) / (hr * hr))
z_ *= np.clip((np.hypot(co_[:, 0], co_[:, 1]) - 250) / 600, 0, 1)
co_[:, 2] = z_; boden.data.vertices.foreach_set("co", co_.ravel()); boden.data.update()
for p in boden.data.polygons:
    p.use_smooth = True
mb = bpy.data.materials.new("boden"); mb.use_nodes = True; n = mb.node_tree.nodes; l = mb.node_tree.links; b = n["Principled BSDF"]
tc = n.new("ShaderNodeTexCoord")
def rausch(skala, detail=6, rauh=.6):
    t_ = n.new("ShaderNodeTexNoise"); t_.inputs["Scale"].default_value = skala; t_.inputs["Detail"].default_value = detail
    t_.inputs["Roughness"].default_value = rauh; l.new(tc.outputs["Object"], t_.inputs["Vector"]); return t_
r1 = rausch(.0004); r2 = rausch(.02); r3 = rausch(1.5)
cr = n.new("ShaderNodeValToRGB"); el = cr.color_ramp.elements
el[0].position = .42; el[0].color = (*hexf("8a7a4a"), 1); el[1].position = .62; el[1].color = (*hexf("c9a86e"), 1)
e2 = el.new(.52); e2.color = (*hexf("6b6a3c"), 1)
mx = n.new("ShaderNodeMath"); mx.operation = "MULTIPLY_ADD"; mx.inputs[1].default_value = .5
l.new(r1.outputs["Fac"], mx.inputs[0]); l.new(r2.outputs["Fac"], mx.inputs[2])
mx2 = n.new("ShaderNodeMath"); mx2.operation = "MULTIPLY_ADD"; mx2.inputs[1].default_value = .25
l.new(r3.outputs["Fac"], mx2.inputs[0]); l.new(mx.outputs[0], mx2.inputs[2])
sub_ = n.new("ShaderNodeMath"); sub_.operation = "SUBTRACT"; sub_.inputs[1].default_value = .2; l.new(mx2.outputs[0], sub_.inputs[0])
l.new(sub_.outputs[0], cr.inputs[0])
# Luftperspektive: je weiter weg, desto blaeulicher Dunst
lp = n.new("ShaderNodeLightPath"); dm = n.new("ShaderNodeMath"); dm.operation = "MULTIPLY"; dm.inputs[1].default_value = -1 / 22000
l.new(lp.outputs["Ray Length"], dm.inputs[0])
ex = n.new("ShaderNodeMath"); ex.operation = "EXPONENT"; l.new(dm.outputs[0], ex.inputs[0])
inv = n.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = .75; l.new(ex.outputs[0], inv.inputs[1])
cl = n.new("ShaderNodeClamp"); l.new(inv.outputs[0], cl.inputs[0])
mixc = n.new("ShaderNodeMix"); mixc.data_type = "RGBA"; l.new(cl.outputs[0], mixc.inputs[0]); l.new(cr.outputs[0], mixc.inputs[6])
mixc.inputs[7].default_value = (*hexf("a9bdd6"), 1); l.new(mixc.outputs[2], b.inputs["Base Color"])
em = n.new("ShaderNodeMath"); em.operation = "MULTIPLY"; em.inputs[1].default_value = .55; l.new(cl.outputs[0], em.inputs[0])
l.new(mixc.outputs[2], b.inputs["Emission Color"]); l.new(em.outputs[0], b.inputs["Emission Strength"])
b.inputs["Roughness"].default_value = .95
bu = n.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .4; l.new(r3.outputs["Fac"], bu.inputs["Height"]); l.new(bu.outputs[0], b.inputs["Normal"])
boden.data.materials.append(mb)

# Buesche (rund), Feldweg, Fahrzeuge der Crew
SB = Sammler(); rs = random.Random(11)
BUSCH = mat("busch", "4f5a2c", .85); BUSCH2 = mat("busch2", "6b6b3a", .85)
for _ in range(900):
    a_ = rs.uniform(0, 2 * P); r_ = 40 + 700 * rs.random() ** 1.4
    x, y = r_ * math.cos(a_), r_ * math.sin(a_)
    if abs(y + 60) < 5 or math.hypot(x - 34, y + 44) < 8:
        continue
    s_ = rs.uniform(.6, 2.2)
    SB.kugel(s_, (x, y, s_ * .35), BUSCH if rs.random() < .6 else BUSCH2, skala=(1, rs.uniform(.8, 1.2), .65), sub=1)
SB.box((1800, 6, .05), (0, -60, .03), mat("weg", "b89b6c", .95))
for i, (x, f_) in enumerate(((-30, "e8e8e8"), (-22, "1d2a44"), (-14, "e8e8e8"), (26, "7a1e1e"), (34, "e8e8e8"))):
    m_ = mat("auto%d" % i, f_, .35, Coat_Weight=.8)
    SB.box((4.8, 2.0, 1.1), (x, -52, .85), m_); SB.box((2.6, 1.9, .8), (x - .4, -52, 1.75), mat("scheibe", "20262e", .1, metal=.4))
    for dx in (-1.6, 1.6):
        for dy in (-.95, .95):
            SB.zyl(.38, .3, (x + dx, -52 + dy, .38), mat("reifen", "141414", .8), rot=(P / 2, 0, 0))
for o in SB.fertig("umgebung", bevel=.06):
    pass

# Masten (Kran-Tuerme) an den vier Ecken, Seile zu den Netzecken
STAHL = mat("stahl", "c9c2b0", .45, metal=.7)
GELB = mat("kran", "e0a21b", .4, metal=.3)
SM = Sammler()
ECKEN = [Vector((sx * NB, sy * NB, NZ)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
MASTEN = [Vector((sx * (NB + 16), sy * (NB + 16), 0)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
for mfuss, ecke in zip(MASTEN, ECKEN):
    hm_ = 42.0
    for dx in (-.6, .6):
        for dy in (-.6, .6):
            SM.rohr(mfuss + Vector((dx, dy, 0)), mfuss + Vector((dx * .6, dy * .6, hm_)), .09, GELB)
    for k in range(14):
        z0 = k * hm_ / 14; z1 = (k + 1) * hm_ / 14; f0 = 1 - .4 * z0 / hm_; f1 = 1 - .4 * z1 / hm_
        SM.rohr(mfuss + Vector((-.6 * f0, -.6 * f0, z0)), mfuss + Vector((.6 * f1, .6 * f1, z1)), .035, GELB)
        SM.rohr(mfuss + Vector((.6 * f0, -.6 * f0, z0)), mfuss + Vector((-.6 * f1, .6 * f1, z1)), .035, GELB)
    SM.box((2.4, 2.4, .4), mfuss + Vector((0, 0, .2)), mat("beton", "8d8a84", .9))
    oben = mfuss + Vector((0, 0, hm_))
    SM.rohr(oben, ecke, .03, STAHL)
    SM.rohr(mfuss + Vector((0, 0, 1)), ecke - Vector((0, 0, .3)), .025, STAHL)
for o in SM.fertig("masten"):
    pass

# Netz: Gitter, das beim Aufprall nachgibt (Vertices pro Bild gesetzt)
NN = 64
bpy.ops.mesh.primitive_grid_add(x_subdivisions=NN, y_subdivisions=NN, size=2 * NB, location=(0, 0, NZ))
NETZ = bpy.context.object; NETZ.name = "netz"
NETZ_CO = [v.co.copy() for v in NETZ.data.vertices]
mn = bpy.data.materials.new("netz"); mn.use_nodes = True; mn.blend_method = "HASHED"
n = mn.node_tree.nodes; l = mn.node_tree.links; out = n["Material Output"]; bs = n["Principled BSDF"]
bs.inputs["Base Color"].default_value = (*hexf("15171a"), 1); bs.inputs["Roughness"].default_value = .6
tc = n.new("ShaderNodeTexCoord"); sp = n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["Object"], sp.inputs[0])
ms_ = []
for ach in ("X", "Y"):
    ad = n.new("ShaderNodeMath"); ad.operation = "ADD"; ad.inputs[1].default_value = 100; l.new(sp.outputs[ach], ad.inputs[0])
    mm = n.new("ShaderNodeMath"); mm.operation = "PINGPONG"; mm.inputs[1].default_value = .15; l.new(ad.outputs[0], mm.inputs[0])
    lt = n.new("ShaderNodeMath"); lt.operation = "LESS_THAN"; lt.inputs[1].default_value = .022; l.new(mm.outputs[0], lt.inputs[0]); ms_.append(lt)
mx_ = n.new("ShaderNodeMath"); mx_.operation = "MAXIMUM"; l.new(ms_[0].outputs[0], mx_.inputs[0]); l.new(ms_[1].outputs[0], mx_.inputs[1])
# von weit weg: Netz als dunkle, halbdurchsichtige Flaeche statt Flimmern
lp = n.new("ShaderNodeLightPath"); fern = n.new("ShaderNodeMapRange"); l.new(lp.outputs["Ray Length"], fern.inputs[0])
fern.inputs[1].default_value = 60; fern.inputs[2].default_value = 250; fern.inputs[3].default_value = 0; fern.inputs[4].default_value = .55
mxf = n.new("ShaderNodeMath"); mxf.operation = "MAXIMUM"; l.new(mx_.outputs[0], mxf.inputs[0]); l.new(fern.outputs[0], mxf.inputs[1])
tr = n.new("ShaderNodeBsdfTransparent"); msh = n.new("ShaderNodeMixShader"); l.new(mxf.outputs[0], msh.inputs[0]); l.new(tr.outputs[0], msh.inputs[1]); l.new(bs.outputs[0], msh.inputs[2])
l.new(msh.outputs[0], out.inputs["Surface"])
NETZ.data.materials.append(mn)
# Randseil (gelb) + Leuchten am Rand: wird mit dem Netz nicht verformt (Rand bleibt fest)
SR = Sammler(); RAND = mat("randseil", "f2c230", .5)
for a_, b_ in zip(ECKEN, ECKEN[1:] + ECKEN[:1]):
    SR.rohr(a_, b_, .07, RAND)
LICHT = emis("lampe", "ffffff", 18)
for a_, b_ in zip(ECKEN, ECKEN[1:] + ECKEN[:1]):
    for k in range(10):
        SR.kugel(.16, a_.lerp(b_, (k + .5) / 10) + Vector((0, 0, .12)), LICHT, sub=1)
for o in SR.fertig("netzrand"):
    pass


def netz_form(tiefe, mitte=(0.0, 0.0)):
    """Mulde mit runder Form, Rand fest"""
    for v, c in zip(NETZ.data.vertices, NETZ_CO):
        rx, ry = c.x - mitte[0], c.y - mitte[1]
        rand = (1 - (abs(c.x) / NB) ** 4) * (1 - (abs(c.y) / NB) ** 4)
        v.co.z = c.z - tiefe * rand * (.35 + .65 * math.exp(-(rx * rx + ry * ry) / 30.0))
    NETZ.data.update()


# Flugzeug (einmotorige Turboprop, weiss mit Streifen) - Absprung aus 7600 m
FL = leer("flugzeug")
WEISS_F = mat("flugzeug", "eef0f2", .3, Coat_Weight=.6)
rumpf = dreh_koerper("fl_rumpf", [(-6.5, .05), (-6.2, .45), (-5.5, .7), (-3.5, .85), (2.0, .85), (4.5, .55), (6.2, .25), (6.5, .05)], WEISS_F)
rumpf.parent = FL
SF = Sammler(); STREIF = mat("streifen", "1d3f8a", .35)
SF.box((15.8, 1.9, .22), (0, -1.2, .7), WEISS_F)
SF.box((5.6, 1.2, .14), (0, 5.6, .2), WEISS_F); SF.box((.14, 1.5, 2.2), (0, 5.8, 1.2), WEISS_F)
SF.box((1.82, 3.0, .08), (0, -1.5, -.05), STREIF)
SF.zyl(.12, .5, (0, -6.7, 0), mat("nabe", "222222", .4), rot=(P / 2, 0, 0))
for dx in (-.75, .75):
    SF.rohr((dx * 1.6, -1.2, .6), (dx * .9, -1.2, -.5), .05, WEISS_F)
for o in SF.fertig("fl_teile", bevel=.05):
    o.parent = FL
FL.scale = (1.0, 1.0, 1.0)
print("ok szene")
