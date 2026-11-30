import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite } from './props.js';
import { earth, stars } from './raum.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

export const DURATION = 28.5;

export const CAPTIONS = [
  [0.00, 'If you flew a plane alone'], [0.94, 'for three days'], [1.96, 'without landing'], [3.14, 'where would you end up?'],
  [4.24, 'In 2006'], [5.36, 'Steve Fossett'], [6.10, 'took off from Florida'], [7.22, 'in a tiny plane'], [7.92, 'packed with fuel'],
  [9.26, 'He flew all the way'], [10.28, 'around the world'], [11.10, 'and just kept going'], [13.18, 'Over Ireland'],
  [14.08, 'he broke the record'], [15.24, 'But then'], [15.54, 'his power failed'], [17.00, 'He had to make'],
  [17.60, 'an emergency landing'], [18.30, 'on battery power'], [19.26, 'and two tires burst'], [21.26, 'He was safe'],
  [22.10, '41,467 km'], [25.50, 'No plane has ever'], [26.56, 'flown farther'], [27.10, 'without stopping', 28.2],
];
export const FADES = [[15.08, 15.20, 15.26, 15.38]];

let S = 1; const rnd = () => (S = (S * 16807) % 2147483647) / 2147483647;
function himmel(scene, top = 0x2f74cc, mid = 0x86bdea, hor = 0xe8f0f6, floor = 0xf4f6f8) {
  const u = scene.userData.sky.material.uniforms; u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(floor);
}
function keinSchatten(scene) { scene.children.forEach(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; }); }
function wolken(scene, y = -10, n = 90, r = 60) {
  const g = new THREE.Group(); S = 5; const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  for (let i = 0; i < n; i++) { const w = new THREE.Mesh(new THREE.SphereGeometry(2 + rnd() * 4, 14, 10), m); w.position.set((rnd() - 0.5) * r * 2, y + rnd() * 1.5, (rnd() - 0.5) * r * 2); w.scale.y = 0.45; g.add(w); }
  scene.add(g); return g;
}
// Flugzeug: Nase +x, Mitte = Rumpf
function flieger() {
  const g = new THREE.Group();
  const weiss = new THREE.MeshPhysicalMaterial({ color: 0xf4f4f0, roughness: 0.35, clearcoat: 0.6 });
  const grau = new THREE.MeshStandardMaterial({ color: 0x8a9098, roughness: 0.4, metalness: 0.5 });
  const rot = new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.5 });
  const rumpf = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 3.2, 10, 20), weiss); rumpf.rotation.z = Math.PI / 2; g.add(rumpf);
  const haube = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x1d2a3a, roughness: 0.05, metalness: 0.3, clearcoat: 1 })); haube.scale.set(1.6, 0.8, 1); haube.position.set(1.1, 0.22, 0); g.add(haube);
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.6, 20), grau); jet.rotation.z = Math.PI / 2; jet.position.set(-0.6, 0.65, 0); g.add(jet);
  const fluegel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 18), weiss); fluegel.position.set(0, 0, 0); g.add(fluegel);
  for (const z of [-1.7, 1.7]) {
    const boom = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 6.5, 8, 14), weiss); boom.rotation.z = Math.PI / 2; boom.position.set(-1.6, 0, z); g.add(boom);
    const sl = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 0.06), weiss); sl.position.set(-4.8, 0.55, z); g.add(sl);
    const streifen = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.2, 0.07), rot); streifen.position.set(-4.8, 0.9, z); g.add(streifen);
  }
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 3.6), weiss); hl.position.set(-4.9, 1.1, 0); g.add(hl);
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 2), rot); st.position.set(0.1, 0.05, s * 8); g.add(st); }
  const raeder = [];
  for (const [x, z] of [[0.9, 0], [-0.6, 0.3], [-0.6, -0.3]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 14), new THREE.MeshStandardMaterial({ color: 0x1a1a1a })); r.rotation.x = Math.PI / 2; r.position.set(x, -0.6, z); g.add(r); raeder.push(r); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6), grau); b.position.set(x, -0.45, z); g.add(b); }
  const abgas = glowSprite(0xffb070, 0.8); abgas.position.set(-1.5, 0.65, 0); abgas.material.opacity = 0.5; g.add(abgas);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { raeder, abgas };
  return g;
}
function uhrHUD(scene, camera) {
  scene.add(camera);
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.19), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false }));
  m.position.set(0, 0.62, -3); m.renderOrder = 999; camera.add(m);
  let letzt = '';
  m.set = (txt) => { if (txt === letzt) return; letzt = txt; x.clearRect(0, 0, 512, 160); x.font = 'bold 110px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeStyle = 'rgba(0,0,0,0.6)'; x.strokeText(txt, 256, 84); x.fillStyle = '#ffd34a'; x.fillText(txt, 256, 84); t.needsUpdate = true; };
  return m;
}
function piste(scene, palmen = false) {
  keinSchatten(scene);
  const gras = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshStandardMaterial({ color: palmen ? 0x7a9a52 : 0x5f8a3c, roughness: 1 })); gras.rotation.x = -Math.PI / 2; scene.add(gras);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(140, 7), new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.9 })); p.rotation.x = -Math.PI / 2; p.position.y = 0.01; p.receiveShadow = true; scene.add(p);
  for (let i = 0; i < 30; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.2), new THREE.MeshBasicMaterial({ color: 0xf2f2ee })); l.rotation.x = -Math.PI / 2; l.position.set(-70 + i * 5, 0.02, 0); scene.add(l); }
  if (palmen) { S = 9; const st = new THREE.MeshStandardMaterial({ color: 0x8a6a42 }), bl = new THREE.MeshStandardMaterial({ color: 0x3f8a35, side: THREE.DoubleSide }); for (let i = 0; i < 26; i++) { const g = new THREE.Group(); const h = 4 + rnd() * 3; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, h, 8), st); s.position.y = h / 2; g.add(s); for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.4, 4), bl); b.position.y = h; b.rotation.set(0, k * 1.05, 1.1); b.translateY(1.0); g.add(b); } g.position.set(-60 + rnd() * 120, 0, (rnd() < 0.5 ? -1 : 1) * (8 + rnd() * 20)); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(g); } }
}

// ============ 1: ueber den Wolken, Tag und Nacht ============
function shot1({ makeStage }) {
  const scene = makeStage({ shadowSize: 12, sunDir: [-8, 10, 6], sun: 2.6 });
  keinSchatten(scene); wolken(scene);
  const f = flieger(); scene.add(f);
  const key = scene.userData.key;
  const c = cam(44); const hud = uhrHUD(scene, c);
  const tagF = [new THREE.Color(0x2f74cc), new THREE.Color(0x86bdea), new THREE.Color(0xe8f0f6)], nachtF = [new THREE.Color(0x050a1e), new THREE.Color(0x101a3a), new THREE.Color(0x2a3456)];
  return {
    scene, camera: c,
    update(t) {
      const stunden = lerp(0, 76, smooth(range(t, 0.3, 3.9)));
      hud.set(`${Math.floor(stunden)} h`);
      const nacht = 0.5 - 0.5 * Math.cos(stunden / 24 * Math.PI * 2);
      const u = scene.userData.sky.material.uniforms;
      u.top.value.copy(tagF[0]).lerp(nachtF[0], nacht); u.mid.value.copy(tagF[1]).lerp(nachtF[1], nacht); u.horizon.value.copy(tagF[2]).lerp(nachtF[2], nacht); u.floorC.value.set(0xf4f6f8);
      key.intensity = lerp(2.6, 0.4, nacht);
      f.position.set(0, 0.2 * Math.sin(t * 1.3), 0); f.rotation.set(0.04 * Math.sin(t), 0, 0.02 * Math.sin(t * 0.7));
      const k = easeInOut(range(t, 0, 4.24));
      place(c, [lerp(-18, -15, k), lerp(5, 4, k), lerp(8, 3, k)], [0, 0, 0]);
      return { bloom: 0.4 };
    },
  };
}

// ============ 2: Start in Florida ============
function shot2({ makeStage }) {
  const scene = makeStage({ shadowSize: 14, sunDir: [-8, 10, 6], sun: 2.6 });
  himmel(scene); piste(scene, true);
  const f = flieger(); scene.add(f);
  const c = cam(42);
  return {
    scene, camera: c,
    update(t) {
      const v = easeIn(range(t, 0.3, 5.0));
      const x = -20 + v * 45;
      const hoch = smooth(range(t, 3.2, 5.0));
      f.position.set(x, 0.78 + hoch * 3, 0); f.rotation.z = 0.12 * hoch;
      f.userData.raeder.forEach(r => r.rotation.y = -t * 10 * v);
      place(c, [lerp(-14, 6, smooth(range(t, 0, 5))), 2.0, 14], [x, 1.5 + hoch * 2, 0]);
      return { bloom: 0.35 };
    },
  };
}

// ============ 3: einmal um die Welt (und weiter) ============
function shot3({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-6, 4, 10], sun: 3.0 });
  himmel(scene, 0x010205, 0x020409, 0x03060d, 0x010205); keinSchatten(scene); scene.add(stars());
  const e = earth(4); e.rotation.set(0.4, 0, 0.15); scene.add(e);
  const pts = []; const N = 220;
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2 * 1.18; pts.push(V(Math.cos(a) * 4.35, 1.1 * Math.sin(a * 1.0 + 0.4) * 0.5 + 0.9, Math.sin(a) * 4.35)); }
  const kurve = new THREE.CatmullRomCurve3(pts);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(kurve, 400, 0.04, 6, false), new THREE.MeshBasicMaterial({ color: 0xffd34a })); scene.add(tube);
  const ic = tube.geometry.index.count;
  const mini = flieger(); mini.scale.setScalar(0.06); scene.add(mini);
  const c = cam(38);
  return {
    scene, camera: c,
    update(t) {
      const k = smooth(range(t, 0.1, 3.8));
      tube.geometry.setDrawRange(0, Math.floor(ic * k / 6) * 6);
      const p = kurve.getPoint(Math.max(0.001, k)), q = kurve.getPoint(Math.min(1, k + 0.01));
      mini.position.copy(p); mini.lookAt(q); mini.rotateY(-Math.PI / 2);
      e.userData.wolken.rotation.y = t * 0.05;
      place(c, [Math.sin(0.3 + t * 0.4) * 21, 7, Math.cos(0.3 + t * 0.4) * 21], [0, 0.2, 0]);
      return { bloom: 0.7 };
    },
  };
}

// ============ 4: ueber Irland: Rekord ============
function shot4({ makeStage }) {
  const scene = makeStage({ shadowSize: 14, sunDir: [-8, 10, 6], sun: 2.6 });
  himmel(scene, 0x4a7ac8, 0xa8c8e0, 0xe8f0f6, 0x2a5f8e); keinSchatten(scene);
  const meer = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshStandardMaterial({ color: 0x2a5f8e, roughness: 0.4 })); meer.rotation.x = -Math.PI / 2; meer.position.y = -30; scene.add(meer);
  const insel = new THREE.Group(); S = 15; const gm = new THREE.MeshStandardMaterial({ color: 0x4f9a3c, roughness: 1 });
  for (let i = 0; i < 18; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(6 + rnd() * 6, 16, 10), gm); b.position.set((rnd() - 0.5) * 30, -32, (rnd() - 0.5) * 36 - 10); b.scale.y = 0.2; insel.add(b); }
  scene.add(insel); wolken(scene, -12, 30, 40);
  const f = flieger(); scene.add(f);
  const funken = []; for (let i = 0; i < 20; i++) { const s = glowSprite(0xffd34a, 0.5); s.material.opacity = 0; scene.add(s); funken.push(s); }
  const c = cam(42);
  return {
    scene, camera: c,
    update(t) {
      const x = -6 + t * 4;
      f.position.set(x, 0, 0); f.rotation.x = 0.05 * Math.sin(t * 2);
      const fk = range(t, 0.9, 2.0);
      funken.forEach((s, i) => { const a = i * 0.9; s.position.set(x + Math.cos(a) * fk * 4, Math.sin(a * 1.3) * fk * 3, Math.sin(a) * fk * 4); s.material.opacity = fk > 0 && fk < 1 ? 1 - fk : 0; });
      place(c, [x - 16, 6, 6], [x, -3, 0]);
      return { bloom: 0.6 };
    },
  };
}

// ============ 5: Cockpit: Licht geht aus ============
function shot5({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-2, 4, 6], sun: 0.4 });
  himmel(scene, 0x0a1230, 0x2a3a6a, 0x5a6a8a, 0x3a4a6a); keinSchatten(scene);
  const pilot = makeHuman('pilot'); scene.add(pilot.root); pilot.root.rotation.y = Math.PI / 2;
  const kopfhoerer = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 8, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0x1a1a1a })); kopfhoerer.position.y = 0.04; pilot.j.head.add(kopfhoerer);
  const brett = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.35, 0.8), new THREE.MeshStandardMaterial({ color: 0x202428, roughness: 0.6 })); brett.position.set(0.75, 1.1, 0); scene.add(brett);
  const anzeigen = []; for (let i = 0; i < 6; i++) { const a = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.1), new THREE.MeshBasicMaterial({ color: [0x4af0a0, 0x4ac0f0, 0xf0c04a][i % 3] })); a.position.set(0.67, 1.05 + (i % 2) * 0.13, -0.27 + Math.floor(i / 2) * 0.27); a.rotation.y = -Math.PI / 2; scene.add(a); anzeigen.push(a); }
  const glow = new THREE.PointLight(0x8af0d0, 2, 2); glow.position.set(0.55, 1.15, 0); scene.add(glow);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      pilot.setPose({ lHip: [-1.4, 0, 0.1], rHip: [-1.4, 0, -0.1], lKn: [1.2, 0, 0], rKn: [1.2, 0, 0], drop: -0.47, lSh: [-0.9, 0, 0.2], rSh: [-0.9, 0, -0.2], lEl: [-0.6, 0, 0], rEl: [-0.6, 0, 0], neck: [0.05, 0, 0] });
      const flacker = t < 0.5 ? 1 : (t < 1.2 ? ((Math.sin(t * 60) > 0.2) ? 1 : 0.1) : 0);
      anzeigen.forEach(a => a.visible = flacker > 0.5);
      glow.intensity = 2 * flacker;
      const schreck = smooth(range(t, 0.6, 1.0));
      pilot.setMouth(0.1 + 0.4 * schreck);
      pilot.j.neck.rotation.y = 0.3 * schreck;
      place(c, [0.55, 1.5, 1.25], [0.1, 1.38, 0]);
      return { bloom: 0.5, exposure: lerp(1.0, 0.7, schreck) };
    },
  };
}

// ============ 6: Notlandung, zwei Reifen platzen ============
function shot6({ makeStage }) {
  const scene = makeStage({ shadowSize: 14, sunDir: [-8, 6, 6], sun: 2.0 });
  himmel(scene, 0x5a7aa8, 0xb8c0c8, 0xdde2e6); piste(scene);
  const f = flieger(); scene.add(f);
  const rauch = []; for (let i = 0; i < 20; i++) { const s = glowSprite(0xcccccc, 1.2); s.material.opacity = 0; scene.add(s); rauch.push(s); }
  const c = cam(42);
  return {
    scene, camera: c,
    update(t) {
      const lande = range(t, 0, 2.2);
      const x = lerp(-30, 6, easeOut(range(t, 0, 3.6)));
      const y = lerp(7, 0.78, smooth(lande));
      const bums = t > 2.2 && t < 2.6 ? 0.15 * Math.sin((t - 2.2) * 20) * (2.6 - t) : 0;
      f.position.set(x, y + bums, 0); f.rotation.z = lerp(0.12, 0, smooth(lande)) + (t > 2.4 ? -0.06 * smooth(range(t, 2.4, 2.8)) : 0);
      f.rotation.x = t > 2.4 ? 0.06 * smooth(range(t, 2.4, 2.8)) : 0;
      const pl = range(t, 2.3, 3.6);
      rauch.forEach((s, i) => { const u = (pl + i / 20) % 1; s.position.set(x - 0.6 - u * 3, 0.3 + u * 0.8, (i % 2 ? 0.3 : -0.3)); s.material.opacity = pl > 0 && pl < 1 ? 0.6 * (1 - u) : 0; s.scale.setScalar(0.6 + u * 1.5); });
      const s = pl > 0 && pl < 0.4 ? shake(t * 6, 3) : [0, 0, 0];
      place(c, [x + 5 + s[0] * 0.05, 2.2 + s[1] * 0.05, 11], [x, 1.2, 0]);
      return { bloom: 0.35 };
    },
  };
}

// ============ 7: Pilot steigt aus und winkt ============
function shot7({ makeStage }) {
  const scene = makeStage({ shadowSize: 10, sunDir: [-8, 8, 6], sun: 2.4 });
  himmel(scene); piste(scene);
  const f = flieger(); f.position.set(0, 0.6, 0); f.rotation.set(0.06, 0, -0.06); scene.add(f);
  const pilot = makeHuman('pilot'); pilot.root.position.set(1.5, 0, 1.8); pilot.root.rotation.y = 0.4; scene.add(pilot.root);
  const c = cam(38);
  return {
    scene, camera: c,
    update(t) {
      const w = Math.sin(t * 6);
      pilot.setPose({ rSh: [-0.2, 0, -2.6 - 0.25 * w], rEl: [-0.3, 0, 0], lSh: [0.05, 0, 0.2], neck: [-0.05, 0, 0] });
      pilot.setMouth(0.25);
      const k = easeInOut(range(t, 0, 4.24));
      place(c, [lerp(3.5, 5, k), lerp(1.7, 2.6, k), lerp(5.5, 9, k)], [0.8, 1.2, 0.5]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 8: Kamera in die Wolken (Loop) ============
function shot8({ makeStage }) {
  const scene = makeStage({ shadowSize: 10, sunDir: [-8, 10, 6], sun: 2.6 });
  himmel(scene); piste(scene); wolken(scene, 16, 70);
  const c = cam(44);
  return {
    scene, camera: c,
    update(t) {
      const k = easeIn(range(t, 0, 3.0));
      place(c, [lerp(5, 2, k), lerp(2.6, 20, k), lerp(9, 16, k)], [0, lerp(1.2, 22, k), lerp(0, -10, k)]);
      return { bloom: 0.4 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 4.24, build: shot1 },
  { start: 4.24, end: 9.26, build: shot2 },
  { start: 9.26, end: 13.18, build: shot3 },
  { start: 13.18, end: 15.24, build: shot4 },
  { start: 15.24, end: 17.0, build: shot5 },
  { start: 17.0, end: 21.26, build: shot6 },
  { start: 21.26, end: 25.5, build: shot7 },
  { start: 25.5, end: DURATION + 1, build: shot8 },
];
