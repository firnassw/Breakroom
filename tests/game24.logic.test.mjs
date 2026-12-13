import assert from 'node:assert/strict';
import fs from 'node:fs';
import { solve, dealSolvable } from '../game24/src/solver.ts';
import { checkFormula, evalExpr } from '../game24/src/parser.ts';
import { createStepBuilder, formatStepValue } from '../game24/src/exprStep.ts';
import {
  ROUND_MS,
  createGame,
  startRound,
  press,
  allPressed,
  finishPresses,
  pointTargets,
  point,
  resolveExplanation,
  winner,
  isActive,
} from '../game24/src/engine.ts';

// 1. Offline bundle & security check (no CDN, no eval, no new Function)
const distHtml = fs.readFileSync('dist/game-24.html', 'utf8');
assert.equal(/<(script|link)[^>]+(src|href)=["']https?:/i.test(distHtml), false, 'CDN reference found in dist/game-24.html');
assert.equal(/\beval\s*\(/.test(distHtml), false, 'Forbidden eval() found in dist/game-24.html');
assert.equal(/new\s+Function\s*\(/.test(distHtml), false, 'Forbidden Function constructor found in dist/game-24.html');

// 2. Solver & dealSolvable verification
assert.equal(solve([1, 1, 1, 1]), null);
assert.equal(solve([9, 9, 9, 9]), null);
assert.ok(solve([8, 4, 6, 1]));
assert.ok(solve([3, 3, 8, 8]));

for (let i = 0; i < 400; i++) {
  const deal = dealSolvable();
  assert.equal(deal.cards.length, 4);
  for (const c of deal.cards) {
    assert.ok(Number.isInteger(c) && c >= 1 && c <= 10, `Invalid card ${c}`);
  }
  const verified = checkFormula(deal.solution, deal.cards);
  assert.equal(verified.ok, true, `Unsolvable deal returned: ${deal.cards.join(',')} -> ${deal.solution}`);
}

// 3. Safe formula parser checks
// Valid expressions including fractions & operator aliases
assert.equal(checkFormula('(8 - 4) × 6 ÷ 1', [8, 4, 6, 1]).ok, true);
assert.equal(checkFormula('(8-4)*6/1', [8, 4, 6, 1]).ok, true);
assert.equal(checkFormula('8 x (6 - 4 + 1)', [8, 4, 6, 1]).ok, true);
assert.equal(checkFormula('8 ÷ (3 − 8 ÷ 3)', [3, 3, 8, 8]).ok, true); // tolerance 1e-9

// Rejected: numbers not used exactly once
assert.equal(checkFormula('8 × 3', [8, 4, 6, 1]).ok, false);
assert.equal(checkFormula('8 + 8 + 8', [8, 4, 6, 1]).ok, false);
assert.equal(checkFormula('4 × 6 × 1 × 1', [8, 4, 6, 1]).ok, false);
assert.equal(checkFormula('(8 - 4) × 6 + 1 - 1', [8, 4, 6, 1]).ok, false);
assert.equal(checkFormula('14 + 10', [1, 4, 10, 2]).ok, false);

// Rejected: result != 24
assert.equal(checkFormula('8 + 4 + 6 + 1', [8, 4, 6, 1]).ok, false);
assert.equal(checkFormula('8 × 4 - 6 - 1', [8, 4, 6, 1]).ok, false);

// Rejected: unsafe or malformed strings
assert.equal(checkFormula('', [8, 4, 6, 1]).ok, false);
assert.equal(checkFormula('window.alert(24)', [8, 4, 6, 1]).ok, false);
assert.equal(checkFormula('(8 - 4 × 6 ÷ 1', [8, 4, 6, 1]).ok, false);

// 4. Engine rules: >2 players, lives, 60s unpressed = last, tie-break randomness, no self-point, elimination
assert.throws(() => createGame(['A', 'B']), /lebih dari 2/);

const g = createGame(['Kamu', 'Rina', 'Budi', 'Sari']);
startRound(g, { cards: [8, 4, 6, 1], solution: '(8 - 4) × 6 × 1' });
press(g, 0, 5200);
press(g, 1, 7100);
press(g, 2, 9500);
// Player 3 (Sari) did NOT press within 60 s
assert.equal(allPressed(g), false);
const lastId = finishPresses(g);
assert.equal(lastId, 3, 'Unpressed player must be counted last at 60 s');
assert.equal(g.order[3].ms, ROUND_MS);
assert.equal(g.order[3].pressed, false);

// Cannot point to self
const targets = pointTargets(g);
assert.equal(targets.includes(lastId), false, 'Last presser must not be in point targets');
assert.throws(() => point(g, lastId, lastId), /diri sendiri/);

// Valid point & resolve: right answer -> last presser loses life
point(g, lastId, 0);
let out = resolveExplanation(g, true);
assert.equal(out.loserId, 3);
assert.equal(g.players[3].lives, 2);
assert.equal(g.players[0].lives, 3);

// Wrong answer -> pointed loses life until 0 = eliminated
for (let r = 0; r < 2; r++) {
  startRound(g, { cards: [8, 4, 6, 1], solution: '(8 - 4) × 6 × 1' });
  press(g, 0, 2000);
  press(g, 1, 3000);
  press(g, 2, 4000);
  press(g, 3, 2500);
  const lid = finishPresses(g);
  assert.equal(lid, 2);
  point(g, lid, 3);
  resolveExplanation(g, false);
}
assert.equal(g.players[3].lives, 0, 'Player 3 must hit 0 lives');
assert.equal(isActive(g, 3), false);
startRound(g, { cards: [8, 4, 6, 1], solution: '(8 - 4) × 6 × 1' });
assert.equal(press(g, 3, 1000), false, 'Eliminated player buzzer must be inactive');
press(g, 0, 2000);
press(g, 1, 3000);
press(g, 2, 4000);
assert.equal(allPressed(g), true, 'Eliminated player must not block round end');
const l2 = finishPresses(g);
assert.equal(pointTargets(g).includes(3), false, 'Eliminated player cannot be pointed at');
assert.throws(() => point(g, l2, 3), /gugur/);

// Last player standing wins
g.players[1].lives = 0;
g.players[2].lives = 0;
assert.equal(winner(g)?.id, 0);

// 5. Partial evaluator (evalExpr) & step-by-step builder without parentheses
assert.equal(evalExpr('9 + 2').value, 11);
assert.equal(evalExpr('8 / 3').value, 8 / 3);
assert.equal(evalExpr('8 ÷ 0').ok, false);
assert.equal(formatStepValue(11), '11');
assert.equal(formatStepValue(8 / 3), '8/3');
assert.equal(formatStepValue(1 / 4), '1/4');

// 5a. Sequential solve without parentheses: [9, 2, 2, 2] -> 9+2=11 -> × 2 -> + 2 = 24
{
  const cards = [9, 2, 2, 2];
  const sb = createStepBuilder(cards);
  assert.equal(sb.getPreview().canEval, false);
  assert.equal(sb.addOriginalCard(0), true); // 9
  assert.equal(sb.addOp('+'), true);
  assert.equal(sb.addOriginalCard(1), true); // 2
  assert.equal(sb.getDisplayText(), '9 + 2');
  assert.deepEqual(sb.getUsedOriginalFlags(), [true, true, false, false]);
  const prev1 = sb.getPreview();
  assert.equal(prev1.canEval, true);
  assert.equal(prev1.label, '11');

  const step1 = sb.evaluateStep();
  assert.equal(step1.ok, true);
  assert.equal(sb.getDisplayText(), '11');
  assert.equal(sb.getExpandedExpr(), '(9 + 2)');
  assert.deepEqual(sb.getSteps(), ['9 + 2 = 11']);
  assert.equal(sb.getPool().length, 3);
  // Submitting incomplete partial step must be rejected by checkFormula
  assert.equal(checkFormula(sb.getExpandedExpr(), cards).ok, false);

  assert.equal(sb.addOp('×'), true);
  assert.equal(sb.addOriginalCard(2), true); // 2
  assert.equal(sb.addOp('+'), true);
  assert.equal(sb.addOriginalCard(3), true); // 2
  assert.equal(sb.getDisplayText(), '11 × 2 + 2');
  assert.equal(sb.getExpandedExpr(), '(9 + 2) × 2 + 2');
  assert.deepEqual(sb.getUsedOriginalFlags(), [true, true, true, true]);
  assert.equal(checkFormula(sb.getExpandedExpr(), cards).ok, true);

  // Also works if user evaluates the final result token all the way to 24
  assert.equal(sb.evaluateStep().ok, true);
  assert.equal(sb.getDisplayText(), '24');
  assert.equal(checkFormula(sb.getExpandedExpr(), cards).ok, true);
}

// 5b. Disjoint sub-steps without parentheses: [6, 2, 5, 2] -> (6 + 2) = 8, (5 - 2) = 3, 3 × 8 = 24
{
  const cards = [6, 2, 5, 2];
  const sb = createStepBuilder(cards);
  assert.equal(sb.addOriginalCard(0), true); // 6
  assert.equal(sb.addOp('+'), true);
  assert.equal(sb.addOriginalCard(1), true); // 2
  assert.equal(sb.evaluateStep().ok, true);
  assert.equal(sb.getDisplayText(), '8');

  // Switch immediately to remaining card 5 -> token 8 returns to available pool
  assert.equal(sb.addOriginalCard(2), true); // 5
  assert.equal(sb.addOp('−'), true);
  assert.equal(sb.addOriginalCard(3), true); // 2
  assert.equal(sb.evaluateStep().ok, true);
  assert.equal(sb.getDisplayText(), '3');
  assert.equal(sb.getPool().length, 2);

  const token8 = sb.getPool().find((t) => Math.abs(t.val - 8) < 1e-9);
  assert.ok(token8);
  assert.equal(sb.addOp('×'), true);
  assert.equal(sb.addTokenById(token8.id), true);
  assert.equal(sb.getDisplayText(), '3 × 8');
  assert.equal(sb.getExpandedExpr(), '(5 − 2) × (6 + 2)');
  assert.equal(checkFormula(sb.getExpandedExpr(), cards).ok, true);
}

// 5c. Exact fractions across steps: [1, 3, 4, 6] -> 3 ÷ 4 = 3/4 -> 1 - 3/4 = 1/4 -> 6 ÷ 1/4 = 24
{
  const cards = [1, 3, 4, 6];
  const sb = createStepBuilder(cards);
  assert.equal(sb.addOriginalCard(1), true); // 3
  assert.equal(sb.addOp('÷'), true);
  assert.equal(sb.addOriginalCard(2), true); // 4
  assert.equal(sb.evaluateStep().token.label, '3/4');

  assert.equal(sb.addOriginalCard(0), true); // 1
  const tokFrac = sb.getPool().find((t) => t.isResult);
  assert.equal(sb.addOp('−'), true);
  assert.equal(sb.addTokenById(tokFrac.id), true);
  assert.equal(sb.evaluateStep().token.label, '1/4');

  assert.equal(sb.addOriginalCard(3), true); // 6
  const tokQuarter = sb.getPool().find((t) => t.isResult);
  assert.equal(sb.addOp('÷'), true);
  assert.equal(sb.addTokenById(tokQuarter.id), true);
  assert.equal(sb.getPreview().label, '24');
  assert.equal(checkFormula(sb.getExpandedExpr(), cards).ok, true);
}

// 5d. Backspace undoes an evaluated step back to its operands & manual text works
{
  const cards = [9, 2, 2, 2];
  const sb = createStepBuilder(cards);
  sb.addOriginalCard(0);
  sb.addOp('+');
  sb.addOriginalCard(1);
  sb.evaluateStep();
  assert.equal(sb.getDisplayText(), '11');
  assert.equal(sb.getPool().length, 3);
  sb.backspace();
  assert.equal(sb.getDisplayText(), '9 + 2');
  assert.equal(sb.getPool().length, 4);

  sb.setManualText('9 + 2');
  assert.equal(sb.getPreview().label, '11');
  assert.equal(sb.evaluateStep().ok, true);
  assert.equal(sb.getDisplayText(), '11');
}

console.log('game24.logic.test.mjs: ALL CHECKS PASSED (400 deals solvable, parser safe, step evaluator & all round rules verified)');
