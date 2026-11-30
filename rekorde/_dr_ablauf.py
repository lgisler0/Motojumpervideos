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


V_FLUG = 12.0
KOERPER = Vector((0, -.45, -1.22))           # Koerpermitte im Drachen-System
H_LOK = Vector((0, 1, -.1)).normalized()     # Kopf nach vorn
F_LOK = Vector((0, 0, -1))                    # Brust nach unten
SACK.parent = GL
SACK.location = KOERPER + Vector((0, -.12, .02)); SACK.scale = (.95, 1, .82)
SACK.rotation_euler = (math.atan2(H_LOK.z, H_LOK.y), 0, 0)


def flug_mat(ts):
    x = 45 * math.sin(ts * .11); dx = 45 * .11 * math.cos(ts * .11)
    y = V_FLUG * ts
    z = FLUG_Z + 3 * math.sin(ts * .21)
    kurs = math.atan2(dx, V_FLUG)
    roll = -.18 * math.sin(ts * .11 + .4) + .02 * math.sin(ts * 1.3)
    nick = .03 * math.sin(ts * .7)
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(-kurs, 4, "Z") @ Matrix.Rotation(roll, 4, "Y") @ Matrix.Rotation(nick, 4, "X")


def figur(ts):
    KF.zuruecksetzen()
    M = flug_mat(ts); GL.matrix_world = M; R3 = M.to_3x3()
    C = M @ KOERPER
    rq = rig_mat(R3 @ H_LOK, R3 @ F_LOK).to_quaternion()
    KF.rig.rotation_mode = "QUATERNION"; KF.rig.rotation_quaternion = rq
    KF.rig.location = C - rq.to_matrix() @ CM
    Rm = rq.to_matrix()
    def welt(p):
        return C + Rm @ (p - CM)
    for s, sx in (("L", 1), ("R", -1)):
        S = SCH[s]; Hh = HUE[s]
        # Haende am Basisrohr (Drachen-System), leichtes Steuern
        lenk = .04 * math.sin(ts * .9 + (0 if s == "L" else 1.2))
        KF.Z["hand_" + s].location = M @ Vector((sx * .3, BASIS_Y + lenk, BASIS_Z + .03))
        KF.Z["ell_" + s].location = M @ Vector((sx * .8, .1, -1.6))
        KF.Z["fuss_" + s].location = welt(Hh + Vector((sx * .09, .08, -.92)))
        KF.Z["knie_" + s].location = welt(Hh + Vector((sx * .2, -1.0, -.45)))
    KF.dreh("neck01", x=-.75 + .05 * math.sin(ts * .5)); KF.dreh("head", x=-.3)
    for sd in ("L", "R"):
        for ff in range(2, 6):
            for g in (1, 2, 3):
                KF.dreh(f"finger{ff}-{g}.{sd}", x=1.3)
        for g in (2, 3):
            KF.dreh(f"finger1-{g}.{sd}", x=.6)
    bpy.context.view_layer.update()
    return M


def kopf():
    return KF.rig.matrix_world @ KF.rig.pose.bones["head"].head


# ======================================================================  Kamera
bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam
cam.data.clip_start = .03; cam.data.clip_end = 150000; cam.data.sensor_fit = "VERTICAL"; cam.data.sensor_height = 24
cam.data.dof.use_dof = True
A_ = "A"
HOOK_P = (A_, (2.4, 4.6, -.8)); HOOK_Z = (A_, (0, -.1, -.85))
SZ = [
    # t0, t1, ts0, ts1, pos0, pos1, ziel0, ziel1, brennweite
    (0.00, 1.60, 10.0, 10.6, HOOK_P, HOOK_P, HOOK_Z, HOOK_Z, 26),                                                    # Aufhaenger
    (1.60, 2.60, 11, 12, (A_, (55, 25, 8)), (A_, (54, 22, 8)), (A_, (0, 0, -.5)), (A_, (0, 0, -.5)), 40),              # oben bleiben
    (2.60, 4.70, 13, 15, (A_, (.6, -6.5, 4.2)), (A_, (.5, -6.0, 3.8)), (A_, (0, 1.2, -1.2)), (A_, (0, 1.2, -1.2)), 24),  # Drachen von hinten oben
    (4.70, 5.60, 15, 16, (A_, (1.3, 1.4, -3.0)), (A_, (1.2, 1.3, -2.9)), (A_, (0, .2, -.6)), (A_, (0, .2, -.6)), 20),   # kein Motor
    (5.60, 8.20, 16, 19, (A_, (-85, -45, -28)), (A_, (-80, -40, -25)), (A_, (0, 0, 0)), (A_, (0, 0, 0)), 55),          # warme Luft, Wolken
    (8.20, 11.30, 19, 22, (A_, (18, -8, 230)), (A_, (16, -6, 210)), (A_, (0, 0, 0)), (A_, (0, 0, 0)), 30),             # quer durch Texas
    (11.30, 14.50, 22, 24.5, (A_, (.85, 1.75, -1.0)), (A_, (.75, 1.65, -1.0)), "KO", "KO", 32),                      # Gesicht
    (14.50, 17.20, 24.5, 27, (A_, (-.9, -5.2, -.5)), (A_, (-.8, -4.8, -.45)), (A_, (0, 80, -14)), (A_, (0, 80, -14)), 24),  # Blick nach vorn
    (17.20, 19.00, 27, 29, (A_, (5.7, -1.4, 1.0)), (A_, (5.5, -1.2, .95)), (A_, (0, .2, -.7)), (A_, (0, .2, -.7)), 24),  # vom Fluegelende
    (19.00, 20.40, 9.4, 10.0, HOOK_P, HOOK_P, HOOK_Z, HOOK_Z, 26),                                                    # Loop -> Anfang
]


def punkt(p, M):
    if isinstance(p, tuple) and p and p[0] == A_:
        return M @ Vector(p[1])
    return Vector(p)


def zustand(t):
    for s in SZ:
        if s[0] <= t < s[1]:
            break
    k = (t - s[0]) / (s[1] - s[0])
    ts = s[2] + (s[3] - s[2]) * k
    k = ease(k) * .7 + k * .3
    M = figur(ts)
    pos = punkt(s[4], M).lerp(punkt(s[5], M), k)
    ziel = kopf() if s[6] == "KO" else punkt(s[6], M).lerp(punkt(s[7], M), k)
    cam.location = pos; d = ziel - pos
    up = M.to_3x3() @ Vector((0, 0, 1))
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = s[8]
    fd = ((M @ KOERPER) - pos).length
    cam.data.dof.focus_distance = fd; cam.data.dof.aperture_fstop = 2.8 if fd < 5 else 11
    zit = .005
    cam.location += Vector((zit * math.sin(t * 7.3), zit * math.cos(t * 5.1), zit * math.sin(t * 9.7)))


os.makedirs(A.ordner, exist_ok=True)
N = int(round(D * A.fps))
liste = [int(round(float(x) * A.fps)) for x in A.nur.split(",")] if A.nur else list(range(A.start, N))
for f in liste:
    pfad = os.path.join(A.ordner, f"drachen_{f:04d}.png")
    if os.path.exists(pfad) and not A.nur:
        continue
    zustand(f / A.fps); bpy.context.view_layer.update(); zustand(f / A.fps)
    sc.render.filepath = pfad
    bpy.ops.render.render(write_still=True); print("FERTIG", pfad, flush=True)
