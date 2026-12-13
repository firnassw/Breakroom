import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { checkFormula } from '../game24/src/parser.ts';
import { solve } from '../game24/src/solver.ts';

const chromePaths = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
const executablePath = chromePaths.find((p) => fs.existsSync(p));
assert.ok(executablePath, 'No Chrome/Edge executable found');

fs.mkdirSync('screenshots', { recursive: true });
const fileUrl = pathToFileURL(path.resolve('dist/game-24.html')).href;

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});

// Laptop widescreen viewport (1280x800) with responsive touch support
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  hasTouch: true,
});
const page = await context.newPage();
page.setDefaultTimeout(20000);

const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
});

await page.goto(fileUrl, { waitUntil: 'load' });
await page.waitForSelector('#screen-setup:not(.hidden)');
await page.waitForFunction(() => window.renderer?.info.render.calls > 0, null, { timeout: 15000 });
await page.waitForTimeout(550);

const webglProbe = await page.evaluate(() => {
  const srgbMissing = [];
  window.scene.traverse((o) => {
    for (const m of [].concat(o.material ?? [])) {
      if (m.map && m.map.colorSpace !== 'srgb') srgbMissing.push(o.name || o.type);
    }
  });
  return {
    has3d: document.body.classList.contains('has-3d'),
    drawCalls: window.renderer.info.render.calls,
    shadowMap: window.renderer.shadowMap.enabled,
    srgbMissing,
  };
});
assert.equal(webglProbe.has3d, true, '3D mode must activate');
assert.ok(webglProbe.drawCalls > 0);
assert.equal(webglProbe.shadowMap, true);
assert.deepEqual(webglProbe.srgbMissing, []);

await page.screenshot({ path: 'screenshots/game24-setup.png', animations: 'disabled' });

// Verify touch targets >= 48px and no horizontal overflow on setup
const setupLayout = await page.evaluate(() => ({
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth: window.innerWidth,
  startHeight: document.querySelector('#setup-form button[type="submit"]').getBoundingClientRect().height,
  lang: document.documentElement.lang,
}));
assert.ok(setupLayout.scrollWidth <= setupLayout.innerWidth, 'Setup mobile horizontal overflow');
assert.ok(setupLayout.startHeight >= 52, `Start button height too small: ${setupLayout.startHeight}`);
assert.equal(setupLayout.lang, 'id');

// Start game with custom name
await page.fill('#name-input', 'Adit');
await page.click('#setup-form button[type="submit"]');
await page.waitForSelector('#screen-round:not(.hidden)');
const timerTxt = await page.locator('#timer-text').innerText();
assert.ok(timerTxt.includes('Sisa waktu') && timerTxt.includes('detik'), `Timer label mismatch: ${timerTxt}`);

// Assert widescreen 2-column tabletop & 4-across players on 1280x800
await page.waitForTimeout(1150); // wait for 3D card deal fly-in
const laptopLayout = await page.evaluate(() => {
  const tableRect = document.querySelector('.table-overlay').getBoundingClientRect();
  const dockRect = document.querySelector('#dock').getBoundingClientRect();
  const playerTops = [...document.querySelectorAll('#players .player')].map((p) => Math.round(p.getBoundingClientRect().top));
  return {
    sideBySide: dockRect.left > tableRect.left + 300,
    singleRowPlayers: Math.max(...playerTops) - Math.min(...playerTops) <= 4,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  };
});
assert.equal(laptopLayout.sideBySide, true, 'Laptop layout must render cards and dock side-by-side');
assert.equal(laptopLayout.singleRowPlayers, true, 'Laptop players must sit in 1 horizontal row');
assert.ok(laptopLayout.scrollWidth <= laptopLayout.innerWidth, 'Laptop round horizontal overflow');

await page.screenshot({ path: 'screenshots/game24-buzz.png', animations: 'disabled' });

// Verify Round 1 cards are 1..10 and solvable
let st = await page.evaluate(() => window.__GAME24__.getState());
assert.equal(st.round, 1);
assert.equal(st.cards.length, 4);
assert.ok(checkFormula(solve(st.cards), st.cards).ok, 'Round 1 cards not solvable');

// Test order & no self-pointing when human did not press (counted last at 60 s)
await page.evaluate(() => window.__GAME24__.forcePhaseTest.setHumanLast());
await page.waitForSelector('#dock-order:not(.hidden)');
const orderCheck = await page.evaluate(() => {
  const gs = window.__GAME24__.getState();
  const btns = [...document.querySelectorAll('#point-buttons .point-btn')].map((b) => ({
    id: Number(b.dataset.targetId),
    text: b.textContent,
  }));
  const rows = [...document.querySelectorAll('#order-list li')].map((li) => li.textContent.trim());
  return { gs, btns, rows };
});
assert.equal(orderCheck.gs.lastId, 0, 'Unpressed human must be counted last');
assert.ok(orderCheck.rows[orderCheck.rows.length - 1].includes('60,0 d'), 'Unpressed player must show 60,0 d last');
assert.equal(orderCheck.btns.some((b) => b.id === 0), false, 'Point buttons must never include self');
assert.equal(orderCheck.btns.length, 3, 'Must show 3 active bot targets');

// Click a bot target, wait for bot explanation result, verify round solution displayed
await page.click('#point-buttons .point-btn');
await page.waitForSelector('#dock-result:not(.hidden)');
const sol1 = await page.locator('#result-solution').innerText();
assert.ok(sol1.trim().length > 0, 'Solution must be shown after round');
await page.click('#btn-next');
await page.waitForSelector('#dock-buzz:not(.hidden)');

// --- ROUND 2 (Mandatory check: human explains with RIGHT formula) ---
st = await page.evaluate(() => window.__GAME24__.getState());
assert.equal(st.round, 2);
assert.ok(checkFormula(solve(st.cards), st.cards).ok, 'Round 2 cards not solvable');

await page.evaluate(() => window.__GAME24__.forcePhaseTest.setHumanPointed());
await page.waitForSelector('#dock-explain:not(.hidden)');

const expTimerTxt1 = await page.locator('#explain-timer').innerText();
const expSecs1 = Number((expTimerTxt1.match(/\d+/) || [0])[0]);
assert.ok(expTimerTxt1.includes('Sisa waktu') && expTimerTxt1.includes('detik'), `Explain timer missing label: ${expTimerTxt1}`);
assert.ok(expSecs1 >= 43 && expSecs1 <= 45, `Unexpected initial explain timer: ${expSecs1}`);
const expFillVisible = await page.locator('#explain-timer-fill').evaluate((n) => n.getBoundingClientRect().width > 50);
assert.equal(expFillVisible, true, 'Explain timer bar must be visible');

// Verify keypad touch sizes >= 52px
const keypadCheck = await page.evaluate(() => {
  const sizes = [...document.querySelectorAll('#keypad .key, #btn-submit')].map((el) => el.getBoundingClientRect().height);
  return {
    minHeight: Math.min(...sizes),
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  };
});
assert.ok(keypadCheck.minHeight >= 52, `Keypad/submit touch target < 52px: ${keypadCheck.minHeight}`);
assert.ok(keypadCheck.scrollWidth <= keypadCheck.innerWidth, 'Explain screen horizontal overflow');

// First test syntax rejection keeps player on explain screen cleanly
await page.fill('#formula', '(8 - 4');
await page.click('#btn-submit');
const errSyntax = await page.locator('#formula-error').innerText();
assert.ok(errSyntax.length > 0, 'Syntax error must be rejected');
await page.click('#key-clear');

// Test step-by-step calculation (= Hitung) without parentheses on Round 2 keypad
const stBeforeR2 = await page.evaluate(() => window.__GAME24__.getState());
const [c0, c1, c2] = stBeforeR2.cards;
await page.click('#keypad-cards .key[data-tok-id="1"]');
await page.click('#keypad .key[data-insert="+"]');
await page.click('#keypad-cards .key[data-tok-id="2"]');
assert.equal(await page.locator('#formula').inputValue(), `${c0} + ${c1}`);
const sum1 = c0 + c1;
assert.equal(await page.locator('#key-eval').isDisabled(), false, '= Hitung must enable for valid partial step');
assert.equal((await page.locator('#key-eval').innerText()).trim(), `= ${sum1}`);
await page.click('#key-eval');
assert.equal(await page.locator('#formula').inputValue(), `${sum1}`);
assert.ok((await page.locator('#step-trail').innerText()).includes(`${c0} + ${c1} = ${sum1}`));
assert.equal(await page.locator('#keypad-cards .key').count(), 3, 'Merged step must shrink keypad pool from 4 to 3');
await page.click('#keypad .key[data-insert="×"]');
await page.click('#keypad-cards .key[data-tok-id="3"]');
assert.equal((await page.locator('#key-eval').innerText()).trim(), `= ${sum1 * c2}`);
await page.waitForTimeout(350);
await page.screenshot({ path: 'screenshots/game24-explain-step.png', animations: 'disabled' });
await page.click('#key-clear');
assert.equal(await page.locator('#keypad-cards .key').count(), 4, 'Clear must restore all 4 cards');

// Enter valid solution for Round 2 cards and submit -> LAST presser loses 1 life!
const lastBeforeR2 = stBeforeR2.players[stBeforeR2.lastId];
await page.fill('#formula', stBeforeR2.solution);
await page.waitForTimeout(1150);
const expSecs2 = Number(((await page.locator('#explain-timer').innerText()).match(/\d+/) || [0])[0]);
assert.ok(expSecs2 < expSecs1, `Explain timer must count down (got ${expSecs1} -> ${expSecs2})`);
await page.screenshot({ path: 'screenshots/game24-explain.png', animations: 'disabled' });
await page.click('#btn-submit');
await page.waitForSelector('#dock-result:not(.hidden)');

const verdictR2 = await page.locator('#result-verdict').innerText();
const detailR2 = await page.locator('#result-detail').innerText();
const solR2 = await page.locator('#result-solution').innerText();
const timerHiddenR2 = await page.locator('#round-timer').evaluate((n) => n.classList.contains('hidden'));
const badgesR2 = await page.evaluate(() => ({
  lastBadge: document.querySelector('.player.is-last .badge-last')?.textContent.trim(),
  explainBadge: document.querySelector('.player.is-explaining .badge-explain')?.textContent.trim(),
}));
assert.equal(verdictR2.trim(), 'Benar!');
assert.equal(verdictR2.includes(stBeforeR2.solution), false, 'Formula must not be repeated in verdict');
assert.ok(solR2.includes(stBeforeR2.solution), 'Single formula display must show solution');
assert.ok(detailR2.includes('paling terakhir mencet, lalu menunjuk'), `Flow sentence missing: ${detailR2}`);
assert.equal(timerHiddenR2, true, 'Timer must be hidden once round ends');
assert.equal(badgesR2.lastBadge, 'Terakhir');
assert.equal(badgesR2.explainBadge, 'Menjelaskan');

const stAfterR2 = await page.evaluate(() => window.__GAME24__.getState());
assert.equal(stAfterR2.players[stBeforeR2.lastId].lives, lastBeforeR2.lives - 1, 'Last presser should lose 1 life on right formula');
await page.screenshot({ path: 'screenshots/game24-result.png', animations: 'disabled' });

// --- ROUND 3 (Mandatory check: WRONG formula rejected & pointed player loses 1 life) ---
await page.click('#btn-next');
await page.waitForSelector('#dock-buzz:not(.hidden)');
st = await page.evaluate(() => window.__GAME24__.getState());
assert.equal(st.round, 3);
assert.ok(checkFormula(solve(st.cards), st.cards).ok, 'Round 3 cards not solvable');

await page.evaluate(() => window.__GAME24__.forcePhaseTest.setHumanPointed());
await page.waitForSelector('#dock-explain:not(.hidden)');
const stBeforeR3 = await page.evaluate(() => window.__GAME24__.getState());
const humanLivesBefore = stBeforeR3.players[0].lives;

// Pick wrong formula #1: numbers NOT used exactly once -> rejected!
const wrongCountExpr = `${stBeforeR3.cards[0]} + ${stBeforeR3.cards[1]}`;
await page.fill('#formula', wrongCountExpr);
await page.click('#btn-submit');
await page.waitForSelector('#dock-result:not(.hidden)');

const verdictR3 = await page.locator('#result-verdict').innerText();
const detailR3 = await page.locator('#result-detail').innerText();
assert.ok(verdictR3.includes('Rumus salah'), `Expected Rumus salah, got: ${verdictR3}`);
assert.ok(detailR3.includes('masing-masing tepat sekali'), `Expected exact-use rejection reason, got: ${detailR3}`);
const stAfterR3 = await page.evaluate(() => window.__GAME24__.getState());
assert.equal(stAfterR3.players[0].lives, humanLivesBefore - 1, 'Pointed player should lose 1 life on wrong formula');

// --- ROUND 4 (Mandatory check: all 4 numbers used once, BUT result != 24 -> rejected!) ---
await page.click('#btn-next');
await page.waitForSelector('#dock-buzz:not(.hidden)');
// Also verify Spacebar slams the buzzer on laptop in Round 4
await page.keyboard.press('Space');
const buzzText = await page.locator('#btn-buzz .buzzer-main').innerText();
assert.equal(buzzText.trim(), 'TERCATAT');

// Reset round to explain as human for Round 4 wrong-sum test
const stR4 = await page.evaluate(() => window.__GAME24__.getState());
const sum4 = stR4.cards.reduce((a, b) => a + b, 0);
const exprNot24 = sum4 !== 24
  ? `${stR4.cards[0]} + ${stR4.cards[1]} + ${stR4.cards[2]} + ${stR4.cards[3]}`
  : `${stR4.cards[0]} × ${stR4.cards[1]} - ${stR4.cards[2]} - ${stR4.cards[3]}`;
assert.equal(checkFormula(exprNot24, stR4.cards).ok, false);

// Wait for bots or advance Round 4 directly to explain phase
await page.evaluate(() => window.__GAME24__.forcePhaseTest.setHumanPointed());
await page.waitForSelector('#dock-explain:not(.hidden)');
await page.fill('#formula', exprNot24);
await page.click('#btn-submit');
await page.waitForSelector('#dock-result:not(.hidden)');
const detailR4 = await page.locator('#result-detail').innerText();
assert.ok(detailR4.includes('bukan 24'), `Expected non-24 rejection reason, got: ${detailR4}`);

// Drain human last life if > 0 so we verify 0 nyawa = gugur & disabled buzzer
while (true) {
  const sCheck = await page.evaluate(() => window.__GAME24__.getState());
  if (sCheck.players[0].lives === 0) break;
  await page.click('#btn-next');
  await page.waitForSelector('#dock-buzz:not(.hidden)');
  await page.evaluate(() => window.__GAME24__.forcePhaseTest.setHumanPointed());
  await page.waitForSelector('#dock-explain:not(.hidden)');
  await page.evaluate(() => window.__GAME24__.forcePhaseTest.expireExplain());
  await page.waitForSelector('#dock-result:not(.hidden)');
  const expTimeoutDetail = await page.locator('#result-detail').innerText();
  assert.ok(expTimeoutDetail.includes('Waktu penjelasan habis'), `Expected explain timeout message, got: ${expTimeoutDetail}`);
}
// Human has 0 lives now -> click next -> verify next round has BUZZER DISABLED ("GUGUR")
await page.click('#btn-next');
await page.waitForSelector('#dock-buzz:not(.hidden)');
const eliminatedBtn = await page.evaluate(() => ({
  disabled: document.querySelector('#btn-buzz').disabled,
  label: document.querySelector('#btn-buzz .buzzer-main').textContent.trim(),
}));
assert.equal(eliminatedBtn.disabled, true, 'Eliminated player buzzer must be disabled');
assert.equal(eliminatedBtn.label, 'GUGUR');

// Continue rounds until 1 winner remains and screen-over appears
for (let guard = 0; guard < 18; guard++) {
  if ((await page.locator('#screen-over:not(.hidden)').count()) > 0) break;
  if ((await page.locator('#dock-buzz:not(.hidden)').count()) > 0) {
    await page.evaluate(() => window.__GAME24__.forcePhaseTest.expireRound());
    await page.waitForSelector('#dock-result:not(.hidden)', { timeout: 10000 });
  }
  await page.click('#btn-next');
  await page.waitForTimeout(80);
}

await page.waitForSelector('#screen-over:not(.hidden)');
await page.screenshot({ path: 'screenshots/game24-gameover.png', animations: 'disabled' });
await page.click('#btn-again');
await page.waitForSelector('#screen-round:not(.hidden)');
const resetState = await page.evaluate(() => window.__GAME24__.getState());
assert.equal(resetState.round, 1);
assert.ok(resetState.players.every((p) => p.lives === 3), 'All players must restart with 3 lives');

// Verify responsive mobile layout (390x844) without horizontal overflow + >= 52px targets
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(120);
const mobileCheck = await page.evaluate(() => ({
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth: window.innerWidth,
  buzzHeight: document.querySelector('#btn-buzz').getBoundingClientRect().height,
}));
assert.ok(mobileCheck.scrollWidth <= mobileCheck.innerWidth, 'Mobile fallback horizontal overflow');
assert.ok(mobileCheck.buzzHeight >= 52);

await browser.close();
assert.deepEqual(errors, [], `Browser errors detected: ${errors.join('; ')}`);
console.log('game24.e2e.mjs: FULL LAPTOP + MOBILE E2E PASSED (4 rounds + Spacebar buzzer + right/wrong formula + elimination + winner + Main Lagi + 0 errors)');
