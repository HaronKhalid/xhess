// Original 3D models for the puzzle and lesson paths. Rendered to images by render.mjs.
import * as THREE from 'three';

let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const M = {};
const mat = (color, opts = {}) => (M[color + JSON.stringify(opts)] ??= new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, flatShading: false, ...opts }));
function mesh(g, color, x = 0, y = 0, z = 0, opts) {
  const m = new THREE.Mesh(g, mat(color, opts));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  return m;
}
const G = () => new THREE.Group();
const add = (g, ...c) => (g.add(...c), g);
const box = (w, h, d, color, x, y, z, r = 0.04, o) => {
  const s = new THREE.Shape(), hw = w / 2 - r, hh = h / 2 - r;
  s.absarc(hw, hh, r, 0, Math.PI / 2); s.absarc(-hw, hh, r, Math.PI / 2, Math.PI); s.absarc(-hw, -hh, r, Math.PI, Math.PI * 1.5); s.absarc(hw, -hh, r, Math.PI * 1.5, Math.PI * 2);
  const geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.01, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.5, bevelSegments: 3, curveSegments: 4 });
  geo.center();
  return mesh(geo, color, x, y, z, o);
};
const cyl = (r1, r2, h, color, x, y, z, n = 24, o) => mesh(new THREE.CylinderGeometry(r1, r2, h, n), color, x, y, z, o);
const cone = (r, h, color, x, y, z, n = 24, o) => mesh(new THREE.ConeGeometry(r, h, n), color, x, y, z, o);
const ball = (r, color, x, y, z, o) => mesh(new THREE.SphereGeometry(r, 28, 20), color, x, y, z, o);
/** A lumpy sphere: leaves, rocks, snow. */
function lump(r, color, x, y, z, rough = 0.12, detail = 3, o) {
  const geo = new THREE.IcosahedronGeometry(r, detail), p = geo.attributes.position, v = new THREE.Vector3(), seen = new Map();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = v.toArray().map((n) => n.toFixed(3)).join();
    if (!seen.has(k)) seen.set(k, 1 + (rnd() - 0.5) * 2 * rough);
    v.multiplyScalar(seen.get(k)); p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return mesh(geo, color, x, y, z, { flatShading: true, ...o });
}
const lathe = (points, color, x = 0, y = 0, z = 0, o) => mesh(new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), 40), color, x, y, z, o);
const scatter = (g, n, radius, make) => { for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, d = radius * (0.55 + rnd() * 0.45); g.add(make(Math.cos(a) * d, Math.sin(a) * d, i)); } return g; };
const base = (color, r = 1.15) => { const g = cyl(r, r * 1.04, 0.1, color, 0, 0.05, 0, 40); g.scale.z = 0.9; return g; };
function flowers(g, n, radius, colors = ['#ffd45a', '#ff8fab', '#ffffff']) {
  return scatter(g, n, radius, (x, z, i) => add(G(), cyl(0.012, 0.012, 0.16, '#3f8a45', x, 0.16, z, 6), ball(0.055, colors[i % colors.length], x, 0.25, z)));
}
const tufts = (g, n, radius, color) => scatter(g, n, radius, (x, z) => { const t = G(); for (let k = 0; k < 4; k++) { const c = cone(0.035, 0.2 + rnd() * 0.1, color, x + (rnd() - 0.5) * 0.14, 0.18, z + (rnd() - 0.5) * 0.14, 6); c.rotation.set((rnd() - 0.5) * 0.5, 0, (rnd() - 0.5) * 0.5); t.add(c); } return t; });

function tree(leaf = ['#4f9d45', '#66b552', '#3f8a3d']) {
  const g = G();
  g.add(cyl(0.14, 0.22, 1.1, '#7b5231', 0, 0.55, 0, 10));
  g.add(lump(0.68, leaf[0], 0, 1.55, 0), lump(0.48, leaf[1], -0.35, 1.95, 0.2), lump(0.45, leaf[2], 0.42, 1.35, 0.25), lump(0.4, leaf[1], 0.2, 2.1, -0.15));
  return g;
}
function pine(leaf = '#2f7a4b', snow) {
  const g = add(G(), cyl(0.11, 0.15, 0.5, '#6d4a2e', 0, 0.25, 0, 10));
  [[0.72, 0.9, 0.85], [0.56, 0.8, 1.35], [0.4, 0.72, 1.85]].forEach(([r, h, y]) => {
    g.add(cone(r, h, leaf, 0, y, 0, 9, { flatShading: true }));
    if (snow) g.add(cone(r * 0.52, h * 0.52, '#f4f9ff', 0, y + h * 0.26, 0, 9, { flatShading: true }));
  });
  return g;
}
function roof(w, d, h, color) {
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); geo.translate(0, 0, -d / 2);
  return mesh(geo, color);
}
function cabin() {
  const g = G();
  g.add(box(1.6, 0.18, 1.35, '#9c9a92', 0, 0.09, 0));
  for (let i = 0; i < 6; i++) { g.add(box(1.5, 0.17, 1.22, i % 2 ? '#a2683b' : '#b27544', 0, 0.26 + i * 0.165, 0, 0.07)); }
  const gable = roof(1.5, 1.2, 0.7, '#a86d3f'); gable.position.set(0, 1.2, 0); g.add(gable);
  for (const s of [-1, 1]) {
    const slab = box(1.14, 0.1, 1.55, '#6e3f2b', s * 0.43, 1.57, 0); slab.rotation.z = -s * 0.75; g.add(slab);
    for (let i = 0; i < 4; i++) { const t = box(0.07, 0.07, 1.6, '#86503a', s * (0.14 + i * 0.22), 1.88 - i * 0.205, 0); t.rotation.z = -s * 0.75; g.add(t); }
  }
  g.add(box(0.14, 0.14, 1.62, '#5a3122', 0, 1.96, 0));
  g.add(box(0.36, 0.68, 0.08, '#5b3420', -0.3, 0.52, 0.62), ball(0.035, '#e8c25a', -0.19, 0.5, 0.68));
  g.add(box(0.44, 0.4, 0.06, '#f1e2c0', 0.34, 0.72, 0.62), box(0.36, 0.32, 0.07, '#ffd98a', 0.34, 0.72, 0.63, 0.02, { emissive: '#7a5a10' }), box(0.03, 0.34, 0.08, '#f1e2c0', 0.34, 0.72, 0.65, 0.008), box(0.38, 0.03, 0.08, '#f1e2c0', 0.34, 0.72, 0.65, 0.008));
  g.add(box(0.22, 0.6, 0.22, '#8d8a84', 0.42, 1.8, -0.3));
  return g;
}
function bench() {
  const g = G();
  for (const x of [-0.75, 0.75]) g.add(box(0.14, 0.5, 0.6, '#5d3b24', x, 0.25, 0), box(0.12, 0.62, 0.12, '#5d3b24', x, 0.78, -0.3));
  for (const z of [-0.2, 0, 0.2]) g.add(box(1.75, 0.09, 0.18, '#b9804c', 0, 0.55, z));
  g.add(box(1.75, 0.16, 0.08, '#c48a54', 0, 1.02, -0.32), box(1.75, 0.16, 0.08, '#c48a54', 0, 0.8, -0.32));
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.add(box(0.14, 0.04, 0.14, (i + j) % 2 ? '#3d5a45' : '#eee6cf', 0.05 + i * 0.14, 0.62, -0.2 + j * 0.14, 0.01));
  const k = piece('pawn', '#f4efe2'); k.scale.setScalar(0.42); k.position.set(-0.4, 0.6, 0); g.add(k);
  return g;
}
export function piece(kind, color) {
  const g = G(), o = { roughness: 0.35 };
  g.add(lathe([[0, 0], [0.5, 0], [0.52, 0.1], [0.42, 0.18], [0.44, 0.24], [0.3, 0.32], [0.18, 0.85], [0.3, 0.92], [0.3, 0.98], [0.16, 1.04], [0, 1.04]], color, 0, 0, 0, o));
  if (kind === 'pawn') g.add(ball(0.27, color, 0, 1.25, 0, o));
  if (kind === 'king') g.add(lathe([[0.16, 0], [0.3, 0.42], [0.32, 0.5], [0, 0.56]], color, 0, 1, 0, o), box(0.09, 0.38, 0.09, color, 0, 1.72, 0, 0.02, o), box(0.28, 0.09, 0.09, color, 0, 1.75, 0, 0.02, o));
  if (kind === 'rook') { g.add(cyl(0.34, 0.28, 0.34, color, 0, 1.18, 0, 32, o)); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const t = box(0.16, 0.16, 0.12, color, Math.cos(a) * 0.27, 1.42, Math.sin(a) * 0.27, 0.02, o); t.rotation.y = -a + Math.PI / 2; g.add(t); } }
  if (kind === 'knight') {
    const s = new THREE.Shape(); s.moveTo(-0.22, 0); s.lineTo(0.24, 0); s.bezierCurveTo(0.34, 0.45, 0.3, 0.75, 0.08, 0.92); s.lineTo(0.02, 1.08); s.lineTo(-0.08, 0.92); s.bezierCurveTo(-0.3, 0.84, -0.38, 0.62, -0.52, 0.46); s.quadraticCurveTo(-0.44, 0.3, -0.3, 0.38); s.quadraticCurveTo(-0.16, 0.46, -0.06, 0.44); s.quadraticCurveTo(-0.22, 0.24, -0.22, 0);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 4 }); geo.translate(0, 0, -0.1);
    g.add(mesh(geo, color, 0, 0.98, 0, o), ball(0.035, '#22242a', -0.14, 1.72, 0.17));
  }
  return g;
}
function pond() {
  const g = G();
  g.add(cyl(1.05, 1.1, 0.1, '#3fa9d6', 0, 0.05, 0, 40, { roughness: 0.15 }));
  for (let i = 0; i < 15; i++) { const a = (i / 15) * Math.PI * 2; g.add(lump(0.17 + rnd() * 0.08, i % 3 ? '#a9a69c' : '#8f8c83', Math.cos(a) * 1.08, 0.12, Math.sin(a) * 1.08, 0.2, 1)); }
  [[-0.35, 0.1], [0.3, -0.3], [0.25, 0.4]].forEach(([x, z], i) => {
    g.add(cyl(0.26, 0.26, 0.03, '#4fa84e', x, 0.115, z, 24));
    if (i < 2) for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2, p = ball(0.08, '#ff9dbb', x + Math.cos(a) * 0.08, 0.19, z + Math.sin(a) * 0.08); p.scale.set(1, 0.5, 1); g.add(p); }
    if (i < 2) g.add(ball(0.06, '#ffd45a', x, 0.23, z));
  });
  return g;
}
function bush(leaf = '#4f9d45') { const g = add(G(), lump(0.45, leaf, -0.25, 0.35, 0), lump(0.55, leaf, 0.3, 0.42, -0.1), lump(0.35, leaf, 0.1, 0.28, 0.4)); return flowers(g, 9, 0.9); }
const rocks = (color, snow) => { const g = add(G(), lump(0.55, color, 0, 0.35, 0, 0.22, 1), lump(0.34, color, 0.6, 0.22, 0.2, 0.25, 1), lump(0.24, color, -0.55, 0.15, 0.3, 0.25, 1)); if (snow) g.add(lump(0.36, '#f4f9ff', 0, 0.72, 0, 0.1, 2)); return g; };
function cactus() {
  const g = G(), green = '#4f9a58';
  const limb = (r, h, x, y, z = 0) => add(G(), cyl(r, r, h, green, x, y, z, 12, { flatShading: true }), ball(r, green, x, y + h / 2, z, { flatShading: true }));
  const arm = (s, y) => { const a = cyl(0.11, 0.11, 0.42, green, s * 0.34, y, 0, 12, { flatShading: true }); a.rotation.z = Math.PI / 2; return add(G(), a, limb(0.12, 0.55, s * 0.55, y + 0.27)); };
  g.add(limb(0.22, 1.8, 0, 0.9), arm(-1, 0.75), arm(1, 1.1), ball(0.09, '#ff6f91', 0, 2.05, 0));
  return add(g, lump(0.2, '#c9915a', 0.55, 0.12, 0.35, 0.2, 1), lump(0.13, '#c9915a', -0.5, 0.08, 0.4, 0.2, 1));
}
function mesa() {
  const g = G();
  [[0.95, 1.1, 0.5, '#b8703c', 0.25], [0.82, 0.9, 0.4, '#d08a4a', 0.7], [0.72, 0.78, 0.3, '#a9632f', 1.05], [0.66, 0.68, 0.22, '#e0a060', 1.31]].forEach(([a, b, h, c, y]) => g.add(cyl(a, b, h, c, 0, y, 0, 9, { flatShading: true })));
  return add(g, lump(0.35, '#c07c44', 1.05, 0.22, 0.4, 0.2, 1), lump(0.2, '#c07c44', -1.0, 0.12, 0.5, 0.2, 1));
}
function palm() {
  const g = G(); let x = 0;
  for (let i = 0; i < 8; i++) { x += i * 0.018; g.add(cyl(0.11 - i * 0.005, 0.13 - i * 0.005, 0.26, i % 2 ? '#8a6038' : '#9c6f42', x, 0.13 + i * 0.24, 0, 10)); }
  for (let k = 0; k < 7; k++) {
    const leaf = G(), a = (k / 7) * Math.PI * 2;
    for (let i = 0; i < 6; i++) { const s = ball(0.2 - i * 0.022, i % 2 ? '#3f9a4c' : '#53b05c', 0.18 + i * 0.19, -i * i * 0.022, 0); s.scale.set(1.25, 0.28, 0.85); leaf.add(s); }
    leaf.position.set(x, 2.06, 0); leaf.rotation.y = a; g.add(leaf);
  }
  return add(g, ball(0.12, '#7a4b22', x + 0.14, 1.9, 0.1), ball(0.12, '#7a4b22', x - 0.12, 1.9, 0.12));
}
function tent() {
  const g = G(), c = cone(1.05, 1.3, '#d9534f', 0, 0.65, 0, 4, { flatShading: true }); c.rotation.y = Math.PI / 4;
  const stripe = cone(0.55, 0.68, '#f4e3c1', 0, 0.97, 0, 4, { flatShading: true }); stripe.rotation.y = Math.PI / 4; stripe.scale.setScalar(1.03);
  const door = cone(0.3, 0.75, '#4a2a1c', 0, 0.37, 0.62, 3); door.scale.z = 0.35;
  g.add(c, stripe, door, cyl(0.02, 0.02, 0.45, '#5d3b24', 0, 1.5, 0, 6), box(0.28, 0.16, 0.02, '#ffcf5c', 0.15, 1.64, 0, 0.005));
  return add(g, lathe([[0, 0], [0.16, 0], [0.24, 0.18], [0.14, 0.36], [0.1, 0.4], [0.14, 0.44], [0, 0.44]], '#b86b3a', 0.95, 0, 0.4));
}
function lighthouse() {
  const g = rocks('#7e8a94');
  g.scale.setScalar(1.15);
  const t = G();
  for (let i = 0; i < 5; i++) t.add(cyl(0.34 - i * 0.03 - 0.03, 0.34 - i * 0.03, 0.34, i % 2 ? '#d9534f' : '#f6f1e6', 0, 0.55 + i * 0.34, 0));
  t.add(cyl(0.3, 0.3, 0.07, '#3b4250', 0, 2.11, 0), cyl(0.17, 0.17, 0.28, '#ffe08a', 0, 2.29, 0, 16, { emissive: '#b8860b' }), cone(0.27, 0.28, '#d9534f', 0, 2.57, 0), box(0.14, 0.24, 0.05, '#5b3420', 0, 0.55, 0.34));
  return add(G(), g, t);
}
function boat() {
  const g = G();
  const water = cyl(1.2, 1.2, 0.06, '#2f8fc4', 0, 0.03, 0, 40, { roughness: 0.2 }); water.scale.z = 0.7;
  const hull = mesh(new THREE.SphereGeometry(0.85, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#8a5a36', 0, 0.55, 0); hull.scale.set(1.2, 0.6, 0.5);
  const deck = cyl(0.85, 0.85, 0.05, '#c48a54', 0, 0.55, 0, 32); deck.scale.set(1.2, 1, 0.5);
  const sail = (w, h, c, x, s) => { const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(s * w, 0), new THREE.Vector2(0, h)]); const m = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }), c, x, 0.75, 0); return m; };
  return add(g, water, hull, deck, cyl(0.035, 0.035, 1.6, '#5d3b24', 0, 1.35, 0, 8), sail(0.75, 1.3, '#f7f3ea', 0.06, 1), sail(0.62, 1.05, '#e0667a', -0.06, -1), box(0.22, 0.13, 0.02, '#ffcf5c', 0.12, 2.13, 0, 0.005));
}
function coral() {
  const g = G();
  const branch = (x, y, z, len, tilt, turn, color, depth) => {
    const b = G(); b.position.set(x, y, z); b.rotation.set(0, turn, tilt);
    b.add(cyl(0.05 + depth * 0.02, 0.07 + depth * 0.02, len, color, 0, len / 2, 0, 8), ball(0.075 + depth * 0.02, color, 0, len, 0));
    if (depth > 0) { const c1 = branch(0, len * 0.75, 0, len * 0.72, 0.7, rnd() * 3, color, depth - 1), c2 = branch(0, len * 0.55, 0, len * 0.66, -0.75, rnd() * 3, color, depth - 1); b.add(c1, c2); }
    return b;
  };
  g.add(branch(0, 0.1, 0, 0.75, 0.05, 0, '#f0738c', 2), branch(-0.6, 0.1, 0.2, 0.5, 0.2, 1, '#ffa45c', 1), branch(0.62, 0.1, 0.1, 0.55, -0.2, 2, '#b77be0', 1));
  return add(g, lump(0.3, '#d9c08a', 0.25, 0.16, 0.5, 0.2, 1), lump(0.22, '#c4ab77', -0.3, 0.12, 0.55, 0.2, 1));
}
function island() { const g = add(G(), cyl(1.15, 1.3, 0.22, '#ecd49a', 0, 0.11, 0, 32)); const p = palm(); p.scale.setScalar(0.82); p.position.set(-0.15, 0.2, 0); g.add(p, lump(0.24, '#8f9aa2', 0.6, 0.3, 0.3, 0.2, 1), ball(0.12, '#ff8a65', 0.35, 0.26, 0.7)); return g; }
function mountain(rock = '#7b93b5', cap = '#f6faff') {
  const g = G();
  const peak = (r, h, x, z) => add(G(), cone(r, h, rock, x, h / 2, z, 7, { flatShading: true }), cone(r * 0.42, h * 0.42, cap, x, h * 0.79 + 0.012, z, 7, { flatShading: true }));
  return add(g, peak(0.95, 1.9, 0, -0.2), peak(0.65, 1.2, -0.75, 0.3), peak(0.55, 0.95, 0.75, 0.35));
}
function igloo() {
  const g = G();
  const dome = mesh(new THREE.SphereGeometry(0.95, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#eef6ff', 0, 0, 0, { flatShading: true });
  const door = cyl(0.38, 0.38, 0.55, '#e3effc', 0, 0.02, 0.88, 16); door.rotation.x = Math.PI / 2;
  const hole = cyl(0.26, 0.26, 0.04, '#35506e', 0, 0.02, 1.17, 16); hole.rotation.x = Math.PI / 2;
  return add(g, dome, door, hole, lump(0.22, '#f4f9ff', -0.95, 0.12, 0.5, 0.1, 2), lump(0.16, '#f4f9ff', 0.9, 0.1, 0.65, 0.1, 2));
}
function snowman() {
  const g = add(G(), ball(0.55, '#f6faff', 0, 0.5, 0), ball(0.39, '#f6faff', 0, 1.22, 0), ball(0.29, '#f6faff', 0, 1.77, 0));
  const nose = cone(0.07, 0.34, '#ff8a3d', 0, 1.76, 0.42, 10); nose.rotation.x = Math.PI / 2;
  for (const x of [-0.1, 0.1]) g.add(ball(0.04, '#22242a', x, 1.86, 0.27));
  const scarf = mesh(new THREE.TorusGeometry(0.27, 0.085, 12, 28), '#d9534f', 0, 1.54, 0); scarf.rotation.x = Math.PI / 2;
  return add(g, nose, scarf, cyl(0.3, 0.3, 0.05, '#2b2f38', 0, 2.01, 0), cyl(0.2, 0.2, 0.34, '#2b2f38', 0, 2.19, 0), ball(0.045, '#22242a', 0, 1.3, 0.39), ball(0.045, '#22242a', 0, 1.1, 0.39));
}
function crystals(colors, glow) {
  const g = rocks(glow ? '#3d3566' : '#5f7894'); g.scale.set(1, 0.6, 1);
  const out = add(G(), g);
  [[0, 0, 0.3, 1.6, 0, 0], [-0.4, 0.1, 0.2, 1.05, 0.35, 1], [0.42, 0.15, 0.18, 0.9, -0.4, 2], [0.15, 0.45, 0.13, 0.65, -0.15, 1]].forEach(([x, z, r, h, tilt, c]) => {
    const s = G(), color = colors[c % colors.length], o = { flatShading: true, roughness: 0.15, emissive: color, emissiveIntensity: glow ? 0.4 : 0.12 };
    s.add(cyl(r, r * 0.85, h, color, 0, h / 2, 0, 6, o), cone(r, r * 1.5, color, 0, h + r * 0.75, 0, 6, o)); s.position.set(x, 0.1, z); s.rotation.z = tilt; out.add(s);
  });
  return out;
}
function volcano() {
  const g = G(), lava = { emissive: '#d9480f', emissiveIntensity: 0.9 };
  g.add(cyl(0.34, 1.25, 1.35, '#5b3230', 0, 0.68, 0, 11, { flatShading: true }), cyl(0.3, 0.34, 0.05, '#ff7a3d', 0, 1.37, 0, 11, lava));
  for (const [a, l] of [[0.2, 0.75], [1.4, 0.45], [-0.9, 0.55]]) { const s = G(); const run = box(0.13, l, 0.05, '#ff7a3d', 0, 0, 0, 0.02, lava); run.position.set(0, 1.37 - l * 0.4, 0.34 + l * 0.27); run.rotation.x = -0.6; s.add(run); s.rotation.y = a; g.add(s); }
  g.add(lump(0.26, '#9a8d93', 0.1, 1.75, 0, 0.15, 2), lump(0.34, '#b0a4aa', -0.1, 2.12, 0, 0.15, 2), lump(0.22, '#c4babf', 0.25, 2.42, 0, 0.15, 2));
  return add(g, lump(0.3, '#46282a', 1.15, 0.2, 0.5, 0.25, 1), lump(0.2, '#46282a', -1.1, 0.13, 0.6, 0.25, 1));
}
function lantern() {
  const g = add(G(), cyl(0.3, 0.38, 0.16, '#3a3334', 0, 0.08, 0), cyl(0.07, 0.07, 1.35, '#3a3334', 0, 0.82, 0, 10), box(0.5, 0.08, 0.5, '#3a3334', 0, 1.52, 0), box(0.34, 0.42, 0.34, '#ffd27a', 0, 1.77, 0, 0.03, { emissive: '#ff9d2e', emissiveIntensity: 0.8 }));
  for (const x of [-0.19, 0.19]) for (const z of [-0.19, 0.19]) g.add(box(0.045, 0.46, 0.045, '#3a3334', x, 1.77, z, 0.01));
  const top = cone(0.42, 0.3, '#3a3334', 0, 2.14, 0, 4); top.rotation.y = Math.PI / 4;
  return add(g, top, ball(0.07, '#3a3334', 0, 2.33, 0), lump(0.28, '#8c3b3f', 0.55, 0.18, 0.2, 0.2, 1), lump(0.18, '#8c3b3f', -0.5, 0.11, 0.35, 0.2, 1));
}
function tower() {
  const g = G(), stone = '#8b80b8';
  g.add(cyl(0.52, 0.6, 1.5, stone, 0, 0.75, 0, 20), cyl(0.68, 0.55, 0.22, '#9d92c8', 0, 1.6, 0, 20));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const t = box(0.22, 0.22, 0.14, '#9d92c8', Math.cos(a) * 0.57, 1.8, Math.sin(a) * 0.57, 0.02); t.rotation.y = -a + Math.PI / 2; g.add(t); }
  g.add(cone(0.55, 0.8, '#4a3d86', 0, 2.1, 0, 20), cyl(0.015, 0.015, 0.4, '#d8d3ee', 0, 2.66, 0, 6), box(0.26, 0.15, 0.02, '#ffcf5c', 0.14, 2.77, 0, 0.005));
  const lit = { emissive: '#e0a020', emissiveIntensity: 0.7 };
  g.add(box(0.26, 0.45, 0.08, '#2c2450', 0, 0.23, 0.57), box(0.14, 0.22, 0.06, '#ffd27a', -0.24, 0.95, 0.49, 0.02, lit), box(0.14, 0.22, 0.06, '#ffd27a', 0.26, 1.18, 0.47, 0.02, lit));
  return g;
}
function mushrooms() {
  const g = G();
  const one = (s, x, z, c) => { const m = add(G(), cyl(0.14, 0.2, 0.7, '#e8e0f4', 0, 0.35, 0, 14)); const cap = mesh(new THREE.SphereGeometry(0.48, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), c, 0, 0.68, 0, { emissive: c, emissiveIntensity: 0.3, roughness: 0.4 }); cap.scale.y = 0.75; m.add(cap); for (let i = 0; i < 5; i++) { const a = i * 1.3 + x; m.add(ball(0.055, '#fff7d6', Math.cos(a) * 0.3, 0.93 - (i % 2) * 0.06, Math.sin(a) * 0.3, { emissive: '#7a6a20' })); } m.scale.setScalar(s); m.position.set(x, 0, z); return m; };
  return add(g, one(1.35, 0, -0.1, '#8b5cf6'), one(0.8, -0.7, 0.35, '#e25fa8'), one(0.6, 0.65, 0.45, '#38bdf8'));
}
function statue(kind, marble = '#ece6da') {
  const g = add(G(), cyl(0.85, 0.95, 0.2, '#b9b3a6', 0, 0.1, 0, 32), box(0.85, 0.5, 0.85, '#d5cfc2', 0, 0.45, 0, 0.05), box(1.0, 0.1, 1.0, '#e4ded2', 0, 0.74, 0));
  const p = piece(kind, marble); p.position.y = 0.79; if (kind === 'knight') p.rotation.y = 0.4; g.add(p);
  return flowers(g, 8, 1.15, ['#ffd45a', '#ffffff']);
}

const ground = (g, color, grass) => { if (grass) tufts(g, 7, 1.25, grass); return add(G(), g); };
export const MODELS = {
  meadow: [() => ground(cabin(), '', '#3f9a48'), () => flowers(ground(tree(), '', '#3f9a48'), 8, 1), () => ground(bench(), '', '#3f9a48'), () => pond(), () => ground(pine(), '', '#3f9a48'), () => bush()],
  desert: [() => mesa(), () => cactus(), () => tent(), () => palm(), () => rocks('#c07c44'), () => statue('rook', '#e8b77a')],
  ocean: [() => lighthouse(), () => boat(), () => island(), () => coral(), () => rocks('#6f8798'), () => statue('knight', '#cfe6ee')],
  ice: [() => mountain(), () => snowman(), () => igloo(), () => pine('#3b6f72', true), () => rocks('#8ba0ba', true), () => crystals(['#9fe3ff', '#c9f0ff', '#7cc8f5'])],
  ember: [() => volcano(), () => lantern(), () => tree(['#d9534f', '#ef7a4a', '#b83b45']), () => statue('king', '#4a3a3e'), () => rocks('#5d3436'), () => bush('#b8453f')],
  night: [() => tower(), () => crystals(['#a78bfa', '#67e8f9', '#f0abfc'], true), () => mushrooms(), () => statue('knight', '#c9c2e8'), () => pine('#3d3a78'), () => rocks('#4a4275')],
};
export const reseed = (n) => (seed = n);
