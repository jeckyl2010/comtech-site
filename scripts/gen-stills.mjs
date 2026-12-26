// Photographs every view of the 3D model into src/assets/stills/. The pictures stand in for the model
// without WebGL or with reduced motion, and illustrate the other pages.
// Run after changing src/model: npm run stills, or for some views only: npm run stills -- line court
import { chromium } from 'playwright';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { preview } from 'astro';

// The names in `views` in src/model/stage.ts.
const views = ['mark', 'line', 'crossing', 'factory', 'world', 'registers', 'court', 'insurer', 'banks', 'network', 'platform', 'overview', 'tangle', 'fork', 'team'];
// Those also shown on cards, with how much of the picture the subject fills (below zero: a fixed distance). The last four are only in the work history.
const cards = { line: -1.25, crossing: -0.95, factory: 0.78, world: 0.74, registers: 0.76, court: 0.74, insurer: 0.74, banks: 0.76, network: 0.76, platform: 0.74, overview: 0.74, plants: 0.74, pension: 0.74, simulator: 0.66, onlinebank: 0.72 };
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'src/assets/stills');
mkdirSync(out, { recursive: true });
execSync('npx astro build --silent', { cwd: root, stdio: 'inherit' });
const server = await preview({ root, server: { port: 4321 }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  // Any page with a single view will do: each view is mounted there in turn.
  await page.goto(`http://localhost:${server.port}/contact/`);
  await page.waitForSelector('.scene.live');
  await page.addStyleTag({ content: 'body * { visibility: hidden; } .stage, .stage canvas { visibility: visible; } .stage { position: fixed !important; inset: 0; z-index: 9; transition: none !important; }' });
  const shots = [...views.map(view => ({ view })), ...Object.entries(cards).map(([view, fill]) => ({ view, fill }))]
    .filter(({ view }) => process.argv.length < 3 || process.argv.includes(view));
  for (const { view, fill } of shots) {
    await page.setViewportSize(fill ? { width: 1500, height: 1000 } : { width: 1920, height: 1080 });
    await page.evaluate(([name, fill]) => {
      document.dispatchEvent(new Event('astro:before-swap'));
      const scene = document.querySelector('.scene');
      scene.classList.remove('live');
      scene.dataset.view = name;
      if (fill) scene.dataset.framed = fill;
      const canvas = scene.querySelector('canvas');
      canvas.replaceWith(canvas.cloneNode());
      document.dispatchEvent(new Event('astro:page-load'));
    }, [view, fill]);
    await page.waitForSelector('.scene.live', { state: 'attached' });
    await page.waitForTimeout(6000);
    await page.screenshot({ path: path.join(out, `${view}${fill ? '-card' : ''}.jpg`), type: 'jpeg', quality: 90 });
  }
  console.log(`wrote ${shots.length} pictures to src/assets/stills`);
} finally {
  await browser.close();
  await server.stop();
}
