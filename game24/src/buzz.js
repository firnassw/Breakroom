// Mobile buzzer controller for Game Kartu 24 (real-time WebSocket client).
import { checkFormula } from './parser.ts';
import { createStepBuilder, renderPoolHtml, renderStepsHtml, syncEvalButton, formatDraftSummary, applyCountdownUI } from './exprStep.ts';

const $ = (sel) => document.querySelector(sel);
const el = {
  connDot: $('#conn-dot'),
  connLabel: $('#conn-label'),
  mePill: $('#me-pill'),
  meName: $('#me-name'),
  meHearts: $('#me-hearts'),
  toast: $('#toast'),
  viewJoin: $('#view-join'),
  joinForm: $('#join-form'),
  roomInputWrap: $('#room-input-wrap'),
  roomInput: $('#room-input'),
  nameInput: $('#player-name-input'),
  joinError: $('#join-error'),
  viewLobby: $('#view-lobby'),
  lobbyRoomCode: $('#lobby-room-code'),
  lobbyRoster: $('#lobby-roster'),
  viewMatch: $('#view-match'),
  matchRound: $('#match-round'),
  matchPhaseHint: $('#match-phase-hint'),
  matchPlayers: $('#match-players'),
  timerWrap: $('#phone-timer-wrap'),
  timerText: $('#phone-timer-text'),
  timerFill: $('#phone-timer-fill'),
  phaseBuzz: $('#phase-buzz'),
  btnBuzz: $('#btn-phone-buzz'),
  buzzMain: $('#buzz-main'),
  buzzSub: $('#buzz-sub'),
  buzzStatus: $('#buzz-status'),
  phaseOrder: $('#phase-order'),
  orderList: $('#phone-order-list'),
  pointPrompt: $('#phone-point-prompt'),
  pointButtons: $('#phone-point-buttons'),
  phaseExplain: $('#phase-explain'),
  explainTitle: $('#phone-explain-title'),
  explainTimerWrap: $('#phone-explain-timer'),
  explainSec: $('#phone-explain-sec'),
  explainFill: $('#phone-explain-fill'),
  explainEditor: $('#explain-editor'),
  formula: $('#phone-formula'),
  stepsEl: $('#phone-steps'),
  formulaErr: $('#phone-formula-err'),
  keypadCards: $('#phone-keypad-cards'),
  keyEval: $('#phone-eval'),
  keyBack: $('#phone-back'),
  keyClear: $('#phone-clear'),
  btnSubmit: $('#btn-phone-submit'),
  explainWait: $('#explain-wait'),
  explainWaitMsg: $('#explain-wait-msg'),
  explainDraft: $('#explain-draft'),
  phaseResult: $('#phase-result'),
  resVerdict: $('#phone-res-verdict'),
  resFlow: $('#phone-res-flow'),
  resLabel: $('#phone-res-label'),
  resSol: $('#phone-res-sol'),
  resOrder: $('#phone-res-order'),
  viewOver: $('#view-over'),
  overTitle: $('#phone-over-title'),
  overList: $('#phone-over-list'),
};

const params = new URLSearchParams(location.search);
let roomCode = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
if (roomCode) {
  el.roomInput.value = roomCode;
  el.roomInputWrap.classList.add('hidden');
}

function storageKey(code) {
  return `g24_room_${code}`;
}

function loadSession(code) {
  if (!code) return null;
  try {
    return JSON.parse(localStorage.getItem(storageKey(code)) || 'null');
  } catch {
    return null;
  }
}

function saveSession(code, data) {
  if (!code) return;
  try {
    localStorage.setItem(storageKey(code), JSON.stringify(data));
  } catch {
    // Ignore storage limits
  }
}

function escHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

function fmtSec(ms) {
  return `${(ms / 1000).toFixed(1).replace('.', ',')} d`;
}

let ws = null;
let connected = false;
let state = null;
let mySession = loadSession(roomCode);
if (mySession?.name) el.nameInput.value = mySession.name;
let toastTimer = null;
let localBuzzPending = false;
let lastCardsSig = '';
let stepBuilder = null;

function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 3200);
}

function send(msg) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
    return true;
  }
  return false;
}

function updateConnBadge(ok, text) {
  connected = ok;
  el.connDot.className = `conn-dot ${ok ? 'ok' : 'bad'}`;
  el.connLabel.textContent = text;
}

function connectWs() {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(`${proto}//${location.host}/ws${roomCode ? `?room=${encodeURIComponent(roomCode)}` : ''}`);

  ws.addEventListener('open', () => {
    updateConnBadge(true, roomCode ? `Terhubung, room ${roomCode}` : 'Terhubung');
    if (roomCode && mySession?.token) {
      send({ type: 'join', roomCode, name: mySession.name, token: mySession.token });
    }
  });

  ws.addEventListener('message', (ev) => {
    let msg;
    try {
      msg = JSON.parse(ev.data);
    } catch {
      return;
    }

    if (msg.type === 'joined') {
      roomCode = msg.roomCode;
      mySession = { token: msg.token, name: msg.name };
      saveSession(roomCode, mySession);
      el.joinError.textContent = '';
      updateConnBadge(true, `Terhubung, room ${roomCode}`);
    } else if (msg.type === 'state') {
      state = msg.state;
      renderState();
    } else if (msg.type === 'timer' && state) {
      state.roundRemainingMs = msg.roundRemainingMs;
      state.explainRemainingMs = msg.explainRemainingMs;
      renderTimers();
    } else if (msg.type === 'buzz_ack') {
      localBuzzPending = false;
      if (msg.accepted) {
        el.btnBuzz.disabled = true;
        el.btnBuzz.classList.add('sent');
        el.buzzMain.textContent = 'TERKIRIM!';
        el.buzzSub.textContent = `Tercatat ${fmtSec(msg.ms)}`;
        el.buzzStatus.textContent = 'Menunggu pemain lain menekan...';
      } else {
        showToast(msg.reason || 'Ronde sudah berakhir.');
      }
    } else if (msg.type === 'formula_error') {
      el.formulaErr.textContent = msg.reason || 'Rumus belum valid.';
    } else if (msg.type === 'error_msg') {
      if (msg.code === 'NO_ROOM' || msg.code === 'IN_PROGRESS' || msg.code === 'NEED_NAME') {
        el.joinError.textContent = msg.message;
      } else {
        showToast(msg.message);
      }
    }
  });

  ws.addEventListener('close', () => {
    updateConnBadge(false, 'Menyambung ulang...');
    setTimeout(connectWs, 1200);
  });
}

function renderTimers() {
  if (!state) return;
  const isBuzz = state.phase === 'buzz';
  el.timerWrap.classList.toggle('hidden', !isBuzz);
  if (isBuzz) {
    applyCountdownUI({
      wrapEl: el.timerWrap,
      textEl: el.timerText,
      fillEl: el.timerFill,
      leftMs: state.roundRemainingMs,
      totalMs: state.roundMsTotal || 60000,
      active: true,
    });
  }
  if (state.phase === 'explain') {
    applyCountdownUI({
      wrapEl: el.explainTimerWrap,
      textEl: el.explainSec,
      fillEl: el.explainFill,
      leftMs: state.explainRemainingMs,
      totalMs: state.explainMsTotal || 45000,
      active: true,
    });
  }
}

function syncExplainUI({ sendDraft = false, fromInput = false } = {}) {
  if (!state) return;
  if (!stepBuilder && state.cards?.length) {
    stepBuilder = createStepBuilder(state.cards);
  }
  if (!stepBuilder) return;

  const isMyExplain = state.phase === 'explain' && state.you?.playerId === state.pointedId;
  if (!fromInput) {
    el.formula.value = stepBuilder.getDisplayText();
  }
  el.stepsEl.innerHTML = renderStepsHtml(stepBuilder.getSteps());
  el.keypadCards.innerHTML = renderPoolHtml(stepBuilder.getPool(), isMyExplain);
  el.keypadCards.querySelectorAll('[data-tok-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state?.phase !== 'explain' || state.you?.playerId !== state.pointedId) return;
      if (stepBuilder.addTokenById(Number(btn.dataset.tokId))) {
        el.formulaErr.textContent = '';
        syncExplainUI({ sendDraft: true });
      }
    });
  });

  syncEvalButton(el.keyEval, stepBuilder.getPreview(), isMyExplain);
  if (sendDraft && isMyExplain) {
    send({ type: 'formula_draft', text: formatDraftSummary(stepBuilder) });
  }
}

const AVATAR_COLORS = ['#f2c46b', '#87d4a8', '#8ebcf5', '#f29589', '#d2a8f7', '#80e5df'];
const PHASE_HINTS = {
  buzz: 'Ketuk buzzer secepatnya',
  order: 'Menentukan penjelas',
  explain: 'Susun 4 kartu = 24',
  result: 'Hasil ronde',
};

function renderState() {
  if (!state) return;
  const myId = state.you?.playerId;
  const me = myId !== null && myId !== undefined ? state.players[myId] : null;

  if (me) {
    el.mePill.classList.remove('hidden');
    el.meName.textContent = me.name;
    const hearts = '♥'.repeat(me.lives) + `<span class="lost">${'♥'.repeat(Math.max(0, 3 - me.lives))}</span>`;
    el.meHearts.innerHTML = hearts;
  } else {
    el.mePill.classList.add('hidden');
  }

  const ph = state.phase;
  el.viewJoin.classList.add('hidden');
  el.viewLobby.classList.toggle('hidden', ph !== 'lobby');
  el.viewMatch.classList.toggle('hidden', ph === 'lobby' || ph === 'over');
  el.viewOver.classList.toggle('hidden', ph !== 'over');

  if (ph === 'lobby') {
    el.lobbyRoomCode.textContent = state.roomCode;
    el.lobbyRoster.innerHTML = state.players
      .map((p, idx) => {
        const isMe = p.id === myId;
        const init = escHtml((p.name || 'P').slice(0, 1).toUpperCase());
        const bg = AVATAR_COLORS[idx % AVATAR_COLORS.length];
        return `<li class="roster-item ${isMe ? 'me' : ''}">
          <span class="roster-who"><span class="seat-av" style="background:${bg}">${init}</span><span>${escHtml(p.name)}${isMe ? ' (Kamu)' : ''}</span></span>
          <span class="dot-live ${p.connected ? '' : 'off'}">${p.connected ? 'Siap' : 'Terputus'}</span>
        </li>`;
      })
      .join('');
    return;
  }

  if (ph === 'over') {
    const win = state.winner;
    el.overTitle.textContent = win ? `${win.name} menang!` : 'Permainan selesai';
    const sorted = [...state.players].sort((a, b) => b.lives - a.lives || a.id - b.id);
    el.overList.innerHTML = sorted
      .map((p) => {
        const isWin = win && p.id === win.id;
        return `<li><span>${escHtml(p.name)}</span><span>${isWin ? `${p.lives}♥ pemenang` : p.lives > 0 ? `${p.lives}♥` : 'Gugur'}</span></li>`;
      })
      .join('');
    return;
  }

  // Active round HUD
  el.matchRound.textContent = `Ronde ${state.round}`;
  if (el.matchPhaseHint) el.matchPhaseHint.textContent = PHASE_HINTS[ph] || '';
  renderTimers();

  el.matchPlayers.dataset.count = String(state.players.length);
  el.matchPlayers.innerHTML = state.players
    .map((p) => {
      const out = p.lives <= 0;
      const isLast = !out && state.lastId === p.id && ph !== 'buzz';
      const isExp = !out && state.pointedId === p.id && ph !== 'buzz';
      const cls = [
        'p-chip',
        p.pressed && ph === 'buzz' ? 'pressed' : '',
        isLast ? 'is-last' : '',
        isExp ? 'is-explaining' : '',
        out ? 'out' : '',
      ].filter(Boolean).join(' ');

      let badge = '';
      if (out) badge = '<span class="p-badge b-out">Gugur</span>';
      else if (ph === 'buzz') badge = `<span class="b-wait">${p.pressed ? `Tekan ${fmtSec(p.pressMs)}` : 'Menunggu...'}</span>`;
      else if (isExp) badge = '<span class="p-badge b-exp">Menjelaskan</span>';
      else if (isLast) badge = '<span class="p-badge b-last">Terakhir</span>';
      else if (p.pressed) badge = `<span class="b-wait">${fmtSec(p.pressMs)}</span>`;

      const h = '♥'.repeat(p.lives) + `<span class="lost">${'♥'.repeat(Math.max(0, 3 - p.lives))}</span>`;
      const init = escHtml((p.name || 'P').slice(0, 1).toUpperCase());
      const bg = AVATAR_COLORS[p.id % AVATAR_COLORS.length];
      return `<li class="${cls}">
        <div class="p-top"><span class="p-id"><span class="p-av" style="background:${bg}">${init}</span><span class="p-nm">${escHtml(p.name)}</span></span><span class="hearts">${h}</span></div>
        ${badge}
      </li>`;
    })
    .join('');

  const sig = `${state.round}:${state.cards.join(',')}`;
  if (sig !== lastCardsSig) {
    lastCardsSig = sig;
    localBuzzPending = false;
    stepBuilder = createStepBuilder(state.cards);
    el.formula.value = '';
    el.formulaErr.textContent = '';
    syncExplainUI();
  }

  el.phaseBuzz.classList.toggle('hidden', ph !== 'buzz');
  el.phaseOrder.classList.toggle('hidden', ph !== 'order');
  el.phaseExplain.classList.toggle('hidden', ph !== 'explain');
  el.phaseResult.classList.toggle('hidden', ph !== 'result');

  if (ph === 'buzz') {
    const alive = me && me.lives > 0;
    const pressed = Boolean(me?.pressed);
    if (!alive) {
      el.btnBuzz.disabled = true;
      el.btnBuzz.classList.remove('sent');
      el.buzzMain.textContent = 'GUGUR';
      el.buzzSub.textContent = 'Nyawamu sudah habis';
      el.buzzStatus.textContent = 'Kamu menyimak sisa ronde ini.';
    } else if (pressed) {
      el.btnBuzz.disabled = true;
      el.btnBuzz.classList.add('sent');
      el.buzzMain.textContent = 'TERKIRIM!';
      el.buzzSub.textContent = `Tercatat ${fmtSec(me.pressMs)}`;
      el.buzzStatus.textContent = 'Menunggu pemain lain menekan...';
    } else {
      el.btnBuzz.disabled = localBuzzPending;
      el.btnBuzz.classList.remove('sent');
      el.buzzMain.textContent = 'TEKAN BUZZER';
      el.buzzSub.textContent = 'Lihat kartu di layar laptop';
      el.buzzStatus.textContent = '';
    }
  } else if (ph === 'order') {
    el.orderList.innerHTML = state.order
      .map((r) => {
        const p = state.players[r.id];
        const isLast = r.id === state.lastId;
        return `<li class="${isLast ? 'last' : ''}"><span>${escHtml(p.name)}${isLast ? ' (terakhir)' : ''}</span><span>${r.pressed ? fmtSec(r.ms) : '60,0 d (habis)'}</span></li>`;
      })
      .join('');

    const isLastMe = myId === state.lastId;
    if (isLastMe) {
      el.pointPrompt.textContent = 'Kamu paling terakhir menekan! Pilih 1 pemain lain:';
      el.pointButtons.innerHTML = (state.pointTargets || [])
        .map((tid) => {
          const tp = state.players[tid];
          const init = escHtml((tp.name || 'P').slice(0, 1).toUpperCase());
          const bg = AVATAR_COLORS[tid % AVATAR_COLORS.length];
          return `<button type="button" class="point-btn" data-tid="${tid}"><span class="roster-who"><span class="seat-av" style="background:${bg}">${init}</span><span>${escHtml(tp.name)}</span></span><span class="hearts">${'♥'.repeat(tp.lives)}</span></button>`;
        })
        .join('');
      el.pointButtons.querySelectorAll('[data-tid]').forEach((b) => {
        b.addEventListener('click', () => {
          send({ type: 'point', targetId: Number(b.dataset.tid) });
        });
      });
    } else {
      const lastP = state.players[state.lastId];
      el.pointPrompt.textContent = `Menunggu ${lastP ? lastP.name : ''} menunjuk pemain...`;
      el.pointButtons.innerHTML = '';
    }
  } else if (ph === 'explain') {
    const pointed = state.players[state.pointedId];
    const isMyExplain = myId === state.pointedId;
    el.explainTitle.textContent = `${pointed ? pointed.name : ''}, susun rumus = 24`;
    el.explainEditor.classList.toggle('hidden', !isMyExplain);
    el.explainWait.classList.toggle('hidden', isMyExplain);
    if (isMyExplain) {
      syncExplainUI({ fromInput: document.activeElement === el.formula });
    } else {
      el.explainWaitMsg.textContent = `${pointed ? pointed.name : ''} sedang menyusun rumus...`;
      el.explainDraft.textContent = state.draftFormula || 'Menunggu ketikan rumus...';
    }
  } else if (ph === 'result' && state.result) {
    const res = state.result;
    const lastP = state.players[state.lastId];
    const pointedP = state.players[state.pointedId];
    const flowPrefix = `${lastP.name} paling terakhir mencet, lalu menunjuk ${pointedP.name}. `;
    if (res.ok) {
      el.resVerdict.className = 'verdict ok';
      el.resVerdict.textContent = 'Benar!';
      el.resFlow.textContent = `${flowPrefix}${pointedP.name} berhasil menjelaskan, jadi ${lastP.name} kehilangan 1 nyawa${res.eliminated ? ' dan gugur!' : '.'}`;
      el.resLabel.textContent = 'Rumus yang benar';
      el.resSol.textContent = `${res.formulaText} = 24`;
    } else {
      el.resVerdict.className = 'verdict bad';
      el.resVerdict.textContent = 'Rumus salah!';
      el.resFlow.textContent = `${flowPrefix}${res.reason}, jadi ${pointedP.name} kehilangan 1 nyawa${res.eliminated ? ' dan gugur!' : '.'}`;
      el.resLabel.textContent = 'Salah satu solusi yang benar';
      el.resSol.textContent = res.solution;
    }

    el.resOrder.innerHTML = state.order
      .map((r, i) => {
        const p = state.players[r.id];
        const cls = r.id === state.lastId ? 'last' : r.id === state.pointedId ? 'exp' : '';
        return `<li class="${cls}">${i + 1}. ${escHtml(p.name)} (${r.pressed ? fmtSec(r.ms) : '60,0 d'})</li>`;
      })
      .join('');
  }
}

el.joinForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const code = (roomCode || el.roomInput.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const name = el.nameInput.value.trim().slice(0, 12);
  if (!code) {
    el.joinError.textContent = 'Kode room belum diisi.';
    return;
  }
  if (!name) {
    el.joinError.textContent = 'Masukkan namamu dulu.';
    return;
  }
  roomCode = code;
  const saved = loadSession(roomCode);
  if (!send({ type: 'join', roomCode, name, token: saved?.token || '' })) {
    el.joinError.textContent = 'Belum tersambung ke server. Tunggu sebentar...';
  }
});

el.btnBuzz.addEventListener('click', () => {
  if (localBuzzPending || el.btnBuzz.disabled) return;
  localBuzzPending = true;
  el.buzzSub.textContent = 'Mengirim ke server...';
  if (!send({ type: 'buzz' })) {
    localBuzzPending = false;
    showToast('Koneksi terputus. Mencoba menyambung lagi...');
  }
});

document.querySelectorAll('#phase-explain .key[data-ins]').forEach((b) => {
  b.addEventListener('click', () => {
    if (state?.phase !== 'explain' || state.you?.playerId !== state.pointedId || !stepBuilder) return;
    if (stepBuilder.addOp(b.dataset.ins)) {
      el.formulaErr.textContent = '';
      syncExplainUI({ sendDraft: true });
    }
  });
});

el.keyEval.addEventListener('click', () => {
  if (state?.phase !== 'explain' || state.you?.playerId !== state.pointedId || !stepBuilder) return;
  const res = stepBuilder.evaluateStep();
  if (!res.ok) {
    el.formulaErr.textContent = res.reason || 'Susun minimal 2 angka dan operator dulu.';
    return;
  }
  el.formulaErr.textContent = '';
  syncExplainUI({ sendDraft: true });
});

el.keyBack.addEventListener('click', () => {
  if (!stepBuilder) return;
  stepBuilder.backspace();
  el.formulaErr.textContent = '';
  syncExplainUI({ sendDraft: true });
});

el.keyClear.addEventListener('click', () => {
  if (!stepBuilder) return;
  stepBuilder.clearAll();
  el.formulaErr.textContent = '';
  syncExplainUI({ sendDraft: true });
});

el.formula.addEventListener('input', () => {
  if (!stepBuilder) return;
  stepBuilder.setManualText(el.formula.value);
  el.formulaErr.textContent = '';
  syncExplainUI({ sendDraft: true, fromInput: true });
});

el.btnSubmit.addEventListener('click', () => {
  const raw = (stepBuilder ? stepBuilder.getExpandedExpr() : el.formula.value).trim();
  if (!raw) {
    el.formulaErr.textContent = 'Susun rumus dengan 4 kartu dulu.';
    return;
  }
  const res = checkFormula(raw, state.cards);
  const isSyntaxIncomplete =
    !res.ok &&
    res.value === undefined &&
    !/Harus memakai/.test(res.reason || '');
  if (isSyntaxIncomplete) {
    el.formulaErr.textContent = res.reason;
    return;
  }
  send({ type: 'submit_formula', formula: raw });
});

connectWs();
