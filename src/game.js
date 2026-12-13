// Pure game rules: stage gating and scoring. No DOM, no three.js, so it can be tested in Node.
import { CASES, DIFFICULTY } from './data.js';

export const MAX_PER_CASE = 150;
export const TKP_MAX = 60;
export const COMBO_CAP = 12;

export function starsFor(score) {
  if (score >= 130) return 3;
  if (score >= 95) return 2;
  return 1;
}

export function newCaseState(caseIdx) {
  const c = CASES[caseIdx];
  return {
    caseIdx,
    stage: 'intro',
    found: [],
    misses: 0,
    hintsUsed: 0,
    penalty: 0,
    combo: 0,
    lastFindT: -99,
    comboBonus: 0,
    labTries: 0,
    labDone: false,
    labScore: 0,
    lensesUsed: [],
    asked: Object.fromEntries(c.suspects.map((s) => [s.id, []])),
    suspectWrong: 0,
    copingWrong: 0,
    suspectDone: false,
    copingDone: false,
    notes: [c.startNote],
  };
}

export function diffOf(st) {
  return DIFFICULTY[st.caseIdx];
}

export function tkpScore(st) {
  const raw = st.found.length * 8 + st.comboBonus - st.penalty;
  return Math.max(0, Math.min(TKP_MAX, raw));
}

// Returns { points, combo, comboGain }
export function registerFind(st, id, t) {
  if (st.found.includes(id)) return null;
  const d = diffOf(st);
  st.combo = t - st.lastFindT <= d.comboWindow ? st.combo + 1 : 1;
  st.lastFindT = t;
  st.found.push(id);
  let comboGain = 0;
  if (st.combo >= 2) {
    comboGain = Math.min(2 * (st.combo - 1), COMBO_CAP - st.comboBonus);
    st.comboBonus += comboGain;
  }
  return { points: 8 + comboGain, combo: st.combo, comboGain };
}

export function registerMiss(st) {
  const d = diffOf(st);
  st.misses += 1;
  st.combo = 0;
  st.penalty += d.missPenalty;
  return d.missPenalty;
}

// Returns the cost of the hint that was just used.
export function useHint(st) {
  const d = diffOf(st);
  const cost = st.hintsUsed < d.freeHints ? 0 : d.hintCost;
  st.hintsUsed += 1;
  st.penalty += cost;
  return cost;
}

export function nextHintCost(st) {
  const d = diffOf(st);
  return st.hintsUsed < d.freeHints ? 0 : d.hintCost;
}

export function tkpComplete(st) {
  return st.found.length >= CASES[st.caseIdx].items.length;
}

export function labGuess(st, sampleId) {
  if (st.labDone) return true;
  st.labTries += 1;
  const ok = sampleId === CASES[st.caseIdx].lab.correct;
  if (ok) {
    st.labDone = true;
    st.labScore = [30, 15, 5][Math.min(st.labTries - 1, 2)];
  }
  return ok;
}

export function ask(st, suspectId, qIdx) {
  const list = st.asked[suspectId];
  if (list.includes(qIdx)) return false;
  list.push(qIdx);
  const s = CASES[st.caseIdx].suspects.find((x) => x.id === suspectId);
  st.notes.push(s.qa[qIdx].note);
  return true;
}

export function suspectComplete(st, suspectId) {
  return st.asked[suspectId].length >= 3;
}

export function interroScore(st) {
  return Object.keys(st.asked).filter((id) => suspectComplete(st, id)).length * 10;
}

export function interroComplete(st) {
  return Object.keys(st.asked).every((id) => suspectComplete(st, id));
}

// Accusation unlocks only when TKP, lab and all three interrogations are done.
export function accuseUnlocked(st) {
  return tkpComplete(st) && st.labDone && interroComplete(st);
}

export function accuseSuspect(st, suspectId) {
  if (!accuseUnlocked(st)) return null;
  const ok = suspectId === CASES[st.caseIdx].culprit;
  if (ok) st.suspectDone = true;
  else st.suspectWrong += 1;
  return ok;
}

export function accuseCoping(st, picks) {
  const want = CASES[st.caseIdx].coping.correct;
  const ok = picks.length === want.length && want.every((w) => picks.includes(w));
  if (ok) st.copingDone = true;
  else st.copingWrong += 1;
  return ok;
}

export function accuseScore(st) {
  const s = st.suspectDone ? Math.max(0, 20 - 10 * st.suspectWrong) : 0;
  const c = st.copingDone ? Math.max(0, 10 - 5 * st.copingWrong) : 0;
  return s + c;
}

export function caseScore(st) {
  return tkpScore(st) + st.labScore + interroScore(st) + accuseScore(st);
}

export function breakdown(st) {
  return {
    tkp: tkpScore(st),
    lab: st.labScore,
    interro: interroScore(st),
    accuse: accuseScore(st),
    total: caseScore(st),
  };
}
