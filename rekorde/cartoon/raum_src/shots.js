import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite } from './props.js';
import { earth, stars, station, soyuz, parachute, chair, bone, steppe } from './raum.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

export const DURATION = 27.9;

export const CAPTIONS = [
  [0.00, 'If you lived'], [0.48, 'in space'], [0.70, 'for a whole year'], [2.22, 'your bones'], [2.50, 'would get weaker'],
  [3.10, 'every single month'], [4.80, 'Your legs'], [5.04, 'would forget'], [5.50, 'how to carry you'], [6.68, 'In 1994'],
  [7.32, 'a doctor named'], [8.42, 'Valeri Polyakov'], [9.28, 'flew to'], [9.86, 'the Mir space station'], [10.72, 'and stayed'],
  [11.64, 'One year'], [13.16, 'Then more'], [13.86, 'He circled the Earth'], [14.60, 'over 7,000 times'], [16.70, '437 days'],
  [18.56, 'When his capsule'], [19.00, 'landed'], [19.78, 'everyone expected'], [20.42, 'him to be'], [20.80, 'carried out'],
  [21.62, 'But he'], [21.90, 'climbed out'], [22.50, 'and walked'], [23.10, 'to a chair'], [23.68, 'on his own'],
  [24.78, 'No one has ever'], [25.66, 'stayed in space'], [26.22, 'longer'], [26.60, 'on one trip', 27.6],
];
export const FADES = [[21.46, 21.58, 21.64, 21.76]];

const idle = (t, k = 1) => Math.sin(t * 1.6) * 0.012 * k;
const STAND = {
  lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0],
  lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07],
};
const SIT = {
  lHip: [-1.5, 0, 0.12], rHip: [-1.5, 0, -0.12], lKn: [1.45, 0, 0], rKn: [1.45, 0, 0], lAn: [0.05, 0, 0], rAn: [0.05, 0, 0],
  lSh: [0.1, 0, 0.2], rSh: [0.1, 0, -0.2], lEl: [-0.9, 0, 0], rEl: [-0.9, 0, 0], drop: -0.47,
};
function setPose(h, t, base, extra = {}) {
  const p = { ...base, ...extra };
  p.chest = [idle(t) + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0];
  h.setPose(p);
}
function mix(a, b, k) {
  const o = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (key === 'drop') { o.drop = (a.drop || 0) * (1 - k) + (b.drop || 0) * k; continue; }
    const va = a[key] || [0, 0, 0], vb = b[key] || [0, 0, 0];
    o[key] = [0, 1, 2].map(i => va[i] + (vb[i] - va[i]) * k);
  }
  return o;
}
function sky(scene, top, mid, hor, floor) {
  const u = scene.userData.sky.material.uniforms;
  u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(floor);
}
function weltraum(scene) {
  sky(scene, 0x010205, 0x020409, 0x03060d, 0x010205);
  scene.children.forEach(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; });
  scene.add(stars());
}
// schwebende Beine/Arme
function schwebe(t, k = 1) {
  const a = Math.sin(t * 1.3), b = Math.sin(t * 1.1 + 1);
  return {
    lHip: [-0.35 - 0.12 * a * k, 0, 0.12], rHip: [-0.2 + 0.12 * b * k, 0, -0.1], lKn: [0.7 + 0.15 * b * k, 0, 0], rKn: [0.55 + 0.15 * a * k, 0, 0],
    lAn: [0.35, 0, 0], rAn: [0.35, 0, 0], lSh: [-0.5 + 0.1 * a, 0, 0.75], rSh: [-0.45 + 0.1 * b, 0, -0.8], lEl: [-0.6, 0, 0], rEl: [-0.6, 0, 0],
  };
}
// Innenraum der Station: Roehre entlang x, Achse auf y = 1.1
function modul(scene, erdeTex) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#cfd3d6'; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = '#9aa1a8'; x.lineWidth = 6; for (let i = 0; i <= 512; i += 128) { x.strokeRect(i + 6, 6, 116, 500); }
  x.fillStyle = '#7d8790'; for (let i = 0; i < 40; i++) x.fillRect(20 + (i * 97) % 470, 30 + (i * 53) % 440, 18, 10);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(6, 2);
  const rohr = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 12, 48, 1, true), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, side: THREE.BackSide }));
  rohr.rotation.z = Math.PI / 2; rohr.position.y = 1.1; rohr.receiveShadow = true; scene.add(rohr);
  const fenster = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), new THREE.MeshBasicMaterial({ map: erdeTex }));
  fenster.position.set(0.6, 1.25, -1.42); scene.add(fenster);
  const rahmen = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.04, 12, 48), new THREE.MeshStandardMaterial({ color: 0x40464e, metalness: 0.7, roughness: 0.4 }));
  rahmen.position.copy(fenster.position); scene.add(rahmen);
  const kasten = new THREE.MeshStandardMaterial({ color: 0x5f6b77, roughness: 0.6 });
  for (const [px, py, pz, sx, sy, sz] of [[-1.6, 0.0, -0.9, 0.8, 0.5, 0.6], [2.2, 0.1, 0.9, 0.9, 0.4, 0.5], [-2.4, 2.1, 0.5, 0.7, 0.4, 0.6], [1.6, 2.15, -0.6, 1.0, 0.3, 0.5]]) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), kasten); k.position.set(px, py, pz); k.castShadow = true; k.receiveShadow = true; scene.add(k);
  }
  const lampe = new THREE.PointLight(0xfff0dc, 2.2, 8); lampe.position.set(0, 2.3, 0.6); scene.add(lampe);
  return { fenster, lampe };
}
function erdTextur() { const e = earth(1); return e.userData.ball.material.map; }
function kosmonaut() {
  const h = makeHuman('pilot');
  return h;
}

// ============ 1: Station ueber der Erde ============
function shot1({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-20, 8, 12], sun: 3.0 });
  weltraum(scene);
  const e = earth(30); e.position.set(0, -35, -8); e.rotation.x = 1.3; scene.add(e);
  const st = station(); scene.add(st);
  const c = cam(42);
  return {
    scene, camera: c,
    update(t) {
      e.userData.wolken.rotation.y = t * 0.01;
      st.rotation.set(0.05, -0.35 + t * 0.03, 0.04);
      const k = easeInOut(range(t, 0, 2.3));
      place(c, [lerp(-6, -2.6, k), lerp(7, 2.6, k), lerp(20, 10.5, k)], [0, lerp(-3, -0.8, k), 0]);
      return { bloom: 0.7 };
    },
  };
}

// ============ 2: Knochen wird schwaecher ============
function shot2({ makeStage }) {
  const scene = makeStage({ shadowSize: 2, sunDir: [-3, 4, 5], sun: 2.6 });
  weltraum(scene);
  const b = bone(); b.position.y = 1.2; scene.add(b);
  const glow = glowSprite(0x2a5fb0, 4); glow.position.set(0, 1.2, -2); scene.add(glow);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      b.rotation.set(0.25, t * 0.6, 0.55);
      b.update(smooth(range(t, 0.2, 2.4)));
      place(c, [0, 1.25, lerp(3.9, 3.3, easeOut(range(t, 0, 2.6)))], [0, 1.2, 0]);
      return { bloom: 0.4 };
    },
  };
}

// ============ 3: schwebend, Beine haengen ============
function shot3({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-2, 5, 3], sun: 0.8 });
  sky(scene, 0x101418, 0x101418, 0x101418, 0x101418);
  const m = modul(scene, erdTextur());
  const man = kosmonaut(); scene.add(man.root);
  const c = cam(38);
  return {
    scene, camera: c,
    update(t) {
      man.root.position.set(0, 0.25 + 0.04 * Math.sin(t * 1.2), 0);
      man.root.rotation.set(0.08 * Math.sin(t * 0.8), 0.3, 0.12 + 0.05 * Math.sin(t));
      setPose(man, t, schwebe(t, 1.6), { neck: [0.1, 0, 0] });
      man.setMouth(0.05);
      const k = easeInOut(range(t, 0, 1.9));
      place(c, [lerp(1.7, 1.4, k), lerp(1.1, 1.2, k), lerp(2.7, 2.3, k)], [0, 1.05, 0]);
      return { bloom: 0.35 };
    },
  };
}

// ============ 4: Kapsel dockt an die Station ============
function shot4({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-15, 10, 14], sun: 3.0 });
  weltraum(scene);
  const e = earth(30); e.position.set(0, -36, -6); e.rotation.x = 1.3; scene.add(e);
  const st = station(); scene.add(st);
  const sz = new THREE.Group(); const kap = soyuz(); kap.scale.setScalar(0.38); kap.rotation.z = Math.PI / 2; sz.add(kap);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.33, 24, 16), new THREE.MeshStandardMaterial({ color: 0x8f9a7a, roughness: 0.6 })); orb.position.x = -0.95; sz.add(orb);
  const svc = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.9, 24), new THREE.MeshStandardMaterial({ color: 0xc9c9c2, roughness: 0.5, metalness: 0.4 })); svc.rotation.z = Math.PI / 2; svc.position.x = 0.45; sz.add(svc);
  const pm = new THREE.MeshStandardMaterial({ color: 0x1b2c5c, roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide });
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.6), pm); p.rotation.x = Math.PI / 2; p.position.set(0.45, 0, s * 1.2); sz.add(p); }
  sz.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(sz);
  const jets = glowSprite(0xbfdcff, 0.5); scene.add(jets);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      
      const k = easeOut(range(t, 0, 3.6));
      sz.position.set(lerp(9, 4.1, k), 0, 0);
      jets.position.set(sz.position.x - 1.3, 0, 0.25); jets.material.opacity = (k < 0.98 ? 0.6 : 0) * (0.6 + 0.4 * Math.sin(t * 40));
      const s = range(t, 3.5, 3.7) > 0 && range(t, 3.5, 3.7) < 1 ? shake(t * 4, 2) : [0, 0, 0];
      const a = lerp(0.7, 0.35, easeInOut(range(t, 0, 4.96)));
      place(c, [2.5 + Math.sin(a) * 9 + s[0], 2.2 + s[1], Math.cos(a) * 9], [3.0, -0.3, 0]);
      return { bloom: 0.7 };
    },
  };
}

// ============ 5: am Fenster, Tag und Nacht wechseln ============
function shot5({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [2, 4, -4], sun: 0.6 });
  const fov5 = 50;
  sky(scene, 0x101418, 0x101418, 0x101418, 0x101418);
  const m = modul(scene, erdTextur());
  const man = kosmonaut(); scene.add(man.root);
  const fl = new THREE.PointLight(0x9cc8ff, 0, 4); fl.position.set(0.6, 1.25, -1.1); scene.add(fl);
  const c = cam(fov5);
  return {
    scene, camera: c,
    update(t) {
      man.root.position.set(0.45, 0.2, -0.55);
      man.root.rotation.set(0, Math.PI + 0.15, 0);
      setPose(man, t, schwebe(t, 0.6), { neck: [0.05, 0.1, 0], lSh: [-0.3, 0, 0.5], rSh: [-0.3, 0, -0.5] });
      const tag = 0.5 + 0.5 * Math.sin(t * 5);
      m.fenster.material.color.setScalar(0.25 + 0.75 * tag); fl.intensity = 2.5 * tag;
      const k = easeOut(range(t, 0, 1.52));
      place(c, [lerp(2.5, 2.3, k), lerp(1.5, 1.45, k), lerp(-0.2, -0.35, k)], [0.45, 1.3, -0.9]);
      return { bloom: 0.5 };
    },
  };
}

// ============ 6: 7000 Runden um die Erde ============
function shot6({ makeStage }) {
  const scene = makeStage({ shadowSize: 2, sunDir: [-20, 6, 10], sun: 3.2 });
  weltraum(scene);
  const e = earth(8); scene.add(e);
  const st = station(); st.scale.setScalar(0.25); scene.add(st);
  const spur = []; const sm = new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.6 });
  for (let i = 0; i < 40; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), sm.clone()); scene.add(d); spur.push(d); }
  const bahn = new THREE.Group(); bahn.rotation.set(0.45, 0, 0.25); scene.add(bahn);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      e.rotation.y = t * 0.6; e.userData.wolken.rotation.y = t * 0.3;
      const w = 1.2 + 3.2 * easeIn(range(t, 0, 3.5));
      const ang = (q) => 0.8 * q + 1.6 * q * q;
      const pos = (q) => V(Math.cos(ang(q) * w / 1.2) * 9.4, 0, Math.sin(ang(q) * w / 1.2) * 9.4).applyEuler(bahn.rotation);
      st.position.copy(pos(t)); st.rotation.y = -ang(t) * w / 1.2;
      spur.forEach((d, i) => { d.position.copy(pos(Math.max(0, t - i * 0.025))); d.material.opacity = 0.6 * (1 - i / 40); });
      place(c, [0, lerp(7, 10, easeInOut(range(t, 0, 3.5))), lerp(40, 36, easeInOut(range(t, 0, 3.5)))], [0, 0, 0]);
      return { bloom: 0.8 };
    },
  };
}

// ============ 7: 437 Tage: Strichliste an der Wand ============
function shot7({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-2, 5, 3], sun: 0.8 });
  sky(scene, 0x101418, 0x101418, 0x101418, 0x101418);
  modul(scene, erdTextur());
  const c2 = document.createElement('canvas'); c2.width = 1024; c2.height = 512; const x = c2.getContext('2d');
  x.fillStyle = '#e9e4d6'; x.fillRect(0, 0, 1024, 512); x.strokeStyle = '#2b2b2b'; x.lineWidth = 4;
  let n = 0;
  for (let row = 0; row < 11 && n < 437; row++) for (let g = 0; g < 9 && n < 437; g++) {
    const bx = 30 + g * 110, by = 30 + row * 44;
    for (let i = 0; i < 4 && n < 437; i++, n++) { x.beginPath(); x.moveTo(bx + i * 16, by); x.lineTo(bx + i * 16 + 3, by + 32); x.stroke(); }
    if (n < 437) { x.beginPath(); x.moveTo(bx - 6, by + 26); x.lineTo(bx + 60, by + 6); x.stroke(); n++; }
  }
  const tt = new THREE.CanvasTexture(c2); tt.colorSpace = THREE.SRGBColorSpace;
  const tafel = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), new THREE.MeshStandardMaterial({ map: tt, roughness: 0.9 }));
  tafel.position.set(-0.2, 1.35, -1.3); scene.add(tafel);
  const man = kosmonaut(); scene.add(man.root);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      man.root.position.set(0.55, 0.15 + 0.03 * Math.sin(t * 1.4), 0.2);
      man.root.rotation.set(0, -0.35, 0.05 * Math.sin(t));
      setPose(man, t, schwebe(t, 0.7), { neck: [0, 0.2, 0], head: [0.05, 0.1, 0] });
      man.setMouth(0.15);
      const k = easeOut(range(t, 0, 1.86));
      place(c, [lerp(1.1, 0.9, k), 1.6, lerp(2.6, 2.3, k)], [0.25, 1.4, -0.4]);
      return { bloom: 0.35 };
    },
  };
}

// ============ Landeplatz ============
function landeplatz(scene) {
  sky(scene, 0x5f93cf, 0x9cc1e6, 0xd6e3ee, 0xc9bf9a);
  scene.add(steppe());
  const kap = soyuz(); kap.position.set(-1.8, 0, 0); kap.rotation.set(0, 0.4, 0.06); scene.add(kap);
  const p = parachute(); p.position.set(-6, 0.02, -6); p.rotation.z = 0.5; scene.add(p);
  const st = chair(); st.position.set(2.3, 0, 0.2); st.rotation.y = -Math.PI / 2; scene.add(st);
  return { kap };
}

// ============ 8: Kapsel gelandet ============
function shot8({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-8, 7, 6], sun: 2.6 });
  landeplatz(scene);
  const c = cam(38);
  return {
    scene, camera: c,
    update(t) {
      const k = easeInOut(range(t, 0, 3.06));
      place(c, [lerp(5, 3.4, k), lerp(4.5, 2.2, k), lerp(9, 6, k)], [-1.2, lerp(0.8, 1.1, k), 0]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 9: steigt aus, geht wackelig zum Stuhl ============
function gehen(p, wackel) {
  const s = Math.sin(p), c2 = Math.cos(p);
  return {
    lHip: [-0.42 * s, 0, 0.1], rHip: [0.42 * s, 0, -0.1],
    lKn: [0.15 + 0.55 * Math.max(0, Math.sin(p + 1.4)), 0, 0], rKn: [0.15 + 0.55 * Math.max(0, Math.sin(p + 1.4 + Math.PI)), 0, 0],
    lAn: [0.1, 0, -0.05], rAn: [0.1, 0, 0.05],
    lSh: [0.3 * s, 0, 0.55 + 0.1 * wackel], rSh: [-0.3 * s, 0, -0.55 - 0.1 * wackel], lEl: [-0.4, 0, 0], rEl: [-0.4, 0, 0],
    chest: [0.12, 0, 0.1 * c2 + 0.06 * wackel],
  };
}
function shot9({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-8, 7, 6], sun: 2.6 });
  landeplatz(scene);
  const man = kosmonaut(); scene.add(man.root);
  const c = cam(36);
  return {
    scene, camera: c,
    update(t) {
      const w = Math.sin(t * 2.3);
      const laufK = range(t, 0.35, 2.45);
      const x = lerp(-0.7, 2.0, smooth(laufK));
      const dreh = easeInOut(range(t, 2.35, 2.75));
      const sitz = easeInOut(range(t, 2.65, 3.1));
      man.root.position.set(lerp(x, 2.38, sitz), 0, 0.2 + 0.04 * w * (1 - sitz));
      man.root.rotation.set(0, lerp(Math.PI / 2, -Math.PI / 2, dreh), 0.06 * w * (1 - sitz));
      const g = gehen(laufK * Math.PI * 2 * 3.2, w);
      if (laufK <= 0) { g.lHip = [0, 0, 0.1]; g.rHip = [0, 0, -0.1]; g.lKn = [0.1, 0, 0]; g.rKn = [0.1, 0, 0]; }
      const pose = mix(g, SIT, sitz);
      man.setPose(pose);
      man.setMouth(0.1);
      const k = easeInOut(range(t, 0, 3.16));
      place(c, [lerp(0.2, 1.6, k), 1.4, lerp(4.6, 3.9, k)], [lerp(-0.2, 1.6, k), 0.9, 0]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 10: sitzt, laechelt, Kamera steigt in den Himmel ============
function shot10({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-8, 7, 6], sun: 2.6 });
  landeplatz(scene);
  const man = kosmonaut(); scene.add(man.root);
  man.root.position.set(2.38, 0, 0.2); man.root.rotation.y = -Math.PI / 2;
  const c = cam(36);
  const u = scene.userData.sky.material.uniforms;
  const top0 = new THREE.Color(0x5f93cf), mid0 = new THREE.Color(0x9cc1e6), nacht = new THREE.Color(0x020409);
  return {
    scene, camera: c,
    update(t) {
      setPose(man, t, SIT, { neck: [0.08, 0.1, 0], rSh: [-0.6, 0, -0.3], rEl: [-1.6, 0, 0] });
      man.setMouth(0.12 + 0.08 * smooth(range(t, 0.4, 0.9)));
      const k = easeInOut(range(t, 0.3, 3.1));
      const hoch = easeIn(range(t, 1.4, 3.1));
      u.top.value.copy(top0).lerp(nacht, hoch); u.mid.value.copy(mid0).lerp(nacht, hoch * 0.85);
      place(c, [lerp(0.9, 0.4, k), lerp(1.15, 3.5, k), lerp(1.4, 2.6, k)], [2.3, lerp(1.1, 9, hoch), lerp(0.2, -4, hoch)]);
      return { bloom: 0.3 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 2.22, build: shot1 },
  { start: 2.22, end: 4.8, build: shot2 },
  { start: 4.8, end: 6.68, build: shot3 },
  { start: 6.68, end: 11.64, build: shot4 },
  { start: 11.64, end: 13.16, build: shot5 },
  { start: 13.16, end: 16.7, build: shot6 },
  { start: 16.7, end: 18.56, build: shot7 },
  { start: 18.56, end: 21.62, build: shot8 },
  { start: 21.62, end: 24.78, build: shot9 },
  { start: 24.78, end: DURATION + 1, build: shot10 },
];
