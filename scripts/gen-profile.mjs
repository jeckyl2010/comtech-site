// Prints /profile/ to public/anders-hybertz-profile.pdf, the file brokers download and forward.
// Run after changing src/data: npm run profile
import { chromium } from 'playwright';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { preview } from 'astro';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
execSync('npx astro build --silent', { cwd: root, stdio: 'inherit' });
const server = await preview({ root, server: { port: 4321 }, logLevel: 'error' });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`http://localhost:${server.port}/profile/`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const pdf = await page.pdf({ path: path.join(root, 'public/anders-hybertz-profile.pdf'), preferCSSPageSize: true, printBackground: true, tagged: true });
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length;
  if (pages !== 1) throw new Error(`the profile must fit one page, got ${pages}`);
  console.log('wrote public/anders-hybertz-profile.pdf');
} finally {
  await browser.close();
  await server.stop();
}
