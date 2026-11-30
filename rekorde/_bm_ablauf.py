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
KOPF_R = ruhe("head")
CM = PC.PEL * SKm + Vector((0, 0, .15))


def rig_mat(H, Fc):
    Z = Vector(H).normalized(); Fc = Vector(Fc); Y = -(Fc - Z * Fc.dot(Z)).normalized(); X = Y.cross(Z)
    return Matrix((X, Y, Z)).transposed()


def seg(t, a, b):
    return min(1.0, max(0.0, (t - a) / (b - a)))


UP = Vector((0, 0, 1))
T_FLUG = 24.0
FUSS = {"L": Vector((.28, .2, .08)), "R": Vector((-.22, -.16, .08))}


def bum_pos(t):
    ph = 2 * P * t / T_FLUG
    return Vector((119 * (1 - math.cos(ph)), 52 * math.sin(ph) + 6 * math.sin(2 * ph), 1.45 + 21 * max(0.0, math.sin(ph / 2)) ** 1.4))


def gier(t):
    """Drehung des Koerpers um die Hochachse (0 = Blick in Wurfrichtung +x)"""
    if t < -1.4:
        return -.1
    if t < -.35:
        return -.1 - .65 * ease(seg(t, -1.4, -.35))
    if t < .45:
        return -.75 + 1.25 * ease(seg(t, -.35, .45))
    b = bum_pos(min(t, T_FLUG - .5))
    ziel = math.atan2(b.y, b.x) * .6
    return (.5 + (ziel - .5) * ease(seg(t, .45, 1.8)))


def figur(t):
    KF.zuruecksetzen()
    g = gier(t)
    fwd = Vector((math.cos(g), math.sin(g), 0)); rechts = Vector((math.sin(g), -math.cos(g), 0)); links = -rechts
    hocke = .06 * math.sin(P * seg(t, -.6, .3)) + .03 * ease(seg(t, T_FLUG - .8, T_FLUG - .2)) * (1 - seg(t, T_FLUG + .2, T_FLUG + 1))
    lehn = .12 * math.sin(P * seg(t, -.5, .5)) + .06 * seg(t, T_FLUG - .8, T_FLUG - .2)
    C = Vector((0, 0, CM.z - .03 - hocke))
    H = (UP + fwd * lehn).normalized()
    rq = rig_mat(H, fwd).to_quaternion()
    KF.rig.rotation_mode = "QUATERNION"; KF.rig.rotation_quaternion = rq
    KF.rig.location = C - rq.to_matrix() @ CM
    Rm = rq.to_matrix()
    def welt(p):
        return C + Rm @ (p - CM)
    S_R = welt(SCH["R"]); S_L = welt(SCH["L"]); KO = welt(KOPF_R)
    # rechte Hand: halten -> ausholen -> Seitarmwurf -> ausschwingen -> unten
    def bogen(a, dz=0.0):
        return S_R + (fwd * math.cos(a) + rechts * math.sin(a)) * .6 + UP * dz
    unten_R = S_R - UP * .55 + rechts * .1
    halten = S_R + fwd * .32 - UP * .22 + links * .05
    fang = C + fwd * .48 + UP * .32
    if t < -1.4:
        hr = halten
    elif t < -.35:
        hr = halten.lerp(bogen(math.radians(150), -.05), ease(seg(t, -1.4, -.35)))
    elif t < 0:
        u = seg(t, -.35, 0) ** 1.6; hr = bogen(math.radians(150 - 135 * u), -.05 - .05 * u)
    elif t < .45:
        hr = bogen(math.radians(15 - 85 * ease(seg(t, 0, .45))), -.1 - .15 * seg(t, 0, .45))
    else:
        hr = bogen(math.radians(-70), -.25).lerp(unten_R, ease(seg(t, .45, 1.3)))
    # linke Hand: Gleichgewicht, dann Hand ueber die Augen (Sonne), am Ende Fangen
    unten_L = S_L - UP * .55 + links * .1
    balance = S_L + fwd * .4 + links * .25 - UP * .05
    stirn = KO + fwd * .13 + links * .03 + UP * .1
    if t < -1.4:
        hl = unten_L.lerp(halten + links * .1, .6)
    elif t < .5:
        hl = (unten_L.lerp(halten + links * .1, .6)).lerp(balance, ease(seg(t, -1.4, -.5)))
    else:
        hl = balance.lerp(unten_L, ease(seg(t, .5, 1.4)))
        hl = hl.lerp(stirn, ease(seg(t, 3.0, 4.0)) * (1 - ease(seg(t, T_FLUG - 3.0, T_FLUG - 2.0))))
    fangen = ease(seg(t, T_FLUG - .9, T_FLUG - .1))
    hr = hr.lerp(fang + rechts * .07 + UP * .02, fangen); hl = hl.lerp(fang + links * .07 - UP * .02, fangen)
    KF.Z["hand_R"].location = hr; KF.Z["hand_L"].location = hl
    KF.Z["ell_R"].location = C + rechts * .9 - UP * .5 - fwd * .2
    KF.Z["ell_L"].location = C + links * .9 - UP * .5 - fwd * .2
    for s in "LR":
        f_ = FUSS[s]; KF.Z["fuss_" + s].location = f_
        KF.Z["knie_" + s].location = f_ + Vector((1.2, 0, .5))
    KF.dreh("neck01", x=-.12 * ease(seg(t, 1.0, 2.0)) * (1 - fangen))
    for sd in ("L", "R"):
        for ff in range(2, 6):
            for g_ in (1, 2, 3):
                fest = (sd == "R" and t < 0) or fangen > .8
                KF.dreh(f"finger{ff}-{g_}.{sd}", x=1.1 if fest else .2 + .06 * g_)
    bpy.context.view_layer.update()
    # Bumerang
    if t < 0:
        p_ = KF.rig.matrix_world @ KF.rig.pose.bones["lowerarm02.R"].tail
        BUM.location = p_ + fwd * .08
        BUM.rotation_quaternion = (Matrix.Rotation(g, 3, "Z") @ Matrix.Rotation(1.3, 3, "X")).to_quaternion()
    elif t < T_FLUG:
        BUM.location = bum_pos(t)
        dreh = t * 2 * P * 8.5
        kipp = .35 - .25 * math.sin(P * t / T_FLUG)
        BUM.rotation_quaternion = (Matrix.Rotation(kipp, 3, "X") @ Matrix.Rotation(dreh, 3, "Z")).to_quaternion()
    else:
        BUM.location = fang + UP * .02
        BUM.rotation_quaternion = (Matrix.Rotation(g, 3, "Z") @ Matrix.Rotation(1.4, 3, "X")).to_quaternion()
    return C


def kopf():
    return KF.rig.matrix_world @ KF.rig.pose.bones["head"].head


# ======================================================================  Kamera
bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam
cam.data.clip_start = .03; cam.data.clip_end = 150000; cam.data.sensor_fit = "VERTICAL"; cam.data.sensor_height = 24
cam.data.dof.use_dof = True
TF = T_FLUG
HOOK_P = Vector((2.7, 2.3, 1.3)); HOOK_Z = Vector((0, -.35, 1.4))
SZ = [
    # t0, t1, ts0, ts1, pos0, pos1, ziel0, ziel1, brennweite   ("B" = Bumerang, ("BO", v) = relativ zum Bumerang)
    (0.00, 1.60, TF - .55, TF + .2, HOOK_P, HOOK_P, HOOK_Z, HOOK_Z, 32),                                              # Aufhaenger: Fang
    (1.60, 3.60, -1.1, .55, Vector((1.2, -3.6, 1.3)), Vector((1.4, -3.4, 1.3)), Vector((.1, 0, 1.25)), Vector((.3, 0, 1.3)), 28),  # werfen
    (3.60, 7.90, .6, 4.5, Vector((-8, -6, 2.2)), Vector((-7.6, -5.7, 2.2)), "BM", "BM", 20),                           # Wiese, Bumerang fliegt weg
    (7.90, 10.70, 7.0, 11.5, ("BO", (-1.5, -1.1, .45)), ("BO", (-1.4, -1.0, .4)), "B", "B", 30),                       # 238 m weit
    (10.70, 13.60, 11.0, 16.5, Vector((246, -9, 15)), Vector((245, -8, 15)), "B", "B", 85),                             # wendet und kommt zurueck
    (13.60, 16.50, 17.5, 21.5, "VK", "VK", "KO", "KO", 32),                      # wartet
    (16.50, 18.60, 21.5, 23.2, "HB", "HB", "BN", "BN", 30),  # ganze Bahn von oben
    (18.60, 20.10, TF - 1.1, TF - .55, HOOK_P, HOOK_P, HOOK_Z, HOOK_Z, 32),                                           # Loop -> Anfang
]


def punkt(p, C, ts):
    if isinstance(p, tuple) and p and p[0] == "BO":
        return BUM.location + Vector(p[1])
    if p == "B":
        return BUM.location.copy()
    if p == "KO":
        return kopf()
    if p == "BM":
        return Vector((0, 0, 1.5)).lerp(BUM.location, .12)
    if p == "BN":
        h_ = Vector((0, 0, 1.4)); return h_ + (BUM.location - h_).normalized() * 4
    if p == "HB":
        h_ = Vector((0, 0, 1.4)); d_ = (BUM.location - h_); d_.z = 0; d_.normalize()
        return h_ - d_ * 3.4 + Vector((0, 0, .7)) + Vector((-d_.y, d_.x, 0)) * .8
    if p == "VK":
        g = gier(ts); f_ = Vector((math.cos(g), math.sin(g), 0)); l_ = Vector((-math.sin(g), math.cos(g), 0))
        return kopf() + f_ * 3.0 + l_ * 1.0 - Vector((0, 0, .25))
    return Vector(p)


def zustand(t):
    for s in SZ:
        if s[0] <= t < s[1]:
            break
    k = (t - s[0]) / (s[1] - s[0])
    ts = s[2] + (s[3] - s[2]) * k
    k = ease(k) * .7 + k * .3
    C = figur(ts)
    pos = punkt(s[4], C, ts).lerp(punkt(s[5], C, ts), k)
    ziel = punkt(s[6], C, ts).lerp(punkt(s[7], C, ts), k)
    cam.location = pos; d = ziel - pos; cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = s[8]
    fd = d.length
    cam.data.dof.focus_distance = fd; cam.data.dof.aperture_fstop = 2.8 if fd < 4 else 11
    zit = .004
    cam.location += Vector((zit * math.sin(t * 7.3), zit * math.cos(t * 5.1), zit * math.sin(t * 9.7)))


os.makedirs(A.ordner, exist_ok=True)
N = int(round(D * A.fps))
liste = [int(round(float(x) * A.fps)) for x in A.nur.split(",")] if A.nur else list(range(A.start, N))
for f in liste:
    pfad = os.path.join(A.ordner, f"bumerang_{f:04d}.png")
    if os.path.exists(pfad) and not A.nur:
        continue
    zustand(f / A.fps); bpy.context.view_layer.update(); zustand(f / A.fps)
    sc.render.filepath = pfad
    bpy.ops.render.render(write_still=True); print("FERTIG", pfad, flush=True)
