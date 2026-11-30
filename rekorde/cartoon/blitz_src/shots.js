import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite } from './props.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

export const DURATION = 25.2;

export const CAPTIONS = [
  [0.00, 'If lightning hit you'], [1.28, 'about 300 million volts'], [3.02, 'would rush through your body'],
  [4.18, 'in a split second'], [5.68, 'Most people are never hit'], [7.20, 'not even once'], [8.54, 'Roy Sullivan'],
  [9.32, 'a park ranger in Virginia'], [10.82, 'was hit in 1942'], [12.64, 'Then again'], [13.72, 'And again'],
  [14.92, 'Once it even set'], [15.88, 'his hair on fire'], [17.34, 'Seven times'], [17.98, 'in 35 years'],
  [19.74, 'But he survived'], [20.36, 'every single one'], [22.08, 'Nobody has ever'], [23.08, 'survived more'],
  [23.78, 'lightning strikes', 24.8],
];
export const FADES = [[19.58, 19.70, 19.76, 19.88]];

// Zeitpunkte der 7 Einschlaege (globale Zeit) fuer die Zaehler-Blitze
const TREFFER = [11.3, 12.88, 13.86, 15.0, 17.4, 17.95, 18.5];

let S = 1; const rnd = () => (S = (S * 16807) % 2147483647) / 2147483647;

const STAND = {
  lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0],
  lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07],
};
function pose(h, t, extra = {}) {
  const p = { ...STAND, ...extra };
  p.chest = [Math.sin(t * 1.6) * 0.012 + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0];
  h.setPose(p);
}
function gehen(p) {
  const s = Math.sin(p);
  return {
    lHip: [-0.4 * s, 0, 0.07], rHip: [0.4 * s, 0, -0.07],
    lKn: [0.1 + 0.6 * Math.max(0, Math.sin(p + 1.4)), 0, 0], rKn: [0.1 + 0.6 * Math.max(0, Math.sin(p + 1.4 + Math.PI)), 0, 0],
    lSh: [0.35 * s, 0, 0.14], rSh: [-0.35 * s, 0, -0.14], lEl: [-0.35, 0, 0], rEl: [-0.35, 0, 0], lAn: [0, 0, 0], rAn: [0, 0, 0],
  };
}

// ---------- Bausteine ----------
function sturmHimmel(scene, k = 1) {
  const u = scene.userData.sky.material.uniforms;
  u.top.value.set(0x1c2230).lerp(new THREE.Color(0x4a6f9e), 1 - k);
  u.mid.value.set(0x3a4252).lerp(new THREE.Color(0x8cb2dc), 1 - k);
  u.horizon.value.set(0x5d6573).lerp(new THREE.Color(0xd5e4f0), 1 - k);
  u.floorC.value.set(0x2a3226);
}
function wolken(scene, y = 16, n = 70, farbe = 0x3d4350) {
  const g = new THREE.Group(); S = 3;
  const m = new THREE.MeshStandardMaterial({ color: farbe, roughness: 1 });
  for (let i = 0; i < n; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(2.5 + rnd() * 4, 16, 12), m);
    p.position.set((rnd() - 0.5) * 90, y + rnd() * 3, (rnd() - 0.5) * 90 - 10); p.scale.y = 0.55; g.add(p);
  }
  scene.add(g); return g;
}
function hoehe(x, z) { const d = Math.hypot(x, z); return d < 7 ? 0 : -Math.min(8, (d - 7) * 0.22) + 0.6 * Math.sin(x * 0.15) * Math.cos(z * 0.13) * Math.min(1, (d - 7) / 6); }
function landschaft(scene) {
  const geo = new THREE.PlaneGeometry(150, 150, 120, 120); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hoehe(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#4c6b34'; x.fillRect(0, 0, 512, 512); S = 7;
  for (let i = 0; i < 4000; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(40,70,30,0.5)' : 'rgba(110,140,70,0.4)'; x.fillRect(rnd() * 512, rnd() * 512, 2, 3 + 4 * rnd()); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 40);
  const b = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); b.receiveShadow = true; scene.add(b);
  // Baeume
  S = 11;
  const stamm = new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: 1 });
  const laub = [0x2f5a2a, 0x3b6b2f, 0x284d25].map(c2 => new THREE.MeshStandardMaterial({ color: c2, roughness: 1 }));
  for (let i = 0; i < 90; i++) {
    const a = rnd() * 6.28, d = 9 + rnd() * 45, px = Math.cos(a) * d, pz = Math.sin(a) * d;
    if (Math.abs(px) < 3 && pz > 0) continue;
    const tr = new THREE.Group(); const h = 2 + rnd() * 2.5;
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, h * 0.4, 8), stamm); st.position.y = h * 0.2; tr.add(st);
    const k = new THREE.Mesh(new THREE.ConeGeometry(0.9 + rnd() * 0.5, h * 0.8, 10), laub[i % 3]); k.position.y = h * 0.62; tr.add(k);
    tr.position.set(px, hoehe(px, pz), pz); tr.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(tr);
  }
  scene.children.forEach(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; });
}
// Blitz von oben bis zum Punkt ziel; show(k) mit k 0..1 Helligkeit
function blitz(scene, ziel, seed = 1, hoch = 18) {
  S = seed * 977 + 13;
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xeaf2ff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
  const halo = new THREE.MeshBasicMaterial({ color: 0x8fb4ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
  const ast = (start, ende, schritte, dicke) => {
    const pts = [];
    for (let i = 0; i <= schritte; i++) { const u = i / schritte; const p = start.clone().lerp(ende, u); if (i > 0 && i < schritte) p.add(V((rnd() - 0.5) * 1.6 * dicke * 6, 0, (rnd() - 0.5) * 1.6 * dicke * 6)); pts.push(p); }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, schritte * 4, dicke, 6, false), mat));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, schritte * 4, dicke * 4, 6, false), halo));
    return pts;
  };
  const top = ziel.clone().add(V((rnd() - 0.5) * 4, hoch, (rnd() - 0.5) * 3));
  const haupt = ast(top, ziel, 14, 0.06);
  for (let b = 0; b < 4; b++) { const s = haupt[2 + Math.floor(rnd() * 8)]; ast(s, s.clone().add(V((rnd() - 0.5) * 5, -2 - rnd() * 3, (rnd() - 0.5) * 3)), 6, 0.025); }
  const glut = glowSprite(0xdfe8ff, 3); glut.position.copy(ziel); g.add(glut);
  const licht = new THREE.PointLight(0xcfe0ff, 0, 40); licht.position.copy(ziel).add(V(0, 2, 0)); g.add(licht);
  scene.add(g);
  g.show = (k) => { g.visible = k > 0.01; mat.opacity = k; halo.opacity = 0.35 * k; glut.material.opacity = k; licht.intensity = 60 * k; };
  g.show(0);
  return g;
}
// Helligkeit eines Blitzes zum Zeitpunkt t (lokal), Einschlag bei t0
function blitzK(t, t0) { const d = t - t0; if (d < 0 || d > 0.35) return 0; return d < 0.05 ? 1 : (d < 0.1 ? 0.3 : (d < 0.16 ? 0.9 : Math.max(0, 1 - (d - 0.16) / 0.19) * 0.6)); }
// Zaehler oben: 7 kleine Blitz-Zeichen
function zaehler(scene, camera) {
  scene.add(camera);
  const g = new THREE.Group(); g.position.set(0, 0.68, -3); camera.add(g);
  const shape = new THREE.Shape([[0.02, 0.1], [-0.04, -0.005], [0.0, -0.005], [-0.025, -0.1], [0.045, 0.02], [0.005, 0.02], [0.03, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)));
  const icons = [];
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: 0x6b7080, transparent: true, opacity: 0.55, depthTest: false }));
    m.scale.setScalar(1.1); m.position.x = (i - 3) * 0.13; m.renderOrder = 999; g.add(m); icons.push(m);
  }
  g.set = (globT) => icons.forEach((m, i) => {
    const an = globT >= TREFFER[i];
    m.material.color.set(an ? 0xffd34a : 0x6b7080); m.material.opacity = an ? 1 : 0.55;
    const pop = an ? 1 + 0.6 * Math.max(0, 1 - (globT - TREFFER[i]) / 0.3) : 1; m.scale.setScalar(1.1 * pop);
  });
  return g;
}
function ranger() {
  const h = makeHuman('pilot');
  const hutMat = new THREE.MeshStandardMaterial({ color: 0x8a6a3e, roughness: 0.8 });
  const hut = new THREE.Group();
  const krempe = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 40), hutMat); hut.add(krempe);
  const krone = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.105, 0.12, 4), hutMat); krone.position.y = 0.065; krone.rotation.y = Math.PI / 4; hut.add(krone);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.107, 0.107, 0.022, 32), new THREE.MeshStandardMaterial({ color: 0x3a2a1a })); band.position.y = 0.016; hut.add(band);
  hut.position.set(0, 0.155, 0.0); hut.traverse(o => { if (o.isMesh) o.castShadow = true; });
  h.j.head.add(hut);
  h.hut = hut;
  return h;
}
function turm() {
  const g = new THREE.Group();
  const holz = new THREE.MeshStandardMaterial({ color: 0x7a5534, roughness: 0.9 });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 6, 0.16), holz); b.position.set(x * 0.9, 3, z * 0.9); b.rotation.set(-z * 0.04, 0, x * 0.04); g.add(b); }
  for (const y of [1.5, 3.2]) for (const r of [0, Math.PI / 2]) { const q = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.1), holz); q.position.y = y; q.rotation.y = r; q.position.z = r ? 0 : 0.95; g.add(q); }
  const kabine = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.5, 2.2), new THREE.MeshStandardMaterial({ color: 0xb48a5a, roughness: 0.9 })); kabine.position.y = 6.7; g.add(kabine);
  const fen = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.6, 2.25), new THREE.MeshStandardMaterial({ color: 0x1d2a38, roughness: 0.2, metalness: 0.5 })); fen.position.y = 6.9; g.add(fen);
  const dach = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1, 4), new THREE.MeshStandardMaterial({ color: 0x4d3b2a, roughness: 0.9 })); dach.position.y = 7.95; dach.rotation.y = Math.PI / 4; g.add(dach);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
function regen(scene, n = 900) {
  const pos = new Float32Array(n * 6); S = 5;
  const data = []; for (let i = 0; i < n; i++) data.push([(rnd() - 0.5) * 30, rnd() * 14, (rnd() - 0.5) * 30, 0.8 + rnd() * 0.4]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const l = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xaab8cc, transparent: true, opacity: 0.45 })); l.frustumCulled = false; scene.add(l);
  l.update = (t) => { data.forEach(([x, y0, z, sp], i) => { const y = 14 - ((14 - y0 + t * 12 * sp) % 14); pos.set([x + 0.1, y, z, x, y - 0.45, z], i * 6); }); geo.attributes.position.needsUpdate = true; };
  return l;
}
function flash(scene, k, base) { const u = scene.userData.sky.material.uniforms; u.top.value.lerp(new THREE.Color(0xdde6ff), k * 0.7); u.mid.value.lerp(new THREE.Color(0xeef2ff), k * 0.7); }

// ============ 1: Blitz schlaegt vor der Kamera ein ============
function shot1({ makeStage }) {
  const scene = makeStage({ shadowSize: 10, sunDir: [-4, 10, 6], sun: 0.6 });
  landschaft(scene); wolken(scene);
  const b = blitz(scene, V(0.5, 0, -6), 1);
  const b2 = blitz(scene, V(-14, hoehe(-14, -25), -25), 2, 16);
  const r = regen(scene, 500);
  const c = cam(44);
  return {
    scene, camera: c,
    update(t) {
      sturmHimmel(scene, 1); r.update(t);
      const k = Math.max(blitzK(t, 0.62), blitzK(t, 3.3)); b.show(blitzK(t, 0.62)); b2.show(blitzK(t, 3.3)); flash(scene, k);
      const s = shake(t * 6, 3 * blitzK(t, 0.62));
      const z = easeOut(range(t, 0, 5.68));
      place(c, [0.6 + s[0] * 0.05, lerp(1.3, 1.6, z) + s[1] * 0.05, lerp(4, 6, z)], [0, lerp(3.2, 4.5, z), -8]);
      return { bloom: 0.6 + 1.2 * k, exposure: 1 + 0.6 * k };
    },
  };
}

// ============ 2: viele Blitze, niemand getroffen ============
function shot2({ makeStage }) {
  const scene = makeStage({ shadowSize: 10, sunDir: [-4, 10, 6], sun: 0.6 });
  landschaft(scene); wolken(scene, 18, 90);
  const ziele = [[-18, -30], [10, -40], [25, -22], [-30, -12], [4, -55], [-8, -18]];
  const bs = ziele.map(([x, z], i) => blitz(scene, V(x, hoehe(x, z), z), 10 + i, 18));
  const zeiten = [0.25, 0.8, 1.3, 1.75, 2.2, 2.6];
  const c = cam(46);
  return {
    scene, camera: c,
    update(t) {
      sturmHimmel(scene, 1);
      let k = 0; bs.forEach((b, i) => { const q = blitzK(t, zeiten[i]); b.show(q); k = Math.max(k, q); }); flash(scene, k * 0.5);
      place(c, [lerp(-4, 4, t / 2.86), 6, 22], [0, 2, -20]);
      return { bloom: 0.6 + 0.8 * k };
    },
  };
}

// ============ 3: Ranger am Feuerturm, 1942: Einschlag ============
function shot3({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-4, 10, 6], sun: 0.7 });
  landschaft(scene); wolken(scene);
  const tw = turm(); tw.position.set(-2.4, 0, -2.5); scene.add(tw);
  const man = ranger(); scene.add(man.root);
  const b = blitz(scene, V(-1.5, 7.9, -2.5), 30, 12);
  const b2 = blitz(scene, V(0.2, 0, 0.1), 31, 18);
  const c = cam(40); const z = zaehler(scene, c);
  const T0 = 8.54;
  return {
    scene, camera: c,
    update(t) {
      sturmHimmel(scene, 1); z.set(T0 + t);
      const k1 = blitzK(t, 1.4), k2 = blitzK(t, 2.76); b.show(k1); b2.show(k2); flash(scene, Math.max(k1, k2));
      const zuck = smooth(range(t, 2.76, 2.85)) * (1 - smooth(range(t, 3.1, 3.8)));
      man.root.position.set(0.3, 0, 0.4); man.root.rotation.y = 0.4 - 0.6 * smooth(range(t, 1.4, 1.8));
      pose(man, t, { neck: [-0.2 * smooth(range(t, 1.4, 1.8)), 0, 0], lSh: [-0.2 - 1.6 * zuck, 0, 0.5 + 0.6 * zuck], rSh: [-0.2 - 1.6 * zuck, 0, -0.5 - 0.6 * zuck], lEl: [-0.5, 0, 0], rEl: [-0.5, 0, 0] });
      man.setMouth(0.15 + 0.7 * zuck);
      man.hut.position.y = 0.155 + 0.25 * zuck; man.hut.rotation.z = 0.6 * zuck;
      const s = shake(t * 6, 3 * k2);
      const kk = easeInOut(range(t, 0, 4.1));
      place(c, [lerp(3.8, 2.6, kk) + s[0] * 0.05, lerp(2.2, 1.7, kk) + s[1] * 0.05, lerp(7.5, 4.8, kk)], [-0.3, lerp(2.8, 1.4, kk), 0]);
      return { bloom: 0.5 + 1.2 * Math.max(k1, k2), exposure: 1 + 0.5 * k2 };
    },
  };
}

// ============ 4: auf dem Weg: wieder und wieder ============
function shot4({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-4, 10, 6], sun: 0.7 });
  landschaft(scene); wolken(scene);
  const weg = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 40), new THREE.MeshStandardMaterial({ color: 0x8a7350, roughness: 1 })); weg.rotation.x = -Math.PI / 2; weg.position.y = 0.01; weg.receiveShadow = true; scene.add(weg);
  const man = ranger(); scene.add(man.root);
  const b1 = blitz(scene, V(0.5, 0, -2.6), 41, 18), b2 = blitz(scene, V(-0.4, 0, -0.4), 42, 18);
  const c = cam(40); const z = zaehler(scene, c);
  const T0 = 12.64;
  return {
    scene, camera: c,
    update(t) {
      sturmHimmel(scene, 1); z.set(T0 + t);
      const k1 = blitzK(t, 0.24), k2 = blitzK(t, 1.22); b1.show(k1); b2.show(k2); flash(scene, Math.max(k1, k2));
      const halt1 = smooth(range(t, 0.24, 0.35)) * (1 - smooth(range(t, 0.7, 1.0)));
      const halt2 = smooth(range(t, 1.22, 1.32)) * (1 - smooth(range(t, 1.8, 2.2)));
      const halt = Math.max(halt1, halt2);
      const zpos = 2 - t * 1.0;
      man.root.position.set(0, 0, zpos); man.root.rotation.y = Math.PI;
      const g = gehen(t * 7);
      const ex = { lSh: [-1.6 * halt, 0, 0.6 * halt], rSh: [-1.6 * halt, 0, -0.6 * halt] };
      man.setPose({ ...g, ...(halt > 0.05 ? { ...ex, lEl: [-0.5, 0, 0], rEl: [-0.5, 0, 0] } : {}) });
      man.setMouth(0.1 + 0.6 * halt);
      man.hut.position.y = 0.155 + 0.18 * halt;
      const s = shake(t * 6, 3 * Math.max(k1, k2));
      place(c, [2.2 + s[0] * 0.05, 1.8 + s[1] * 0.05, zpos - 4.2], [0, 1.2, zpos]);
      return { bloom: 0.5 + 1.2 * Math.max(k1, k2), exposure: 1 + 0.5 * Math.max(k1, k2) };
    },
  };
}

// ============ 5: Haare brennen (Station), er klopft mit dem Hut ============
function shot5({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-3, 6, 5], sun: 0.8 });
  landschaft(scene); wolken(scene);
  const man = ranger(); scene.add(man.root);
  const fl = []; S = 9;
  for (let i = 0; i < 9; i++) { const f = glowSprite(i % 2 ? 0xffb03a : 0xff6a1a, 0.12); man.j.head.add(f); f.userData = { x: (rnd() - 0.5) * 0.14, z: (rnd() - 0.5) * 0.12, ph: rnd() * 6 }; fl.push(f); }
  const rauch = []; for (let i = 0; i < 8; i++) { const r = glowSprite(0x777777, 0.18); scene.add(r); r.userData = { ph: i / 8 }; rauch.push(r); }
  const b = blitz(scene, V(0.05, 1.9, 0), 51, 16);
  const c = cam(32); const z = zaehler(scene, c);
  const T0 = 14.92;
  return {
    scene, camera: c,
    update(t) {
      sturmHimmel(scene, 1); z.set(T0 + t);
      const k = blitzK(t, 0.08); b.show(k); flash(scene, k);
      const brennt = smooth(range(t, 0.15, 0.4)) * (1 - smooth(range(t, 1.9, 2.3)));
      man.hut.visible = false;
      const klopf = smooth(range(t, 0.7, 1.0));
      const pat = Math.sin(t * 16) * 0.25 * klopf;
      pose(man, t, { rSh: [-2.6 * klopf + pat, 0, -0.4], rEl: [-1.2 * klopf, 0, 0], lSh: [-0.6 * klopf, 0, 0.7], lEl: [-1.0 * klopf, 0, 0], neck: [0.1, 0, 0] });
      man.setMouth(0.2 + 0.6 * brennt);
      fl.forEach((f, i) => { f.position.set(f.userData.x, 0.12 + 0.03 * Math.sin(t * 20 + f.userData.ph), f.userData.z); f.material.opacity = brennt * (0.6 + 0.4 * Math.sin(t * 25 + f.userData.ph)); f.scale.setScalar(0.12 * (0.8 + 0.4 * Math.sin(t * 13 + i))); });
      man.root.updateMatrixWorld(true);
      const kopf = man.j.head.getWorldPosition(V(0, 0, 0));
      rauch.forEach(r => { const u = (t * 0.7 + r.userData.ph) % 1; r.position.set(kopf.x + 0.1 * Math.sin(u * 6), kopf.y + 0.15 + u * 0.8, kopf.z); r.material.opacity = 0.5 * (1 - u) * smooth(range(t, 0.3, 0.6)); r.scale.setScalar(0.15 + u * 0.4); });
      const kk = easeOut(range(t, 0, 2.42));
      place(c, [kopf.x + lerp(0.6, 0.45, kk), kopf.y + 0.05, kopf.z + lerp(1.8, 1.3, kk)], [kopf.x, kopf.y - 0.05, kopf.z]);
      return { bloom: 0.6 + 1.0 * k + 0.3 * brennt, exposure: 1 + 0.5 * k };
    },
  };
}

// ============ 6: Regen, drei weitere Einschlaege, sieben Mal ============
function shot6({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-4, 10, 6], sun: 0.6 });
  landschaft(scene); wolken(scene);
  const man = ranger(); scene.add(man.root);
  const r = regen(scene);
  const bs = [blitz(scene, V(-1.2, 0, -1), 61, 18), blitz(scene, V(1.3, 0, -0.6), 62, 18), blitz(scene, V(0.1, 0, 0.6), 63, 18)];
  const zeiten = [0.06, 0.61, 1.16];
  const c = cam(40); const z = zaehler(scene, c);
  const T0 = 17.34;
  return {
    scene, camera: c,
    update(t) {
      sturmHimmel(scene, 1); z.set(T0 + t); r.update(t);
      let k = 0; bs.forEach((b, i) => { const q = blitzK(t, zeiten[i]); b.show(q); k = Math.max(k, q); }); flash(scene, k);
      man.root.position.set(0, 0, 0); man.root.rotation.y = 0.3;
      const zuck = k;
      pose(man, t, { lSh: [-0.3 - 0.8 * zuck, 0, 0.4 + 0.5 * zuck], rSh: [-0.3 - 0.8 * zuck, 0, -0.4 - 0.5 * zuck], lEl: [-0.6, 0, 0], rEl: [-0.6, 0, 0], neck: [0.15, 0, 0] });
      man.setMouth(0.2 + 0.5 * zuck);
      const s = shake(t * 6, 3 * k);
      const kk = easeInOut(range(t, 0, 2.4));
      place(c, [lerp(-3.5, 3.5, kk) + s[0] * 0.05, 2.2 + s[1] * 0.05, 6.5], [0, 1.3, 0]);
      return { bloom: 0.5 + 1.2 * k, exposure: 1 + 0.5 * k };
    },
  };
}

// ============ 7: ueberlebt: Wolken reissen auf, Hut wieder auf ============
function shot7({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-6, 8, 7], sun: 2.6 });
  landschaft(scene); const w = wolken(scene);
  const man = ranger(); scene.add(man.root);
  const c = cam(36); const z = zaehler(scene, c);
  const key = scene.userData.key;
  const T0 = 19.74;
  return {
    scene, camera: c,
    update(t) {
      const hell = smooth(range(t, 0.1, 1.6));
      sturmHimmel(scene, 1 - hell); key.intensity = lerp(0.6, 2.6, hell); w.position.y = lerp(0, 8, hell);
      z.set(T0 + t);
      man.root.position.set(0, 0, 0); man.root.rotation.y = 0.2;
      const hutAuf = smooth(range(t, 0.3, 1.1));
      man.hut.position.y = lerp(0.6, 0.155, hutAuf);
      pose(man, t, { rSh: [-2.6 * (1 - smooth(range(t, 1.1, 1.5))), 0, -0.3], rEl: [-1.0, 0, 0], lSh: [0.05, 0, 0.3], neck: [-0.05, 0, 0] });
      man.setMouth(0.1 + 0.25 * smooth(range(t, 1.2, 1.6)));
      const kk = easeOut(range(t, 0, 2.34));
      place(c, [lerp(1.4, 0.9, kk), 1.75, lerp(3.4, 2.6, kk)], [0, 1.6, 0]);
      return { bloom: 0.4 };
    },
  };
}

// ============ 8: Kamera steigt zu den Wolken, neuer Sturm (Loop) ============
function shot8({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-6, 8, 7], sun: 2.6 });
  landschaft(scene); const w = wolken(scene);
  const man = ranger(); scene.add(man.root); man.root.rotation.y = 0.2;
  const b = blitz(scene, V(-6, hoehe(-6, -16), -16), 81, 18);
  const key = scene.userData.key;
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const dunkel = smooth(range(t, 0.8, 2.6));
      sturmHimmel(scene, dunkel); key.intensity = lerp(2.6, 0.6, dunkel); w.position.y = lerp(8, 0, dunkel);
      pose(man, t, { neck: [-0.25, 0, 0] }); man.setMouth(0.1);
      const k = blitzK(t, 2.85); b.show(k); flash(scene, k);
      const kk = easeInOut(range(t, 0, 3.1));
      place(c, [lerp(0.9, 2, kk), lerp(1.75, 4, kk), lerp(2.6, 8, kk)], [0, lerp(1.6, 9, kk), lerp(0, -10, kk)]);
      return { bloom: 0.4 + 1.2 * k };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 5.68, build: shot1 },
  { start: 5.68, end: 8.54, build: shot2 },
  { start: 8.54, end: 12.64, build: shot3 },
  { start: 12.64, end: 14.92, build: shot4 },
  { start: 14.92, end: 17.34, build: shot5 },
  { start: 17.34, end: 19.74, build: shot6 },
  { start: 19.74, end: 22.08, build: shot7 },
  { start: 22.08, end: DURATION + 1, build: shot8 },
];
