# ======================================================================  IK (Arme pole -P/2)
from mathutils import Quaternion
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


UP = Vector((0, 0, 1)); G = 9.81
# Winkel des Hammers: Start bei pi (vorne, Thrower schaut nach -x), 2 Vorschwuenge + 4 Drehungen + 1/4 bis zum Abwurf
OM0 = 2 * P / .9; OM1 = 2 * P / .36
PHI_ENDE = 6.25 * 2 * P
T_REL = 2 * PHI_ENDE / (OM0 + OM1)
B_OM = (OM1 - OM0) / T_REL
R_HAM = 1.95; ARM = .72


def phi(t):
    if t <= 0:
        return P
    if t <= T_REL:
        return P + OM0 * t + .5 * B_OM * t * t
    tt = t - T_REL; dec = OM1 / 1.1
    tt = min(tt, 1.1)
    return P + PHI_ENDE + OM1 * tt - .5 * dec * tt * tt


def gier(t):
    """Blickrichtung des Koerpers (0 = +x)"""
    f = phi(t)
    dreh = ease(seg(t, .9, 1.6))
    vor = P + .45 * math.sin(f - P) * (1 - dreh)                 # Vorschwuenge: nur Oberkoerper dreht mit
    mit = f - .35
    g_ = vor * (1 - dreh) + mit * dreh
    if t > T_REL + 1.1:          # nach der Drehung zum Sektor drehen
        ende = P + PHI_ENDE + OM1 * 1.1 - .5 * (OM1 / 1.1) * 1.21 - .35
        ziel = round((ende) / (2 * P)) * 2 * P
        g_ = ende + (ziel - ende) * ease(seg(t, T_REL + 1.1, T_REL + 1.8))
    return g_


def pel_pos(t):
    x = KREIS.x - .7 + 1.25 * ease(seg(t, 1.3, T_REL)) + .15 * ease(seg(t, T_REL, T_REL + 1.0))
    return Vector((x, 0, 0))


REL = {}


def wurf_init():
    """Abwurf: Position aus der Bahn, Geschwindigkeit so, dass er bei 86,74 m landet"""
    figur(T_REL - 1e-4, nur_init=True)
    p0 = HKUGEL.location.copy()
    a = math.radians(42)
    ziel_x = KREIS.x + R_KREIS + 86.74
    dx = ziel_x - p0.x
    # z(t)=p0.z + v sin a t - g t^2/2 = 0, x = v cos a t = dx
    v = math.sqrt(G * dx * dx / (2 * math.cos(a) ** 2 * (dx * math.tan(a) + p0.z - .06)))
    REL["p"] = p0; REL["v"] = Vector((v * math.cos(a), 0, v * math.sin(a)))
    REL["dt"] = dx / (v * math.cos(a))
    REL["land"] = Vector((ziel_x, p0.y, .06))


def hammer_stellung(t, pc):
    f = phi(t)
    z_rel = .55 * math.cos(f) - .38
    rho = math.sqrt(max(.1, R_HAM * R_HAM - z_rel * z_rel))
    return pc + Vector((rho * math.cos(f), rho * math.sin(f), z_rel))


def figur(ts, nur_init=False):
    KF.zuruecksetzen()
    for c in KF.IK.values():
        c.influence = 1.0
    t = ts
    g_ = gier(t); fw = Vector((math.cos(g_), math.sin(g_), 0)); le = Vector((-fw.y, fw.x, 0))
    jubel = ease(seg(t, T_REL + 2.6, T_REL + 3.2))
    dreht = 1.3 < t < T_REL + .4
    pel = pel_pos(t) + Vector((0, 0, .95 - .12 * ease(seg(t, 1.0, 1.6)) * (1 - ease(seg(t, T_REL, T_REL + 1.0)))))
    if dreht:
        pel.z += .03 * math.sin(2 * phi(t))
    if jubel:
        pel.z += .12 * abs(math.sin((t - T_REL - 2.6) * 5)) * jubel
    pc = pel + UP * .45
    schwingt = t < T_REL
    if schwingt:
        ball = hammer_stellung(t, pc)
        dh = (ball - pc); dh.z = 0; dh = dh.normalized()
        lean = .22
        H = (UP * math.cos(lean) - dh * math.sin(lean)).normalized()
    else:
        H = UP.copy()
    Fc = fw
    rq = rig_mat(H, Fc).to_quaternion()
    KF.rig.rotation_mode = "QUATERNION"; KF.rig.rotation_quaternion = rq
    KF.rig.location = pel - rq.to_matrix() @ (KF.PEL * KF.SK)
    # Fuesse: links Drehfuss, rechts hebt in jeder Drehung ab
    f = phi(t)
    lift = .14 * max(0.0, math.cos(f)) if dreht else 0.0
    KF.Z["fuss_L"].location = Vector((pel.x, pel.y, 0)) + le * .2 + Vector((0, 0, .1))
    KF.Z["fuss_R"].location = Vector((pel.x, pel.y, 0)) - le * .24 + Vector((0, 0, .1 + lift))
    for sd, sg in (("L", 1), ("R", -1)):
        KF.Z["knie_" + sd].location = pel + fw * 2.0 + le * (sg * .4) - UP * .3
    sh_c = pel + H * .48
    if schwingt:
        griff = pc + (ball - pc).normalized() * ARM
        quer = (ball - pc).cross(UP).normalized()
        KF.Z["hand_L"].location = griff + quer * .03
        KF.Z["hand_R"].location = griff - quer * .03
        for sd, sg in (("L", 1), ("R", -1)):
            KF.Z["ell_" + sd].location = sh_c - UP * 1.2 + le * (sg * .5)
        HKUGEL.location = ball
        GRIFF.location = griff
        wd = ball - griff
        DRAHT.location = (ball + griff) / 2; DRAHT.scale = (1, 1, wd.length); DRAHT.rotation_quaternion = wd.to_track_quat("Z", "Y")
        GRIFF.rotation_quaternion = wd.to_track_quat("Z", "Y")
    else:
        # Arme nach dem Abwurf: erst ausgestreckt nachschwingen, dann locker, dann Jubel
        nach = ease(seg(t, T_REL, T_REL + 1.2))
        for sd, sg in (("L", 1), ("R", -1)):
            weit = sh_c + le * (sg * .55) + fw * .25 - UP * .05
            locker = sh_c - H * .55 + le * (sg * .22) + fw * .05
            KF.Z["hand_" + sd].location = weit.lerp(locker, nach)
            KF.Z["ell_" + sd].location = sh_c - fw * 1.0 + le * (sg * .6) - UP * .3
    if jubel > 0:
        KF.IK["hand_L"].influence = 1 - jubel; KF.IK["hand_R"].influence = 1 - jubel
        KF.dreh("upperarm01.L", z=-.72 + 3.0 * jubel, x=.2 * jubel); KF.dreh("upperarm01.R", z=.72 - 3.0 * jubel, x=.2 * jubel)
        KF.dreh("lowerarm01.L", x=-.4 * jubel); KF.dreh("lowerarm01.R", x=-.4 * jubel)
    KF.dreh("neck01", x=-.05 + .2 * jubel - (.3 * math.sin(P * min(1, max(0, t - T_REL) / 3.2)) if not schwingt and jubel < .5 else 0))
    for sd in ("L", "R"):
        for ff in range(2, 6):
            for g in (1, 2, 3):
                KF.dreh(f"finger{ff}-{g}.{sd}", x=(1.4 if schwingt else .5 + .1 * g) * (1 - jubel) + .1)
        for g in (2, 3):
            KF.dreh(f"finger1-{g}.{sd}", x=.6 * (1 - jubel))
    bpy.context.view_layer.update()
    if nur_init:
        return pel, fw
    if not schwingt:
        if not REL:
            wurf_init(); return figur(ts)
        dt = t - T_REL
        if dt < REL["dt"]:
            v = REL["v"] + Vector((0, 0, -G * dt))
            ball = REL["p"] + REL["v"] * dt + Vector((0, 0, -.5 * G * dt * dt))
            wd = -v.normalized()
        else:
            ball = REL["land"].copy(); wd = Vector((-.9, .25, 0)).normalized()
            for o, v_ in KLUMPEN:
                we = dt - REL["dt"]
                if we < .9:
                    o.location = ball + Vector((v_.x * we, v_.y * we, v_.z * we - 4.9 * we * we)) * .6
                    o.location.z = max(o.location.z, .02)
        HKUGEL.location = ball
        griff = ball + wd * 1.2
        if dt >= REL["dt"]:
            griff.z = .02
        DRAHT.location = (ball + griff) / 2; DRAHT.scale = (1, 1, (griff - ball).length); DRAHT.rotation_quaternion = (griff - ball).to_track_quat("Z", "Y")
        GRIFF.location = griff; GRIFF.rotation_quaternion = (griff - ball).to_track_quat("Z", "Y")
    land = REL and (t - T_REL) >= REL["dt"] + .5
    TAFELN[0].hide_render = bool(land); TAFELN[1].hide_render = not land
    for o, z0, ph_ in PUBLIKUM:
        o.location.z = z0 + (.1 * max(0, math.sin(t * 7 + ph_)) if land else 0.0)
    bpy.context.view_layer.update()
    return pel, fw


def becken():
    nk = KF.rig.matrix_world @ KF.rig.pose.bones["neck01"].head
    return (KF.rig.matrix_world @ KF.PEL) * .55 + nk * .45


# ======================================================================  Kamera
bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam
cam.data.clip_start = .03; cam.data.clip_end = 4000; cam.data.sensor_fit = "VERTICAL"; cam.data.sensor_height = 24
cam.data.dof.use_dof = True
K = KREIS
HAKEN = (K + Vector((3.4, -2.6, .55)), K + Vector((3.4, -2.6, .55)))
SZ = [
    # t0, t1, ts0, ts1, modus, pos0, pos1, ziel0, ziel1, brennweite
    (0.00, 1.70, 2.95, 3.25, "P", HAKEN[0], HAKEN[1], "B", "B", 22),                                        # Aufhaenger: letzte Drehung, Abwurf
    (1.70, 2.80, 4.4, 5.3, "P", Vector((40, -2.5, .4)), Vector((42, -2.5, .4)), "J", "J", 34),             # Hammer fliegt
    (2.80, 3.60, .6, .8, "P", K + Vector((-14, -6, 5)), K + Vector((-13.5, -5.8, 5)), K + Vector((30, 0, 0)), K + Vector((30, 0, 0)), 24),  # hinter dem Kaefig
    (3.60, 5.40, .8, .8, "P", Vector((230, -150, 120)), Vector((190, -120, 100)), Vector((50, 0, 0)), Vector((50, 0, 0)), 24),    # Stuttgart am Abend
    (5.40, 8.60, .0, 1.5, "P", K + Vector((-2.7, -2.3, 1.4)), K + Vector((-2.5, -2.4, 1.45)), "B", "B", 26),  # Vorschwuenge
    (8.60, 11.40, 1.3, T_REL, "P", K + Vector((.0, .01, 9.0)), K + Vector((.3, .01, 9.2)), K + Vector((.3, 0, 0)), K + Vector((.5, 0, 0)), 20),  # vier Drehungen von oben
    (11.40, 14.40, 3.05, 3.75, "P", K + Vector((5.0, .8, .8)), K + Vector((5.1, .8, .85)), "B", "B", 26),  # Abwurf ~100 km/h
    (14.40, 17.00, 4.0, 6.6, "J+", Vector((-6, -12, -1.0)), Vector((-5, -12, -.5)), "J", "J", 28),         # fliegt 86,74 m
    (17.00, 19.00, 6.3, 7.8, "L", Vector((7, -6, 1.1)), Vector((6.5, -5.5, 1.1)), "LZ", "LZ", 30),         # Einschlag
    (19.00, 22.00, 7.0, 10.0, "B+", Vector((2.4, -1.8, .2)), Vector((2.0, -2.6, .6)), "B", "B", 24),        # Jubel
    (22.00, 23.40, 2.70, 2.95, "P", HAKEN[0], HAKEN[1], "B", "B", 22),                                       # Loop -> Anfang
]


def zustand(t):
    for s in SZ:
        if s[0] <= t < s[1]:
            break
    k = (t - s[0]) / (s[1] - s[0])
    ts = s[2] + (s[3] - s[2]) * k
    k = ease(k) * .7 + k * .3
    if not REL:
        wurf_init()
    pel, fw = figur(ts)
    bk = becken()
    o = Vector(lerpv(s[5], s[6], k))
    if s[4] == "B+":
        pos = bk + o
    elif s[4] == "J+":
        pos = HKUGEL.location + o
    elif s[4] == "L":
        pos = REL["land"] + o
    else:
        pos = o
    ziel = {"B": bk, "J": HKUGEL.location.copy(), "LZ": REL["land"] + Vector((0, 0, .3))}.get(s[7]) if isinstance(s[7], str) else Vector(lerpv(s[7], s[8], k))
    cam.location = pos; d = ziel - pos; cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = s[9]; cam.data.dof.focus_distance = d.length; cam.data.dof.aperture_fstop = 2.8 if d.length < 6 else 11
    zit = .005
    cam.location += Vector((zit * math.sin(t * 7.3), zit * math.cos(t * 5.1), zit * math.sin(t * 9.7)))


os.makedirs(A.ordner, exist_ok=True)
N = int(round(D * A.fps))
liste = [int(round(float(x) * A.fps)) for x in A.nur.split(",")] if A.nur else list(range(A.start, N))
for f in liste:
    pfad = os.path.join(A.ordner, f"hammer_{f:04d}.png")
    if os.path.exists(pfad) and not A.nur:
        continue
    zustand(f / A.fps); bpy.context.view_layer.update(); zustand(f / A.fps)
    sc.render.filepath = pfad
    bpy.ops.render.render(write_still=True); print("FERTIG", pfad, flush=True)
