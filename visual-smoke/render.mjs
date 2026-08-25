import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 900, height: 600 }, deviceScaleFactor: 1 });
await page.goto(new URL('./index.html', import.meta.url).href);
await page.waitForSelector('[data-smoke="ready"]');

const metrics = await page.evaluate(() => {
  const tiles = [...document.querySelectorAll('.tile')];
  const boxes = tiles.map((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
  return {
    title: document.title,
    tileCount: tiles.length,
    boxes,
    overflowX: document.documentElement.scrollWidth > innerWidth
  };
});

const outDir = fileURLToPath(new URL('./out/', import.meta.url));
const screenshotPath = fileURLToPath(new URL('./out/smoke.png', import.meta.url));
const reportPath = fileURLToPath(new URL('./out/report.json', import.meta.url));
await fs.mkdir(outDir, { recursive: true });
await page.screenshot({ path: screenshotPath, fullPage: true });
await fs.writeFile(reportPath, JSON.stringify(metrics, null, 2));
const png = await fs.readFile(screenshotPath);
console.log('VISUAL_REPORT=' + JSON.stringify(metrics));
console.log('SCREENSHOT_SHA256=' + crypto.createHash('sha256').update(png).digest('hex'));
console.log('SCREENSHOT_BASE64=' + png.toString('base64'));
await browser.close();
