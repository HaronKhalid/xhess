// Turns the SVG sheets into the pictures the app loads: node render.cjs <svg dir> <out dir>. Needs Playwright.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs');
(async () => {
  const [src, out] = process.argv.slice(2), b = await chromium.launch(), p = await b.newPage();
  for (const f of fs.readdirSync(src).filter((x) => x.endsWith('.svg'))) for (const [cell, suf] of [[256, ''], [72, '-small']]) {
    const url = await p.evaluate(async ([svg, c]) => {
      const i = new Image(); i.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); await i.decode();
      const k = document.createElement('canvas'); k.width = c * 6; k.height = c * 2; k.getContext('2d').drawImage(i, 0, 0, c * 6, c * 2); return k.toDataURL('image/webp', 0.94);
    }, [fs.readFileSync(`${src}/${f}`, 'utf8'), cell]);
    fs.writeFileSync(`${out}/${f.replace('.svg', '')}-2d${suf}.webp`, Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close();
})();
