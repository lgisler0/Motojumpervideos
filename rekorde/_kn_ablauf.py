# ======================================================================  IK (Arme pole -P/2)
KF = PC
KF.Z = {nm: leer("kf_ik_" + nm) for nm in ("hand_L", "hand_R", "fuss_L", "fuss_R", "knie_L", "knie_R", "ell_L", "ell_R")}
KF.IK = {}
for bone, ziel, pol, pw in (("lowerarm02.L", "hand_L", "ell_L", -P / 2), ("lowerarm02.R", "hand_R", "ell_R", -P / 2),
                            ("lowerleg02.L", "fuss_L", "knie_L", -P / 2), ("lowerleg02.R", "fuss_R", "knie_R", -P / 2)):
    c = KF.rig.pose.bones[bone].constraints.new("IK"); c.target = KF.Z[ziel]; c.chain_count = 4
    c.pole_target = KF.Z[pol]; c.pole_angle = pw; KF.IK[ziel] = c
SKm = PC.SK
def ruhe(bone):
    return PC.rig.data.bones[bone].head_local * SKm
SCH = {s: ruhe("upperarm01." + s) for s in "LR"}
HUE = {s: ruhe("upperleg01." + s) for s in "LR"}
CM = PC.PEL * SKm + Vector((0, 0, .15))


def rig_mat(H, Fc):
    Z = Vector(H).normalized(); Fc = Vector(Fc); Y = -(Fc - Z * Fc.dot(Z)).normalized(); X = Y.cross(Z)
    return Matrix((X, Y, Z)).transposed()


def seg(t, a, b):
    return min(1.0, max(0.0, (t - a) / (b - a)))


T_APEX = VZ / G_
UP = Vector((0, 0, 1))


def bahn(t):
    """Koerpermitte und Geschwindigkeit"""
    if t < 0:
        if t < -3.4:
            tiefe = -.25
        elif t < -2.8:
            tiefe = -.25 - 2.8 * ease(seg(t, -3.4, -2.8))
        elif t < -.2:
            tiefe = -3.05
        else:
            u = (t + .2) / .2; tiefe = -3.05 + 3.05 * u * u
        return MUENDUNG + ACHSE * tiefe, ACHSE * (V0 if t > -.2 else 0)
    if t < T_LAND:
        return MUENDUNG + Vector((VX * t, 0, VZ * t - .5 * G_ * t * t)), Vector((VX, 0, VZ - G_ * t))
    u = t - T_LAND
    delle = .9 * math.sin(min(u, .35) / .35 * P / 2) if u < .35 else .9 * math.exp(-2.5 * (u - .35)) * math.cos(5 * (u - .35))
    return Vector((X_LAND + .6 * (1 - math.exp(-6 * u)), 0, KISSEN_Z + .22 - .55 * max(0.0, delle))), Vector((0, 0, 0))


def figur(t):
    KF.zuruecksetzen()
    C, v = bahn(t)
    rueck = ease(seg(t, 2.1, 3.0))                         # dreht sich vor der Landung auf den Ruecken
    if t < 0:
        H = ACHSE.copy(); Fc = Vector((0, -1, 0)) * .8 + UP * .2
    elif t < T_LAND:
        vd = v.normalized()
        H = vd.lerp(Vector((1, 0, .12)).normalized(), ease(seg(t, 1.9, 3.2))).normalized()
        Fc = Matrix.Rotation(rueck * P, 3, H) @ (-UP)
    else:
        H = Vector((1, 0, .1)).normalized(); Fc = UP.copy()
    rq = rig_mat(H, Fc).to_quaternion()
    KF.rig.rotation_mode = "QUATERNION"; KF.rig.rotation_quaternion = rq
    KF.rig.location = C - rq.to_matrix() @ CM
    Rm = rq.to_matrix()
    def welt(p):
        return C + Rm @ (p - CM)
    # Arme
    winken = 1 - seg(t, -3.6, -3.4)
    breit = ease(seg(t, .7, 1.3)) * (1 - ease(seg(t, 2.6, 3.4)))
    auf = ease(seg(t, T_LAND + .8, T_LAND + 1.6))
    for s, sx in (("L", 1), ("R", -1)):
        S = SCH[s]; Hh = HUE[s]
        seite = S + Vector((sx * .13, -.02, -.55))
        spreiz = S + Vector((sx * .62, -.08, .08 + .03 * math.sin(t * 5 + sx)))
        vorn = S + Vector((sx * .35, -.35, -.1))
        hoch = S + Vector((sx * .28, -.15, .55))
        hand = seite.lerp(spreiz, breit)
        if t > 2.6:
            hand = hand.lerp(vorn, ease(seg(t, 2.6, 3.4)) * (1 - auf))
        hand = hand.lerp(hoch, auf)
        if t < -2.8:
            if s == "R":
                w_ = S + Vector((-.22, -.12, .58 + .04 * math.sin(t * 9))) + Vector((.12 * math.sin(t * 7), 0, 0))
                hand = w_.lerp(seite, 1 - winken)
            else:
                hand = (S + Vector((.42, -.2, -.25))).lerp(seite, 1 - winken)
        KF.Z["hand_" + s].location = welt(hand)
        KF.Z["ell_" + s].location = welt(S + Vector((sx * .9, .35, -.35)))
        fuss = Hh + Vector((sx * (.1 + .05 * breit), .03, -.92))
        if t > T_LAND:
            fuss = Hh + Vector((sx * .25, -.3, -.8))
        KF.Z["fuss_" + s].location = welt(fuss)
        KF.Z["knie_" + s].location = welt(Hh + Vector((sx * .2, -1.0, -.45)))
    KF.dreh("neck01", x=(-.45 * (1 - rueck) + .3 * rueck) if t >= 0 else -.1)
    for sd in ("L", "R"):
        for ff in range(2, 6):
            for g in (1, 2, 3):
                KF.dreh(f"finger{ff}-{g}.{sd}", x=.25 + .08 * g)
    # Kissen gibt nach
    if t > T_LAND:
        u = t - T_LAND
        d_ = .25 * math.exp(-2.5 * u) * abs(math.sin(5 * u + .3)) + .15 * math.exp(-1.5 * u)
        KISSEN.scale = (14 * (1 + .03 * d_), 9 * (1 + .04 * d_), KISSEN_Z * (1 - d_))
        KISSEN.location.z = KISSEN_Z * (1 - d_) / 2
    else:
        KISSEN.scale = (14, 9, KISSEN_Z); KISSEN.location.z = KISSEN_Z / 2
    # Rauch
    deck = .55 * (1 - seg(t, .4, 2.6)) if t >= 0 else 0.0
    RAUCH_MIX.inputs[0].default_value = deck
    for o, off, gr in RAUCH:
        if t < 0 or deck <= 0:
            o.location = (0, 0, -900); continue
        k = seg(t, 0, 2.5) ** .7
        o.location = MUENDUNG + ACHSE * (.3 + 1.2 * k * gr) + off * (.3 + 1.5 * k) + Vector((0, 0, .4 * t))
        r = (.2 + 1.4 * k) * gr; o.scale = (r, r, r * .85)
    # im Rohr verstecken (nur sichtbar, wenn ein Teil herausschaut)
    bpy.context.view_layer.update()
    return C


def kopf():
    return KF.rig.matrix_world @ KF.rig.pose.bones["head"].head


# ======================================================================  Kamera
bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam
cam.data.clip_start = .03; cam.data.clip_end = 30000; cam.data.sensor_fit = "VERTICAL"; cam.data.sensor_height = 24
cam.data.dof.use_dof = True
K = "K"
MITTE = MUENDUNG + Vector((X_LAND / 2, 0, 0))
HOOK_P = (K, (3.4, -3.6, 1.6)); HOOK_Z = (K, (0, 0, -.1))
SZ = [
    # t0, t1, ts0, ts1, pos0, pos1, ziel0, ziel1, brennweite
    (0.00, 1.60, 1.40, 1.75, HOOK_P, HOOK_P, HOOK_Z, HOOK_Z, 30),                                                         # Aufhaenger: fliegt
    (1.60, 2.50, 1.75, 2.05, Vector((30, -125, 5)), Vector((29, -124, 5)), Vector((30, 0, 11)), Vector((30, 0, 11)), 24),        # ganzer Bogen
    (2.50, 5.00, -6.0, -3.3, MUENDUNG + Vector((2.2, -4.0, .4)), MUENDUNG + Vector((2.0, -3.6, .2)), "KO", "KO", 32),     # winkt aus der Kanone
    (5.00, 6.40, -.35, .45, MUENDUNG + Vector((-2.5, -9.5, -2.2)), MUENDUNG + Vector((-2.5, -9.5, -2.2)), MUENDUNG + Vector((.5, 0, .2)), MUENDUNG + Vector((3, 0, 2.5)), 28),  # Boom
    (6.40, 9.90, -.06, .26, MUENDUNG + Vector((3.2, -3.4, 1.4)), MUENDUNG + Vector((3.4, -3.4, 1.8)), MUENDUNG + Vector((.6, 0, .6)), MUENDUNG + Vector((2.6, 0, 3.2)), 26),  # Zeitlupe
    (9.90, 11.90, .55, 1.25, (K, (-.5, -4.5, .8)), (K, (.3, -4.5, .9)), (K, (0, 0, 0)), (K, (0, 0, 0)), 26),               # keine Fluegel
    (11.90, 15.50, 2.3, 4.6, Vector((X_LAND + 9, -13, 4.5)), Vector((X_LAND + 8, -12, 4.0)), (K, (0, 0, 0)), (K, (0, 0, 0)), 40),  # Landung im Kissen
    (15.50, 18.50, 4.6, 6.4, Vector((-38, -14, 34)), Vector((-36, -13, 33)), Vector((34, 0, 0)), Vector((34, 0, 0)), 24),  # 59 m von oben
    (18.50, 20.40, .3, 1.05, MUENDUNG + Vector((-3, -4.5, 3)), MUENDUNG + Vector((-3, -4.5, 3)), (K, (0, 0, 0)), (K, (0, 0, 0)), 28),  # hinterher
    (20.40, 21.80, 1.05, 1.40, HOOK_P, HOOK_P, HOOK_Z, HOOK_Z, 30),                                                       # Loop -> Anfang
]


def punkt(p, C):
    if isinstance(p, tuple) and p and p[0] == K:
        return C + Vector(p[1])
    return Vector(p)


def zustand(t):
    for s in SZ:
        if s[0] <= t < s[1]:
            break
    k = (t - s[0]) / (s[1] - s[0])
    ts = s[2] + (s[3] - s[2]) * k
    k = ease(k) * .7 + k * .3
    C = figur(ts)
    pos = punkt(s[4], C).lerp(punkt(s[5], C), k)
    ziel = kopf() if s[6] == "KO" else punkt(s[6], C).lerp(punkt(s[7], C), k)
    cam.location = pos; d = ziel - pos; cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = s[8]
    fd = (C - pos).length
    cam.data.dof.focus_distance = fd; cam.data.dof.aperture_fstop = 2.8 if fd < 6 else 11
    zit = .005
    cam.location += Vector((zit * math.sin(t * 7.3), zit * math.cos(t * 5.1), zit * math.sin(t * 9.7)))


os.makedirs(A.ordner, exist_ok=True)
N = int(round(D * A.fps))
liste = [int(round(float(x) * A.fps)) for x in A.nur.split(",")] if A.nur else list(range(A.start, N))
for f in liste:
    pfad = os.path.join(A.ordner, f"kanone_{f:04d}.png")
    if os.path.exists(pfad) and not A.nur:
        continue
    zustand(f / A.fps); bpy.context.view_layer.update(); zustand(f / A.fps)
    sc.render.filepath = pfad
    bpy.ops.render.render(write_still=True); print("FERTIG", pfad, flush=True)
