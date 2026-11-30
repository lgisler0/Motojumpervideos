import * as THREE from 'three';
import { glowSprite } from './props.js';

let s0 = 7;
const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;

// Kommandokapsel: Spitze +y, Hitzeschild unten (-y). Hoehe ca. 1.0, Radius 1.0
export function commandModule() {
  const g = new THREE.Group();
  const huelle = new THREE.MeshPhysicalMaterial({ color: 0xd9dcdf, metalness: 0.75, roughness: 0.3, clearcoat: 0.4 });
  const kegel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 1.0, 0.95, 64, 1, true), huelle); kegel.position.y = 0.475; g.add(kegel);
  const spitze = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.14, 32), new THREE.MeshStandardMaterial({ color: 0x5a5e63, metalness: 0.6, roughness: 0.4 })); spitze.position.y = 1.02; g.add(spitze);
  const schildMat = new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.8, metalness: 0.1, emissive: 0xff5a10, emissiveIntensity: 0 });
  const schild = new THREE.Mesh(new THREE.SphereGeometry(2.4, 64, 16, 0, Math.PI * 2, Math.PI - 0.43, 0.43), schildMat);
  schild.position.y = 2.18; // Rand bei y = 0, Boden bei -0.22
  g.add(schild);
  const fen = new THREE.MeshStandardMaterial({ color: 0x0c1118, roughness: 0.05, metalness: 0.9, emissive: 0xffd9a0, emissiveIntensity: 0.15 });
  for (const a of [-0.45, 0, 0.45]) {
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.07, 20), fen);
    const r = 0.62; f.position.set(Math.sin(a) * r, 0.42, Math.cos(a) * r); f.lookAt(Math.sin(a) * 3, 0.42 + 1.6, Math.cos(a) * 3); g.add(f);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // Glut am Hitzeschild
  const glut = glowSprite(0xff7a2a, 4.2); glut.position.y = -0.2; glut.material.opacity = 0; g.add(glut);
  const trailMat = new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const trail = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.2, 6, 48, 1, true), trailMat); trail.position.y = 2.6; g.add(trail);
  const trail2 = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 0.4, 4, 48, 1, true), trailMat.clone()); trail2.material.color.set(0xffd08a); trail2.position.y = 1.6; g.add(trail2);
  g.setHitze = (k, t) => {
    schildMat.emissiveIntensity = 2.2 * k;
    glut.material.opacity = 0.9 * k; glut.scale.setScalar(4.2 + 0.4 * Math.sin(t * 30));
    trail.material.opacity = 0.35 * k * (0.85 + 0.15 * Math.sin(t * 47)); trail2.material.opacity = 0.25 * k;
  };
  g.setHitze(0, 0);
  return g;
}

// Servicemodul unterhalb (y negativ), mit Duese
export function serviceModule() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xe6e6e0, metalness: 0.5, roughness: 0.4 });
  const z = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.9, 64), m); z.position.y = -1.05; g.add(z);
  const band = new THREE.MeshStandardMaterial({ color: 0x3b3f45, metalness: 0.6, roughness: 0.4 });
  for (const y of [-0.3, -1.8]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.01, 1.01, 0.12, 64), band); b.position.y = y; g.add(b); }
  const duese = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.7, 1.1, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0x6b6e73, metalness: 0.8, roughness: 0.35, side: THREE.DoubleSide }));
  duese.position.y = -2.55; g.add(duese);
  const ant = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.05), band); ant.position.set(1.4, -1.6, 0); g.add(ant);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), band); arm.rotation.z = Math.PI / 2; arm.position.set(1.15, -1.6, 0); g.add(arm);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

export function moon(r = 10) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#a7a7a4'; x.fillRect(0, 0, 2048, 1024); s0 = 13;
  for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(80,80,84,0.45)'; x.beginPath(); x.ellipse(rnd() * 2048, 150 + rnd() * 700, 80 + 160 * rnd(), 60 + 100 * rnd(), rnd() * 3, 0, 6.28); x.fill(); }
  for (let i = 0; i < 500; i++) {
    const cx = rnd() * 2048, cy = rnd() * 1024, r2 = 3 + 22 * rnd() ** 2;
    x.fillStyle = 'rgba(60,60,62,0.35)'; x.beginPath(); x.arc(cx, cy, r2, 0, 6.28); x.fill();
    x.strokeStyle = 'rgba(230,230,226,0.4)'; x.lineWidth = 1.5; x.beginPath(); x.arc(cx - 1, cy - 1, r2, 3.6, 5.6); x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
}

// Drei Fallschirme; setOffen(k)
export function chutes() {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d');
  for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#f6f3ec' : '#d7472f'; x.fillRect(i * 64, 0, 64, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide });
  const linie = new THREE.LineBasicMaterial({ color: 0x555555 });
  const schirme = [];
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2;
    const s = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.6, 32, 12, 0, Math.PI * 2, 0, 1.25), mat); dome.scale.y = 0.6; s.add(dome);
    s.position.set(Math.cos(a) * 1.7, 6.2, Math.sin(a) * 1.7); s.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
    g.add(s); schirme.push(s);
    const pts = [];
    for (let k = 0; k < 8; k++) { const b = k / 8 * Math.PI * 2; const rand = new THREE.Vector3(Math.cos(b) * 1.5, 0.45, Math.sin(b) * 1.5).applyEuler(s.rotation).add(s.position); pts.push(rand, new THREE.Vector3(0, 1.05, 0)); }
    const geo = new THREE.BufferGeometry().setFromPoints(pts); const l = new THREE.LineSegments(geo, linie); g.add(l); s.userData.l = l;
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.setOffen = (k) => schirme.forEach((s, i) => { const q = Math.max(0.01, k); s.scale.set(q, Math.max(0.01, k * (1.4 - 0.4 * k)), q); s.userData.l.visible = k > 0.05; s.userData.l.scale.setScalar(1); });
  return g;
}

export function ocean() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#1d5f8e'; x.fillRect(0, 0, 512, 512); s0 = 41;
  for (let i = 0; i < 900; i++) { x.strokeStyle = `rgba(${rnd() < 0.5 ? '120,180,220' : '20,60,100'},0.35)`; x.lineWidth = 1 + 2 * rnd(); const px = rnd() * 512, py = rnd() * 512; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 8, py - 4, px + 16 + 20 * rnd(), py); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 30);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshStandardMaterial({ map: t, roughness: 0.25, metalness: 0.1 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  return m;
}

// Spritzer; update(k) mit k 0..1 Zeit seit Aufprall
export function splash() {
  const g = new THREE.Group();
  const wm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, transparent: true, opacity: 0.9 });
  const tropfen = []; s0 = 51;
  for (let i = 0; i < 120; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.06 + 0.1 * rnd(), 10, 8), wm); g.add(d); const a = rnd() * 6.28; tropfen.push({ d, vx: Math.cos(a) * (1 + 3 * rnd()), vz: Math.sin(a) * (1 + 3 * rnd()), vy: 3 + 5 * rnd() }); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 12, 64), wm.clone()); ring.rotation.x = Math.PI / 2; g.add(ring);
  g.update = (k) => {
    const tt = k * 1.4;
    tropfen.forEach(o => { o.d.visible = k > 0 && k < 1; o.d.position.set(o.vx * tt, Math.max(0, o.vy * tt - 4.9 * tt * tt), o.vz * tt); });
    ring.visible = k > 0; ring.scale.setScalar(1.1 + 3 * k); ring.material.opacity = 0.9 * (1 - k);
  };
  g.update(0);
  return g;
}

// Bogen ueber eine Kugel von a nach b (Einheitsvektoren), r Radius
export function bogen(a, b, r, hoehe = 0.25) {
  const pts = [];
  for (let i = 0; i <= 64; i++) { const u = i / 64; const p = a.clone().lerp(b, u).normalize().multiplyScalar(r * (1 + hoehe * Math.sin(Math.PI * u))); pts.push(p); }
  return new THREE.CatmullRomCurve3(pts);
}
