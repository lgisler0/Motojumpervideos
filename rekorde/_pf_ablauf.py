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
FUSS_RUHE = {s: Vector((HUE[s].x, 0, 0)) for s in "LR"}


def rig_mat(H, Fc):
    Z = Vector(H).normalized(); Fc = Vector(Fc); Y = -(Fc - Z * Fc.dot(Z)).normalized(); X = Y.cross(Z)
    return Matrix((X, Y, Z)).transposed()


def seg(t, a, b):
    return min(1.0, max(0.0, (t - a) / (b - a)))


G_ = 9.81; UP = Vector((0, 0, 1)); XV = Vector((1, 0, 0))
STAND = Vector((.05, 0, H_TURM + CM.z))
C0 = Vector((.3, 0, H_TURM + .9)); VZ0 = 2.0
Z_LIEG = WASSER_Z - .08
T_IMP = (VZ0 + math.sqrt(VZ0 * VZ0 + 2 * G_ * (C0.z - Z_LIEG))) / G_
VX0 = (POOL.x - C0.x) / T_IMP
print("Aufprall bei t =", round(T_IMP, 2), "v =", round(math.hypot(VX0, VZ0 - G_ * T_IMP) * 3.6, 1), "km/h")


def bahn(t):
    if t < 0:
        hocke = math.sin(P * seg(t, -.55, -.05)) * .22
        return STAND - Vector((0, 0, hocke)) + XV * .12 * seg(t, -.3, 0)
    if t < T_IMP:
        return C0 + Vector((VX0 * t, 0, VZ0 * t - .5 * G_ * t * t))
    u = t - T_IMP
    return Vector((POOL.x, 0, Z_LIEG + .04 * math.exp(-3 * u) * math.sin(9 * u)))


def figur(t):
    KF.zuruecksetzen()
    C = bahn(t)
    th = (P / 2) * ease(seg(t, -.05, 1.35)) if t < T_IMP else P / 2
    th += .05 * math.sin(P * seg(t, -.4, 0)) if t < 0 else 0
    H = UP * math.cos(th) + XV * math.sin(th); Fc = XV * math.cos(th) - UP * math.sin(th)
    rq = rig_mat(H, Fc).to_quaternion()
    KF.rig.rotation_mode = "QUATERNION"; KF.rig.rotation_quaternion = rq
    KF.rig.location = C - rq.to_matrix() @ CM
    Rm = rq.to_matrix()
    def welt(p):
        return C + Rm @ (p - CM)
    atem = .015 * math.sin(t * 2.4)
    arme_t = ease(seg(t, -3.0, -2.2))                       # Arme seitlich hoch (T)
    schwung = math.sin(P * seg(t, -.55, .1))                # Ausholen
    daumen = ease(seg(t, T_IMP + 2.0, T_IMP + 2.8))
    for s, sx in (("L", 1), ("R", -1)):
        S = SCH[s]; Hh = HUE[s]
        unten = S + Vector((sx * .14, .0, -.55))
        t_arm = S + Vector((sx * .62, .02, .02 + atem))
        hinten = S + Vector((sx * .45, .4, -.2))
        flug = S + Vector((sx * .6, .12, .05 + .03 * math.sin(t * 6 + sx)))
        if t < 0:
            hand = unten.lerp(t_arm, arme_t).lerp(hinten, schwung * .8)
        elif t < T_IMP:
            hand = t_arm.lerp(flug, seg(t, 0, .4))
        else:
            hand = flug + Vector((0, -.05, 0))
            if s == "R":
                hand = hand.lerp(S + Vector((-.2, .6, .35)), daumen)
        KF.Z["hand_" + s].location = welt(hand)
        KF.Z["ell_" + s].location = welt(S + Vector((sx * .9, .3, -.4)))
        if t < -.05:
            fuss_w = Vector((.05 + FUSS_RUHE[s].x * 0, FUSS_RUHE[s].x, H_TURM + .08))
            KF.Z["fuss_" + s].location = fuss_w
            KF.Z["knie_" + s].location = fuss_w + Vector((1.0, sx * .1, .5))
        else:
            fuss = Hh + Vector((sx * .12, .06 + .05 * seg(t, 0, .5), -.92))
            KF.Z["fuss_" + s].location = welt(fuss)
            KF.Z["knie_" + s].location = welt(Hh + Vector((sx * .2, -1.0, -.45)))
    KF.dreh("neck01", x=-.15 - .35 * seg(t, 0, 1.0))
    for sd in ("L", "R"):
        for ff in range(2, 6):
            for g in (1, 2, 3):
                fest = sd == "R" and daumen > .3
                KF.dreh(f"finger{ff}-{g}.{sd}", x=1.3 if fest else .15 + .05 * g)
    # Wasser und Spritzer
    wasser_form(t - T_IMP, Vector((POOL.x, 0, 0)))
    u = t - T_IMP
    for o, v_, r_, off in TROPFEN:
        if u <= 0 or u > 1.6:
            o.location = (0, 0, -900); continue
        p_ = Vector((POOL.x, 0, WASSER_Z + .05)) + off + v_ * u - Vector((0, 0, .5 * G_ * u * u))
        if p_.z < WASSER_Z - .05:
            o.location = (0, 0, -900); continue
        o.location = p_; k = r_ * (1 - .5 * seg(u, .6, 1.6)); o.scale = (k, k, k * (1 + .6 * max(0.0, 1 - u * 2)))
    bpy.context.view_layer.update()
    return C


def kopf():
    return KF.rig.matrix_world @ KF.rig.pose.bones["head"].head


# ======================================================================  Kamera
bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam
cam.data.clip_start = .03; cam.data.clip_end = 60000; cam.data.sensor_fit = "VERTICAL"; cam.data.sensor_height = 24
cam.data.dof.use_dof = True
K = "K"
TI = T_IMP
HOOK_P = POOL + Vector((3.2, -3.6, 1.7)); HOOK_Z = POOL + Vector((0, 0, .5))
SZ = [
    # t0, t1, ts0, ts1, pos0, pos1, ziel0, ziel1, brennweite
    (0.00, 1.60, TI - .12, TI + .22, HOOK_P, HOOK_P, HOOK_Z, HOOK_Z, 26),                                                # Aufhaenger: Aufprall
    (1.60, 2.70, .55, .95, Vector((6, -10, 1.5)), Vector((6, -10, 1.5)), (K, (0, 0, 0)), (K, (0, 0, 0)), 26),             # Bauchlage im Flug
    (2.70, 5.60, -9, -6, Vector((4.5, -6.5, 1.8)), Vector((4.3, -6.2, 2.4)), Vector((0, 0, H_TURM + .9)), Vector((0, 0, H_TURM + .9)), 32),  # Turm hoch
    (5.60, 7.20, -5.2, -3.6, Vector((.95, -.7, H_TURM + 1.9)), Vector((.95, -.65, H_TURM + 1.8)), POOL, POOL, 24),      # Blick nach unten
    (7.20, 9.40, -3.4, -1.2, POOL + Vector((2.1, -2.1, 1.15)), POOL + Vector((1.9, -2.0, 1.05)), POOL + Vector((-.3, 0, .3)), POOL + Vector((-.3, 0, .3)), 30),  # 30 cm Wasser
    (9.40, 10.40, -.7, .35, Vector((2.2, -4.0, H_TURM + .8)), Vector((2.2, -4.0, H_TURM + .6)), (K, (0, 0, 0)), (K, (0, 0, -.2)), 28),  # er springt
    (10.40, 12.20, .4, TI + .3, Vector((9, -12, 4)), Vector((9, -12, 3.5)), (K, (0, 0, 0)), (K, (0, 0, 0)), 26),           # flach auf den Bauch
    (12.20, 14.10, TI + .4, TI + 2.0, Vector((-9, -14, 16)), Vector((-8, -13, 15)), Vector((1.2, 0, 4)), Vector((1.2, 0, 3.5)), 22),  # 11,56 m
    (14.10, 16.20, TI + 1.6, TI + 3.6, POOL + Vector((1.2, -2.4, 1.1)), POOL + Vector((1.0, -2.2, 1.0)), (K, (.1, 0, .1)), (K, (.1, 0, .1)), 30),  # Daumen hoch
    (16.20, 19.80, -7.0, -2.5, Vector((14, -22, 8)), Vector((13, -21, 8.5)), Vector((0, 0, H_TURM)), Vector((0, 0, H_TURM)), 40),  # wieder oben
    (19.80, 21.20, TI - .5, TI - .12, HOOK_P, HOOK_P, HOOK_Z, HOOK_Z, 26),                                                # Loop -> Anfang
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
    ziel = punkt(s[6], C).lerp(punkt(s[7], C), k)
    cam.location = pos; d = ziel - pos; cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = s[8]
    fd = (C - pos).length
    cam.data.dof.focus_distance = fd; cam.data.dof.aperture_fstop = 2.8 if fd < 5 else 11
    zit = .004
    cam.location += Vector((zit * math.sin(t * 7.3), zit * math.cos(t * 5.1), zit * math.sin(t * 9.7)))


os.makedirs(A.ordner, exist_ok=True)
N = int(round(D * A.fps))
liste = [int(round(float(x) * A.fps)) for x in A.nur.split(",")] if A.nur else list(range(A.start, N))
for f in liste:
    pfad = os.path.join(A.ordner, f"platsch_{f:04d}.png")
    if os.path.exists(pfad) and not A.nur:
        continue
    zustand(f / A.fps); bpy.context.view_layer.update(); zustand(f / A.fps)
    sc.render.filepath = pfad
    bpy.ops.render.render(write_still=True); print("FERTIG", pfad, flush=True)
