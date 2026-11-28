# ======================================================================  Materialien, Himmel, Sonne
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree
env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = bpy.data.images.load(os.path.join(ASSET, "abend.hdr"))
nt.links.new(env.outputs[0], nt.nodes["Background"].inputs[0]); nt.nodes["Background"].inputs[1].default_value = .55
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(80), 0, math.radians(-110))); sonne = bpy.context.object
sonne.data.energy = 1.2; sonne.data.angle = math.radians(1.0); sonne.data.color = (1, .7, .45)
STAHL = pbr("stahl", "Metal012", 6, rau_mul=.6, rau_add=.15, metal=1.0)
BETON = pbr("beton", "Concrete034", .3, tint="b4afa6")
WEISS_M = mat("linie_weiss", "f4f4f2", .6)
TARTAN = mat("tartan", "a8402c", .8)
TARTAN_RW = mat("tartan_anlauf", "9a3826", .8)
RASEN = pbr("rasen", "Grass004", .35, tint="7fae5a")
# Maehstreifen im Rasen
nt_r = RASEN.node_tree
mxn = [n for n in nt_r.nodes if n.type == "MIX"][0]
tc_ = nt_r.nodes.new("ShaderNodeTexCoord"); sp_ = nt_r.nodes.new("ShaderNodeSeparateXYZ"); nt_r.links.new(tc_.outputs["Object"], sp_.inputs[0])
pp_ = nt_r.nodes.new("ShaderNodeMath"); pp_.operation = "PINGPONG"; pp_.inputs[1].default_value = 5.25; nt_r.links.new(sp_.outputs["X"], pp_.inputs[0])
lt_ = nt_r.nodes.new("ShaderNodeMath"); lt_.operation = "LESS_THAN"; lt_.inputs[1].default_value = 2.625; nt_r.links.new(pp_.outputs[0], lt_.inputs[0])
cm_ = nt_r.nodes.new("ShaderNodeMix"); cm_.data_type = "RGBA"; nt_r.links.new(lt_.outputs[0], cm_.inputs[0])
cm_.inputs[6].default_value = (*hexf("6f9f4c"), 1); cm_.inputs[7].default_value = (*hexf("8fbf66"), 1); nt_r.links.new(cm_.outputs[2], mxn.inputs[7])

# ======================================================================  Stadion: Rundbahn um STAD, Anlauf, Sektor
STAD = Vector((60.0, 0, 0)); GER = 84.39 / 2; R_IN = 36.5; BAHN = 9.76


def oval_pt(i, n_g, n_k, R):
    """Punkt i auf der Ovalbahn mit Radius R (vom Kurvenmittelpunkt)"""
    N = 2 * n_g + 2 * n_k
    i = i % N
    if i < n_g:
        return Vector((STAD.x - GER + 2 * GER * i / n_g, -R, 0))
    i -= n_g
    if i < n_k:
        a = -P / 2 + P * i / n_k; return Vector((STAD.x + GER + R * math.cos(a), R * math.sin(a), 0))
    i -= n_k
    if i < n_g:
        return Vector((STAD.x + GER - 2 * GER * i / n_g, R, 0))
    i -= n_g
    a = P / 2 + P * i / n_k; return Vector((STAD.x - GER + R * math.cos(a), R * math.sin(a), 0))


def oval_band(name, r0, r1, z, m, n_g=24, n_k=64):
    bm = bmesh.new(); N = 2 * n_g + 2 * n_k
    a = [bm.verts.new(oval_pt(i, n_g, n_k, r0) + Vector((0, 0, z))) for i in range(N)]
    b = [bm.verts.new(oval_pt(i, n_g, n_k, r1) + Vector((0, 0, z))) for i in range(N)]
    for i in range(N):
        bm.faces.new((a[i], a[(i + 1) % N], b[(i + 1) % N], b[i]))
    me_ = bpy.data.meshes.new(name); bm.to_mesh(me_); bm.free(); me_.materials.append(m)
    o = bpy.data.objects.new(name, me_); sc.collection.objects.link(o); return o


box("umland", (900, 700, .2), STAD + Vector((0, 0, -.12)), mat("umland_gras", "5f7f45", .9), 0)
# Umgebung: Baeume, Haeuser, Parkplatz (Jena)
UM = Sammler(); ru = random.Random(21)
LAUB = [mat("laub%d" % i, f, .8) for i, f in enumerate(("3f6a2e", "4d7a34", "355c28"))]; STAMM = mat("stamm", "4a3a2a", .9)
DACH = [mat("dach%d" % i, f, .7) for i, f in enumerate(("8a3a2a", "5a5f66", "7a4a32"))]
WAND = [mat("hauswand%d" % i, f, .8) for i, f in enumerate(("e2dccd", "cfc6b4", "f0ece2", "bdb6a8"))]
for i in range(420):
    a = ru.uniform(0, 2 * P); r = ru.uniform(105, 260)
    p_ = STAD + Vector((r * math.cos(a) * 1.25, r * math.sin(a), 0))
    if abs(p_.y) < 70 and -60 < p_.x < 0:
        continue
    h = ru.uniform(7, 15)
    UM.zyl(.25, h * .4, p_ + Vector((0, 0, h * .2)), STAMM, v=6)
    lb = ru.choice(LAUB)
    for kk in range(3):
        UM.kugel(h * ru.uniform(.2, .28), p_ + Vector((ru.uniform(-.8, .8), ru.uniform(-.8, .8), h * (.55 + .15 * kk))), lb, skala=(1, 1, .85))
for i in range(90):
    a = ru.uniform(0, 2 * P); r = ru.uniform(230, 330)
    p_ = STAD + Vector((r * math.cos(a) * 1.2, r * math.sin(a), 0)); w_, l_, h = ru.uniform(10, 22), ru.uniform(12, 40), ru.uniform(8, 22)
    UM.box((w_, l_, h), p_ + Vector((0, 0, h / 2)), ru.choice(WAND), rot=(0, 0, a))
    UM.box((w_ + .6, l_ + .6, 1.2), p_ + Vector((0, 0, h + .6)), ru.choice(DACH), rot=(0, 0, a))
UM.box((60, 40, .05), STAD + Vector((0, -125, .02)), mat("parkplatz", "3a3b3e", .9))
AUTO = [mat("auto%d" % i, f, .3, Coat_Weight=.8) for i, f in enumerate(("c62828", "1565c0", "e6e6e6", "212121", "8a8f96"))]
for i in range(8):
    for j in range(14):
        if ru.random() < .3:
            continue
        p_ = STAD + Vector((-26 + j * 4.0, -140 + i * 4.5 + (1 if i % 2 else 0), 0))
        mm = ru.choice(AUTO); UM.box((1.8, 4.3, .8), p_ + Vector((0, 0, .55)), mm); UM.box((1.6, 2.4, .6), p_ + Vector((0, -.2, 1.2)), mm)
UM.fertig("umgebung", bevel=.04)
oval_band("innenraum", .01, R_IN, .0, RASEN, n_k=96)
oval_band("bahn", R_IN, R_IN + BAHN, .01, TARTAN, n_k=96)
oval_band("bahn_aussen", R_IN + BAHN, R_IN + BAHN + 4, .01, TARTAN, n_k=96)
for k in range(9):
    oval_band("bahnlinie%d" % k, R_IN + k * 1.22 - .025, R_IN + k * 1.22 + .025, .016, WEISS_M, n_k=96)
oval_band("bord", R_IN - .12, R_IN, .05, mat("bord", "e8e8e6", .5), n_k=96)
# Fussballfeld-Linien
SM = Sammler()
FW, FH = 105.0, 68.0
for (sx, sy, x, y) in ((FW, .12, 0, -FH / 2), (FW, .12, 0, FH / 2), (.12, FH, -FW / 2, 0), (.12, FH, FW / 2, 0), (.12, FH, 0, 0)):
    SM.box((sx, sy, .01), STAD + Vector((x, y, .012)), WEISS_M)
for sgn in (-1, 1):
    for (sx, sy, dx) in ((16.5, .12, 8.25), (.12, 40.3, 16.5)):
        if sy > 1:
            SM.box((sx, sy, .01), STAD + Vector((sgn * (FW / 2 - dx), 0, .012)), WEISS_M)
        else:
            for yy in (-20.15, 20.15):
                SM.box((sx, sy, .01), STAD + Vector((sgn * (FW / 2 - dx), yy, .012)), WEISS_M)
for k in range(72):
    a = 2 * P * k / 72; a2 = 2 * P * (k + 1) / 72
    SM.rohr(STAD + Vector((9.15 * math.cos(a), 9.15 * math.sin(a), .012)), STAD + Vector((9.15 * math.cos(a2), 9.15 * math.sin(a2), .012)), .06, WEISS_M, v=4)
# Wurfkreis (2,135 m) + Sektor 34,92 Grad
KREIS = Vector((-6.0, 0, 0)); R_KREIS = 1.0675
zyl("kreis_beton", R_KREIS + .05, .04, KREIS + Vector((0, 0, .02)), mat("beton_kreis", "8a8a86", .7), v=64)
for k in range(64):
    a_ = 2 * P * k / 64; a2 = 2 * P * (k + 1) / 64
    SM.rohr(KREIS + Vector(((R_KREIS + .06) * math.cos(a_), (R_KREIS + .06) * math.sin(a_), .045)), KREIS + Vector(((R_KREIS + .06) * math.cos(a2), (R_KREIS + .06) * math.sin(a2), .045)), .03, WEISS_M, v=4)
SEKTOR = math.radians(34.92) / 2
for sgn in (-1, 1):
    d = Vector((math.cos(SEKTOR), sgn * math.sin(SEKTOR), 0))
    SM.rohr(KREIS + d * (R_KREIS + .1) + Vector((0, 0, .02)), KREIS + d * 100 + Vector((0, 0, .02)), .03, WEISS_M, v=4)
for dist in range(50, 91, 10):
    r = dist + R_KREIS
    for k in range(30):
        a_ = -SEKTOR + 2 * SEKTOR * k / 30; a2 = -SEKTOR + 2 * SEKTOR * (k + 1) / 30
        SM.rohr(KREIS + Vector((r * math.cos(a_), r * math.sin(a_), .02)), KREIS + Vector((r * math.cos(a2), r * math.sin(a2), .02)), .025, WEISS_M, v=4)
SM.fertig("linien")
SCHILD_W = mat("distanzschild", "f6f6f4", .5)
# Distanzschilder (aufgestellte Tafeln) an beiden Sektorrändern
for dist in range(50, 91, 10):
    r = dist + R_KREIS
    for sgn in (-1, 1):
        a = sgn * (SEKTOR + .015)
        p_ = KREIS + Vector((r * math.cos(a), r * math.sin(a), 0))
        bpy.ops.object.text_add(location=p_ + Vector((0, 0, .45)), rotation=(P / 2, 0, -P / 2 + .5 * sgn * 0)); t_ = bpy.context.object
        t_.data.body = str(dist); t_.data.size = .5; t_.data.align_x = "CENTER"; t_.data.extrude = .01
        t_.data.materials.append(mat("schildzahl", "1a1a1a", .5) if not bpy.data.materials.get("schildzahl") else bpy.data.materials["schildzahl"])
        t_.location = p_ + Vector((-.06, 0, .35)); t_.rotation_euler = (P / 2, 0, -P / 2)
        box("distanztafel", (.06, .9, .7), p_ + Vector((0, 0, .5)), SCHILD_W, .01)
        rohr("tafelfuss", p_, p_ + Vector((0, 0, .15)), .02, STAHL)

# ======================================================================  Tribuenen mit echten (gebackenen) Zuschauern
SITZ_M = [mat("sitz%d" % i, f, .4) for i, f in enumerate(("1565c0", "c62828", "f9a825", "e6e6e6"))]
ST = Sammler()
REIHEN = 16
PLAETZE = []          # (pos, blick)
for sgn in (-1, 1):
    y0 = sgn * (R_IN + BAHN + 6.0)
    for r in range(REIHEN):
        y = y0 + sgn * r * .85; z = 1.2 + r * .45
        ST.box((2 * GER + 12, .85, z), Vector((STAD.x, y, z / 2)), BETON)
        ST.box((2 * GER + 12, .45, .12), Vector((STAD.x, y + sgn * .15, z + .32)), SITZ_M[(r // 4) % 4])
        x = STAD.x - GER - 5
        while x < STAD.x + GER + 5:
            PLAETZE.append((Vector((x, y + sgn * .05, z)), P if sgn < 0 else 0.0))
            x += .62
    ST.box((2 * GER + 14, .3, 3.2), Vector((STAD.x, y0 + sgn * (REIHEN * .85 + .2), 1.2 + REIHEN * .45 + 1.6)), BETON)
    # Dach
    zt = 1.2 + REIHEN * .45 + 6.5
    ST.box((2 * GER + 16, REIHEN * .85 + 6, .4), Vector((STAD.x, y0 + sgn * (REIHEN * .85 / 2 + 1.0), zt)), mat("dach", "d8dade", .4, metal=.4))
    for k in range(8):
        ST.rohr(Vector((STAD.x - GER - 6 + k * (2 * GER + 12) / 7, y0 + sgn * (REIHEN * .85 + .2), 0)),
                Vector((STAD.x - GER - 6 + k * (2 * GER + 12) / 7, y0 + sgn * (REIHEN * .85 + .2), zt)), .25, STAHL)
# Kurventribuenen (West hinter dem Anlauf und Ost hinter der Anzeigetafel): nur Stufen + Publikum
for cx_, a0, a1 in ((STAD.x - GER, P / 2 + .25, 3 * P / 2 - .25), (STAD.x + GER, -P / 2 + .25, P / 2 - .25)):
    for r in range(10):
        R = R_IN + BAHN + 8 + r * .85; z = 1.2 + r * .45
        n = int((a1 - a0) * R / 1.2)
        for k in range(n):
            a = a0 + (a1 - a0) * (k + .5) / n
            ST.box((.85, 1.25, z), Vector((cx_ + R * math.cos(a), R * math.sin(a), z / 2)), BETON, rot=(0, 0, a))
            if (k + r) % 2 == 0:
                PLAETZE.append((Vector((cx_ + R * math.cos(a), R * math.sin(a), z)), a - P / 2))
ST.fertig("tribuenen")
rz = random.Random(7)
PUBLIKUM = []
for i, (p_, blick) in enumerate(PLAETZE):
    if rz.random() > .62:
        continue
    o = bpy.data.objects.new("zs_%d" % i, rz.choice(ZUSCH_ME)); sc.collection.objects.link(o)
    o.location = p_ + Vector((0, 0, -.45)); o.rotation_euler = (0, 0, blick + rz.uniform(-.3, .3)); s_ = rz.uniform(.95, 1.03); o.scale = (s_, s_, s_)
    PUBLIKUM.append((o, o.location.z, rz.uniform(0, 6)))
print("publikum", len(PUBLIKUM))
# Kampfrichter am Sektor (stehende Menschen, keine Tribuene)
for (x, y, b) in ((88, 9, P), (100, -11, P / 2 + .3), (-1.5, 4.0, -P / 2 - .4), (60, 14, P)):
    o = bpy.data.objects.new("richter", ZUSCH_ME[(int(x) + 3) % len(ZUSCH_ME)]); sc.collection.objects.link(o)
    o.location = (x, y, 0); o.rotation_euler = (0, 0, b)

# Flutlichtmasten
FL = emis("flutlicht", "fff6e0", 3.0)
for sx in (-1, 1):
    for sy in (-1, 1):
        p_ = Vector((STAD.x + sx * (GER + 30), sy * (R_IN + BAHN + 24), 0))
        rohr("mast", p_, p_ + Vector((0, 0, 46)), .7, STAHL)
        box("strahlerfeld", (1.0, 7, 4), p_ + Vector((0, 0, 47)), FL, .05, rot=(0, -.5 * sx * 0, 0))

# Anzeigetafel (Ost) - vor dem Wurf "JAVELIN", danach 98.48
TAF = Vector((STAD.x + GER + R_IN + BAHN + 10, 0, 0))
p_a = os.path.join(HIER, "_sp_tafel_a.png"); p_b = os.path.join(HIER, "_sp_tafel_b.png")
ME.logo_bild(p_a, "HAMMER", farbe=(1, .85, .2), symbol=False, hintergrund=(.02, .02, .04), unterzeile="MEN  -  STUTTGART 1986", breite=1024, hoehe=512)
ME.logo_bild(p_b, "86.74", farbe=(1, .85, .2), symbol=False, hintergrund=(.02, .02, .04), unterzeile="SEDYKH  -  WORLD RECORD", breite=1024, hoehe=512)
TAFELN = []
for p_img in (p_a, p_b):
    bpy.ops.mesh.primitive_plane_add(size=1, location=TAF + Vector((-.36, 0, 12))); t_ = bpy.context.object; t_.scale = (20, 10, 1); t_.rotation_euler = (P / 2, 0, -P / 2)
    m_ = bpy.data.materials.new("tafel"); m_.use_nodes = True; ti = m_.node_tree.nodes.new("ShaderNodeTexImage"); ti.image = bpy.data.images.load(p_img)
    bsdf = m_.node_tree.nodes["Principled BSDF"]; m_.node_tree.links.new(ti.outputs[0], bsdf.inputs["Emission Color"]); bsdf.inputs["Emission Strength"].default_value = 3.0
    bsdf.inputs["Base Color"].default_value = (0, 0, 0, 1); t_.data.materials.append(m_); TAFELN.append(t_)
box("tafel_rahmen", (.6, 21, 11), TAF + Vector((0, 0, 12)), mat("tafelrahmen", "15161a", .5), .05)
for sy in (-1, 1):
    rohr("tafel_bein", TAF + Vector((.2, sy * 7, 0)), TAF + Vector((.2, sy * 7, 7)), .45, STAHL)

# ======================================================================  Hammer: Kugel, Draht, Griff
KUGEL_M = mat("hammerkugel", "a4a8ae", .22, metal=1.0)
HAMMER = leer("hammer")
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=.07); HKUGEL = bpy.context.object; HKUGEL.name = "hammerkugel"; HKUGEL.data.materials.append(KUGEL_M)
for p in HKUGEL.data.polygons:
    p.use_smooth = True
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=.004, radius2=.004, depth=1.0)
me_d = bpy.data.meshes.new("draht"); bm.to_mesh(me_d); bm.free(); me_d.materials.append(mat("draht", "b8bcc0", .3, metal=1.0))
DRAHT = bpy.data.objects.new("draht", me_d); sc.collection.objects.link(DRAHT); DRAHT.rotation_mode = "QUATERNION"
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=.012, radius2=.012, depth=.11, matrix=Matrix.Rotation(P / 2, 4, "Y"))
me_g = bpy.data.meshes.new("griff"); bm.to_mesh(me_g); bm.free(); me_g.materials.append(mat("griff", "1a1a1a", .6))
GRIFF = bpy.data.objects.new("griff", me_g); sc.collection.objects.link(GRIFF); GRIFF.rotation_mode = "QUATERNION"
# Wurfkaefig (C-Form, offen zum Sektor) mit Netz
NETZ_M = bpy.data.materials.new("kaefignetz"); NETZ_M.use_nodes = True
n = NETZ_M.node_tree.nodes; l = NETZ_M.node_tree.links; out = n["Material Output"]; bs = n["Principled BSDF"]
bs.inputs["Base Color"].default_value = (.05, .05, .05, 1); bs.inputs["Roughness"].default_value = .7
tc = n.new("ShaderNodeTexCoord"); sp = n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["Object"], sp.inputs[0])
masche = []
for ach in ("X", "Y"):
    mm = n.new("ShaderNodeMath"); mm.operation = "PINGPONG"; mm.inputs[1].default_value = .025; l.new(sp.outputs[ach], mm.inputs[0])
    lt = n.new("ShaderNodeMath"); lt.operation = "LESS_THAN"; lt.inputs[1].default_value = .0055; l.new(mm.outputs[0], lt.inputs[0]); masche.append(lt)
mx_ = n.new("ShaderNodeMath"); mx_.operation = "MAXIMUM"; l.new(masche[0].outputs[0], mx_.inputs[0]); l.new(masche[1].outputs[0], mx_.inputs[1])
tr = n.new("ShaderNodeBsdfTransparent"); ms = n.new("ShaderNodeMixShader"); l.new(mx_.outputs[0], ms.inputs[0]); l.new(tr.outputs[0], ms.inputs[1]); l.new(bs.outputs[0], ms.inputs[2])
l.new(ms.outputs[0], out.inputs["Surface"])
R_K = 4.2; H_K = 7.0
winkel_k = [math.radians(a_) for a_ in range(32, 330, 15)] + [math.radians(328)]
for i, a_ in enumerate(winkel_k):
    p_ = KREIS + Vector((R_K * math.cos(a_), R_K * math.sin(a_), 0))
    rohr("kaefigpfosten", p_, p_ + Vector((0, 0, H_K)), .05, STAHL)
    if i + 1 < len(winkel_k):
        q_ = KREIS + Vector((R_K * math.cos(winkel_k[i + 1]), R_K * math.sin(winkel_k[i + 1]), 0))
        mid = (p_ + q_) / 2; dd = q_ - p_
        bpy.ops.mesh.primitive_plane_add(size=1, location=mid + Vector((0, 0, H_K / 2))); pl = bpy.context.object; pl.name = "netz"
        pl.scale = (dd.length, H_K, 1); bpy.ops.object.transform_apply(scale=True)
        pl.rotation_euler = (P / 2, 0, math.atan2(dd.y, dd.x)); pl.data.materials.append(NETZ_M)
# Flutlicht-Strahler (Abend)
for sx in (-1, 1):
    for sy in (-1, 1):
        q_ = Vector((STAD.x + sx * (GER + 30), sy * (R_IN + BAHN + 24), 47))
        bpy.ops.object.light_add(type="SPOT", location=q_); L_ = bpy.context.object; L_.data.energy = 2.5e6; L_.data.spot_size = math.radians(70)
        L_.data.color = (1, .97, .9); L_.data.shadow_soft_size = 2.0
        d_ = Vector((STAD.x - 10, 0, 0)) - q_; L_.rotation_euler = d_.to_track_quat("-Z", "Y").to_euler()
# Rasenstuecke beim Einstich
KLUMPEN = []
rk = random.Random(3)
for i in range(7):
    o = box("klumpen", (.05, .04, .03), (0, 0, -5), mat("erde", "4a3a28", .9), .01)
    KLUMPEN.append((o, Vector((rk.uniform(-1.5, 1.5), rk.uniform(-1.2, 1.2), rk.uniform(1.5, 3.0)))))
print("ok szene")
