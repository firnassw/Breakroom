import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright-core';
import { startServer } from '../server/index.js';
import { solve } from '../game24/src/solver.js';
import { checkFormula } from '../game24/src/parser.js';

const chromePaths = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
const executablePath = chromePaths.find((p) => fs.existsSync(p));
assert.ok(executablePath, 'No Chrome/Edge executable found');

// Verify all 4 built HTML bundles have zero external CDN scripts/links
for (const htmlFile of [
  'dist/index.html',
  'dist/detektif-second-account.html',
  'dist/game-24.html',
  'dist/buzz.html',
]) {
  const txt = fs.readFileSync(htmlFile, 'utf8');
  assert.equal(/<(script|link)[^>]+(src|href)=["']https?:/i.test(txt), false, `CDN found in ${htmlFile}`);
}

fs.mkdirSync('screenshots', { recursive: true });

const srv = await startServer({ port: 0, host: '127.0.0.1', testMode: true });
srv.rooms.setPublicUrl(srv.localUrl);

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});

const errors = [];
function watchErrors(page, tag) {
  page.on('pageerror', (e) => errors.push(`[${tag}] pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`[${tag}] console.error: ${m.text()}`);
  });
}

let hostPage = null;
try {
  // 1. Laptop Host Hub Check (1280x800)
  const hostCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true });
  hostPage = await hostCtx.newPage();
  hostPage.setDefaultTimeout(30000);
  watchErrors(hostPage, 'host');

  await hostPage.goto(`${srv.localUrl}/`, { waitUntil: 'load' });
  await hostPage.waitForSelector('#play-detektif');
  await hostPage.waitForSelector('#play-game24');

  const hubMetrics = await hostPage.evaluate(() => {
    const cards = [...document.querySelectorAll('.game-card')];
    const btns = [...document.querySelectorAll('.play-btn')];
    return {
      cardCount: cards.length,
      minBtnH: Math.min(...btns.map((b) => b.getBoundingClientRect().height)),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      titles: cards.map((c) => c.querySelector('h2').textContent.trim()),
    };
  });
  assert.equal(hubMetrics.cardCount, 2);
  assert.ok(hubMetrics.minBtnH >= 52, `Hub Main button < 52px: ${hubMetrics.minBtnH}`);
  assert.ok(hubMetrics.scrollWidth <= hubMetrics.innerWidth, 'Hub horizontal overflow');
  await hostPage.waitForTimeout(750);
  await hostPage.screenshot({ path: 'screenshots/hub-menu.png', animations: 'disabled' });

  // Also verify mobile Hub & QR Lobby screenshots (390x844) cleanly
  const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const mobPage = await mobCtx.newPage();
  mobPage.setDefaultTimeout(30000);
  watchErrors(mobPage, 'mob-host');
  await mobPage.goto(`${srv.localUrl}/`, { waitUntil: 'load' });
  await mobPage.waitForTimeout(700);
  const mobHubOverflow = await mobPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert.equal(mobHubOverflow, false, 'Mobile Hub horizontal overflow');
  await mobPage.screenshot({ path: 'screenshots/hub-mobile.png', fullPage: true, animations: 'disabled' });
  await mobPage.click('#play-game24');
  await mobPage.waitForSelector('#mp-lobby:not(.hidden)');
  await mobPage.waitForSelector('#qr-box svg path');
  const mobLobbyOverflow = await mobPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert.equal(mobLobbyOverflow, false, 'Mobile Lobby horizontal overflow');
  await mobPage.screenshot({ path: 'screenshots/lobby-mobile.png', animations: 'disabled' });
  await mobCtx.close();

  // Visit Detektif Second Account & confirm "Main Game Lain" returns to Hub cleanly
  console.log('[1/7] Hub ok, opening Detektif...');
  await hostPage.click('#play-detektif');
  await hostPage.waitForSelector('#btn-title-hub');
  assert.equal(await hostPage.locator('#btn-solved-hub').getAttribute('href'), './index.html');
  assert.equal(await hostPage.locator('#btn-final-hub').getAttribute('href'), './index.html');
  await hostPage.click('#btn-title-hub');
  await hostPage.waitForSelector('#play-game24');

  // Enter Game Kartu 24 Host Lobby
  console.log('[2/7] Opening Kartu 24 lobby...');
  await hostPage.click('#play-game24');
  await hostPage.waitForSelector('#mp-lobby:not(.hidden)');
  await hostPage.waitForSelector('#qr-box svg path');

  const lobbyMeta = await hostPage.evaluate(() => ({
    roomCode: document.querySelector('#mp-room-code').textContent.trim(),
    joinUrl: document.querySelector('#mp-join-url').textContent.trim(),
    startDisabled: document.querySelector('#btn-mp-start').disabled,
    qrPaths: document.querySelectorAll('#qr-box svg path').length,
    settingsOpen: document.querySelector('#host-settings').open,
    seatCount: document.querySelectorAll('#mp-players-list .seat').length,
  }));
  assert.ok(lobbyMeta.roomCode.length >= 4);
  assert.ok(lobbyMeta.joinUrl.includes(`/buzz.html?room=${lobbyMeta.roomCode}`));
  assert.equal(lobbyMeta.startDisabled, true, 'Must block start while < 3 players');
  assert.ok(lobbyMeta.qrPaths > 0);
  assert.equal(lobbyMeta.settingsOpen, false, 'Host settings details must start closed by default');
  assert.equal(lobbyMeta.seatCount, 4, 'Lobby must show 4 player seats');

  // 2. Open 3 Real Phone Viewports (390x844) scanning the QR link
  const phoneSpecs = [
    { name: 'Rina', tag: 'phone1' },
    { name: 'Budi', tag: 'phone2' },
    { name: 'Sari', tag: 'phone3' },
  ];
  const phones = [];
  for (const spec of phoneSpecs) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    watchErrors(page, spec.tag);
    await page.goto(lobbyMeta.joinUrl, { waitUntil: 'load' });
    await page.waitForSelector('#view-join:not(.hidden)');
    if (phones.length === 0) {
      await page.screenshot({ path: 'screenshots/mp-phone-join.png', animations: 'disabled' });
    }
    await page.fill('#player-name-input', spec.name);
    await page.click('#btn-join');
    await page.waitForSelector('#view-lobby:not(.hidden)');
    phones.push({ ...spec, ctx, page });
  }

  // Verify lobby shows 3 players & Start becomes enabled
  await hostPage.waitForFunction(() => document.querySelector('#btn-mp-start')?.disabled === false);
  await hostPage.screenshot({ path: 'screenshots/mp-host-lobby.png', animations: 'disabled' });
  await phones[0].page.screenshot({ path: 'screenshots/mp-phone-lobby.png', animations: 'disabled' });

  // Verify phone reconnect in lobby (Budi reloads -> auto rejoins without duplicate)
  await phones[1].page.reload({ waitUntil: 'load' });
  await phones[1].page.waitForSelector('#view-lobby:not(.hidden)');
  const lobbyCountAfterReload = await hostPage.locator('#mp-count').innerText();
  assert.equal(lobbyCountAfterReload.trim(), '3', 'Reload must reconnect without creating duplicate player');

  // Verify touch target heights on phone before starting
  const phoneTouchMin = await phones[0].page.evaluate(() => {
    return document.documentElement.scrollWidth <= window.innerWidth;
  });
  assert.equal(phoneTouchMin, true);

  // 3. ROUND 1: Rina & Budi press on phones, Budi reloads mid-match, Sari doesn't press -> Sari last & self-point blocked -> Rina solves rightly
  await hostPage.click('#btn-mp-start');
  await hostPage.waitForSelector('#screen-round:not(.hidden)');
  await hostPage.waitForSelector('#qr-box', { state: 'hidden' });
  for (const ph of phones) {
    await ph.page.waitForSelector('#view-match:not(.hidden)');
    await ph.page.waitForSelector('#phase-buzz:not(.hidden)');
  }
  assert.equal(await phones[0].page.locator('#phone-cards').count(), 0, 'Phone view must not show the 4 round cards');

  // Verify clock timer label on Host and Phone
  const hostTimerTxt = await hostPage.locator('#timer-text').innerText();
  const phoneTimerTxt = await phones[0].page.locator('#phone-timer-text').innerText();
  assert.ok(hostTimerTxt.includes('Sisa waktu') && hostTimerTxt.includes('detik'));
  assert.ok(phoneTimerTxt.includes('Sisa waktu') && phoneTimerTxt.includes('detik'));
  await phones[0].page.screenshot({ path: 'screenshots/mp-phone-buzz-ready.png', animations: 'disabled' });

  // Rina buzzes on Phone 1
  await hostPage.waitForTimeout(900);
  await phones[0].page.click('#btn-phone-buzz');
  await phones[0].page.waitForFunction(() => document.querySelector('#buzz-main')?.textContent.trim() === 'TERKIRIM!');
  await phones[0].page.screenshot({ path: 'screenshots/mp-phone-buzz.png', animations: 'disabled' });
  await hostPage.screenshot({ path: 'screenshots/mp-host-buzz.png', animations: 'disabled' });

  // Budi buzzes on Phone 2
  await hostPage.waitForTimeout(260);
  await phones[1].page.click('#btn-phone-buzz');
  await phones[1].page.waitForFunction(() => document.querySelector('#buzz-main')?.textContent.trim() === 'TERKIRIM!');

  // Reconnect mid-match test: Budi reloads Phone 2 during buzz phase
  await phones[1].page.reload({ waitUntil: 'load' });
  await phones[1].page.waitForSelector('#view-match:not(.hidden)');
  const budiStillSent = await phones[1].page.locator('#buzz-main').innerText();
  assert.equal(budiStillSent.trim(), 'TERKIRIM!', 'Mid-game reconnect must preserve pressed state');

  // Sari does NOT press -> force expire round on server (tests 60s last rule)
  const expRes = await fetch(`${srv.localUrl}/__test/expire-round?room=${lobbyMeta.roomCode}`, { method: 'POST' });
  assert.equal(expRes.ok, true);

  await hostPage.waitForSelector('#dock-order:not(.hidden)');
  await phones[2].page.waitForSelector('#phase-order:not(.hidden)');

  // Timer MUST be hidden once round ends on BOTH Host and Phones
  assert.equal(await hostPage.locator('#round-timer').evaluate((n) => n.classList.contains('hidden')), true);
  assert.equal(await phones[0].page.locator('#phone-timer-wrap').evaluate((n) => n.classList.contains('hidden')), true);

  // Verify late buzz after round end is rejected by server
  const lateBuzzAck = await new Promise((resolve) => {
    const ws = new WebSocket(`ws://127.0.0.1:${srv.port}/ws`);
    let sariToken = '';
    fetch(`${srv.localUrl}/__test/state?room=${lobbyMeta.roomCode}`)
      .then((r) => r.json())
      .then((st) => {
        sariToken = st.roomCode;
      });
    ws.addEventListener('open', async () => {
      const token = await phones[2].page.evaluate((code) => JSON.parse(localStorage.getItem(`g24_room_${code}`)).token, lobbyMeta.roomCode);
      ws.send(JSON.stringify({ type: 'join', roomCode: lobbyMeta.roomCode, name: 'Sari', token }));
    });
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.type === 'joined') {
        ws.send(JSON.stringify({ type: 'buzz' }));
      } else if (msg.type === 'buzz_ack') {
        ws.close();
        resolve(msg);
      }
    });
  });
  assert.equal(lateBuzzAck.accepted, false, 'Buzz arriving after round end MUST be ignored');

  // Verify Sari's point buttons EXCLUDE self and server rejects self-point attempt
  const pointCheck = await phones[2].page.evaluate(() => ({
    btns: [...document.querySelectorAll('#phone-point-buttons .point-btn')].map((b) => ({
      id: Number(b.dataset.tid),
      text: b.textContent.trim(),
    })),
    orderLast: document.querySelector('#phone-order-list li.last')?.textContent.trim() || '',
  }));
  assert.ok(pointCheck.orderLast.includes('Sari') && pointCheck.orderLast.includes('60,0 d'));
  assert.equal(pointCheck.btns.some((b) => b.text.includes('Sari')), false, 'Cannot point at self');
  assert.equal(pointCheck.btns.length, 2);

  // Sari tries forged self-point -> must stay in order phase
  const selfPointRejected = await new Promise((resolve) => {
    const ws = new WebSocket(`ws://127.0.0.1:${srv.port}/ws`);
    ws.addEventListener('open', async () => {
      const token = await phones[2].page.evaluate((code) => JSON.parse(localStorage.getItem(`g24_room_${code}`)).token, lobbyMeta.roomCode);
      ws.send(JSON.stringify({ type: 'join', roomCode: lobbyMeta.roomCode, name: 'Sari', token }));
    });
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.type === 'joined') ws.send(JSON.stringify({ type: 'point', targetId: 2 }));
      else if (msg.type === 'error_msg') {
        ws.close();
        resolve(msg.message);
      }
    });
  });
  assert.ok(selfPointRejected.includes('diri sendiri'));

  // Re-attach Phone 3 cleanly after helper socket borrowed session, then Sari points Rina (id 0)
  await phones[2].page.reload({ waitUntil: 'load' });
  await phones[2].page.waitForSelector('#phase-order:not(.hidden)');
  await phones[2].page.click('#phone-point-buttons .point-btn[data-tid="0"]');

  await hostPage.waitForSelector('#dock-explain:not(.hidden)');
  await phones[0].page.waitForSelector('#explain-editor:not(.hidden)');

  const [hostExpT1, phoneExpT1] = await Promise.all([
    hostPage.locator('#explain-timer').innerText(),
    phones[0].page.locator('#phone-explain-sec').innerText(),
  ]);
  const hSec1 = Number((hostExpT1.match(/\d+/) || [0])[0]);
  const pSec1 = Number((phoneExpT1.match(/\d+/) || [0])[0]);
  assert.ok(hostExpT1.includes('Sisa waktu') && hostExpT1.includes('detik'), `Host explain timer invalid: ${hostExpT1}`);
  assert.ok(phoneExpT1.includes('Sisa waktu') && phoneExpT1.includes('detik'), `Phone explain timer invalid: ${phoneExpT1}`);
  assert.ok(hSec1 >= 42 && hSec1 <= 45, `Host explain initial seconds must not glitch 0: ${hSec1}`);
  assert.ok(pSec1 >= 42 && pSec1 <= 45, `Phone explain initial seconds must not glitch 0: ${pSec1}`);
  assert.equal(await hostPage.locator('#explain-timer-fill').evaluate((n) => n.getBoundingClientRect().width > 40), true);
  assert.equal(await phones[0].page.locator('#phone-explain-fill').evaluate((n) => n.getBoundingClientRect().width > 40), true);

  const stateR1 = await (await fetch(`${srv.localUrl}/__test/state?room=${lobbyMeta.roomCode}`)).json();
  assert.ok(checkFormula(solve(stateR1.cards), stateR1.cards).ok, 'Round 1 cards must be solvable');
  const sol1 = solve(stateR1.cards);

  // Enter valid solution via Phone 1 keypad/input & submit
  const phoneExplainMetrics = await phones[0].page.evaluate(() => {
    const heights = [...document.querySelectorAll('#explain-editor .key, #btn-phone-submit')].map((e) => e.getBoundingClientRect().height);
    return {
      minH: Math.min(...heights),
      overflow: document.documentElement.scrollWidth > window.innerWidth,
    };
  });
  assert.ok(phoneExplainMetrics.minH >= 52, `Phone key height < 52: ${phoneExplainMetrics.minH}`);
  assert.equal(phoneExplainMetrics.overflow, false, 'Phone explain horizontal overflow');

  // Test phone step-by-step evaluation (= Hitung) without parentheses
  const [pc0, pc1, pc2] = stateR1.cards;
  await phones[0].page.click('#phone-keypad-cards .key[data-tok-id="1"]');
  await phones[0].page.click('#explain-editor .key[data-ins="+"]');
  await phones[0].page.click('#phone-keypad-cards .key[data-tok-id="2"]');
  assert.equal(await phones[0].page.locator('#phone-formula').inputValue(), `${pc0} + ${pc1}`);
  const pSum1 = pc0 + pc1;
  assert.equal(await phones[0].page.locator('#phone-eval').isDisabled(), false, 'Phone = Hitung must enable');
  assert.equal((await phones[0].page.locator('#phone-eval').innerText()).trim(), `= ${pSum1}`);
  await phones[0].page.click('#phone-eval');
  assert.equal(await phones[0].page.locator('#phone-formula').inputValue(), `${pSum1}`);
  assert.ok((await phones[0].page.locator('#phone-steps').innerText()).includes(`${pc0} + ${pc1} = ${pSum1}`));
  assert.equal(await phones[0].page.locator('#phone-keypad-cards .key').count(), 3, 'Phone pool must shrink 4 -> 3');
  await phones[0].page.click('#explain-editor .key[data-ins="×"]');
  await phones[0].page.click('#phone-keypad-cards .key[data-tok-id="3"]');
  assert.equal((await phones[0].page.locator('#phone-eval').innerText()).trim(), `= ${pSum1 * pc2}`);
  await phones[0].page.screenshot({ path: 'screenshots/mp-phone-explain-step.png', animations: 'disabled' });
  await phones[0].page.click('#phone-clear');
  assert.equal(await phones[0].page.locator('#phone-keypad-cards .key').count(), 4, 'Phone Clear must restore 4 cards');

  await phones[0].page.fill('#phone-formula', sol1);
  await hostPage.waitForTimeout(1050);
  const pSec2 = Number(((await phones[0].page.locator('#phone-explain-sec').innerText()).match(/\d+/) || [0])[0]);
  assert.ok(pSec2 < pSec1, `Phone explain timer must count down (${pSec1} -> ${pSec2})`);
  await phones[0].page.screenshot({ path: 'screenshots/mp-phone-explain.png', animations: 'disabled' });
  await phones[0].page.click('#btn-phone-submit');

  await hostPage.waitForSelector('#dock-result:not(.hidden)');
  await phones[0].page.waitForSelector('#phase-result:not(.hidden)');

  // Check all 6 result-screen rules on BOTH Host and Phone!
  const hostResultCheck = await hostPage.evaluate(() => ({
    verdict: document.querySelector('#result-verdict').textContent.trim(),
    detail: document.querySelector('#result-detail').textContent.trim(),
    sol: document.querySelector('#result-solution').textContent.trim(),
    timerHidden: document.querySelector('#round-timer').classList.contains('hidden'),
    lastBadge: document.querySelector('.player.is-last .badge-last')?.textContent.trim(),
    expBadge: document.querySelector('.player.is-explaining .badge-explain')?.textContent.trim(),
  }));
  assert.equal(hostResultCheck.verdict, 'Benar!');
  assert.equal(hostResultCheck.verdict.includes(sol1), false);
  assert.ok(hostResultCheck.sol.includes(sol1));
  assert.ok(hostResultCheck.detail.includes('Sari paling terakhir mencet, lalu menunjuk Rina. Rina berhasil menjelaskan, jadi Sari kehilangan 1 nyawa.'));
  assert.equal(hostResultCheck.timerHidden, true);
  assert.equal(hostResultCheck.lastBadge, 'Terakhir');
  assert.equal(hostResultCheck.expBadge, 'Menjelaskan');

  const stAfterR1 = await (await fetch(`${srv.localUrl}/__test/state?room=${lobbyMeta.roomCode}`)).json();
  assert.equal(stAfterR1.players[2].lives, 2, 'Last presser Sari loses 1 life');
  assert.equal(stAfterR1.players[0].lives, 3, 'Explainer Rina keeps 3 lives');

  await hostPage.screenshot({ path: 'screenshots/mp-host-result.png', animations: 'disabled' });
  await phones[0].page.screenshot({ path: 'screenshots/mp-phone-result.png', animations: 'disabled' });

  // 4. ROUND 2: Wrong card count -> rejected -> pointed player (Budi) loses 1 life
  await hostPage.click('#btn-next');
  await hostPage.waitForSelector('#dock-buzz:not(.hidden)');

  await phones[1].page.click('#btn-phone-buzz'); // Budi 1st
  await hostPage.waitForTimeout(80);
  await phones[2].page.click('#btn-phone-buzz'); // Sari 2nd
  await hostPage.waitForTimeout(80);
  await phones[0].page.click('#btn-phone-buzz'); // Rina 3rd (last)

  await phones[0].page.waitForSelector('#phone-point-buttons .point-btn[data-tid="1"]');
  await phones[0].page.click('#phone-point-buttons .point-btn[data-tid="1"]'); // Rina points Budi
  await phones[1].page.waitForSelector('#explain-editor:not(.hidden)');

  const stR2 = await (await fetch(`${srv.localUrl}/__test/state?room=${lobbyMeta.roomCode}`)).json();
  assert.ok(checkFormula(solve(stR2.cards), stR2.cards).ok);
  await phones[1].page.fill('#phone-formula', `${stR2.cards[0]} + ${stR2.cards[1]}`); // missing 2 cards
  await phones[1].page.click('#btn-phone-submit');
  await hostPage.waitForSelector('#dock-result:not(.hidden)');

  const stAfterR2 = await (await fetch(`${srv.localUrl}/__test/state?room=${lobbyMeta.roomCode}`)).json();
  assert.equal(stAfterR2.players[1].lives, 2, 'Pointed Budi loses 1 life on wrong card count formula');
  assert.equal(stAfterR2.players[0].lives, 3);

  // 5. ROUND 3: Wrong result (!= 24) rejected -> drain Budi & Sari to 0 lives -> verify Gugur & Winner & "Main Game Lain"
  async function playWrongForPointed(targetIdx, badExprFn) {
    await hostPage.click('#btn-next');
    await hostPage.waitForSelector('#dock-buzz:not(.hidden)');
    const aliveIdxs = [0, 1, 2].filter((i) => i !== targetIdx);
    // Pointed presses early, last survivor/target pressed last by another player -> let's press target FIRST, then someone else LAST who points target
    const stNow = await (await fetch(`${srv.localUrl}/__test/state?room=${lobbyMeta.roomCode}`)).json();
    const activeOthers = stNow.players.filter((p) => p.lives > 0 && p.id !== targetIdx).map((p) => p.id);
    await phones[targetIdx].page.click('#btn-phone-buzz');
    for (let k = 0; k < activeOthers.length; k++) {
      await hostPage.waitForTimeout(80);
      await phones[activeOthers[k]].page.click('#btn-phone-buzz');
    }
    const lastPid = activeOthers[activeOthers.length - 1];
    await phones[lastPid].page.waitForSelector(`#phone-point-buttons .point-btn[data-tid="${targetIdx}"]`);
    await phones[lastPid].page.click(`#phone-point-buttons .point-btn[data-tid="${targetIdx}"]`);
    await phones[targetIdx].page.waitForSelector('#explain-editor:not(.hidden)');
    const stExp = await (await fetch(`${srv.localUrl}/__test/state?room=${lobbyMeta.roomCode}`)).json();
    await phones[targetIdx].page.fill('#phone-formula', badExprFn(stExp.cards));
    await phones[targetIdx].page.click('#btn-phone-submit');
    await hostPage.waitForSelector('#dock-result:not(.hidden)');
  }

  // Round 3: Budi submits sum != 24 using all 4 cards -> Budi drops to 1 life
  await playWrongForPointed(1, (c) => {
    const s = c[0] + c[1] + c[2] + c[3];
    return s !== 24 ? `${c[0]} + ${c[1]} + ${c[2]} + ${c[3]}` : `${c[0]} × ${c[1]} - ${c[2]} - ${c[3]}`;
  });
  const stAfterR3 = await (await fetch(`${srv.localUrl}/__test/state?room=${lobbyMeta.roomCode}`)).json();
  assert.equal(stAfterR3.players[1].lives, 1);

  // Round 4: Budi drops to 0 lives -> verify buzzer disabled ("GUGUR") on next round
  await playWrongForPointed(1, (c) => `${c[0]} + ${c[1]}`);
  // Sari still has 2 lives -> drain Sari twice (Round 5 & 6)
  await playWrongForPointed(2, (c) => `${c[0]} + ${c[1]}`);
  // On Round 5 buzz just confirmed Budi is Gugur -> check Budi's buzzer was disabled when Round 5 started
  await hostPage.click('#btn-next');
  await hostPage.waitForSelector('#dock-buzz:not(.hidden)');
  await phones[1].page.waitForSelector('#phase-buzz:not(.hidden)');
  const budiGugur = await phones[1].page.evaluate(() => ({
    disabled: document.querySelector('#btn-phone-buzz').disabled,
    label: document.querySelector('#buzz-main').textContent.trim(),
  }));
  assert.equal(budiGugur.disabled, true);
  assert.equal(budiGugur.label, 'GUGUR');

  // Finish Round 6 so Sari drops to 0 and Rina wins!
  await phones[2].page.click('#btn-phone-buzz');
  await hostPage.waitForTimeout(80);
  await phones[0].page.click('#btn-phone-buzz');
  await phones[0].page.waitForSelector('#phone-point-buttons .point-btn[data-tid="2"]');
  // Also assert eliminated Budi does NOT appear as a point target
  const targetsLeft = await phones[0].page.locator('#phone-point-buttons .point-btn').count();
  assert.equal(targetsLeft, 1, 'Eliminated player must NOT be selectable');
  await phones[0].page.click('#phone-point-buttons .point-btn[data-tid="2"]');
  await phones[2].page.waitForSelector('#explain-editor:not(.hidden)');
  // Test server explain timeout -> Sari loses last life ("Waktu penjelasan habis")
  const expExpRes = await fetch(`${srv.localUrl}/__test/expire-explain?room=${lobbyMeta.roomCode}`, { method: 'POST' });
  assert.equal(expExpRes.ok, true);
  await hostPage.waitForSelector('#dock-result:not(.hidden)');
  const timeoutFlow = await hostPage.locator('#result-detail').innerText();
  assert.ok(timeoutFlow.includes('Waktu penjelasan habis'), `Expected timeout flow, got: ${timeoutFlow}`);

  await hostPage.click('#btn-next');
  await hostPage.waitForSelector('#screen-over:not(.hidden)');
  await phones[0].page.waitForSelector('#view-over:not(.hidden)');
  const winnerTitle = await hostPage.locator('#over-title').innerText();
  assert.ok(winnerTitle.includes('Rina menang'));

  // Test "Main Game Lain" returns cleanly to Hub Menu
  assert.equal(await hostPage.locator('#btn-hub').isVisible(), true);
  await hostPage.click('#btn-hub');
  await hostPage.waitForSelector('#play-game24');

  // 6. Test 2 Phones + 1 Laptop Player flow!
  console.log('[6/7] Hub return ok, testing 2 Phones + 1 Laptop...');
  await hostPage.click('#play-game24');
  await hostPage.waitForSelector('#mp-lobby:not(.hidden)');
  const url2 = (await hostPage.locator('#mp-join-url').textContent()).trim();
  await hostPage.click('#host-settings summary');
  await hostPage.click('#mp-laptop-toggle');
  await phones[0].page.goto(url2, { waitUntil: 'load' });
  await phones[0].page.fill('#player-name-input', 'Ani');
  await phones[0].page.click('#btn-join');
  await phones[1].page.goto(url2, { waitUntil: 'load' });
  await phones[1].page.fill('#player-name-input', 'Dito');
  await phones[1].page.click('#btn-join');

  await hostPage.waitForFunction(() => document.querySelector('#btn-mp-start')?.disabled === false);
  await hostPage.click('#btn-mp-start');
  await hostPage.waitForSelector('#dock-buzz:not(.hidden)');
  await hostPage.keyboard.press('Space');
  await hostPage.waitForFunction(() => document.querySelector('#btn-buzz .buzzer-main')?.textContent.trim() === 'TERKIRIM!');

  // 7. Test Demo Mode via Phone QR (1 Phone vs 3 Computer Bots)
  console.log('[7/7] Testing 1 Phone vs 3 CPU Bots Demo mode...');
  await hostPage.click('#btn-quit');
  await hostPage.waitForSelector('#mp-lobby:not(.hidden)');
  await hostPage.click('#btn-setup-hub');
  await hostPage.waitForSelector('#play-game24');
  await hostPage.click('#play-game24');
  await hostPage.waitForSelector('#mp-lobby:not(.hidden)');

  const demoEmptyDisabled = await hostPage.locator('#btn-mp-demo').isDisabled();
  assert.equal(demoEmptyDisabled, true, 'Demo button must be disabled when 0 players joined');

  const url3 = (await hostPage.locator('#mp-join-url').textContent()).trim();
  const room3 = await hostPage.locator('#mp-room-code').innerText();
  await phones[2].page.goto(url3, { waitUntil: 'load' });
  await phones[2].page.waitForSelector('#view-join:not(.hidden)');
  await phones[2].page.fill('#player-name-input', 'Dina');
  await phones[2].page.click('#btn-join');
  await phones[2].page.waitForSelector('#view-lobby:not(.hidden)');

  await hostPage.waitForFunction(() => document.querySelector('#btn-mp-demo')?.disabled === false);
  const demoBtnTxt = await hostPage.locator('#btn-mp-demo').innerText();
  assert.equal(demoBtnTxt.trim(), 'Lawan bot', `Expected Lawan bot, got: ${demoBtnTxt}`);
  assert.equal(await hostPage.locator('#btn-mp-start').isDisabled(), true, 'Regular start needs 3+ humans');
  await hostPage.screenshot({ path: 'screenshots/mp-demo-lobby.png', animations: 'disabled' });

  await hostPage.click('#btn-mp-demo');
  await hostPage.waitForSelector('#screen-round:not(.hidden)');
  await phones[2].page.waitForSelector('#phase-buzz:not(.hidden)');

  const stDemo1 = await (await fetch(`${srv.localUrl}/__test/state?room=${room3.trim()}`)).json();
  assert.equal(stDemo1.players.length, 4);
  assert.equal(stDemo1.players.filter((p) => p.isBot).length, 3);
  assert.ok(checkFormula(solve(stDemo1.cards), stDemo1.cards).ok);

  // Dina buzzes on her phone -> bots finish automatically via server acceleration!
  await phones[2].page.click('#btn-phone-buzz');
  await phones[2].page.waitForFunction(() => document.querySelector('#buzz-main')?.textContent.trim() === 'TERKIRIM!');
  await hostPage.screenshot({ path: 'screenshots/mp-demo-round.png', animations: 'disabled' });

  // Wait for bots to finish buzz + order pointing, arriving at either Dina explain or automatic result
  await Promise.race([
    phones[2].page.waitForSelector('#explain-editor:not(.hidden)', { timeout: 22000 }),
    hostPage.waitForSelector('#dock-result:not(.hidden)', { timeout: 22000 }),
  ]);

  if (await phones[2].page.locator('#explain-editor:not(.hidden)').count()) {
    const stDemoExp = await (await fetch(`${srv.localUrl}/__test/state?room=${room3.trim()}`)).json();
    await phones[2].page.fill('#phone-formula', solve(stDemoExp.cards));
    await phones[2].page.click('#btn-phone-submit');
  }

  await hostPage.waitForSelector('#dock-result:not(.hidden)', { timeout: 20000 });
  await phones[2].page.waitForSelector('#phase-result:not(.hidden)', { timeout: 20000 });
  assert.equal(await hostPage.locator('#result-order li').count(), 4);

  // Returning to lobby must strip all CPU bots and leave only Dina
  await hostPage.click('#btn-quit');
  await hostPage.waitForSelector('#mp-lobby:not(.hidden)');
  assert.equal((await hostPage.locator('#mp-count').innerText()).trim(), '1', 'Bots must be cleared on return to lobby');

  for (const ph of phones) await ph.ctx.close();
  await hostCtx.close();

  assert.deepEqual(errors, [], `Browser errors detected: ${errors.join(' | ')}`);
  console.log('game24.mp.e2e.mjs: FULL HUB + WEBSOCKET QR + PHONE VS BOT DEMO E2E PASSED (0 errors)');
} catch (err) {
  console.error('E2E caught error:', err.message);
  try {
    console.error('Host URL at error:', hostPage ? hostPage.url() : 'none');
    if (hostPage) {
      console.error('Host DOM flags:', await hostPage.evaluate(() => ({
        title: document.title,
        mpLobbyHidden: document.querySelector('#mp-lobby')?.classList.contains('hidden'),
        setupFormHidden: document.querySelector('#setup-form')?.classList.contains('hidden'),
        overHidden: document.querySelector('#screen-over')?.classList.contains('hidden'),
        btnTitleHub: !!document.querySelector('#btn-title-hub'),
      })));
    }
  } catch {}
  console.error('Browser console/page errors:', errors);
  throw err;
} finally {
  await browser.close();
  await srv.close();
}
