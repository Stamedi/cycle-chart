// Screenshots of the Chart screen with the sample data (?demo), for checking layout changes.
//   node scripts/shots.mjs <out-dir> [base-url]
// Needs the dev server running (npm run dev). Takes, at 390×844 (portrait) and 844×390 (landscape):
//   curve, paper (2 weeks and whole cycle), the rotated view, and the rotated view scrolled down.
import { chromium } from 'playwright';
import { mkdirSync, readdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';

const out = process.argv[2] || 'shots/now';
const base = (process.argv[3] || 'http://localhost:5173/') + '?demo';
mkdirSync(out, { recursive: true });

// Playwright's own Chromium if it is installed, otherwise any headless shell already in its cache
async function launch() {
  try { return await chromium.launch(); } catch (e) {
    const dir = `${homedir()}/Library/Caches/ms-playwright`;
    const hs = existsSync(dir) ? readdirSync(dir).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse() : [];
    for (const d of hs) {
      const exe = `${dir}/${d}/chrome-headless-shell-mac-arm64/chrome-headless-shell`;
      if (existsSync(exe)) return chromium.launch({ executablePath: exe });
    }
    throw e;
  }
}
const browser = await launch();
const shot = (p, name, full = false) => p.screenshot({ path: `${out}/${name}.png`, fullPage: full });

async function page(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  await p.goto(base);
  await p.waitForSelector('nav.tabs');
  return p;
}
const tab = (p, name) => p.click(`nav.tabs button:has-text("${name}")`);
const settle = (p) => p.waitForTimeout(350);

// portrait
let p = await page(390, 844);
await tab(p, 'Chart'); await settle(p);
await p.click('.seg button:has-text("Curve")'); await settle(p);
await shot(p, 'p-curve', true);
await shot(p, 'p-curve-top');
await p.click('.seg button:has-text("Paper chart")'); await settle(p);
await p.click('button:has-text("2 weeks")'); await settle(p);
await shot(p, 'p-paper-2w', true);
// half a column of manual scroll must snap back to a whole column
const sc = await p.$('#main .pscroll');
await sc.evaluate((el) => el.scrollBy({ left: 13 }));
await p.waitForTimeout(600);
console.log('snap check', await sc.evaluate((el) => {
  const col = +el.dataset.col;
  return { scrollLeft: el.scrollLeft, col, wholeColumn: el.scrollLeft % col === 0 };
}));
await p.click('button:has-text("Whole cycle")'); await settle(p);
await shot(p, 'p-paper-cycle', true);
await p.click('button[aria-label="Rotate to landscape"]'); await settle(p);
await shot(p, 'p-rot');
await p.$eval('#rot .rb', (el) => el.scrollTo(0, el.scrollHeight)); await settle(p);
await shot(p, 'p-rot-bottom');
await report(p, 'portrait rotated');
await p.context().close();

// landscape: Chart opens the rotated view by itself
p = await page(844, 390);
await tab(p, 'Chart'); await p.waitForTimeout(600);
await shot(p, 'l-rot');
await p.$eval('#rot .rb', (el) => el.scrollTo(0, el.scrollHeight)); await settle(p);
await shot(p, 'l-rot-bottom');
await report(p, 'landscape rotated');
await p.context().close();

await browser.close();

/** Are the rotated view's header buttons on screen and at least 44px? */
async function report(p, label) {
  const r = await p.$$eval('#rot .rh button', (bs) => bs.map((b) => {
    const r = b.getBoundingClientRect();
    return { name: b.getAttribute('aria-label'), w: Math.round(r.width), h: Math.round(r.height), on: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
  }));
  console.log(label, JSON.stringify(r));
}
