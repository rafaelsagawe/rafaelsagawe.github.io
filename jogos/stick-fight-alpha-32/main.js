'use strict';

/* ==========================================================================
   main.js — canvas, escala inteira, entrada, toque, áudio e loop principal
   ========================================================================== */

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
const screenWrap = document.getElementById('screenWrap');
const btnSound = document.getElementById('btnSound');
const btnFull = document.getElementById('btnFull');
const btnTouchPause = document.getElementById('touchPause');

const HOLD_CODES = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
const CONFIRM_CODES = new Set([
  'Enter', 'NumpadEnter', 'Space', 'KeyJ', 'KeyK', 'KeyL', 'KeyU',
  'Digit1', 'Digit2', 'Digit3', 'Digit5', 'Numpad1', 'Numpad2', 'Numpad3', 'Numpad5'
]);
const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyJ', 'KeyK', 'KeyL', 'KeyU',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Digit1', 'Digit2', 'Digit3', 'Digit5', 'Numpad1', 'Numpad2', 'Numpad3', 'Numpad5',
  'Enter', 'NumpadEnter', 'Space', 'Escape', 'Backspace', 'KeyP', 'KeyM'
]);

function isUpCode(c) { return c === 'KeyW' || c === 'ArrowUp'; }
function isDownCode(c) { return c === 'KeyS' || c === 'ArrowDown'; }
function isLeftCode(c) { return c === 'KeyA' || c === 'ArrowLeft'; }
function isRightCode(c) { return c === 'KeyD' || c === 'ArrowRight'; }
function isBackCode(c) { return c === 'Escape' || c === 'Backspace'; }

/* --------------------------------------------------------------------------
   Som e tela cheia
   -------------------------------------------------------------------------- */
function updateSoundUI() {
  if (!btnSound) return;
  btnSound.textContent = audio.enabled ? 'SOM: LIGADO' : 'SOM: DESLIGADO';
  btnSound.setAttribute('aria-pressed', String(audio.enabled));
}

function toggleSound() {
  audio.ensure();
  audio.toggle();
  updateSoundUI();
  if (audio.enabled) audio.sfx('confirm');
}

function updateFullUI() {
  if (!btnFull) return;
  btnFull.textContent = document.fullscreenElement === screenWrap ? 'SAIR DA TELA CHEIA' : 'TELA CHEIA';
}

/* --------------------------------------------------------------------------
   Escala: múltiplos inteiros de 384x240; em telas muito estreitas, ajuste suave
   -------------------------------------------------------------------------- */
function fitCanvas() {
  const isTouch = document.body.classList.contains('touch-mode');
  const fs = document.fullscreenElement === screenWrap;
  const border = 6;
  let availW, availH;
  if (fs) {
    availW = Math.max(240, window.innerWidth - 6);
    availH = Math.max(160, window.innerHeight - 6);
  } else {
    const marquee = document.querySelector('.marquee');
    const legend = document.querySelector('.legend');
    const touchEl = document.getElementById('touchControls');
    const foot = document.querySelector('.foot');
    const headerH = marquee ? marquee.offsetHeight : 44;
    const controlsH = isTouch ? (touchEl ? touchEl.offsetHeight : 160) : (legend ? legend.offsetHeight : 90);
    const footH = foot ? foot.offsetHeight : 16;
    availW = Math.min(window.innerWidth - 22, 1160) - border;
    availH = window.innerHeight - headerH - controlsH - footH - 58;
    availW = Math.max(260, availW);
    availH = Math.max(150, availH);
  }
  const integer = Math.min(Math.floor(availW / W), Math.floor(availH / H));
  let cw, ch;
  if (integer >= 1 && integer <= 4) {
    cw = W * integer;
    ch = H * integer;
    canvas.dataset.scale = String(integer);
  } else {
    cw = Math.max(240, Math.round(availW));
    ch = Math.round(cw * H / W);
    if (ch > availH) { ch = Math.max(150, Math.round(availH)); cw = Math.round(ch * W / H); }
    canvas.dataset.scale = (cw / W).toFixed(2);
  }
  canvas.style.width = cw + 'px';
  canvas.style.height = ch + 'px';
}

function detectTouch() {
  const q = new URLSearchParams(window.location.search).get('touch');
  if (q === '1') return true;
  if (q === '0') return false;
  const coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const pts = navigator.maxTouchPoints || ('ontouchstart' in window ? 1 : 0);
  return !!(coarse || (pts > 0 && window.innerWidth <= 900));
}

/* --------------------------------------------------------------------------
   Teclado: menu e luta
   -------------------------------------------------------------------------- */
function titleKey(code, rep) {
  if (isUpCode(code)) { if (!rep) { game.titleIndex = (game.titleIndex + 2) % 3; audio.sfx('move'); } return; }
  if (isDownCode(code)) { if (!rep) { game.titleIndex = (game.titleIndex + 1) % 3; audio.sfx('move'); } return; }
  if (CONFIRM_CODES.has(code)) { if (!rep) activateTitle(game.titleIndex); return; }
}

function howtoKey(code, rep) {
  if (rep) return;
  if (CONFIRM_CODES.has(code) || isBackCode(code) || code === 'KeyP') {
    audio.sfx('back');
    goTitle();
  }
}

function selectKey(code, rep) {
  if (isBackCode(code)) { if (!rep) selectBack(); return; }
  if (game.sel.turn === 3) return;
  if (isLeftCode(code)) { if (!rep) selectMove(-1, 0); return; }
  if (isRightCode(code)) { if (!rep) selectMove(1, 0); return; }
  if (isUpCode(code)) { if (!rep) selectMove(0, -1); return; }
  if (isDownCode(code)) { if (!rep) selectMove(0, 1); return; }
  if (CONFIRM_CODES.has(code)) { if (!rep) selectConfirm(); return; }
}

function vsKey(code, rep) {
  if (rep) return;
  if (CONFIRM_CODES.has(code) || isBackCode(code)) {
    audio.sfx('confirm');
    startMatch();
  }
}

function victoryKey(code, rep) {
  if (isBackCode(code)) { if (!rep) { audio.sfx('back'); goTitle(); } return; }
  if (isUpCode(code)) { if (!rep) { game.victoryIndex = (game.victoryIndex + 2) % 3; audio.sfx('move'); } return; }
  if (isDownCode(code)) { if (!rep) { game.victoryIndex = (game.victoryIndex + 1) % 3; audio.sfx('move'); } return; }
  if (CONFIRM_CODES.has(code)) { if (!rep) activateVictory(game.victoryIndex); return; }
}

function fightKey(code, rep) {
  if (code === 'Escape' || code === 'KeyP') { if (!rep) togglePause(); return; }
  if (rep) return;
  if (code === 'Space') { Input.queue[0].up = true; return; }
  const p = KEY_TO_PLAYER[code];
  if (!p) return;
  const q = Input.queue[p.slot];
  q[p.act] = true;
}

function resumeFromPause() {
  game.paused = false;
  game.pauseIndex = 0;
  clearInputState();
  audio.sfx('back');
}

function pauseKey(code, rep) {
  if (code === 'Escape' || code === 'KeyP') { if (!rep) resumeFromPause(); return; }
  if (isUpCode(code)) { if (!rep) pauseMove(-1); return; }
  if (isDownCode(code)) { if (!rep) pauseMove(1); return; }
  if (CONFIRM_CODES.has(code)) { if (!rep) pauseConfirm(); return; }
}

function onKeyDown(e) {
  const code = e.code;
  if (!GAME_KEYS.has(code)) return;
  if (e.preventDefault) e.preventDefault();
  audio.ensure();
  if (code === 'KeyM') {
    if (!e.repeat) toggleSound();
    return;
  }
  const rep = !!e.repeat;
  if (HOLD_CODES.has(code)) Input.held.add(code);
  if (game.paused) { pauseKey(code, rep); return; }
  switch (game.phase) {
    case 'title': titleKey(code, rep); break;
    case 'howto': howtoKey(code, rep); break;
    case 'select': selectKey(code, rep); break;
    case 'vs': vsKey(code, rep); break;
    case 'victory': victoryKey(code, rep); break;
    default: fightKey(code, rep); break;
  }
}

function onKeyUp(e) {
  Input.held.delete(e.code);
}

/* --------------------------------------------------------------------------
   Toque: botões virtuais e pausa
   -------------------------------------------------------------------------- */
function clearVirtualButtons() {
  const list = document.querySelectorAll('.tbtn.is-down');
  for (const b of list) b.classList.remove('is-down');
}

function bindTouchControls() {
  const btns = document.querySelectorAll('.tbtn[data-key]');
  for (const btn of btns) {
    const code = btn.dataset.key;
    const down = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.preventDefault) e.preventDefault();
      audio.ensure();
      btn.classList.add('is-down');
      Input.held.add(code);
      const p = KEY_TO_PLAYER[code];
      if (p) { const q = Input.queue[p.slot]; q[p.act] = true; }
      if (game.paused) pauseKey(code, false);
      else if (game.phase === 'title') titleKey(code, false);
      else if (game.phase === 'howto') howtoKey(code, false);
      else if (game.phase === 'select') selectKey(code, false);
      else if (game.phase === 'vs') vsKey(code, false);
      else if (game.phase === 'victory') victoryKey(code, false);
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
    };
    const up = () => {
      btn.classList.remove('is-down');
      Input.held.delete(code);
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  if (btnTouchPause) {
    btnTouchPause.addEventListener('pointerdown', (e) => {
      if (e.preventDefault) e.preventDefault();
      audio.ensure();
      btnTouchPause.classList.add('is-down');
      if (game.paused) resumeFromPause();
      else if (['intro', 'fight', 'ko'].includes(game.phase)) togglePause();
      else if (game.phase === 'select') selectBack();
      else if (game.phase === 'howto' || game.phase === 'victory') { audio.sfx('back'); goTitle(); }
      else if (game.phase === 'vs') { audio.sfx('confirm'); startMatch(); }
      else audio.sfx('back');
    });
    const upPause = () => btnTouchPause.classList.remove('is-down');
    btnTouchPause.addEventListener('pointerup', upPause);
    btnTouchPause.addEventListener('pointercancel', upPause);
    btnTouchPause.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}

/* --------------------------------------------------------------------------
   Cliques/toques no canvas: áreas registradas por cada tela
   -------------------------------------------------------------------------- */
function onCanvasPointerDown(e) {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (e.preventDefault) e.preventDefault();
  audio.ensure();
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = (e.clientX - rect.left) * W / rect.width;
  const y = (e.clientY - rect.top) * H / rect.height;
  const list = game.uiClickables;
  const pausedNow = !!game.paused;
  for (let i = list.length - 1; i >= 0; i--) {
    const c = list[i];
    if (c.phase !== game.phase) continue;
    if (!!c.paused !== pausedNow) continue;
    if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) {
      c.action();
      return;
    }
  }
}

/* --------------------------------------------------------------------------
   Loop principal com passo fixo de 60 Hz
   -------------------------------------------------------------------------- */
const perf = { fps: 0, frames: 0, steps: 0, lastFps: 0, _t0: performance.now(), _count: 0, _lastStepCount: 0 };
const STEP_MS = 1000 / 60;
const MAX_STEPS = 5;
let lastTime = performance.now();
let accumulator = 0;

function loop(now) {
  window.requestAnimationFrame(loop);
  let dt = now - lastTime;
  lastTime = now;
  if (!(dt >= 0) || dt > 250) dt = STEP_MS;
  accumulator += dt;
  let steps = 0;
  while (accumulator >= STEP_MS - 0.01 && steps < MAX_STEPS) {
    stepGame();
    accumulator -= STEP_MS;
    steps++;
    perf.steps++;
  }
  if (steps === MAX_STEPS) accumulator = 0;
  renderFrame();
  perf.frames++;
  perf._count++;
  const dtp = now - perf._t0;
  if (dtp >= 500) {
    perf.fps = Math.round((perf._count * 1000 / dtp) * 10) / 10;
    perf._count = 0;
    perf._t0 = now;
  }
}

/* --------------------------------------------------------------------------
   Inicialização
   -------------------------------------------------------------------------- */
function init() {
  const touch = detectTouch();
  document.body.classList.toggle('touch-mode', touch);

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => { Input.held.clear(); clearVirtualButtons(); });

  if (btnSound) {
    btnSound.addEventListener('click', () => { toggleSound(); btnSound.blur(); });
  }
  if (btnFull) {
    btnFull.addEventListener('click', () => {
      audio.ensure();
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else if (screenWrap.requestFullscreen) {
        screenWrap.requestFullscreen().catch(() => { audio.sfx('deny'); });
      } else {
        audio.sfx('deny');
      }
      btnFull.blur();
    });
  }
  document.addEventListener('fullscreenchange', () => {
    updateFullUI();
    window.requestAnimationFrame(fitCanvas);
  });

  canvas.addEventListener('pointerdown', onCanvasPointerDown, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  bindTouchControls();

  let resizeQueued = false;
  window.addEventListener('resize', () => {
    if (resizeQueued) return;
    resizeQueued = true;
    window.requestAnimationFrame(() => { resizeQueued = false; fitCanvas(); });
  });
  window.addEventListener('orientationchange', () => window.setTimeout(fitCanvas, 120));

  updateSoundUI();
  updateFullUI();
  fitCanvas();
  window.requestAnimationFrame(fitCanvas);

  // render inicial imediato e início do loop
  renderFrame();
  lastTime = performance.now();
  window.requestAnimationFrame(loop);
}

/* --------------------------------------------------------------------------
   Gancho de testes / depuração (também usado pelo QA visual)
   -------------------------------------------------------------------------- */
window.GAME = {
  W, H, FLOOR, STAGE_L, STAGE_R, ROSTER, STAGES, MOVES, SPECIALS, START_HP, ROUND_TIME,
  get state() { return game; },
  get audio() { return audio; },
  get perf() { return perf; },
  get ctx() { return ctx; },
  step() { stepGame(); },
  render() { renderFrame(); },
  fitCanvas,
  press(code) { onKeyDown({ code, repeat: false, preventDefault() {} }); },
  release(code) { onKeyUp({ code }); },
  tap(code) { onKeyDown({ code, repeat: false, preventDefault() {} }); onKeyUp({ code }); },
  setMeter(slot, v) { if (game.f && game.f[slot]) game.f[slot].meter = clamp(v, 0, MAX_METER); },
  setHP(slot, v) { if (game.f && game.f[slot]) game.f[slot].hp = clamp(v, 0, START_HP); },
  setChar(slot, idx) { if (game.f && game.f[slot]) { game.f[slot].charIndex = idx; game.f[slot].char = ROSTER[idx]; } },
  actions: {
    beginMode, startMatch, goTitle, goVS, goVictory, finishRound, rematch, nextArcadeFight,
    togglePause, pauseConfirm, selectPick, selectConfirm, selectBack, selectMove,
    activateTitle, activateVictory, toggleSound, updateSoundUI
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
