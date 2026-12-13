// Safe formula checker (no eval). Grammar:
//   expr   := term (('+' | '-') term)*
//   term   := factor (('*' | '/') factor)*
//   factor := NUMBER | '(' expr ')'
// Accepted operator spellings: + - * x X × / : ÷. No unary minus, no decimals.
import { TARGET, EPS } from './solver.ts';
import type { Operator } from './solver.ts';

const OP_ALIASES: Readonly<Record<string, Operator>> = { '+': '+', '-': '-', '−': '-', '*': '*', x: '*', X: '*', '×': '*', '/': '/', ':': '/', '÷': '/' };

type Token =
  | { type: 'num'; value: number }
  | { type: 'op'; value: Operator }
  | { type: '(' }
  | { type: ')' };

interface ParseResult {
  value: number;
  used: number[];
}

export type CheckFormulaResult =
  | { ok: true; value: number }
  | { ok: false; value?: number; reason: string };

export type EvalExprResult =
  | { ok: true; value: number; used: number[] }
  | { ok: false; reason: string };

function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src.charAt(i);
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < src.length && /[0-9]/.test(src.charAt(j))) j++;
      tokens.push({ type: 'num', value: Number(src.slice(i, j)) });
      i = j;
      continue;
    }
    if (ch === '(' || ch === ')') { tokens.push({ type: ch }); i++; continue; }
    const alias = OP_ALIASES[ch];
    if (alias) { tokens.push({ type: 'op', value: alias }); i++; continue; }
    throw new Error(`Karakter "${ch}" tidak dikenal`);
  }
  return tokens;
}

function parse(tokens: readonly Token[]): ParseResult {
  let pos = 0;
  const used: number[] = [];
  const peek = (): Token | undefined => tokens[pos];

  function factor(): number {
    const t = peek();
    if (!t) throw new Error('Rumus belum selesai');
    if (t.type === 'num') { pos++; used.push(t.value); return t.value; }
    if (t.type === '(') {
      pos++;
      const v = expr();
      if (peek()?.type !== ')') throw new Error('Kurung tutup kurang');
      pos++;
      return v;
    }
    if (t.type === 'op' && t.value === '-') throw new Error('Tanda minus di depan angka tidak boleh');
    throw new Error('Susunan rumus tidak valid');
  }
  function term(): number {
    let v = factor();
    for (;;) {
      const t = peek();
      if (!t || t.type !== 'op' || (t.value !== '*' && t.value !== '/')) break;
      const op = t.value;
      pos++;
      const r = factor();
      if (op === '/' && r === 0) throw new Error('Tidak bisa dibagi nol');
      v = op === '*' ? v * r : v / r;
    }
    return v;
  }
  function expr(): number {
    let v = term();
    for (;;) {
      const t = peek();
      if (!t || t.type !== 'op' || (t.value !== '+' && t.value !== '-')) break;
      const op = t.value;
      pos++;
      const r = term();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  }

  const value = expr();
  if (pos < tokens.length) throw new Error(tokens[pos]?.type === ')' ? 'Kurung buka kurang' : 'Susunan rumus tidak valid');
  return { value, used };
}

const sameMultiset = (a: readonly number[], b: readonly number[]): boolean =>
  a.length === b.length && [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();

// Returns { ok, value?, reason? }
export function checkFormula(src: unknown, cards: readonly number[]): CheckFormulaResult {
  const text = String(src ?? '').trim();
  if (!text) return { ok: false, reason: 'Rumus kosong' };
  let result: ParseResult;
  try {
    result = parse(tokenize(text));
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : String(e) };
  }
  if (!sameMultiset(result.used, cards)) {
    return { ok: false, value: result.value, reason: `Harus memakai ${cards.join(', ')} masing-masing tepat sekali` };
  }
  if (!Number.isFinite(result.value) || Math.abs(result.value - TARGET) >= EPS) {
    return { ok: false, value: result.value, reason: `Hasilnya ${formatNum(result.value)}, bukan 24` };
  }
  return { ok: true, value: result.value };
}

export function evalExpr(src: unknown): EvalExprResult {
  const text = String(src ?? '').trim();
  if (!text) return { ok: false, reason: 'Rumus kosong' };
  try {
    const { value, used } = parse(tokenize(text));
    return { ok: true, value, used };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : String(e) };
  }
}

export function formatNum(v: number): string {
  if (!Number.isFinite(v)) return 'tak terdefinisi';
  return Number.isInteger(v) ? String(v) : String(Math.round(v * 1000) / 1000).replace('.', ',');
}
