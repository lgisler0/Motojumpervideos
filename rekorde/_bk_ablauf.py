# ======================================================================  IK (Arme pole -P/2)
KF = PC
KF.Z = {nm: leer("kf_ik_" + nm) for nm in ("hand_L", "hand_R", "fuss_L", "fuss_R", "knie_L", "knie_R", "ell_L", "ell_R")}
KF.IK = {}
for bone, ziel, pol, pw in (("lowerarm02.L", "hand_L", "ell_L", -P / 2), ("lowerarm02.R", "hand_R", "ell_R", -P / 2),
                            ("lowerleg02.L", "fuss_L", "knie_L", -P / 2), ("lowerleg02.R", "fuss_R", "knie_R", -P / 2)):
    c = KF.rig.pose.bones[bone].constraints.new("IK"); c.target = KF.Z[ziel]; c.chain_count = 4
    c.pole_target = KF.Z[pol]; c.pole_angle = pw; KF.IK[ziel] = c


def rig_mat(H, Fc):
    Z = Vector(H).normalized(); Fc = Vector(Fc); Y = -(Fc - Z * Fc.dot(Z)).normalized(); X = Y.cross(Z)
    return Matrix((X, Y, Z)).transposed()


def seg(t, a, b):
    return min(1.0, max(0.0, (t - a) / (b - a)))


# ======================================================================  Fahrt: 227,72 km/h an der Lichtschranke
VMAX = 64.931; TAU = 3.3; T_BREMS = 13.0; A_BREMS = 5.0
S_BREMS = VMAX * (T_BREMS - TAU * (1 - math.exp(-T_BREMS / TAU)))
V_BREMS = VMAX * (1 - math.exp(-T_BREMS / TAU))
T_STOP = T_BREMS + V_BREMS / A_BREMS


def weg(t):
    if t <= 0:
        return 0.0
    if t < T_BREMS:
        return VMAX * (t - TAU * (1 - math.exp(-t / TAU)))
    tb = min(t, T_STOP) - T_BREMS
    return S_BREMS + V_BREMS * tb - .5 * A_BREMS * tb * tb


def tempo(t):
    if t <= 0:
        return 0.0
    if t < T_BREMS:
        return VMAX * (1 - math.exp(-t / TAU))
    return max(0.0, V_BREMS - A_BREMS * (t - T_BREMS))


lo, hi = 0.0, 20.0
for _ in range(50):
    m = (lo + hi) / 2
    if weg(m) < S_FALLE:
        lo = m
    else:
        hi = m
T_FALLE = lo
print("Lichtschranke bei t =", round(T_FALLE, 2), "v =", round(tempo(T_FALLE) * 3.6, 2), "km/h")


def boden(x, y):
    """Hoehe der Couloir-Flaeche wie im Gitter (3 m, bilinear)"""
    fx = (x + 160) / 3.0; fy = (y + 260) / 3.0; i = int(fx); j = int(fy); u = fx - i; v = fy - j
    x0 = -160 + i * 3.0; y0 = -260 + j * 3.0
    a_ = gelaende(x0, y0); b_ = gelaende(x0 + 3, y0); c_ = gelaende(x0, y0 + 3); d_ = gelaende(x0 + 3, y0 + 3)
    return (a_ * (1 - u) + b_ * u) * (1 - v) + (c_ * (1 - u) + d_ * u) * v


def wackeln(ts):
    env = seg(ts, T_FALLE - 2.4, T_FALLE - 1.2) * (1 - seg(ts, T_FALLE + .8, T_FALLE + 2.2))
    return env * (.065 * math.sin(ts * 10.5) + .02 * math.sin(ts * 23.0 + 1))


def figur(ts):
    KF.zuruecksetzen()
    s = weg(ts)
    p, fw, nr = kurs(s)
    p = Vector((p.x, p.y, boden(p.x, p.y)))          # genau auf der Schneeoberflaeche
    w_ = wackeln(ts)
    nr = (Matrix.Rotation(w_, 3, fw) @ nr).normalized()
    le = nr.cross(fw).normalized()
    # Velo
    VELO.location = p
    VELO.rotation_quaternion = Matrix((fw, le, nr)).transposed().to_quaternion()
    for rad in RAEDER:
        rad.rotation_euler = (0, s / R_RAD, 0)
    # Fahrer: tiefe Aero-Hocke, Brust fast auf dem Rahmen
    lean = 1.18 + .03 * math.sin(ts * 3.1)
    pel = p + nr * 1.0 - fw * .2
    H = nr * math.cos(lean) + fw * math.sin(lean); Fc = fw * math.cos(lean) - nr * math.sin(lean)
    rq = rig_mat(H, Fc).to_quaternion()
    KF.rig.rotation_mode = "QUATERNION"; KF.rig.rotation_quaternion = rq
    KF.rig.location = pel - rq.to_matrix() @ (KF.PEL * KF.SK)
    for sd, sg in (("L", 1), ("R", -1)):
        pedal = p + fw * (sg * .17) + le * (sg * .17) + nr * .34
        KF.Z["fuss_" + sd].location = pedal + nr * .07 - fw * .05
        KF.Z["knie_" + sd].location = pel + fw * 2.0 + le * (sg * .35) + nr * .3
        griff = p + fw * (X_V + .22) + le * (sg * .2) + nr * .9
        KF.Z["hand_" + sd].location = griff
        KF.Z["ell_" + sd].location = pel + le * (sg * .8) - nr * .5 + fw * .4
    KF.dreh("neck01", x=-.8); KF.dreh("head", x=-.45)
    for sd in ("L", "R"):
        for ff in range(2, 6):
            for g in (1, 2, 3):
                KF.dreh(f"finger{ff}-{g}.{sd}", x=1.3)
        for g in (2, 3):
            KF.dreh(f"finger1-{g}.{sd}", x=.6)
    gemessen = ts > T_FALLE + .35
    TAFELN[0].hide_render = gemessen; TAFELN[1].hide_render = not gemessen
    bpy.context.view_layer.update()
    return p, fw, nr


def becken():
    nk = KF.rig.matrix_world @ KF.rig.pose.bones["neck01"].head
    return (KF.rig.matrix_world @ KF.PEL) * .55 + nk * .45


def kopf():
    return KF.rig.matrix_world @ KF.rig.pose.bones["head"].head + Vector((0, 0, .05))


def haende():
    return (KF.Z["hand_L"].matrix_world.translation + KF.Z["hand_R"].matrix_world.translation) / 2


# ======================================================================  Kamera
bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam
cam.data.clip_start = .03; cam.data.clip_end = 12000; cam.data.sensor_fit = "VERTICAL"; cam.data.sensor_height = 24
cam.data.dof.use_dof = True
pt_f, fw_f, nr_f = kurs(S_FALLE)
TF = T_FALLE
SZ = [
    # t0, t1, ts0, ts1, modus, pos0, pos1, ziel0, ziel1, brennweite   (S+ = im Pistensystem: vor, links, Normale)
    (0.00, 1.60, TF - .4, TF - .12, "S+", (1.7, -2.2, .45), (1.4, -2.2, .45), "B", "B", 22),                     # Aufhaenger: volles Tempo, es wackelt
    (1.60, 2.60, TF - .12, TF + .1, "S+", (.55, -.75, .95), (.5, -.72, .95), "HA", "HA", 30),                   # festhalten
    (2.60, 4.00, -.6, .8, "P", kurs(2)[0] + Vector((5, -4.5, 1.6)), kurs(2)[0] + Vector((5, -4.0, 1.6)), "B", "B", 28),  # oben am Start
    (4.00, 5.90, 2.5, 2.5, "P", Vector((1350, -950, 420)), Vector((1250, -880, 400)), Vector((250, 0, -120)), Vector((250, 0, -120)), 26),  # Vars aus der Luft
    (5.90, 8.20, 3.5, 5.5, "S+", (-6.5, -1.2, 3.0), (-6.0, -1.0, 2.8), (30, 0, -8), (30, 0, -8), 20),            # nur Schwerkraft
    (8.20, 10.20, TF - 2.4, TF - 1.4, "S+", (6.0, 1.0, .6), (5.0, .9, .6), "B", "B", 32),                       # es beginnt zu wackeln
    (10.20, 11.30, TF - 1.4, TF - 1.05, "S+", (1.1, -.5, 1.15), (1.05, -.48, 1.15), "KO", "KO", 34),           # Helm, Blick nach vorn
    (11.30, 14.20, TF - .8, TF + .6, "P", pt_f + Vector((-6, -12, 4)), pt_f + Vector((-6, -12, 4)), "B", "B", 55),  # Lichtschranke
    (14.20, 16.60, TF + .6, TF + 2.8, "P", TAF + Vector((20, 18, 3.0)), TAF + Vector((19, 17, 3.0)), TAF + Vector((0, 0, 6)), TAF + Vector((0, 0, 6)), 30),  # Tafel 227.72
    (16.60, 19.00, TF - 3.6, TF - 2.4, "S+", (-3.2, .9, 1.1), (-2.6, .8, 1.0), "B", "B", 26),                   # von hinten
    (19.00, 20.60, TF - .7, TF - .4, "S+", (1.7, -2.2, .45), (1.7, -2.2, .45), "B", "B", 22),                   # Loop -> Anfang
]


def zustand(t):
    for s in SZ:
        if s[0] <= t < s[1]:
            break
    k = (t - s[0]) / (s[1] - s[0])
    ts = s[2] + (s[3] - s[2]) * k
    k = ease(k) * .7 + k * .3
    p, fw, nr = figur(ts)
    le = nr.cross(fw).normalized()
    bk = becken()
    o = Vector(lerpv(s[5], s[6], k))
    if s[4] == "S+":
        p0, fw0, nr0 = kurs(weg(ts)); p0 = Vector((p0.x, p0.y, boden(p0.x, p0.y))); le0 = nr0.cross(fw0).normalized()          # Kamera ohne Wackeln
        if s[7] == "KO":                                    # Nahaufnahme: Kamera wackelt mit (sonst verschmiert die Zwischenbild-Berechnung)
            p0, fw0, nr0, le0 = p, fw, nr, le
        pos = p0 + fw0 * o.x + le0 * o.y + nr0 * o.z
        if isinstance(s[7], str):
            ziel = {"B": bk, "KO": kopf(), "HA": haende()}[s[7]]
        else:
            z_ = lerpv(s[7], s[8], k); ziel = p0 + fw0 * z_[0] + le0 * z_[1] + nr0 * z_[2]
    else:
        pos = o
        ziel = bk if s[7] == "B" else Vector(lerpv(s[7], s[8], k))
    cam.location = pos; d = ziel - pos; cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = s[9]; cam.data.dof.focus_distance = d.length; cam.data.dof.aperture_fstop = 2.8 if d.length < 6 else 11
    zit = .006 + .02 * seg(tempo(ts), 40, 64) * (1 if s[4] == "S+" and s[7] != "KO" else 0)
    cam.location += Vector((zit * math.sin(t * 37.3), zit * math.cos(t * 41.1), zit * math.sin(t * 29.7)))


os.makedirs(A.ordner, exist_ok=True)
N = int(round(D * A.fps))
liste = [int(round(float(x) * A.fps)) for x in A.nur.split(",")] if A.nur else list(range(A.start, N))
for f in liste:
    pfad = os.path.join(A.ordner, f"barone_{f:04d}.png")
    if os.path.exists(pfad) and not A.nur:
        continue
    zustand(f / A.fps); bpy.context.view_layer.update(); zustand(f / A.fps)
    sc.render.filepath = pfad
    bpy.ops.render.render(write_still=True); print("FERTIG", pfad, flush=True)
