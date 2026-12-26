'use strict';

/* ==========================================================================
   screens.js — telas de título, como jogar, seleção, VS, vitória e pausa
   ========================================================================== */

const TITLE_ITEMS = ['1 JOGADOR', '2 JOGADORES', 'COMO JOGAR'];
const TITLE_DESC = [
  'Modo Arcade: enfrente 5 rivais em sequência.',
  'Dois jogadores no mesmo teclado. Que vença o melhor!',
  'Controles, defesa, especiais e combos.'
];
const VICTORY_ITEMS = ['REVANCHE', 'TROCAR LUTADOR', 'TELA INICIAL'];

function getVictoryItems() {
  if (game.mode === 1 && game.arcade && game.arcade.active) {
    if (game.matchWinner === 0) {
      return [game.arcade.finished ? 'NOVO ARCADE' : 'PRÓXIMA LUTA', 'TROCAR LUTADOR', 'TELA INICIAL'];
    }
    return ['CONTINUAR', 'TROCAR LUTADOR', 'TELA INICIAL'];
  }
  return VICTORY_ITEMS;
}
const PAUSE_ITEMS = ['CONTINUAR', 'REINICIAR LUTA', 'TROCAR LUTADOR', 'SAIR PARA O TITULO'];

function addClick(x, y, w, h, action) {
  game.uiClickables.push({ x, y, w, h, action, phase: game.phase, paused: !!game.paused });
}

function uiPanel(g, x, y, w, h, accent) {
  pxRect(g, x, y, w, h, 'rgba(11,6,23,0.92)');
  pxRect(g, x, y, w, 1, '#4A317E');
  pxRect(g, x, y + h - 1, w, 1, '#05030B');
  pxRect(g, x, y, 1, h, '#33205C');
  pxRect(g, x + w - 1, y, 1, h, '#33205C');
  if (accent) pxRect(g, x, y, 3, h, accent);
}

function keyCap(g, label, x, y, fill) {
  const w = Math.max(13, label.length * 6 + 7);
  pxRect(g, x, y + 1, w, 12, '#7A6999');
  pxRect(g, x, y, w, 12, fill || '#F4E8CC');
  pxRect(g, x, y, w, 1, '#FFFFFF');
  drawText(g, label, x + Math.floor((w - 1) / 2), y + 2, { scale: 1, color: '#1A0E02', outline: null, ow: 0, align: 'center' });
  return w;
}

/** items: [{key, label}] ou [{label}] ; y = topo dos keycaps. */
function keyRow(g, x, y, items) {
  let cx = x;
  for (const it of items) {
    if (it.key) { cx += keyCap(g, it.key, cx, y) + 4; }
    if (it.label) {
      drawText(g, it.label, cx, y + 2, { scale: 1, color: '#F1E6FF', outline: null, ow: 0 });
      cx += textWidth(it.label) + 9;
    }
  }
}

/* --------------------------------------------------------------------------
   Ações de menu
   -------------------------------------------------------------------------- */
function activateTitle(i) {
  if (game.phase !== 'title') return;
  if (i === 0) beginMode(1);
  else if (i === 1) beginMode(2);
  else { game.phase = 'howto'; audio.sfx('confirm'); clearInputState(); }
}

function activateVictory(i) {
  if (game.phase !== 'victory') return;
  if (i === 0) {
    if (game.mode === 1 && game.arcade && game.arcade.active && game.matchWinner === 0) {
      nextArcadeFight();
    } else {
      rematch();
    }
  } else if (i === 1) { audio.sfx('confirm'); beginMode(game.mode); }
  else { audio.sfx('back'); goTitle(); }
}

function activatePause(i) {
  if (!game.paused) return;
  game.pauseIndex = i;
  pauseConfirm();
}

/* --------------------------------------------------------------------------
   TELA DE TÍTULO
   -------------------------------------------------------------------------- */
function drawTitle(g) {
  g.drawImage(getTitleCanvas(), 0, 0);
  const t = game.titleTime;

  // brilho do sol pulsando em blocos
  const pulse = Math.sin(t * 0.05) > 0 ? 0.07 : 0.02;
  g.fillStyle = 'rgba(255,225,150,' + pulse + ')';
  g.fillRect(150, 120, 84, 6); g.fillRect(162, 126, 60, 6); g.fillRect(174, 132, 36, 4);

  // estrelas piscando
  for (let i = 0; i < 9; i++) {
    if ((Math.floor(t * 0.04) + i * 3) % 5 === 0) {
      const x = 14 + hash01(i * 4.1) * 356, y = 6 + hash01(i * 7.3) * 86;
      pxRect(g, x, y, 2, 1, '#FFF3C4'); pxRect(g, x, y - 1, 1, 3, '#FFF3C4');
    }
  }

  // sticks de demonstração nas laterais
  drawShadow(g, 48, 229, 1, 0.35);
  drawShadow(g, 336, 229, 1, 0.35);
  const bobA = poseBase(t * 0.9);
  const poseB = poseGuard({ animTime: t });
  drawStickPose(g, 48, 230, 1, ROSTER[0], bobA, { scale: 1.04, t });
  drawStickPose(g, 336, 230, -1, ROSTER[1], poseB, { scale: 1.04, t });

  // logotipo
  drawText(g, 'STICK', 178, 4, { scale: 6, color: GOLD, outline: INK, ow: 3, align: 'center', shadow: { color: '#8F1C1C', x: 3, y: 3 } });
  drawText(g, 'FIGHT', 178, 47, { scale: 6, color: WHITE, outline: INK, ow: 3, align: 'center', shadow: { color: '#5B2A99', x: 3, y: 3 } });

  // selo "ALPHA 32" inclinado
  g.save();
  g.translate(316, 62);
  g.rotate(-0.13);
  pxRect(g, -53, -15, 106, 30, INK);
  pxRect(g, -51, -13, 102, 26, CYAN);
  pxRect(g, -51, -13, 102, 3, '#C4FAFF');
  pxRect(g, -51, 9, 102, 4, '#1C93AC');
  drawText(g, 'ALPHA 32', 0, -9, { scale: 2, color: '#08202B', outline: null, ow: 0, align: 'center' });
  g.restore();

  // faixa com a tagline
  pxRect(g, 54, 100, 276, 14, 'rgba(9,5,19,0.9)');
  pxRect(g, 54, 100, 276, 1, GOLD);
  pxRect(g, 54, 113, 276, 1, '#6B4A12');
  drawText(g, 'LUTA DE PALITOS EM 32 BITS', 192, 102, { scale: 1, color: '#FFE9C8', outline: '#08040F', ow: 1, align: 'center' });

  // painel do menu
  pxRect(g, 84, 116, 216, 82, 'rgba(9,5,19,0.88)');
  pxRect(g, 84, 116, 216, 2, GOLD);
  pxRect(g, 84, 196, 216, 2, GOLD);
  pxRect(g, 84, 118, 216, 1, '#6B4A12');
  pxRect(g, 84, 195, 216, 1, '#6B4A12');

  for (let i = 0; i < TITLE_ITEMS.length; i++) {
    const y = 122 + i * 23;
    const sel = game.titleIndex === i;
    const label = TITLE_ITEMS[i];
    const w = textWidth(label, 2);
    if (sel) {
      const alpha = 0.16 + 0.06 * Math.sin(t * 0.16);
      g.fillStyle = 'rgba(255,210,58,' + alpha.toFixed(3) + ')';
      g.fillRect(96, y - 2, 192, 20);
    }
    drawText(g, label, 192, y, {
      scale: 2, color: sel ? GOLD : '#E8DBF6', outline: '#08040F', ow: 2, align: 'center',
      shadow: sel ? { color: '#7E1B1B', x: 2, y: 2 } : null
    });
    if (sel) {
      const b = Math.round(Math.sin(t * 0.16) * 2);
      drawText(g, '>', 192 - w / 2 - 16 + b, y, { scale: 2, color: GOLD, outline: '#08040F', ow: 2, shadow: { color: '#7E1B1B', x: 2, y: 2 } });
      drawText(g, '<', 192 + w / 2 + 16 - b, y, { scale: 2, color: GOLD, outline: '#08040F', ow: 2, shadow: { color: '#7E1B1B', x: 2, y: 2 } });
    }
    addClick(90, y - 3, 204, 22, ((idx) => () => { if (game.titleIndex === idx) activateTitle(idx); else { game.titleIndex = idx; audio.sfx('move'); } })(i));
  }

  pxRect(g, 27, 199, 330, 11, 'rgba(9,5,19,0.82)');
  drawText(g, TITLE_DESC[game.titleIndex], 192, 199, { scale: 1, color: '#E3D5F6', outline: '#08040F', ow: 1, align: 'center' });

  // rodapé e status
  drawText(g, 'ENTER / ESPAÇO: ESCOLHER', 192, 225, { scale: 1, color: '#FFF1D0', outline: '#08040F', ow: 1, align: 'center' });
  drawText(g, 'V1.0', 10, 8, { scale: 1, color: '#CBBBE6', outline: '#08040F', ow: 1 });
  drawText(g, audio.enabled ? 'SOM: LIGADO (M)' : 'SOM: DESLIGADO (M)', 374, 8, { scale: 1, color: audio.enabled ? '#9BE9F4' : '#9A8AB5', outline: '#08040F', ow: 1, align: 'right' });
  addClick(284, 4, 94, 15, () => toggleSound());
}

/* --------------------------------------------------------------------------
   COMO JOGAR
   -------------------------------------------------------------------------- */
function drawHowto(g) {
  g.drawImage(getTitleCanvas(), 0, 0);
  g.fillStyle = 'rgba(8,4,18,0.84)';
  g.fillRect(0, 0, W, H);

  drawText(g, 'COMO JOGAR', 192, 8, { scale: 3, color: GOLD, outline: INK, ow: 2, align: 'center', shadow: { color: '#7E1B1B', x: 2, y: 2 } });

  // Jogador 1
  uiPanel(g, 14, 36, 356, 46, '#E23B2E');
  drawText(g, 'JOGADOR 1', 24, 40, { scale: 1, color: '#FF9B8F', outline: null, ow: 0 });
  drawText(g, 'W A S D + J K L U', 362, 40, { scale: 1, color: '#7B6A97', outline: null, ow: 0, align: 'right' });
  keyRow(g, 24, 52, [{ key: 'W', label: 'PULAR' }, { key: 'A', label: '' }, { key: 'S', label: 'AGACHAR / DEFENDER' }, { key: 'D', label: 'ANDAR' }]);
  keyRow(g, 24, 66, [{ key: 'J', label: 'LEVE' }, { key: 'K', label: 'FORTE' }, { key: 'L', label: 'CHUTE' }, { key: 'U', label: 'ESPECIAL' }]);

  // Jogador 2
  uiPanel(g, 14, 86, 356, 46, '#4BE3F2');
  drawText(g, 'JOGADOR 2', 24, 90, { scale: 1, color: '#9BEEF8', outline: null, ow: 0 });
  drawText(g, 'SETAS + 1 2 3 5', 362, 90, { scale: 1, color: '#7B6A97', outline: null, ow: 0, align: 'right' });
  keyRow(g, 24, 102, [{ key: 'CIMA', label: 'PULAR' }, { key: 'BAIXO', label: 'AGACHAR / DEFENDER' }, { key: 'ESQ', label: '' }, { key: 'DIR', label: 'ANDAR' }]);
  keyRow(g, 24, 116, [{ key: '1', label: 'LEVE' }, { key: '2', label: 'FORTE' }, { key: '3', label: 'CHUTE' }, { key: '5', label: 'ESPECIAL' }]);

  // Dicas
  uiPanel(g, 14, 136, 356, 70, GOLD);
  drawText(g, 'DICAS', 24, 140, { scale: 1, color: GOLD, outline: null, ow: 0 });
  const tips = [
    'DEFESA: SEGURE PARA TRAS OU BAIXO.',
    'COMBO: LEVE + LEVE + FORTE DERRUBA.',
    'ESPECIAL: BARRA DOURADA CHEIA. GOLPES ENCHEM A BARRA.',
    'PAUSA: ESC OU P.  SOM: M.  TEMPO: 99 SEGUNDOS.',
    'MELHOR DE 3 ROUNDS. EMPATE REPETE O ROUND.'
  ];
  for (let i = 0; i < tips.length; i++) {
    drawText(g, tips[i], 24, 153 + i * 10, { scale: 1, color: '#EFE4FF', outline: null, ow: 0 });
  }

  const blink = Math.sin(game.flowTime * 0.12) > -0.6;
  if (blink) drawText(g, 'ENTER, ESC OU TOQUE PARA VOLTAR', 192, 215, { scale: 1, color: GOLD, outline: INK, ow: 1, align: 'center' });
  addClick(0, 0, W, H, () => { if (game.phase === 'howto') { audio.sfx('back'); goTitle(); } });
}

/* --------------------------------------------------------------------------
   SELEÇÃO DE LUTADORES
   -------------------------------------------------------------------------- */
function drawFighterCard(g, i, x, y) {
  const sel = game.sel;
  const char = ROSTER[i];
  const isP1 = sel.p1 === i;
  const isP2 = sel.p2 === i;
  const cur1 = sel.turn === 1 && sel.cursor1 === i;
  const cur2 = (sel.turn === 2 || sel.turn === 3) && sel.cursor2 === i;
  const active = cur1 || cur2;
  const err = cur2 && sel.turn === 2 && sel.error > 0;
  const ox = err ? Math.round(Math.sin(sel.error * 1.5) * 2) : 0;
  const bx = x + ox;

  // painel
  pxRect(g, bx, y, 116, 62, 'rgba(16,9,33,0.94)');
  g.fillStyle = 'rgba(0,0,0,0.22)';
  g.fillRect(bx + 1, y + 1, 114, 8);

  // barra de cor do personagem
  pxRect(g, bx + 2, y + 57, 112, 3, char.dark);
  pxRect(g, bx + 2, y + 57, 112, 1, char.color);

  // stick em miniatura
  const pose = poseBase(game.flowTime * 0.8 + i * 7.3);
  drawStickPose(g, bx + 32, y + 57, 1, char, pose, { scale: 0.64, t: game.flowTime + i * 5 });

  // nome e estilo
  drawText(g, char.name, bx + 58, y + 8, { scale: 1, color: char.light, outline: '#08040F', ow: 1 });
  drawText(g, char.style, bx + 58, y + 19, { scale: 1, color: '#C9BAE6', outline: null, ow: 0 });

  // barrinhas de atributo
  const barDefs = [['VEL', char.bars.vel], ['FOR', char.bars.for], ['ALC', char.bars.alc]];
  for (let bi = 0; bi < barDefs.length; bi++) {
    const lab = barDefs[bi][0], val = barDefs[bi][1];
    const by = y + 30 + bi * 9;
    drawText(g, lab, bx + 58, by, { scale: 1, color: '#DCCFF2', outline: null, ow: 0 });
    for (let k = 0; k < 5; k++) {
      pxRect(g, bx + 80 + k * 7, by + 2, 5, 5, k < val ? char.color : '#2A1A47');
      if (k < val) pxRect(g, bx + 80 + k * 7, by + 2, 5, 1, char.light);
    }
  }

  // borda de seleção / cursor
  if (active) {
    const acc = cur1 ? GOLD : (err ? '#FF5B4D' : '#4BE3F2');
    pxRect(g, bx, y, 116, 2, acc);
    pxRect(g, bx, y + 60, 116, 2, acc);
    pxRect(g, bx, y, 2, 62, acc);
    pxRect(g, bx + 114, y, 2, 62, acc);
    const b = Math.round(Math.sin(game.flowTime * 0.18) * 2);
    pxPoly(g, [[bx + 50, y - 1], [bx + 66, y - 1], [bx + 58, y + 5 - b + 2]], acc);
  } else {
    pxRect(g, bx, y, 116, 1, '#3B2863');
    pxRect(g, bx, y + 61, 116, 1, '#08050F');
    pxRect(g, bx, y, 1, 62, '#3B2863');
    pxRect(g, bx + 115, y, 1, 62, '#3B2863');
  }

  // etiquetas de quem já escolheu
  const badge = (label, colX, colY, fill, ink) => {
    const w = label.length * 6 + 5;
    pxRect(g, colX, colY, w, 10, ink);
    pxRect(g, colX + 1, colY + 1, w - 2, 8, fill);
    drawText(g, label, colX + 3, colY + 2, { scale: 1, color: ink, outline: null, ow: 0 });
  };
  if (isP1) badge('P1', bx + 3, y + 3, GOLD, '#1A0E02');
  if (isP2) badge('P2', bx + 3, y + 14, '#4BE3F2', '#06202B');
  if (sel.turn === 3 && cur2) badge('CPU', bx + 3, y + 3, '#FF7EB6', '#31071C');

  // brilho extra no cursor ativo
  if (active) {
    g.save();
    g.globalAlpha = 0.10 + 0.06 * Math.sin(game.flowTime * 0.2);
    pxRect(g, bx + 3, y + 3, 110, 54, cur1 ? GOLD : '#4BE3F2');
    g.restore();
  }
}

function drawSelect(g) {
  g.drawImage(getTitleCanvas(), 0, 0);
  g.fillStyle = 'rgba(7,4,17,0.86)';
  g.fillRect(0, 0, W, H);

  const sel = game.sel;
  const t = game.flowTime;

  // faixa de fundo quadriculada bem discreta
  g.fillStyle = 'rgba(138,79,224,0.07)';
  for (let yy = 0; yy < H; yy += 16) g.fillRect(0, yy, W, 1);
  for (let xx = 0; xx < W; xx += 16) g.fillRect(xx, 0, 1, H);

  drawText(g, 'ESCOLHA SEUS LUTADORES', 192, 6, { scale: 2, color: GOLD, outline: INK, ow: 2, align: 'center', shadow: { color: '#7E1B1B', x: 2, y: 2 } });

  // quem já escolheu o quê
  const p1txt = 'P1: ' + (sel.p1 !== null ? ROSTER[sel.p1].name : '---');
  let p2txt;
  if (sel.turn === 3) p2txt = 'MAQUINA: SORTEANDO' + '.'.repeat(1 + (Math.floor(t / 8) % 3));
  else p2txt = 'P2: ' + (sel.turn === 2 ? 'ESCOLHA' : '---');
  drawText(g, p1txt, 12, 27, { scale: 1, color: '#FFB0A4', outline: '#08040F', ow: 1 });
  drawText(g, p2txt, 372, 27, { scale: 1, color: '#9BEEF8', outline: '#08040F', ow: 1, align: 'right' });

  // cartas
  for (let i = 0; i < ROSTER.length; i++) {
    const col = i % 3, row = (i / 3) | 0;
    const x = 12 + col * 122;
    const y = 38 + row * 64;
    drawFighterCard(g, i, x, y);
    addClick(x, y, 116, 62, ((idx) => () => {
      if (game.phase !== 'select' || game.sel.turn === 3) return;
      selectPick(idx);
    })(i));
  }

  // painel de informações do lutador em foco
  let focus = sel.cursor1;
  if (sel.turn === 2) focus = sel.cursor2;
  if (sel.turn === 3) focus = sel.cursor2;
  const info = ROSTER[focus];

  uiPanel(g, 12, 168, 360, 46, info.color);
  drawText(g, info.name, 22, 172, { scale: 1, color: info.light, outline: '#08040F', ow: 1 });
  drawText(g, '- ' + info.style, 22 + textWidth(info.name) + 7, 172, { scale: 1, color: '#C9BAE6', outline: '#08040F', ow: 1 });
  drawText(g, 'ESPECIAL: ' + info.specialName, 364, 172, { scale: 1, color: GOLD, outline: '#08040F', ow: 1, align: 'right' });
  drawText(g, info.blurb, 22, 185, { scale: 1, color: '#EFE4FF', outline: null, ow: 0 });

  if (sel.turn === 2 && sel.error > 0) {
    if (Math.floor(sel.error / 4) % 2 === 0) {
      drawText(g, 'JA ESCOLHIDO! ESCOLHA OUTRO LUTADOR.', 22, 199, { scale: 1, color: '#FF6B5B', outline: '#08040F', ow: 1 });
    }
  } else if (sel.turn === 3) {
    const dots = '.'.repeat(1 + (Math.floor(t / 6) % 3));
    drawText(g, 'A MAQUINA ESTA ESCOLHENDO SEU RIVAL' + dots, 22, 199, { scale: 1, color: Math.floor(t / 6) % 2 ? '#FF9EC8' : '#FFD0E4', outline: '#08040F', ow: 1 });
  } else if (sel.turn === 1) {
    drawText(g, 'ESCOLHA O LUTADOR DO JOGADOR 1', 22, 199, { scale: 1, color: '#B7A7D6', outline: null, ow: 0 });
  } else {
    drawText(g, 'ESCOLHA O LUTADOR DO JOGADOR 2', 22, 199, { scale: 1, color: '#B7A7D6', outline: null, ow: 0 });
  }

  // dica de controles
  drawText(g, 'SETAS / WASD: MOVER   ENTER: CONFIRMAR   ESC: VOLTAR', 192, 222, { scale: 1, color: '#E8DDF7', outline: '#08040F', ow: 1, align: 'center' });
}

/* --------------------------------------------------------------------------
   TELA VS
   -------------------------------------------------------------------------- */
function drawVS(g) {
  const c1 = ROSTER[game.p1Char], c2 = ROSTER[game.p2Char];
  const stage = STAGES[game.stageIndex];
  const t = game.vsTimer;
  const fT = game.flowTime;

  pxRect(g, 0, 0, W, H, '#0B0616');
  // metades inclinadas com as cores dos lutadores
  pxPoly(g, [[0, 0], [236, 0], [128, H], [0, H]], c1.dark);
  pxPoly(g, [[W, 0], [W, H], [256, H], [364, 0]], c2.dark);
  pxPoly(g, [[0, 0], [206, 0], [102, H], [0, H]], c1.color);
  pxPoly(g, [[W, 0], [W, H], [282, H], [378, 0]], c2.color);
  // faixas diagonais de velocidade
  for (let i = 0; i < 10; i++) {
    const x0 = (i * 44 + (t * 3.4) % 44) - 30;
    g.fillStyle = i % 2 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.08)';
    g.beginPath();
    g.moveTo(x0, 0); g.lineTo(x0 + 15, 0); g.lineTo(x0 - 72, H); g.lineTo(x0 - 87, H); g.closePath(); g.fill();
  }
  g.fillStyle = 'rgba(8,4,16,0.28)'; g.fillRect(0, 0, W, H);

  // raio diagonal escuro no centro
  pxPoly(g, [[150, 0], [238, 0], [98, H], [10, H]], '#0A0514');
  pxPoly(g, [[150, 0], [154, 0], [14, H], [10, H]], GOLD);
  pxPoly(g, [[234, 0], [238, 0], [98, H], [94, H]], GOLD);
  pxPoly(g, [[160, 0], [168, 0], [28, H], [20, H]], 'rgba(255,90,158,0.22)');
  pxPoly(g, [[220, 0], [228, 0], [88, H], [80, H]], 'rgba(75,227,242,0.18)');

  // sticks grandes
  drawShadow(g, 78, 231, 1.9, 0.35);
  drawShadow(g, 306, 231, 1.9, 0.35);
  const p1Pose = poseGuard({ animTime: fT * 1.1 });
  const p2Pose = poseGuard({ animTime: fT * 1.1 + 2 });
  drawStickPose(g, 78, 232, 1, c1, p1Pose, { scale: 1.85, t: fT });
  drawStickPose(g, 306, 232, -1, c2, p2Pose, { scale: 1.85, t: fT });

  // nomes e estilos
  drawText(g, c1.name, 86, 12, { scale: 3, color: c1.light, outline: INK, ow: 2, align: 'center', shadow: { color: '#000000', x: 2, y: 2 } });
  drawText(g, c1.style, 86, 44, { scale: 1, color: '#FFF1D8', outline: INK, ow: 1, align: 'center' });
  drawText(g, c2.name, 300, 12, { scale: 3, color: c2.light, outline: INK, ow: 2, align: 'center', shadow: { color: '#000000', x: 2, y: 2 } });
  drawText(g, c2.style, 300, 44, { scale: 1, color: '#FFF1D8', outline: INK, ow: 1, align: 'center' });

  // etiquetas de jogador
  pxRect(g, 14, 14, 20, 11, INK); pxRect(g, 15, 15, 18, 9, GOLD);
  drawText(g, 'P1', 19, 16, { scale: 1, color: '#1A0E02', outline: null, ow: 0 });
  pxRect(g, 350, 14, 20, 11, INK); pxRect(g, 351, 15, 18, 9, '#4BE3F2');
  drawText(g, 'P2', 355, 16, { scale: 1, color: '#06202B', outline: null, ow: 0 });

  // palco
  if (game.mode === 1 && game.arcade && game.arcade.active) {
    const arcTxt = game.arcade.stage >= game.arcade.total
      ? 'FINAL DO ARCADE - ' + game.arcade.stage + '/' + game.arcade.total
      : 'ARCADE - LUTA ' + game.arcade.stage + '/' + game.arcade.total;
    drawText(g, arcTxt, 192, 58, { scale: 1, color: GOLD, outline: INK, ow: 1, align: 'center' });
  }
  pxRect(g, 112, 72, 160, 22, 'rgba(9,5,19,0.9)');
  pxRect(g, 112, 72, 160, 1, GOLD); pxRect(g, 112, 93, 160, 1, GOLD);
  drawText(g, 'PALCO: ' + stage.name, 192, 78, { scale: 1, color: '#FFE9B0', outline: '#08040F', ow: 1, align: 'center' });

  // VS gigante com entrada
  const k = clamp(t / 14, 0, 1);
  const sc = t < 10 ? 12 : 8;
  const vsY = 102 + (8 - sc) * 3;
  drawText(g, 'VS', 192, vsY, { scale: sc, color: GOLD, outline: INK, ow: 3, align: 'center', shadow: { color: '#8A1C1C', x: 3, y: 3 } });
  if (k > 0.5) {
    drawText(g, 'ENTER / TOQUE: COMEÇAR', 192, 194, { scale: 1, color: '#F3E7FF', outline: INK, ow: 1, align: 'center' });
  }

  // barra de tempo do VS
  pxRect(g, 0, 234, W, 6, '#08040F');
  pxRect(g, 0, 235, Math.round(W * clamp(t / 140, 0, 1)), 4, GOLD);
  pxRect(g, 0, 235, Math.round(W * clamp(t / 140, 0, 1)), 1, '#FFF3B0');

  addClick(0, 0, W, H, () => { if (game.phase === 'vs') { audio.sfx('confirm'); startMatch(); } });
}

/* --------------------------------------------------------------------------
   TELA DE VITÓRIA
   -------------------------------------------------------------------------- */
function drawVictory(g) {
  const stage = game.stageIndex;
  const wSlot = game.matchWinner;
  const wChar = ROSTER[game.f[wSlot].charIndex];
  const wins = game.wins[wSlot];
  const losses = game.wins[1 - wSlot];
  const t = game.victoryTime;

  g.drawImage(getStageCanvas(stage), 0, 0);
  drawStageFx(g, stage, 'back');

  // clarão e raios atrás do campeão
  g.save();
  g.globalAlpha = 0.16;
  pxEllipse(g, 88, 160, 78, 58, wChar.light);
  g.restore();
  g.save();
  g.translate(88, 174);
  for (let i = 0; i < 8; i++) {
    g.rotate(Math.PI / 4);
    g.fillStyle = i % 2 ? 'rgba(255,210,58,0.12)' : 'rgba(255,255,255,0.07)';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(150, -14); g.lineTo(150, 14); g.closePath(); g.fill();
  }
  g.restore();

  drawShadow(g, 88, 222, 2.05, 0.4);
  const vPose = poseVictory({ animTime: t });
  drawStickPose(g, 88, 222, 1, wChar, vPose, { scale: 2.05, t });

  drawParticles(g);
  drawStageFx(g, stage, 'front');

  // painel de resultado
  const px = 166, py = 12, pw = 206, ph = 222;
  pxRect(g, px, py, pw, ph, 'rgba(9,5,19,0.92)');
  pxRect(g, px, py, pw, 2, GOLD);
  pxRect(g, px, py + ph - 2, pw, 2, GOLD);
  pxRect(g, px, py, 1, ph, '#4A317E');
  pxRect(g, px + pw - 1, py, 1, ph, '#4A317E');
  pxRect(g, px + 2, py + 2, pw - 4, 26, 'rgba(255,210,58,0.08)');

  const isArcade = game.mode === 1 && game.arcade && game.arcade.active;
  const vTitle = isArcade && game.matchWinner === 0 && game.arcade.finished ? 'CAMPEÃO!' : 'VITÓRIA!';
  const vSub = isArcade
    ? (game.matchWinner === 0
      ? (game.arcade.finished ? 'ARCADE ZERADO! ' + game.arcade.total + '/' + game.arcade.total : 'ARCADE - LUTA ' + game.arcade.stage + '/' + game.arcade.total)
      : 'ARCADE ' + game.arcade.stage + '/' + game.arcade.total + ' - CONTINUE')
    : (wChar.style + ' / ' + (game.mode === 1 ? '1 JOGADOR' : '2 JOGADORES'));
  drawText(g, vTitle, 270, 23, { scale: 2, color: GOLD, outline: '#08040F', ow: 2, align: 'center', shadow: { color: '#8A1C1C', x: 2, y: 2 } });
  drawText(g, wChar.name, 270, 44, { scale: 3, color: wChar.light, outline: '#08040F', ow: 2, align: 'center', shadow: { color: wChar.dark, x: 2, y: 2 } });
  drawText(g, vSub, 270, 73, { scale: 1, color: '#D6C8EF', outline: null, ow: 0, align: 'center' });

  pxRect(g, 180, 87, 180, 1, '#4A317E');
  drawText(g, 'ROUNDS: ' + wins + ' x ' + losses, 270, 92, { scale: 1, color: '#FFF3CF', outline: null, ow: 0, align: 'center' });
  drawText(g, 'GOLPES CERTOS: ' + game.stats.hits[wSlot], 270, 105, { scale: 1, color: '#EFE4FF', outline: null, ow: 0, align: 'center' });
  drawText(g, 'MAIOR COMBO: ' + game.stats.maxCombo[wSlot], 270, 117, { scale: 1, color: '#EFE4FF', outline: null, ow: 0, align: 'center' });
  drawText(g, 'DANO TOTAL: ' + game.stats.damage[wSlot], 270, 129, { scale: 1, color: '#EFE4FF', outline: null, ow: 0, align: 'center' });
  pxRect(g, 180, 143, 180, 1, '#4A317E');

  const items = getVictoryItems();
  for (let i = 0; i < items.length; i++) {
    const y = 152 + i * 15;
    const sel = game.victoryIndex === i;
    const label = items[i];
    if (sel) {
      pxRect(g, 180, y - 2, 180, 14, 'rgba(255,210,58,0.18)');
      pxRect(g, 180, y - 2, 2, 14, GOLD);
    }
    drawText(g, label, 278, y, { scale: 1, color: sel ? GOLD : '#E3D6F5', outline: '#08040F', ow: 1, align: 'center' });
    if (sel) {
      const b = Math.round(Math.sin(t * 0.18) * 2);
      drawText(g, '>', 194 + b, y, { scale: 1, color: GOLD, outline: '#08040F', ow: 1 });
    }
    addClick(176, y - 4, 188, 17, ((idx) => () => {
      if (game.phase !== 'victory') return;
      if (game.victoryIndex === idx) activateVictory(idx);
      else { game.victoryIndex = idx; audio.sfx('move'); }
    })(i));
  }

  drawText(g, 'SETAS: ESCOLHER  ENTER: CONFIRMAR', 270, 203, { scale: 1, color: '#B9A9DA', outline: null, ow: 0, align: 'center' });
  drawText(g, 'ESC: TELA INICIAL', 270, 215, { scale: 1, color: '#8E7FB0', outline: null, ow: 0, align: 'center' });
}

/* --------------------------------------------------------------------------
   PAUSA (sobreposta à luta)
   -------------------------------------------------------------------------- */
function drawPause(g) {
  g.fillStyle = 'rgba(6,3,14,0.76)';
  g.fillRect(0, 0, W, H);

  const px = 62, py = 40, pw = 260, ph = 168;
  pxRect(g, px, py, pw, ph, 'rgba(13,7,27,0.97)');
  pxRect(g, px, py, pw, 2, GOLD);
  pxRect(g, px, py + ph - 2, pw, 2, GOLD);
  pxRect(g, px, py, 1, ph, '#4A317E');
  pxRect(g, px + pw - 1, py, 1, ph, '#4A317E');

  drawText(g, 'PAUSA', 192, 49, { scale: 3, color: GOLD, outline: '#08040F', ow: 2, align: 'center', shadow: { color: '#7E1B1B', x: 2, y: 2 } });
  pxRect(g, 80, 81, 224, 1, '#4A317E');

  for (let i = 0; i < PAUSE_ITEMS.length; i++) {
    const y = 88 + i * 21;
    const sel = game.pauseIndex === i;
    const label = PAUSE_ITEMS[i];
    if (sel) {
      pxRect(g, 72, y - 2, 240, 19, 'rgba(255,210,58,0.16)');
      pxRect(g, 72, y - 2, 2, 19, GOLD);
    }
    drawText(g, label, 192, y, { scale: 2, color: sel ? GOLD : '#E3D6F5', outline: '#08040F', ow: 2, align: 'center', shadow: sel ? { color: '#7E1B1B', x: 1, y: 1 } : null });
    if (sel) {
      const b = Math.round(Math.sin(game.flowTime * 0.18) * 2);
      drawText(g, '>', 92 + b, y, { scale: 2, color: GOLD, outline: '#08040F', ow: 2 });
    }
    addClick(72, y - 4, 240, 21, ((idx) => () => activatePause(idx))(i));
  }

  drawText(g, 'SETAS: MOVER   ENTER: CONFIRMAR   ESC: CONTINUAR', 192, 187, { scale: 1, color: '#D6C8EF', outline: '#08040F', ow: 1, align: 'center' });
}

/* --------------------------------------------------------------------------
   Renderização geral
   -------------------------------------------------------------------------- */
function renderFrame() {
  const g = ctx;
  g.imageSmoothingEnabled = false;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  game.uiClickables = [];

  switch (game.phase) {
    case 'title': drawTitle(g); break;
    case 'howto': drawHowto(g); break;
    case 'select': drawSelect(g); break;
    case 'vs': drawVS(g); break;
    case 'victory': drawVictory(g); break;
    default:
      drawFightWorld(g);
      if (game.flash > 0) {
        g.fillStyle = 'rgba(255,255,255,' + Math.min(0.6, game.flash).toFixed(3) + ')';
        g.fillRect(0, 0, W, H);
      }
      if (game.paused) drawPause(g);
      break;
  }
}
