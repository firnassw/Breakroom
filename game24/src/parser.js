// Safe formula checker (no eval). Grammar:
//   expr   := term (('+' | '-') term)*
//   term   := factor (('*' | '/') factor)*
//   factor := NUMBER | '(' expr ')'
// Accepted operator spellings: + - * x X × / : ÷. No unary minus, no decimals.
import { TARGET, EPS } from './solver.js';

const OP_ALIASES = { '+': '+', '-': '-', '−': '-', '*': '*', x: '*', X: '*', '×': '*', '/': '/', ':': '/', '÷': '/' };

function tokenize(src) {
  const tokens = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < src.length && /[0-9]/.test(src[j])) j++;
      tokens.push({ type: 'num', value: Number(src.slice(i, j)) });
      i = j;
      continue;
    }
    if (ch === '(' || ch === ')') { tokens.push({ type: ch }); i++; continue; }
    if (OP_ALIASES[ch]) { tokens.push({ type: 'op', value: OP_ALIASES[ch] }); i++; continue; }
    throw new Error(`Karakter "${ch}" tidak dikenal`);
  }
  return tokens;
}

function parse(tokens) {
  let pos = 0;
  const used = [];
  const peek = () => tokens[pos];

  function factor() {
    const t = peek();
    if (!t) throw new Error('Rumus belum selesai');
    if (t.type === 'num') { pos++; used.push(t.value); return t.value; }
    if (t.type === '(') {
      pos++;
      const v = expr();
      if (!peek() || peek().type !== ')') throw new Error('Kurung tutup kurang');
      pos++;
      return v;
    }
    if (t.type === 'op' && t.value === '-') throw new Error('Tanda minus di depan angka tidak boleh');
    throw new Error('Susunan rumus tidak valid');
  }
  function term() {
    let v = factor();
    while (peek() && peek().type === 'op' && (peek().value === '*' || peek().value === '/')) {
      const op = tokens[pos++].value;
      const r = factor();
      if (op === '/' && r === 0) throw new Error('Tidak bisa dibagi nol');
      v = op === '*' ? v * r : v / r;
    }
    return v;
  }
  function expr() {
    let v = term();
    while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = tokens[pos++].value;
      const r = term();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  }

  const value = expr();
  if (pos < tokens.length) throw new Error(tokens[pos].type === ')' ? 'Kurung buka kurang' : 'Susunan rumus tidak valid');
  return { value, used };
}

const sameMultiset = (a, b) => a.length === b.length && [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();

// Returns { ok, value?, reason? }
export function checkFormula(src, cards) {
  const text = String(src ?? '').trim();
  if (!text) return { ok: false, reason: 'Rumus kosong' };
  let result;
  try {
    result = parse(tokenize(text));
  } catch (e) {
    return { ok: false, reason: e.message };
  }
  if (!sameMultiset(result.used, cards)) {
    return { ok: false, value: result.value, reason: `Harus memakai ${cards.join(', ')} masing-masing tepat sekali` };
  }
  if (!Number.isFinite(result.value) || Math.abs(result.value - TARGET) >= EPS) {
    return { ok: false, value: result.value, reason: `Hasilnya ${formatNum(result.value)}, bukan 24` };
  }
  return { ok: true, value: result.value };
}

export function evalExpr(src) {
  const text = String(src ?? '').trim();
  if (!text) return { ok: false, reason: 'Rumus kosong' };
  try {
    const { value, used } = parse(tokenize(text));
    return { ok: true, value, used };
  } catch (e) {
    return { ok: false, reason: e.message };
  }
}

export function formatNum(v) {
  if (!Number.isFinite(v)) return 'tak terdefinisi';
  return Number.isInteger(v) ? String(v) : String(Math.round(v * 1000) / 1000).replace('.', ',');
}
