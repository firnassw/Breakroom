// Main controller for Game Kartu 24:
// Supports live WebSocket multiplayer (laptop host + QR phone buzzers) AND offline Demo mode.
import { dealSolvable } from './solver.ts';
import { checkFormula } from './parser.ts';
import { createStepBuilder, renderPoolHtml, renderStepsHtml, syncEvalButton, formatDraftSummary, applyCountdownUI } from './exprStep.ts';
import {
  ROUND_MS,
  createGame,
  isActive,
  startRound,
  press,
  allPressed,
  finishPresses,
  pointTargets,
  point,
  resolveExplanation,
  winner,
} from './engine.ts';
import { BOT_PROFILES, planBotPresses, pickBotTarget, decideBotFormula } from './bots.ts';
import * as audio from './audio.js';
import { Table3DScene } from './scene3d.js';
import { renderQrSvg } from './qr.ts';

const EXPLAIN_MS = 45000;
const HUMAN_ID = 0;

const $ = (sel) => document.querySelector(sel);
const el = {
  canvas: $('#scene-canvas'),
  webglError: $('#webgl-error'),
  screenSetup: $('#screen-setup'),
  screenRound: $('#screen-round'),
  screenOver: $('#screen-over'),
  setupForm: $('#setup-form'),
  nameInput: $('#name-input'),
  btnSwitchMp: $('#btn-switch-mp'),
  mpLobby: $('#mp-lobby'),
  mpRoomCode: $('#mp-room-code'),
  mpWsBadge: $('#mp-ws-badge'),
  qrBox: $('#qr-box'),
  mpJoinUrl: $('#mp-join-url'),
  btnCopyUrl: $('#btn-copy-url'),
  tunnelInput: $('#tunnel-url-input'),
  btnTunnelApply: $('#btn-tunnel-apply'),
  tunnelHint: $('#tunnel-hint'),
  mpCount: $('#mp-count'),
  mpLaptopToggle: $('#mp-laptop-toggle'),
  mpLaptopNameRow: $('#mp-laptop-name-row'),
  mpLaptopName: $('#mp-laptop-name'),
  mpPlayersList: $('#mp-players-list'),
  mpError: $('#mp-error'),
  btnMpStart: $('#btn-mp-start'),
  btnMpDemo: $('#btn-mp-demo'),
  roundLabel: $('#round-label'),
  mpRoomChip: $('#mp-room-chip'),
  btnQuit: $('#btn-quit'),
  players: $('#players'),
  cards: $('#cards'),
  roundTimer: $('#round-timer'),
  timerFill: $('#timer-fill'),
  timerText: $('#timer-text'),
  dockBuzz: $('#dock-buzz'),
  btnBuzz: $('#btn-buzz'),
  buzzNote: $('#buzz-note'),
  dockOrder: $('#dock-order'),
  orderList: $('#order-list'),
  pointPrompt: $('#point-prompt'),
  pointButtons: $('#point-buttons'),
  dockExplain: $('#dock-explain'),
  explainTitle: $('#explain-title'),
  explainTimerWrap: $('#explain-timer-wrap'),
  explainTimer: $('#explain-timer'),
  explainTimerFill: $('#explain-timer-fill'),
  formula: $('#formula'),
  stepTrail: $('#step-trail'),
  formulaError: $('#formula-error'),
  keypadCards: $('#keypad-cards'),
  keyEval: $('#key-eval'),
  keyBack: $('#key-back'),
  keyClear: $('#key-clear'),
  btnSubmit: $('#btn-submit'),
  dockResult: $('#dock-result'),
  resultVerdict: $('#result-verdict'),
  resultDetail: $('#result-detail'),
  resultOrder: $('#result-order'),
  resultFormulaLabel: $('#result-formula-label'),
  resultSolution: $('#result-solution'),
  btnNext: $('#btn-next'),
  overTitle: $('#over-title'),
  overList: $('#over-list'),
  btnAgain: $('#btn-again'),
  btnBackLobby: $('#btn-back-lobby'),
};

let appMode = 'demo'; // 'demo' | 'mp'
let wantsDemo = false;
let game = null;
let mpState = null;
let hostWs = null;
let phase = 'setup'; // setup | lobby | buzz | order | explain | result | over
let roundElapsedMs = 0;
let explainLeftMs = EXPLAIN_MS;
let botPlan = new Map();
let tickTimer = null;
let botActionTimer = null;
let lastTickAt = 0;
let hurtPlayerId = null;
let lastMpDealSig = '';
let lastMpFxKey = '';
let lastRenderedQrUrl = '';
let stepBuilder = null;
let prevSeatKeys = new Set();
let hasRenderedLobby = false;
let lastMpPressedCount = 0;

function escHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

let scene3d = null;
try {
  scene3d = new Table3DScene(el.canvas, {
    onBuzzerClick: () => handleHumanBuzz(),
    onCardClick: (_val, idx) => {
      if (canHostEditFormula() && stepBuilder && stepBuilder.addOriginalCard(idx)) {
        audio.playTap();
        el.formulaError.textContent = '';
        syncExplainUI({ sendDraft: true });
      }
    },
  });
  document.body.classList.add('has-3d');
} catch {
  el.webglError?.classList.remove('hidden');
}

function canHostEditFormula() {
  if (phase !== 'explain') return false;
  if (appMode === 'demo') return game?.pointedId === HUMAN_ID;
  return Boolean(mpState);
}

function clearTimers() {
  if (tickTimer) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
  if (botActionTimer) {
    clearTimeout(botActionTimer);
    botActionTimer = null;
  }
}

function showScreen(name) {
  el.screenSetup.classList.toggle('hidden', name !== 'setup');
  el.screenRound.classList.toggle('hidden', name !== 'round');
  el.screenOver.classList.toggle('hidden', name !== 'over');
  if (name === 'setup') {
    scene3d?.setUrgency(false);
    scene3d?.setMode('setup');
    scene3d?.setCardsInteractive(false);
    scene3d?.setBuzzerState('ready');
  }
}

function showDock(which) {
  if (which !== 'buzz' && which !== 'explain') scene3d?.setUrgency(false);
  el.roundTimer.classList.toggle('hidden', which !== 'buzz');
  el.dockBuzz.classList.toggle('hidden', which !== 'buzz');
  el.dockOrder.classList.toggle('hidden', which !== 'order');
  el.dockExplain.classList.toggle('hidden', which !== 'explain');
  el.dockResult.classList.toggle('hidden', which !== 'result');
}

function formatSec(ms) {
  return `${(ms / 1000).toFixed(1).replace('.', ',')} d`;
}

const AVATAR_COLORS = ['#f2c46b', '#87d4a8', '#8ebcf5', '#f29589', '#d2a8f7', '#80e5df'];
const SUIT_PATHS = [
  'M12 2C9 6.5 4 10 4 14.2a4.3 4.3 0 0 0 7 3.3c-.3 1.8-1 3.3-2.2 4.5h6.4c-1.2-1.2-1.9-2.7-2.2-4.5a4.3 4.3 0 0 0 7-3.3C20 10 15 6.5 12 2z',
  'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
  'M12 2.5a4.2 4.2 0 0 0-3.3 6.8A4.2 4.2 0 1 0 9.8 17c.5 1.8 0 3.5-1.2 4.8h6.8c-1.2-1.3-1.7-3-1.2-4.8a4.2 4.2 0 1 0 1.1-7.7A4.2 4.2 0 0 0 12 2.5z',
  'M12 2L4.5 12 12 22l7.5-10L12 2z',
];

function suitSvg(idx, cls) {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${SUIT_PATHS[idx % 4]}"/></svg>`;
}

function renderPlayersList(players, { myId, lastId, pointedId, phaseNow, getPressed, getPressMs }) {
  el.players.innerHTML = players
    .map((p) => {
      const pressed = getPressed(p);
      const out = p.lives <= 0;
      const hurt = p.id === hurtPlayerId;
      const isLast = !out && lastId === p.id && phaseNow !== 'buzz';
      const isExplaining = !out && pointedId === p.id && phaseNow !== 'buzz';
      const classes = [
        'player',
        p.id === myId ? 'me' : '',
        pressed && phaseNow === 'buzz' ? 'pressed' : '',
        isLast ? 'is-last' : '',
        isExplaining ? 'is-explaining' : '',
        out ? 'out' : '',
        hurt ? 'hurt' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const hearts =
        '♥'.repeat(p.lives) + `<span class="lost">${'♥'.repeat(Math.max(0, 3 - p.lives))}</span>`;

      let statusHtml = '';
      if (out) {
        statusHtml = '<span class="status-badge badge-out">Gugur</span>';
      } else if (phaseNow === 'buzz') {
        const ms = getPressMs(p);
        statusHtml = `<span class="status-text">${pressed ? `Tekan ${formatSec(ms)}` : 'Menunggu...'}</span>`;
      } else if (isExplaining) {
        statusHtml = '<span class="status-badge badge-explain">Menjelaskan</span>';
      } else if (isLast) {
        statusHtml = '<span class="status-badge badge-last">Terakhir</span>';
      } else if (pressed) {
        statusHtml = `<span class="status-text">${formatSec(getPressMs(p))}</span>`;
      }

      const initial = (p.name || 'P').slice(0, 1).toUpperCase();
      const bg = AVATAR_COLORS[p.id % AVATAR_COLORS.length];

      return `<li class="${classes}" data-pid="${p.id}">
        <div class="player-head">
          <span class="avatar" style="background:${bg}">${escHtml(initial)}</span>
          <span class="player-name">${escHtml(p.name)}</span>
          <span class="hearts" aria-label="${p.lives} nyawa">${hearts}</span>
        </div>
        <div class="player-foot">${statusHtml}</div>
      </li>`;
    })
    .join('');
}

function renderPlayers() {
  if (!game) return;
  renderPlayersList(game.players, {
    myId: HUMAN_ID,
    lastId: game.lastId,
    pointedId: game.pointedId,
    phaseNow: phase,
    getPressed: (p) => game.presses.has(p.id),
    getPressMs: (p) => game.presses.get(p.id),
  });
}

function renderCards(cards) {
  const tilts = [-1.4, -0.4, 0.5, 1.4];
  el.cards.innerHTML = cards
    .map((val, idx) => {
      const isRed = idx === 1 || idx === 3;
      const corner = val === 1 ? 'A' : String(val);
      return `<div class="card ${isRed ? 'red' : ''}" style="--tilt:${tilts[idx]}deg; animation-delay:${idx * 65}ms">
        ${suitSvg(idx, 'card-watermark')}
        <span class="card-corner"><span>${corner}</span>${suitSvg(idx, 'suit-pip')}</span>
        <span class="card-value">${val}</span>
        <span class="card-corner bottom"><span>${corner}</span>${suitSvg(idx, 'suit-pip')}</span>
        ${val === 1 ? '<span class="card-note">AS = 1</span>' : ''}
      </div>`;
    })
    .join('');
}

function syncExplainUI({ sendDraft = false, fromInput = false, active = null } = {}) {
  const allowEdit = active !== null ? active : canHostEditFormula();
  if (!stepBuilder) {
    el.stepTrail.innerHTML = '';
    el.keypadCards.innerHTML = '';
    syncEvalButton(el.keyEval, null, false);
    scene3d?.setCardUsed([false, false, false, false]);
    return;
  }
  if (!fromInput) {
    el.formula.value = stepBuilder.getDisplayText();
  }
  el.stepTrail.innerHTML = renderStepsHtml(stepBuilder.getSteps());
  el.keypadCards.innerHTML = renderPoolHtml(stepBuilder.getPool(), allowEdit);
  el.keypadCards.querySelectorAll('[data-tok-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!canHostEditFormula()) return;
      if (stepBuilder.addTokenById(Number(btn.dataset.tokId))) {
        audio.playTap();
        el.formulaError.textContent = '';
        syncExplainUI({ sendDraft: true });
      }
    });
  });

  syncEvalButton(el.keyEval, stepBuilder.getPreview(), allowEdit);
  scene3d?.setCardUsed(allowEdit ? stepBuilder.getUsedOriginalFlags() : [false, false, false, false]);
  if (sendDraft && appMode === 'mp') {
    sendHost({ type: 'formula_draft', text: formatDraftSummary(stepBuilder) });
  }
}

function runEvaluateStep() {
  if (!canHostEditFormula() || !stepBuilder) return;
  const res = stepBuilder.evaluateStep();
  if (!res.ok) {
    audio.playWrong();
    el.formulaError.textContent = res.reason || 'Pilih minimal 2 angka dan operator dulu.';
    return;
  }
  audio.playTap();
  el.formulaError.textContent = '';
  syncExplainUI({ sendDraft: true });
}

// ---------- OFFLINE DEMO ENGINE ----------

function updateRoundTimerUI() {
  const leftMs = appMode === 'demo' ? Math.max(0, ROUND_MS - roundElapsedMs) : Math.max(0, mpState?.roundRemainingMs || 0);
  const { secs } = applyCountdownUI({
    wrapEl: el.roundTimer,
    textEl: el.timerText,
    fillEl: el.timerFill,
    leftMs,
    totalMs: ROUND_MS,
    active: phase === 'buzz',
  });
  if (phase === 'buzz') scene3d?.setUrgency(leftMs > 0 && secs <= 10);
}

function updateExplainTimerUI(leftMs, totalMs = EXPLAIN_MS) {
  const { secs } = applyCountdownUI({
    wrapEl: el.explainTimerWrap,
    textEl: el.explainTimer,
    fillEl: el.explainTimerFill,
    leftMs,
    totalMs,
    active: true,
  });
  if (phase === 'explain') scene3d?.setUrgency(leftMs > 0 && secs <= 10);
}

function beginNewRound() {
  appMode = 'demo';
  clearTimers();
  hurtPlayerId = null;
  const deal = dealSolvable();
  startRound(game, deal);
  phase = 'buzz';
  roundElapsedMs = 0;
  botPlan = planBotPresses(game);

  el.mpRoomChip.classList.add('hidden');
  el.btnBackLobby.classList.add('hidden');
  el.roundLabel.textContent = `Ronde ${game.round}`;
  renderCards(game.cards);
  renderPlayers();
  updateRoundTimerUI();
  showScreen('round');
  showDock('buzz');

  const humanAlive = isActive(game, HUMAN_ID);
  el.btnBuzz.classList.remove('hidden');
  el.btnBuzz.disabled = !humanAlive;
  el.btnBuzz.classList.remove('done');
  if (humanAlive) {
    el.btnBuzz.querySelector('.buzzer-main').textContent = 'TEKAN';
    el.btnBuzz.querySelector('.buzzer-sub').textContent = 'klik di sini / 3D buzzer / Spasi';
    el.buzzNote.textContent = 'Temukan cara jadi 24 lalu klik buzzer atau tekan Spasi!';
  } else {
    el.btnBuzz.querySelector('.buzzer-main').textContent = 'GUGUR';
    el.btnBuzz.querySelector('.buzzer-sub').textContent = 'buzzer tidak aktif';
    el.buzzNote.textContent = 'Kamu sudah gugur. Menyaksikan sisa ronde...';
  }

  scene3d?.dealCards(game.cards);
  scene3d?.setMode('buzz');
  scene3d?.setCardsInteractive(false);
  scene3d?.setBuzzerState(humanAlive ? 'ready' : 'disabled');

  lastTickAt = performance.now();
  tickTimer = setInterval(onBuzzTick, 100);
}

function onBuzzTick() {
  if (appMode !== 'demo' || phase !== 'buzz') return;
  const now = performance.now();
  const realDt = Math.min(250, now - lastTickAt);
  lastTickAt = now;

  const fastForward = !isActive(game, HUMAN_ID) || game.presses.has(HUMAN_ID);
  roundElapsedMs = Math.min(ROUND_MS, roundElapsedMs + realDt * (fastForward ? 4 : 1));

  let changed = false;
  for (const [botId, pressAt] of botPlan.entries()) {
    if (pressAt !== null && roundElapsedMs >= pressAt && !game.presses.has(botId)) {
      if (press(game, botId, pressAt)) {
        changed = true;
      }
    }
  }

  updateRoundTimerUI();
  if (changed) renderPlayers();

  if (allPressed(game) || roundElapsedMs >= ROUND_MS) {
    endBuzzPhase();
  }
}

function handleHumanBuzz() {
  if (appMode === 'mp') {
    if (phase !== 'buzz') return;
    const myId = mpState?.you?.playerId;
    if (myId === null || myId === undefined) return;
    const me = mpState.players[myId];
    if (!me || me.lives <= 0 || me.pressed) return;
    audio.playBuzz();
    sendHost({ type: 'buzz' });
    return;
  }

  if (phase !== 'buzz' || !isActive(game, HUMAN_ID)) return;
  if (!press(game, HUMAN_ID, roundElapsedMs)) return;

  audio.playBuzz();
  el.btnBuzz.disabled = true;
  el.btnBuzz.classList.add('done');
  el.btnBuzz.querySelector('.buzzer-main').textContent = 'TERCATAT';
  el.btnBuzz.querySelector('.buzzer-sub').textContent = formatSec(game.presses.get(HUMAN_ID));
  el.buzzNote.textContent = 'Menunggu pemain lain menekan...';
  renderPlayers();
  scene3d?.setBuzzerState('pressed');

  if (allPressed(game)) {
    endBuzzPhase();
  }
}

function endBuzzPhase() {
  clearTimers();
  phase = 'order';
  const lastId = finishPresses(game);
  renderPlayers();
  showDock('order');
  scene3d?.setMode('panel');
  scene3d?.setBuzzerState('hidden');
  scene3d?.setCardsInteractive(false);

  el.orderList.innerHTML = game.order
    .map((row) => {
      const p = game.players[row.id];
      const isLast = row.id === lastId;
      const timeLabel = row.pressed ? formatSec(row.ms) : '60,0 d (habis)';
      return `<li class="${isLast ? 'last' : ''}">
        <span class="who">${escHtml(p.name)}${isLast ? ' (terakhir)' : ''}</span>
        <span class="t">${timeLabel}</span>
      </li>`;
    })
    .join('');

  const lastPlayer = game.players[lastId];
  const targets = pointTargets(game);

  if (lastId === HUMAN_ID) {
    el.pointPrompt.textContent = 'Kamu menekan terakhir! Pilih 1 pemain lain untuk menjelaskan:';
    el.pointButtons.innerHTML = targets
      .map((tid) => {
        const tp = game.players[tid];
        return `<button type="button" class="point-btn" data-target-id="${tid}">${escHtml(tp.name)} (${tp.lives}♥)</button>`;
      })
      .join('');
    el.pointButtons.querySelectorAll('[data-target-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playTap();
        choosePointTarget(Number(btn.dataset.targetId));
      });
    });
  } else {
    el.pointButtons.innerHTML = '';
    el.pointPrompt.textContent = `${lastPlayer.name} menekan terakhir dan sedang menunjuk pemain lain...`;
    const chosenId = pickBotTarget(targets);
    botActionTimer = setTimeout(() => {
      if (phase === 'order') choosePointTarget(chosenId);
    }, 1100);
  }
}

function choosePointTarget(toId) {
  clearTimers();
  point(game, game.lastId, toId);
  phase = 'explain';
  explainLeftMs = EXPLAIN_MS;
  renderPlayers();
  showDock('explain');

  const pointed = game.players[toId];
  const isHuman = toId === HUMAN_ID;
  stepBuilder = createStepBuilder(game.cards);
  el.explainTitle.textContent = `${pointed.name}, susun rumus = 24`;
  updateExplainTimerUI(explainLeftMs, EXPLAIN_MS);
  el.formula.value = '';
  el.formulaError.textContent = '';

  syncExplainUI({ active: isHuman });
  scene3d?.setMode('panel');
  scene3d?.setCardsInteractive(isHuman);
  el.formula.disabled = !isHuman;
  el.btnSubmit.disabled = !isHuman;
  el.keyBack.disabled = !isHuman;
  el.keyClear.disabled = !isHuman;
  document.querySelectorAll('#keypad .key[data-insert]').forEach((k) => {
    k.disabled = !isHuman;
  });

  if (isHuman) {
    lastTickAt = performance.now();
    tickTimer = setInterval(onExplainTick, 200);
  } else {
    el.formulaError.textContent = `${pointed.name} sedang menyusun rumus...`;
    botActionTimer = setTimeout(() => {
      if (phase !== 'explain') return;
      const pick = decideBotFormula(toId, game.cards, game.solution);
      el.formula.value = pick.formula;
      const res = checkFormula(pick.formula, game.cards);
      finishExplanation(res, pick.formula);
    }, 1350);
  }
}

function onExplainTick() {
  if (appMode !== 'demo' || phase !== 'explain') return;
  const now = performance.now();
  const dt = Math.min(500, now - lastTickAt);
  lastTickAt = now;
  explainLeftMs = Math.max(0, explainLeftMs - dt);
  updateExplainTimerUI(explainLeftMs, EXPLAIN_MS);
  if (explainLeftMs <= 0) {
    clearTimers();
    finishExplanation(
      { ok: false, reason: 'Waktu penjelasan habis' },
      stepBuilder ? stepBuilder.getExpandedExpr() : el.formula.value
    );
  }
}

function handleHumanSubmit() {
  if (appMode === 'mp') {
    if (phase !== 'explain' || !mpState) return;
    const raw = (stepBuilder ? stepBuilder.getExpandedExpr() : el.formula.value).trim();
    if (!raw) {
      audio.playWrong();
      el.formulaError.textContent = 'Ketik atau tekan kartu untuk menyusun rumus dulu.';
      return;
    }
    sendHost({ type: 'submit_formula', formula: raw });
    return;
  }

  if (phase !== 'explain' || game.pointedId !== HUMAN_ID) return;
  const raw = (stepBuilder ? stepBuilder.getExpandedExpr() : el.formula.value).trim();
  if (!raw) {
    audio.playWrong();
    el.formulaError.textContent = 'Ketik atau tekan kartu untuk menyusun rumus dulu.';
    return;
  }
  const res = checkFormula(raw, game.cards);
  const isSyntaxIncomplete =
    !res.ok &&
    res.value === undefined &&
    !/Harus memakai/.test(res.reason || '');
  if (isSyntaxIncomplete) {
    audio.playWrong();
    el.formulaError.textContent = res.reason;
    return;
  }
  finishExplanation(res, raw);
}

function renderResultDock({ players, order, lastId, pointedId, res, formulaText, solution, winPlayer }) {
  const lastP = players[lastId];
  const pointedP = players[pointedId];

  el.resultOrder.innerHTML = order
    .map((row, idx) => {
      const p = players[row.id];
      const isLast = row.id === lastId;
      const isExp = row.id === pointedId;
      const cls = isLast ? 'last' : isExp ? 'explaining' : '';
      const tm = row.pressed ? formatSec(row.ms) : '60,0 d';
      return `<li class="${cls}"><span>${idx + 1}. ${escHtml(p.name)}</span><span class="ot">${tm}</span></li>`;
    })
    .join('');

  const flowPrefix = `${lastP.name} paling terakhir mencet, lalu menunjuk ${pointedP.name}. `;
  if (res.ok) {
    el.resultVerdict.className = 'verdict ok';
    el.resultVerdict.textContent = 'Benar!';
    el.resultDetail.textContent = `${flowPrefix}${pointedP.name} berhasil menjelaskan, jadi ${lastP.name} kehilangan 1 nyawa${res.eliminated ? ' dan gugur!' : '.'}`;
    el.resultFormulaLabel.textContent = 'Rumus yang benar';
    el.resultSolution.textContent = `${formulaText} = 24`;
  } else {
    el.resultVerdict.className = 'verdict bad';
    el.resultVerdict.textContent = 'Rumus salah!';
    el.resultDetail.textContent = `${flowPrefix}${res.reason}, jadi ${pointedP.name} kehilangan 1 nyawa${res.eliminated ? ' dan gugur!' : '.'}`;
    el.resultFormulaLabel.textContent = 'Salah satu solusi yang benar';
    el.resultSolution.textContent = solution;
  }

  el.btnNext.textContent = winPlayer ? 'Lihat pemenang' : 'Ronde berikutnya';
}

function finishExplanation(res, formulaText) {
  clearTimers();
  phase = 'result';
  const { loserId, eliminated } = resolveExplanation(game, res.ok);
  hurtPlayerId = loserId;

  if (res.ok) {
    audio.playRight();
    scene3d?.celebrate();
  } else {
    audio.playWrong();
    scene3d?.shakeError();
  }
  scene3d?.setCardsInteractive(false);
  scene3d?.setCardUsed([false, false, false, false]);

  renderPlayers();
  showDock('result');
  renderResultDock({
    players: game.players,
    order: game.order,
    lastId: game.lastId,
    pointedId: game.pointedId,
    res: { ...res, eliminated },
    formulaText,
    solution: game.solution,
    winPlayer: winner(game),
  });
}

function showGameOver() {
  clearTimers();
  phase = 'over';
  const win = winner(game);
  audio.playWin();
  showScreen('over');
  scene3d?.setMode('over');
  scene3d?.celebrate();
  el.overTitle.textContent = win ? `${win.name} menang!` : 'Permainan selesai';
  const sorted = [...game.players].sort((a, b) => b.lives - a.lives || a.id - b.id);
  el.overList.innerHTML = sorted
    .map((p) => {
      const isWin = win && p.id === win.id;
      return `<li class="${isWin ? 'win' : ''}">
        <span>${escHtml(p.name)}</span>
        <span>${isWin ? `${p.lives}♥ pemenang` : p.lives > 0 ? `${p.lives}♥` : 'Gugur'}</span>
      </li>`;
    })
    .join('');
}

// ---------- LIVE WEBSOCKET MULTIPLAYER HOST ----------

function sendHost(msg) {
  if (hostWs && hostWs.readyState === WebSocket.OPEN) {
    hostWs.send(JSON.stringify(msg));
    return true;
  }
  return false;
}

let hostWsConnecting = false;

async function connectHostWs() {
  if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
  if (hostWsConnecting) return;
  hostWsConnecting = true;

  let savedRoom = '';
  let savedHostToken = '';
  try {
    savedRoom = sessionStorage.getItem('g24_host_room') || '';
    savedHostToken = sessionStorage.getItem('g24_host_token') || '';
  } catch {}

  // No saved room: reserve one first so the WebSocket can be routed to that
  // room (Cloudflare Durable Object per room code; Node server accepts too).
  if (!savedRoom || !savedHostToken) {
    try {
      const res = await fetch('/api/rooms', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        savedRoom = data.roomCode || '';
        savedHostToken = data.hostToken || '';
        try {
          sessionStorage.setItem('g24_host_room', savedRoom);
          sessionStorage.setItem('g24_host_token', savedHostToken);
        } catch {}
      }
    } catch {}
  }

  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  hostWs = new WebSocket(
    `${proto}//${location.host}/ws${savedRoom ? `?room=${encodeURIComponent(savedRoom)}` : ''}`
  );

  hostWs.addEventListener('open', () => {
    hostWsConnecting = false;
    el.btnSwitchMp.classList.remove('hidden');
    el.mpWsBadge.textContent = 'Online';
    sendHost({ type: 'host_init', roomCode: savedRoom, hostToken: savedHostToken });
  });

  hostWs.addEventListener('message', (ev) => {
    let msg;
    try {
      msg = JSON.parse(ev.data);
    } catch {
      return;
    }
    if (msg.type === 'host_auth') {
      try {
        sessionStorage.setItem('g24_host_room', msg.roomCode);
        sessionStorage.setItem('g24_host_token', msg.hostToken);
      } catch {}
    } else if (msg.type === 'state') {
      mpState = msg.state;
      try {
        sessionStorage.setItem('g24_host_room', mpState.roomCode);
      } catch {}
      if (!wantsDemo) applyMpState(mpState);
    } else if (msg.type === 'timer' && mpState && !wantsDemo && appMode === 'mp') {
      mpState.roundRemainingMs = msg.roundRemainingMs;
      mpState.explainRemainingMs = msg.explainRemainingMs;
      updateRoundTimerUI();
      if (mpState.phase === 'explain') {
        updateExplainTimerUI(mpState.explainRemainingMs || 0, mpState.explainMsTotal || EXPLAIN_MS);
      }
    } else if (msg.type === 'buzz_ack' && appMode === 'mp') {
      if (msg.accepted) {
        el.btnBuzz.disabled = true;
        el.btnBuzz.classList.add('done');
        el.btnBuzz.querySelector('.buzzer-main').textContent = 'TERKIRIM!';
        el.btnBuzz.querySelector('.buzzer-sub').textContent = formatSec(msg.ms);
        scene3d?.setBuzzerState('pressed');
      }
    } else if (msg.type === 'formula_error') {
      el.formulaError.textContent = msg.reason || 'Rumus belum valid.';
    } else if (msg.type === 'error_msg') {
      if (msg.code === 'HOST_AUTH') {
        // Saved room belongs to another host session; start a fresh room.
        try {
          sessionStorage.removeItem('g24_host_room');
          sessionStorage.removeItem('g24_host_token');
        } catch {}
        hostWsConnecting = false;
        try { hostWs.close(); } catch {}
        setTimeout(connectHostWs, 300);
        return;
      }
      el.mpError.textContent = msg.message || '';
    }
  });

  hostWs.addEventListener('close', () => {
    hostWsConnecting = false;
    el.mpWsBadge.textContent = 'Putus...';
    setTimeout(connectHostWs, 1200);
  });
}

function applyMpState(st) {
  el.mpError.textContent = '';

  if (st.phase === 'lobby') {
    appMode = 'mp';
    phase = 'setup';
    lastMpDealSig = '';
    lastMpFxKey = '';
    hurtPlayerId = null;

    showScreen('setup');
    el.mpLobby.classList.remove('hidden');
    el.setupForm.classList.add('hidden');
    el.mpRoomChip.classList.add('hidden');
    el.btnBackLobby.classList.remove('hidden');

    el.mpWsBadge.classList.remove('hidden');
    el.mpRoomCode.textContent = st.roomCode;
    el.mpJoinUrl.textContent = st.joinUrl;
    if (st.joinUrl !== lastRenderedQrUrl) {
      lastRenderedQrUrl = st.joinUrl;
      el.qrBox.innerHTML = renderQrSvg(st.joinUrl, { size: 244, margin: 4 });
    }
    el.tunnelHint.textContent = st.hasCustomUrl
      ? 'Menggunakan URL publik / tunnel Cloudflare.'
      : 'URL otomatis terisi saat Cloudflare tunnel atau LAN dipakai.';

    el.mpCount.textContent = String(st.players.length);
    const hasLaptop = st.players.some((p) => p.isHostPlayer);
    el.mpLaptopToggle.checked = hasLaptop;
    el.mpLaptopNameRow.classList.toggle('hidden', !hasLaptop);

    const nextKeys = new Set(st.players.map((p) => p.token || p.name));
    let anyNewJoin = false;
    const seatTotal = Math.max(4, st.players.length);
    const seatHtml = [];
    for (let i = 0; i < seatTotal; i++) {
      const p = st.players[i];
      if (p) {
        const key = p.token || p.name;
        const isNew = hasRenderedLobby && !prevSeatKeys.has(key);
        if (isNew) anyNewJoin = true;
        const initial = (p.name || 'P').slice(0, 1).toUpperCase();
        const bg = AVATAR_COLORS[i % AVATAR_COLORS.length];
        const roleTxt = p.isHostPlayer ? 'Laptop' : p.connected ? 'HP siap' : 'Terputus';
        seatHtml.push(
          `<li class="seat filled${isNew ? ' seat-new' : ''}${p.connected ? '' : ' off'}">` +
            `<span class="seat-avatar" style="background:${bg}">${escHtml(initial)}</span>` +
            `<div class="seat-info"><span class="seat-name">${escHtml(p.name)}</span><span class="seat-role">${roleTxt}</span></div>` +
            (p.token && !p.isHostPlayer
              ? `<button type="button" class="mp-kick" data-kick="${escHtml(p.token)}" aria-label="Keluarkan ${escHtml(p.name)}">&times;</button>`
              : '') +
            `</li>`
        );
      } else {
        seatHtml.push(
          `<li class="seat empty"><span class="seat-num">${i + 1}</span><span class="seat-empty-lbl">Kursi kosong</span></li>`
        );
      }
    }
    el.mpPlayersList.innerHTML = seatHtml.join('');
    el.mpPlayersList.querySelectorAll('[data-kick]').forEach((b) => {
      b.addEventListener('click', () => sendHost({ type: 'host_kick_lobby', token: b.dataset.kick }));
    });
    if (anyNewJoin) audio.playTap();
    prevSeatKeys = nextKeys;
    hasRenderedLobby = true;

    const humanCount = st.players.filter((p) => !p.isBot).length;
    el.btnMpStart.disabled = humanCount < 3;
    el.btnMpStart.textContent = 'Mulai';
    el.btnMpStart.title = humanCount < 3 ? `Butuh ${3 - humanCount} pemain lagi (min 3)` : 'Mulai permainan';

    const needBots = Math.max(1, 4 - humanCount);
    el.btnMpDemo.disabled = humanCount < 1;
    el.btnMpDemo.textContent = 'Lawan bot';
    el.btnMpDemo.title = humanCount < 1 ? 'Scan minimal 1 HP dulu' : `Demo ${humanCount} lawan ${needBots} bot`;
    return;
  }

  appMode = 'mp';
  phase = st.phase;
  const myId = st.you?.playerId ?? null;

  if (st.phase === 'over') {
    showScreen('over');
    el.btnBackLobby.classList.remove('hidden');
    scene3d?.setMode('over');
    if (lastMpFxKey !== `${st.round}:over`) {
      lastMpFxKey = `${st.round}:over`;
      audio.playWin();
      scene3d?.celebrate();
    }
    const win = st.winner;
    el.overTitle.textContent = win ? `${win.name} menang!` : 'Permainan selesai';
    const sorted = [...st.players].sort((a, b) => b.lives - a.lives || a.id - b.id);
    el.overList.innerHTML = sorted
      .map((p) => {
        const isWin = win && p.id === win.id;
        return `<li class="${isWin ? 'win' : ''}">
          <span>${escHtml(p.name)}</span>
          <span>${isWin ? `${p.lives}♥ pemenang` : p.lives > 0 ? `${p.lives}♥` : 'Gugur'}</span>
        </li>`;
      })
      .join('');
    return;
  }

  // Active round phases (buzz, order, explain, result)
  showScreen('round');
  el.mpRoomChip.classList.remove('hidden');
  el.mpRoomChip.textContent = `Room ${st.roomCode}`;
  el.roundLabel.textContent = `Ronde ${st.round}`;
  hurtPlayerId = st.phase === 'result' && st.result ? st.result.loserId : null;

  renderPlayersList(st.players, {
    myId,
    lastId: st.lastId,
    pointedId: st.pointedId,
    phaseNow: st.phase,
    getPressed: (p) => Boolean(p.pressed),
    getPressMs: (p) => p.pressMs,
  });

  const dealSig = `${st.round}:${st.cards.join(',')}`;
  if (dealSig !== lastMpDealSig) {
    lastMpDealSig = dealSig;
    lastMpPressedCount = 0;
    renderCards(st.cards);
    stepBuilder = createStepBuilder(st.cards);
    el.formula.value = '';
    el.formulaError.textContent = '';
    syncExplainUI({ active: false });
    scene3d?.dealCards(st.cards);
  }

  showDock(st.phase);
  updateRoundTimerUI();

  if (st.phase === 'buzz') {
    scene3d?.setMode('buzz');
    scene3d?.setCardsInteractive(false);
    const aliveCount = st.players.filter((p) => p.lives > 0).length;
    const pressedCount = st.players.filter((p) => p.lives > 0 && p.pressed).length;
    if (pressedCount > lastMpPressedCount) {
      scene3d?.pulseRemotePress();
    }
    lastMpPressedCount = pressedCount;
    const laptopP = myId !== null ? st.players[myId] : null;

    if (laptopP) {
      el.btnBuzz.classList.remove('hidden');
      const alive = laptopP.lives > 0;
      const pressed = Boolean(laptopP.pressed);
      el.btnBuzz.disabled = !alive || pressed;
      el.btnBuzz.classList.toggle('done', alive && pressed);
      if (!alive) {
        el.btnBuzz.querySelector('.buzzer-main').textContent = 'GUGUR';
        el.btnBuzz.querySelector('.buzzer-sub').textContent = 'buzzer tidak aktif';
        el.buzzNote.textContent = `Menyaksikan ronde (${pressedCount}/${aliveCount} sudah tekan).`;
        scene3d?.setBuzzerState('disabled');
      } else if (pressed) {
        el.btnBuzz.querySelector('.buzzer-main').textContent = 'TERKIRIM!';
        el.btnBuzz.querySelector('.buzzer-sub').textContent = formatSec(laptopP.pressMs);
        el.buzzNote.textContent = `Tercatat! (${pressedCount}/${aliveCount} pemain sudah menekan)`;
        scene3d?.setBuzzerState('pressed');
      } else {
        el.btnBuzz.querySelector('.buzzer-main').textContent = 'TEKAN';
        el.btnBuzz.querySelector('.buzzer-sub').textContent = 'klik di sini / 3D buzzer / Spasi';
        el.buzzNote.textContent = `Pemain tekan lewat HP atau Spasi (${pressedCount}/${aliveCount})`;
        scene3d?.setBuzzerState('ready');
      }
    } else {
      el.btnBuzz.classList.add('hidden');
      el.buzzNote.textContent = `Ketuk buzzer di HP masing-masing: ${pressedCount} dari ${aliveCount} sudah menekan`;
      scene3d?.setBuzzerState('hidden');
    }
  } else if (st.phase === 'order') {
    scene3d?.setMode('panel');
    scene3d?.setBuzzerState('hidden');
    scene3d?.setCardsInteractive(false);
    el.orderList.innerHTML = st.order
      .map((row) => {
        const p = st.players[row.id];
        const isLast = row.id === st.lastId;
        const timeLabel = row.pressed ? formatSec(row.ms) : '60,0 d (habis)';
        return `<li class="${isLast ? 'last' : ''}">
          <span class="who">${escHtml(p.name)}${isLast ? ' (terakhir)' : ''}</span>
          <span class="t">${timeLabel}</span>
        </li>`;
      })
      .join('');
    const lastPlayer = st.players[st.lastId];
    const lastIsBot = Boolean(lastPlayer?.isBot);
    if (lastIsBot) {
      el.pointPrompt.textContent = `${lastPlayer.name} paling terakhir dan sedang menunjuk pemain lain...`;
      el.pointButtons.innerHTML = '';
    } else {
      el.pointPrompt.textContent =
        myId === st.lastId
          ? 'Kamu paling terakhir! Pilih 1 pemain lain:'
          : `${lastPlayer.name} paling terakhir. Pilih dari HP ${lastPlayer.name} atau ketuk di bawah:`;
      el.pointButtons.innerHTML = (st.pointTargets || [])
        .map((tid) => {
          const tp = st.players[tid];
          return `<button type="button" class="point-btn" data-target-id="${tid}">${escHtml(tp.name)} (${tp.lives}♥)</button>`;
        })
        .join('');
      el.pointButtons.querySelectorAll('[data-target-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playTap();
          sendHost({ type: 'point', targetId: Number(btn.dataset.targetId) });
        });
      });
    }
  } else if (st.phase === 'explain') {
    scene3d?.setMode('panel');
    const pointed = st.players[st.pointedId];
    const pointedIsBot = Boolean(pointed?.isBot);
    const isLaptopTurn = myId !== null && myId === st.pointedId;
    el.explainTitle.textContent = `${pointed.name}, susun rumus = 24`;
    updateExplainTimerUI(st.explainRemainingMs ?? EXPLAIN_MS, st.explainMsTotal || EXPLAIN_MS);

    const allowEdit = !pointedIsBot;
    if (pointedIsBot) {
      el.formula.value = st.draftFormula || '';
      el.formulaError.textContent = `${pointed.name} sedang menyusun rumus...`;
      syncExplainUI({ active: false, fromInput: true });
    } else if (!isLaptopTurn && document.activeElement !== el.formula) {
      const remoteDraft = st.draftFormula || '';
      const localSummary = formatDraftSummary(stepBuilder);
      if (remoteDraft !== localSummary) {
        el.formula.value = remoteDraft;
        if (!remoteDraft) {
          el.formulaError.textContent = `${pointed.name} sedang menyusun rumus di HP...`;
        } else {
          el.formulaError.textContent = '';
        }
        syncExplainUI({ active: allowEdit, fromInput: true });
      } else {
        syncExplainUI({ active: allowEdit });
      }
    } else {
      syncExplainUI({ active: allowEdit, fromInput: document.activeElement === el.formula });
    }
    scene3d?.setCardsInteractive(allowEdit);
    el.formula.disabled = !allowEdit;
    el.btnSubmit.disabled = !allowEdit;
    el.keyBack.disabled = !allowEdit;
    el.keyClear.disabled = !allowEdit;
    document.querySelectorAll('#keypad .key[data-insert]').forEach((k) => {
      k.disabled = !allowEdit;
    });
    if (!allowEdit) scene3d?.setCardUsed([false, false, false, false]);
  } else if (st.phase === 'result' && st.result) {
    scene3d?.setMode('panel');
    scene3d?.setBuzzerState('hidden');
    scene3d?.setCardsInteractive(false);
    scene3d?.setCardUsed([false, false, false, false]);

    const fxKey = `${st.round}:result`;
    if (lastMpFxKey !== fxKey) {
      lastMpFxKey = fxKey;
      if (st.result.ok) {
        audio.playRight();
        scene3d?.celebrate();
      } else {
        audio.playWrong();
        scene3d?.shakeError();
      }
    }

    renderResultDock({
      players: st.players,
      order: st.order,
      lastId: st.lastId,
      pointedId: st.pointedId,
      res: st.result,
      formulaText: st.result.formulaText,
      solution: st.result.solution,
      winPlayer: st.winner,
    });
  }
}

// ---------- WIRE CONTROLS ----------

el.setupForm.addEventListener('submit', (e) => {
  e.preventDefault();
  audio.playTap();
  const humanName = (el.nameInput.value || '').trim().slice(0, 12) || 'Kamu';
  const names = [humanName, ...BOT_PROFILES.map((b) => b.name)];
  game = createGame(names);
  beginNewRound();
});

el.btnMpDemo.addEventListener('click', () => {
  audio.playTap();
  sendHost({ type: 'host_start_demo' });
});

el.btnSwitchMp.addEventListener('click', () => {
  audio.playTap();
  wantsDemo = false;
  if (mpState) applyMpState(mpState);
});

el.btnTunnelApply.addEventListener('click', () => {
  audio.playTap();
  sendHost({ type: 'host_set_public_url', url: el.tunnelInput.value.trim() });
});

el.btnCopyUrl?.addEventListener('click', async () => {
  audio.playTap();
  const url = el.mpJoinUrl.textContent || '';
  if (!url) return;
  try {
    await navigator.clipboard?.writeText(url);
    el.btnCopyUrl.textContent = 'Tersalin!';
    setTimeout(() => {
      if (el.btnCopyUrl) el.btnCopyUrl.textContent = 'Salin';
    }, 1800);
  } catch {}
});

el.mpLaptopToggle.addEventListener('change', () => {
  sendHost({
    type: 'host_toggle_laptop_player',
    enabled: el.mpLaptopToggle.checked,
    name: el.mpLaptopName.value.trim() || 'Laptop',
  });
});

el.mpLaptopName.addEventListener('change', () => {
  if (el.mpLaptopToggle.checked) {
    sendHost({
      type: 'host_toggle_laptop_player',
      enabled: true,
      name: el.mpLaptopName.value.trim() || 'Laptop',
    });
  }
});

el.btnMpStart.addEventListener('click', () => {
  audio.playTap();
  sendHost({ type: 'host_start' });
});

el.btnQuit.addEventListener('click', () => {
  audio.playTap();
  clearTimers();
  if (appMode === 'mp') {
    sendHost({ type: 'host_back_lobby' });
    return;
  }
  phase = 'setup';
  showScreen('setup');
});

el.btnBuzz.addEventListener('click', handleHumanBuzz);

document.querySelectorAll('#keypad .key[data-insert]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!canHostEditFormula() || !stepBuilder) return;
    if (stepBuilder.addOp(btn.dataset.insert)) {
      audio.playTap();
      el.formulaError.textContent = '';
      syncExplainUI({ sendDraft: true });
    }
  });
});

el.keyEval.addEventListener('click', runEvaluateStep);

el.keyBack.addEventListener('click', () => {
  if (!canHostEditFormula() || !stepBuilder) return;
  audio.playTap();
  stepBuilder.backspace();
  el.formulaError.textContent = '';
  syncExplainUI({ sendDraft: true });
});

el.keyClear.addEventListener('click', () => {
  if (!canHostEditFormula() || !stepBuilder) return;
  audio.playTap();
  stepBuilder.clearAll();
  el.formulaError.textContent = '';
  syncExplainUI({ sendDraft: true });
});

el.formula.addEventListener('input', () => {
  if (!stepBuilder) return;
  stepBuilder.setManualText(el.formula.value);
  el.formulaError.textContent = '';
  syncExplainUI({ sendDraft: true, fromInput: true });
});

el.formula.addEventListener('keydown', (e) => {
  if (e.key === '=') {
    e.preventDefault();
    runEvaluateStep();
    return;
  }
  if (e.key === 'Enter') {
    e.preventDefault();
    handleHumanSubmit();
  }
});

el.btnSubmit.addEventListener('click', handleHumanSubmit);

el.btnNext.addEventListener('click', () => {
  audio.playTap();
  if (appMode === 'mp') {
    sendHost({ type: 'host_next' });
    return;
  }
  if (winner(game)) showGameOver();
  else beginNewRound();
});

el.btnAgain.addEventListener('click', () => {
  audio.playTap();
  if (appMode === 'mp') {
    sendHost({ type: 'host_play_again' });
    return;
  }
  const humanName = game?.players[HUMAN_ID]?.name || 'Kamu';
  const names = [humanName, ...BOT_PROFILES.map((b) => b.name)];
  game = createGame(names);
  beginNewRound();
});

el.btnBackLobby.addEventListener('click', () => {
  audio.playTap();
  sendHost({ type: 'host_back_lobby' });
});

document.querySelectorAll('#btn-hub, #btn-setup-hub').forEach((lnk) => {
  lnk.addEventListener('click', () => {
    try {
      sessionStorage.removeItem('g24_host_room');
      sessionStorage.removeItem('g24_host_token');
    } catch {}
  });
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && phase === 'buzz') {
    const tag = document.activeElement?.tagName;
    if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
      e.preventDefault();
      handleHumanBuzz();
    }
  }
});

// Expose read/test hook for verification without external dependencies
window.__GAME24__ = {
  getState: () => {
    if (appMode === 'mp' && mpState) {
      return {
        mode: 'mp',
        roomCode: mpState.roomCode,
        phase: mpState.phase,
        round: mpState.round,
        cards: mpState.cards.slice(),
        players: mpState.players.map((p) => ({ ...p })),
        lastId: mpState.lastId,
        pointedId: mpState.pointedId,
        winner: mpState.winner,
      };
    }
    return game
      ? {
          mode: 'demo',
          phase,
          round: game.round,
          cards: game.cards.slice(),
          solution: game.solution,
          players: game.players.map((p) => ({ ...p })),
          lastId: game.lastId,
          pointedId: game.pointedId,
        }
      : null;
  },
  forcePhaseTest: {
    setHumanLast: () => {
      if (appMode !== 'demo' || !game || phase !== 'buzz') return;
      for (const p of game.players) {
        if (p.id !== HUMAN_ID && p.lives > 0 && !game.presses.has(p.id)) {
          press(game, p.id, 3500 + p.id * 900);
        }
      }
      endBuzzPhase();
    },
    setHumanPointed: () => {
      if (appMode !== 'demo' || !game || phase !== 'buzz') return;
      press(game, HUMAN_ID, 2400);
      for (const p of game.players) {
        if (p.id !== HUMAN_ID && p.lives > 0 && !game.presses.has(p.id)) {
          press(game, p.id, 4200 + p.id * 1100);
        }
      }
      endBuzzPhase();
      if (game.lastId !== HUMAN_ID) choosePointTarget(HUMAN_ID);
    },
    expireRound: () => {
      if (appMode !== 'demo' || !game || phase !== 'buzz') return;
      roundElapsedMs = ROUND_MS;
      endBuzzPhase();
    },
    expireExplain: () => {
      if (appMode !== 'demo' || !game || phase !== 'explain') return;
      explainLeftMs = 0;
      onExplainTick();
    },
  },
};

showScreen('setup');
connectHostWs();
