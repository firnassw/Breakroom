import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CASES, COPING } from '../src/data.js';
import {
  MAX_PER_CASE,
  newCaseState,
  registerFind,
  registerMiss,
  useHint,
  tkpComplete,
  labGuess,
  ask,
  interroComplete,
  accuseUnlocked,
  accuseSuspect,
  accuseCoping,
  breakdown,
  starsFor,
} from '../src/game.js';

// 1. Verify zero "hadapi langsung" anywhere in src/ or dist/
const filesToScan = [
  'dist/detektif-second-account.html',
  ...fs.readdirSync('src').filter((f) => f.endsWith('.js') || f.endsWith('.html')).map((f) => path.join('src', f)),
  ...fs.readdirSync('src/scenes').map((f) => path.join('src/scenes', f)),
];
for (const fp of filesToScan) {
  const txt = fs.readFileSync(fp, 'utf8');
  assert.equal(/hadapi\s+langsung/i.test(txt), false, `Forbidden coping text found in ${fp}`);
}

// 2. Verify zero external CDN scripts or links and zero UI em dashes (R-02) in built HTML
const distHtml = fs.readFileSync('dist/detektif-second-account.html', 'utf8');
assert.equal(/<(script|link)[^>]+(src|href)=["']https?:/i.test(distHtml), false, 'External CDN reference found in dist HTML');
const uiFiles = ['src/index.html', 'src/data.js', 'src/main.js'];
for (const uf of uiFiles) {
  const txt = fs.readFileSync(uf, 'utf8').replace(/\/\/.*$/gm, '');
  assert.equal(/—/.test(txt), false, `Forbidden em dash (R-02) found in ${uf}`);
}

// 3. Verify all 6 coping strategies used across cases are valid
assert.equal(Object.keys(COPING).length, 6);
for (const c of CASES) {
  for (const opt of [...c.coping.correct, ...c.coping.options]) {
    assert.ok(COPING[opt], `Invalid coping key "${opt}" in case ${c.id}`);
  }
}

// 4. Verify gating, difficulty curve, and exact 150/case (450 total) max score
let grandMax = 0;
for (let idx = 0; idx < CASES.length; idx++) {
  const c = CASES[idx];
  const st = newCaseState(idx);
  assert.equal(accuseUnlocked(st), false);

  // Rapid consecutive finds -> combo maxes at 12 + 48 = 60
  let t = 10;
  for (const it of c.items) {
    assert.equal(accuseUnlocked(st), false);
    registerFind(st, it.id, t);
    t += 1;
  }
  assert.equal(tkpComplete(st), true);
  assert.equal(accuseUnlocked(st), false);

  // Lab first try -> 30
  assert.equal(labGuess(st, c.lab.correct), true);
  assert.equal(accuseUnlocked(st), false);

  // Interrogate all 3 suspects x 3 questions -> 30
  for (const s of c.suspects) {
    for (let q = 0; q < 3; q++) ask(st, s.id, q);
  }
  assert.equal(interroComplete(st), true);
  assert.equal(accuseUnlocked(st), true);

  // Accuse suspect + coping first try -> 30
  assert.equal(accuseSuspect(st, c.culprit), true);
  assert.equal(accuseCoping(st, c.coping.correct), true);

  const bd = breakdown(st);
  assert.equal(bd.tkp, 60);
  assert.equal(bd.lab, 30);
  assert.equal(bd.interro, 30);
  assert.equal(bd.accuse, 30);
  assert.equal(bd.total, MAX_PER_CASE);
  assert.equal(starsFor(bd.total), 3);
  grandMax += bd.total;
}
assert.equal(grandMax, 450);

// 5. Verify Case 1 tutorial miss & free hint vs Case 2/3 penalties
const s1 = newCaseState(0);
assert.equal(registerMiss(s1), 0);
assert.equal(useHint(s1), 0);
assert.equal(useHint(s1), 3);

const s2 = newCaseState(1);
assert.equal(registerMiss(s2), 2);
assert.equal(useHint(s2), 5);

const s3 = newCaseState(2);
assert.equal(registerMiss(s3), 3);
assert.equal(useHint(s3), 8);

// 6. Verify star thresholds
assert.equal(starsFor(130), 3);
assert.equal(starsFor(129), 2);
assert.equal(starsFor(95), 2);
assert.equal(starsFor(94), 1);

console.log('logic.test.mjs: ALL CHECKS PASSED (max=450, gating, difficulty, zero forbidden text/CDNs)');
