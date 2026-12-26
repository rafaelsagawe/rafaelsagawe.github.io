'use strict';

/* ==========================================================================
   render.js — cenários 32-bit, efeitos ambientais e utilitários de desenho
   ========================================================================== */

function pxRect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

function pxPoly(g, pts, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
  g.fill();
}

function pxLine(g, x1, y1, x2, y2, color, width) {
  g.strokeStyle = color;
  g.lineWidth = width || 1;
  g.beginPath();
  g.moveTo(Math.round(x1) + 0.5, Math.round(y1) + 0.5);
  g.lineTo(Math.round(x2) + 0.5, Math.round(y2) + 0.5);
  g.stroke();
}

function pxCircle(g, cx, cy, r, color) {
  g.fillStyle = color;
  const rr = r * r;
  for (let y = -Math.ceil(r); y <= Math.ceil(r); y++) {
    const half = Math.floor(Math.sqrt(Math.max(0, rr - y * y)));
    g.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2 + 1, 1);
  }
}

function pxEllipse(g, cx, cy, rx, ry, color) {
  g.fillStyle = color;
  const ryy = ry * ry;
  for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y++) {
    const half = rx * Math.sqrt(Math.max(0, 1 - (y * y) / ryy));
    g.fillRect(Math.round(cx - half), Math.round(cy + y), Math.ceil(half * 2), 1);
  }
}

function ditherRows(g, y, rows, color, offset) {
  g.fillStyle = color;
  for (let r = 0; r < rows; r++) {
    for (let x = (r + (offset || 0)) % 2; x < W; x += 2) g.fillRect(x, y + r, 1, 1);
  }
}

function rng32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash01(n) {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/* Sky bands com transição pontilhada (visual de 32 bits, sem degradê suave). */
function drawBands(g, bands) {
  for (let i = 0; i < bands.length; i++) {
    const [y, h, color] = bands[i];
    pxRect(g, 0, y, W, h, color);
    if (i < bands.length - 1) {
      ditherRows(g, y + h - 3, 3, bands[i + 1][2], i);
    }
  }
}

/* --------------------------------------------------------------------------
   Caches de cenário
   -------------------------------------------------------------------------- */
const STAGE_CACHE = {};
const TITLE_CACHE = {};

function getStageCanvas(i) {
  if (!STAGE_CACHE[i]) {
    const c = makeCanvas(W, H);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    if (i === 0) buildDojo(g);
    else if (i === 1) buildNeon(g);
    else if (i === 2) buildTemple(g);
    else if (i === 3) buildIndianTemple(g);
    else buildBeach(g);
    STAGE_CACHE[i] = c;
  }
  return STAGE_CACHE[i];
}

function getTitleCanvas() {
  if (!TITLE_CACHE.title) {
    const c = makeCanvas(W, H);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    buildTitleBg(g);
    TITLE_CACHE.title = c;
  }
  return TITLE_CACHE.title;
}

/* ------------------------------ DOJO ------------------------------ */
function buildDojo(g) {
  drawBands(g, [
    [0, 24, '#1B123F'], [24, 20, '#2B1854'], [44, 20, '#45205F'],
    [64, 20, '#6A285D'], [84, 20, '#962F54'], [104, 20, '#C44744'],
    [124, 20, '#E76A3D'], [144, 22, '#F59B45']
  ]);

  // Sol gigante com halo em blocos
  pxCircle(g, 284, 114, 40, '#F3A14A');
  pxCircle(g, 284, 114, 36, '#F9BE58');
  pxCircle(g, 284, 114, 30, '#FFE17A');
  pxRect(g, 246, 114, 78, 3, '#F3A14A');
  pxRect(g, 250, 126, 70, 4, '#EE8B47');
  pxRect(g, 255, 140, 60, 5, '#E26D3F');

  // Nuvens em faixas
  const cloud = (x, y, w, c1, c2) => {
    pxRect(g, x, y + 2, w, 4, c1);
    pxRect(g, x + 6, y, w - 16, 2, c2);
    pxRect(g, x - 5, y + 6, w + 6, 2, c1);
    pxRect(g, x + 2, y + 4, w - 4, 2, c2);
  };
  cloud(32, 62, 58, '#7B3564', '#B6526A');
  cloud(134, 82, 46, '#B24A60', '#F3945C');
  cloud(214, 56, 50, '#6B2C60', '#A34666');
  cloud(316, 88, 52, '#DE7354', '#FFC172');

  // Montanhas ao fundo
  pxPoly(g, [[0,170],[0,144],[28,126],[56,140],[92,116],[128,142],[162,124],[198,146],[238,132],[280,148],[320,130],[354,144],[384,134],[384,170]], '#4C225A');
  pxPoly(g, [[0,170],[0,154],[40,138],[78,156],[118,144],[158,160],[208,148],[250,162],[294,150],[334,160],[384,148],[384,170]], '#341A48');
  pxPoly(g, [[92,116],[102,128],[96,128],[104,142],[92,128],[84,132]], '#6D2C64');
  pxPoly(g, [[262,138],[272,148],[266,148],[270,158],[260,148]], '#5B2760');
  // Pássaros
  const bird = (x, y, c) => { pxRect(g, x, y, 2, 1, c); pxRect(g, x + 2, y - 1, 2, 1, c); pxRect(g, x - 2, y - 1, 2, 1, c); };
  bird(154, 62, '#2B153F'); bird(168, 54, '#2B153F'); bird(180, 64, '#3A1B46');

  // Cerejeira à direita
  const bark = '#2A1529', barkL = '#4A2533';
  pxPoly(g, [[358,170],[352,140],[340,122],[322,112],[330,108],[348,118],[360,136],[362,110],[368,92],[374,94],[370,114],[372,138],[380,128],[386,132],[374,148],[380,170]], '#24131F');
  pxLine(g, 360, 160, 357, 130, barkL, 3);
  pxLine(g, 357, 128, 330, 110, barkL, 3);
  pxLine(g, 357, 128, 370, 96, barkL, 2);
  pxLine(g, 372, 140, 384, 122, barkL, 2);
  pxLine(g, 350, 140, 314, 132, barkL, 2);
  const puffs = [
    [310,98,17,'#8C2D58'],[334,82,20,'#A63862'],[360,74,19,'#C94B73'],[380,88,17,'#A63862'],
    [320,110,15,'#6E2450'],[346,104,18,'#B8406B'],[370,110,16,'#8C2D58'],[296,112,12,'#7E2954'],
    [338,68,12,'#DA6487'],[364,88,12,'#EE7F9E'],[316,92,10,'#DD6B8C'],[350,64,9,'#F393AE'],
    [382,72,11,'#D95B82'],[330,118,9,'#D25A80'],[298,126,8,'#A63862']
  ];
  for (const [x, y, r, c] of puffs) pxCircle(g, x, y, r, c);
  for (const [x, y, r, c] of [[336,70,5,'#FF9CB3'],[362,70,6,'#FFB1C3'],[384,84,5,'#FFB1C3'],[318,90,5,'#FF9CB3'],[300,104,4,'#FF9CB3'],[350,96,4,'#FFB1C3'],[368,100,4,'#FFCFD9']]) pxCircle(g, x, y, r, c);
  // Pétalas soltas no cache
  const rr = rng32(77);
  for (let i = 0; i < 20; i++) {
    const x = 280 + rr() * 104, y = 86 + rr() * 78;
    pxRect(g, x, y, rr() < 0.5 ? 2 : 3, 1, rr() < 0.5 ? '#FFB1C3' : '#F58AA2');
  }

  // Dojo à esquerda
  const dojoX = 10;
  // telhado
  pxPoly(g, [[2,110],[62,86],[122,110],[116,118],[62,97],[8,118]], '#24122F');
  pxPoly(g, [[8,106],[62,84],[116,106],[114,110],[62,91],[10,110]], '#3B1B3E');
  pxLine(g, 12, 108, 62, 86, '#5C2C50', 2);
  pxLine(g, 62, 86, 112, 108, '#5C2C50', 2);
  pxRect(g, 18, 112, 90, 5, '#1B0D25');
  // paredes e shoji
  pxRect(g, 26, 117, 74, 51, '#23132B');
  pxRect(g, 32, 121, 20, 38, '#D68B49');
  pxRect(g, 55, 121, 20, 38, '#EDAE5C');
  pxRect(g, 78, 121, 16, 38, '#C97A40');
  for (let i = 0; i < 3; i++) {
    const x = 32 + i * 23;
    pxRect(g, x - 2, 119, 2, 42, '#140B1B');
    pxRect(g, x + (i === 2 ? 16 : 20), 119, 2, 42, '#140B1B');
    pxRect(g, x, 134, i === 2 ? 16 : 20, 2, '#5B2A2E');
    pxRect(g, x, 151, i === 2 ? 16 : 20, 2, '#5B2A2E');
  }
  pxRect(g, 30, 120, 66, 4, '#12091A');
  // pilares
  pxRect(g, 18, 118, 8, 52, '#3B1C2B'); pxRect(g, 18, 118, 3, 52, '#6A332F');
  pxRect(g, 100, 118, 8, 52, '#3B1C2B'); pxRect(g, 100, 118, 3, 52, '#6A332F');
  // varanda e degraus
  pxRect(g, 10, 162, 106, 6, '#3A1D2A'); pxRect(g, 10, 162, 106, 2, '#6B3B35');
  pxRect(g, 16, 168, 96, 5, '#2A1422'); pxRect(g, 22, 173, 84, 4, '#3A1E2B');
  // lanterna pendurada
  pxRect(g, 20, 92, 1, 14, '#241226');
  pxCircle(g, 20, 110, 6, '#351426'); pxCircle(g, 20, 110, 4, '#FF8B4A'); pxCircle(g, 20, 110, 2, '#FFE08A');
  // nome do dojo na placa
  pxRect(g, 46, 102, 34, 12, '#160C20'); pxRect(g, 47, 103, 32, 10, '#2A1730');
  pxRect(g, 51, 106, 24, 2, '#E7A44F'); pxRect(g, 56, 109, 14, 1, '#B5713E');

  // Chão de madeira
  pxRect(g, 0, 168, W, 72, '#5A3A33');
  pxRect(g, 0, 166, W, 3, '#2E1B25');
  pxRect(g, 0, 168, W, 2, '#7A4B3D');
  const rowsY = [180, 194, 211, 230];
  for (const y of rowsY) {
    pxRect(g, 0, y, W, 1, '#3D272B');
    pxRect(g, 0, y + 1, W, 1, '#70473B');
  }
  const seams = [18, 66, 112, 156, 198, 242, 286, 330, 370];
  for (let i = 0; i < seams.length; i++) {
    const xb = seams[i];
    const xt = 192 + (xb - 192) * 0.55;
    pxLine(g, xt, 168, xb, 240, '#3E282C', 1);
    pxLine(g, xt + 1, 168, xb + 1, 240, '#6C463B', 1);
  }
  // reflexo quente do sol
  g.fillStyle = 'rgba(255,176,84,0.10)';
  g.fillRect(246, 170, 76, 70);
  g.fillStyle = 'rgba(255,196,110,0.09)';
  g.fillRect(262, 170, 44, 70);
  g.fillStyle = 'rgba(255,226,150,0.08)';
  g.fillRect(276, 170, 18, 70);
  // marca circular do tatame
  pxEllipse(g, 192, 208, 74, 16, 'rgba(42,22,28,0.28)');
  pxEllipse(g, 192, 207, 66, 13, 'rgba(90,58,51,0)');
  g.strokeStyle = 'rgba(255,205,140,0.18)'; g.lineWidth = 1;
  g.beginPath(); g.ellipse(192, 208, 64, 13, 0, 0, Math.PI * 2); g.stroke();
  // tábuas escuras nas bordas
  pxRect(g, 0, 236, W, 4, '#2D1A22');
  // pétalas no chão
  const r2 = rng32(19);
  for (let i = 0; i < 26; i++) {
    const side = r2() < 0.55;
    const x = side ? 278 + r2() * 100 : 8 + r2() * 90;
    pxRect(g, x, 176 + r2() * 56, 2, 1, r2() < 0.5 ? '#E9829C' : '#B94369');
  }
  // bambus nas laterais
  for (const bx of [0, 6, 377, 383]) {
    pxRect(g, bx, 0, 5, H, '#211326');
    pxRect(g, bx + 1, 0, 1, H, '#52303A');
    for (let y = 22; y < H; y += 34) pxRect(g, bx, y, 5, 2, '#130A18');
  }
  // folhas no canto
  const leaf = (x, y, dx, c) => pxPoly(g, [[x, y], [x + dx, y - 3], [x + dx + 4, y + 1], [x + dx - 1, y + 3]], c);
  leaf(12, 28, 12, '#2D4A3D'); leaf(12, 34, 17, '#3D614C'); leaf(370, 18, -14, '#2D4A3D'); leaf(370, 24, -19, '#3D614C');
}

/* ------------------------------ TELHADO NEON ------------------------------ */
function buildNeon(g) {
  drawBands(g, [
    [0, 26, '#060218'], [26, 26, '#0C0526'], [52, 28, '#160A38'],
    [80, 34, '#21104C'], [114, 32, '#2C135C'], [146, 22, '#391567']
  ]);

  // Estrelas
  const rr = rng32(1337);
  for (let i = 0; i < 70; i++) {
    const x = rr() * W, y = rr() * 126;
    const c = rr() < 0.2 ? '#9BEAF5' : rr() < 0.35 ? '#FFB5DC' : '#D8CFF5';
    pxRect(g, x, y, rr() < 0.25 ? 2 : 1, 1, c);
  }
  // Lua crescente com halo
  pxCircle(g, 314, 50, 25, 'rgba(255,228,150,0.08)');
  pxCircle(g, 314, 50, 19, '#FFE89A');
  pxCircle(g, 321, 44, 17, '#0C0526');
  pxCircle(g, 318, 47, 17, '#10072C');
  // Nuvens finas
  pxRect(g, 24, 44, 64, 2, '#1F1248'); pxRect(g, 40, 42, 36, 2, '#271659');
  pxRect(g, 248, 66, 56, 2, '#1C1044'); pxRect(g, 264, 64, 28, 2, '#28175C');

  // Skyline distante
  const skyline = [
    [0, 46, 96], [22, 38, 78], [58, 26, 108], [82, 36, 86], [116, 30, 118],
    [144, 42, 94], [184, 24, 128], [206, 34, 104], [238, 30, 116], [266, 40, 90],
    [304, 28, 102], [330, 36, 82], [364, 20, 110]
  ];
  const cols = ['#0F0A2D', '#120C34', '#0C0827'];
  for (let i = 0; i < skyline.length; i++) {
    const [x, w, h] = skyline[i];
    const top = 170 - h;
    pxRect(g, x, top, w, h, cols[i % 3]);
    pxRect(g, x, top, w, 2, '#241A55');
    if (i % 3 === 0) { pxRect(g, x + 4, top - 7, 2, 7, '#1B1442'); pxRect(g, x + 11, top - 4, 1, 4, '#1B1442'); }
    if (i % 4 === 1) { pxRect(g, x + 6, top - 5, 10, 5, '#17103C'); pxRect(g, x + 8, top - 8, 6, 3, '#120C34'); }
    const wr = rng32(500 + i * 13);
    for (let wy = top + 7; wy < 164; wy += 6) {
      for (let wx = x + 4; wx < x + w - 3; wx += 6) {
        if (wr() < 0.38) {
          const wc = wr() < 0.15 ? '#FFD23A' : wr() < 0.5 ? '#4BE3F2' : wr() < 0.78 ? '#FF5A9E' : '#FFB86B';
          pxRect(g, wx, wy, 2, 3, wc);
          if (wr() < 0.35) { g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(wx, wy, 2, 5); }
        }
      }
    }
  }

  // Letreiros de neon
  // "STICK" ciano à esquerda
  pxRect(g, 24, 104, 68, 20, '#0A061E');
  pxRect(g, 25, 105, 66, 18, '#110B31');
  pxRect(g, 25, 105, 66, 1, '#36C9E0'); pxRect(g, 25, 122, 66, 1, '#36C9E0');
  pxRect(g, 25, 105, 1, 18, '#36C9E0'); pxRect(g, 90, 105, 1, 18, '#36C9E0');
  drawText(g, 'STICK', 58, 110, { scale: 1, color: '#69ECF7', outline: '#063C52', ow: 1, align: 'center' });
  pxRect(g, 34, 120, 48, 1, '#FF5A9E');

  // "32" rosa/dourado à direita
  pxRect(g, 312, 92, 42, 26, '#0A061E');
  pxRect(g, 313, 93, 40, 24, '#150A34');
  pxRect(g, 313, 93, 40, 1, '#FF5A9E'); pxRect(g, 313, 116, 40, 1, '#FF5A9E');
  pxRect(g, 313, 93, 1, 24, '#FF5A9E'); pxRect(g, 352, 93, 1, 24, '#FF5A9E');
  drawText(g, '32', 333, 99, { scale: 2, color: '#FFE16B', outline: '#5B1B52', ow: 2, align: 'center' });

  // Letreiro vertical "LUTA"
  pxRect(g, 8, 88, 24, 54, '#0A061E');
  pxRect(g, 9, 89, 22, 52, '#150A34');
  pxRect(g, 9, 89, 22, 1, '#FF5A9E'); pxRect(g, 9, 140, 22, 1, '#FF5A9E');
  pxRect(g, 9, 89, 1, 52, '#FF5A9E'); pxRect(g, 30, 89, 1, 52, '#FF5A9E');
  ['L', 'U', 'T', 'A'].forEach((ch, i) => {
    drawText(g, ch, 20, 94 + i * 11, { scale: 1, color: i % 2 ? '#FFE16B' : '#FF7EB6', outline: '#3B123B', ow: 1, align: 'center' });
  });

  // Prédio próximo à esquerda com janelas apagadas
  pxRect(g, 0, 126, 34, 44, '#191340'); pxRect(g, 0, 126, 34, 2, '#34296B');
  for (let y = 134; y < 162; y += 9) for (let x = 5; x < 28; x += 9) pxRect(g, x, y, 4, 5, '#0E0A2A');
  // Prédio próximo à direita
  pxRect(g, 352, 132, 32, 38, '#1B1442'); pxRect(g, 352, 132, 32, 2, '#3B2B74');
  for (let y = 139; y < 162; y += 9) for (let x = 357; x < 378; x += 8) pxRect(g, x, y, 4, 5, y === 148 ? '#FFB85A' : '#0E0A2A');

  // Parapeito / corrimão do telhado
  for (let x = 6; x < W; x += 46) {
    pxRect(g, x, 146, 3, 24, '#151039');
    pxRect(g, x, 146, 1, 24, '#30296B');
  }
  pxRect(g, 0, 144, W, 3, '#2B2760'); pxRect(g, 0, 144, W, 1, '#4C4A93');
  pxRect(g, 0, 156, W, 2, '#1B1647');
  // vasos e ar-condicionado
  pxRect(g, 54, 154, 26, 14, '#221A4D'); pxRect(g, 54, 154, 26, 2, '#39317A');
  for (let i = 0; i < 4; i++) pxRect(g, 58, 158 + i * 2, 18, 1, '#110C30');
  pxRect(g, 298, 154, 24, 14, '#1D1647'); pxRect(g, 298, 154, 24, 2, '#37307A');
  for (let i = 0; i < 4; i++) pxRect(g, 302, 158 + i * 2, 16, 1, '#0F0B2B');

  // Piso do telhado
  pxRect(g, 0, 168, W, 72, '#1F2146');
  pxRect(g, 0, 166, W, 3, '#121230');
  pxRect(g, 0, 168, W, 2, '#4A4D8E');
  pxRect(g, 0, 173, W, 1, '#34386C');
  pxRect(g, 0, 188, W, 1, '#151633');
  pxRect(g, 0, 205, W, 1, '#2E3263');
  pxRect(g, 0, 224, W, 1, '#151633');
  // perspectivas do piso
  const xs = [24, 86, 150, 224, 296, 356];
  for (const xb of xs) {
    const xt = 192 + (xb - 192) * 0.58;
    pxLine(g, xt, 169, xb, 240, '#131432', 1);
    pxLine(g, xt + 1, 169, xb + 1, 240, '#33376B', 1);
  }
  // reflexos de neon no piso
  const refl = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  refl(72, 176, 48, 5, 'rgba(75,227,242,0.13)'); refl(82, 182, 30, 8, 'rgba(75,227,242,0.08)');
  refl(78, 192, 38, 3, 'rgba(75,227,242,0.10)'); refl(84, 198, 22, 9, 'rgba(75,227,242,0.06)');
  refl(280, 176, 44, 4, 'rgba(255,90,158,0.14)'); refl(288, 182, 28, 7, 'rgba(255,90,158,0.09)');
  refl(268, 194, 38, 3, 'rgba(255,226,107,0.12)'); refl(296, 201, 20, 8, 'rgba(255,90,158,0.06)');
  refl(328, 190, 24, 3, 'rgba(255,90,158,0.10)');
  // faixa de alerta no canto
  for (let i = 0; i < 7; i++) {
    pxPoly(g, [[18 + i * 10, 236], [24 + i * 10, 236], [30 + i * 10, 231], [24 + i * 10, 231]], i % 2 ? '#1A173B' : '#E4B52A');
    pxPoly(g, [[350 + i * 6, 236], [354 + i * 6, 236], [360 + i * 6, 231], [356 + i * 6, 231]], i % 2 ? '#1A173B' : '#E4B52A');
  }
  pxRect(g, 0, 236, W, 4, '#0D0B22');
  // antena lateral
  pxRect(g, 370, 60, 2, 86, '#131033'); pxRect(g, 364, 78, 14, 2, '#131033'); pxRect(g, 366, 66, 10, 2, '#131033');
  pxCircle(g, 371, 59, 2, '#FF5A9E');
}

/* ------------------------------ TEMPLO GELADO ------------------------------ */
function snowCap(g, px, py, half, drop, c1, c2) {
  pxPoly(g, [[px - half, py + drop], [px, py], [px + half, py + drop], [px + half * 0.45, py + drop - 2], [px + half * 0.12, py + drop + 2], [px - half * 0.15, py + drop - 1], [px - half * 0.55, py + drop + 1]], c1);
  pxPoly(g, [[px, py], [px + half, py + drop], [px + half * 0.45, py + drop - 2], [px + half * 0.12, py + drop + 2]], c2);
}

function buildTemple(g) {
  drawBands(g, [
    [0, 28, '#7EC3DF'], [28, 28, '#95D2E8'], [56, 30, '#B0E1F0'],
    [86, 30, '#C9ECF5'], [116, 28, '#E0F6FA'], [144, 26, '#F3FCFD']
  ]);

  // Sol pálido
  pxCircle(g, 66, 46, 26, 'rgba(255,255,255,0.35)');
  pxCircle(g, 66, 46, 20, '#E9F8FC');
  pxCircle(g, 66, 46, 16, '#FFFFFF');
  // Nuvens geladas
  const cl = (x, y, w, c1, c2) => {
    pxRect(g, x, y + 2, w, 3, c1); pxRect(g, x + 7, y, w - 18, 2, c2); pxRect(g, x + 3, y + 4, w - 6, 2, c1);
  };
  cl(104, 40, 64, '#E7F7FB', '#FFFFFF');
  cl(214, 64, 52, '#D3EFF7', '#F6FCFE');
  cl(310, 34, 44, '#C7E9F3', '#EDF9FC');

  // Montanhas distantes
  const farPeaks = [[32, 98], [96, 72], [158, 104], [224, 82], [292, 108], [350, 88]];
  pxPoly(g, [[0,170],[0,128],[32,98],[60,124],[96,72],[128,120],[158,104],[188,134],[224,82],[258,126],[292,108],[320,130],[350,88],[384,122],[384,170]], '#8AB9D2');
  // faces iluminadas
  pxPoly(g, [[96,72],[128,120],[108,130],[90,118]], '#A8CEE0');
  pxPoly(g, [[224,82],[258,126],[236,138],[218,120]], '#A8CEE0');
  pxPoly(g, [[350,88],[384,122],[384,142],[340,126]], '#9BC5D9');
  for (const [px, py] of farPeaks) snowCap(g, px, py, 22, 26, '#F2FBFE', '#C8E5F1');
  // Montanhas próximas
  const nearPeaks = [[10, 136], [70, 116], [132, 140], [200, 120], [268, 142], [324, 122], [382, 138]];
  pxPoly(g, [[0,170],[0,146],[24,132],[70,116],[104,140],[132,140],[166,132],[200,120],[236,138],[268,142],[298,134],[324,122],[354,140],[382,138],[384,170]], '#6395B3');
  pxPoly(g, [[70,116],[104,140],[84,150],[60,140]], '#7BAEC8');
  pxPoly(g, [[200,120],[236,138],[216,154],[190,140]], '#7BAEC8');
  for (const [px, py] of nearPeaks) snowCap(g, px, py, 20, 23, '#E9F7FC', '#B4D8E8');

  // Pinheiros congelados à esquerda
  const drawPine = (x, baseY, h, w) => {
    pxRect(g, x - 2, baseY - h * 0.2, 4, h * 0.2, '#35536B');
    for (let i = 0; i < 3; i++) {
      const yy = baseY - h * 0.2 - i * h * 0.23;
      const ww = w * (1 - i * 0.22);
      pxPoly(g, [[x - ww, yy], [x, yy - h * 0.34], [x + ww, yy]], '#3E637D');
      pxPoly(g, [[x - ww, yy], [x, yy - h * 0.34], [x + ww, yy], [x + ww * 0.5, yy - 2], [x, yy - h * 0.25], [x - ww * 0.55, yy - 2]], '#E8F6FB');
      pxPoly(g, [[x, yy - h * 0.34], [x + ww, yy], [x + ww * 0.5, yy - 2], [x, yy - h * 0.25]], '#B9DAE9');
    }
  };
  drawPine(28, 168, 62, 25);
  drawPine(54, 168, 44, 17);
  drawPine(10, 168, 38, 14);

  // Pagode à direita
  pxRect(g, 272, 160, 102, 8, '#2C4B65'); pxRect(g, 272, 160, 102, 2, '#DDEEF5');
  // camada 1
  pxRect(g, 292, 140, 62, 22, '#345B77');
  pxRect(g, 292, 140, 62, 2, '#24445E');
  for (const cx of [292, 308, 326, 344, 351]) pxRect(g, cx, 140, 3, 22, '#24435E');
  pxRect(g, 312, 145, 12, 11, '#FFD27A'); pxRect(g, 315, 145, 1, 11, '#8F5A2C'); pxRect(g, 312, 150, 12, 1, '#8F5A2C');
  pxRect(g, 331, 145, 10, 11, '#F3B663'); pxRect(g, 335, 145, 1, 11, '#8F5A2C');
  // telhado 1
  pxPoly(g, [[276,141],[322,128],[370,141],[363,146],[281,146]], '#294A67');
  pxPoly(g, [[282,140],[322,126],[362,140],[354,137],[322,123],[290,137]], '#EEF9FD');
  pxPoly(g, [[322,128],[370,141],[363,146],[338,140],[322,134]], '#B6D7E7');
  pxRect(g, 277, 146, 91, 2, '#1C3852');
  // camada 2
  pxRect(g, 303, 114, 38, 18, '#3A6480');
  pxRect(g, 305, 119, 10, 9, '#FFD27A'); pxRect(g, 328, 119, 10, 9, '#F3B663');
  pxRect(g, 321, 114, 2, 18, '#25455F');
  pxPoly(g, [[290,115],[322,102],[356,115],[349,120],[297,120]], '#2A4B69');
  pxPoly(g, [[296,114],[322,100],[350,114],[343,111],[322,98],[301,111]], '#F0FAFD');
  pxPoly(g, [[322,102],[356,115],[349,120],[330,112],[322,107]], '#B6D7E7');
  pxRect(g, 291, 120, 65, 2, '#1B3650');
  // camada 3
  pxRect(g, 314, 94, 16, 10, '#3A6480');
  pxRect(g, 318, 96, 8, 7, '#FFE09A');
  pxPoly(g, [[304,96],[322,84],[342,96],[337,100],[309,100]], '#2A4B69');
  pxPoly(g, [[309,95],[322,83],[338,95],[333,92],[322,81],[314,92]], '#F2FBFE');
  // pináculo
  pxRect(g, 321, 74, 2, 12, '#284862');
  pxCircle(g, 322, 73, 2, '#FFD27A');
  pxRect(g, 316, 88, 12, 2, '#1D3A53');

  // Lago congelado / piso
  pxRect(g, 0, 168, W, 72, '#4D7A94');
  pxRect(g, 0, 166, W, 2, '#E4F4F9');
  pxRect(g, 0, 168, W, 2, '#C8E8F2');
  pxRect(g, 0, 170, W, 2, '#8FC2D5');
  pxRect(g, 0, 174, W, 1, '#6DA2BB');
  // reflexos de gelo
  g.fillStyle = 'rgba(244,252,255,0.13)';
  g.fillRect(288, 176, 70, 6); g.fillRect(302, 184, 42, 12); g.fillRect(310, 198, 28, 10); g.fillRect(316, 210, 16, 12);
  g.fillStyle = 'rgba(244,252,255,0.12)';
  g.fillRect(46, 176, 38, 5); g.fillRect(54, 183, 22, 10); g.fillRect(58, 195, 12, 9);
  g.fillStyle = 'rgba(36,74,102,0.22)';
  g.fillRect(0, 181, W, 2); g.fillRect(96, 199, W, 2); g.fillRect(40, 221, W, 2);
  // rachaduras e placas de gelo
  const cracks = [
    [[20,190],[60,184],[86,190],[122,182]], [[122,182],[152,192],[194,184],[228,194]],
    [[228,194],[262,186],[304,192],[350,184],[376,190]],
    [[60,184],[70,206],[52,228]], [[194,184],[182,207],[198,228]], [[262,186],[274,212],[258,230]],
    [[304,192],[330,208],[322,228]], [[122,182],[132,206],[116,222]]
  ];
  for (const pts of cracks) {
    for (let i = 0; i < pts.length - 1; i++) {
      pxLine(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], '#355C77', 1);
      pxLine(g, pts[i][0] + 1, pts[i][1] + 1, pts[i + 1][0] + 1, pts[i + 1][1] + 1, '#9CCEDF', 1);
    }
  }
  // banco de neve nas laterais
  pxPoly(g, [[0,222],[18,216],[42,220],[62,230],[74,240],[0,240]], '#E8F6FB');
  pxPoly(g, [[0,228],[20,222],[40,226],[56,236],[60,240],[0,240]], '#FFFFFF');
  pxPoly(g, [[384,220],[364,214],[340,224],[322,240],[384,240]], '#D4EDF5');
  pxPoly(g, [[384,225],[366,219],[348,228],[334,240],[384,240]], '#F4FCFE');
  // flocos já assentados
  const rr = rng32(909);
  for (let i = 0; i < 24; i++) pxRect(g, rr() * W, 172 + rr() * 12, 2, 1, 'rgba(255,255,255,0.65)');
  pxRect(g, 0, 237, W, 3, '#2A4C66');
}

/* ------------------------------ TEMPLO INDIANO ------------------------------ */
function buildIndianTemple(g) {
  drawBands(g, [
    [0, 26, '#3B1455'], [26, 26, '#72225E'], [52, 28, '#B23A5A'],
    [80, 28, '#DC5F43'], [108, 30, '#F08A3C'], [138, 30, '#F7B955']
  ]);
  // Sol baixo dourado à direita
  pxCircle(g, 326, 52, 21, 'rgba(255,205,110,0.22)');
  pxCircle(g, 326, 52, 15, '#FFD873');
  pxCircle(g, 326, 52, 11, '#FFE9A3');
  // Nuvens roxas finas
  pxRect(g, 30, 44, 72, 3, '#571E52'); pxRect(g, 48, 40, 40, 3, '#7A2A5E');
  pxRect(g, 170, 30, 56, 3, '#5E1E56'); pxRect(g, 186, 26, 30, 3, '#832E60');
  // Colinas distantes
  pxPoly(g, [[0,170],[0,150],[44,138],[96,152],[150,142],[214,154],[272,144],[330,156],[384,148],[384,170]], '#5E2150');

  // Gopuram: torre piramidal em degraus, cheia de pontinhos de estátuas
  const tier = (cx, y, w, h, c, cl) => {
    pxRect(g, cx - w / 2, y, w, h, c);
    pxRect(g, cx - w / 2, y, 3, h, cl);
    pxRect(g, cx - w / 2, y + h - 2, w, 2, '#2A0F22');
    for (let x = cx - w / 2 + 5; x < cx + w / 2 - 4; x += 8) {
      pxRect(g, x, y + 3, 3, 4, '#F5C65C');
      pxRect(g, x, y + h - 8, 3, 4, '#E8A04C');
    }
  };
  const tower = (cx, base, wBottom, tiers, th, cols) => {
    let w = wBottom;
    for (let i = 0; i < tiers; i++) {
      tier(cx, base - (i + 1) * th, w, th, cols[i % cols.length], cols[(i + 1) % cols.length]);
      w -= 15;
    }
    return base - tiers * th;
  };
  // torres distantes nas laterais
  tower(52, 170, 58, 4, 15, ['#6E2758', '#84345F']);
  tower(336, 170, 54, 4, 15, ['#6E2758', '#84345F']);
  // torre principal central
  const topY = tower(192, 170, 118, 6, 19, ['#9C3D2E', '#8A3329', '#B85138']);
  // coroamento: cúpulas douradas e bandeirinhas
  for (const fx of [178, 192, 206]) {
    pxRect(g, fx - 1, topY - 8, 2, 8, '#5A1E2E');
    pxCircle(g, fx, topY - 9, 3, '#FFD23A');
  }
  for (const fx of [168, 216]) pxPoly(g, [[fx, topY - 10], [fx + 11, topY - 6], [fx, topY - 2]], '#FF5A7E');
  // nichos com estátuas claras
  for (const nx of [158, 176, 208, 226]) { pxRect(g, nx, 128, 9, 16, '#F2B45C'); pxRect(g, nx + 1, 129, 7, 14, '#FFD873'); }
  // porta central escura com moldura dourada
  pxRect(g, 178, 138, 28, 32, '#F5C65C');
  pxPoly(g, [[180,170],[180,150],[192,140],[204,150],[204,170]], '#240A20');
  pxRect(g, 190, 150, 4, 20, '#3B1440');

  // Pilares laterais com capitel
  for (const px of [16, 346]) {
    pxRect(g, px, 108, 22, 62, '#8A3B2E');
    pxRect(g, px, 108, 22, 4, '#5A2430'); pxRect(g, px - 3, 104, 28, 6, '#B85138');
    pxRect(g, px + 3, 116, 16, 44, '#A34A36');
    pxRect(g, px + 3, 116, 3, 44, '#C97A52');
    for (let y = 124; y < 160; y += 12) pxRect(g, px + 3, y, 16, 2, '#5A2430');
    pxRect(g, px - 2, 166, 26, 5, '#5A2430');
  }
  // Bandeiras verticais nos postes
  for (const bx of [48, 318]) {
    pxRect(g, bx, 96, 2, 48, '#3B1440');
    pxPoly(g, [[bx + 2, 96], [bx + 16, 100], [bx + 2, 106]], '#FF7A3C');
    pxPoly(g, [[bx + 2, 108], [bx + 14, 112], [bx + 2, 118]], '#FFD23A');
  }
  // Guirlandas de calêndula entre pilares e torre (pontinhos em arco)
  const garland = (x1, y1, x2, y2, sag) => {
    const n = 16;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = x1 + (x2 - x1) * t;
      const y = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag;
      pxCircle(g, x, y, 2, i % 2 ? '#FF9B2E' : '#FFD23A');
      pxRect(g, x - 1, y + 2, 2, 1, '#E8590C');
    }
  };
  garland(30, 112, 140, 118, 14);
  garland(244, 118, 354, 112, 14);

  // Lamparinas de óleo (diyas) nas bordas
  for (const lx of [38, 338]) {
    pxRect(g, lx - 7, 158, 14, 6, '#5A2430');
    pxPoly(g, [[lx - 9, 164], [lx + 9, 164], [lx + 6, 169], [lx - 6, 169]], '#8A3B2E');
    pxPoly(g, [[lx - 2, 150], [lx + 2, 158], [lx, 161]], '#FFC93C');
    pxCircle(g, lx, 163, 3, 'rgba(255,180,60,0.25)');
  }
  // Baldes de pétalas ao pé dos pilares
  for (const bx of [64, 310]) {
    pxRect(g, bx, 160, 12, 9, '#7A2A4E');
    pxRect(g, bx - 1, 158, 14, 3, '#F5C65C');
    pxRect(g, bx + 1, 157, 3, 2, '#FF9B2E'); pxRect(g, bx + 5, 156, 3, 2, '#FF7A5C'); pxRect(g, bx + 8, 157, 3, 2, '#FFD23A');
  }

  // Pátio de pedra avermelhada
  pxRect(g, 0, 168, W, 72, '#8A4636');
  pxRect(g, 0, 166, W, 3, '#2A0F22');
  pxRect(g, 0, 168, W, 2, '#C97A52');
  pxRect(g, 96, 168, 192, 4, '#6E3529');
  for (const y of [182, 198, 216, 234]) {
    pxRect(g, 0, y, W, 1, '#5E2A24');
    pxRect(g, 0, y + 1, W, 1, '#A55A44');
  }
  for (const xb of [28, 86, 150, 234, 298, 356]) {
    const xt = 192 + (xb - 192) * 0.58;
    pxLine(g, xt, 169, xb, 240, '#5E2A24', 1);
    pxLine(g, xt + 1, 169, xb + 1, 240, '#9C5240', 1);
  }
  pxRect(g, 0, 237, W, 3, '#3B1A20');
  // Rangoli no centro do pátio: anel de pontinhos coloridos
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const x = 192 + Math.cos(a) * 68, y = 206 + Math.sin(a) * 13;
    pxRect(g, x, y, 2, 2, i % 3 === 0 ? '#FFD23A' : i % 3 === 1 ? '#FF8A5C' : '#FFF3D6');
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    pxRect(g, 192 + Math.cos(a) * 40, 206 + Math.sin(a) * 8, 2, 1, '#FF7A9E');
  }
  pxCircle(g, 192, 206, 3, '#FFD23A');
  // Pétalas espalhadas (longe do centro de luta)
  const rrI = rng32(314);
  for (let i = 0; i < 22; i++) {
    const side = rrI() < 0.5;
    const x = side ? 8 + rrI() * 100 : 276 + rrI() * 100;
    pxRect(g, x, 176 + rrI() * 54, 2, 1, rrI() < 0.5 ? '#FF9B2E' : '#FFD23A');
  }
}

/* ------------------------------ PRAIA ------------------------------ */
function buildBeach(g) {
  drawBands(g, [
    [0, 30, '#2E7FD1'], [30, 30, '#4A9BE0'], [60, 30, '#6FB3E8'],
    [90, 26, '#9CCDEE'], [116, 24, '#C4E6F5'], [140, 28, '#DFF4F4']
  ]);
  // Sol com raios em blocos
  pxCircle(g, 52, 40, 27, 'rgba(255,230,140,0.35)');
  pxCircle(g, 52, 40, 19, '#FFE873');
  pxCircle(g, 52, 40, 14, '#FFFBEB');
  for (const [rx, ry, rw, rh] of [[18, 10, 3, 9], [34, 2, 3, 10], [64, 4, 3, 9], [78, 14, 8, 3], [10, 30, 9, 3]]) {
    pxRect(g, rx, ry, rw, rh, '#FFE873');
  }
  // Nuvens brancas fofas
  const cloudW = (x, y, w) => {
    pxCircle(g, x + 10, y, 9, '#FFFFFF'); pxCircle(g, x + w / 2, y - 4, 12, '#FFFFFF');
    pxCircle(g, x + w - 10, y, 9, '#FFFFFF');
    pxRect(g, x, y, w, 8, '#FFFFFF');
    pxRect(g, x + 2, y + 7, w - 4, 2, '#BFE3F2');
  };
  cloudW(120, 42, 62); cloudW(252, 26, 52); cloudW(196, 66, 44);
  // Gaivotas
  const gull = (x, y) => { pxRect(g, x - 5, y, 5, 1, '#1F4E79'); pxRect(g, x + 1, y - 2, 5, 1, '#1F4E79'); pxRect(g, x - 1, y - 1, 2, 2, '#1F4E79'); };
  gull(150, 30); gull(168, 38); gull(318, 52);

  // Veleiro à esquerda no mar
  pxPoly(g, [[62, 130], [96, 130], [90, 138], [68, 138]], '#8A4A2B');
  pxRect(g, 78, 104, 2, 26, '#5E3319');
  pxPoly(g, [[80, 106], [80, 128], [94, 128]], '#FFFFFF');
  pxPoly(g, [[76, 110], [76, 128], [66, 128]], '#FFD23A');
  pxRect(g, 66, 131, 24, 2, '#BFE3F2');

  // Ilha com palmeira à direita
  pxPoly(g, [[292, 140], [312, 128], [352, 126], [384, 134], [384, 142], [292, 142]], '#3E8A5F');
  pxPoly(g, [[292, 140], [312, 128], [330, 130], [306, 142]], '#57A878');
  pxRect(g, 346, 108, 3, 20, '#6B4423');
  for (const [dx, dy] of [[-14, -4], [-8, -9], [6, -10], [13, -5], [-15, 2], [14, 2]]) {
    pxLine(g, 347, 108, 347 + dx, 108 + dy, '#2E7A4A', 2);
  }

  // Mar em faixas com ondinhas
  pxRect(g, 0, 140, W, 28, '#1F7FA8');
  pxRect(g, 0, 140, W, 2, '#5FB6D4');
  pxRect(g, 0, 152, W, 2, '#2E93BC');
  pxRect(g, 0, 163, W, 3, '#4AA8C8');
  const rrW = rng32(42);
  for (let i = 0; i < 30; i++) {
    const x = rrW() * W, y = 144 + Math.floor(rrW() * 20);
    pxRect(g, x, y, rrW() < 0.4 ? 7 : 4, 1, rrW() < 0.5 ? '#BFEAF5' : '#7CD0E8');
  }
  // Espuma da margem
  for (let x = 0; x < W; x += 14) {
    const y = 166 + Math.sin(x * 0.11) * 2;
    pxRect(g, x, y, 10, 2, '#FFFFFF');
    pxRect(g, x + 3, y + 2, 6, 1, '#DFF6FA');
  }

  // Areia (tom médio para não apagar o lutador amarelo)
  pxRect(g, 0, 168, W, 72, '#D9A860');
  pxRect(g, 0, 168, W, 2, '#F2CD8A');
  pxRect(g, 0, 170, W, 3, '#C99247');
  for (const y of [186, 204, 224]) {
    pxRect(g, 0, y, W, 1, '#B9853F');
    pxRect(g, 0, y + 1, W, 1, '#E8BC74');
  }
  const rrS = rng32(808);
  for (let i = 0; i < 40; i++) pxRect(g, rrS() * W, 174 + rrS() * 60, 1, 1, rrS() < 0.5 ? '#C99247' : '#F2CD8A');
  // Pegadas
  for (const [fx, fy] of [[70, 196], [86, 206], [104, 196], [292, 200], [308, 210], [326, 200]]) {
    pxEllipse(g, fx, fy, 3, 2, '#B9853F');
  }
  // Conchas e estrela do mar
  for (const [cx, cy, c] of [[120, 216, '#FF9DB4'], [252, 222, '#FFF3D6'], [44, 228, '#FFB4C2']]) {
    pxCircle(g, cx, cy, 3, c); pxRect(g, cx - 2, cy - 1, 4, 1, '#E87A9E');
  }
  const star = (cx, cy) => {
    pxRect(g, cx - 1, cy - 6, 3, 13, '#F08A3C'); pxRect(g, cx - 6, cy - 1, 13, 3, '#F08A3C');
    pxPoly(g, [[cx - 6, cy + 5], [cx, cy + 1], [cx - 3, cy + 7]], '#F08A3C');
    pxPoly(g, [[cx + 6, cy + 5], [cx, cy + 1], [cx + 3, cy + 7]], '#F08A3C');
  };
  star(262, 208);
  {
    // Prancha de surfe fincada na areia, à direita
    pxRect(g, 322, 178, 8, 44, '#FF5A7E');
    pxRect(g, 322, 178, 3, 44, '#FFB4C2');
    pxRect(g, 324, 186, 4, 3, '#FFD23A'); pxRect(g, 324, 202, 4, 3, '#4AE3F2');
    pxPoly(g, [[322, 178], [326, 172], [330, 178]], '#FF5A7E');
  }
  // Balde rosa à esquerda
  pxPoly(g, [[36, 214], [50, 214], [48, 226], [38, 226]], '#FF6CA8');
  pxRect(g, 35, 212, 16, 3, '#FFB4C2');
  pxPoly(g, [[37, 212], [43, 204], [49, 212]], '#2E93BC');

  // Guarda-sol listrado na esquerda
  pxLine(g, 20, 118, 30, 170, '#8A4A2B', 2);
  pxPoly(g, [[0, 122], [32, 98], [64, 122], [52, 126], [32, 112], [12, 126]], '#E23B4E');
  pxPoly(g, [[14, 120], [32, 102], [50, 120], [42, 122], [32, 110], [22, 122]], '#FFF6E8');
  pxRect(g, 31, 94, 2, 6, '#8A4A2B');
  pxRect(g, 30, 124, 4, 4, '#FFD23A');

  // Palmeiras nas duas bordas
  const palm = (bx, topY, lean) => {
    for (let i = 0; i < 7; i++) {
      const x = bx + Math.round(lean * i * i * 0.12);
      const y = 172 - i * 11;
      pxRect(g, x - 2, y - 10, 5, 11, i % 2 ? '#8A5A33' : '#A8743F');
    }
    const tx = bx + Math.round(lean * 6), ty = 172 - 7 * 11;
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const fx2 = tx + dir * (4 + i * 6);
        const fy2 = ty - 4 - Math.sin(i * 0.7) * 9 + i * 2;
        pxLine(g, tx, ty, fx2, fy2, i % 2 ? '#2E7A4A' : '#3E9A5F', 2);
      }
    }
    pxCircle(g, tx - 4, ty + 2, 3, '#6B4423');
    pxCircle(g, tx + 4, ty + 3, 3, '#8A5A33');
  };
  palm(372, 60, -1);
  palm(8, 66, 1);
  pxRect(g, 0, 237, W, 3, '#9A6C30');
}

/* ------------------------------ TELA DE TÍTULO ------------------------------ */
function buildTitleBg(g) {
  drawBands(g, [
    [0, 30, '#0C061F'], [30, 26, '#160B34'], [56, 26, '#28124B'],
    [82, 26, '#421858'], [108, 24, '#662056'], [132, 24, '#91304D'],
    [156, 26, '#C24A3F'], [182, 24, '#EC7D3D']
  ]);
  // Sol grande atrás do menu
  pxCircle(g, 192, 168, 60, '#E5793D');
  pxCircle(g, 192, 168, 54, '#F6A64A');
  pxCircle(g, 192, 168, 45, '#FFD36B');
  for (const y of [162, 172, 184]) pxRect(g, 130, y, 124, 3, '#E5793D');
  pxRect(g, 192, 0, 1, 240, 'rgba(255,255,255,0.0)');

  // Estrelas
  const rr = rng32(2024);
  for (let i = 0; i < 52; i++) pxRect(g, rr() * W, rr() * 120, rr() < 0.25 ? 2 : 1, 1, rr() < 0.25 ? '#7AD2FF' : '#E8DDFF');
  // Nuvens
  pxRect(g, 16, 74, 84, 3, '#351750'); pxRect(g, 34, 71, 48, 3, '#4B1D5D');
  pxRect(g, 282, 62, 76, 3, '#351750'); pxRect(g, 302, 59, 40, 3, '#4B1D5D');
  pxRect(g, 70, 116, 72, 3, '#8A2B52'); pxRect(g, 250, 108, 68, 3, '#8A2B52');

  // Skyline / dojô distante
  pxPoly(g, [[0,208],[0,168],[28,154],[56,170],[90,150],[122,172],[156,158],[192,176],[230,160],[266,174],[302,152],[334,170],[360,158],[384,174],[384,208]], '#28113C');
  // Silhuetas de prédios e torii
  const rr2 = rng32(55);
  for (let i = 0; i < 17; i++) {
    const x = -10 + i * 24 + rr2() * 6;
    const h = 26 + rr2() * 38;
    pxRect(g, x, 208 - h, 20, h, i % 2 ? '#1A0D2D' : '#1F1036');
    for (let k = 0; k < 3; k++) if (rr2() < 0.55) pxRect(g, x + 4 + (k % 2) * 8, 208 - h + 7 + k * 9, 3, 4, rr2() < 0.5 ? '#FFCF6B' : '#FF7E8D');
  }
  // torii à esquerda
  const tx = 36;
  pxRect(g, tx, 148, 5, 60, '#180C29'); pxRect(g, tx + 52, 148, 5, 60, '#180C29');
  pxRect(g, tx - 12, 145, 82, 6, '#180C29'); pxRect(g, tx - 6, 154, 70, 4, '#180C29');
  pxRect(g, tx - 16, 141, 90, 4, '#2D153D');
  pxLine(g, tx + 14, 147, tx + 42, 147, '#4A1E4C', 1);

  // Piso da arena
  pxRect(g, 0, 206, W, 34, '#1A102C');
  pxRect(g, 0, 204, W, 3, '#0C0618');
  pxRect(g, 0, 207, W, 2, '#3B2152');
  for (let y = 218; y < 240; y += 11) pxRect(g, 0, y, W, 1, '#2A173F');
  for (let i = 0; i < 8; i++) {
    const xb = 20 + i * 52;
    pxLine(g, 192 + (xb - 192) * 0.58, 208, xb, 240, '#2C1841', 1);
  }
  g.fillStyle = 'rgba(255,190,100,0.08)'; g.fillRect(130, 208, 124, 32);
  // cantos escuros
  pxRect(g, 0, 0, W, 2, '#06020F'); pxRect(g, 0, 238, W, 2, '#08030F');
}

/* --------------------------------------------------------------------------
   Efeitos ambientais animados
   -------------------------------------------------------------------------- */
function drawStageFx(g, stageIndex, layer) {
  const t = game.flowTime;
  if (stageIndex === 0) {
    // Pétalas de cerejeira ao vento
    if (layer === 'back') {
      for (let i = 0; i < 16; i++) {
        const sp = 0.35 + hash01(i * 3.1) * 0.5;
        const x = ((t * sp + hash01(i * 7.7) * 420) % 420) - 18;
        const y = 58 + hash01(i * 9.3) * 122 + Math.sin(t * 0.035 + i) * 8;
        pxRect(g, 400 - x, y, i % 3 === 0 ? 3 : 2, 1, i % 3 === 0 ? '#FFB4C2' : '#F58AA2');
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const sp = 0.7 + hash01(i * 5.3) * 0.45;
        const x = ((t * sp + hash01(i * 2.1 + 9) * 430) % 430) - 20;
        const y = 150 + hash01(i * 4.4) * 84 + Math.sin(t * 0.05 + i * 2) * 5;
        pxRect(g, 398 - x, y, 3, 1, i % 2 ? '#FFC2CE' : '#F58AA2');
      }
    }
  } else if (stageIndex === 1) {
    // Motes de neon subindo
    const count = layer === 'back' ? 14 : 5;
    for (let i = 0; i < count; i++) {
      const speed = 0.18 + hash01(i * 6.1 + (layer === 'back' ? 0 : 50)) * 0.26;
      const x = hash01(i * 8.7 + (layer === 'back' ? 2 : 70)) * W;
      const y = 200 - ((t * speed + hash01(i * 3.3) * 210) % 210);
      const c = i % 3 === 0 ? '#FF6CA8' : i % 3 === 1 ? '#66E9F5' : '#FFE16B';
      if (Math.sin(t * 0.07 + i * 1.7) > -0.4) pxRect(g, x + Math.sin(t * 0.02 + i) * 5, y, i % 2 ? 2 : 1, i % 2 ? 2 : 1, c);
    }
    if (layer === 'back') {
      // Varredura suave de refletor
      const sx = 192 + Math.sin(t * 0.012) * 130;
      g.fillStyle = 'rgba(75,227,242,0.035)';
      g.beginPath(); g.moveTo(sx, 170); g.lineTo(sx - 44, 0); g.lineTo(sx - 20, 0); g.closePath(); g.fill();
      // Pisca-pisca dos letreiros
      if (Math.sin(t * 0.11) > 0.82) { pxRect(g, 26, 106, 64, 1, '#B8FAFF'); }
      if (Math.sin(t * 0.075 + 2) > 0.86) { pxRect(g, 315, 95, 36, 1, '#FF9DCC'); }
    }
  } else if (stageIndex === 2) {
    // Neve caindo
    const count = layer === 'back' ? 34 : 14;
    for (let i = 0; i < count; i++) {
      const seed = i + (layer === 'back' ? 0 : 60);
      const speed = 0.45 + hash01(seed * 2.7) * 0.65;
      const drift = Math.sin(t * 0.025 + i * 1.3) * (5 + (i % 4) * 3);
      const x = (hash01(seed * 5.1) * (W + 40) + drift + 20) % (W + 40) - 20;
      const y = ((t * speed + hash01(seed * 8.3) * 250) % 250) - 6;
      const size = layer === 'front' && i % 3 === 0 ? 2 : 1;
      g.fillStyle = layer === 'front' ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.72)';
      g.fillRect(Math.round(x), Math.round(y), size, size);
    }
    if (layer === 'back') {
      for (let i = 0; i < 6; i++) {
        const x = 34 + hash01(i * 9.2) * 310, y = 180 + hash01(i * 3.8) * 42;
        if (Math.sin(t * 0.06 + i * 2.2) > 0.85) { pxRect(g, x, y, 2, 1, '#FFFFFF'); pxRect(g, x + 1, y - 1, 1, 3, '#C9F1FF'); }
      }
    }
  } else if (stageIndex === 3) {
    // Pétalas de calêndula e incenso subindo no templo indiano
    const count = layer === 'back' ? 12 : 6;
    for (let i = 0; i < count; i++) {
      const seed = i + (layer === 'back' ? 0 : 40);
      const speed = 0.30 + hash01(seed * 3.7) * 0.45;
      const x = ((hash01(seed * 6.3) * (W + 30) + t * speed + Math.sin(t * 0.02 + i) * 6) % (W + 30)) - 15;
      const y = 30 + hash01(seed * 9.1) * 190 + Math.sin(t * 0.03 + i * 1.4) * (layer === 'front' ? 10 : 6);
      if (layer === 'back' && i % 3 === 0) {
        pxRect(g, x, y - ((t * 0.15 + i * 17) % 40), 1, 3, 'rgba(255,220,170,0.55)');
      } else {
        pxRect(g, x, y, i % 3 === 0 ? 3 : 2, 1, i % 2 ? '#FFB03A' : '#FFD23A');
      }
    }
    if (layer === 'front') {
      // Chama das lamparinas tremendo no ritmo do jogo
      for (const lx of [38, 338]) {
        const f = Math.sin(t * 0.21 + lx) > 0 ? 1 : 0;
        pxPoly(g, [[lx - 2, 152 - f], [lx + 2, 152 - f], [lx, 147 - f]], '#FFE873');
        pxCircle(g, lx, 160, 4 + f, 'rgba(255,180,60,0.16)');
      }
    }
  } else if (stageIndex === 4) {
    // Praia: espuma da margem se arrastando e brilhos na água
    if (layer === 'back') {
      const off = Math.sin(t * 0.045) * 4;
      for (let x = -6; x < W; x += 16) {
        const y = 164 + off + Math.sin(x * 0.15 + t * 0.03) * 1.5;
        pxRect(g, x, y, 11, 2, 'rgba(255,255,255,0.85)');
      }
      for (let i = 0; i < 8; i++) {
        const x = hash01(i * 7.3 + 3) * W, y = 143 + hash01(i * 4.1 + 8) * 20;
        if (Math.sin(t * 0.06 + i * 2.1) > 0.55) pxRect(g, x, y, 3, 1, '#DFF6FA');
      }
      // Gaivotas cruzando o céu
      for (let i = 0; i < 3; i++) {
        const x = ((t * (0.5 + hash01(i * 5) * 0.3) + hash01(i * 11) * 420) % 430) - 20;
        const y = 34 + i * 14 + Math.sin(t * 0.05 + i * 2) * 4;
        pxRect(g, x - 5, y, 5, 1, '#1F4E79'); pxRect(g, x + 1, y - 2, 5, 1, '#1F4E79');
      }
    } else {
      // Brilho quente subindo da areia em raios curtos
      for (let i = 0; i < 5; i++) {
        const x = hash01(i * 9.7 + 60) * W, y = 150 + hash01(i * 3.3 + 20) * 80;
        if (Math.sin(t * 0.08 + i * 1.9) > 0.7) pxRect(g, x, y, 2, 1, '#FFF3D6');
      }
    }
  }
}
