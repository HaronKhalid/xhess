// Redraws the Android icons and splash screens from the Xhess mark, at the sizes already in the project.
// Usage: npm i --no-save puppeteer-core, then node tools/android-icons.mjs  (CHROME sets the browser path.)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const puppeteer = createRequire((process.env.SCENERY_DEPS ?? process.cwd()) + '/')('puppeteer-core');
const RES = 'android/app/src/main/res', BG = '#18191b';
const mark = `<path fill="#f2f0ec" d="M4 6h17v2.5h-3.3L38.6 39.5H44V42H25.5v-2.5h4L8.8 8.5H4z"/><path fill="#f294a6" d="M29 6h15v2.5h-5.5L27.8 20.8l-1.5-2.2 8.7-10.1H29zM4 42v-2.5h5.6l10.7-12.4 1.5 2.3-8.6 10.1H19V42z"/>`;
/** The mark centred on a w by h canvas, `share` of the shorter side wide. */
function svg(w, h, share, back) {
  const m = Math.min(w, h), s = (m * share) / 40;
  const bg = back === 'square' ? `<rect width="${w}" height="${h}" rx="${m * 0.18}" fill="${BG}"/>` : back === 'round' ? `<circle cx="${w / 2}" cy="${h / 2}" r="${m / 2}" fill="${BG}"/>` : back === 'full' ? `<rect width="${w}" height="${h}" fill="${BG}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${bg}<g transform="translate(${w / 2 - 24 * s} ${h / 2 - 24 * s}) scale(${s})">${mark}</g></svg>`;
}

const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const page = await browser.newPage();
let n = 0;
for (const dir of readdirSync(RES)) for (const f of readdirSync(join(RES, dir))) {
  if (!f.endsWith('.png')) continue;
  const file = join(RES, dir, f), png = readFileSync(file), w = png.readUInt32BE(16), h = png.readUInt32BE(20);
  const [share, back] = f === 'splash.png' ? [0.3, 'full'] : f === 'ic_launcher_foreground.png' ? [0.46, ''] : f === 'ic_launcher_round.png' ? [0.62, 'round'] : [0.66, 'square'];
  await page.setViewport({ width: w, height: h });
  await page.setContent(`<style>*{margin:0}svg{display:block}</style>${svg(w, h, share, back)}`);
  writeFileSync(file, await page.screenshot({ omitBackground: true }));
  n++;
}
await browser.close();
console.log(`${n} images drawn`);
