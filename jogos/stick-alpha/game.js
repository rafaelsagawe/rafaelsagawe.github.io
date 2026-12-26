'use strict';

/* STICK ALPHA · regras da luta
   Resolução de referência: 384×224 (mesmo tamanho de tela do Street Fighter Alpha no CPS-2).
   Este arquivo não desenha nada. O index.html desenha. Os testes usam as mesmas regras.
*/

var W = 384;
var H = 224;
var GROUND = 186;
var LEFT = 22;
var RIGHT = 362;
var WALK = 1.7;

var CAST = [
  { id: 'rubi', name: 'Rubi', color: '#E23B3B', dark: '#7A1820', light: '#FFB0A4', special: 'Estrela', kind: 'slash' },
  { id: 'ciano', name: 'Ciano', color: '#2EC8E6', dark: '#0C6278', light: '#C6F7FF', special: 'Onda', kind: 'projectile' },
  { id: 'lima', name: 'Lima', color: '#5BD36A', dark: '#1C6E30', light: '#D4FFC4', special: 'Giro', kind: 'antiar' },
  { id: 'ambar', name: 'Ambar', color: '#F0B429', dark: '#8A5E08', light: '#FFE7A8', special: 'Rajada', kind: 'rush' }
];

var ATTACKS = {
  punch: { total: 14, active: [4, 7], reach: 28, h: 14, y: 40, dmg: 8, stun: 12, blockstun: 8, chip: 0, push: 4 },
  kick: { total: 18, active: [6, 11], reach: 36, h: 14, y: 26, dmg: 12, stun: 16, blockstun: 10, chip: 0, push: 6 },
  slash: { total: 24, active: [8, 16], reach: 44, h: 30, y: 52, dmg: 20, stun: 20, blockstun: 14, chip: 3, push: 7, cost: 40 },
  onda: { total: 18, active: [0, -1], reach: 0, spawn: 10, dmg: 14, stun: 16, blockstun: 12, chip: 2, push: 4, cost: 40 },
  giro: { total: 22, active: [4, 16], reach: 30, h: 40, y: 64, dmg: 18, stun: 18, blockstun: 12, chip: 2, push: 5, cost: 40 },
  rajada: { total: 20, active: [4, 15], reach: 30, h: 16, y: 34, dmg: 18, stun: 18, blockstun: 12, chip: 2, push: 8, dash: 3.3, cost: 40 }
};

function fighterById(id) {
  for (var i = 0; i < CAST.length; i++) if (CAST[i].id === id) return CAST[i];
  return CAST[0];
}

function blankInput() {
  return { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false };
}

function specialName(f) {
  if (f.kind === 'projectile') return 'onda';
  if (f.kind === 'antiar') return 'giro';
  if (f.kind === 'rush') return 'rajada';
  return 'slash';
}

function spawn(id, x, face) {
  var c = fighterById(id);
  return {
    id: c.id,
    name: c.name,
    color: c.color,
    dark: c.dark,
    light: c.light,
    special: c.special,
    kind: c.kind,
    x: x,
    y: 0,
    vx: 0,
    vy: 0,
    face: face,
    hp: 100,
    meter: 0,
    state: 'idle',
    anim: 0,
    attack: null,
    stun: 0,
    invuln: 0,
    onGround: true,
    holdBack: false,
    low: false
  };
}

function createMatch(id1, id2, mode) {
  return {
    p1: spawn(id1 || 'rubi', 84, 1),
    p2: spawn(id2 || 'ciano', 300, -1),
    projectiles: [],
    events: [],
    timer: 60,
    frame: 0,
    tick: 0,
    round: 1,
    score: [0, 0],
    phase: 'intro',
    phaseT: 80,
    roundWinner: null,
    endReason: null,
    mode: mode === 'versus' ? 'versus' : 'cpu'
  };
}

function meterAdd(f, n) {
  f.meter = Math.max(0, Math.min(100, f.meter + n));
}

function tryStart(f, name) {
  if (!name || f.attack || f.state === 'ko') return false;
  if (!f.onGround && name === 'onda') return false;
  var def = ATTACKS[name];
  if (!def) return false;
  if ((def.cost || 0) > f.meter) return false;
  f.meter -= def.cost || 0;
  f.low = f.onGround && f.state === 'crouch';
  f.attack = { name: name, frame: 0, didHit: false, def: def };
  f.state = 'attack';
  f.vx = 0;
  return true;
}

function control(f, inp) {
  f.holdBack = (f.face === 1 && inp.left) || (f.face === -1 && inp.right);
  if (f.invuln > 0) f.invuln--;
  if (f.state === 'ko') {
    f.vx = 0;
    return;
  }
  if (f.stun > 0) {
    f.stun--;
    f.vx = 0;
    if (f.stun <= 0 && (f.state === 'hit' || f.state === 'block')) {
      f.state = f.onGround ? 'idle' : 'jump';
    }
    return;
  }
  if (f.attack) return;

  if (inp.up && f.onGround) {
    f.vy = 6.5;
    f.onGround = false;
    f.state = 'jump';
  }

  if (f.onGround) {
    if (inp.down) {
      f.state = 'crouch';
      f.vx = 0;
    } else if (inp.left) {
      f.state = 'walk';
      f.vx = -WALK;
    } else if (inp.right) {
      f.state = 'walk';
      f.vx = WALK;
    } else if (f.state !== 'jump') {
      f.state = 'idle';
      f.vx = 0;
    }
  } else {
    if (inp.left) f.vx = -1.15;
    else if (inp.right) f.vx = 1.15;
    else f.vx *= 0.85;
    f.state = 'jump';
  }

  if (inp.special && tryStart(f, specialName(f))) return;
  if (inp.punch) tryStart(f, 'punch');
  else if (inp.kick) tryStart(f, 'kick');
}

function gravity(f) {
  if (f.onGround) return;
  f.vy -= 0.34;
  f.y += f.vy;
  if (f.y <= 0) {
    f.y = 0;
    f.vy = 0;
    f.onGround = true;
    if (f.state === 'jump') f.state = 'idle';
  }
}

function clampF(f) {
  if (f.x < LEFT) f.x = LEFT;
  if (f.x > RIGHT) f.x = RIGHT;
}

function separate(a, b) {
  var min = 22;
  var dx = b.x - a.x;
  var ad = Math.abs(dx);
  if (ad >= min) return;
  var s = dx === 0 ? 1 : (dx > 0 ? 1 : -1);
  var push = (min - ad) / 2;
  a.x -= s * push;
  b.x += s * push;
}

function faceEach(f, other) {
  if (f.attack || f.state === 'hit' || f.state === 'block' || f.state === 'ko') return;
  if (Math.abs(f.x - other.x) < 3) return;
  f.face = f.x < other.x ? 1 : -1;
}

function hurtbox(f) {
  if (f.state === 'ko' || f.invuln > 0) return null;
  var low = f.state === 'crouch' || (f.attack && f.low);
  var tall = low ? 28 : 50;
  return {
    x: f.x - 9,
    y: GROUND - f.y - tall,
    w: 18,
    h: tall
  };
}

function hitbox(f) {
  var a = f.attack;
  if (!a || a.didHit) return null;
  var d = a.def;
  if (a.frame < d.active[0] || a.frame > d.active[1] || d.reach <= 0) return null;
  var y = GROUND - f.y - d.y;
  var x = f.face === 1 ? f.x + 8 : f.x - 8 - d.reach;
  return { x: x, y: y, w: d.reach, h: d.h };
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function applyHit(m, attacker, victim, spec, fromProj) {
  var blocking = victim.onGround && victim.holdBack && victim.state !== 'attack' && victim.state !== 'hit' && victim.state !== 'ko' && victim.stun <= 0;
  var dmg = blocking ? spec.chip : spec.dmg;
  victim.hp = Math.max(0, victim.hp - dmg);
  if (blocking) {
    victim.state = 'block';
    victim.stun = spec.blockstun;
    victim.attack = null;
    meterAdd(attacker, 2);
    meterAdd(victim, 3);
  } else {
    victim.attack = null;
    victim.stun = spec.stun;
    meterAdd(attacker, 8);
    meterAdd(victim, 4);
    if (victim.hp <= 0) {
      victim.state = 'ko';
      victim.onGround = false;
      victim.vy = 3.1;
      victim.y = Math.max(victim.y, 0);
    } else {
      victim.state = 'hit';
    }
  }
  victim.x += attacker.face * (spec.push || 3) * (blocking ? 0.45 : 1);
  if (!fromProj && attacker.attack) attacker.attack.didHit = true;
  m.events.push({
    type: victim.hp <= 0 ? 'ko' : (blocking ? 'block' : 'hit'),
    x: victim.x,
    y: GROUND - victim.y - 46,
    dmg: dmg,
    who: victim.id
  });
}

function spawnWave(f, m) {
  for (var i = 0; i < m.projectiles.length; i++) {
    if (m.projectiles[i].owner === f.id) return;
  }
  m.projectiles.push({
    owner: f.id,
    color: f.color,
    face: f.face,
    x: f.x + f.face * 18,
    y: GROUND - 44,
    vx: f.face * 3.5,
    w: 14,
    h: 12,
    life: 70,
    didHit: false,
    def: { dmg: 14, stun: 16, blockstun: 12, chip: 2, push: 4 }
  });
}

function advanceAttack(f, m) {
  var a = f.attack;
  if (!a) return;
  if (a.def.dash && a.frame >= 4 && a.frame <= 15) f.x += f.face * a.def.dash;
  if (a.def.spawn != null && a.frame === a.def.spawn) spawnWave(f, m);
  a.frame++;
  if (a.frame >= a.def.total) {
    f.attack = null;
    if (f.state === 'attack') f.state = f.onGround ? (f.low ? 'crouch' : 'idle') : 'jump';
  }
}

function moveProjectiles(m) {
  var next = [];
  for (var i = 0; i < m.projectiles.length; i++) {
    var p = m.projectiles[i];
    p.x += p.vx;
    p.life--;
    if (p.life > 0 && !p.didHit && p.x > -20 && p.x < W + 20) next.push(p);
  }
  m.projectiles = next;
}

function resolveHits(m) {
  var pairs = [
    [m.p1, m.p2],
    [m.p2, m.p1]
  ];
  var pending = [];
  for (var i = 0; i < pairs.length; i++) {
    var hb = hitbox(pairs[i][0]);
    var ub = hurtbox(pairs[i][1]);
    if (hb && ub && overlap(hb, ub)) pending.push([pairs[i][0], pairs[i][1], pairs[i][0].attack.def, false]);
  }
  for (var j = 0; j < m.projectiles.length; j++) {
    var p = m.projectiles[j];
    var owner = p.owner === m.p1.id ? m.p1 : m.p2;
    var foe = owner === m.p1 ? m.p2 : m.p1;
    var box = { x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h };
    var foeBox = hurtbox(foe);
    if (foeBox && overlap(box, foeBox)) {
      p.didHit = true;
      pending.push([owner, foe, p.def, true]);
    }
  }
  for (var k = 0; k < pending.length; k++) {
    applyHit(m, pending[k][0], pending[k][1], pending[k][2], pending[k][3]);
  }
  var kept = [];
  for (var n = 0; n < m.projectiles.length; n++) {
    if (!m.projectiles[n].didHit) kept.push(m.projectiles[n]);
  }
  m.projectiles = kept;
}

function endRound(m, winner, reason) {
  if (m.phase !== 'fight') return;
  m.phase = 'roundend';
  m.phaseT = 110;
  m.roundWinner = winner;
  m.endReason = reason;
  if (winner === 'p1') m.score[0]++;
  if (winner === 'p2') m.score[1]++;
}

function nextRound(m) {
  var score = [m.score[0], m.score[1]];
  var round = m.round + 1;
  var mode = m.mode;
  var n = createMatch(m.p1.id, m.p2.id, mode);
  n.score = score;
  n.round = round;
  var keys = Object.keys(m);
  for (var i = 0; i < keys.length; i++) delete m[keys[i]];
  var nk = Object.keys(n);
  for (var j = 0; j < nk.length; j++) m[nk[j]] = n[nk[j]];
}

function tickPhase(m) {
  if (m.phase === 'matchend') return;
  if (m.phase !== 'intro' && m.phase !== 'roundend') return;
  m.phaseT--;
  if (m.phaseT > 0) return;
  if (m.phase === 'intro') m.phase = 'fight';
  else if (m.score[0] >= 2 || m.score[1] >= 2) m.phase = 'matchend';
  else nextRound(m);
}

function checkEnd(m) {
  if (m.phase !== 'fight') return;
  var dead1 = m.p1.hp <= 0;
  var dead2 = m.p2.hp <= 0;
  if (dead1 || dead2) {
    endRound(m, dead1 && dead2 ? null : (dead1 ? 'p2' : 'p1'), 'ko');
    return;
  }
  if (m.timer <= 0) {
    if (m.p1.hp === m.p2.hp) endRound(m, null, 'tempo');
    else endRound(m, m.p1.hp > m.p2.hp ? 'p1' : 'p2', 'tempo');
  }
}

function cpuInput(cpu, foe, m) {
  var inp = blankInput();
  var dist = Math.abs(foe.x - cpu.x);
  var toward = foe.x < cpu.x ? -1 : 1;
  var threatened = false;
  if (foe.attack && !foe.attack.didHit) {
    var soon = foe.attack.def.active[0] - 2;
    if (foe.attack.frame >= soon && dist < 78) threatened = true;
  }
  for (var i = 0; i < m.projectiles.length; i++) {
    var p = m.projectiles[i];
    if (p.owner === cpu.id) continue;
    if (Math.abs(p.x - cpu.x) < 88 && ((p.vx > 0 && p.x < cpu.x) || (p.vx < 0 && p.x > cpu.x))) threatened = true;
  }
  if (threatened && cpu.onGround && !cpu.attack && cpu.stun <= 0) {
    if (cpu.face === 1) inp.left = true;
    else inp.right = true;
    return inp;
  }
  if (dist < 46 && cpu.onGround && m.frame % 9 === 0) {
    if (cpu.meter >= 40 && m.frame % 18 === 0) inp.special = true;
    else if (m.frame % 18 < 9) inp.punch = true;
    else inp.kick = true;
    return inp;
  }
  if (dist > 140 && cpu.kind === 'projectile' && cpu.meter >= 40 && m.frame % 24 === 0) {
    inp.special = true;
    return inp;
  }
  if (toward < 0) inp.left = true;
  else inp.right = true;
  if (dist > 70 && dist < 120 && m.frame % 80 === 0) inp.up = true;
  return inp;
}

function step(m, input) {
  input = input || {};
  m.events = [];
  m.frame++;
  m.p1.anim++;
  m.p2.anim++;

  if (m.phase === 'intro' || m.phase === 'roundend' || m.phase === 'matchend') {
    gravity(m.p1);
    gravity(m.p2);
    tickPhase(m);
    return m;
  }

  if (m.frame % 20 === 0) {
    meterAdd(m.p1, 1);
    meterAdd(m.p2, 1);
  }

  var in1 = input.p1 || blankInput();
  var in2 = m.mode === 'cpu' ? cpuInput(m.p2, m.p1, m) : (input.p2 || blankInput());
  control(m.p1, in1);
  control(m.p2, in2);
  gravity(m.p1);
  gravity(m.p2);
  m.p1.x += m.p1.vx;
  m.p2.x += m.p2.vx;
  advanceAttack(m.p1, m);
  advanceAttack(m.p2, m);
  moveProjectiles(m);
  separate(m.p1, m.p2);
  clampF(m.p1);
  clampF(m.p2);
  faceEach(m.p1, m.p2);
  faceEach(m.p2, m.p1);
  resolveHits(m);
  m.tick++;
  if (m.tick >= 60) {
    m.tick = 0;
    m.timer--;
  }
  checkEnd(m);
  return m;
}

function poseOf(f) {
  var face = f.face || 1;
  var bob = f.state === 'idle' ? Math.sin(f.anim / 8) : 0;
  var stepN = Math.sin(f.anim / 4) * 5;
  var base = (f.ground || GROUND) - (f.y || 0);
  var hip = { x: f.x, y: base - 20 + bob };
  var sh = { x: f.x, y: base - 36 + bob };
  var head = { x: f.x, y: base - 48 + bob };
  var handF = { x: f.x + face * 8, y: base - 28 };
  var handB = { x: f.x - face * 7, y: base - 26 };
  var footF = { x: f.x + face * 6, y: base };
  var footB = { x: f.x - face * 6, y: base };

  if (f.state === 'walk') {
    footF = { x: f.x + stepN, y: base };
    footB = { x: f.x - stepN, y: base };
    handF = { x: f.x + face * 8, y: base - 28 + stepN * 0.3 };
    handB = { x: f.x - face * 7, y: base - 26 - stepN * 0.3 };
  }
  if (f.state === 'crouch') {
    hip.y = base - 12;
    sh.y = base - 22;
    head.y = base - 34;
    footF = { x: f.x + face * 9, y: base };
    footB = { x: f.x - face * 5, y: base };
  }
  if (!f.onGround && f.state !== 'ko') {
    footF = { x: f.x + face * 3, y: base - 12 };
    footB = { x: f.x - face * 4, y: base - 8 };
    handF.y = base - 34;
    handB.y = base - 30;
  }
  if (f.state === 'attack' && f.attack) {
    var p = f.attack.frame / f.attack.def.total;
    var n = f.attack.name;
    if (n === 'punch' || n === 'onda') handF = { x: f.x + face * (8 + p * 20), y: base - 34 };
    if (n === 'kick') footF = { x: f.x + face * (6 + p * 24), y: base - 16 };
    if (n === 'rajada') {
      footF = { x: f.x + face * (10 + p * 18), y: base - 12 };
      hip.x = f.x - face * 2;
    }
    if (n === 'slash' || n === 'giro') {
      handF = { x: f.x + face * Math.sin(p * 4) * 24, y: base - 24 - Math.cos(p * 4) * 18 };
      handB = { x: f.x - face * 4, y: base - 30 };
    }
    if (f.low) {
      hip.y = base - 12;
      sh.y = base - 22;
      head.y = base - 34;
    }
  }
  if (f.state === 'block') {
    handF = { x: f.x + face * 10, y: base - 36 };
    handB = { x: f.x + face * 8, y: base - 26 };
    hip.x = f.x - face * 2;
  }
  if (f.state === 'hit') {
    sh.x = f.x - face * 5;
    head.x = f.x - face * 7;
    handF.x = f.x - face * 2;
  }
  if (f.state === 'ko') {
    hip = { x: f.x, y: base - 6 };
    sh = { x: f.x - face * 12, y: base - 7 };
    head = { x: f.x - face * 22, y: base - 8 };
    handF = { x: f.x - face * 2, y: base - 3 };
    handB = { x: f.x + face * 4, y: base - 2 };
    footF = { x: f.x + face * 16, y: base - 3 };
    footB = { x: f.x + face * 8, y: base - 2 };
  }
  return { hip: hip, sh: sh, head: head, handF: handF, handB: handB, footF: footF, footB: footB };
}

var StickAlpha = {
  W: W,
  H: H,
  GROUND: GROUND,
  CAST: CAST,
  ATTACKS: ATTACKS,
  blankInput: blankInput,
  createMatch: createMatch,
  step: step,
  poseOf: poseOf,
  fighterById: fighterById
};

if (typeof module !== 'undefined' && module.exports) module.exports = StickAlpha;
if (typeof window !== 'undefined') window.StickAlpha = StickAlpha;
