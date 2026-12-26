'use strict';

/* ==========================================================================
   engine.js — estado do jogo, menus, IA, rounds e loop de regras
   ========================================================================== */

const audio = new RetroAudio();

/* Atalho usado pelos módulos de combate para disparar efeitos sonoros. */
function sfx(name) { audio.sfx(name); }

const game = {
  phase: 'title', paused: false, pauseIndex: 0,
  mode: 1, titleIndex: 0, victoryIndex: 0,
  sel: {
    turn: 1, cursor1: 0, cursor2: 1, p1: null, p2: null,
    cpuFinal: 1, cpuTimer: 0, cpuTick: 0, error: 0
  },
  p1Char: 0, p2Char: 1, stageIndex: 0, lastStage: -1,
  round: 1, wins: [0, 0], timerFrames: ROUND_TIME * 60,
  introFrame: 0, koFrame: 0, koWinner: -1, roundWinner: -1, matchWinner: -1,
  finishReason: 'ko', koText: '', koPerfect: false, victoryTime: 0,
  vsTimer: 0, titleTime: 0,
  f: [null, null], projectiles: [], particles: [], impacts: [], ghosts: [],
  superBanner: null, hitstop: 0, shake: 0, flash: 0,
  frame: 0, clock: 0, flowTime: 0, pendingKO: false,
  stats: { hits: [0, 0], maxCombo: [0, 0], damage: [0, 0] },
  arcade: { active: false, stage: 1, total: 5, opponents: [], defeated: 0, finished: false },
  lastP1: 0, lastP2: 1,
  uiClickables: []
};

const Input = {
  held: new Set(),
  queue: [emptyQueue(), emptyQueue()]
};

function emptyQueue() {
  return { up: false, light: false, heavy: false, kick: false, special: false };
}

function resetQueues() {
  Input.queue[0] = emptyQueue();
  Input.queue[1] = emptyQueue();
}

const HUMAN_KEYS = {
  p1: {
    left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'],
    light: ['KeyJ'], heavy: ['KeyK'], kick: ['KeyL'], special: ['KeyU']
  },
  p2: {
    left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'],
    light: ['Digit1', 'Numpad1'], heavy: ['Digit2', 'Numpad2'], kick: ['Digit3', 'Numpad3'], special: ['Digit5', 'Numpad5']
  }
};

const KEY_TO_PLAYER = {};
for (const slot of ['p1', 'p2']) {
  for (const act of Object.keys(HUMAN_KEYS[slot])) {
    for (const code of HUMAN_KEYS[slot][act]) KEY_TO_PLAYER[code] = { slot: slot === 'p1' ? 0 : 1, act };
  }
}

function heldAny(codes) {
  for (const c of codes) if (Input.held.has(c)) return true;
  return false;
}

function buildHumanInput(slot) {
  const m = slot === 0 ? HUMAN_KEYS.p1 : HUMAN_KEYS.p2;
  const q = Input.queue[slot];
  const inp = blankInput();
  inp.left = heldAny(m.left);
  inp.right = heldAny(m.right);
  inp.up = heldAny(m.up);
  inp.down = heldAny(m.down);
  inp.pressedUp = q.up;
  inp.pressedLight = q.light;
  inp.pressedHeavy = q.heavy;
  inp.pressedKick = q.kick;
  inp.pressedSpecial = q.special;
  return inp;
}

function bufferInputsForHitstop(inputs) {
  for (let i = 0; i < 2; i++) {
    const f = game.f[i], inp = inputs[i];
    if (!f || !inp) continue;
    if (inp.pressedLight) f.buffer = { act: 'light', ttl: 9 };
    else if (inp.pressedHeavy) f.buffer = { act: 'heavy', ttl: 9 };
    else if (inp.pressedKick) f.buffer = { act: 'kick', ttl: 9 };
    else if (inp.pressedSpecial) f.buffer = { act: 'special', ttl: 9 };
  }
}

/* --------------------------------------------------------------------------
   IA do Jogador 2
   -------------------------------------------------------------------------- */
function updateAI(f, opp) {
  const inp = blankInput();
  const ai = f.ai;
  if (ai.cooldown > 0) ai.cooldown--;
  if (ai.reaction > 0) ai.reaction--;

  const dx = opp.x - f.x;
  const dist = Math.abs(dx);
  const dirTo = dx >= 0 ? 1 : -1;
  const holdToward = () => { if (dirTo > 0) inp.right = true; else inp.left = true; };
  const holdAway = () => { if (dirTo > 0) inp.left = true; else inp.right = true; };

  // Combos: continua apenas se o golpe anterior realmente conectou.
  if (f.state === 'attack' && f.attack && f.attack.connected && ai.comboStep < ai.comboLen) {
    const remaining = ai.comboLen - ai.comboStep;
    if (remaining === 1) inp.pressedHeavy = true;
    else inp.pressedLight = true;
    ai.comboStep++;
    return inp;
  }
  if (f.state === 'attack') {
    if (ai.cooldown < 6) ai.cooldown = 6;
    return inp;
  }

  // No ar: chuta ao descer perto do adversário.
  if (!f.grounded) {
    if (!f.attack && f.vy > -1.4 && dist < 92) inp.pressedKick = true;
    return inp;
  }

  // Adversário caído ou invulnerável: espera em vez de bater no vazio.
  if (opp.state === 'down' || opp.state === 'ko') {
    ai.mode = 'wait';
    if (dist > 66) holdToward();
    else if (dist < 42) holdAway();
    return inp;
  }
  if (opp.invuln > 0 && opp.state === 'idle') {
    ai.mode = 'wait';
    if (dist > 72) holdToward();
    else if (dist < 48) holdAway();
    else inp.down = true;
    return inp;
  }

  if (ai.mode === 'guard') {
    holdAway();
    if (dist < 36 && Math.random() < 0.3) inp.down = true;
    ai.timer--;
    if (ai.timer <= 0) {
      ai.mode = 'wait';
      ai.cooldown = Math.max(ai.cooldown, 4);
      ai.reaction = Math.max(ai.reaction, 10);
    }
    return inp;
  }
  if (ai.mode === 'approach') {
    holdToward();
    ai.timer--;
    if (ai.timer <= 0) { ai.mode = 'wait'; ai.cooldown = Math.min(ai.cooldown, 2); }
    return inp;
  }
  if (ai.mode === 'retreat') {
    holdAway();
    ai.timer--;
    if (ai.timer <= 0) { ai.mode = 'wait'; ai.cooldown = Math.min(ai.cooldown, 5); }
    return inp;
  }

  if (ai.cooldown > 0) return inp;

  const atWall = dirTo > 0 ? f.x > STAGE_R - 40 : f.x < STAGE_L + 40;
  const pSpecial = f.meter >= MAX_METER;
  const sp = pSpecial ? SPECIALS[f.char.id] : null;

  // Projétil vindo na direção do CPU: pula por cima ou defende.
  let threatProj = null;
  for (const p of game.projectiles) {
    if (p.owner === f.slot || p.dead) continue;
    const rel = (p.x - f.x) * Math.sign(p.vx);
    if (rel > 0 && rel < 135) { threatProj = p; break; }
  }
  if (threatProj && ai.reaction <= 0) {
    ai.reaction = 28;
    ai.cooldown = 20;
    if (dist > 64 && Math.random() < 0.68) {
      inp.pressedUp = true; inp.up = true; holdToward();
      return inp;
    }
    ai.mode = 'guard';
    ai.timer = 24 + ((Math.random() * 8) | 0);
    return inp;
  }

  // Ameaça de golpe corpo a corpo: às vezes bloqueia.
  const oppAtt = opp.attack;
  if (oppAtt && oppAtt.def && !oppAtt.def.projectile && opp.state === 'attack' && dist < 94 && ai.reaction <= 0) {
    ai.reaction = 26;
    const chance = dist < 70 ? 0.56 : 0.26;
    if (Math.random() < chance) {
      ai.mode = 'guard';
      ai.timer = 22 + ((Math.random() * 9) | 0);
      ai.cooldown = 12;
      return inp;
    }
  }

  if (dist < 50) {
    if (pSpecial && Math.random() < 0.52) {
      inp.pressedSpecial = true;
      ai.cooldown = 60 + ((Math.random() * 16) | 0);
      ai.comboLen = 1; ai.comboStep = 0;
      return inp;
    }
    const r = Math.random();
    if (r < 0.34) {
      inp.pressedLight = true;
      ai.cooldown = 16 + ((Math.random() * 8) | 0);
      const cr = Math.random();
      ai.comboLen = cr < 0.32 ? 3 : cr < 0.72 ? 2 : 1;
      ai.comboStep = 0;
      return inp;
    }
    if (r < 0.56) {
      inp.pressedHeavy = true;
      ai.cooldown = 30 + ((Math.random() * 12) | 0);
      ai.comboLen = 1; ai.comboStep = 0;
      return inp;
    }
    if (r < 0.74) {
      inp.pressedKick = true;
      ai.cooldown = 28 + ((Math.random() * 12) | 0);
      ai.comboLen = 1; ai.comboStep = 0;
      return inp;
    }
    if (r < 0.9 && !atWall) {
      ai.mode = 'retreat';
      ai.timer = 12 + ((Math.random() * 10) | 0);
      ai.cooldown = 14;
      return inp;
    }
    ai.mode = 'guard';
    ai.timer = 16 + ((Math.random() * 10) | 0);
    ai.cooldown = 10;
    return inp;
  }

  if (dist < 92) {
    if (pSpecial && sp.move === 'specialPunch' && dist < 86 && Math.random() < 0.5) {
      inp.pressedSpecial = true;
      ai.cooldown = 64 + ((Math.random() * 12) | 0);
      return inp;
    }
    if (pSpecial && sp.projectile && Math.random() < 0.26) {
      inp.pressedSpecial = true;
      ai.cooldown = 56 + ((Math.random() * 12) | 0);
      return inp;
    }
    if (dist < 74 && Math.random() < 0.44) {
      inp.pressedKick = true;
      ai.cooldown = 27 + ((Math.random() * 12) | 0);
      ai.comboLen = 1; ai.comboStep = 0;
      return inp;
    }
    if (Math.random() < 0.62) {
      ai.mode = 'approach';
      ai.timer = 8 + ((Math.random() * 9) | 0);
      ai.cooldown = 0;
      return inp;
    }
    if (Math.random() < 0.26) {
      inp.pressedUp = true; inp.up = true; holdToward();
      ai.cooldown = 32;
      return inp;
    }
    ai.mode = 'guard';
    ai.timer = 12 + ((Math.random() * 10) | 0);
    ai.cooldown = 8;
    return inp;
  }

  // Distância longa
  if (pSpecial && sp.projectile && dist > 100 && Math.random() < 0.62) {
    inp.pressedSpecial = true;
    ai.cooldown = 56 + ((Math.random() * 14) | 0);
    return inp;
  }
  if (dist < 175 && Math.random() < 0.16) {
    inp.pressedUp = true; inp.up = true; holdToward();
    ai.cooldown = 34;
    return inp;
  }
  ai.mode = 'approach';
  ai.timer = 12 + ((Math.random() * 14) | 0);
  ai.cooldown = 0;
  return inp;
}

/* --------------------------------------------------------------------------
   Fluxo de telas e rounds
   -------------------------------------------------------------------------- */
function clearInputState() {
  Input.held.clear();
  resetQueues();
  if (typeof clearVirtualButtons === 'function') clearVirtualButtons();
}

function resetFighterForRound(f) {
  f.x = f.slot === 0 ? 132 : 252;
  f.y = 0; f.vx = 0; f.vy = 0;
  f.facing = f.slot === 0 ? 1 : -1;
  f.hp = START_HP;
  f.totalDamage = 0;
  f.state = 'idle'; f.stateTime = 0; f.walkPhase = 0;
  f.grounded = true; f.airTime = 0;
  f.crouching = false; f.guarding = false; f.guardHeld = false;
  f.blockstun = 0; f.hitstun = 0; f.hitstunMax = 1; f.invuln = 0; f.flash = 0;
  f.attack = null; f.downTimer = 0; f.buffer = null; f.denyFlash = 0;
  f.comboTimer = 0; f.comboHits = 0; f.comboDamage = 0; f.comboPopup = 0;
  f.specialBanner = 0; f.visible = true;
  f.ai = makeAI();
}

function startRound() {
  clearCombatEffects();
  clearInputState();
  for (const f of game.f) resetFighterForRound(f);
  game.phase = 'intro';
  game.introFrame = 0;
  game.timerFrames = ROUND_TIME * 60;
  game.koFrame = 0;
  game.roundWinner = -1;
  game.koWinner = -1;
  game.koPerfect = false;
  game.koText = '';
  game.pendingKO = false;
  game.paused = false;
  audio.sfx('round');
}

function startMatch(custom) {
  if (custom) {
    if (custom.p1 !== undefined) game.p1Char = custom.p1;
    if (custom.p2 !== undefined) game.p2Char = custom.p2;
    if (custom.stage !== undefined) game.stageIndex = custom.stage;
    if (custom.mode !== undefined) {
      game.mode = custom.mode;
      if (custom.mode !== 1) resetArcade(false);
    }
  }
  game.p1Char = clamp(game.p1Char, 0, ROSTER.length - 1);
  game.p2Char = clamp(game.p2Char, 0, ROSTER.length - 1);
  if (game.p2Char === game.p1Char) game.p2Char = (game.p1Char + 1) % ROSTER.length;
  game.f = [
    makeFighter(0, game.p1Char, false),
    makeFighter(1, game.p2Char, game.mode === 1)
  ];
  game.f[1].cpuLevel = (game.mode === 1 && game.arcade.active) ? clamp(game.arcade.stage - 1, 0, 4) : 0;
  game.lastStage = game.stageIndex;
  game.wins = [0, 0];
  game.round = 1;
  game.matchWinner = -1;
  game.koWinner = -1;
  game.stats = { hits: [0, 0], maxCombo: [0, 0], damage: [0, 0] };
  game.paused = false;
  game.victoryTime = 0;
  audio.setTrack('arena' + game.stageIndex);
  startRound();
}

function finishRound(reason) {
  if (game.phase !== 'fight') return;
  const [f1, f2] = game.f;
  let winner = -1;
  if (reason === 'time') {
    if (f1.hp > f2.hp) winner = 0;
    else if (f2.hp > f1.hp) winner = 1;
  } else {
    if (f1.hp > 0 && f2.hp <= 0) winner = 0;
    else if (f2.hp > 0 && f1.hp <= 0) winner = 1;
  }
  game.finishReason = reason;
  game.roundWinner = winner;
  game.koWinner = winner;
  game.koFrame = 0;
  game.koPerfect = winner >= 0 && game.f[winner].hp >= START_HP - 0.01;
  game.phase = 'ko';
  game.projectiles.length = 0;
  game.superBanner = null;
  game.hitstop = 0;
  game.pendingKO = false;
  game.koText = reason === 'time' ? (winner < 0 ? 'EMPATE!' : 'TEMPO!') : (winner < 0 ? 'K.O. DUPLO!' : 'K.O.!!');

  if (winner >= 0) {
    game.wins[winner] += 1;
    if (game.wins[winner] >= WINS_NEEDED) game.matchWinner = winner;
  }

  for (const f of game.f) {
    f.attack = null;
    f.buffer = null;
    if (f.hp <= 0) {
      if (f.state !== 'ko') {
        const dir = f.slot === 0 ? -1 : 1;
        f.state = 'ko';
        f.grounded = false;
        f.airTime = 0;
        f.y = Math.max(f.y, 0.1);
        f.vy = f.vy < 0 ? f.vy - 1.2 : -4.6;
        f.vx = dir * rand(2.8, 4.2);
        f.crouching = false;
        f.guarding = false;
      }
    } else {
      f.state = 'idle';
      f.vx = 0;
      f.hitstun = 0;
      f.crouching = false;
      f.guarding = false;
      f.blockstun = 0;
    }
  }

  if (reason === 'ko' || (reason === 'time' && winner < 0)) {
    audio.sfx('ko');
    game.flash = 0.5;
    game.shake = 6;
  } else {
    audio.sfx('ko');
    game.flash = 0.24;
    game.shake = 2.8;
  }
}

function goVictory() {
  game.phase = 'victory';
  game.victoryIndex = 0;
  game.victoryTime = 0;
  game.paused = false;
  clearCombatEffects();
  clearInputState();
  if (game.mode === 1 && game.arcade.active && game.matchWinner === 0) {
    game.arcade.defeated = Math.max(game.arcade.defeated, game.arcade.stage);
    game.arcade.finished = game.arcade.stage >= game.arcade.total;
  }
  const w = game.f[game.matchWinner];
  const l = game.f[1 - game.matchWinner];
  w.x = 110; w.y = 0; w.grounded = true; w.facing = 1; w.state = 'victory';
  w.attack = null; w.vx = 0; w.vy = 0; w.visible = true; w.flash = 0; w.invuln = 0;
  w.animTime = 0;
  l.visible = false;
  if (l) { l.attack = null; l.state = 'idle'; }
  audio.setTrack('victory');
  audio.sfx('win');
}

function finishKOPhase() {
  if (game.matchWinner >= 0) { goVictory(); return; }
  if (game.koWinner >= 0) game.round += 1;
  // Empate (tempo igual ou K.O. duplo): repete o round sem pontuar.
  startRound();
}

function resetArcade(active) {
  game.arcade = {
    active: !!active,
    stage: 1,
    total: ROSTER.length - 1,
    opponents: [],
    defeated: 0,
    finished: false
  };
}

function buildArcadeOpponents(p1Idx) {
  const valid = [];
  for (let i = 0; i < ROSTER.length; i++) if (i !== p1Idx) valid.push(i);
  for (let i = valid.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [valid[i], valid[j]] = [valid[j], valid[i]];
  }
  return valid;
}

function goTitle() {
  game.phase = 'title';
  game.paused = false;
  game.titleIndex = 0;
  game.titleTime = 0;
  resetArcade(false);
  clearCombatEffects();
  clearInputState();
  game.f = [null, null];
  audio.setTrack('title');
}

function beginMode(mode) {
  game.mode = mode;
  resetArcade(mode === 1);
  clearCombatEffects();
  clearInputState();
  game.sel = {
    turn: 1, cursor1: game.lastP1, cursor2: game.lastP2 === game.lastP1 ? (game.lastP1 + 1) % 6 : game.lastP2,
    p1: null, p2: null, cpuFinal: 1, cpuTimer: 0, cpuTick: 0, error: 0
  };
  game.phase = 'select';
  audio.setTrack('select');
  audio.sfx('confirm');
}

function selectMove(dx, dy) {
  const sel = game.sel;
  if (game.phase !== 'select' || sel.turn === 3) return;
  const cur = sel.turn === 1 ? sel.cursor1 : sel.cursor2;
  let col = cur % 3, row = (cur / 3) | 0;
  if (dx) col = (col + dx + 3) % 3;
  if (dy) row = (row + dy + 2) % 2;
  const next = row * 3 + col;
  if (sel.turn === 1) sel.cursor1 = next; else sel.cursor2 = next;
  sel.error = 0;
  audio.sfx('move');
}

function selectConfirm() {
  const sel = game.sel;
  if (game.phase !== 'select' || sel.turn === 3) return;
  if (sel.turn === 1) {
    sel.p1 = sel.cursor1;
    game.lastP1 = sel.p1;
    audio.sfx('confirm');
    if (game.mode === 1) {
      const valid = buildArcadeOpponents(sel.p1);
      game.arcade.opponents = valid;
      game.arcade.stage = 1;
      game.arcade.defeated = 0;
      game.arcade.finished = false;
      sel.cpuFinal = valid[0];
      sel.cpuTimer = 0;
      sel.cpuTick = 0;
      sel.turn = 3;
      sel.cursor2 = valid[0];
    } else {
      sel.turn = 2;
      if (sel.cursor2 === sel.p1) {
        sel.cursor2 = (sel.p1 + 1) % ROSTER.length;
      }
    }
  } else {
    if (sel.cursor2 === sel.p1) {
      sel.error = 34;
      audio.sfx('deny');
      return;
    }
    sel.p2 = sel.cursor2;
    game.lastP2 = sel.p2;
    audio.sfx('confirm');
    goVS();
  }
}

function selectPick(idx) {
  const sel = game.sel;
  if (game.phase !== 'select' || sel.turn === 3) return;
  if (sel.turn === 1) sel.cursor1 = idx; else sel.cursor2 = idx;
  selectConfirm();
}

function selectBack() {
  const sel = game.sel;
  if (game.phase !== 'select') return;
  if (sel.turn === 2) {
    sel.turn = 1; sel.p2 = null; sel.error = 0;
    audio.sfx('back');
  } else if (sel.turn === 3) {
    sel.turn = 1; sel.p2 = null; sel.error = 0;
    audio.sfx('back');
  } else {
    audio.sfx('back');
    goTitle();
  }
}

function goVS() {
  const sel = game.sel;
  game.p1Char = sel.p1;
  game.p2Char = sel.p2;
  let st = (Math.random() * STAGES.length) | 0;
  if (st === game.lastStage) st = (st + 1 + ((Math.random() * (STAGES.length - 1)) | 0)) % STAGES.length;
  game.stageIndex = st;
  game.phase = 'vs';
  game.vsTimer = 0;
  audio.setTrack('select');
  audio.sfx('fight');
}

function rematch() {
  audio.sfx('confirm');
  startMatch();
}

function nextArcadeFight() {
  if (game.mode !== 1) return false;
  if (!game.arcade.active) resetArcade(true);
  if (game.arcade.finished || game.arcade.stage >= game.arcade.total) {
    game.arcade.opponents = buildArcadeOpponents(game.p1Char);
    game.arcade.stage = 1;
    game.arcade.defeated = 0;
    game.arcade.finished = false;
  } else {
    game.arcade.stage += 1;
  }
  const nextIdx = game.arcade.opponents[game.arcade.stage - 1];
  game.p2Char = nextIdx !== undefined ? nextIdx : buildArcadeOpponents(game.p1Char)[0];
  let st = (Math.random() * STAGES.length) | 0;
  if (st === game.lastStage) st = (st + 1 + ((Math.random() * (STAGES.length - 1)) | 0)) % STAGES.length;
  game.stageIndex = st;
  game.phase = 'vs';
  game.vsTimer = 0;
  game.paused = false;
  clearCombatEffects();
  clearInputState();
  audio.setTrack('select');
  audio.sfx('fight');
  return true;
}

function togglePause() {
  if (!['intro', 'fight', 'ko'].includes(game.phase)) return;
  game.paused = !game.paused;
  game.pauseIndex = 0;
  clearInputState();
  if (game.f) for (const f of game.f) if (f) f.buffer = null;
  audio.sfx(game.paused ? 'confirm' : 'back');
}

function pauseMove(d) {
  const n = 4;
  game.pauseIndex = (game.pauseIndex + d + n) % n;
  audio.sfx('move');
}

function pauseConfirm() {
  const i = game.pauseIndex;
  game.paused = false;
  clearInputState();
  if (i === 0) { audio.sfx('back'); return; }
  if (i === 1) { audio.sfx('confirm'); startMatch(); return; }
  if (i === 2) { audio.sfx('confirm'); beginMode(game.mode); return; }
  audio.sfx('back');
  goTitle();
}

/* --------------------------------------------------------------------------
   Atualização quadro a quadro
   -------------------------------------------------------------------------- */
function stepIntro() {
  game.introFrame++;
  updateEffects();
  for (const f of game.f) f.animTime += 1;
  if (game.introFrame === 40) audio.sfx('fight');
  for (let i = 0; i < 2; i++) {
    updateFighter(game.f[i], game.f[1 - i], blankInput(), false);
  }
  resolvePushboxes();
  if (game.introFrame >= 80) {
    game.phase = 'fight';
    game.introFrame = 0;
    resetQueues();
  }
}

function stepFight() {
  // Durante o hit-stop os lutadores congelam, mas apertos de ataque entram no buffer.
  if (game.hitstop > 0) {
    const human0 = buildHumanInput(0);
    const human1 = game.f[1].isCPU ? blankInput() : buildHumanInput(1);
    bufferInputsForHitstop([human0, human1]);
    resetQueues();
    game.hitstop--;
    updateEffects();
    return;
  }

  game.clock += 1;
  const inputs = [buildHumanInput(0), null];
  let cpuInput = null;
  if (game.f[1].isCPU) {
    cpuInput = updateAI(game.f[1], game.f[0]);
    inputs[1] = cpuInput;
  } else {
    inputs[1] = buildHumanInput(1);
  }
  resetQueues();

  const events = [];
  for (let i = 0; i < 2; i++) {
    updateFighter(game.f[i], game.f[1 - i], inputs[i], true);
  }
  resolvePushboxes();
  collectAttackEvent(game.f[0], game.f[1], events);
  collectAttackEvent(game.f[1], game.f[0], events);
  updateProjectiles(events);

  for (const ev of events) applyHitEvent(ev);

  if (game.f[0].hp <= 0 || game.f[1].hp <= 0) {
    finishRound('ko');
  }
  if (game.phase === 'fight') {
    updateEffects();
    game.timerFrames -= 1;
    if (game.timerFrames <= 0) {
      game.timerFrames = 0;
      finishRound('time');
    }
  } else {
    updateEffects();
  }
}

function stepKO() {
  game.koFrame++;
  updateEffects();
  for (let i = 0; i < 2; i++) {
    updateFighter(game.f[i], game.f[1 - i], blankInput(), false);
  }
  resolvePushboxes();
  if (game.koFrame >= 150) finishKOPhase();
}

function updateIdlePhase() {
  game.flowTime += 1;
  updateEffects();
  if (game.phase === 'title') game.titleTime += 1;
  if (game.phase === 'select') {
    const sel = game.sel;
    if (sel.error > 0) sel.error--;
    if (sel.turn === 3) {
      sel.cpuTimer++;
      if (sel.cpuTimer < 58) {
        if (sel.cpuTimer % 4 === 0) {
          const valid = [];
          for (let i = 0; i < ROSTER.length; i++) if (i !== sel.p1) valid.push(i);
          sel.cpuTick = (sel.cpuTick + 1) % valid.length;
          sel.cursor2 = valid[sel.cpuTick];
          audio.sfx('move');
        }
      } else {
        sel.cursor2 = sel.cpuFinal;
        if (sel.cpuTimer === 84) {
          sel.p2 = sel.cpuFinal;
          game.lastP2 = sel.p2;
          audio.sfx('confirm');
          goVS();
        }
      }
    }
  }
  if (game.phase === 'vs') {
    game.vsTimer++;
    if (game.vsTimer >= 140) startMatch();
  }
  if (game.phase === 'victory') {
    game.victoryTime++;
    const w = game.f[game.matchWinner];
    if (w && game.victoryTime % 4 === 0) {
      const col = Math.random() < 0.4 ? GOLD : w.char.light;
      const side = Math.random() < 0.5 ? -1 : 1;
      game.particles.push({
        x: w.x + side * rand(14, 34), y: FLOOR - rand(6, 92),
        vx: side * rand(-0.3, 0.6), vy: rand(-1.9, -0.7), gravity: -0.01, drag: 0.985,
        life: rand(22, 44), maxLife: 44, color: col, size: rand(1, 2.8) | 0, shape: Math.random() < 0.3 ? 'spark' : 'sq'
      });
    }
  }
}

function stepGame() {
  game.frame += 1;
  if (game.phase === 'title' || game.phase === 'howto' || game.phase === 'select' || game.phase === 'vs' || game.phase === 'victory') {
    updateIdlePhase();
    return;
  }
  if (game.paused) return;
  if (game.phase === 'intro') { stepIntro(); return; }
  if (game.phase === 'fight') { stepFight(); return; }
  if (game.phase === 'ko') { stepKO(); return; }
}
