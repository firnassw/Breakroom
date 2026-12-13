// Main application controller: connects pure game logic, stylized 3D dioramas,
// procedural audio, character portraits, minimal HUD, and expo booth controls.
import { CASES, COPING, CLOSING } from './data.js';
import {
  newCaseState,
  registerFind,
  registerMiss,
  useHint,
  nextHintCost,
  tkpComplete,
  labGuess,
  ask,
  suspectComplete,
  interroComplete,
  accuseUnlocked,
  accuseSuspect,
  accuseCoping,
  breakdown,
  starsFor,
} from './game.js';
import * as audio from './audio.js';
import { getPortraitSvg, renderLabVisual, renderPostPhoto } from './portraits.js';
import { SceneManager } from './scenes/sceneManager.js';
import { buildCase1 } from './scenes/case1Kos.js';
import { buildCase2 } from './scenes/case2Taman.js';
import { buildCase3 } from './scenes/case3Meja.js';

const BUILDERS = [buildCase1, buildCase2, buildCase3];
const LB_KEY = 'dsa_expo_leaderboard_v1';

const $ = (sel) => document.querySelector(sel);
const el = {
  canvas: $('#scene-canvas'),
  fx: $('#fx-layer'),
  hud: $('#hud'),
  hudBadge: $('#hud-case-badge'),
  hudTitle: $('#hud-case-title'),
  hudScore: $('#hud-score'),
  notesCount: $('#notes-count'),
  btnNotes: $('#btn-notes'),
  btnHudGear: $('#btn-hud-gear'),
  hudMenuPop: $('#hud-menu-pop'),
  btnMute: $('#btn-mute'),
  btnQuality: $('#btn-quality'),
  btnMotion: $('#btn-motion'),
  btnMenu: $('#btn-menu'),
  stepper: $('#hud-stepper'),
  screenTitle: $('#screen-title'),
  titleScore: $('#title-total-score'),
  titleStars: $('#title-total-stars'),
  btnTitleFinal: $('#btn-title-final'),
  btnTitleLb: $('#btn-title-lb'),
  titleLbPop: $('#title-lb-pop'),
  btnCloseLb: $('#btn-close-lb'),
  btnTitleGear: $('#btn-title-gear'),
  titleGearPop: $('#title-gear-pop'),
  caseGrid: $('#case-grid'),
  lbList: $('#leaderboard-list'),
  btnTitleMute: $('#btn-title-mute'),
  btnTitleQuality: $('#btn-title-quality'),
  btnTitleMotion: $('#btn-title-motion'),
  screenIntro: $('#screen-intro'),
  introIg: $('#intro-ig'),
  introMeta: $('#intro-meta'),
  introTitle: $('#intro-title'),
  introClient: $('#intro-client'),
  introNote: $('#intro-note'),
  btnIntroBack: $('#btn-intro-back'),
  btnStartTkp: $('#btn-start-tkp'),
  stageTkp: $('#stage-tkp'),
  tkpBanner: $('#tkp-tutorial-banner'),
  tkpProg: $('#tkp-progress-label'),
  tkpCombo: $('#tkp-combo'),
  tkpList: $('#tkp-checklist'),
  btnHint: $('#btn-hint'),
  btnToLab: $('#btn-to-lab'),
  stageLab: $('#stage-lab'),
  labTitle: $('#lab-title'),
  labIntro: $('#lab-intro'),
  labStamp: $('#lab-stamp'),
  labEvVis: $('#lab-evidence-visual'),
  labEvName: $('#lab-evidence-name'),
  labEvTraits: $('#lab-evidence-traits'),
  labLenses: $('#lab-lenses'),
  labSamples: $('#lab-samples'),
  labFeedback: $('#lab-feedback'),
  btnToInterro: $('#btn-to-interro'),
  stageInterro: $('#stage-interro'),
  suspectTabs: $('#suspect-tabs'),
  interroPortrait: $('#interro-portrait'),
  interroName: $('#interro-name'),
  interroRole: $('#interro-role'),
  interroDialogue: $('#interro-dialogue'),
  interroQuestions: $('#interro-questions'),
  interroNotes: $('#interro-notes'),
  btnToCork: $('#btn-to-corkboard'),
  stageCork: $('#stage-corkboard'),
  corkBoard: $('#corkboard-board'),
  btnToReveal: $('#btn-to-reveal'),
  stageReveal: $('#stage-reveal'),
  revealHeading: $('#reveal-heading'),
  revealStep1: $('#reveal-step1'),
  revealStep2: $('#reveal-step2'),
  revealFeedback: $('#reveal-feedback'),
  stageSolved: $('#stage-solved'),
  solvedStars: $('#solved-stars'),
  solvedTitle: $('#solved-title'),
  solvedBreakdown: $('#solved-breakdown'),
  solvedDialogue: $('#solved-dialogue'),
  solvedResearch: $('#solved-research'),
  btnSolvedMenu: $('#btn-solved-menu'),
  btnSolvedNext: $('#btn-solved-next'),
  screenFinal: $('#screen-final'),
  finalScore: $('#final-score'),
  finalStars: $('#final-stars'),
  finalCases: $('#final-cases'),
  finalCopingTags: $('#final-coping-tags'),
  finalClosing: $('#final-closing'),
  lbForm: $('#lb-form'),
  lbInitials: $('#lb-initials'),
  lbSavedMsg: $('#lb-saved-msg'),
  btnFinalReset: $('#btn-final-reset'),
  btnFinalMenu: $('#btn-final-menu'),
  drawerNotes: $('#drawer-notes'),
  drawerNotesList: $('#drawer-notes-list'),
  btnCloseNotes: $('#btn-close-notes'),
  webglError: $('#webgl-error'),
  idleModal: $('#idle-modal'),
  idleCountdown: $('#idle-countdown'),
  btnIdleStay: $('#btn-idle-stay'),
};

const prefersReduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const session = {
  unlockedAll: false,
  reduceMotion: prefersReduced,
  results: [null, null, null],
  states: [null, null, null],
  activeCaseIdx: 0,
  activeSuspectId: null,
  reactedSuspects: new Set(),
  pickedCoping: [],
  screen: 'title',
  idleSeconds: 0,
  idleWarn: false,
  idleLeft: 10,
};

let lastWrongSampleId = null;

let sceneMgr = null;
try {
  sceneMgr = new SceneManager(el.canvas, {
    onTargetHit: handleTkpHit,
    onMiss: handleTkpMiss,
    onQualityChange: () => syncSettingsButtons(),
  });
  sceneMgr.setReduceMotion(session.reduceMotion);
  sceneMgr.loadCase(0, BUILDERS[0], { skipFlyIn: true });
  sceneMgr.setInteractive(false);
} catch {
  el.webglError?.classList.remove('hidden');
}

window.__GAME__ = window.__GAME__ || {};
Object.assign(window.__GAME__, {
  getState: () => ({
    screen: session.screen,
    activeCaseIdx: session.activeCaseIdx,
    caseState: session.states[session.activeCaseIdx],
    results: session.results,
  }),
});

function curState() {
  return session.states[session.activeCaseIdx];
}

function curCase() {
  return CASES[session.activeCaseIdx];
}

function totalScore() {
  return session.results.reduce((s, r) => s + (r ? r.score : 0), 0);
}

function totalStars() {
  return session.results.reduce((s, r) => s + (r ? r.stars : 0), 0);
}

function loadLeaderboard() {
  try {
    const raw = localStorage.getItem(LB_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLeaderboardEntry(initials, score, stars) {
  const clean = (initials || 'DET').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'DET';
  const rows = loadLeaderboard();
  rows.push({ name: clean, score, stars, ts: Date.now() });
  rows.sort((a, b) => b.score - a.score || b.stars - a.stars);
  const top = rows.slice(0, 8);
  try {
    localStorage.setItem(LB_KEY, JSON.stringify(top));
  } catch {
    // ignore storage restriction
  }
  return top;
}

function syncSettingsButtons() {
  const mLabel = `Suara: ${audio.isMuted() ? 'Mati' : 'On'}`;
  const qMap = { high: 'Tinggi', med: 'Sedang', low: 'Rendah' };
  const qLabel = `Grafik: ${qMap[sceneMgr?.quality || 'high']}`;
  const rmLabel = `Kurangi Gerakan: ${session.reduceMotion ? 'Aktif' : 'Mati'}`;

  el.btnMute.textContent = mLabel;
  el.btnTitleMute.textContent = mLabel;
  el.btnQuality.textContent = qLabel;
  el.btnTitleQuality.textContent = qLabel;
  el.btnMotion.textContent = rmLabel;
  el.btnTitleMotion.textContent = rmLabel;
}

function closePopovers() {
  el.hudMenuPop.classList.add('hidden');
  el.titleGearPop.classList.add('hidden');
  el.titleLbPop.classList.add('hidden');
  el.drawerNotes.classList.add('hidden');
  el.btnHudGear.setAttribute('aria-expanded', 'false');
  el.btnTitleGear.setAttribute('aria-expanded', 'false');
  el.btnTitleLb.setAttribute('aria-expanded', 'false');
  el.btnNotes.setAttribute('aria-expanded', 'false');
}

function hideAllStages() {
  el.screenTitle.classList.add('hidden');
  el.screenIntro.classList.add('hidden');
  el.stageTkp.classList.add('hidden');
  el.stageLab.classList.add('hidden');
  el.stageInterro.classList.add('hidden');
  el.stageCork.classList.add('hidden');
  el.stageReveal.classList.add('hidden');
  el.stageSolved.classList.add('hidden');
  el.screenFinal.classList.add('hidden');
  closePopovers();
}

function showScreen(name) {
  session.screen = name;
  hideAllStages();
  const inCase = ['tkp', 'lab', 'interro', 'corkboard', 'reveal', 'solved'].includes(name);
  el.hud.classList.toggle('hidden', !inCase);
  const animate3d = ['title', 'tkp'].includes(name);
  sceneMgr?.setInteractive(name === 'tkp');
  if (!animate3d) sceneMgr?.renderOnce();
  sceneMgr?.setPaused(!animate3d);

  if (name === 'title') {
    el.screenTitle.classList.remove('hidden');
    if (sceneMgr && (sceneMgr.caseIdx !== 0 || session.states[0])) {
      sceneMgr.loadCase(0, BUILDERS[0], { skipFlyIn: true });
    }
    renderTitle();
  } else if (name === 'intro') {
    el.screenIntro.classList.remove('hidden');
    renderIntro();
  } else if (name === 'tkp') {
    el.stageTkp.classList.remove('hidden');
    renderTkp();
  } else if (name === 'lab') {
    el.stageLab.classList.remove('hidden');
    renderLab();
  } else if (name === 'interro') {
    el.stageInterro.classList.remove('hidden');
    renderInterro();
  } else if (name === 'corkboard') {
    el.stageCork.classList.remove('hidden');
    renderCorkboard();
  } else if (name === 'reveal') {
    el.stageReveal.classList.remove('hidden');
    renderReveal();
  } else if (name === 'solved') {
    el.stageSolved.classList.remove('hidden');
    renderSolved();
  } else if (name === 'final') {
    el.screenFinal.classList.remove('hidden');
    renderFinal();
  }

  if (inCase) updateHud();
}

function updateHud() {
  const c = curCase();
  const st = curState();
  const bd = breakdown(st);
  el.hudBadge.textContent = `BERKAS 0${c.no}`;
  el.hudTitle.textContent = c.title;
  el.hudScore.textContent = `${bd.total} / 150`;
  el.notesCount.textContent = String(st.notes.length);

  const tkpDone = tkpComplete(st);
  const labDone = st.labDone;
  const intDone = interroComplete(st);
  const unlocked = accuseUnlocked(st);

  el.stepper.querySelectorAll('.step-btn').forEach((btn) => {
    const s = btn.dataset.step;
    btn.classList.toggle('active', session.screen === s || (session.screen === 'reveal' && s === 'corkboard'));
    if (s === 'tkp') {
      btn.disabled = false;
      btn.classList.toggle('done', tkpDone);
    } else if (s === 'lab') {
      btn.disabled = !tkpDone;
      btn.classList.toggle('done', labDone);
    } else if (s === 'interro') {
      btn.disabled = !labDone;
      btn.classList.toggle('done', intDone);
    } else if (s === 'corkboard') {
      btn.disabled = !unlocked;
      btn.classList.toggle('done', st.suspectDone && st.copingDone);
    }
  });
}

function isCaseUnlocked(idx) {
  return idx === 0 || session.unlockedAll || Boolean(session.results[idx - 1]);
}

function renderTitle() {
  el.titleScore.textContent = `${totalScore()} / 450`;
  el.titleStars.textContent = `${totalStars()} / 9`;
  el.btnTitleFinal.classList.toggle('hidden', !session.results.every(Boolean));

  el.caseGrid.innerHTML = CASES.map((c, idx) => {
    const res = session.results[idx];
    const unlocked = isCaseUnlocked(idx);
    const statusText = res ? `${res.score}/150 ★${res.stars}` : unlocked ? 'Buka Berkas' : 'Terkunci';
    return `<button class="case-dossier-btn ${res ? 'solved' : ''}" data-start-case="${idx}" ${unlocked ? '' : 'disabled'}>
      <div>
        <div class="case-dossier-tag">BERKAS #0${c.no}${c.tutorial ? ' · TUTORIAL' : ''} · ${c.time}</div>
        <strong>${c.title}</strong>
        <div style="font-size:0.82rem; color:#5c4e41">${c.place}</div>
      </div>
      <span class="case-dossier-status">${statusText}</span>
    </button>`;
  }).join('');

  el.caseGrid.querySelectorAll('[data-start-case]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playClick();
      startCase(Number(btn.dataset.startCase));
    });
  });

  const lb = loadLeaderboard();
  el.lbList.innerHTML = lb.length
    ? lb
        .map(
          (row, i) => `<li class="lb-item">
          <span>#${i + 1} ${row.name}</span>
          <span>${row.score}/450 · ${row.stars}★</span>
        </li>`
        )
        .join('')
    : '<li class="lb-empty">Belum ada skor tersimpan hari ini. Selesaikan 3 kasus untuk mencatat inisialmu.</li>';
}

function startCase(idx) {
  session.activeCaseIdx = idx;
  session.states[idx] = newCaseState(idx);
  session.activeSuspectId = CASES[idx].suspects[0].id;
  session.reactedSuspects = new Set();
  session.pickedCoping = [];
  lastWrongSampleId = null;
  if (CASES[idx].lab.tutorialLens) {
    session.states[idx].lensesUsed.push(CASES[idx].lab.tutorialLens);
  }
  sceneMgr?.loadCase(idx, BUILDERS[idx], { skipFlyIn: true });
  showScreen('intro');
}

function renderIntro() {
  const c = curCase();
  el.introMeta.textContent = `Berkas #0${c.no} · ${c.place} · ${c.time}`;
  el.introTitle.textContent = c.title;
  el.introIg.innerHTML = `
    <div class="ig-header">
      <span class="ig-handle">${c.account.handle}</span>
      <span class="ig-time">${c.account.posted}</span>
    </div>
    ${renderPostPhoto(c.id)}
    <p class="ig-caption">${c.account.caption}</p>
    <p class="ig-second">${c.account.second}</p>
  `;
  const clientId = c.client.name.toLowerCase();
  el.introClient.innerHTML = `
    <div class="client-avatar">${getPortraitSvg(clientId, 'neutral')}</div>
    <div>
      <strong>${c.client.name}</strong> <span style="color:#5c4e41">(${c.client.role})</span>
      <p style="margin:4px 0 0; font-size:0.9rem;">"${c.request}"</p>
    </div>
  `;
  el.introNote.textContent = `Catatan awal: ${c.startNote}`;
}

function renderTkp() {
  const c = curCase();
  const st = curState();
  const done = tkpComplete(st);

  el.tkpBanner.classList.toggle('hidden', !(c.tutorial && st.found.length === 0));
  el.tkpProg.textContent = `${st.found.length} / ${c.items.length}`;
  el.tkpCombo.classList.toggle('hidden', st.combo < 2);
  if (st.combo >= 2) el.tkpCombo.textContent = `Combo x${st.combo}`;

  el.tkpList.innerHTML = c.items
    .map((it) => {
      const found = st.found.includes(it.id);
      return `<li class="check-item ${found ? 'found' : ''}" data-item-id="${it.id}">
        <span class="check-dot"></span>
        <span>${it.name}</span>
      </li>`;
    })
    .join('');

  const cost = nextHintCost(st);
  el.btnHint.textContent = cost === 0 ? 'Petunjuk (Gratis)' : `Petunjuk (-${cost} pts)`;
  el.btnHint.disabled = done;
  el.btnHint.classList.toggle('hidden', done);
  el.btnToLab.classList.toggle('hidden', !done);
}

function spawnFloat(x, y, text) {
  const d = document.createElement('div');
  d.className = 'fx-float';
  d.style.left = `${x}px`;
  d.style.top = `${y}px`;
  d.textContent = text;
  el.fx.appendChild(d);
  setTimeout(() => d.remove(), 950);
}

function spawnRipple(x, y) {
  const d = document.createElement('div');
  d.className = 'fx-ripple';
  d.style.left = `${x}px`;
  d.style.top = `${y}px`;
  el.fx.appendChild(d);
  setTimeout(() => d.remove(), 500);
}

function spawnHintRing(x, y) {
  const d = document.createElement('div');
  d.className = 'fx-hint-ring';
  d.style.left = `${x}px`;
  d.style.top = `${y}px`;
  el.fx.appendChild(d);
  setTimeout(() => d.remove(), 2800);
}

function spawnConfetti() {
  if (session.reduceMotion) return;
  const cols = ['#d89b3c', '#3c8c5e', '#e8af52', '#b43a32', '#f2e7cf'];
  for (let i = 0; i < 30; i++) {
    const bit = document.createElement('div');
    bit.className = 'confetti-bit';
    bit.style.left = `${30 + Math.random() * 40}%`;
    bit.style.top = `${15 + Math.random() * 20}%`;
    bit.style.background = cols[i % cols.length];
    bit.style.setProperty('--dx', `${(Math.random() - 0.5) * 420}px`);
    bit.style.setProperty('--dy', `${220 + Math.random() * 320}px`);
    el.fx.appendChild(bit);
    setTimeout(() => bit.remove(), 1400);
  }
}

function handleTkpHit(id, sx, sy) {
  const st = curState();
  if (!st || session.screen !== 'tkp') return;
  const res = registerFind(st, id, sceneMgr.elapsed);
  if (!res) return;
  sceneMgr.markFound(id);
  audio.playFound(res.combo);
  const label = res.combo >= 2 ? `+${res.points} (Combo x${res.combo})` : `+${res.points}`;
  spawnFloat(sx, sy, label);

  if (tkpComplete(st)) {
    const keyItem = curCase().items.find((i) => i.key);
    if (keyItem) {
      st.notes.push(`Bukti kunci TKP ditemukan: ${keyItem.name}.`);
    }
    audio.playSuccess();
  }
  renderTkp();
  updateHud();
}

function handleTkpMiss(cx, cy) {
  const st = curState();
  if (!st || session.screen !== 'tkp' || tkpComplete(st)) return;
  const pen = registerMiss(st);
  audio.playMiss();
  spawnRipple(cx, cy);
  if (pen > 0) spawnFloat(cx, cy, `-${pen}`);
  renderTkp();
  updateHud();
}

function renderLab() {
  const c = curCase();
  const st = curState();
  const lab = c.lab;

  el.labTitle.textContent = `Analisis Bukti: ${lab.evidence}`;
  el.labIntro.textContent = lab.intro;
  el.labStamp.classList.toggle('hidden', !st.labDone);
  el.btnToInterro.classList.toggle('hidden', !st.labDone);

  el.labEvVis.innerHTML = renderLabVisual(c.id, lab.values, st.lensesUsed);
  el.labEvName.textContent = lab.evidence;

  el.labEvTraits.innerHTML = lab.traits
    .map((tr) => {
      const on = st.lensesUsed.includes(tr.id);
      return `<span class="trait-chip ${on ? 'match' : ''}">${tr.label}: ${on ? lab.values[tr.id] : 'Periksa dengan lensa'}</span>`;
    })
    .join('');

  el.labLenses.innerHTML = lab.traits
    .map((tr) => {
      const on = st.lensesUsed.includes(tr.id);
      return `<button class="btn btn-mat lens-btn ${on ? 'active' : ''}" data-lens="${tr.id}">
        Lensa ${tr.label}
      </button>`;
    })
    .join('');

  el.labLenses.querySelectorAll('[data-lens]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.lens;
      if (!st.lensesUsed.includes(id)) st.lensesUsed.push(id);
      audio.playLens();
      renderLab();
    });
  });

  el.labSamples.innerHTML = lab.samples
    .map((smp) => {
      const isCorrect = st.labDone && smp.id === lab.correct;
      const isWrong = lastWrongSampleId === smp.id;
      const traitBadges = lab.traits
        .map((tr) => {
          const on = st.lensesUsed.includes(tr.id);
          if (!on) return `<span class="trait-chip">${tr.label}: ?</span>`;
          const match = smp.values[tr.id] === lab.values[tr.id];
          return `<span class="trait-chip ${match ? 'match' : 'diff'}">${tr.label}: ${smp.values[tr.id]}</span>`;
        })
        .join('');

      return `<button class="sample-card ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}" data-sample="${smp.id}" ${st.labDone ? 'disabled' : ''}>
        <span class="polaroid-cap">Sampel ${smp.id}</span>
        ${renderLabVisual(c.id, smp.values, st.lensesUsed)}
        <strong>${smp.source}</strong>
        <div class="trait-list">${traitBadges}</div>
      </button>`;
    })
    .join('');

  el.labSamples.querySelectorAll('[data-sample]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sid = btn.dataset.sample;
      const ok = labGuess(st, sid);
      if (ok) {
        lastWrongSampleId = null;
        st.notes.push(lab.result);
        audio.playStamp();
        audio.playSuccess();
        el.labFeedback.className = 'feedback-line ok';
        el.labFeedback.style.color = '#8ce3ae';
        el.labFeedback.textContent = lab.result;
      } else {
        lastWrongSampleId = sid;
        audio.playMiss();
        el.labFeedback.className = 'feedback-line';
        el.labFeedback.style.color = '#f4978e';
        el.labFeedback.textContent = `Sampel ${sid} belum cocok di semua ciri. Aktifkan semua lensa untuk membandingkan.`;
        btn.classList.add('shake-ui');
      }
      renderLab();
      updateHud();
    });
  });

  if (st.labDone) {
    el.labFeedback.className = 'feedback-line ok';
    el.labFeedback.style.color = '#8ce3ae';
    el.labFeedback.textContent = lab.result;
  } else if (!lastWrongSampleId) {
    el.labFeedback.textContent = '';
  }
}

function renderInterro() {
  const c = curCase();
  const st = curState();
  if (!session.activeSuspectId) session.activeSuspectId = c.suspects[0].id;
  const sus = c.suspects.find((s) => s.id === session.activeSuspectId) || c.suspects[0];
  const askedList = st.asked[sus.id];
  const allDone = interroComplete(st);

  el.btnToCork.classList.toggle('hidden', !allDone);

  el.suspectTabs.innerHTML = c.suspects
    .map((s) => {
      const count = st.asked[s.id].length;
      const active = s.id === sus.id;
      const done = suspectComplete(st, s.id);
      return `<button class="suspect-tab ${active ? 'active' : ''} ${done ? 'done' : ''}" data-suspect="${s.id}">
        <div class="tab-avatar">${getPortraitSvg(s.id, 'neutral')}</div>
        <div>
          <strong>${s.name}</strong>
          <div style="font-size:0.78rem; color:#5c4e41">${s.role}</div>
        </div>
        <span class="tab-prog">${count}/3</span>
      </button>`;
    })
    .join('');

  el.suspectTabs.querySelectorAll('[data-suspect]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playClick();
      session.activeSuspectId = btn.dataset.suspect;
      el.interroDialogue.textContent = `Pilih pertanyaan untuk ${c.suspects.find((x) => x.id === session.activeSuspectId).name}.`;
      renderInterro();
    });
  });

  const pose = session.reactedSuspects.has(sus.id) ? 'react' : 'neutral';
  el.interroPortrait.innerHTML = getPortraitSvg(sus.id, pose, { transparentBg: true });
  el.interroName.textContent = sus.name;
  el.interroRole.textContent = sus.role;

  el.interroQuestions.innerHTML = sus.qa
    .map((item, idx) => {
      const asked = askedList.includes(idx);
      return `<button class="btn q-btn ${asked ? 'asked' : ''}" data-qidx="${idx}">
        ${asked ? '[Sudah ditanya] ' : ''}${item.q}
      </button>`;
    })
    .join('');

  el.interroQuestions.querySelectorAll('[data-qidx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const qi = Number(btn.dataset.qidx);
      ask(st, sus.id, qi);
      if (qi === 2) {
        session.reactedSuspects.add(sus.id);
        audio.playStamp();
      } else {
        audio.playClick();
      }
      el.interroDialogue.innerHTML = `"${sus.qa[qi].a}"`;
      if (interroComplete(st)) audio.playSuccess();
      renderInterro();
      updateHud();
    });
  });

  el.interroNotes.innerHTML = st.notes.map((n) => `<li>${n}</li>`).join('');
}

function renderCorkboard() {
  const c = curCase();
  const keyItem = c.items.find((i) => i.key) || c.items[0];
  const susCards = c.suspects
    .map((s) => {
      const alibi = s.qa[0].note;
      const coping = s.qa[1].note;
      return `<div class="pin-card">
        <div class="pin-card-head">
          <div class="pin-avatar">${getPortraitSvg(s.id, 'react')}</div>
          <div>
            <h4>${s.name}</h4>
            <p style="color:#5c4e41; font-size:0.78rem">${s.role}</p>
          </div>
        </div>
        <p>${alibi}</p>
        <p style="margin-top:4px; color:#2b593c">${coping}</p>
      </div>`;
    })
    .join('');

  el.corkBoard.innerHTML = `
    <svg class="cork-svg" viewBox="0 0 900 320" preserveAspectRatio="none">
      <path d="M160 88 Q305 110 450 88 Q595 66 740 88 M160 88 Q170 160 160 232 M450 88 Q435 160 450 232 M450 88 Q595 160 740 232" fill="none" stroke="#9e2622" stroke-width="3.2" stroke-dasharray="8 5" opacity="0.78"/>
    </svg>
    <div class="pin-card">
      <h4>Bukti Kunci TKP</h4>
      <p>${keyItem.name}</p>
      <p style="margin-top:4px">${c.startNote}</p>
    </div>
    <div class="pin-card">
      <h4>Hasil Lab Forensik</h4>
      <p>${c.lab.result}</p>
    </div>
    <div class="pin-card">
      <h4>Konteks Akun</h4>
      <p>${c.account.handle}: "${c.account.caption}"</p>
    </div>
    ${susCards}
  `;
}

function renderReveal() {
  const c = curCase();
  const st = curState();

  if (!st.suspectDone) {
    el.revealHeading.textContent = 'Langkah 1 dari 2: Siapa pemilik akun kedua ini?';
    el.revealStep1.classList.remove('hidden');
    el.revealStep2.classList.add('hidden');
    el.revealStep1.innerHTML = `<div class="reveal-suspects">
      ${c.suspects
        .map(
          (s) => `<button class="reveal-card-btn" data-accuse="${s.id}">
          <div class="portrait-frame">${getPortraitSvg(s.id, 'neutral')}</div>
          <strong>${s.name}</strong>
          <span style="font-size:0.82rem; color:#5c4e41">${s.role}</span>
          <span style="font-size:0.84rem; color:#2b593c">${s.qa[1].note}</span>
        </button>`
        )
        .join('')}
    </div>`;

    el.revealStep1.querySelectorAll('[data-accuse]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.accuse;
        const ok = accuseSuspect(st, sid);
        if (ok) {
          audio.playStamp();
          el.revealFeedback.className = 'feedback-line ok';
          el.revealFeedback.textContent = `Benar! ${c.suspects.find((s) => s.id === sid).name} adalah pemilik ${c.account.handle}. Sekarang pilih 2 strategi coping yang ia gunakan.`;
          renderReveal();
        } else {
          audio.playMiss();
          el.revealFeedback.className = 'feedback-line';
          el.revealFeedback.textContent = c.wrongSuspect[sid] || 'Cek lagi catatan bukti dan alibi.';
          btn.classList.add('shake-ui');
        }
        updateHud();
      });
    });
  } else {
    el.revealHeading.textContent = 'Langkah 2 dari 2: Pilih 2 strategi coping yang membantunya';
    el.revealStep1.classList.add('hidden');
    el.revealStep2.classList.remove('hidden');

    el.revealStep2.innerHTML = `
      <div class="coping-grid">
        ${c.coping.options
          .map((key) => {
            const picked = session.pickedCoping.includes(key);
            return `<button class="btn coping-btn ${picked ? 'picked' : ''}" data-coping="${key}">
              ${picked ? '[Dipilih] ' : ''}${COPING[key]}
            </button>`;
          })
          .join('')}
      </div>
      <div class="panel-footer">
        <button id="btn-confirm-coping" class="btn btn-brass" ${session.pickedCoping.length === 2 ? '' : 'disabled'}>Konfirmasi Jawaban</button>
      </div>
    `;

    el.revealStep2.querySelectorAll('[data-coping]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        const k = btn.dataset.coping;
        const idx = session.pickedCoping.indexOf(k);
        if (idx !== -1) session.pickedCoping.splice(idx, 1);
        else if (session.pickedCoping.length < 2) session.pickedCoping.push(k);
        renderReveal();
      });
    });

    $('#btn-confirm-coping')?.addEventListener('click', () => {
      const ok = accuseCoping(st, session.pickedCoping);
      if (ok) {
        const bd = breakdown(st);
        session.results[session.activeCaseIdx] = {
          score: bd.total,
          stars: starsFor(bd.total),
          breakdown: bd,
        };
        audio.playStamp();
        audio.playSuccess();
        spawnConfetti();
        showScreen('solved');
      } else {
        audio.playMiss();
        el.revealFeedback.className = 'feedback-line';
        el.revealFeedback.textContent = c.wrongCoping;
        el.revealStep2.classList.add('shake-ui');
        updateHud();
      }
    });
  }
}

function renderSolved() {
  const c = curCase();
  const st = curState();
  const bd = breakdown(st);
  const stars = starsFor(bd.total);
  const culprit = c.suspects.find((s) => s.id === c.culprit);

  el.solvedTitle.textContent = `Kasus ${c.no} Terungkap: ${c.account.handle} milik ${culprit.name}`;
  el.solvedStars.innerHTML = Array.from({ length: 3 }, (_, i) => {
    const lit = i < stars;
    return `<span class="star-pop" style="animation-delay:${i * 120}ms">${lit ? '★' : '☆'}</span>`;
  }).join('');

  el.solvedBreakdown.innerHTML = `
    <span class="bd-pill">TKP: ${bd.tkp}/60</span>
    <span class="bd-pill">Lab: ${bd.lab}/30</span>
    <span class="bd-pill">Interogasi: ${bd.interro}/30</span>
    <span class="bd-pill">Ungkap: ${bd.accuse}/30</span>
    <span class="bd-pill" style="border-color:var(--crimson); color:var(--crimson)"><strong>Total: ${bd.total}/150</strong></span>
  `;

  el.solvedDialogue.innerHTML = c.reveal
    .map((line) => {
      const speaker = line.who === 'client' ? `${c.client.name} (${c.client.role})` : culprit.name;
      return `<div class="rev-line"><strong>${speaker}:</strong>${line.text}</div>`;
    })
    .join('');

  el.solvedResearch.innerHTML = `
    <div class="dossier-tag" style="color:#2f734c">Kartu Temuan Riset MSPD Kelompok 6 SI-C</div>
    <h3>${c.card.title}</h3>
    <p>${c.card.body}${c.card.stat ? ` <strong>(${c.card.stat})</strong>` : ''}</p>
    <p class="research-tip">${c.card.tip}</p>
  `;

  el.btnSolvedNext.textContent = session.activeCaseIdx < CASES.length - 1 ? 'Lanjut ke Kasus Berikutnya' : 'Lihat Rekap Akhir';
}

function renderFinal() {
  el.finalScore.textContent = `${totalScore()} / 450`;
  el.finalStars.textContent = `${totalStars()} / 9`;
  el.finalCases.innerHTML = CASES.map((c, idx) => {
    const r = session.results[idx];
    return `<div class="final-case-chip">
      <strong>Kasus ${c.no}: ${c.title}</strong>
      <div style="color:#5c4e41; margin-top:3px">${r ? `${r.score}/150 · ${'★'.repeat(r.stars)}` : 'Belum selesai'}</div>
    </div>`;
  }).join('');
  el.finalCopingTags.innerHTML = Object.values(COPING)
    .map((label) => `<span class="coping-tag">${label}</span>`)
    .join('');
  el.finalClosing.innerHTML = `
    <h3>${CLOSING.title}</h3>
    <p>${CLOSING.body}</p>
    <p style="margin:0; font-size:0.84rem; color:#5c4e41">${CLOSING.credit}</p>
  `;
  el.lbSavedMsg.textContent = '';
}

// --- Global Wiring ---
el.stepper.querySelectorAll('.step-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (btn.disabled) return;
    audio.playClick();
    showScreen(btn.dataset.step);
  });
});

el.btnIntroBack.addEventListener('click', () => {
  audio.playClick();
  showScreen('title');
});
el.btnStartTkp.addEventListener('click', () => {
  audio.playClick();
  sceneMgr?.replayFlyIn();
  showScreen('tkp');
});

el.btnHint.addEventListener('click', () => {
  const st = curState();
  const c = curCase();
  if (!st || tkpComplete(st)) return;
  const nextItem = c.items.find((it) => !st.found.includes(it.id));
  if (!nextItem) return;
  const cost = useHint(st);
  audio.playHint();
  const pt = sceneMgr.showHint(nextItem.id);
  if (pt && pt.visible) {
    spawnHintRing(pt.x, pt.y);
    if (cost > 0) spawnFloat(pt.x, pt.y - 26, `-${cost}`);
  }
  renderTkp();
  updateHud();
});

el.btnToLab.addEventListener('click', () => {
  audio.playClick();
  showScreen('lab');
});
el.btnToInterro.addEventListener('click', () => {
  audio.playClick();
  showScreen('interro');
});
el.btnToCork.addEventListener('click', () => {
  audio.playClick();
  showScreen('corkboard');
});
el.btnToReveal.addEventListener('click', () => {
  audio.playClick();
  showScreen('reveal');
});
el.btnSolvedMenu.addEventListener('click', () => {
  audio.playClick();
  showScreen('title');
});
el.btnSolvedNext.addEventListener('click', () => {
  audio.playClick();
  if (session.activeCaseIdx < CASES.length - 1) {
    startCase(session.activeCaseIdx + 1);
  } else {
    showScreen('final');
  }
});

// Popover toggles (single gear/menu + notes + leaderboard)
el.btnHudGear.addEventListener('click', (e) => {
  e.stopPropagation();
  const open = el.hudMenuPop.classList.contains('hidden');
  closePopovers();
  if (open) {
    el.hudMenuPop.classList.remove('hidden');
    el.btnHudGear.setAttribute('aria-expanded', 'true');
  }
});
el.btnTitleGear.addEventListener('click', (e) => {
  e.stopPropagation();
  const open = el.titleGearPop.classList.contains('hidden');
  closePopovers();
  if (open) {
    el.titleGearPop.classList.remove('hidden');
    el.btnTitleGear.setAttribute('aria-expanded', 'true');
  }
});
el.btnTitleLb.addEventListener('click', (e) => {
  e.stopPropagation();
  const open = el.titleLbPop.classList.contains('hidden');
  closePopovers();
  if (open) {
    el.titleLbPop.classList.remove('hidden');
    el.btnTitleLb.setAttribute('aria-expanded', 'true');
  }
});
el.btnCloseLb.addEventListener('click', () => closePopovers());

el.btnNotes.addEventListener('click', (e) => {
  e.stopPropagation();
  audio.playClick();
  const st = curState();
  el.drawerNotesList.innerHTML = st.notes.map((n) => `<li>${n}</li>`).join('');
  const open = el.drawerNotes.classList.contains('hidden');
  closePopovers();
  if (open) {
    el.drawerNotes.classList.remove('hidden');
    el.btnNotes.setAttribute('aria-expanded', 'true');
  }
});
el.btnCloseNotes.addEventListener('click', () => {
  audio.playClick();
  closePopovers();
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.popover-menu') && !e.target.closest('.lb-popover') && !e.target.closest('#drawer-notes')) {
    closePopovers();
  }
});

function handleToggleMute() {
  audio.toggleMute();
  syncSettingsButtons();
}
function handleCycleQuality() {
  const order = ['high', 'med', 'low'];
  const next = order[(order.indexOf(sceneMgr.quality) + 1) % order.length];
  sceneMgr.setQuality(next, true);
  syncSettingsButtons();
}
function handleToggleMotion() {
  session.reduceMotion = !session.reduceMotion;
  sceneMgr.setReduceMotion(session.reduceMotion);
  syncSettingsButtons();
}

el.btnMute.addEventListener('click', handleToggleMute);
el.btnTitleMute.addEventListener('click', handleToggleMute);
el.btnQuality.addEventListener('click', handleCycleQuality);
el.btnTitleQuality.addEventListener('click', handleCycleQuality);
el.btnMotion.addEventListener('click', handleToggleMotion);
el.btnTitleMotion.addEventListener('click', handleToggleMotion);

el.btnMenu.addEventListener('click', () => {
  audio.playClick();
  showScreen('title');
});
el.btnTitleFinal.addEventListener('click', () => {
  audio.playClick();
  showScreen('final');
});

el.lbForm.addEventListener('submit', (e) => {
  e.preventDefault();
  audio.playStamp();
  saveLeaderboardEntry(el.lbInitials.value, totalScore(), totalStars());
  el.lbSavedMsg.textContent = 'Tersimpan ke papan skor expo!';
});

function fullReset() {
  session.results = [null, null, null];
  session.states = [null, null, null];
  session.idleSeconds = 0;
  session.idleWarn = false;
  el.idleModal.classList.add('hidden');
  showScreen('title');
}

el.btnFinalReset.addEventListener('click', () => {
  audio.playClick();
  fullReset();
});
el.btnFinalMenu.addEventListener('click', () => {
  audio.playClick();
  showScreen('title');
});

function bumpIdle() {
  session.idleSeconds = 0;
  if (session.idleWarn) {
    session.idleWarn = false;
    el.idleModal.classList.add('hidden');
  }
}
['pointerdown', 'pointermove', 'keydown'].forEach((ev) => window.addEventListener(ev, bumpIdle, { passive: true }));
el.btnIdleStay.addEventListener('click', bumpIdle);

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const anyPop = !el.hudMenuPop.classList.contains('hidden')
      || !el.titleGearPop.classList.contains('hidden')
      || !el.titleLbPop.classList.contains('hidden')
      || !el.drawerNotes.classList.contains('hidden');
    closePopovers();
    if (!anyPop && session.screen === 'intro') {
      showScreen('title');
    } else if (session.idleWarn) {
      bumpIdle();
    }
  } else if (e.shiftKey && e.key.toUpperCase() === 'R') {
    e.preventDefault();
    fullReset();
  } else if (e.shiftKey && e.key.toUpperCase() === 'U') {
    e.preventDefault();
    session.unlockedAll = true;
    if (session.screen === 'title') renderTitle();
  }
});

setInterval(() => {
  if (session.screen === 'title' || document.hidden) return;
  if (!session.idleWarn) {
    session.idleSeconds += 1;
    if (session.idleSeconds >= 60) {
      session.idleWarn = true;
      session.idleLeft = 10;
      el.idleCountdown.textContent = '10';
      el.idleModal.classList.remove('hidden');
    }
  } else {
    session.idleLeft -= 1;
    el.idleCountdown.textContent = String(Math.max(0, session.idleLeft));
    if (session.idleLeft <= 0) {
      fullReset();
    }
  }
}, 1000);

syncSettingsButtons();
showScreen('title');
