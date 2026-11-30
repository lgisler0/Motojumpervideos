import * as THREE from 'three';

let s0 = 11;
const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;

// Erde: Ozean, Kontinente als Flecken, Wolken als zweite Kugel
export function earth(r = 10) {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d');
  const grd = x.createLinearGradient(0, 0, 0, 1024); grd.addColorStop(0, '#1d4f8f'); grd.addColorStop(0.5, '#1f66b3'); grd.addColorStop(1, '#1d4f8f');
  x.fillStyle = grd; x.fillRect(0, 0, 2048, 1024);
  s0 = 5;
  const blob = (cx, cy, rr, col, n) => { x.fillStyle = col; for (let i = 0; i < n; i++) { const a = rnd() * 6.28, d = rr * Math.sqrt(rnd()); x.beginPath(); x.ellipse(cx + Math.cos(a) * d * 1.6, cy + Math.sin(a) * d, rr * (0.25 + 0.35 * rnd()), rr * (0.2 + 0.3 * rnd()), rnd() * 3, 0, 6.28); x.fill(); } };
  for (const [cx, cy, rr] of [[420, 330, 110], [560, 640, 90], [1050, 300, 120], [1120, 560, 100], [1450, 330, 160], [1650, 680, 70], [1000, 920, 60]]) {
    blob(cx, cy, rr, '#4f8a3a', 18); blob(cx + 20, cy + 10, rr * 0.6, '#a58a52', 6);
  }
  x.fillStyle = '#f4f8fb'; x.fillRect(0, 0, 2048, 50); x.fillRect(0, 980, 2048, 44);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0 }));
  g.add(ball);
  const cc = document.createElement('canvas'); cc.width = 2048; cc.height = 1024; const y = cc.getContext('2d');
  s0 = 9;
  for (let i = 0; i < 1600; i++) { y.fillStyle = `rgba(255,255,255,${0.15 + 0.4 * rnd()})`; y.beginPath(); y.ellipse(rnd() * 2048, 80 + rnd() * 860, 4 + 22 * rnd(), 2 + 6 * rnd(), rnd() * 0.4, 0, 6.28); y.fill(); }
  const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace;
  const wolken = new THREE.Mesh(new THREE.SphereGeometry(r * 1.008, 96, 64), new THREE.MeshStandardMaterial({ map: ct, transparent: true, depthWrite: false, roughness: 1 }));
  g.add(wolken);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 64, 48), new THREE.ShaderMaterial({
    transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vN=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying vec3 vN; varying vec3 vP; void main(){ float f=pow(clamp(1.0-abs(dot(normalize(-vP),vN)),0.,1.),3.0); gl_FragColor=vec4(0.35,0.65,1.0,1.0)*f*1.4; }',
  }));
  g.add(atm);
  g.userData = { ball, wolken };
  return g;
}

export function stars(n = 1500, r = 70) {
  const p = new Float32Array(n * 3); s0 = 3;
  for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, a = rnd() * 6.28, q = Math.sqrt(1 - u * u); p.set([Math.cos(a) * q * r, u * r, Math.sin(a) * q * r], i * 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false }));
  pts.frustumCulled = false;
  return pts;
}

function panelTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#1b2c5c'; x.fillRect(0, 0, 256, 512); x.strokeStyle = '#8fa6d8'; x.lineWidth = 3;
  for (let i = 0; i <= 256; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.stroke(); }
  for (let j = 0; j <= 512; j += 32) { x.beginPath(); x.moveTo(0, j); x.lineTo(256, j); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Raumstation im Mir-Stil (Laenge entlang x, ca. 6 Einheiten)
export function station() {
  const g = new THREE.Group();
  const weiss = new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.6, metalness: 0.2 });
  const grau = new THREE.MeshStandardMaterial({ color: 0xaeb3ba, roughness: 0.5, metalness: 0.6 });
  const panel = new THREE.MeshStandardMaterial({ map: panelTex(), roughness: 0.35, metalness: 0.5, side: THREE.DoubleSide });
  const zyl = (r, l, m, pos, rot = [0, 0, Math.PI / 2]) => { const z = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 40), m); z.position.set(...pos); z.rotation.set(...rot); g.add(z); return z; };
  zyl(0.55, 3.2, weiss, [0, 0, 0]); zyl(0.7, 1.2, weiss, [-2.0, 0, 0]); zyl(0.45, 0.8, grau, [2.0, 0, 0]);
  const knoten = new THREE.Mesh(new THREE.SphereGeometry(0.6, 32, 24), grau); knoten.position.x = 2.5; g.add(knoten);
  zyl(0.45, 2.6, weiss, [2.5, 1.6, 0], [0, 0, 0]); zyl(0.45, 2.6, weiss, [2.5, 0, 1.6], [Math.PI / 2, 0, 0]);
  for (const [px, py, pz, ry] of [[0, 0, 0, 0], [-2.0, 0, 0, 0], [2.5, 2.4, 0, 0]]) {
    for (const sg of [1, -1]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 3.2), panel); p.position.set(px, py, pz + sg * 2.4); p.rotation.set(Math.PI / 2, 0, ry); g.add(p);
      zyl(0.03, 1.8, grau, [px, py, pz + sg * 1.2], [Math.PI / 2, 0, 0]);
    }
  }
  // Fenster-Reihe
  const fen = new THREE.MeshStandardMaterial({ color: 0x1a2230, roughness: 0.1, metalness: 0.8, emissive: 0xffcc88, emissiveIntensity: 0.25 });
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), fen); f.position.set(-1 + i * 0.6, 0.2, 0.552); g.add(f); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// Landekapsel (Sojus-Abstiegsmodul), Hoehe ca. 2.1, Hauptachse y
export function soyuz() {
  const g = new THREE.Group();
  const pts = [[0, 0], [1.05, 0.02], [1.12, 0.18], [1.08, 0.55], [0.92, 1.25], [0.65, 1.85], [0.4, 2.08], [0, 2.1]].map(([r, y]) => new THREE.Vector2(r, y));
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#6b5a48'; x.fillRect(0, 0, 512, 512); s0 = 17;
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${30 + 40 * rnd()},${25 + 30 * rnd()},${20 + 20 * rnd()},${0.3 * rnd()})`; x.fillRect(rnd() * 512, rnd() * 512, 2 + 30 * rnd(), 2 + 8 * rnd()); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, metalness: 0.2 }));
  g.add(body);
  const lukeM = new THREE.MeshStandardMaterial({ color: 0x3a342e, roughness: 0.7, metalness: 0.4 });
  const luke = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 32), lukeM); luke.position.y = 2.12; g.add(luke);
  const fen = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), new THREE.MeshStandardMaterial({ color: 0x111820, roughness: 0.1, metalness: 0.9 }));
  fen.position.set(0, 1.2, 0.98); fen.rotation.x = -0.35; g.add(fen);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { luke };
  return g;
}

// Fallschirm flach am Boden (orange/weiss)
export function parachute() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const x = c.getContext('2d');
  for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#f4f1ea' : '#f07a1e'; x.fillRect(i * 64, 0, 64, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(9, 5, 40, 20);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i); p.setZ(i, 0.12 * Math.sin(X * 2.1) * Math.cos(Y * 1.7) + 0.08 * Math.sin(X * 5 + Y * 3) + 0.05); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.castShadow = true;
  return m;
}

// Klappstuhl, Sitzhoehe 0.46, Lehne zur -z Seite
export function chair() {
  const g = new THREE.Group();
  const holz = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.7 });
  const met = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.4, metalness: 0.8 });
  const sitz = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.42), holz); sitz.position.y = 0.46; g.add(sitz);
  const lehne = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.03), holz); lehne.position.set(0, 0.8, -0.2); g.add(lehne);
  for (const [x, z] of [[-0.21, -0.19], [0.21, -0.19], [-0.21, 0.19], [0.21, 0.19]]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, z < 0 ? 0.95 : 0.46, 10), met); b.position.set(x, z < 0 ? 0.475 : 0.23, z); g.add(b);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// Knochen; update(k): k 0 = gesund, 1 = viele Poren, blasser
export function bone() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.55 });
  const schaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.3, 32), mat); g.add(schaft);
  for (const y of [0.68, -0.68]) for (const x of [0.11, -0.11]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 24), mat); k.position.set(x, y, 0); g.add(k); }
  const poren = []; s0 = 23;
  const pm = new THREE.MeshStandardMaterial({ color: 0x7b6a55, roughness: 0.9 });
  for (let i = 0; i < 90; i++) {
    const a = rnd() * 6.28, y = (rnd() - 0.5) * 1.25;
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.012 + 0.018 * rnd(), 10, 8), pm);
    p.position.set(Math.cos(a) * 0.105, y, Math.sin(a) * 0.105); p.scale.z = 0.4; p.lookAt(0, y, 0); p.userData.th = rnd();
    g.add(p); poren.push(p);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.update = (k) => { poren.forEach(p => { p.visible = p.userData.th < k; }); mat.color.setRGB(0.95 - 0.12 * k, 0.92 - 0.12 * k, 0.85 - 0.1 * k); };
  return g;
}

// Steppe
export function steppe() {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#b9a874'; x.fillRect(0, 0, 1024, 1024); s0 = 31;
  for (let i = 0; i < 5000; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(140,130,80,0.35)' : 'rgba(215,200,150,0.35)'; x.fillRect(rnd() * 1024, rnd() * 1024, 2 + 6 * rnd(), 1 + 3 * rnd()); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(20, 20);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
  b.rotation.x = -Math.PI / 2; b.receiveShadow = true; g.add(b);
  return g;
}
