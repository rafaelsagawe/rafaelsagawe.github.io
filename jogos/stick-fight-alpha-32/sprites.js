'use strict';

/* ==========================================================================
   sprites.js — poses articuladas, desenho dos sticks, projéteis e impacto
   ========================================================================== */

function poseBase(t) {
  const b = Math.sin(t * 0.11) * 0.9;
  return {
    hip: { x: -2, y: -27 + b * 0.25 }, neck: { x: 4, y: -49 + b }, head: { x: 6.5, y: -58.5 + b },
    armB: { elbow: { x: -4, y: -42 + b * 0.7 }, hand: { x: 2, y: -45 + b * 0.8 } },
    armF: { elbow: { x: 10, y: -42 + b * 0.7 }, hand: { x: 16, y: -45 + b * 0.8 } },
    legB: { knee: { x: -8, y: -14 }, foot: { x: -11, y: 0 } },
    legF: { knee: { x: 8, y: -14 }, foot: { x: 13, y: 0 } },
    face: 'normal', mouth: 'flat'
  };
}

function poseGuard(f) {
  const b = Math.sin(f.animTime * 0.13) * 0.5;
  return {
    hip: { x: -3, y: -25.5 }, neck: { x: 2, y: -47.5 + b * 0.5 }, head: { x: 4.5, y: -57 + b * 0.5 },
    armB: { elbow: { x: 1, y: -37.5 }, hand: { x: 11.5, y: -40 + b * 0.4 } },
    armF: { elbow: { x: 10, y: -41.5 }, hand: { x: 15.5, y: -50 + b * 0.4 } },
    legB: { knee: { x: -9, y: -13 }, foot: { x: -13, y: 0 } },
    legF: { knee: { x: 10, y: -13 }, foot: { x: 15, y: 0 } },
    face: 'normal', mouth: 'flat'
  };
}

function poseCrouch(f) {
  const g = f.guarding;
  return {
    hip: { x: -1, y: -15 }, neck: { x: 4, y: -33 }, head: { x: 7, y: -40.5 },
    armB: g ? { elbow: { x: 1, y: -27 }, hand: { x: 11, y: -30 } } : { elbow: { x: 0, y: -25 }, hand: { x: 6, y: -21 } },
    armF: g ? { elbow: { x: 10, y: -27 }, hand: { x: 16, y: -34 } } : { elbow: { x: 9, y: -25 }, hand: { x: 14, y: -20 } },
    legB: { knee: { x: -11, y: -8 }, foot: { x: -13, y: 0 } },
    legF: { knee: { x: 11, y: -8 }, foot: { x: 14, y: 0 } },
    face: g ? 'normal' : 'normal', mouth: 'flat'
  };
}

function poseWalk(f) {
  const s = Math.sin(f.walkPhase), c = Math.cos(f.walkPhase);
  const bob = Math.abs(c) * 1.2;
  return {
    hip: { x: -2, y: -27 - bob * 0.25 }, neck: { x: 4, y: -49 - bob * 0.8 }, head: { x: 6.5, y: -58.5 - bob * 0.8 },
    armB: { elbow: { x: -4 + s * 3, y: -42 }, hand: { x: 2 + s * 5, y: -45 + bob * 0.4 } },
    armF: { elbow: { x: 10 - s * 3, y: -42 }, hand: { x: 16 - s * 5, y: -44 + bob * 0.4 } },
    legB: { knee: { x: -8 - s * 7, y: -14 - Math.max(0, -s) * 2 }, foot: { x: -11 - s * 11, y: -Math.max(0, -s) * 4.5 } },
    legF: { knee: { x: 8 + s * 7, y: -14 - Math.max(0, s) * 2 }, foot: { x: 13 + s * 12, y: -Math.max(0, s) * 4.5 } },
    face: 'normal', mouth: 'flat'
  };
}

function attackExt(a) {
  const d = a.def, fr = a.frame, s = Math.max(1, d.startup), ac = d.active, rec = Math.max(1, d.recovery);
  if (fr < s) {
    const p = clamp(fr / s, 0, 1);
    if (p < 0.5) return -0.32 * smooth(p / 0.5);
    return lerp(-0.32, 1, smooth((p - 0.5) / 0.5));
  }
  if (fr < s + ac) return 1;
  return Math.pow(1 - clamp((fr - s - ac) / rec, 0, 1), 1.15);
}

function poseAir(f, attack) {
  const ext = attack ? attackExt(attack) : 0;
  const ec = Math.max(0, ext);
  const swing = attack ? 0 : Math.sin(f.animTime * 0.2) * 1.5;
  return {
    hip: { x: -1, y: -30 }, neck: { x: 3, y: -51 }, head: { x: 6, y: -60 + (attack ? 0 : swing * 0.2) },
    armB: { elbow: { x: -6 - 2 * ec, y: -45 }, hand: { x: -11 - 5 * ec, y: -49 + swing } },
    armF: { elbow: { x: 9 + 3 * ec, y: -46 }, hand: { x: 16 + 7 * ec, y: -48 - ec } },
    legB: { knee: { x: -9, y: -25 }, foot: { x: -17 - 3 * ec, y: -15 } },
    legF: { knee: { x: 10 + 5 * ec, y: -25 + 3 * ec }, foot: { x: 15 + 16 * ec, y: -15 + 7 * ec + (attack ? 0 : swing * 0.3) } },
    face: attack ? 'angry' : 'normal', mouth: attack && ec > 0.5 ? 'shout' : 'flat'
  };
}

function poseLight(ext) {
  const ec = Math.max(0, ext);
  return {
    hip: { x: -2 + 2.5 * ec, y: -27 }, neck: { x: 4 + 4.5 * ec, y: -49 }, head: { x: 6.5 + 4.5 * ec, y: -58.5 },
    armB: { elbow: { x: -4 + ec, y: -42 }, hand: { x: 3 + 3 * ec, y: -45 } },
    armF: { elbow: { x: 10 + 4 * ext, y: -42 }, hand: { x: 16 + 13 * ext, y: -45 } },
    legB: { knee: { x: -8 - ec, y: -14 }, foot: { x: -11 - 3 * ec, y: 0 } },
    legF: { knee: { x: 8 + 3 * ec, y: -14 }, foot: { x: 13 + 4 * ec, y: 0 } },
    face: 'angry', mouth: ext > 0.45 ? 'shout' : 'flat'
  };
}

function poseHeavy(ext) {
  const ec = Math.max(0, ext);
  return {
    hip: { x: -4 + 6 * ec, y: -26 }, neck: { x: 3 + 9.5 * ec, y: -48 }, head: { x: 5 + 12 * ec, y: -57 },
    armB: { elbow: { x: -5 + 3 * ec, y: -41 }, hand: { x: 1 + 5 * ec, y: -38 } },
    armF: { elbow: { x: 9 + 13 * ext, y: -43 }, hand: { x: 14 + 22 * ext, y: -45 } },
    legB: { knee: { x: -8 - 3 * ec, y: -14 }, foot: { x: -12 - 9 * ec, y: 0 } },
    legF: { knee: { x: 8 + 8 * ec, y: -14 }, foot: { x: 13 + 14 * ec, y: 0 } },
    face: 'angry', mouth: ext > 0.45 ? 'shout' : 'flat'
  };
}

function poseKick(ext, special) {
  const ec = Math.max(0, ext);
  const chamber = ext < 0 ? clamp(-ext / 0.32, 0, 1) : 0;
  const reach = special ? 28 : 19;
  return {
    hip: { x: -2 - 5 * ec - 2 * chamber, y: -27 + 2 * ec - chamber },
    neck: { x: 4 - 7 * ec - 2 * chamber, y: -49 - ec }, head: { x: 6.5 - 8 * ec - 2 * chamber, y: -58.5 - ec },
    armB: { elbow: { x: -6 - 2 * ec, y: -43 }, hand: { x: -11 - 4 * ec, y: -46 - 2 * ec } },
    armF: { elbow: { x: 10 + 2 * ec, y: -44 - 3 * ec }, hand: { x: 16 + 5 * ec, y: -46 - 3 * ec } },
    legB: { knee: { x: -8 - ec, y: -14 }, foot: { x: -11 - 3 * ec, y: 0 } },
    legF: { knee: { x: 8 + 6 * ec + 2 * chamber, y: -14 - 16 * ec - 4 * chamber }, foot: { x: 13 + reach * ext - 2 * chamber, y: -0.5 - 31 * ec - 10 * chamber } },
    face: 'angry', mouth: ext > 0.45 ? 'shout' : 'flat'
  };
}

function poseSpecialPunch(ext) {
  const ec = Math.max(0, ext);
  return {
    hip: { x: -3 + 8 * ec, y: -25 }, neck: { x: 4 + 15 * ec, y: -44 }, head: { x: 6 + 17 * ec, y: -52.5 },
    armB: { elbow: { x: -8 + 5 * ec, y: -38 }, hand: { x: -3 + 6 * ec, y: -33 } },
    armF: { elbow: { x: 12 + 9 * ext, y: -42 }, hand: { x: 18 + 20 * ext, y: -42 } },
    legB: { knee: { x: -8 - 4 * ec, y: -13 }, foot: { x: -17 - 10 * ec, y: 0 } },
    legF: { knee: { x: 10 + 10 * ec, y: -13 }, foot: { x: 16 + 14 * ec, y: 0 } },
    face: 'angry', mouth: 'shout'
  };
}

function poseSpecialPalm(ext) {
  const ec = Math.max(0, ext);
  return {
    hip: { x: -1 + 2 * ec, y: -27 }, neck: { x: 4 + 4 * ec, y: -48 }, head: { x: 6.5 + 5 * ec, y: -57.5 },
    armB: { elbow: { x: 3 + 6 * ext, y: -41 }, hand: { x: 17 + 10 * ext, y: -39 } },
    armF: { elbow: { x: 11 + 5 * ext, y: -43 }, hand: { x: 17 + 11 * ext, y: -45 } },
    legB: { knee: { x: -8 - 2 * ec, y: -14 }, foot: { x: -12 - 4 * ec, y: 0 } },
    legF: { knee: { x: 8 + 3 * ec, y: -14 }, foot: { x: 13 + 4 * ec, y: 0 } },
    face: 'angry', mouth: ec > 0.4 ? 'shout' : 'flat'
  };
}

function poseHit(f) {
  const r = clamp(f.hitstun / Math.max(1, f.hitstunMax), 0, 1);
  const hit = 0.28 + 0.72 * r;
  return {
    hip: { x: -2 - 4 * hit, y: -27 }, neck: { x: 2 - 9 * hit, y: -48 }, head: { x: 4 - 13 * hit, y: -57 },
    armB: { elbow: { x: -5 - 6 * hit, y: -42 }, hand: { x: -2 - 10 * hit, y: -35 - 3 * hit } },
    armF: { elbow: { x: 9 - 4 * hit, y: -43 }, hand: { x: 14 - 6 * hit, y: -37 - 4 * hit } },
    legB: { knee: { x: -8 - 2 * hit, y: -14 }, foot: { x: -13 - 4 * hit, y: 0 } },
    legF: { knee: { x: 8 + 2 * hit, y: -14 }, foot: { x: 14, y: 0 } },
    face: 'pain', mouth: 'pain'
  };
}

function poseTumble() {
  return {
    hip: { x: 0, y: -27 }, neck: { x: -6, y: -48 }, head: { x: -10, y: -57 },
    armB: { elbow: { x: -12, y: -45 }, hand: { x: -18, y: -38 } },
    armF: { elbow: { x: 6, y: -47 }, hand: { x: 13, y: -52 } },
    legB: { knee: { x: -10, y: -18 }, foot: { x: -19, y: -8 } },
    legF: { knee: { x: 13, y: -22 }, foot: { x: 24, y: -15 } },
    face: 'pain', mouth: 'pain'
  };
}

function poseLying() {
  return {
    hip: { x: 0, y: -9 }, neck: { x: -18, y: -9 }, head: { x: -28, y: -9.8 },
    armB: { elbow: { x: -15, y: -3 }, hand: { x: -24, y: -2 } },
    armF: { elbow: { x: -12, y: -15 }, hand: { x: -21, y: -17 } },
    legB: { knee: { x: 12, y: -7 }, foot: { x: 24, y: -3 } },
    legF: { knee: { x: 10, y: -12 }, foot: { x: 25, y: -11 } },
    face: 'ko', mouth: 'ko'
  };
}

function poseVictory(f) {
  const b = Math.sin(f.animTime * 0.16);
  const up = 0.5 + 0.5 * Math.sin(f.animTime * 0.16);
  return {
    hip: { x: -1, y: -27 + b * 0.6 }, neck: { x: 3, y: -49 + b * 0.8 }, head: { x: 5.5, y: -58.5 + b * 0.8 },
    armB: { elbow: { x: -7, y: -38 }, hand: { x: 0, y: -31 } },
    armF: { elbow: { x: 12, y: -50 - b * 0.6 }, hand: { x: 15 + up * 2, y: -62 - up * 4 } },
    legB: { knee: { x: -9, y: -14 }, foot: { x: -13, y: 0 } },
    legF: { knee: { x: 10, y: -14 }, foot: { x: 15, y: 0 } },
    face: 'happy', mouth: 'smile'
  };
}

function getPose(f) {
  if (f.state === 'attack' && f.attack) {
    const a = f.attack, e = attackExt(a);
    if (a.type === 'kick' || a.type === 'specialKick') return poseKick(e, a.type === 'specialKick');
    if (a.type === 'heavy') return poseHeavy(e);
    if (a.type === 'light') return poseLight(e);
    const poseName = a.def.pose;
    if (poseName === 'specialKick') return poseKick(e, true);
    if (poseName === 'specialPalm') return poseSpecialPalm(e);
    return poseSpecialPunch(e);
  }
  if (f.state === 'jump' || !f.grounded) {
    if (f.state === 'down' || f.state === 'ko') return poseTumble();
    return poseAir(f, f.attack || null);
  }
  if (f.state === 'victory') return poseVictory(f);
  if (f.state === 'down' || f.state === 'ko') return poseLying();
  if (f.state === 'hit') return poseHit(f);
  if (f.state === 'crouch' || f.crouching) return poseCrouch(f);
  if (f.state === 'walk') return f.guarding ? poseGuard(f) : poseWalk(f);
  if (f.guarding) return poseGuard(f);
  return poseBase(f.animTime);
}

/* --------------------------------------------------------------------------
   Desenho do stick
   -------------------------------------------------------------------------- */
const STICK_INK = '#120C22';
const STICK_FACE = '#1B1028';

function strokePath(g, pts, color, width) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
  g.stroke();
}

function drawSeg(g, pts, outer, inner, wOut, wIn) {
  strokePath(g, pts, outer, wOut);
  strokePath(g, pts, inner, wIn);
}

function fillCircle(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

function strokeFillPoly(g, pts, fill, outline, lw) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = outline || STICK_INK;
  g.lineWidth = (lw || 1.8) * 2;
  g.beginPath();
  g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
  g.closePath();
  g.stroke();
  g.fillStyle = fill;
  g.fill();
}

function drawFace(g, head, face, mouth) {
  const hx = head.x, hy = head.y;
  g.fillStyle = STICK_FACE;
  if (face === 'ko' || face === 'pain') {
    for (const ex of [2.1, 5.2]) {
      g.save();
      g.translate(hx + ex, hy - 1.7);
      g.rotate(0.75);
      g.fillRect(-1.7, -0.55, 3.4, 1.1);
      g.rotate(-1.5);
      g.fillRect(-1.7, -0.55, 3.4, 1.1);
      g.restore();
    }
  } else {
    g.fillRect(hx + 1.4, hy - 2.9, 1.9, 2.5);
    g.fillRect(hx + 4.7, hy - 2.9, 1.9, 2.5);
    if (face === 'angry') {
      g.save();
      g.translate(hx + 2.3, hy - 4.4); g.rotate(0.32); g.fillRect(-1.7, -0.55, 3.2, 1.1); g.restore();
      g.save();
      g.translate(hx + 5.7, hy - 4.4); g.rotate(-0.32); g.fillRect(-1.5, -0.55, 3.2, 1.1); g.restore();
    }
  }
  g.fillStyle = STICK_FACE;
  if (mouth === 'shout') {
    g.beginPath(); g.arc(hx + 3.4, hy + 3.4, 1.7, 0, Math.PI * 2); g.fill();
  } else if (mouth === 'pain') {
    g.fillRect(hx + 2.5, hy + 2.9, 2.1, 2.0);
  } else if (mouth === 'smile') {
    g.fillRect(hx + 1.3, hy + 2.9, 1.2, 1.0);
    g.fillRect(hx + 2.5, hy + 3.7, 2.0, 1.0);
    g.fillRect(hx + 4.5, hy + 2.9, 1.2, 1.0);
  } else {
    g.fillRect(hx + 1.9, hy + 3.1, 3.0, 1.05);
  }
}

function drawAccessory(g, char, pose, t, layer) {
  const hx = pose.head.x, hy = pose.head.y;
  const id = char.id;

  if (id === 'brasa' && layer === 'back') {
    const knot = { x: hx - 6.8, y: hy - 3.8 };
    const w = Math.sin(t * 0.22) * 1.6;
    drawSeg(g, [knot, { x: hx - 10.5, y: hy - 6.2 + w * 0.5 }, { x: hx - 15.8, y: hy - 4.4 + w * 1.3 }], STICK_INK, char.dark, 4.8, 2.4);
    drawSeg(g, [knot, { x: hx - 10.0, y: hy - 1.0 - w * 0.4 }, { x: hx - 15.0, y: hy + 2.6 - w }], STICK_INK, char.dark, 4.8, 2.4);
  } else if (id === 'brasa' && layer === 'front') {
    drawSeg(g, [{ x: hx - 7.0, y: hy - 4.5 }, { x: hx + 0.4, y: hy - 5.3 }, { x: hx + 7.3, y: hy - 4.4 }], STICK_INK, char.color, 4.9, 2.6);
    fillCircle(g, hx - 7.2, hy - 4.2, 3.3, STICK_INK);
    fillCircle(g, hx - 7.2, hy - 4.2, 1.8, char.light);
  } else if (id === 'volt' && layer === 'front') {
    const pts = [
      { x: hx - 5.6, y: hy - 5.0 }, { x: hx - 4.2, y: hy - 15.0 }, { x: hx - 1.0, y: hy - 8.6 },
      { x: hx + 2.2, y: hy - 15.8 }, { x: hx + 3.0, y: hy - 7.4 }, { x: hx + 7.4, y: hy - 11.4 }, { x: hx + 5.0, y: hy - 4.8 }
    ];
    strokeFillPoly(g, pts, char.color, STICK_INK, 1.8);
    strokePath(g, [{ x: hx - 2.6, y: hy - 7.8 }, { x: hx - 3.3, y: hy - 11.6 }], char.light, 1.2);
    strokePath(g, [{ x: hx + 2.0, y: hy - 9.2 }, { x: hx + 2.5, y: hy - 13.0 }], char.light, 1.2);
    if (Math.sin(t * 0.4) > 0.72) {
      g.fillStyle = char.light;
      g.fillRect(hx + 8.5, hy - 13.5, 1.4, 2.6);
      g.fillRect(hx + 7.8, hy - 11.0, 2.8, 1.4);
    }
  } else if (id === 'broto' && layer === 'front') {
    drawSeg(g, [{ x: hx + 1.0, y: hy - 6.2 }, { x: hx + 0.5, y: hy - 10.5 }, { x: hx + 1.0, y: hy - 13.2 }], STICK_INK, char.dark, 4.0, 2.1);
    g.save();
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(hx + 0.8, hy - 13.2);
    g.bezierCurveTo(hx + 4.5, hy - 19.5, hx + 10.2, hy - 18.6, hx + 12.2, hy - 15.8);
    g.bezierCurveTo(hx + 8.6, hy - 11.0, hx + 4.4, hy - 11.3, hx + 0.8, hy - 13.2);
    g.closePath();
    g.strokeStyle = STICK_INK; g.lineWidth = 4.2; g.stroke();
    g.fillStyle = char.color; g.fill();
    g.strokeStyle = char.light; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(hx + 1.8, hy - 13.4); g.quadraticCurveTo(hx + 6.2, hy - 14.6, hx + 9.6, hy - 15.8); g.stroke();
    g.restore();
  } else if (id === 'sombra' && layer === 'back') {
    g.save();
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(hx - 8.0, hy + 5.6);
    g.quadraticCurveTo(hx - 12.2, hy + 1.2, hx - 11.2, hy - 5.8);
    g.quadraticCurveTo(hx - 10.8, hy - 9.6, hx - 15.8, hy - 14.6);
    g.quadraticCurveTo(hx - 6.0, hy - 12.0, hx + 1.2, hy - 10.2);
    g.quadraticCurveTo(hx + 6.2, hy - 8.6, hx + 7.4, hy - 4.0);
    g.quadraticCurveTo(hx + 1.6, hy - 7.6, hx - 4.8, hy - 5.2);
    g.quadraticCurveTo(hx - 8.4, hy - 2.0, hx - 7.2, hy + 4.2);
    g.closePath();
    g.strokeStyle = STICK_INK; g.lineWidth = 5.6; g.stroke();
    g.fillStyle = char.dark; g.fill();
    g.restore();
  } else if (id === 'sombra' && layer === 'front') {
    g.save();
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(hx - 7.6, hy - 3.8);
    g.quadraticCurveTo(hx - 3.4, hy - 10.0, hx + 2.2, hy - 8.3);
    g.quadraticCurveTo(hx + 6.0, hy - 7.2, hx + 7.2, hy - 4.3);
    g.strokeStyle = STICK_INK; g.lineWidth = 5.2; g.stroke();
    g.strokeStyle = char.color; g.lineWidth = 2.8; g.stroke();
    g.strokeStyle = char.light; g.lineWidth = 1.0;
    g.beginPath(); g.moveTo(hx - 4.2, hy - 7.3); g.quadraticCurveTo(hx - 1.2, hy - 9.4, hx + 2.0, hy - 8.8); g.stroke();
    g.restore();
  } else if (id === 'tigre' && layer === 'front') {
    strokeFillPoly(g, [{ x: hx - 6.2, y: hy - 5.4 }, { x: hx - 7.6, y: hy - 14.8 }, { x: hx - 1.4, y: hy - 7.4 }], char.dark, STICK_INK, 1.7);
    strokeFillPoly(g, [{ x: hx + 1.6, y: hy - 7.6 }, { x: hx + 6.8, y: hy - 14.2 }, { x: hx + 7.4, y: hy - 4.2 }], char.color, STICK_INK, 1.7);
    pxPoly(g, [[hx - 5.8, hy - 8.0], [hx - 6.5, hy - 12.2], [hx - 3.4, hy - 8.4]], char.light);
    pxPoly(g, [[hx + 4.0, hy - 8.0], [hx + 6.2, hy - 11.4], [hx + 6.2, hy - 6.2]], char.light);
  } else if (id === 'faiska' && layer === 'front') {
    fillCircle(g, hx - 7.2, hy + 0.6, 3.5, STICK_INK);
    fillCircle(g, hx - 7.2, hy + 0.6, 2.0, char.dark);
    drawSeg(g, [{ x: hx + 0.2, y: hy - 6.4 }, { x: hx + 1.4, y: hy - 11.2 }, { x: hx + 2.6, y: hy - 15.4 }], STICK_INK, char.color, 4.2, 2.1);
    fillCircle(g, hx + 2.8, hy - 16.6, 3.5, STICK_INK);
    fillCircle(g, hx + 2.8, hy - 16.6, 2.1, char.light);
    g.fillStyle = '#FFFFFF';
    g.fillRect(hx + 2.2, hy - 17.6, 1.1, 1.1);
  }
}

/**
 * Desenha o stick completo em coordenadas locais (pé em x,y; frente = +x local).
 * opts: { scale, flash, ghost, alpha, rotate, t }
 */
function drawStickPose(g, x, feetY, facing, char, pose, opts) {
  opts = opts || {};
  const sc = opts.scale || 1;
  const t = opts.t || 0;
  const alpha = opts.alpha === undefined ? 1 : opts.alpha;

  g.save();
  g.globalAlpha = alpha;
  g.translate(Math.round(x), Math.round(feetY));
  g.scale(facing * sc, sc);
  if (opts.rotate) {
    const pv = pose.hip;
    g.translate(pv.x, pv.y);
    g.rotate(opts.rotate);
    g.translate(-pv.x, -pv.y);
  }
  g.lineCap = 'round';
  g.lineJoin = 'round';

  const hip = pose.hip, neck = pose.neck, head = pose.head;

  if (opts.ghost) {
    const gc = char.light;
    strokePath(g, [hip, pose.legB.knee, pose.legB.foot], gc, 6.4);
    strokePath(g, [{ x: neck.x - 1.5, y: neck.y + 2.2 }, pose.armB.elbow, pose.armB.hand], gc, 6.2);
    strokePath(g, [hip, neck], gc, 8.2);
    strokePath(g, [hip, pose.legF.knee, pose.legF.foot], gc, 7.0);
    strokePath(g, [{ x: neck.x + 1.2, y: neck.y + 1.8 }, pose.armF.elbow, pose.armF.hand], gc, 7.0);
    fillCircle(g, head.x, head.y, 8.2, gc);
    g.restore();
    return;
  }

  const col = opts.flash ? '#FFFFFF' : char.color;
  const darkCol = opts.flash ? '#FFE8DC' : char.dark;
  const lightCol = opts.flash ? '#FFFFFF' : char.light;

  drawAccessory(g, char, pose, t, 'back');

  // perna e braço de trás
  drawSeg(g, [hip, pose.legB.knee, pose.legB.foot], STICK_INK, darkCol, 6.4, 3.7);
  drawSeg(g, [{ x: neck.x - 1.5, y: neck.y + 2.2 }, pose.armB.elbow, pose.armB.hand], STICK_INK, darkCol, 6.2, 3.5);

  // tronco
  drawSeg(g, [hip, neck], STICK_INK, col, 9.0, 5.3);
  g.save();
  g.globalAlpha = alpha * 0.72;
  strokePath(g, [{ x: hip.x + 1.1, y: hip.y - 2.0 }, { x: lerp(hip.x, neck.x, 0.5) + 1.4, y: lerp(hip.y, neck.y, 0.5) }, { x: neck.x + 1.2, y: neck.y + 4.6 }], lightCol, 1.1);
  g.restore();

  // perna e braço da frente
  drawSeg(g, [hip, pose.legF.knee, pose.legF.foot], STICK_INK, col, 7.0, 4.3);
  drawSeg(g, [{ x: neck.x + 1.2, y: neck.y + 1.8 }, pose.armF.elbow, pose.armF.hand], STICK_INK, col, 7.0, 4.3);

  // articulação do quadril
  fillCircle(g, hip.x, hip.y, 3.9, STICK_INK);
  fillCircle(g, hip.x, hip.y, 2.5, col);

  // cabeça
  fillCircle(g, head.x, head.y, 8.5, STICK_INK);
  fillCircle(g, head.x, head.y, 6.8, opts.flash ? '#FFFFFF' : WHITE);
  drawFace(g, head, pose.face, pose.mouth);

  drawAccessory(g, char, pose, t, 'front');
  g.restore();
}

function drawShadow(g, x, floorY, scale, alpha) {
  pxEllipse(g, Math.round(x), Math.round(floorY + 3), Math.max(7, 15 * scale), Math.max(2, 4.2 * scale), 'rgba(8,4,14,' + (alpha * scale).toFixed(2) + ')');
}

function drawShield(g, x, feetY, facing, strength, t) {
  const a = 0.38 + 0.62 * strength;
  const pulse = Math.sin(t * 0.2) * 1.2;
  g.save();
  g.translate(Math.round(x), Math.round(feetY));
  g.scale(facing, 1);
  g.lineCap = 'round';
  g.globalAlpha = a * 0.28;
  g.strokeStyle = CYAN; g.lineWidth = 6.5;
  g.beginPath(); g.arc(7, -36, 25 + pulse * 0.3, -1.02, 1.02); g.stroke();
  g.globalAlpha = a;
  g.strokeStyle = '#35C9DF'; g.lineWidth = 2.6;
  g.beginPath(); g.arc(7, -36, 25 + pulse * 0.3, -0.98, 0.98); g.stroke();
  g.strokeStyle = '#EFFFFF'; g.lineWidth = 1.0;
  g.beginPath(); g.arc(7, -36, 22.5 + pulse * 0.3, -0.78, 0.78); g.stroke();
  // pequenos brilhos
  g.fillStyle = '#FFFFFF';
  for (let i = 0; i < 3; i++) {
    const ang = -0.62 + i * 0.62 + Math.sin(t * 0.13 + i) * 0.08;
    const rx = 7 + Math.cos(ang) * 26, ry = -36 + Math.sin(ang) * 26;
    g.fillRect(Math.round(rx), Math.round(ry), 1.5, 1.5);
  }
  g.restore();
}

function drawMoveStreaks(g, f, pose) {
  const a = f.attack;
  if (!a) return;
  const d = a.def;
  if (d.projectile) return;
  if (!(a.frame >= d.startup - 1 && a.frame < d.startup + d.active)) return;
  const special = !!a.special;
  const len = special ? 24 : 14;
  const t = special ? 2.0 : 1.3;
  g.save();
  g.translate(Math.round(f.x), Math.round(FLOOR - f.y));
  g.scale(f.facing, 1);
  g.lineCap = 'round';
  let target;
  if (a.type === 'kick' || a.type === 'specialKick' || a.def.pose === 'specialKick') target = pose.legF.foot;
  else if (a.def.pose === 'specialPalm') target = { x: 29, y: -42 };
  else if (a.type === 'air') target = pose.legF.foot;
  else target = pose.armF.hand;
  const gy = target.y - 4, gx = target.x - len;
  g.globalAlpha = special ? 0.82 : 0.5;
  g.strokeStyle = special ? f.char.light : WHITE;
  g.lineWidth = 1.2;
  for (let i = 0; i < (special ? 3 : 2); i++) {
    g.beginPath();
    g.moveTo(gx - i * 2, gy + i * 3.2);
    g.lineTo(gx - 8 - i * 3, gy + i * 3.2);
    g.stroke();
  }
  if (special) {
    g.globalAlpha = 0.32;
    g.strokeStyle = f.char.color; g.lineWidth = 3.0;
    g.beginPath(); g.moveTo(gx + 4, gy - 1.5); g.lineTo(gx - 10, gy - 1.5); g.stroke();
  }
  g.restore();
}

function maybeSpawnGhost(f) {
  const a = f.attack;
  if (!a || !a.special || a.def.projectile) return;
  const d = a.def;
  if (a.frame < 3 || a.frame >= d.startup + d.active) return;
  if (a.frame % 2 !== 0) return;
  if (f.lastGhostFrame === a.frame) return;
  f.lastGhostFrame = a.frame;
  game.ghosts.push({
    x: f.x, feetY: FLOOR - f.y, facing: f.facing, charIndex: f.charIndex,
    char: f.char, pose: getPose(f), life: 10, maxLife: 10, t: f.animTime
  });
}

/* Desenha um lutador em combate. */
function drawFighter(g, f) {
  if (!f || !f.visible) return;
  const pose = getPose(f);
  const feetY = FLOOR - f.y;
  const heightK = 1 - clamp(f.y / 190, 0, 0.5);
  drawShadow(g, f.x, FLOOR, heightK, 0.38);

  if (f.guarding && f.grounded && (f.state === 'idle' || f.state === 'crouch' || f.state === 'walk' || f.blockstun > 0)) {
    drawShield(g, f.x, feetY, f.facing, f.blockstun > 0 ? 1 : 0.45, game.flowTime);
  }

  // halo do especial
  if (f.attack && f.attack.special && f.state === 'attack') {
    g.save();
    g.globalAlpha = 0.16 + 0.08 * Math.sin(game.flowTime * 0.4);
    pxEllipse(g, Math.round(f.x + f.facing * 8), Math.round(feetY - 34), 28, 34, f.char.color);
    g.restore();
  }

  let rotate = 0;
  if ((f.state === 'down' || f.state === 'ko') && !f.grounded) {
    rotate = -Math.min(Math.PI / 2.04, f.airTime * 0.225);
  }

  drawStickPose(g, f.x, feetY, f.facing, f.char, pose, { flash: f.flash > 0, rotate, t: f.animTime });
  drawMoveStreaks(g, f, pose);
  maybeSpawnGhost(f);
}

/* Projéteis (folha e estrela) */
function drawProjectile(g, p) {
  const wx = p.x, wy = FLOOR - p.y;
  const face = p.vx >= 0 ? 1 : -1;
  g.save();
  g.translate(Math.round(wx), Math.round(wy));
  g.scale(face, 1);
  if (p.type === 'leaf') {
    g.rotate(p.anim * 0.28);
    // folha pontuda com contorno grosso
    g.beginPath();
    g.moveTo(-12, 0); g.quadraticCurveTo(-1, -9, 12, 0); g.quadraticCurveTo(-1, 9, -12, 0);
    g.closePath();
    g.strokeStyle = STICK_INK; g.lineWidth = 5.2; g.lineJoin = 'round'; g.stroke();
    g.fillStyle = p.color; g.fill();
    g.strokeStyle = p.light; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, 0); g.stroke();
    g.beginPath(); g.moveTo(-2, 0); g.lineTo(1, -4); g.moveTo(-2, 0); g.lineTo(1, 4); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.2;
    g.beginPath(); g.arc(0, 0, 16 + Math.sin(p.anim * 0.5) * 1.5, -0.9, 0.9); g.stroke();
  } else {
    g.rotate(p.anim * 0.2);
    const outer = [];
    for (let i = 0; i < 8; i++) {
      const ang = i * Math.PI / 4;
      const r = i % 2 === 0 ? 12.5 : 4.8;
      outer.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r });
    }
    strokeFillPoly(g, outer, p.light, STICK_INK, 2.0);
    const inner = [];
    for (let i = 0; i < 8; i++) {
      const ang = i * Math.PI / 4;
      const r = i % 2 === 0 ? 8.2 : 3.0;
      inner.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r });
    }
    g.fillStyle = '#FFFBE0'; pxPoly(g, inner.map(q => [q.x, q.y]), '#FFFBE0');
    fillCircle(g, 0, 0, 2.6, '#FFFFFF');
    g.strokeStyle = 'rgba(255,244,170,0.55)'; g.lineWidth = 1.2;
    g.beginPath(); g.arc(0, 0, 16 + Math.sin(p.anim * 0.6) * 1.5, 0, Math.PI * 2); g.stroke();
  }
  g.restore();
}

function drawImpact(g, im) {
  const k = clamp(im.frames / im.max, 0, 1);
  const r = im.size * (0.72 + 0.5 * k);
  const rot = im.rot;
  g.save();
  g.translate(Math.round(im.x), Math.round(im.y));
  const pts = [];
  const spikes = 8;
  for (let i = 0; i < spikes * 2; i++) {
    const ang = rot + i * Math.PI / spikes;
    const rad = i % 2 === 0 ? r * (i % 4 === 0 ? 1.25 : 0.86) : r * 0.34;
    pts.push([Math.cos(ang) * rad, Math.sin(ang) * rad]);
  }
  pxPoly(g, pts, STICK_INK);
  for (let i = 0; i < pts.length; i++) { pts[i][0] *= 0.72; pts[i][1] *= 0.78; }
  pxPoly(g, pts, im.color);
  for (let i = 0; i < 8; i += 2) {
    const ang = rot + i * Math.PI / spikes;
    pxLine(g, 0, 0, Math.cos(ang) * r * 0.62, Math.sin(ang) * r * 0.62, '#FFFFFF', 1.4);
  }
  g.fillStyle = '#FFFFFF';
  g.fillRect(-1.5, -1.5, 3, 3);
  g.restore();
}

function drawParticles(g) {
  for (const p of game.particles) {
    const k = clamp(p.life / p.maxLife, 0, 1);
    g.globalAlpha = Math.min(1, 0.35 + k * 0.9);
    g.fillStyle = p.color;
    const s = Math.max(1, Math.round(p.size * (0.5 + k * 0.5)));
    if (p.shape === 'spark') {
      g.fillRect(Math.round(p.x - s), Math.round(p.y), s * 2 + 1, 1);
      g.fillRect(Math.round(p.x), Math.round(p.y - s), 1, s * 2 + 1);
    } else {
      g.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
    }
  }
  g.globalAlpha = 1;
}

function drawGhosts(g) {
  for (const gh of game.ghosts) {
    const k = clamp(gh.life / gh.maxLife, 0, 1);
    drawStickPose(g, gh.x, gh.feetY, gh.facing, gh.char, gh.pose, { ghost: true, alpha: 0.34 * k, t: gh.t });
  }
}

/* --------------------------------------------------------------------------
   HUD de luta (estilo Alpha) + anúncios
   -------------------------------------------------------------------------- */
function drawHealthBar(g, f, side, x, y, w, h) {
  // side 1 = P1 (barra à esquerda), -1 = P2 (barra à direita)
  const pct = clamp(f.hp / START_HP, 0, 1);
  const skew = side === 1 ? 6 : -6;
  // placa de fundo
  g.save();
  g.translate(x, y);
  g.beginPath();
  if (side === 1) {
    g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w - skew, h); g.lineTo(skew, h);
  } else {
    g.moveTo(skew, 0); g.lineTo(w + skew, 0); g.lineTo(w, h); g.lineTo(0, h);
  }
  g.closePath();
  g.fillStyle = '#0B0615'; g.fill();
  g.strokeStyle = '#F2E7D0'; g.lineWidth = 2.2; g.stroke();

  g.beginPath();
  const inset = 3;
  const iw = w - inset * 2 - Math.abs(skew);
  if (side === 1) {
    g.moveTo(inset + skew, inset); g.lineTo(inset + skew + iw, inset); g.lineTo(inset + iw, h - inset); g.lineTo(inset, h - inset);
  } else {
    g.moveTo(inset, inset); g.lineTo(inset + iw, inset); g.lineTo(inset + skew + iw, h - inset); g.lineTo(inset + skew, h - inset);
  }
  g.closePath();
  g.fillStyle = '#251331'; g.fill();
  g.clip();

  const fillW = iw * pct;
  let c1 = '#28C76F', c2 = '#83F28F';
  if (pct < 0.28) { c1 = '#E23B2E'; c2 = '#FF7C5C'; }
  else if (pct < 0.55) { c1 = '#F2A02E'; c2 = '#FFE066'; }
  const startX = side === 1 ? inset + skew : inset + skew + iw - fillW;
  const grad = g.createLinearGradient(0, inset, 0, h - inset);
  grad.addColorStop(0, c2); grad.addColorStop(0.45, c1); grad.addColorStop(1, side === 1 ? '#0E6B3A' : '#0E6B3A');
  g.fillStyle = grad;
  g.fillRect(startX, inset, fillW, h - inset * 2);
  // segmentos
  g.strokeStyle = 'rgba(10,6,20,0.31)'; g.lineWidth = 1;
  for (let i = 1; i < 10; i++) {
    const gx = inset + skew + (iw / 10) * i;
    g.beginPath(); g.moveTo(gx, inset); g.lineTo(gx - skew * 0.4, h - inset); g.stroke();
  }
  g.fillStyle = 'rgba(255,255,255,0.28)';
  g.fillRect(startX, inset + 1, fillW, 2);
  g.restore();
}

function drawMeter(g, f, side, x, y, w, h) {
  const pct = clamp(f.meter / MAX_METER, 0, 1);
  const full = pct >= 1;
  const segs = 8;
  const gap = 2;
  const sw = (w - gap * (segs - 1)) / segs;
  for (let i = 0; i < segs; i++) {
    const sx = side === 1 ? x + i * (sw + gap) : x + w - sw - i * (sw + gap);
    const segFill = clamp(pct * segs - i, 0, 1);
    pxRect(g, sx - 1, y - 1, sw + 2, h + 2, '#0B0615');
    pxRect(g, sx, y, sw, h, '#2A173B');
    if (segFill > 0) {
      const c = full ? (Math.sin(game.flowTime * 0.3) > 0 ? '#FFF3A8' : GOLD) : f.char.color;
      pxRect(g, sx, y, sw * segFill, h, c);
      pxRect(g, sx, y, sw * segFill, 1, full ? '#FFFFFF' : f.char.light);
    }
    if (full && segFill >= 1) pxRect(g, sx, y, sw, h, GOLD);
  }
}

function drawFightHUD(g) {
  const fs = game.f;
  // placas do topo
  pxRect(g, 0, 0, W, 42, 'rgba(9,5,19,0.80)');
  pxRect(g, 0, 42, W, 1, 'rgba(255,255,255,0.10)');
  pxRect(g, 0, 43, W, 1, 'rgba(0,0,0,0.35)');

  drawHealthBar(g, fs[0], 1, 12, 9, 142, 14);
  drawHealthBar(g, fs[1], -1, 230, 9, 142, 14);

  // nomes e estilos
  drawText(g, fs[0].char.name, 17, 27, { scale: 1, color: fs[0].char.light, outline: '#08040F', ow: 1, align: 'left' });
  drawText(g, fs[1].char.name, 367, 27, { scale: 1, color: fs[1].char.light, outline: '#08040F', ow: 1, align: 'right' });
  drawText(g, fs[0].char.style, 17, 35, { scale: 1, color: '#BFB0DB', outline: '#08040F', ow: 1 });
  drawText(g, fs[1].char.style, 367, 35, { scale: 1, color: '#BFB0DB', outline: '#08040F', ow: 1, align: 'right' });

  // timer central
  pxRect(g, 164, 3, 56, 40, '#0B0615');
  pxRect(g, 166, 5, 52, 36, '#241238');
  pxRect(g, 166, 5, 52, 1, GOLD);
  pxRect(g, 166, 40, 52, 1, '#6C4A14');
  const secs = Math.max(0, Math.ceil(game.timerFrames / 60));
  const urgent = secs <= 10 && game.phase === 'fight';
  drawText(g, pad2(secs), 192, 7, { scale: 2, color: urgent ? '#FF6B5B' : GOLD, outline: '#08040F', ow: 1, align: 'center' });
  drawText(g, 'ROUND ' + game.round, 192, 27, { scale: 1, color: '#E3D6F6', outline: '#08040F', ow: 1, align: 'center' });

  // rounds vencidos (bolinhas) em uma faixa logo abaixo do relógio
  pxRect(g, 158, 43, 68, 11, 'rgba(9,5,19,0.84)');
  pxRect(g, 158, 53, 68, 1, 'rgba(255,255,255,0.10)');
  for (let i = 0; i < WINS_NEEDED; i++) {
    const w0 = i < game.wins[0];
    const x0 = 176 - i * 10, x1 = 208 + i * 10;
    fillCircle(g, x0, 48, 3.8, '#0B0615');
    fillCircle(g, x0, 48, 2.5, w0 ? GOLD : '#4A3765');
    if (w0) fillCircle(g, x0 - 0.6, 47.3, 0.8, '#FFF6C8');
    fillCircle(g, x1, 48, 3.8, '#0B0615');
    fillCircle(g, x1, 48, 2.5, i < game.wins[1] ? GOLD : '#4A3765');
    if (i < game.wins[1]) fillCircle(g, x1 - 0.6, 47.3, 0.8, '#FFF6C8');
  }

  // barras de especial na base
  drawMeter(g, fs[0], 1, 16, 229, 130, 5);
  drawMeter(g, fs[1], -1, 238, 229, 130, 5);
  drawText(g, fs[0].meter >= MAX_METER ? 'ESPECIAL PRONTO!' : 'ESPECIAL', 16, 217, { scale: 1, color: fs[0].meter >= MAX_METER ? GOLD : '#C7B8E0', outline: '#08040F', ow: 1 });
  drawText(g, fs[1].meter >= MAX_METER ? 'ESPECIAL PRONTO!' : 'ESPECIAL', 368, 217, { scale: 1, color: fs[1].meter >= MAX_METER ? GOLD : '#C7B8E0', outline: '#08040F', ow: 1, align: 'right' });

  // combos
  for (let i = 0; i < 2; i++) {
    const f = fs[i];
    if (f.comboHits >= 2 && f.comboPopup > 0) {
      const pop = 1 + Math.max(0, Math.min(4, (f.comboPopup - 50))) * 0.5;
      const x = i === 0 ? 66 : 318;
      const y = 68;
      drawText(g, f.comboHits + ' HITS', x, y, { scale: 2, color: GOLD, outline: '#08040F', ow: 2, align: 'center', shadow: { color: '#8E1E1E', x: 2, y: 2 } });
      drawText(g, f.comboDamage + ' DE DANO', x, y + 22, { scale: 1, color: '#FFF0CF', outline: '#08040F', ow: 1, align: 'center' });
    }
  }

  // nome do especial quando ativado
  if (game.superBanner) {
    const b = game.superBanner;
    if (b.frames > 6 || Math.floor(b.frames / 3) % 2 === 0) {
      drawText(g, b.text, 192, 58, { scale: 2, color: b.color, outline: '#08040F', ow: 2, align: 'center', shadow: { color: '#000000', x: 2, y: 2 } });
    }
  }
}

function drawAnnouncements(g) {
  if (game.phase === 'intro') {
    if (game.introFrame < 40) {
      const t = game.introFrame;
      const slam = t < 8 ? 2 : 0;
      drawText(g, 'ROUND ' + game.round, 192, 92 - slam, { scale: 4, color: GOLD, outline: '#120C22', ow: 3, align: 'center', shadow: { color: '#7A1C1C', x: 3, y: 3 } });
    } else {
      const k = game.introFrame - 40;
      const s = k < 6 ? 5 : 4;
      drawText(g, 'LUTE!', 192, 88 + (5 - s) * 4, { scale: s, color: '#FFF6E6', outline: '#120C22', ow: 3, align: 'center', shadow: { color: '#8E1E1E', x: 3, y: 3 } });
    }
  } else if (game.phase === 'ko') {
    const t = game.koFrame;
    if (t < 95) {
      const s = t < 6 ? 7 : 6;
      drawText(g, game.koText, 192, 74 + (6 - s) * 3, { scale: s, color: t < 6 ? '#FFFFFF' : GOLD, outline: '#120C22', ow: 4, align: 'center', shadow: { color: '#8B1A1A', x: 4, y: 4 } });
    }
    if (t >= 22 && t < 95 && game.koPerfect) {
      drawText(g, 'PERFEITO!', 192, 127, { scale: 2, color: '#FFE89A', outline: '#120C22', ow: 2, align: 'center' });
    }
    if (t >= 92) {
      let sub = '';
      if (game.koWinner >= 0) sub = game.f[game.koWinner].char.name + ' VENCEU O ROUND';
      else if (game.finishReason === 'time') sub = 'TEMPO IGUAL. ROUND REPETIDO.';
      else sub = 'OS DOIS CAÍRAM. ROUND REPETIDO.';
      const s = clamp((t - 92) / 10, 0, 1);
      pxRect(g, 52, 94, 280, 40, 'rgba(9,5,19,0.82)');
      pxRect(g, 52, 94, 280, 1, GOLD); pxRect(g, 52, 133, 280, 1, GOLD);
      drawText(g, sub, 192, 104, { scale: 1, color: '#FFF6E6', outline: '#08040F', ow: 1, align: 'center' });
      if (game.matchWinner >= 0) {
        drawText(g, 'MELHOR DE 3 DECIDIDO!', 192, 118, { scale: 1, color: GOLD, outline: '#08040F', ow: 1, align: 'center' });
      }
    }
  }
}

/* Desenha o mundo da luta (fundo, sticks, projéteis, efeitos). */
function drawFightWorld(g) {
  const stage = game.stageIndex;
  g.drawImage(getStageCanvas(stage), 0, 0);
  drawStageFx(g, stage, 'back');

  const fs = game.f.filter(Boolean);
  const sx = game.shake > 0.2 ? Math.round((Math.random() * 2 - 1) * game.shake) : 0;
  const sy = game.shake > 0.2 ? Math.round((Math.random() * 2 - 1) * game.shake * 0.6) : 0;

  g.save();
  g.translate(sx, sy);

  drawGhosts(g);

  // sombras primeiro, depois lutadores ordenados pela altura (quem está mais alto fica na frente)
  const sorted = fs.slice().sort((a, b) => a.y - b.y);
  for (const f of sorted) drawFighter(g, f);

  for (const p of game.projectiles) drawProjectile(g, p);
  drawParticles(g);
  for (const im of game.impacts) drawImpact(g, im);

  // nome do especial sobre o lutador que soltou
  if (game.superBanner && game.superBanner.frames > 40) {
    const f = game.f[game.superBanner.slot];
    if (f) {
      drawText(g, game.superBanner.text, clamp(f.x, 64, W - 64), FLOOR - f.y - 104, { scale: 1, color: f.char.light, outline: '#08040F', ow: 1, align: 'center' });
    }
  }

  g.restore();

  drawStageFx(g, stage, 'front');

  if (game.phase === 'intro' || game.phase === 'fight' || game.phase === 'ko') {
    drawFightHUD(g);
    drawAnnouncements(g);
  }
}
