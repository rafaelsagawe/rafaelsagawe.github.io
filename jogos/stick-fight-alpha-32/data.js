'use strict';

/* ==========================================================================
   STICK FIGHT // ALPHA 32
   data.js — constantes, elenco, fonte pixel, som e utilidades
   ========================================================================== */

const W = 384;
const H = 240;
const FLOOR = 196;
const STAGE_L = 28;
const STAGE_R = 356;
const START_HP = 100;
const ROUND_TIME = 99;
const WINS_NEEDED = 2;
const MAX_METER = 100;
const INK = '#120C22';
const WHITE = '#FFF6E6';
const GOLD = '#FFD23A';
const CYAN = '#4BE3F2';
const PINK = '#FF5A9E';

const ROSTER = [
  {
    id: 'brasa', name: 'BRASA', color: '#E23B2E', dark: '#9E1F16', light: '#FF9678',
    style: 'PRESSÃO', specialName: 'PUNHO EM CHAMAS',
    blurb: 'Rápido e agressivo. Encurrala quem recua demais.',
    bars: { vel: 5, for: 3, alc: 3 },
    stats: { speed: 1.06, jump: 1.03, power: 0.96, range: 0.98, weight: 0.94 }
  },
  {
    id: 'volt', name: 'VOLT', color: '#2E9BE6', dark: '#1668A8', light: '#93E0FF',
    style: 'TROVÃO', specialName: 'PUNHO TROVÃO',
    blurb: 'Muito móvel. Pula, cruza e castiga com velocidade.',
    bars: { vel: 5, for: 2, alc: 3 },
    stats: { speed: 1.08, jump: 1.06, power: 0.92, range: 0.97, weight: 0.92 }
  },
  {
    id: 'broto', name: 'BROTO', color: '#37B24D', dark: '#1E7A32', light: '#9CF094',
    style: 'ZONA', specialName: 'FOLHA CORTANTE',
    blurb: 'Chutes longos e folha giratória para dominar o espaço.',
    bars: { vel: 2, for: 4, alc: 5 },
    stats: { speed: 0.93, jump: 0.98, power: 1.02, range: 1.10, weight: 1.02 }
  },
  {
    id: 'sombra', name: 'SOMBRA', color: '#8A4FE0', dark: '#5B2A99', light: '#D5B4FF',
    style: 'ASTÚCIA', specialName: 'RASGO SOMBRIO',
    blurb: 'Equilibrado e astuto. Chute sombrio de longo alcance.',
    bars: { vel: 4, for: 3, alc: 4 },
    stats: { speed: 1.03, jump: 1.04, power: 0.98, range: 1.03, weight: 0.96 }
  },
  {
    id: 'tigre', name: 'TIGRE', color: '#F08A1D', dark: '#B85C0B', light: '#FFD490',
    style: 'FORÇA', specialName: 'GARRA FEROZ',
    blurb: 'Lento e pesado. Um acerto limpo vira o round.',
    bars: { vel: 2, for: 5, alc: 3 },
    stats: { speed: 0.90, jump: 0.95, power: 1.10, range: 1.0, weight: 1.10 }
  },
  {
    id: 'faiska', name: 'FAÍSKA', color: '#F5C518', dark: '#B8860B', light: '#FFF29A',
    style: 'TÉCNICO', specialName: 'ESTRELA RADIANTE',
    blurb: 'Equilibrado. Estrela de luz e jogo de distância honesto.',
    bars: { vel: 3, for: 3, alc: 4 },
    stats: { speed: 1.0, jump: 1.0, power: 1.0, range: 1.0, weight: 1.0 }
  }
];

/* Configuração própria de cada especial. O tipo base vem de MOVES. */
const SPECIALS = {
  brasa:  { move: 'specialPunch', dash: 5.0, damage: 24, hitbox: { x1: 12, x2: 68, y1: 12, y2: 62 } },
  volt:   { move: 'specialPunch', dash: 6.0, damage: 22, hitbox: { x1: 12, x2: 70, y1: 14, y2: 62 } },
  broto:  { move: 'specialPalm',  dash: 0,   damage: 18, projectile: 'leaf', projSpeed: 5.0, projectileY: 38 },
  sombra: { move: 'specialKick',  dash: 5.4, damage: 22, hitbox: { x1: 14, x2: 72, y1: 12, y2: 56 } },
  tigre:  { move: 'specialPunch', dash: 4.2, damage: 28, hitbox: { x1: 12, x2: 68, y1: 10, y2: 64 } },
  faiska: { move: 'specialPalm',  dash: 0,   damage: 19, projectile: 'star', projSpeed: 5.6, projectileY: 42 }
};

/* Golpes: quadros a 60 Hz. Hitboxes em coordenadas locais (x para frente, y = altura do chão). */
const MOVES = {
  light: {
    startup: 4, active: 3, recovery: 9, damage: 5, hitstun: 14, blockstun: 7, hitstop: 3,
    hitbox: { x1: 14, x2: 47, y1: 28, y2: 58 }, push: 2.4, blockPush: 1.8, sound: 'light', pose: 'light'
  },
  heavy: {
    startup: 9, active: 4, recovery: 17, damage: 12, hitstun: 19, blockstun: 10, hitstop: 5,
    hitbox: { x1: 14, x2: 52, y1: 26, y2: 62 }, push: 4.8, blockPush: 3.4, sound: 'heavy', pose: 'heavy'
  },
  kick: {
    startup: 8, active: 4, recovery: 17, damage: 10, hitstun: 17, blockstun: 10, hitstop: 5,
    hitbox: { x1: 16, x2: 60, y1: 8, y2: 50 }, push: 4.2, blockPush: 3.0, sound: 'kick', pose: 'kick'
  },
  air: {
    startup: 3, active: 11, recovery: 0, damage: 9, hitstun: 16, blockstun: 8, hitstop: 4,
    hitbox: { x1: 8, x2: 48, y1: 6, y2: 44 }, push: 3.6, blockPush: 2.8, sound: 'kick', pose: 'air'
  },
  specialPunch: {
    startup: 8, active: 10, recovery: 25, damage: 24, hitstun: 30, blockstun: 16, hitstop: 8,
    hitbox: { x1: 12, x2: 68, y1: 12, y2: 62 }, push: 6.4, blockPush: 4.8, sound: 'specialHit',
    pose: 'specialPunch', special: true, knockdown: true, blockstop: 5
  },
  specialKick: {
    startup: 9, active: 10, recovery: 27, damage: 22, hitstun: 30, blockstun: 16, hitstop: 8,
    hitbox: { x1: 14, x2: 72, y1: 12, y2: 56 }, push: 6.4, blockPush: 4.8, sound: 'specialHit',
    pose: 'specialKick', special: true, knockdown: true, blockstop: 5
  },
  specialPalm: {
    startup: 11, active: 5, recovery: 22, damage: 0, hitstun: 0, blockstun: 0, hitstop: 0,
    hitbox: null, push: 0, blockPush: 0, sound: 'special', pose: 'specialPalm',
    special: true, projectile: true, blockstop: 0
  }
};

const STAGES = [
  { id: 'dojo', name: 'DOJO AO ENTARDECER', sub: 'O sol queima lá fora. Aqui dentro o tatame esquenta.' },
  { id: 'neon', name: 'TELHADO NEON', sub: 'A cidade nunca dorme. E o ringue fica no topo dela.' },
  { id: 'temple', name: 'TEMPLO GELADO', sub: 'Silêncio, neve e um chão de gelo que cobra equilíbrio.' },
  { id: 'india', name: 'TEMPLO INDIANO', sub: 'Guirlandas, lamparinas e o sino-coração da luta.' },
  { id: 'praia', name: 'PRAIA AO MEIO-DIA', sub: 'Areia quente, mar calmo e sombra só no guarda-sol.' }
];

/* --------------------------------------------------------------------------
   Fonte pixel 5x7 (com acentos em 9 linhas) desenhada por código
   -------------------------------------------------------------------------- */
const FONT_RAW = {
  A: ['01110','10001','10001','11111','10001','10001','10001'],
  B: ['11110','10001','10001','11110','10001','10001','11110'],
  C: ['01111','10000','10000','10000','10000','10000','01111'],
  D: ['11110','10001','10001','10001','10001','10001','11110'],
  E: ['11111','10000','10000','11110','10000','10000','11111'],
  F: ['11111','10000','10000','11110','10000','10000','10000'],
  G: ['01111','10000','10000','10111','10001','10001','01111'],
  H: ['10001','10001','10001','11111','10001','10001','10001'],
  I: ['11111','00100','00100','00100','00100','00100','11111'],
  J: ['00111','00010','00010','00010','00010','10010','01100'],
  K: ['10001','10010','10100','11000','10100','10010','10001'],
  L: ['10000','10000','10000','10000','10000','10000','11111'],
  M: ['10001','11011','10101','10101','10001','10001','10001'],
  N: ['10001','11001','10101','10011','10001','10001','10001'],
  O: ['01110','10001','10001','10001','10001','10001','01110'],
  P: ['11110','10001','10001','11110','10000','10000','10000'],
  Q: ['01110','10001','10001','10001','10101','10010','01101'],
  R: ['11110','10001','10001','11110','10100','10010','10001'],
  S: ['01111','10000','10000','01110','00001','00001','11110'],
  T: ['11111','00100','00100','00100','00100','00100','00100'],
  U: ['10001','10001','10001','10001','10001','10001','01110'],
  V: ['10001','10001','10001','10001','10001','01010','00100'],
  W: ['10001','10001','10001','10101','10101','10101','01010'],
  X: ['10001','10001','01010','00100','01010','10001','10001'],
  Y: ['10001','10001','01010','00100','00100','00100','00100'],
  Z: ['11111','00001','00010','00100','01000','10000','11111'],
  '0': ['01110','10001','10011','10101','11001','10001','01110'],
  '1': ['00100','01100','00100','00100','00100','00100','01110'],
  '2': ['01110','10001','00001','00010','00100','01000','11111'],
  '3': ['11110','00001','00001','01110','00001','00001','11110'],
  '4': ['00010','00110','01010','10010','11111','00010','00010'],
  '5': ['11111','10000','11110','00001','00001','10001','01110'],
  '6': ['01110','10000','11110','10001','10001','10001','01110'],
  '7': ['11111','00001','00010','00100','01000','01000','01000'],
  '8': ['01110','10001','10001','01110','10001','10001','01110'],
  '9': ['01110','10001','10001','01111','00001','00001','01110'],
  '.': ['00000','00000','00000','00000','00000','00110','00110'],
  ',': ['00000','00000','00000','00000','00110','00100','01000'],
  ':': ['00000','00110','00110','00000','00110','00110','00000'],
  '!': ['00100','00100','00100','00100','00100','00000','00100'],
  '?': ['01110','10001','00001','00010','00100','00000','00100'],
  '-': ['00000','00000','00000','11111','00000','00000','00000'],
  '+': ['00000','00100','00100','11111','00100','00100','00000'],
  '/': ['00001','00001','00010','00100','01000','10000','10000'],
  '\\':['10000','10000','01000','00100','00010','00001','00001'],
  '(': ['00010','00100','01000','01000','01000','00100','00010'],
  ')': ['01000','00100','00010','00010','00010','00100','01000'],
  '>': ['10000','01000','00100','00010','00100','01000','10000'],
  '<': ['00001','00010','00100','01000','00100','00010','00001'],
  '=': ['00000','00000','11111','00000','11111','00000','00000'],
  '#': ['01010','01010','11111','01010','11111','01010','01010'],
  '*': ['00000','10101','01110','11111','01110','10101','00000'],
  '%': ['11001','11010','00010','00100','01000','01011','10011'],
  "'": ['00100','00100','00000','00000','00000','00000','00000'],
  '"': ['01010','01010','00000','00000','00000','00000','00000'],
  '_': ['00000','00000','00000','00000','00000','00000','11111'],
  '^': ['00100','01110','11111','00000','00000','00000','00000'],
  '~': ['00000','01000','10101','00010','00000','00000','00000'],
  ' ': ['00000','00000','00000','00000','00000','00000','00000']
};

const ACCENTS = {
  'Á': ['A', 'acute'], 'À': ['A', 'grave'], 'Â': ['A', 'circ'], 'Ã': ['A', 'tilde'],
  'É': ['E', 'acute'], 'Ê': ['E', 'circ'], 'Í': ['I', 'acute'],
  'Ó': ['O', 'acute'], 'Ô': ['O', 'circ'], 'Õ': ['O', 'tilde'], 'Ú': ['U', 'acute'],
  'Ç': ['C', 'cedil']
};

const MARKS = {
  acute:  ['00011', '00110'],
  grave:  ['11000', '01100'],
  circ:   ['00100', '01010'],
  tilde:  ['01100', '00011'],
  cedil:  ['00000','00000','00000','00000','00000','00000','00000','00110','01100']
};

const glyphCache = new Map();
function getGlyphRows(ch) {
  if (glyphCache.has(ch)) return glyphCache.get(ch);
  let rows;
  if (ACCENTS[ch]) {
    const [base, mark] = ACCENTS[ch];
    rows = new Array(9).fill('00000');
    if (mark === 'cedil') {
      for (let i = 0; i < 7; i++) rows[i] = FONT_RAW[base][i];
      rows[7] = '00110';
      rows[8] = '01100';
    } else {
      rows[0] = MARKS[mark][0];
      rows[1] = MARKS[mark][1];
      for (let i = 0; i < 7; i++) rows[i + 2] = FONT_RAW[base][i];
    }
  } else {
    const base = FONT_RAW[ch] || FONT_RAW['?'];
    rows = new Array(9).fill('00000');
    for (let i = 0; i < 7; i++) rows[i] = base[i];
  }
  glyphCache.set(ch, rows);
  return rows;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w | 0);
  c.height = Math.max(1, h | 0);
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return c;
}

const textCache = new Map();
function textWidth(str, scale = 1) {
  return Math.max(0, (String(str).length * 6 - 1) * scale);
}

/**
 * Desenha texto em pixel font. y = topo da caixa de 9 linhas da fonte.
 * opts: { scale, color, outline, ow, align, shadow }
 */
function drawText(ctx, str, x, y, opts = {}) {
  const scale = opts.scale || 1;
  const color = opts.color || '#FFFFFF';
  const outline = opts.outline === undefined ? INK : opts.outline;
  const ow = opts.ow === undefined ? (outline ? 1 : 0) : opts.ow;
  const align = opts.align || 'left';
  const shadow = opts.shadow || null;
  str = String(str).toUpperCase();
  if (!str.length) return;

  const key = scale + '|' + color + '|' + outline + '|' + ow + '|' + (shadow ? shadow.color + shadow.x + ',' + shadow.y : '-') + '|' + str;
  let entry = textCache.get(key);
  if (!entry) {
    const w = str.length * 6 * scale - scale;
    const pad = ow + 3 + (shadow ? Math.max(Math.abs(shadow.x), Math.abs(shadow.y)) : 0);
    const c = makeCanvas(w + pad * 2, 9 * scale + pad * 2);
    const g = c.getContext('2d');
    const pixels = [];
    for (let i = 0; i < str.length; i++) {
      const rows = getGlyphRows(str[i]);
      for (let gy = 0; gy < 9; gy++) {
        const row = rows[gy];
        for (let gx = 0; gx < 5; gx++) {
          if (row[gx] === '1') pixels.push([i * 6 + gx, gy]);
        }
      }
    }
    if (shadow) {
      g.fillStyle = shadow.color;
      for (const [px, py] of pixels) g.fillRect(pad + px * scale + shadow.x, pad + py * scale + shadow.y, scale, scale);
    }
    if (outline && ow > 0) {
      g.fillStyle = outline;
      for (const [px, py] of pixels) {
        for (let dx = -ow; dx <= ow; dx++) {
          for (let dy = -ow; dy <= ow; dy++) {
            if (dx || dy) g.fillRect(pad + px * scale + dx, pad + py * scale + dy, scale, scale);
          }
        }
      }
    }
    g.fillStyle = color;
    for (const [px, py] of pixels) g.fillRect(pad + px * scale, pad + py * scale, scale, scale);
    entry = { canvas: c, pad, w, h: 9 * scale };
    if (textCache.size > 1400) textCache.clear();
    textCache.set(key, entry);
  }
  const c = entry.canvas;
  let dx;
  if (align === 'center') dx = Math.round(x - c.width / 2);
  else if (align === 'right') dx = Math.round(x - c.width + entry.pad);
  else dx = Math.round(x - entry.pad);
  const dy = Math.round(y - entry.pad);
  ctx.drawImage(c, dx, dy);
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function rand(a, b) { return a + Math.random() * (b - a); }
function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
function pad2(n) { return n < 10 ? '0' + n : '' + n; }

/* Converte "#RRGGBB" em [r,g,b] e clareia/escurece. */
function rgbOf(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mixHex(hexA, hexB, t) {
  const a = rgbOf(hexA), b = rgbOf(hexB);
  return 'rgb(' + Math.round(lerp(a[0], b[0], t)) + ',' + Math.round(lerp(a[1], b[1], t)) + ',' + Math.round(lerp(a[2], b[2], t)) + ')';
}

/* --------------------------------------------------------------------------
   Áudio retrô sintetizado (sem arquivos externos)
   -------------------------------------------------------------------------- */
class RetroAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.track = 'title';
    this.step = 0;
    this.nextTime = 0;
    this._timer = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.noiseBuf = null;
    this.sfxCount = 0;
    this.noteCount = 0;
    this.setTrack('title');
    this.buildPatterns();
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.enabled ? 0.62 : 0;
      this.master.connect(ctx.destination);
      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = 0.55;
      this.musicGain.connect(this.master);
      this.sfxGain = ctx.createGain();
      this.sfxGain.gain.value = 0.85;
      this.sfxGain.connect(this.master);
      const len = Math.floor(ctx.sampleRate * 0.5);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
      this.nextTime = ctx.currentTime + 0.08;
      if (this._timer) clearInterval(this._timer);
      this._timer = setInterval(() => this.tick(), 55);
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    } catch (err) {
      this.ctx = null;
      return null;
    }
  }

  setEnabled(on) {
    this.enabled = !!on;
    if (this.master && this.ctx) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(this.enabled ? 0.62 : 0, this.ctx.currentTime, 0.02);
    }
  }

  toggle() { this.setEnabled(!this.enabled); return this.enabled; }

  setTrack(name) {
    if (this.track !== name) { this.track = name; this.step = 0; }
    if (this.ctx) this.nextTime = this.ctx.currentTime + 0.06;
  }

  tone(freq, dur, opts = {}) {
    if (!this.enabled || !this.ctx) return;
    this.noteCount += 1;
    const ctx = this.ctx;
    const t0 = opts.at !== undefined ? opts.at : ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts.type || 'square';
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), t0 + dur);
    const vol = opts.vol === undefined ? 0.16 : opts.vol;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.03, dur));
    osc.connect(gain);
    gain.connect(opts.bus || this.sfxGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  noise(dur, opts = {}) {
    if (!this.enabled || !this.ctx || !this.noiseBuf) return;
    const ctx = this.ctx;
    const t0 = opts.at !== undefined ? opts.at : ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filt = ctx.createBiquadFilter();
    filt.type = opts.type || 'lowpass';
    filt.frequency.setValueAtTime(opts.freq || 1000, t0);
    if (opts.to) filt.frequency.exponentialRampToValueAtTime(Math.max(40, opts.to), t0 + dur);
    filt.Q.value = opts.q || 0.8;
    const gain = ctx.createGain();
    const vol = opts.vol === undefined ? 0.18 : opts.vol;
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.03, dur));
    src.connect(filt); filt.connect(gain); gain.connect(opts.bus || this.sfxGain);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  sfx(name) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    this.sfxCount += 1;
    try {
      switch (name) {
        case 'move': this.tone(620, 0.045, { type: 'square', vol: 0.05 }); break;
        case 'confirm': this.tone(660, 0.07, { type: 'square', vol: 0.10 }); this.tone(990, 0.13, { type: 'square', vol: 0.10, at: ctx.currentTime + 0.07 }); break;
        case 'back': this.tone(420, 0.08, { type: 'square', vol: 0.08, to: 260 }); break;
        case 'deny': this.tone(140, 0.12, { type: 'sawtooth', vol: 0.12 }); this.tone(110, 0.16, { type: 'sawtooth', vol: 0.12, at: ctx.currentTime + 0.09 }); break;
        case 'jump': this.tone(330, 0.12, { type: 'square', vol: 0.08, to: 720 }); break;
        case 'land': this.noise(0.07, { type: 'lowpass', freq: 280, vol: 0.11 }); break;
        case 'light': this.noise(0.055, { type: 'highpass', freq: 900, vol: 0.15 }); this.tone(220, 0.05, { type: 'square', vol: 0.09, to: 120 }); break;
        case 'heavy': this.noise(0.1, { type: 'lowpass', freq: 1500, vol: 0.24, to: 300 }); this.tone(150, 0.11, { type: 'square', vol: 0.16, to: 62 }); break;
        case 'kick': this.noise(0.08, { type: 'bandpass', freq: 700, vol: 0.2 }); this.tone(190, 0.08, { type: 'triangle', vol: 0.14, to: 90 }); break;
        case 'block': this.tone(760, 0.07, { type: 'triangle', vol: 0.16 }); this.tone(1140, 0.1, { type: 'triangle', vol: 0.11, at: ctx.currentTime + 0.025 }); this.noise(0.045, { type: 'highpass', freq: 2200, vol: 0.09 }); break;
        case 'special': this.tone(180, 0.28, { type: 'sawtooth', vol: 0.16, to: 880 }); this.tone(360, 0.28, { type: 'square', vol: 0.06, to: 1400 }); this.noise(0.22, { type: 'bandpass', freq: 600, vol: 0.14, to: 2500 }); break;
        case 'specialHit': this.tone(110, 0.26, { type: 'sawtooth', vol: 0.22, to: 42 }); this.noise(0.25, { type: 'lowpass', freq: 2600, vol: 0.28, to: 180 }); break;
        case 'projectile': this.tone(880, 0.16, { type: 'triangle', vol: 0.1, to: 440 }); this.noise(0.12, { type: 'highpass', freq: 1800, vol: 0.07 }); break;
        case 'ko': this.noise(0.5, { type: 'lowpass', freq: 900, vol: 0.3, to: 80 }); this.tone(98, 0.5, { type: 'sawtooth', vol: 0.2, to: 32 }); break;
        case 'fight': this.tone(440, 0.16, { type: 'square', vol: 0.12 }); this.tone(660, 0.28, { type: 'square', vol: 0.12, at: ctx.currentTime + 0.15 }); break;
        case 'round': this.tone(520, 0.12, { type: 'triangle', vol: 0.1 }); this.tone(390, 0.2, { type: 'triangle', vol: 0.1, at: ctx.currentTime + 0.13 }); break;
        case 'win': [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.22, { type: 'square', vol: 0.1, at: ctx.currentTime + i * 0.11 })); break;
        default: break;
      }
    } catch (err) { /* áudio nunca deve travar o jogo */ }
  }

  buildPatterns() {
    const T = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
    this.T = T;
    this.patterns = {
      title: {
        step: 0.19, bassType: 'triangle', leadType: 'square', bassVol: 0.11, leadVol: 0.055,
        bass: [45,45,45,45, 41,41,41,41, 43,43,43,43, 40,40,40,40],
        lead: [69,0,72,76, 67,0,71,74, 67,0,71,74, 64,0,67,71],
        kick: [1,0,0,0,0,0,1,0, 1,0,0,0,0,0,0,0],
        snare: [0,0,0,0,1,0,0,0, 0,0,0,0,1,0,0,0],
        hat: [1,0,1,0,1,0,1,0, 1,0,1,0,1,0,1,0]
      },
      select: {
        step: 0.135, bassType: 'square', leadType: 'square', bassVol: 0.07, leadVol: 0.05,
        bass: [48,48,55,48, 48,48,55,48, 45,45,52,45, 43,43,50,43],
        lead: [72,76,79,76, 79,76,72,67, 69,72,76,72, 74,71,67,71],
        kick: [1,0,0,1,0,0,1,0, 1,0,0,1,0,0,1,0],
        snare: [0,0,0,0,1,0,0,0, 0,0,0,0,1,0,0,0],
        hat: [1,1,0,1,1,0,1,1, 1,1,0,1,1,0,1,1]
      },
      arena0: {
        step: 0.125, bassType: 'triangle', leadType: 'square', bassVol: 0.12, leadVol: 0.055,
        bass: [38,38,41,38, 38,38,43,41, 36,36,40,36, 36,36,43,41],
        lead: [62,65,69,72, 74,72,69,65, 67,70,74,77, 79,77,74,70,
               62,65,69,72, 74,77,79,81, 79,77,74,72, 69,65,62,65],
        kick: [1,0,0,1,0,0,1,0, 1,0,0,1,0,0,1,0, 1,0,0,1,0,0,1,0, 1,0,0,1,0,1,1,0],
        snare: [0,0,0,0,1,0,0,0, 0,0,0,0,1,0,0,0, 0,0,0,0,1,0,0,0, 0,0,0,0,1,0,1,1],
        hat: [1,0,1,1,0,1,1,0, 1,0,1,1,0,1,1,0, 1,0,1,1,0,1,1,0, 1,0,1,1,0,1,1,1]
      },
      arena1: {
        step: 0.118, bassType: 'sawtooth', leadType: 'triangle', bassVol: 0.09, leadVol: 0.075,
        bass: [45,45,45,45, 48,48,48,48, 43,43,43,43, 50,50,50,50],
        lead: [76,0,79,0, 81,79,76,0, 74,0,76,0, 79,76,74,0,
               76,0,79,0, 84,81,79,0, 74,76,79,81, 83,84,86,0],
        kick: [1,0,0,0,1,0,0,0, 1,0,0,0,1,0,0,0, 1,0,0,0,1,0,0,0, 1,0,0,0,1,0,1,0],
        snare: [0,0,0,0,1,0,0,0, 0,0,0,0,1,0,0,0, 0,0,0,0,1,0,0,0, 0,0,0,0,1,0,0,1],
        hat: [1,1,1,0,1,1,1,0, 1,1,1,0,1,1,1,0, 1,1,1,0,1,1,1,0, 1,1,1,0,1,1,1,1]
      },
      arena2: {
        step: 0.135, bassType: 'triangle', leadType: 'triangle', bassVol: 0.11, leadVol: 0.075,
        bass: [40,40,47,40, 45,45,52,45, 43,43,50,43, 38,38,45,38],
        lead: [76,79,83,88, 86,83,79,76, 78,81,86,90, 88,86,81,78,
               76,79,83,88, 91,88,86,83, 81,83,86,90, 86,83,79,76],
        kick: [1,0,0,0,0,1,0,0, 1,0,0,0,0,1,0,0, 1,0,0,0,0,1,0,0, 1,0,0,1,0,1,0,0],
        snare: [0,0,0,0,1,0,0,0, 0,0,0,0,1,0,0,0, 0,0,0,0,1,0,0,0, 0,0,0,0,1,0,1,0],
        hat: [1,0,1,0,1,0,1,0, 1,0,1,0,1,0,1,0, 1,0,1,0,1,0,1,0, 1,0,1,1,1,0,1,0]
      },
      arena3: {
        step: 0.122, bassType: 'triangle', leadType: 'triangle', bassVol: 0.11, leadVol: 0.07,
        bass: [42,42,45,42, 42,42,49,45, 40,40,44,40, 38,38,45,42],
        lead: [66,69,73,76, 78,76,73,69, 71,74,78,81, 83,81,78,74,
               66,69,73,76, 81,83,85,88, 85,83,81,78, 74,73,71,69],
        kick: [1,0,0,1,0,0,1,0, 1,0,0,1,0,0,1,0, 1,0,0,1,0,0,1,0, 1,0,0,1,0,1,1,0],
        snare: [0,0,0,0,1,0,0,0, 0,0,0,0,1,0,0,0, 0,0,0,0,1,0,0,0, 0,0,0,0,1,0,1,1],
        hat: [1,0,1,0,1,1,0,1, 1,0,1,0,1,1,0,1, 1,0,1,0,1,1,0,1, 1,0,1,1,1,1,0,1]
      },
      arena4: {
        step: 0.13, bassType: 'triangle', leadType: 'sine', bassVol: 0.1, leadVol: 0.065,
        bass: [41,41,48,41, 46,46,53,46, 44,44,51,44, 39,39,46,43],
        lead: [77,81,84,89, 88,84,81,77, 79,82,86,91, 89,86,82,79,
               77,81,84,89, 92,89,86,84, 82,79,77,81, 84,81,79,77],
        kick: [1,0,0,0,1,0,0,0, 1,0,0,0,1,0,0,0, 1,0,0,0,1,0,0,0, 1,0,0,0,1,0,1,0],
        snare: [0,0,0,0,1,0,0,0, 0,0,0,0,1,0,0,0, 0,0,0,0,1,0,0,0, 0,0,0,0,1,0,0,1],
        hat: [1,0,1,0,1,0,0,1, 1,0,1,0,1,0,0,1, 1,0,1,0,1,0,0,1, 1,0,1,0,1,1,0,1]
      },
      victory: {
        step: 0.15, bassType: 'triangle', leadType: 'square', bassVol: 0.11, leadVol: 0.075,
        bass: [48,48,55,48, 53,53,57,53, 50,50,57,50, 55,55,60,55],
        lead: [72,76,79,84, 86,84,79,76, 77,81,84,89, 88,86,84,79,
               72,76,79,84, 86,88,91,88, 86,84,79,76, 79,84,88,91],
        kick: [1,0,0,1,0,0,1,0, 1,0,0,1,0,0,1,0, 1,0,0,1,0,0,1,0, 1,0,1,0,1,0,1,1],
        snare: [0,0,0,0,1,0,0,0, 0,0,0,0,1,0,0,0, 0,0,0,0,1,0,0,0, 0,0,0,0,1,1,1,1],
        hat: [1,0,1,0,1,0,1,0, 1,0,1,0,1,0,1,0, 1,0,1,0,1,0,1,0, 1,0,1,0,1,0,1,0]
      }
    };
  }

  tick() {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    try {
      const ctx = this.ctx;
      const p = this.patterns[this.track] || this.patterns.title;
      const now = ctx.currentTime;
      if (this.nextTime < now) this.nextTime = now + 0.04;
      let guard = 0;
      while (this.nextTime < now + 0.14 && guard++ < 4) {
        const t = this.nextTime;
        const s = this.step;
        const len = p.bass.length;
        const b = p.bass[s % len];
        if (b) {
          this.tone(this.T(b), p.step * 0.92, { type: p.bassType, vol: p.bassVol, at: t, bus: this.musicGain });
          this.tone(this.T(b + 12), p.step * 0.48, { type: 'triangle', vol: p.bassVol * 0.36, at: t, bus: this.musicGain });
        }
        const l = p.lead[s % p.lead.length];
        if (l) this.tone(this.T(l), p.step * 0.85, { type: p.leadType, vol: p.leadVol, at: t, bus: this.musicGain });
        if (p.kick[s % p.kick.length]) this.tone(120, 0.11, { type: 'sine', vol: 0.16, to: 40, at: t, bus: this.musicGain });
        if (p.snare[s % p.snare.length]) this.noise(0.07, { type: 'bandpass', freq: 1700, vol: 0.07, at: t, bus: this.musicGain });
        if (p.hat[s % p.hat.length]) this.noise(0.025, { type: 'highpass', freq: 5200, vol: 0.032, at: t, bus: this.musicGain });
        this.step = (this.step + 1) % 64;
        this.nextTime += p.step;
      }
    } catch (err) { /* silencioso */ }
  }
}
