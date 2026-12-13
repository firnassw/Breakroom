import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { CASES } from '../src/data.ts';

const chromePaths = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
const executablePath = chromePaths.find((p) => fs.existsSync(p));
assert.ok(executablePath, 'No Chrome/Edge executable found');

fs.mkdirSync('screenshots', { recursive: true });
const fileUrl = pathToFileURL(path.resolve('dist/detektif-second-account.html')).href;

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});

const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await context.newPage();
page.setDefaultTimeout(45000);

const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
});

await page.goto(fileUrl, { waitUntil: 'load' });
await page.waitForFunction(() => window.renderer?.info.render.calls > 0, null, { timeout: 15000 });
await page.waitForTimeout(450);

// Title screen screenshot & Escape modal check
await page.screenshot({ path: 'screenshots/title.png', animations: 'disabled' });
await page.click('[data-start-case="0"]');
await page.waitForSelector('#screen-intro:not(.hidden)');
await page.keyboard.press('Escape');
await page.waitForSelector('#screen-title:not(.hidden)');

async function probeLighting(label) {
  const res = await page.evaluate(() => {
    const lights = [];
    const casters = [];
    const srgbMissing = [];
    window.scene.traverse((o) => {
      if (o.isLight) lights.push(`${o.type}:${o.intensity}${o.castShadow ? ':shadow' : ''}`);
      if (o.isMesh && o.castShadow) casters.push(o.name || o.type);
      for (const m of [].concat(o.material ?? [])) {
        if (m.map && m.map.colorSpace !== 'srgb') srgbMissing.push(m.name || m.type);
      }
    });
    return {
      drawCalls: window.renderer.info.render.calls,
      canvas: [window.renderer.domElement.width, window.renderer.domElement.height],
      lights,
      environment: !!window.scene.environment,
      shadowMap: window.renderer.shadowMap.enabled,
      shadowCasters: casters.length,
      toneMapping: window.renderer.toneMapping,
      colorMapsNotSRGB: srgbMissing,
    };
  });
  assert.ok(res.drawCalls > 0, `${label}: drawCalls must be > 0`);
  assert.ok(res.lights.length > 0 && res.environment, `${label}: missing lights or environment`);
  assert.equal(res.shadowMap, true, `${label}: shadowMap disabled`);
  assert.ok(res.shadowCasters > 0, `${label}: no shadow casters`);
  assert.notEqual(res.toneMapping, 0, `${label}: toneMapping is 0`);
  assert.deepEqual(res.colorMapsNotSRGB, [], `${label}: color maps missing sRGB: ${res.colorMapsNotSRGB}`);
  return res;
}

for (let caseIdx = 0; caseIdx < CASES.length; caseIdx++) {
  const c = CASES[caseIdx];

  // Open case from title screen
  await page.click(`[data-start-case="${caseIdx}"]`);
  await page.waitForSelector('#screen-intro:not(.hidden)');
  await page.click('#btn-start-tkp');
  await page.waitForSelector('#stage-tkp:not(.hidden)');

  // Wait for camera fly-in (1.1s) to settle
  await page.waitForTimeout(1300);
  const probe = await probeLighting(`Case ${c.no}`);
  console.log(`Case ${c.no} probe:`, JSON.stringify(probe));

  // Take TKP screenshot before collecting items
  await page.screenshot({ path: `screenshots/case${c.no}-tkp.png`, animations: 'disabled' });

  // Verify every target projects inside visible non-HUD area (above bottom .tkp-tray)
  const coords = await page.evaluate(() => window.__GAME__.getTargetScreenCoords());
  const trayBox = await page.locator('.tkp-tray').boundingBox();
  for (const it of c.items) {
    const pt = coords[it.id];
    assert.ok(pt && pt.visible, `Case ${c.no} target ${it.id} not visible`);
    assert.ok(pt.x > 20 && pt.x < 1260 && pt.y > 60 && pt.y < 780, `Case ${c.no} target ${it.id} out of viewport: ${JSON.stringify(pt)}`);
    if (trayBox) {
      const underTray = pt.x >= trayBox.x && pt.x <= trayBox.x + trayBox.width && pt.y >= trayBox.y && pt.y <= trayBox.y + trayBox.height;
      assert.equal(underTray, false, `Case ${c.no} target ${it.id} occluded by bottom TKP tray at ${JSON.stringify(pt)}`);
    }
  }

  // Click all 6 targets using real mouse clicks
  for (const it of c.items) {
    const curCoords = await page.evaluate(() => window.__GAME__.getTargetScreenCoords());
    const pt = curCoords[it.id];
    console.log(`Case ${c.no} clicking ${it.id} at (${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);
    await page.mouse.move(pt.x, pt.y);
    await page.waitForTimeout(80);
    const pt2 = (await page.evaluate(() => window.__GAME__.getTargetScreenCoords()))[it.id];
    await page.mouse.click(pt2.x, pt2.y);
    await page.waitForTimeout(180);
  }
  const foundAfter = await page.evaluate(() => window.__GAME__.getState().caseState.found);
  console.log(`Case ${c.no} TKP clicked all 6; found=${JSON.stringify(foundAfter)}`);

  // Proceed to Lab
  await page.waitForSelector('#btn-to-lab:not(.hidden)');
  await page.click('#btn-to-lab');
  await page.waitForSelector('#stage-lab:not(.hidden)');

  // Toggle all 3 lenses and pick correct sample
  const lensBtns = await page.locator('#lab-lenses .lens-btn').all();
  for (const b of lensBtns) {
    const active = await b.evaluate((el) => el.classList.contains('active'));
    if (!active) await b.click();
  }
  if (caseIdx === 0) await page.screenshot({ path: 'screenshots/case1-lab.png', animations: 'disabled' });
  await page.click(`#lab-samples [data-sample="${c.lab.correct}"]`);
  await page.waitForSelector('#btn-to-interro:not(.hidden)');
  await page.click('#btn-to-interro');
  await page.waitForSelector('#stage-interro:not(.hidden)');

  // Interrogate all 3 suspects x 3 questions
  for (const s of c.suspects) {
    await page.click(`#suspect-tabs [data-suspect="${s.id}"]`);
    for (let q = 0; q < 3; q++) {
      await page.click(`#interro-questions [data-qidx="${q}"]`);
      await page.waitForTimeout(50);
    }
  }
  if (caseIdx === 0) await page.screenshot({ path: 'screenshots/case1-interro.png', animations: 'disabled' });

  await page.waitForSelector('#btn-to-corkboard:not(.hidden)');
  await page.click('#btn-to-corkboard');
  await page.waitForSelector('#stage-corkboard:not(.hidden)');
  if (caseIdx === 0) await page.screenshot({ path: 'screenshots/case1-corkboard.png', animations: 'disabled' });

  await page.click('#btn-to-reveal');
  await page.waitForSelector('#stage-reveal:not(.hidden)');

  // Step 1: pick culprit
  await page.click(`#reveal-step1 [data-accuse="${c.culprit}"]`);
  await page.waitForSelector('#reveal-step2:not(.hidden)');

  // Step 2: pick 2 valid coping cards
  for (const ck of c.coping.correct) {
    await page.click(`#reveal-step2 [data-coping="${ck}"]`);
  }
  await page.click('#btn-confirm-coping');
  await page.waitForSelector('#stage-solved:not(.hidden)');
  if (caseIdx === 0) await page.screenshot({ path: 'screenshots/case1-solved.png', animations: 'disabled' });

  const solvedText = await page.locator('#solved-breakdown').innerText();
  assert.ok(solvedText.includes('150/150'), `Case ${c.no} expected 150/150, got: ${solvedText}`);

  await page.click('#btn-solved-next');
  if (caseIdx < CASES.length - 1) {
    // Starts next case intro directly; go back to title only to keep loop uniform
    await page.waitForSelector('#screen-intro:not(.hidden)');
    await page.click('#btn-intro-back');
    await page.waitForSelector('#screen-title:not(.hidden)');
  }
}

// Final Summary screen
await page.waitForSelector('#screen-final:not(.hidden)');
const finalScore = await page.locator('#final-score').innerText();
const finalStars = await page.locator('#final-stars').innerText();
assert.equal(finalScore.trim(), '450 / 450');
assert.equal(finalStars.trim(), '9 / 9');
await page.fill('#lb-initials', 'S6C');
await page.click('#lb-form button[type="submit"]');
await page.screenshot({ path: 'screenshots/final-summary.png', animations: 'disabled' });

// Mobile responsiveness check (R-03: zero horizontal overflow at 390x844)
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(200);
const mobileCheck = await page.evaluate(() => ({
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth: window.innerWidth,
  lang: document.documentElement.lang,
  title: document.title,
}));
assert.ok(mobileCheck.scrollWidth <= mobileCheck.innerWidth, `Mobile overflow: ${mobileCheck.scrollWidth} > ${mobileCheck.innerWidth}`);
assert.equal(mobileCheck.lang, 'id');
assert.ok(mobileCheck.title.length > 0);
await page.click('#btn-final-menu');
await page.waitForSelector('#screen-title:not(.hidden)');
await page.screenshot({ path: 'screenshots/mobile-title.png', animations: 'disabled' });
await page.setViewportSize({ width: 1280, height: 800 });
await page.waitForTimeout(200);

// Verify WebGL context loss/restore recovery (per threejs-scene-setup)
await page.evaluate(async () => {
  if (!window.renderer.forceContextLoss) return;
  window.renderer.forceContextLoss();
  await new Promise((r) => setTimeout(r, 200));
  window.renderer.forceContextRestore();
  await new Promise((r) => setTimeout(r, 400));
});
const restoredCalls = await page.evaluate(() => window.renderer.info.render.calls);
assert.ok(restoredCalls > 0, 'WebGL did not resume rendering after context restore');

await browser.close();
assert.deepEqual(errors, [], `Browser errors detected: ${errors.join('; ')}`);
console.log('e2e.mjs: FULL 3-CASE PLAYTHROUGH PASSED (450/450, 9/9 stars, 0 errors, screenshots saved)');
