import * as THREE from 'three';
import { makeHuman } from './human.js';
import { materials } from './materials.js';
import { glowSprite } from './props.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

export const DURATION = 30.8;

export const CAPTIONS = [
  [0.00, 'If you lived for 122 years'], [2.48, 'you would watch'], [3.16, 'the whole world change'], [4.76, 'Jeanne Calment'],
  [5.36, 'was born in France'], [6.16, 'in 1875'], [7.76, '14 years before'], [8.92, 'the Eiffel Tower'], [10.10, 'As a girl'],
  [10.78, 'she met the painter'], [11.42, 'Van Gogh'], [11.94, "in her family's shop"], [13.14, 'She saw the first cars'],
  [14.56, 'the first airplanes'], [15.80, 'and people walking'], [16.64, 'on the Moon'], [17.84, 'Most people'],
  [18.28, 'slow down at 80'], [19.58, 'But at 85'], [20.74, 'she started fencing'], [21.92, 'At 100'], [22.80, 'she still rode'],
  [23.46, 'her bicycle'], [24.50, 'She lived to'], [25.08, '122 years'], [26.38, 'and 164 days'], [28.30, 'Nobody has ever'],
  [29.60, 'lived longer', 30.5],
];
export const FADES = [[19.42, 19.54, 19.60, 19.72]];

let S = 1; const rnd = () => (S = (S * 16807) % 2147483647) / 2147483647;
const M = () => materials();
function himmel(scene, top = 0x3f86d6, mid = 0x86bdea, hor = 0xe6eef0) {
  const u = scene.userData.sky.material.uniforms;
  u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(0xa89a80);
}
function boden(scene, farbe = 0xb8a98a) {
  scene.children.forEach(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; });
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#' + farbe.toString(16).padStart(6, '0'); x.fillRect(0, 0, 512, 512);
  x.strokeStyle = 'rgba(90,80,60,0.35)'; x.lineWidth = 2; for (let i = 0; i < 512; i += 32) for (let j = 0; j < 512; j += 32) x.strokeRect(i + ((j / 32) % 2) * 16, j, 32, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 40);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); b.rotation.x = -Math.PI / 2; b.receiveShadow = true; scene.add(b);
}
function haus(farbe, b = 4, h = 6, t = 4, dachFarbe = 0xb4553a) {
  const g = new THREE.Group();
  const k = new THREE.Mesh(new THREE.BoxGeometry(b, h, t), new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.85 })); k.position.y = h / 2; g.add(k);
  const dach = new THREE.Mesh(new THREE.BoxGeometry(b + 0.3, 0.3, t + 0.3), new THREE.MeshStandardMaterial({ color: dachFarbe, roughness: 0.8 })); dach.position.y = h + 0.15; g.add(dach);
  const fm = new THREE.MeshStandardMaterial({ color: 0x5b7a8a, roughness: 0.5 }), lm = new THREE.MeshStandardMaterial({ color: 0x3f6a4a, roughness: 0.7 });
  for (let i = 0; i < Math.floor((h - 1) / 1.8); i++) for (let j = -1; j <= 1; j += 2) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.0), fm); f.position.set(j * b * 0.25, 1.4 + i * 1.8, t / 2 + 0.01); g.add(f); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 1.0), lm); l.position.set(j * b * 0.25 + s * 0.45, 1.4 + i * 1.8, t / 2 + 0.02); g.add(l); } }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
function strasse(scene, z = -6, n = 8) {
  const farben = [0xe9d2a8, 0xd8b98a, 0xf0e2c4, 0xcfa878, 0xe2c79a];
  for (let i = 0; i < n; i++) { const h = haus(farben[i % 5], 4.2, 5 + (i % 3) * 1.6, 4); h.position.set(-16 + i * 4.4, 0, z); scene.add(h); }
}
function eiffel() {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x6e5638, roughness: 0.7, metalness: 0.3, side: THREE.DoubleSide });
  for (const [r1, r2, h, y] of [[6, 3.2, 6, 0], [3.2, 1.6, 8, 6.4], [1.6, 0.25, 13, 14.8]]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, h, 4, 1, true), m); f.position.y = y + h / 2; f.rotation.y = Math.PI / 4; g.add(f); }
  for (const y of [6.2, 14.4]) { const p = new THREE.Mesh(new THREE.BoxGeometry(y < 10 ? 5.2 : 2.6, 0.5, y < 10 ? 5.2 : 2.6), m); p.position.y = y; g.add(p); }
  return g;
}
// Frau: kein Bart, Dutt, langes Kleid. alt = graue Haare
function frau(kleidFarbe = 0x3a3f66) {
  const h = makeHuman('pilot');
  h.root.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0xb5562a) o.visible = false; });
  const dutt = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), M().hair); dutt.position.set(0, 0.07, -0.09); h.j.head.add(dutt);
  const kleid = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.34, 0.82, 24, 1, true), new THREE.MeshStandardMaterial({ color: kleidFarbe, roughness: 0.9, side: THREE.DoubleSide }));
  kleid.position.y = -0.38; kleid.castShadow = true; h.j.pelvis.add(kleid); h.kleid = kleid;
  return h;
}
function maler() {
  const h = makeHuman('pilot');
  const hut = new THREE.Group(); const hm = new THREE.MeshStandardMaterial({ color: 0xe3c46a, roughness: 0.8 });
  const kr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 32), hm); hut.add(kr);
  const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.09, 24), hm); kn.position.y = 0.045; hut.add(kn);
  hut.position.y = 0.13; h.j.head.add(hut);
  return h;
}
function stehend(h, t, extra = {}) {
  const p = { lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], ...extra };
  p.chest = [Math.sin(t * 1.6) * 0.012 + (extra.chest?.[0] || 0), 0, 0]; h.setPose(p);
}
function jahrHUD(scene, camera) {
  scene.add(camera);
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.19), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false }));
  m.position.set(0, 0.62, -3); m.renderOrder = 999; camera.add(m);
  let letzt = -1;
  m.set = (jahr) => { if (jahr === letzt) return; letzt = jahr; x.clearRect(0, 0, 512, 160); x.font = 'bold 120px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeStyle = 'rgba(0,0,0,0.6)'; x.strokeText(String(jahr), 256, 84); x.fillStyle = '#ffd34a'; x.fillText(String(jahr), 256, 84); t.needsUpdate = true; };
  return m;
}
function auto() {
  const g = new THREE.Group(); const sch = new THREE.MeshStandardMaterial({ color: 0x1d1d1f, roughness: 0.4, metalness: 0.4 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 1.3), sch); b.position.y = 0.75; g.add(b);
  const d = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 1.25), sch); d.position.set(-0.4, 1.4, 0); g.add(d);
  const rm = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
  for (const [x, z] of [[0.9, 0.7], [-0.9, 0.7], [0.9, -0.7], [-0.9, -0.7]]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.08, 10, 24), rm); r.position.set(x, 0.4, z); g.add(r); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
function doppeldecker() {
  const g = new THREE.Group(); const rm = new THREE.MeshStandardMaterial({ color: 0xc8b48a, roughness: 0.7 });
  const f = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.12, 3, 12), rm); f.rotation.z = Math.PI / 2; g.add(f);
  for (const y of [0.35, -0.25]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 5), rm); w.position.set(0.4, y, 0); g.add(w); }
  const lw = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 1.4), rm); lw.position.set(-1.4, 0, 0); g.add(lw);
  const prop = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 0.1), new THREE.MeshStandardMaterial({ color: 0x3a2a1a })); prop.position.x = 1.55; g.add(prop); g.prop = prop;
  return g;
}

// ============ 1: Zeitraffer: Strasse wird modern, Jahreszahl laeuft ============
function shot1({ makeStage }) {
  const scene = makeStage({ shadowSize: 12, sunDir: [-6, 9, 6], sun: 2.6 });
  himmel(scene); boden(scene); strasse(scene, -6);
  const tuerme = []; const tm = new THREE.MeshStandardMaterial({ color: 0x8a9aa8, roughness: 0.4, metalness: 0.5 });
  for (let i = 0; i < 7; i++) { const tt = new THREE.Mesh(new THREE.BoxGeometry(5, 1, 5), tm); tt.position.set(-15 + i * 5, 0, -16 - (i % 2) * 5); tt.userData.h = 14 + (i % 3) * 8; scene.add(tt); tuerme.push(tt); }
  const a = auto(); scene.add(a);
  const c = cam(40); const hud = jahrHUD(scene, c);
  return {
    scene, camera: c,
    update(t) {
      const k = smooth(range(t, 0.2, 4.6));
      hud.set(Math.round(lerp(1875, 1997, k)));
      tuerme.forEach((tt, i) => { const h = tt.userData.h * smooth(range(k, 0.3 + i * 0.06, 0.8 + i * 0.03)); tt.scale.y = Math.max(0.01, h); tt.position.y = h / 2; });
      a.visible = k > 0.25; a.position.set(lerp(-14, 16, (t * 0.4) % 1), 0, -1.5);
      place(c, [lerp(-1, 1, t / 4.76), 1.7, 11], [0, 7, -10]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 2: Maedchen in Arles, Eiffelturm waechst ============
function shot2({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-6, 9, 6], sun: 2.6 });
  himmel(scene); boden(scene); strasse(scene, -7, 5);
  const ef = eiffel(); ef.position.set(9, 0, -45); ef.scale.setScalar(1.3); scene.add(ef);
  const g = frau(0x8a3a3a); g.root.scale.setScalar(0.62); g.root.rotation.y = 0.3; scene.add(g.root);
  const c = cam(38); const hud = jahrHUD(scene, c);
  return {
    scene, camera: c,
    update(t) {
      M().hair.color.set(0x3a2c22);
      hud.set(1875 + Math.round(14 * smooth(range(t, 2.9, 5.0))));
      const bau = smooth(range(t, 3.0, 5.0)); ef.scale.set(1.3, Math.max(0.01, 1.3 * bau), 1.3);
      stehend(g, t, { rSh: [-0.2, 0, -0.3 - 0.3 * Math.sin(t * 3)], neck: [-0.05, 0.3 * smooth(range(t, 3, 3.6)), 0] });
      g.setMouth(0.15);
      const k = easeInOut(range(t, 0, 5.34));
      place(c, [lerp(1.0, 2.2, k), lerp(0.9, 1.6, k), lerp(2.4, 5, k)], [lerp(0, 4, k), lerp(0.8, 3.0, k), lerp(0, -10, k)]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 3: Laden: Maler kauft Stifte ============
function shot3({ makeStage }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [-3, 6, 5], sun: 1.6 });
  himmel(scene, 0x6b5a48, 0x6b5a48, 0x6b5a48); boden(scene, 0x8a6a4a);
  const wand = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ color: 0xc9b48e, roughness: 0.9 })); wand.position.set(0, 3, -2.2); scene.add(wand);
  const regal = new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.8 });
  for (const y of [1.2, 1.8, 2.4]) { const r = new THREE.Mesh(new THREE.BoxGeometry(4, 0.06, 0.4), regal); r.position.set(0, y, -2.0); scene.add(r); for (let i = 0; i < 10; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, 0.2), new THREE.MeshStandardMaterial({ color: [0xc04a3a, 0x3a6ac0, 0xe0c040, 0x4aa04a][i % 4] })); b.position.set(-1.8 + i * 0.4, y + 0.18, -2.0); scene.add(b); } }
  const theke = new THREE.Mesh(new THREE.BoxGeometry(3, 1.0, 0.7), regal); theke.position.set(0, 0.5, -0.6); theke.castShadow = true; scene.add(theke);
  const g = frau(0x8a3a3a); g.root.scale.setScalar(0.62); g.root.position.set(-0.4, 0.25, -1.3); scene.add(g.root);
  const kiste = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.4), regal); kiste.position.set(-0.4, 0.12, -1.3); scene.add(kiste);
  const m = maler(); m.root.position.set(0.75, 0, 0.25); m.root.rotation.y = Math.PI - 0.3; scene.add(m.root);
  const stifte = new THREE.Group(); for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), new THREE.MeshStandardMaterial({ color: [0xe0c040, 0xc04a3a, 0x3a6ac0, 0x4aa04a, 0xe08a30][i] })); s.rotation.z = Math.PI / 2; s.position.y = i * 0.018; stifte.add(s); } scene.add(stifte);
  const c = cam(36);
  return {
    scene, camera: c,
    update(t) {
      M().hair.color.set(0x3a2c22);
      const geben = smooth(range(t, 0.6, 1.4));
      stehend(g, t, { rSh: [-1.2 * geben, 0, -0.2], rEl: [-0.4, 0, 0], neck: [0.1, -0.3, 0] });
      stehend(m, t, { lSh: [-1.1 * smooth(range(t, 1.0, 1.6)), 0, 0.2], lEl: [-0.5, 0, 0], neck: [0.15, 0.2, 0] });
      g.setMouth(0.1); m.setMouth(0.1);
      g.root.updateMatrixWorld(true); m.root.updateMatrixWorld(true);
      const a = g.j.rWr.getWorldPosition(V(0, 0, 0)), b = m.j.lWr.getWorldPosition(V(0, 0, 0));
      stifte.position.copy(t < 1.7 ? a : b);
      const k = easeInOut(range(t, 0, 3.04));
      place(c, [lerp(1.9, 1.5, k), 1.75, lerp(2.4, 2.0, k)], [-0.1, 1.15, -0.9]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 4: Autos, Flugzeuge, Mond ============
function shot4({ makeStage }) {
  const scene = makeStage({ shadowSize: 10, sunDir: [-6, 9, 6], sun: 2.6 });
  himmel(scene); boden(scene); strasse(scene, -7, 7);
  const a = auto(); scene.add(a);
  const f = doppeldecker(); scene.add(f);
  const rak = new THREE.Group(); const rm = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 });
  const rz = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 6, 20), rm); rak.add(rz); const rs = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 20), rm); rs.position.y = 3.8; rak.add(rs);
  const flamme = glowSprite(0xffa040, 4); flamme.position.y = -3.6; rak.add(flamme); scene.add(rak);
  const mond = new THREE.Mesh(new THREE.SphereGeometry(4, 32, 24), new THREE.MeshStandardMaterial({ color: 0xd8d6cc, roughness: 0.9, emissive: 0x555550 })); mond.position.set(-20, 40, -60); scene.add(mond);
  const c = cam(44); const hud = jahrHUD(scene, c);
  return {
    scene, camera: c,
    update(t) {
      hud.set(t < 1.4 ? 1908 : (t < 2.7 ? 1927 : 1969));
      a.position.set(lerp(-12, 12, range(t, 0.1, 1.6)), 0, -1.5);
      f.position.set(lerp(25, -25, range(t, 1.2, 3.0)), 9, -12); f.prop.rotation.x = t * 40;
      const r = range(t, 2.6, 4.7); rak.position.set(8, -4 + easeIn(r) * 45, -30); rak.visible = r > 0;
      const u = scene.userData.sky.material.uniforms; const n = smooth(range(t, 2.6, 3.6));
      u.top.value.set(0x3f86d6).lerp(new THREE.Color(0x0a1230), n); u.mid.value.set(0x86bdea).lerp(new THREE.Color(0x2a3a6a), n);
      const blick = smooth(range(t, 1.0, 3.2));
      place(c, [0, 1.6, 9], [lerp(0, -4, blick), lerp(2, 18, blick), lerp(-4, -40, blick)]);
      return { bloom: 0.5 };
    },
  };
}

// ============ 5: mit 80 langsam ... aber mit 85 fechten ============
function shot5({ makeStage }) {
  const scene = makeStage({ shadowSize: 5, sunDir: [-4, 8, 6], sun: 2.6 });
  himmel(scene); boden(scene, 0xc9b896); strasse(scene, -7, 6);
  const w = frau(0x3a3f66); scene.add(w.root);
  const stock = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 8), new THREE.MeshStandardMaterial({ color: 0x4a3020 })); scene.add(stock);
  const degen = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0xd8dade, metalness: 0.9, roughness: 0.2 })); scene.add(degen);
  const glocke = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8, 0, Math.PI * 2, 0, 1.3), degen.material); scene.add(glocke);
  const puppe = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 1.5, 16), new THREE.MeshStandardMaterial({ color: 0xeeeae0, roughness: 0.8 })); puppe.position.set(1.4, 0.75, 0); puppe.castShadow = true; scene.add(puppe);
  const c = cam(38);
  return {
    scene, camera: c,
    update(t) {
      M().hair.color.set(0xdedad2);
      const fecht = smooth(range(t, 1.74, 2.2));
      const aus = smooth(range(t, 2.6, 3.0)) * (1 - smooth(range(t, 3.6, 4.0)));
      w.root.rotation.y = Math.PI / 2;
      if (fecht < 0.5) {
        const x = -1.2 + t * 0.25;
        w.root.position.set(x, 0, 0);
        const p = t * 3;
        w.setPose({ lHip: [-0.15 * Math.sin(p), 0, 0.07], rHip: [0.15 * Math.sin(p), 0, -0.07], lKn: [0.15, 0, 0], rKn: [0.15, 0, 0], chest: [0.25, 0, 0], neck: [-0.2, 0, 0], rSh: [-0.5, 0, -0.15], rEl: [-0.4, 0, 0], lSh: [0.05, 0, 0.16] });
        stock.visible = true; degen.visible = false; glocke.visible = false;
      } else {
        w.root.position.set(-0.7 + 0.35 * aus, 0, 0);
        w.setPose({ lHip: [0.3 * aus, 0, 0.2], rHip: [-0.8 - 0.5 * aus, 0, -0.1], rKn: [0.9 + 0.3 * aus, 0, 0], lKn: [0.3, 0, 0], rSh: [-1.5, 0, -0.1], rEl: [-0.2 + 0.2 * aus, 0, 0], lSh: [-0.6, 0, 1.4], lEl: [-1.4, 0, 0], chest: [0.1 + 0.2 * aus, 0, 0], neck: [-0.1, 0, 0], drop: -0.12 });
        stock.visible = false; degen.visible = true; glocke.visible = true;
      }
      w.root.updateMatrixWorld(true);
      const hand = w.j.rWr.getWorldPosition(V(0, 0, 0));
      stock.position.set(hand.x + 0.05, 0.45, hand.z);
      const dir = new THREE.Vector3(1, 0.05, 0).normalize();
      degen.position.copy(hand).addScaledVector(dir, 0.5); degen.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
      glocke.position.copy(hand).addScaledVector(dir, 0.06); glocke.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().negate());
      w.setMouth(0.1 + 0.2 * aus);
      place(c, [0.0, 1.3, 4.4], [0.0, 1.0, 0]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 6: mit 100 Velo fahren ============
function velo() {
  const g = new THREE.Group(); const fm = new THREE.MeshStandardMaterial({ color: 0x1f4a3a, roughness: 0.4, metalness: 0.5 }), rm = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.7 });
  const raeder = []; for (const x of [-0.55, 0.55]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 8, 32), rm); r.position.set(x, 0.36, 0); g.add(r); raeder.push(r); for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.66, 4), rm); sp.rotation.z = i * Math.PI / 6; r.add(sp); } }
  const rohr = (a, b, d = 0.02) => { const v = b.clone().sub(a); const m = new THREE.Mesh(new THREE.CylinderGeometry(d, d, v.length(), 8), fm); m.position.copy(a).addScaledVector(v, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize()); g.add(m); };
  rohr(V(-0.55, 0.36, 0), V(-0.05, 0.36, 0)); rohr(V(-0.05, 0.36, 0), V(-0.15, 0.85, 0)); rohr(V(-0.55, 0.36, 0), V(-0.15, 0.85, 0)); rohr(V(-0.15, 0.85, 0), V(0.45, 0.88, 0)); rohr(V(-0.05, 0.36, 0), V(0.45, 0.88, 0)); rohr(V(0.55, 0.36, 0), V(0.45, 1.05, 0));
  const lenker = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 8), fm); lenker.rotation.x = Math.PI / 2; lenker.position.set(0.43, 1.05, 0); g.add(lenker);
  const sattel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.12), rm); sattel.position.set(-0.17, 0.9, 0); g.add(sattel);
  const korb = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, 0.3), new THREE.MeshStandardMaterial({ color: 0xa8804a, roughness: 0.9 })); korb.position.set(0.62, 0.98, 0); g.add(korb);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.raeder = raeder; return g;
}
function shot6({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-4, 8, 6], sun: 2.6 });
  himmel(scene); boden(scene, 0xc9b896); strasse(scene, -6, 8);
  const v = velo(); scene.add(v);
  const w = frau(0x3a3f66); w.kleid.scale.y = 0.7; w.kleid.position.y = -0.28; v.add(w.root); w.root.rotation.y = Math.PI / 2; w.root.position.set(-0.22, -0.08, 0);
  const c = cam(38);
  return {
    scene, camera: c,
    update(t) {
      M().hair.color.set(0xdedad2);
      const x = -2 + t * 1.6; v.position.set(x, 0, 0); v.raeder.forEach(r => r.rotation.z = -t * 5);
      const p = t * 5;
      w.setPose({ lHip: [-1.0 + 0.35 * Math.sin(p), 0, 0.1], rHip: [-1.0 - 0.35 * Math.sin(p), 0, -0.1], lKn: [1.1 - 0.4 * Math.sin(p + 0.8), 0, 0], rKn: [1.1 + 0.4 * Math.sin(p + 0.8), 0, 0], lSh: [-0.9, 0, 0.15], rSh: [-0.9, 0, -0.15], lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0], chest: [0.25, 0, 0], neck: [-0.15, 0, 0] });
      w.setMouth(0.2);
      place(c, [x + lerp(-1.5, 1.5, t / 2.58), 1.3, 3.8], [x, 0.95, 0]);
      return { bloom: 0.3 };
    },
  };
}

// ============ 7: Torte mit Kerzen ============
function shot7({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-3, 6, 5], sun: 1.6 });
  himmel(scene, 0x7a6858, 0x7a6858, 0x7a6858); boden(scene, 0x8a6a4a);
  const wand = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ color: 0xd8c8a8, roughness: 0.9 })); wand.position.set(0, 3, -2.5); scene.add(wand);
  const tisch = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 32), new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.7 })); tisch.position.set(0, 0.75, 0.3); scene.add(tisch);
  const bein = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.75, 12), tisch.material); bein.position.set(0, 0.37, 0.3); scene.add(bein);
  const torte = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 32), new THREE.MeshStandardMaterial({ color: 0xf6efe4, roughness: 0.6 })); torte.position.set(0, 0.86, 0.35); scene.add(torte);
  const flammen = []; S = 3; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; const k = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 6), new THREE.MeshStandardMaterial({ color: [0xe05a5a, 0x5a9ae0, 0xe0c05a][i % 3] })); k.position.set(Math.cos(a) * 0.14, 0.97, 0.35 + Math.sin(a) * 0.14); scene.add(k); const f = glowSprite(0xffc060, 0.06); f.position.set(k.position.x, 1.02, k.position.z); scene.add(f); flammen.push(f); }
  const stuhl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.45), tisch.material); stuhl.position.set(0, 0.46, -0.45); scene.add(stuhl);
  const w = frau(0x3a3f66); w.root.position.set(0, 0, -0.5); scene.add(w.root);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      M().hair.color.set(0xdedad2);
      w.setPose({ lHip: [-1.5, 0, 0.1], rHip: [-1.5, 0, -0.1], lKn: [1.5, 0, 0], rKn: [1.5, 0, 0], drop: -0.47, lSh: [-0.6, 0, 0.2], rSh: [-0.6, 0, -0.2], lEl: [-0.9, 0, 0], rEl: [-0.9, 0, 0], chest: [0.15, 0, 0], neck: [0.1, 0, 0] });
      w.setMouth(0.12 + 0.15 * smooth(range(t, 1.2, 1.8)));
      flammen.forEach((f, i) => f.scale.setScalar(0.06 * (0.85 + 0.3 * Math.sin(t * 13 + i))));
      const k = easeOut(range(t, 0, 3.8));
      place(c, [lerp(0.6, 0.35, k), lerp(1.25, 1.2, k), lerp(2.3, 1.7, k)], [0, 1.05, -0.2]);
      return { bloom: 0.6 };
    },
  };
}

// ============ 8: ueber die Daecher hoch (Loop) ============
function shot8({ makeStage }) {
  const scene = makeStage({ shadowSize: 12, sunDir: [-6, 9, 6], sun: 2.6 });
  himmel(scene); boden(scene); strasse(scene, -6); strasse(scene, 6);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const k = easeInOut(range(t, 0, 2.8));
      place(c, [lerp(0, 1, k), lerp(1.7, 16, k), lerp(4, 14, k)], [0, lerp(3, 1, k), lerp(-8, -4, k)]);
      return { bloom: 0.3 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 4.76, build: shot1 },
  { start: 4.76, end: 10.1, build: shot2 },
  { start: 10.1, end: 13.14, build: shot3 },
  { start: 13.14, end: 17.84, build: shot4 },
  { start: 17.84, end: 21.92, build: shot5 },
  { start: 21.92, end: 24.5, build: shot6 },
  { start: 24.5, end: 28.3, build: shot7 },
  { start: 28.3, end: DURATION + 1, build: shot8 },
];
