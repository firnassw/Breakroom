// Step-by-step formula builder for Game 24.
// Lets players calculate sub-expressions (e.g. 9 + 2 = 11, then × 2) without typing parentheses,
// while tracking original card indices and expanding to a safe original-card expression on submit.
import { evalExpr, formatNum } from './parser.ts';

export interface StepToken {
  id: number;
  val: number;
  label: string;
  expr: string;
  cards: number[];
  suitIdx: number;
  isResult: boolean;
  fromText: string;
}

export interface PoolToken extends StepToken {
  usedInSeq: boolean;
}

export type StepPreview =
  | { canEval: true; value: number; label: string }
  | { canEval: false; reason?: string };

export type EvaluateStepResult =
  | { ok: true; token: StepToken }
  | { ok: false; reason: string };

export interface StepBuilder {
  getPool(): PoolToken[];
  getSteps(): string[];
  getDisplayText(): string;
  getExpandedExpr(): string;
  getPreview(): StepPreview;
  getUsedOriginalFlags(): boolean[];
  addTokenById(id: number): boolean;
  addOriginalCard(cardIdx: number): boolean;
  addOp(ch: string): boolean;
  evaluateStep(): EvaluateStepResult;
  backspace(): void;
  clearAll(): void;
  setManualText(text: string): void;
}

export interface CountdownUiOptions {
  wrapEl?: HTMLElement | null | undefined;
  textEl?: HTMLElement | null | undefined;
  fillEl?: HTMLElement | null | undefined;
  leftMs?: number | null | undefined;
  totalMs?: number | null | undefined;
  active?: boolean | undefined;
}

interface TokenSeqItem {
  type: 'tok';
  id: number;
}

interface OpSeqItem {
  type: 'op';
  ch: string;
}

type SeqItem = TokenSeqItem | OpSeqItem;

interface HistoryEntry {
  prevPool: StepToken[];
  prevSeq: SeqItem[];
  summary: string;
}

export function formatStepValue(v: number): string {
  if (!Number.isFinite(v)) return 'tak terdefinisi';
  if (Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v));
  for (let d = 2; d <= 100; d++) {
    const n = Math.round(v * d);
    if (Math.abs(v - n / d) < 1e-9) return `${n}/${d}`;
  }
  return formatNum(v);
}

const BINARY_OPS: ReadonlySet<string> = new Set(['+', '−', '-', '×', '*', 'x', 'X', '÷', '/', ':']);

export function createStepBuilder(cards: readonly number[]): StepBuilder {
  let nextId = cards.length + 1;
  let pool: StepToken[] = cards.map((val, idx) => ({
    id: idx + 1,
    val,
    label: String(val),
    expr: String(val),
    cards: [idx],
    suitIdx: idx,
    isResult: false,
    fromText: '',
  }));
  let seq: SeqItem[] = [];
  let history: HistoryEntry[] = [];
  let manualOverride: string | null = null;
  let justEvaluated = false;

  function clonePool(p: readonly StepToken[]): StepToken[] {
    return p.map((t) => ({ ...t, cards: t.cards.slice() }));
  }

  function findTok(id: number): StepToken | undefined {
    return pool.find((t) => t.id === id);
  }

  function seqUsedTokenIds(): Set<number> {
    return new Set(seq.filter((s): s is TokenSeqItem => s.type === 'tok').map((s) => s.id));
  }

  function formatSeq(useExpanded: boolean): string {
    let out = '';
    for (const item of seq) {
      if (item.type === 'tok') {
        const tok = findTok(item.id);
        const piece = tok ? (useExpanded ? tok.expr : tok.label) : '';
        if (out && !out.endsWith(' ') && !out.endsWith('(')) out += ' ';
        out += piece;
      } else if (item.ch === '(') {
        if (out && !out.endsWith(' ') && !out.endsWith('(')) out += ' ';
        out += '(';
      } else if (item.ch === ')') {
        out = out.trimEnd() + ')';
      } else {
        out = out.trimEnd() + ` ${item.ch} `;
      }
    }
    return out.trimEnd();
  }

  function getDisplayText(): string {
    if (manualOverride !== null) return manualOverride;
    return formatSeq(false);
  }

  function getExpandedExpr(): string {
    if (manualOverride !== null) return manualOverride;
    return formatSeq(true);
  }

  function matchManualTokens(usedNums: readonly number[]): StepToken[] | null {
    const picked: StepToken[] = [];
    const takenIds = new Set<number>();
    for (const num of usedNums) {
      const tok = pool.find((t) => !takenIds.has(t.id) && Math.abs(t.val - num) < 1e-9);
      if (!tok) return null;
      takenIds.add(tok.id);
      picked.push(tok);
    }
    return picked;
  }

  function getPreview(): StepPreview {
    if (manualOverride !== null) {
      const raw = manualOverride.trim();
      if (!raw) return { canEval: false };
      const res = evalExpr(raw);
      if (!res.ok || res.used.length < 2) return { canEval: false };
      const matched = matchManualTokens(res.used);
      if (!matched) return { canEval: false };
      return { canEval: true, value: res.value, label: formatStepValue(res.value) };
    }

    const tokCount = seq.filter((s) => s.type === 'tok').length;
    if (tokCount < 2) return { canEval: false };
    const exp = formatSeq(true);
    const res = evalExpr(exp);
    if (!res.ok) return { canEval: false, reason: res.reason };
    return { canEval: true, value: res.value, label: formatStepValue(res.value) };
  }

  function getUsedOriginalFlags(): boolean[] {
    if (manualOverride !== null) {
      const matches = (manualOverride || '').match(/\d+/g) || [];
      const counts = new Map<number, number>();
      for (const m of matches) {
        const num = Number(m);
        counts.set(num, (counts.get(num) || 0) + 1);
      }
      const seen = new Map<number, number>();
      return cards.map((v) => {
        const s = seen.get(v) || 0;
        const used = s < (counts.get(v) || 0);
        seen.set(v, s + 1);
        return used;
      });
    }
    const usedIds = seqUsedTokenIds();
    const flags = cards.map(() => false);
    for (const tok of pool) {
      if (tok.isResult || usedIds.has(tok.id)) {
        for (const ci of tok.cards) flags[ci] = true;
      }
    }
    return flags;
  }

  return {
    getPool() {
      const usedIds = manualOverride !== null ? new Set<number>() : seqUsedTokenIds();
      return pool.map((t) => ({ ...t, usedInSeq: usedIds.has(t.id) }));
    },
    getSteps() {
      return history.map((h) => h.summary);
    },
    getDisplayText,
    getExpandedExpr,
    getPreview,
    getUsedOriginalFlags,

    addTokenById(id: number) {
      manualOverride = null;
      const tok = findTok(id);
      if (!tok) return false;
      const usedIds = seqUsedTokenIds();
      if (usedIds.has(tok.id)) return false;

      if (justEvaluated && seq.length === 1) {
        seq = [{ type: 'tok', id: tok.id }];
        justEvaluated = false;
        return true;
      }

      const last = seq[seq.length - 1];
      if (last && (last.type === 'tok' || last.ch === ')')) {
        return false;
      }
      seq.push({ type: 'tok', id: tok.id });
      justEvaluated = false;
      return true;
    },

    addOriginalCard(cardIdx: number) {
      const tok = pool.find((t) => !t.isResult && t.cards.length === 1 && t.cards[0] === cardIdx);
      if (!tok) return false;
      return this.addTokenById(tok.id);
    },

    addOp(ch: string) {
      if (manualOverride !== null) {
        const raw = manualOverride.trim();
        manualOverride = null;
        if (raw) {
          // Preserve typed text cleanly when switching back to keypad ops
          const spacer = BINARY_OPS.has(ch) ? ` ${ch} ` : ch;
          manualOverride = raw + spacer;
          return true;
        }
      }
      const wasJustEvaluated = justEvaluated;
      justEvaluated = false;
      const last = seq[seq.length - 1];
      if (ch === '(' && last && (last.type === 'tok' || last.ch === ')')) {
        if (wasJustEvaluated && seq.length === 1) {
          seq = [{ type: 'op', ch: '(' }];
          return true;
        }
        return false;
      }
      if (BINARY_OPS.has(ch)) {
        if (!last || (last.type === 'op' && last.ch === '(')) return false;
        if (last.type === 'op' && BINARY_OPS.has(last.ch)) {
          seq[seq.length - 1] = { type: 'op', ch };
          return true;
        }
      }
      seq.push({ type: 'op', ch });
      return true;
    },

    evaluateStep() {
      const preview = getPreview();
      if (!preview.canEval) return { ok: false, reason: preview.reason || 'Pilih minimal 2 angka dan operator dulu' };

      if (manualOverride !== null) {
        const raw = manualOverride.trim();
        const res = evalExpr(raw);
        if (!res.ok) return { ok: false, reason: res.reason };
        const matched = matchManualTokens(res.used);
        if (!matched) return { ok: false, reason: 'Angka tidak sesuai kartu tersisa' };
        history.push({ prevPool: clonePool(pool), prevSeq: [...seq], summary: `${raw} = ${preview.label}` });

        const usedIds = new Set(matched.map((t) => t.id));
        const insertAt = pool.findIndex((t) => usedIds.has(t.id));
        const remaining = pool.filter((t) => !usedIds.has(t.id));
        let expIdx = 0;
        const expandedManual = raw.replace(/\d+(?:[.,]\d+)?/g, (m) => {
          const tok = matched[expIdx++];
          return tok && tok.isResult ? tok.expr : m;
        });
        const merged = {
          id: nextId++,
          val: preview.value,
          label: preview.label,
          expr: `(${matched.length === 1 ? matched[0]!.expr : expandedManual})`,
          cards: matched.flatMap((t) => t.cards),
          suitIdx: matched[0]!.suitIdx,
          isResult: true,
          fromText: raw.replace(/\s+/g, ''),
        };
        remaining.splice(Math.max(0, insertAt), 0, merged);
        pool = remaining;
        seq = [{ type: 'tok', id: merged.id }];
        manualOverride = null;
        justEvaluated = true;
        return { ok: true, token: merged };
      }

      const display = formatSeq(false).trim();
      const exp = formatSeq(true).trim();
      const usedIds = seqUsedTokenIds();
      const insertAt = pool.findIndex((t) => usedIds.has(t.id));
      const usedToks = pool.filter((t) => usedIds.has(t.id));
      history.push({
        prevPool: clonePool(pool),
        prevSeq: seq.map((s) => ({ ...s })),
        summary: `${display} = ${preview.label}`,
      });

      const merged = {
        id: nextId++,
        val: preview.value,
        label: preview.label,
        expr: `(${exp})`,
        cards: usedToks.flatMap((t) => t.cards),
        suitIdx: usedToks[0]!.suitIdx,
        isResult: true,
        fromText: display.replace(/\s+/g, ''),
      };
      const remaining = pool.filter((t) => !usedIds.has(t.id));
      remaining.splice(Math.max(0, insertAt), 0, merged);
      pool = remaining;
      seq = [{ type: 'tok', id: merged.id }];
      justEvaluated = true;
      return { ok: true, token: merged };
    },

    backspace() {
      if (manualOverride !== null) {
        const next = manualOverride.slice(0, -1).trimEnd();
        manualOverride = next ? next : null;
        return;
      }
      if (justEvaluated && history.length > 0) {
        const snap = history.pop()!;
        pool = snap.prevPool;
        seq = snap.prevSeq;
        justEvaluated = false;
        return;
      }
      if (seq.length > 0) {
        seq.pop();
        justEvaluated = false;
        return;
      }
      if (history.length > 0) {
        const snap = history.pop()!;
        pool = snap.prevPool;
        seq = snap.prevSeq;
        justEvaluated = false;
      }
    },

    clearAll() {
      nextId = cards.length + 1;
      pool = cards.map((val, idx): StepToken => ({
        id: idx + 1,
        val,
        label: String(val),
        expr: String(val),
        cards: [idx],
        suitIdx: idx,
        isResult: false,
        fromText: '',
      }));
      seq = [];
      history = [];
      manualOverride = null;
      justEvaluated = false;
    },

    setManualText(text: string) {
      if (text === getDisplayText()) return;
      if (text === '') {
        this.clearAll();
        return;
      }
      manualOverride = text;
      justEvaluated = false;
    },
  };
}

const HTML_ENTITIES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => HTML_ENTITIES[c]!);
}

const SUIT_MARKS: readonly string[] = ['♠', '♥', '♣', '♦'];

export function renderPoolHtml(pool: readonly PoolToken[], enabled: boolean): string {
  return pool
    .map((tok) => {
      const isRed = !tok.isResult && (tok.suitIdx === 1 || tok.suitIdx === 3);
      const cls = ['key', 'card-key', isRed ? 'red' : '', tok.isResult ? 'is-result' : '']
        .filter(Boolean)
        .join(' ');
      const disabled = !enabled || tok.usedInSeq ? ' disabled' : '';
      const suitAttr = tok.isResult ? '' : ` data-suit="${SUIT_MARKS[tok.suitIdx % 4]!}"`;
      const inner = tok.isResult
        ? `<span class="tok-main">${escHtml(tok.label)}</span><span class="tok-from">${escHtml(tok.fromText)}</span>`
        : escHtml(tok.label);
      return `<button type="button" class="${cls}" data-tok-id="${tok.id}" data-card-val="${escHtml(tok.label)}"${suitAttr}${disabled}>${inner}</button>`;
    })
    .join('');
}

export function renderStepsHtml(steps: readonly string[]): string {
  return steps.map((s) => `<span class="step-pill">${escHtml(s)}</span>`).join('');
}

export function syncEvalButton(btn: HTMLButtonElement | null, preview: StepPreview | null, enabled: boolean): void {
  if (!btn) return;
  const ready = Boolean(enabled && preview?.canEval);
  btn.disabled = !ready;
  btn.classList.toggle('ready', ready);
  btn.textContent = preview?.canEval ? `= ${preview.label}` : '= Hitung';
}

export function formatDraftSummary(builder: StepBuilder | null): string {
  if (!builder) return '';
  const display = builder.getDisplayText().trim();
  const steps = builder.getSteps();
  if (!steps.length) return display.slice(0, 64);
  const compactSteps = steps.map((s) => s.replace(/\s+/g, '')).join(', ');
  const combined = display ? `${compactSteps} → ${display}` : compactSteps;
  return combined.slice(0, 64);
}

export function applyCountdownUI({ wrapEl, textEl, fillEl, leftMs, totalMs, active = true }: CountdownUiOptions): { secs: number; pct: number } {
  const safeTotal = Math.max(1, totalMs || 1);
  const clamped = Math.max(0, Math.min(safeTotal, leftMs || 0));
  const secs = Math.ceil(clamped / 1000);
  const pct = (clamped / safeTotal) * 100;
  if (textEl) textEl.textContent = `Sisa waktu ${secs} detik`;
  if (fillEl) fillEl.style.width = `${pct}%`;
  if (wrapEl) wrapEl.classList.toggle('low', active && secs <= 10);
  return { secs, pct };
}
