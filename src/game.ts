// Pure game rules: stage gating and scoring. No DOM, no three.js, so it can be tested in Node.
import { CASES, DIFFICULTY } from './data.ts';
import type { CaseData, ActionKey, Difficulty } from './data.ts';

export type CaseStage =
  | 'intro'
  | 'tkp'
  | 'lab'
  | 'interro'
  | 'corkboard'
  | 'reveal'
  | 'solved';

export interface CaseState {
  caseIdx: number;
  stage: CaseStage;
  found: string[];
  misses: number;
  hintsUsed: number;
  penalty: number;
  combo: number;
  lastFindT: number;
  comboBonus: number;
  labTries: number;
  labDone: boolean;
  labScore: number;
  lensesUsed: string[];
  asked: Record<string, number[]>;
  suspectWrong: number;
  answerWrong: number;
  suspectDone: boolean;
  answerDone: boolean;
  notes: string[];
}

export interface FindResult {
  points: number;
  combo: number;
  comboGain: number;
}

export interface ScoreBreakdown {
  tkp: number;
  lab: number;
  interro: number;
  accuse: number;
  total: number;
}

export const MAX_PER_CASE = 150;
export const TKP_MAX = 60;
export const COMBO_CAP = 12;

function caseOf(caseIdx: number): CaseData {
  const c = CASES[caseIdx];
  if (!c) throw new RangeError(`Unknown case index: ${caseIdx}`);
  return c;
}

export function starsFor(score: number): 1 | 2 | 3 {
  if (score >= 130) return 3;
  if (score >= 95) return 2;
  return 1;
}

export function newCaseState(caseIdx: number): CaseState {
  const c = caseOf(caseIdx);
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
    asked: Object.fromEntries(c.suspects.map((s): [string, number[]] => [s.id, []])),
    suspectWrong: 0,
    answerWrong: 0,
    suspectDone: false,
    answerDone: false,
    notes: [c.startNote],
  };
}

export function diffOf(st: CaseState): Difficulty {
  const d = DIFFICULTY[st.caseIdx];
  if (!d) throw new RangeError(`No difficulty for case index: ${st.caseIdx}`);
  return d;
}

export function tkpScore(st: CaseState): number {
  const raw = st.found.length * 8 + st.comboBonus - st.penalty;
  return Math.max(0, Math.min(TKP_MAX, raw));
}

// Returns { points, combo, comboGain }
export function registerFind(st: CaseState, id: string, t: number): FindResult | null {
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

export function registerMiss(st: CaseState): number {
  const d = diffOf(st);
  st.misses += 1;
  st.combo = 0;
  st.penalty += d.missPenalty;
  return d.missPenalty;
}

// Returns the cost of the hint that was just used.
export function useHint(st: CaseState): number {
  const d = diffOf(st);
  const cost = st.hintsUsed < d.freeHints ? 0 : d.hintCost;
  st.hintsUsed += 1;
  st.penalty += cost;
  return cost;
}

export function nextHintCost(st: CaseState): number {
  const d = diffOf(st);
  return st.hintsUsed < d.freeHints ? 0 : d.hintCost;
}

export function tkpComplete(st: CaseState): boolean {
  return st.found.length >= caseOf(st.caseIdx).items.length;
}

export function labGuess(st: CaseState, sampleId: string): boolean {
  if (st.labDone) return true;
  st.labTries += 1;
  const ok = sampleId === caseOf(st.caseIdx).lab.correct;
  if (ok) {
    st.labDone = true;
    st.labScore = [30, 15, 5][Math.min(st.labTries - 1, 2)] ?? 5;
  }
  return ok;
}

export function ask(st: CaseState, suspectId: string, qIdx: number): boolean {
  const list = st.asked[suspectId];
  if (!list) throw new RangeError(`Unknown suspect: ${suspectId}`);
  if (list.includes(qIdx)) return false;
  list.push(qIdx);
  const s = caseOf(st.caseIdx).suspects.find((x) => x.id === suspectId);
  const qa = s?.qa[qIdx];
  if (!qa) throw new RangeError(`Unknown question ${qIdx} for suspect: ${suspectId}`);
  st.notes.push(qa.note);
  return true;
}

export function suspectComplete(st: CaseState, suspectId: string): boolean {
  const list = st.asked[suspectId];
  if (!list) throw new RangeError(`Unknown suspect: ${suspectId}`);
  return list.length >= 3;
}

export function interroScore(st: CaseState): number {
  return Object.keys(st.asked).filter((id) => suspectComplete(st, id)).length * 10;
}

export function interroComplete(st: CaseState): boolean {
  return Object.keys(st.asked).every((id) => suspectComplete(st, id));
}

// Accusation unlocks only when TKP, lab and all three interrogations are done.
export function accuseUnlocked(st: CaseState): boolean {
  return tkpComplete(st) && st.labDone && interroComplete(st);
}

export function accuseSuspect(st: CaseState, suspectId: string): boolean | null {
  if (!accuseUnlocked(st)) return null;
  const ok = suspectId === caseOf(st.caseIdx).culprit;
  if (ok) st.suspectDone = true;
  else st.suspectWrong += 1;
  return ok;
}

export function accuseActions(st: CaseState, picks: readonly ActionKey[]): boolean {
  const want = caseOf(st.caseIdx).answer.correct;
  const ok = picks.length === want.length && want.every((w) => picks.includes(w));
  if (ok) st.answerDone = true;
  else st.answerWrong += 1;
  return ok;
}

export function accuseScore(st: CaseState): number {
  const s = st.suspectDone ? Math.max(0, 20 - 10 * st.suspectWrong) : 0;
  const c = st.answerDone ? Math.max(0, 10 - 5 * st.answerWrong) : 0;
  return s + c;
}

export function caseScore(st: CaseState): number {
  return tkpScore(st) + st.labScore + interroScore(st) + accuseScore(st);
}

export function breakdown(st: CaseState): ScoreBreakdown {
  return {
    tkp: tkpScore(st),
    lab: st.labScore,
    interro: interroScore(st),
    accuse: accuseScore(st),
    total: caseScore(st),
  };
}
