import * as THREE from 'three';
import { materials } from './materials.js';
import { glowTexture, rng } from './textures.js';

const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const box = (w, h, d, mat, p = [0, 0, 0], r = [0, 0, 0]) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(...p); m.rotation.set(...r); return m;
};

// ---------- pistol (barrel along +x, muzzle at .muzzle) ----------
export function pistol() {
  const M = materials();
  const g = new THREE.Group();
  g.add(box(0.19, 0.036, 0.03, M.gun, [0, 0.03, 0]));
  for (let i = 0; i < 7; i++) g.add(box(0.003, 0.03, 0.031, M.gunDark, [-0.085 + i * 0.007, 0.032, 0]));
  g.add(box(0.05, 0.012, 0.031, M.gunDark, [0.02, 0.03, 0])); // ejection port
  g.add(box(0.17, 0.022, 0.026, M.gunDark, [0.005, 0.003, 0]));
  const grip = box(0.04, 0.115, 0.03, M.gunDark, [-0.065, -0.052, 0], [0, 0, 0.22]); g.add(grip);
  const tg = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 8, 20, Math.PI), M.gunDark);
  tg.rotation.z = Math.PI; tg.position.set(-0.012, -0.008, 0); g.add(tg);
  g.add(box(0.004, 0.018, 0.006, M.gunDark, [-0.014, -0.015, 0], [0, 0, 0.3]));
  g.add(box(0.008, 0.008, 0.006, M.gunDark, [0.088, 0.052, 0]));
  g.add(box(0.012, 0.008, 0.02, M.gunDark, [-0.088, 0.052, 0]));
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 16), M.mouth);
  bore.rotation.z = Math.PI / 2; bore.position.set(0.0955, 0.03, 0); g.add(bore);
  g.muzzle = new THREE.Vector3(0.1, 0.03, 0);
  return shadow(g);
}

// first person arm holding the pistol (pistol frame = arm frame)
export function gunArm() {
  const M = materials();
  const g = new THREE.Group();
  const gun = pistol(); g.add(gun);
  const hand = new THREE.Group(); g.add(hand);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.05, 32, 24), M.skin);
  palm.scale.set(0.95, 1.1, 0.8); palm.position.set(-0.075, -0.06, 0); hand.add(palm);
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0115, 0.035, 4, 10), M.skin);
    f.rotation.x = Math.PI / 2; f.position.set(-0.045 - i * 0.004, -0.03 - i * 0.022, 0.026); hand.add(f);
  }
  const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.05, 4, 10), M.skin);
  th.rotation.set(0, 0, -1.2); th.position.set(-0.04, 0.0, -0.022); hand.add(th);
  const fa = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.45, 8, 20), M.skin);
  fa.rotation.z = 1.05; fa.position.set(-0.29, -0.2, 0); hand.add(fa);
  g.muzzle = gun.muzzle;
  return shadow(g);
}

// ---------- bullet (nose along +y) with mushroom morph ----------
export function bullet(scale = 1) {
  const M = materials();
  const A = [[0, 0], [0.0052, 0], [0.0057, 0.0015], [0.0057, 0.006], [0.0057, 0.0105], [0.0052, 0.0135], [0.0042, 0.016], [0.0026, 0.0178], [0, 0.0186]];
  const B = [[0, 0.001], [0.0052, 0.001], [0.006, 0.0025], [0.0068, 0.006], [0.0095, 0.0085], [0.0125, 0.0098], [0.0118, 0.0108], [0.006, 0.0112], [0, 0.0112]];
  const smoothP = (P) => { const c = new THREE.SplineCurve(P.map(([r, y]) => new THREE.Vector2(r, y))); return c.getPoints(28); };
  const mk = (P) => new THREE.LatheGeometry(smoothP(P), 64);
  const ga = mk(A), gb = mk(B);
  // jagged splatter on the mushroom
  const p = gb.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
    const rad = Math.hypot(x, z);
    if (rad > 0.0065) { const a = Math.atan2(z, x); const k = 1 + (Math.sin(a * 6) * 0.09 + Math.sin(a * 11 + 1.3) * 0.05) * ((rad - 0.0065) / 0.006); p.setX(i, x * k); p.setZ(i, z * k); }
  }
  ga.morphAttributes.position = [gb.attributes.position];
  ga.computeVertexNormals();
  const m = new THREE.Mesh(ga, M.copper.clone());
  m.material.emissive = new THREE.Color(0x7a2408);
  m.scale.setScalar(scale);
  m.morphTargetInfluences = [0];
  m.castShadow = true;
  return m;
}

// ---------- sword (blade along +y, origin at grip) ----------
export function sword() {
  const M = materials();
  const g = new THREE.Group();
  const bg = new THREE.BoxGeometry(0.05, 0.85, 0.008, 1, 16, 1);
  const p = bg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + 0.425, t = y / 0.85;
    const w = t > 0.88 ? (1 - t) / 0.12 : 1 - t * 0.25;
    p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * (Math.abs(p.getX(i)) > 0.015 ? 0.35 : 1));
  }
  bg.translate(0, 0.425 + 0.09, 0); bg.computeVertexNormals();
  g.add(new THREE.Mesh(bg, M.steelBright));
  g.add(box(0.008, 0.6, 0.0095, M.steelDark, [0, 0.4, 0]));
  g.add(box(0.2, 0.022, 0.03, M.steelDark, [0, 0.08, 0]));
  const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 12), M.leather); g.add(gr);
  const pm = new THREE.Mesh(new THREE.SphereGeometry(0.026, 16, 12), M.steelDark); pm.position.y = -0.08; g.add(pm);
  g.tip = new THREE.Vector3(0, 0.94, 0);
  return shadow(g);
}

// ---------- heater shield (front +z) ----------
export function shield() {
  const M = materials();
  const s = new THREE.Shape();
  s.moveTo(-0.27, 0.32); s.lineTo(0.27, 0.32);
  s.bezierCurveTo(0.29, 0.0, 0.2, -0.25, 0, -0.42);
  s.bezierCurveTo(-0.2, -0.25, -0.29, 0.0, -0.27, 0.32);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.014, bevelSegments: 3, curveSegments: 32 });
  // curve it a bit
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) - x * x * 0.5); }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, M.steel));
  const pts = s.getSpacedPoints(26);
  for (const q of pts) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), M.steelDark); r.position.set(q.x * 0.9, q.y * 0.9, 0.034 - q.x * q.x * 0.45); g.add(r); }
  return shadow(g);
}

// ---------- spiked mace (handle along +y, origin at grip) ----------
export function mace() {
  const M = materials();
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.62, 16), M.steelDark); h.position.y = 0.2; g.add(h);
  const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 16), M.leather); g.add(wrap);
  const head = new THREE.Group(); head.position.y = 0.53; g.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.065, 32, 24), M.steel));
  const N = 22;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, rr = Math.sqrt(1 - y * y), th = i * 2.39996;
    const dir = new THREE.Vector3(Math.cos(th) * rr, y, Math.sin(th) * rr);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.06, 12), M.steelBright);
    c.position.copy(dir.clone().multiplyScalar(0.085));
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    head.add(c);
  }
  g.head = head;
  return shadow(g);
}

// ---------- arrow (points +z, tip at origin) ----------
export function arrow() {
  const M = materials();
  const g = new THREE.Group();
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.74, 10), M.wood);
  sh.rotation.x = Math.PI / 2; sh.position.z = -0.42; g.add(sh);
  const hd = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.055, 4), M.steelDark);
  hd.rotation.x = Math.PI / 2; hd.position.z = -0.027; g.add(hd);
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.1), M.feather);
    const a = i * Math.PI * 2 / 3;
    f.rotation.set(0, 0, a); f.rotateX(Math.PI / 2); f.position.set(Math.cos(a) * 0.014, Math.sin(a) * 0.014, -0.72);
    g.add(f);
  }
  return shadow(g);
}

// ---------- bow (vertical, faces +z, grip at origin), dynamic draw ----------
export function bow() {
  const M = materials();
  const g = new THREE.Group();
  const L = 0.72;
  const limbMesh = new THREE.Mesh(new THREE.BufferGeometry(), M.woodDark); g.add(limbMesh);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 12), M.leather); g.add(grip);
  const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 1, 6), M.string);
  const s2 = s1.clone(); g.add(s1, s2);
  const tmp = new THREE.Vector3();
  function seg(m, a, b) {
    m.position.copy(a).add(b).multiplyScalar(0.5);
    tmp.subVectors(b, a); m.scale.set(1, tmp.length(), 1);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tmp.normalize());
  }
  g.nock = new THREE.Vector3();
  g.update = (draw) => {
    const k = 0.1 + 0.16 * draw;
    const ys = L * (1 - 0.06 * draw);
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24 * 2 - 1;
      pts.push(new THREE.Vector3(0, t * ys, -k * t * t - 0.02 * Math.abs(t) ** 4 * (1 - draw)));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    limbMesh.geometry.dispose();
    limbMesh.geometry = new THREE.TubeGeometry(curve, 48, 0.011, 8, false);
    const top = pts[24], bot = pts[0];
    g.nock.set(0, 0.035, -k - 0.02 - 0.58 * draw);
    seg(s1, top, g.nock); seg(s2, bot, g.nock);
  };
  g.update(0);
  return shadow(g);
}

// ---------- wooden armor stand ----------
export function stand() {
  const M = materials();
  const g = new THREE.Group();
  g.add(box(0.075, 1.5, 0.075, M.wood, [0, 0.75, 0]));
  g.add(box(0.4, 0.06, 0.07, M.wood, [0, 1.38, 0]));
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + 0.5;
    const leg = box(0.06, 0.55, 0.06, M.wood);
    leg.position.set(Math.cos(a) * 0.2, 0.2, Math.sin(a) * 0.2);
    leg.lookAt(Math.cos(a) * 2, 0.2, Math.sin(a) * 2); leg.rotateX(Math.PI / 2 - 0.65);
    g.add(leg);
    g.add(box(0.12, 0.05, 0.09, M.wood, [Math.cos(a) * 0.38, 0.025, Math.sin(a) * 0.38], [0, -a, 0]));
  }
  return shadow(g);
}

// ---------- effects ----------
let _glow;
export function glowSprite(color = 0xffffff, size = 1) {
  _glow = _glow || glowTexture();
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: _glow, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.setScalar(size);
  return s;
}

// deterministic spark burst: update(dt since burst)
export function sparks(count = 60, { speed = 2.5, spread = 1, gravity = -6, life = 0.6, color = [1, 0.75, 0.3], size = 0.02, seed = 9, dir = new THREE.Vector3(0, 0, 1) } = {}) {
  const r = rng(seed);
  _glow = _glow || glowTexture();
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size, map: _glow, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  const V = [], Lf = [];
  const d = dir.clone().normalize();
  for (let i = 0; i < count; i++) {
    const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(spread).add(d).normalize().multiplyScalar(speed * (0.3 + r() * 0.9));
    V.push(v); Lf.push(life * (0.4 + r() * 0.8));
  }
  pts.update = (t) => {
    for (let i = 0; i < count; i++) {
      const tt = Math.max(0, t), v = V[i];
      pos[i * 3] = v.x * tt; pos[i * 3 + 1] = v.y * tt + 0.5 * gravity * tt * tt; pos[i * 3 + 2] = v.z * tt;
      const a = t < 0 ? 0 : Math.max(0, 1 - tt / Lf[i]);
      col[i * 3] = color[0] * a * 3; col[i * 3 + 1] = color[1] * a * 3; col[i * 3 + 2] = color[2] * a * 3;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
  pts.update(-1);
  return pts;
}

// glowing tracer streak between two points
export function streak(color = 0xfff2dd) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  const tmp = new THREE.Vector3();
  m.set = (a, b, r = 0.003, op = 0.7) => {
    m.position.copy(a).add(b).multiplyScalar(0.5);
    tmp.subVectors(b, a); const L = tmp.length();
    m.scale.set(r, Math.max(L, 1e-4), r);
    if (L > 1e-5) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tmp.normalize());
    m.material.opacity = op; m.visible = op > 0.001 && L > 1e-4;
  };
  return m;
}

// ---------- red impact ripple overlay ----------
const NOISE = `
float h3(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
export function rippleOverlay(target) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uCenter: { value: new THREE.Vector3() }, uRadius: { value: 0 }, uAmp: { value: 0 },
      uTime: { value: 0 }, uRings: { value: 160 }, uSpot: { value: 0.04 }, uBlot: { value: 0 }, uSpotAmp: { value: 1 },
    },
    vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: NOISE + `
      uniform vec3 uCenter; uniform float uRadius,uAmp,uTime,uRings,uSpot,uBlot,uSpotAmp; varying vec3 vPos;
      void main(){
        float d = distance(vPos,uCenter);
        float front = 1.0 - smoothstep(uRadius*0.75, uRadius, d);
        float wob = n3(vPos*30.0)*0.012;
        float rings = pow(0.5+0.5*sin((d+wob*0.4)*uRings - uTime*9.0), 7.0);
        float fall = mix(1.0, 0.45, clamp(d/max(uRadius,1e-3),0.,1.));
        float bl = smoothstep(0.55, 0.8, n3(vPos*22.0 + vec3(0.,uTime*0.3,0.))*0.7 + n3(vPos*60.0)*0.3);
        float core = exp(-d*d/(uSpot*uSpot));
        float a = (rings*0.85*fall)*front*uAmp + bl*uBlot*front + core*uSpotAmp*uAmp;
        a = clamp(a,0.,1.);
        vec3 c = mix(vec3(0.9,0.05,0.06), vec3(1.0,0.45,0.42), core*0.6 + rings*0.25);
        gl_FragColor = vec4(c*(1.0+core*0.8), a*0.88);
      }`,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.FrontSide,
  });
  const m = new THREE.Mesh(target.geometry, mat);
  m.renderOrder = 5;
  target.add(m);
  return m;
}

// ======================================================================  Ballon-Rekord: neue Requisiten
function streifenTextur(farben, n = 24) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 64;
  const g = c.getContext('2d');
  for (let i = 0; i < n; i++) { g.fillStyle = farben[i % farben.length]; g.fillRect(i * 1024 / n, 0, 1024 / n + 1, 64); }
  g.fillStyle = 'rgba(0,0,0,0.18)'; for (let i = 0; i < n; i++) g.fillRect(i * 1024 / n, 0, 3, 64);   // Naehte
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function balloonEnvelope(scale = 1) {
  const pts = [[0.0, 0], [0.13, 0.02], [0.24, 0.08], [0.33, 0.2], [0.38, 0.36], [0.39, 0.5], [0.36, 0.66], [0.29, 0.8], [0.18, 0.92], [0.06, 0.99], [0.0, 1.0]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  pts[0].x = 0.085;
  const geo = new THREE.LatheGeometry(pts, 96);
  const mat = new THREE.MeshStandardMaterial({ map: streifenTextur(['#f28a1c', '#f6f2ea', '#1f8a3c']), roughness: 0.55, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat); m.scale.setScalar(scale);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
export function capsule() {
  const M = materials();
  const g = new THREE.Group();
  const alu = new THREE.MeshPhysicalMaterial({ color: 0xd9dde2, metalness: 0.85, roughness: 0.32, clearcoat: 0.5 });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.9, 64, 40, 0, Math.PI * 2, 0, Math.PI), alu);
  // Fenster-Loch vorne (+z): Schale aus zwei Teilen
  shell.geometry.dispose();
  const geo = new THREE.SphereGeometry(0.9, 72, 48);
  const pos = geo.attributes.position, keep = [];
  const idx = geo.index.array;
  for (let i = 0; i < idx.length; i += 3) {
    let inWin = true;
    for (let k = 0; k < 3; k++) { const v = idx[i + k]; const x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v); if (!(z > 0.62 && Math.hypot(x, y - 0.05) < 0.5)) inWin = false; }
    if (!inWin) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  geo.setIndex(keep);
  const sh = new THREE.Mesh(geo, alu.clone()); sh.material.side = THREE.DoubleSide; g.add(sh);
  // Fensterrahmen + Glas + Frost
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 16, 64), new THREE.MeshPhysicalMaterial({ color: 0x2a2d33, metalness: 0.8, roughness: 0.35 }));
  ring.position.set(0, 0.05, 0.7); g.add(ring);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.45, 48), new THREE.MeshPhysicalMaterial({ color: 0xcfe6ff, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.18, clearcoat: 1 }));
  glass.position.set(0, 0.05, 0.705); g.add(glass);
  const fc = document.createElement('canvas'); fc.width = fc.height = 512; const fg = fc.getContext('2d');
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) {
    const a = r() * Math.PI * 2, d = 256 * Math.sqrt(r());
    const x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d, edge = d / 256;
    fg.strokeStyle = `rgba(235,245,255,${0.15 + 0.55 * edge * r()})`; fg.lineWidth = 1 + 2 * r();
    fg.beginPath(); fg.moveTo(x, y); const L = 6 + 22 * r() * edge, b = r() * Math.PI * 2; fg.lineTo(x + Math.cos(b) * L, y + Math.sin(b) * L); fg.stroke();
  }
  const frostTex = new THREE.CanvasTexture(fc); frostTex.colorSpace = THREE.SRGBColorSpace;
  const frost = new THREE.Mesh(new THREE.CircleGeometry(0.45, 48), new THREE.MeshStandardMaterial({ map: frostTex, transparent: true, opacity: 0, roughness: 0.6, depthWrite: false }));
  frost.position.set(0, 0.05, 0.712); g.add(frost);
  // Luke oben (dreht auf)
  const hatchPivot = new THREE.Group(); hatchPivot.position.set(0, 0.86, -0.32); g.add(hatchPivot);
  const hatch = new THREE.Mesh(new THREE.SphereGeometry(0.92, 48, 12, 0, Math.PI * 2, 0, 0.42), alu.clone());
  hatch.material.side = THREE.DoubleSide; hatch.position.set(0, -0.86, 0.32); hatchPivot.add(hatch);
  const hring = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.03, 12, 48), ring.material); hring.rotation.x = Math.PI / 2; hring.position.set(0, 0.835, 0); g.add(hring);
  // Nieten-Gurte, Antenne, Innenlicht
  for (const yy of [-0.66, 0.66]) { const b = new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(0.81 - yy * yy) + 0.005, 0.018, 8, 80), ring.material); b.rotation.x = Math.PI / 2; b.position.y = yy; g.add(b); }
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.45, 8), ring.material); ant.position.set(0.35, 0.95, -0.2); g.add(ant);
  const inner = new THREE.PointLight(0xffe2b8, 0.35, 1.8); inner.position.set(0, 0.55, -0.35); g.add(inner);
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.86, 48, 32), new THREE.MeshStandardMaterial({ color: 0x3a4050, roughness: 0.9, side: THREE.BackSide })); g.add(back);
  g.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  glass.castShadow = false; frost.castShadow = false;
  g.userData = { frost, hatchPivot, inner };
  return g;
}
// Brenner mit Flammen (Flammen-Hoehe per setFlame 0..1)
export function burner() {
  const g = new THREE.Group();
  const metal = new THREE.MeshPhysicalMaterial({ color: 0x9aa0a8, metalness: 1, roughness: 0.35 });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.4, 16), metal); c.position.set(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35); g.add(c); }
  const fr = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 8, 40), metal); fr.rotation.x = Math.PI / 2; g.add(fr);
  const flames = [];
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.4;
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb04a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    f.position.set(Math.cos(a) * 0.35, 0.7, Math.sin(a) * 0.35); g.add(f); flames.push(f);
  }
  const glow = glowSprite(0xffa040, 2.2); glow.position.y = 1.0; g.add(glow);
  const light = new THREE.PointLight(0xffa050, 0, 30); light.position.y = 1.2; g.add(light);
  g.setFlame = (k, t = 0) => {
    flames.forEach((f, i) => { const h = 0.05 + k * (1.6 + 0.25 * Math.sin(t * 23 + i * 2)); f.scale.set(1 + 0.3 * k, h, 1 + 0.3 * k); f.position.y = 0.2 + h / 2; f.material.opacity = k > 0.02 ? 0.85 : 0; });
    glow.material.opacity = k * 0.9; glow.scale.setScalar(1.5 + 1.5 * k); light.intensity = 60 * k;
  };
  g.setFlame(0);
  return g;
}
// ganzer Ballon: Huelle + Seile + Brenner + Kapsel; Kapsel-Mitte = Ursprung
export function balloonRig() {
  const g = new THREE.Group();
  const env = balloonEnvelope(46); env.position.y = 9.5; g.add(env);
  const bur = burner(); bur.position.y = 7.5; g.add(bur);
  const seil = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.7 });
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    const p0 = new THREE.Vector3(Math.cos(a) * 3.9, 9.6, Math.sin(a) * 3.9), p1 = new THREE.Vector3(Math.cos(a) * 0.6, 7.6, Math.sin(a) * 0.6);
    const d = p1.clone().sub(p0); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, d.length(), 6), seil);
    c.position.copy(p0).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(c);
  }
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + 0.4;
    const p0 = new THREE.Vector3(Math.cos(a) * 0.5, 7.3, Math.sin(a) * 0.5), p1 = new THREE.Vector3(Math.cos(a) * 0.45, 0.75, Math.sin(a) * 0.45);
    const d = p1.clone().sub(p0); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, d.length(), 6), seil);
    c.position.copy(p0).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(c);
  }
  const cap = capsule(); g.add(cap);
  g.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  g.userData = { env, burner: bur, capsule: cap };
  return g;
}
// Tasse mit Wasser + Blasen (kochen per update(k, t))
export function boilingCup() {
  const g = new THREE.Group();
  const glas = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.22, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xe8f4ff, transmission: 0, transparent: true, opacity: 0.35, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide }));
  glas.position.y = 0.11; g.add(glas);
  const boden = new THREE.Mesh(new THREE.CircleGeometry(0.09, 32), glas.material); boden.rotation.x = -Math.PI / 2; boden.position.y = 0.002; g.add(boden);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.103, 0.09, 0.16, 48), new THREE.MeshPhysicalMaterial({ color: 0x6fb6ff, transparent: true, opacity: 0.55, roughness: 0.1, clearcoat: 1 }));
  water.position.y = 0.081; g.add(water);
  const bubbles = [];
  const bm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, roughness: 0.05, clearcoat: 1 });
  let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), bm); g.add(b); bubbles.push({ b, x: (r() - .5) * .16, z: (r() - .5) * .16, ph: r(), sz: .004 + r() * .01, sp: .6 + r() * .8 }); }
  const steam = [];
  for (let i = 0; i < 14; i++) { const sp = glowSprite(0xffffff, 0.12); sp.material.opacity = 0; g.add(sp); steam.push({ sp, ph: r(), x: (r() - .5) * .1 }); }
  g.update = (k, t) => {
    bubbles.forEach(o => {
      const u = (t * o.sp + o.ph) % 1;
      o.b.visible = k > 0.05;
      o.b.position.set(o.x * (1 - u * .3), 0.01 + u * 0.15, o.z * (1 - u * .3));
      o.b.scale.setScalar(o.sz * (0.5 + k) * (0.6 + u));
    });
    steam.forEach(o => { const u = (t * .5 + o.ph) % 1; o.sp.position.set(o.x + Math.sin(t * 2 + o.ph * 9) * .03, 0.17 + u * .4, 0); o.sp.material.opacity = k * 0.35 * Math.sin(u * Math.PI); o.sp.scale.setScalar(.08 + u * .2); });
    water.position.y = 0.081 + Math.sin(t * 40) * 0.002 * k;
  };
  g.update(0, 0);
  g.traverse(c => { if (c.isMesh) c.castShadow = true; });
  return g;
}
// Druckanzeige mit Zeiger (setDruck 0..1)
export function gauge() {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#f4f2ec'; x.beginPath(); x.arc(256, 256, 250, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#222'; x.lineWidth = 6;
  for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5; x.beginPath(); x.moveTo(256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200); x.lineTo(256 + Math.cos(a) * (i % 5 ? 175 : 155), 256 + Math.sin(a) * (i % 5 ? 175 : 155)); x.stroke(); }
  x.strokeStyle = '#d8262a'; x.lineWidth = 18; x.beginPath(); x.arc(256, 256, 212, Math.PI * 0.75, Math.PI * 0.95); x.stroke();
  x.fillStyle = '#222'; x.font = 'bold 54px sans-serif'; x.textAlign = 'center'; x.fillText('AIR', 256, 360); x.font = 'bold 34px sans-serif'; x.fillText('PRESSURE', 256, 400);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.2, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 })); g.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 16, 64), new THREE.MeshPhysicalMaterial({ color: 0xc9a227, metalness: 1, roughness: 0.25 })); g.add(rim);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 48), rim.material); back.rotation.x = Math.PI / 2; back.position.z = -0.026; g.add(back);
  const needle = new THREE.Group(); needle.position.z = 0.012; g.add(needle);
  const nm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.17, 0.006), new THREE.MeshStandardMaterial({ color: 0xd8262a, roughness: 0.4 })); nm.position.y = 0.075; needle.add(nm);
  needle.add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 20).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x222222 })));
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.2, 48), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0, clearcoat: 1 })); glass.position.z = 0.02; g.add(glass);
  g.setDruck = (p) => { needle.rotation.z = -(Math.PI * 0.75 + p * Math.PI * 1.5) - Math.PI / 2; };
  g.setDruck(1);
  return g;
}
// Berg (Everest-artig) mit Schneekappe, Hoehe 1
export function mountain() {
  const g = new THREE.Group();
  const geo = new THREE.ConeGeometry(0.75, 1, 9, 6); const p = geo.attributes.position;
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0.49) { p.setX(i, p.getX(i) * (0.85 + 0.3 * r())); p.setZ(i, p.getZ(i) * (0.85 + 0.3 * r())); } }
  geo.computeVertexNormals();
  const rock = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x6b6f78, roughness: 0.9, flatShading: true })); rock.position.y = 0.5; g.add(rock);
  const snow = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.4, 9, 2), new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.7, flatShading: true })); snow.position.y = 0.8; g.add(snow);
  return g;
}
// Passagierflugzeug (stilisiert), Laenge ~1, Nase +x
export function airliner() {
  const g = new THREE.Group();
  const w = new THREE.MeshStandardMaterial({ color: 0xf2f4f7, roughness: 0.4 }), blau = new THREE.MeshStandardMaterial({ color: 0x1f4fbf, roughness: 0.4 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.8, 8, 20), w); body.rotation.z = Math.PI / 2; g.add(body);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.015, 0.9), w); wing.position.set(0.02, -0.02, 0); g.add(wing);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.012), blau); tail.position.set(-0.43, 0.1, 0); g.add(tail);
  const ht = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.3), w); ht.position.set(-0.44, 0.02, 0); g.add(ht);
  for (const sz of [-1, 1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 12), blau); e.rotation.z = Math.PI / 2; e.position.set(0.05, -0.06, sz * 0.2); g.add(e); }
  const stripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.061, 0.78, 8, 20, 1), blau); stripe.rotation.z = Math.PI / 2; stripe.scale.set(1, 1, 0.2); stripe.position.y = -0.01; g.add(stripe);
  return g;
}
// Spucke-Blasen am Mund (Gruppe von kleinen Kugeln)
export function spitBubbles() {
  const g = new THREE.Group(); const list = [];
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, roughness: 0.02, clearcoat: 1 });
  let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 40; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), m); g.add(b); list.push({ b, d: new THREE.Vector3((r() - .5) * .8, .3 + r(), .5 + r()).normalize(), ph: r(), sz: .003 + r() * .008, sp: .4 + r() * .6 }); }
  g.update = (k, t) => list.forEach(o => { const u = (t * o.sp + o.ph) % 1; o.b.visible = k > .05; o.b.position.copy(o.d).multiplyScalar(u * .12 * k); o.b.scale.setScalar(o.sz * (0.4 + u) * k); });
  g.update(0, 0);
  return g;
}
