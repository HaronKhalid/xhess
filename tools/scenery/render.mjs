// Renders the models in models.js to public/scenery/<zone>-<n>.webp.
// Usage: npm i --no-save three puppeteer-core, then node tools/scenery/render.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, '../../public/scenery');
const require = createRequire(process.env.SCENERY_DEPS ? pathToFileURL(process.env.SCENERY_DEPS + '/x.js') : import.meta.url);
const three = path.dirname(require.resolve('three')), puppeteer = require('puppeteer-core');
const PAGE = `<!doctype html><script type="importmap">{"imports":{"three":"/three/three.module.js"}}</script><script type="module">
import * as THREE from 'three';
import { MODELS, reseed } from '/models.js';
const SIZE = 384, renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(SIZE, SIZE); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
window.render = (zone, i) => {
  reseed(1000 + i * 97 + zone.length);
  const scene = new THREE.Scene(), model = MODELS[zone][i]();
  scene.add(model, new THREE.HemisphereLight('#eaf4ff', '#5b4a3a', 1.5));
  const sun = new THREE.DirectionalLight('#fff0d6', 2.6); sun.position.set(-4, 7, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0005; Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  const rim = new THREE.DirectionalLight('#9fc4ff', 0.9); rim.position.set(5, 3, -4);
  scene.add(sun, rim);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.32 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // Isometric view, framed to the model and its shadow.
  const b = new THREE.Box3().setFromObject(model), c = b.getCenter(new THREE.Vector3());
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  cam.position.set(c.x + 8, c.y + 7, c.z + 8); cam.lookAt(c); cam.updateMatrixWorld();
  let r = 0; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const p = new THREE.Vector3(x, y, z).applyMatrix4(cam.matrixWorldInverse); r = Math.max(r, Math.abs(p.x), Math.abs(p.y)); }
  r *= 0.98; Object.assign(cam, { left: -r, right: r, top: r, bottom: -r }); cam.updateProjectionMatrix();
  renderer.render(scene, cam);
  return renderer.domElement.toDataURL('image/webp', 0.86);
};
window.count = Object.fromEntries(Object.entries(MODELS).map(([k, v]) => [k, v.length]));
</script>`;
const server = http.createServer((req, res) => {
  if (req.url === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end(PAGE);
  if (req.url !== '/models.js' && !req.url.startsWith('/three/')) return res.writeHead(404).end();
  const file = req.url === '/models.js' ? path.join(here, 'models.js') : path.join(three, path.basename(req.url));
  res.writeHead(200, { 'content-type': 'text/javascript' }).end(fs.readFileSync(file));
}).listen(0);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log(e.message));
await page.goto(`http://localhost:${server.address().port}/`);
await page.waitForFunction(() => window.count);
fs.mkdirSync(out, { recursive: true });
let total = 0;
for (const [zone, n] of Object.entries(await page.evaluate(() => window.count))) for (let i = 0; i < n; i++) {
  const data = Buffer.from((await page.evaluate((z, i) => window.render(z, i), zone, i)).split(',')[1], 'base64');
  fs.writeFileSync(`${out}/${zone}-${i}.webp`, data); total += data.length;
}
console.log('wrote', fs.readdirSync(out).length, 'images,', Math.round(total / 1024), 'KB');
await browser.close(); server.close();
