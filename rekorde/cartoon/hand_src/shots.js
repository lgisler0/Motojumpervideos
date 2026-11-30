import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite } from './props.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

export const DURATION = 27.2;

export const CAPTIONS = [
  [0.00, 'If you walked'], [0.42, 'on your hands'], [1.68, 'how far could you get?'], [3.06, '10 meters?'], [3.86, 'Maybe 20?'],
  [5.00, 'In 1900'], [6.22, 'Johann Hurlinger'], [6.90, 'left Vienna'], [8.00, 'Upside down'], [9.30, '10 hours a day'],
  [10.60, 'through villages'], [11.98, 'over hills'], [12.92, 'in rain and sun'], [14.48, 'Most people'],
  [14.88, "can't last a single minute"], [16.26, 'like that'], [17.06, 'But he kept going'], [17.82, 'for 55 days'],
  [19.14, 'all the way to Paris'], [21.10, '1,400 km'], [22.62, 'on his hands'], [24.64, 'Nobody has ever'],
  [25.68, 'walked farther that way', 26.8],
];
export const FADES = [[16.90, 17.02, 17.08, 17.20]];

let S = 1; const rnd = () => (S = (S * 16807) % 2147483647) / 2147483647;
const TAG = [0x3f86d6, 0x86bdea, 0xdfeef6];
function himmel(scene, top, mid, hor, floor = 0x5d7a3e) {
  const u = scene.userData.sky.material.uniforms;
  u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(floor);
}
function wiese(scene, farbe = '#5f8a3c') {
  scene.children.forEach(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; });
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = farbe; x.fillRect(0, 0, 512, 512); S = 7;
  for (let i = 0; i < 4000; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(40,80,30,0.45)' : 'rgba(140,170,80,0.35)'; x.fillRect(rnd() * 512, rnd() * 512, 2, 3 + 4 * rnd()); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 40);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); b.rotation.x = -Math.PI / 2; b.receiveShadow = true; scene.add(b);
  return b;
}
function weg(scene, laenge = 150, breite = 2.4, farbe = 0xb39b72) {
  const w = new THREE.Mesh(new THREE.PlaneGeometry(laenge, breite), new THREE.MeshStandardMaterial({ color: farbe, roughness: 1 })); w.rotation.x = -Math.PI / 2; w.position.y = 0.01; w.receiveShadow = true; scene.add(w); return w;
}
function haus(farbe, b = 4, h = 5, t = 4) {
  const g = new THREE.Group();
  const k = new THREE.Mesh(new THREE.BoxGeometry(b, h, t), new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.85 })); k.position.y = h / 2; g.add(k);
  const dachG = new THREE.CylinderGeometry(0.01, b * 0.72, 1.8, 4, 1); const dach = new THREE.Mesh(dachG, new THREE.MeshStandardMaterial({ color: 0x8a3a2a, roughness: 0.8 })); dach.rotation.y = Math.PI / 4; dach.scale.z = t / b; dach.position.y = h + 0.9; g.add(dach);
  const fm = new THREE.MeshStandardMaterial({ color: 0x2a3440, roughness: 0.3 });
  for (let i = 0; i < Math.floor(h / 1.6); i++) for (let j = -1; j <= 1; j += 2) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.8), fm); f.position.set(j * b * 0.25, 1.2 + i * 1.5, t / 2 + 0.01); g.add(f); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
function kirche() {
  const g = haus(0xe8e0cc, 4, 9, 4);
  const turm = new THREE.Mesh(new THREE.ConeGeometry(1.4, 7, 8), new THREE.MeshStandardMaterial({ color: 0x3c5a4a, roughness: 0.6, metalness: 0.3 })); turm.position.y = 13.5; g.add(turm);
  return g;
}
function eiffel() {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x6e5638, roughness: 0.7, metalness: 0.3, wireframe: false });
  const teile = [[6, 3.2, 6, 0], [3.2, 1.6, 8, 6.4], [1.6, 0.25, 13, 14.8]];
  for (const [r1, r2, h, y] of teile) { const f = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, h, 4, 1, true), m); f.material.side = THREE.DoubleSide; f.position.y = y + h / 2; f.rotation.y = Math.PI / 4; g.add(f); }
  for (const y of [6.2, 14.4]) { const p = new THREE.Mesh(new THREE.BoxGeometry(y < 10 ? 5.2 : 2.6, 0.5, y < 10 ? 5.2 : 2.6), m); p.position.y = y; g.add(p); }
  const bogen = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.35, 8, 24, Math.PI), m); bogen.position.set(0, 2.2, 4.2); g.add(bogen);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function mann() {
  const h = makeHuman('pilot');
  const hutM = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.6 });
  const hut = new THREE.Group();
  const kr = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.01, 32), hutM); hut.add(kr);
  const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 32), hutM); kn.position.y = 0.035; hut.add(kn);
  hut.position.set(0, 0.14, 0); h.j.head.add(hut); h.hut = hut;
  return h;
}
// Handstand-Gehen: Figur kopfueber, laeuft in Richtung heading (0 = +x)
function handGehen(h, x, z, heading, p, boden = 0, zittern = 0) {
  const s = Math.sin(p);
  const zt = zittern ? 0.04 * Math.sin(p * 13) * zittern : 0;
  h.setPose({
    lSh: [-Math.PI + 0.22 * s + zt, 0, 0.12], rSh: [-Math.PI - 0.22 * s - zt, 0, -0.12], lEl: [-0.08, 0, 0], rEl: [-0.08, 0, 0],
    lWr: [-1.2, 0, 0], rWr: [-1.2, 0, 0], chest: [0.05, 0, 0.04 * s], neck: [0.55, 0, 0],
    lHip: [0.35 + 0.08 * s, 0, 0.05], rHip: [0.35 - 0.08 * s, 0, -0.05], lKn: [0.75, 0, 0], rKn: [0.85, 0, 0], lAn: [0.5, 0, 0], rAn: [0.5, 0, 0],
  });
  h.root.rotation.order = 'YXZ'; h.root.rotation.set(Math.PI - 0.12, heading - Math.PI / 2, 0.03 * Math.sin(p * 0.5));
  h.root.position.set(x, 3, z); h.root.updateMatrixWorld(true);
  const a = h.j.lWr.getWorldPosition(V(0, 0, 0)), b = h.j.rWr.getWorldPosition(V(0, 0, 0));
  h.root.position.y = 3 - (Math.min(a.y, b.y) - boden - 0.07);
  h.hut.visible = false;
}
function mitte(h) { h.root.updateMatrixWorld(true); return h.j.pelvis.getWorldPosition(V(0, 0, 0)); }
function stehend(h, t, extra = {}) {
  const p = { lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], ...extra };
  p.chest = [Math.sin(t * 1.6) * 0.012 + (extra.chest?.[0] || 0), 0, 0];
  h.setPose(p);
}
function baeume(scene, n = 40, r0 = 8, r1 = 50) {
  S = 13; const st = new THREE.MeshStandardMaterial({ color: 0x5a4030 }), lb = [0x3f7a35, 0x4f8a3c, 0x2f6a2a].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 1 }));
  for (let i = 0; i < n; i++) { const a = rnd() * 6.28, d = r0 + rnd() * (r1 - r0); const x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(z) < 3) continue; const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 2, 6), st); s.position.y = 1; g.add(s); const k = new THREE.Mesh(new THREE.SphereGeometry(1.2 + rnd(), 10, 8), lb[i % 3]); k.position.y = 2.6; g.add(k); g.position.set(x, 0, z); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(g); }
}

// ============ 1: 10 Meter? 20? ... und faellt ============
function shot1({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-4, 8, 6], sun: 2.6 });
  himmel(scene, ...TAG); wiese(scene); weg(scene); baeume(scene);
  const man = mann(); scene.add(man.root);
  const c = cam(38);
  return {
    scene, camera: c,
    update(t) {
      const fall = smooth(range(t, 4.1, 4.7));
      const x = Math.min(t, 4.1) * 0.7 - 1.5;
      if (fall <= 0) handGehen(man, x, 0, 0, t * 6, 0, smooth(range(t, 2.8, 4.1)));
      else {
        handGehen(man, x, 0, 0, 4.1 * 6, 0, 1);
        man.root.rotation.x = Math.PI - 0.12 - 1.6 * fall; man.root.position.y = lerp(man.root.position.y, 0.35, fall);
      }
      man.setMouth(0.2 + 0.4 * smooth(range(t, 3.0, 4.2)));
      const m = mitte(man);
      place(c, [m.x + 0.8, 1.1, m.z + 4.4], [m.x, 0.9, m.z]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 2: Wien, er geht kopfueber los ============
function shot2({ makeStage }) {
  const scene = makeStage({ shadowSize: 10, sunDir: [-6, 9, 6], sun: 2.6 });
  himmel(scene, ...TAG); wiese(scene, '#8e8a7e'); weg(scene, 150, 6, 0xa99c84);
  const farben = [0xe9d8b0, 0xd6c3a0, 0xf0e6d2, 0xcfb88f, 0xe2cfa8];
  for (let i = 0; i < 9; i++) { const hs = haus(farben[i % 5], 5, 6 + (i % 3) * 2, 4.5); hs.position.set(-24 + i * 5.6, 0, -6); scene.add(hs);  }
  const k = kirche(); k.position.set(-8, 0, -14); scene.add(k);
  const man = mann(); scene.add(man.root);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const kopf = smooth(range(t, 0.8, 1.8));
      const x = -6 + Math.max(0, t - 1.6) * 0.8;
      if (kopf < 1) {
        stehend(man, t, { lSh: [-3.0 * kopf, 0, 0.12], rSh: [-3.0 * kopf, 0, -0.12] });
        man.root.rotation.set(0, Math.PI / 2, 0); man.root.position.set(-6, 0, 0); man.hut.visible = kopf < 0.5;
        man.root.rotation.order = 'YXZ'; man.root.rotation.x = 0;
        if (kopf > 0.5) { handGehen(man, -6, 0, 0, 0, 0); }
      } else handGehen(man, x, 0, 0, (t - 1.6) * 6, 0);
      const kk = easeInOut(range(t, 0, 4.3));
      place(c, [lerp(-1, 2, kk), lerp(2.0, 1.6, kk), lerp(9, 6, kk)], [lerp(-6, -3, kk), lerp(3, 1.2, kk), 0]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 3: 10 Stunden am Tag: Sonne zieht (Zeitraffer) ============
function shot3({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-4, 8, 6], sun: 2.6 });
  wiese(scene); weg(scene); baeume(scene);
  const sonne = glowSprite(0xfff0b0, 6); scene.add(sonne);
  const man = mann(); scene.add(man.root);
  const key = scene.userData.key;
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const u = t / 1.3;
      const a = lerp(0.15, Math.PI - 0.15, u);
      sonne.position.set(Math.cos(a) * -40, Math.sin(a) * 28, -50);
      key.position.set(Math.cos(a) * -8, Math.sin(a) * 8 + 1, 4);
      const abend = Math.max(0, Math.abs(u - 0.5) * 2 - 0.5) * 2;
      himmel(scene, 0x3f86d6, new THREE.Color(0x86bdea).lerp(new THREE.Color(0xe39a62), abend).getHex(), new THREE.Color(0xdfeef6).lerp(new THREE.Color(0xffc07a), abend).getHex());
      const x = t * 0.8;
      handGehen(man, x, 0, 0, t * 6, 0);
      place(c, [x + 0.5, 1.6, 6.5], [x, 2.5, -10]);
      return { bloom: 0.6 };
    },
  };
}

// ============ 4: durch Doerfer ============
function shot4({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-4, 8, 6], sun: 2.6 });
  himmel(scene, ...TAG); wiese(scene); weg(scene);
  const farben = [0xf2e6c8, 0xe8d0a8, 0xf6efe0, 0xd9c095];
  for (let i = 0; i < 8; i++) { const hs = haus(farben[i % 4], 3.5, 3.5, 3.5); hs.position.set(-6 + i * 5, 0, -5 - (i % 2) * 2); scene.add(hs); }
  const man = mann(); scene.add(man.root);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const x = t * 0.9;
      handGehen(man, x, 0, 0, t * 6, 0);
      place(c, [x + lerp(-3, 2, t / 1.38), 1.5, 5], [x + 0.5, 1.2, -2]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 5: ueber Huegel ============
function shot5({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-4, 8, 6], sun: 2.6 });
  himmel(scene, ...TAG);
  scene.children.forEach(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; });
  const h = (x) => 0.25 * x; // Steigung
  const geo = new THREE.PlaneGeometry(150, 150, 60, 60); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, h(p.getX(i)) + 2 * Math.sin(p.getZ(i) * 0.08) * Math.min(1, Math.abs(p.getZ(i)) / 10));
  geo.computeVertexNormals();
  const b = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x5f8a3c, roughness: 1 })); b.receiveShadow = true; scene.add(b);
  const man = mann(); scene.add(man.root);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const x = t * 0.6;
      handGehen(man, x, 0, 0, t * 5, h(x));
      const m = mitte(man);
      place(c, [m.x - 0.2, m.y - 0.3, m.z + 4.8], [m.x, m.y - 0.2, m.z]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 6: Regen, dann Sonne ============
function shot6({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-4, 8, 6], sun: 2.6 });
  wiese(scene); weg(scene); baeume(scene);
  const n = 700, pos = new Float32Array(n * 6); S = 5; const data = []; for (let i = 0; i < n; i++) data.push([(rnd() - 0.5) * 14, rnd() * 8, (rnd() - 0.5) * 10]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const regen = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xc6d2e0, transparent: true, opacity: 0.55 })); regen.frustumCulled = false; scene.add(regen);
  const man = mann(); scene.add(man.root);
  const key = scene.userData.key;
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const sonnig = smooth(range(t, 0.6, 1.0));
      himmel(scene, new THREE.Color(0x2a3240).lerp(new THREE.Color(0x3f86d6), sonnig).getHex(), new THREE.Color(0x4a5464).lerp(new THREE.Color(0x86bdea), sonnig).getHex(), new THREE.Color(0x6a7482).lerp(new THREE.Color(0xdfeef6), sonnig).getHex());
      key.intensity = lerp(0.7, 2.8, sonnig);
      regen.material.opacity = 0.55 * (1 - sonnig);
      data.forEach(([x, y0, z], i) => { const y = 8 - ((8 - y0 + t * 12) % 8); pos.set([x + 0.08, y, z, x, y - 0.4, z], i * 6); }); geo.attributes.position.needsUpdate = true;
      const x = t * 0.8;
      handGehen(man, x, 0, 0, t * 6, 0);
      place(c, [x - 1.5, 1.4, 4.5], [x, 1.0, 0]);
      return { bloom: 0.3 + 0.3 * sonnig };
    },
  };
}

// ============ 7: Nahaufnahme kopfueber, Arme zittern ============
function shot7({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-4, 8, 6], sun: 2.6 });
  himmel(scene, ...TAG); wiese(scene); weg(scene); baeume(scene);
  const man = mann(); scene.add(man.root);
  const tropfen = []; for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, roughness: 0.1, transparent: true, opacity: 0.85 })); scene.add(d); tropfen.push(d); }
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const x = t * 0.3;
      handGehen(man, x, 0, 0, t * 3, 0, 2.5);
      man.setMouth(0.25 + 0.15 * Math.sin(t * 9));
      man.root.updateMatrixWorld(true);
      const kopf = man.j.head.getWorldPosition(V(0, 0, 0));
      tropfen.forEach((d, i) => { const u = (t * 1.3 + i / 6) % 1; d.position.set(kopf.x + (i - 3) * 0.03, kopf.y - 0.06 - u * kopf.y, kopf.z + 0.05); d.visible = u < 0.9; });
      const kk = easeOut(range(t, 0, 2.58));
      place(c, [kopf.x + lerp(2.2, 1.5, kk), kopf.y + 0.02, kopf.z + 0.6], [kopf.x, kopf.y + 0.22, kopf.z]);
      return { bloom: 0.3, dof: { focus: 1.3, aperture: 0.02, maxblur: 0.012 } };
    },
  };
}

// ============ 8: 55 Tage bis Paris: Eiffelturm waechst ============
function shot8({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-6, 5, 8], sun: 2.4 });
  himmel(scene, 0x3a6ab8, 0xe8a070, 0xffd8a0); wiese(scene); weg(scene, 150, 2.4);
  const ef = eiffel(); ef.position.set(48, 0, -20); ef.scale.setScalar(1.6); scene.add(ef);
  const man = mann(); scene.add(man.root);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const x = t * 0.8;
      handGehen(man, x, 0, 0, t * 6, 0);
      const kk = easeInOut(range(t, 0, 4.04));
      place(c, [x - lerp(5, 3, kk), lerp(1.4, 1.2, kk), lerp(3.5, 2.2, kk)], [x + 10, lerp(3, 6, kk), -6]);
      return { bloom: 0.6 };
    },
  };
}

// ============ 9: Karte Wien -> Paris ============
function shot9({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-2, 8, 4], sun: 2.6 });
  himmel(scene, 0x2a2420, 0x2a2420, 0x2a2420, 0x2a2420);
  scene.children.forEach(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; });
  const c2 = document.createElement('canvas'); c2.width = 1024; c2.height = 1536; const x = c2.getContext('2d');
  x.fillStyle = '#e9dcb8'; x.fillRect(0, 0, 1024, 1536);
  x.fillStyle = '#d4c49a'; S = 19; for (let i = 0; i < 60; i++) { x.beginPath(); x.ellipse(rnd() * 1024, rnd() * 1536, 40 + 80 * rnd(), 20 + 50 * rnd(), rnd() * 3, 0, 6.28); x.fill(); }
  x.strokeStyle = '#8fb0c8'; x.lineWidth = 8; x.beginPath(); x.moveTo(980, 980); x.bezierCurveTo(800, 900, 700, 1000, 520, 940); x.stroke();
  x.strokeStyle = '#8a7a58'; x.lineWidth = 3; x.strokeRect(20, 20, 984, 1496);
  const tex = new THREE.CanvasTexture(c2); tex.colorSpace = THREE.SRGBColorSpace;
  const karte = new THREE.Mesh(new THREE.PlaneGeometry(4, 6), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })); karte.rotation.x = -Math.PI / 2; scene.add(karte);
  const wien = V(1.1, 0.02, 0.4), paris = V(-1.2, 0.02, -1.0);
  const punkte = [wien, paris].map(p => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 24), new THREE.MeshStandardMaterial({ color: 0xc0392b })); s.position.copy(p); scene.add(s); return s; });
  const kurve = new THREE.CatmullRomCurve3([wien, V(0.6, 0.02, 0.1), V(0.1, 0.02, 0.0), V(-0.5, 0.02, -0.5), paris]);
  const linie = new THREE.Mesh(new THREE.TubeGeometry(kurve, 100, 0.025, 6, false), new THREE.MeshStandardMaterial({ color: 0x2a2a2a })); scene.add(linie);
  const ic = linie.geometry.index.count;
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const k = smooth(range(t, 0.2, 2.6));
      linie.geometry.setDrawRange(0, Math.floor(ic * k / 6) * 6);
      punkte[1].scale.setScalar(1 + 0.6 * Math.max(0, 1 - Math.abs(t - 2.7) * 3));
      place(c, [0.2, lerp(6.5, 6.0, t / 3.54), 3.0], [0, 0, -0.3]);
      return { bloom: 0.2 };
    },
  };
}

// ============ 10: unter dem Eiffelturm: auf die Fuesse, Verbeugung; Kamera hoch ============
function shot10({ makeStage }) {
  const scene = makeStage({ shadowSize: 10, sunDir: [-6, 6, 8], sun: 2.4 });
  himmel(scene, 0x3a6ab8, 0xe8a070, 0xffd8a0); wiese(scene); weg(scene, 150, 2.4);
  const ef = eiffel(); ef.position.set(8, 0, -8); scene.add(ef);
  const man = mann(); scene.add(man.root);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const flip = smooth(range(t, 0.2, 0.8));
      if (flip < 0.5) { handGehen(man, 0, 0, 0, t * 6, 0); man.root.rotation.x = Math.PI - 0.12 + flip * 2 * 1.4; }
      else {
        man.root.rotation.order = 'YXZ'; man.root.rotation.set(0, Math.PI / 2 - 0.6, 0); man.root.position.set(0.3, 0, 0);
        const bow = smooth(range(t, 0.9, 1.3)) * (1 - smooth(range(t, 1.6, 2.0)));
        stehend(man, t, { chest: [0.7 * bow, 0, 0], rSh: [-0.6 * bow, 0, -0.3], rEl: [-1.2 * bow, 0, 0] });
        man.hut.visible = true;
        man.setMouth(0.15);
      }
      const hoch = easeIn(range(t, 1.6, 2.56));
      place(c, [lerp(2.6, 4, hoch), lerp(1.4, 12, hoch), lerp(4.5, 10, hoch)], [lerp(0.8, 6, hoch), lerp(1.0, 18, hoch), lerp(0, -8, hoch)]);
      return { bloom: 0.5 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 5.0, build: shot1 },
  { start: 5.0, end: 9.3, build: shot2 },
  { start: 9.3, end: 10.6, build: shot3 },
  { start: 10.6, end: 11.98, build: shot4 },
  { start: 11.98, end: 12.92, build: shot5 },
  { start: 12.92, end: 14.48, build: shot6 },
  { start: 14.48, end: 17.06, build: shot7 },
  { start: 17.06, end: 21.1, build: shot8 },
  { start: 21.1, end: 24.64, build: shot9 },
  { start: 24.64, end: DURATION + 1, build: shot10 },
];
