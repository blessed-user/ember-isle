import { BEACONS, LANDMARKS, ROADS, coastRadius, landRadius } from './terrain.js';

/* ------------------------------------------------------------------ *
 *  EMBER ISLE — HUD: task panel, compass, minimap, prompt, full map
 * ------------------------------------------------------------------ */

const WHERE = ['Ember Dock', "Warden's Lighthouse", 'Sunken Gate', 'Aether Relay Tower', 'Hollow Bell'];
const BIG = { cx: 335, cy: 330, s: 2.42 };
const MINI = { cx: 100, cy: 100, s: 0.86 };
const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function angDiff(a, b) {
  return ((a - b + 540) % 360) - 180;
}

function poly(ctx, cx, cy, s, rFn, n = 140) {
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    const r = rFn(a);
    const x = cx + Math.cos(a) * r * s, y = cy + Math.sin(a) * r * s;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function text(ctx, str, x, y, o = {}) {
  ctx.font = o.font || '600 13px "Segoe UI", sans-serif';
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.baseline || 'middle';
  if (o.halo) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = o.haloW || 4;
    ctx.strokeStyle = o.halo;
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = o.fill || '#f1e6d2';
  ctx.fillText(str, x, y);
}

/* ------------------------- landmark icons ------------------------- */

function iconLighthouse(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  // base
  ctx.fillStyle = '#5c4226';
  ctx.fillRect(-9, 2, 18, 3.5);
  // tower stripes (white / red)
  const bands = 4, w0 = 7.5, w1 = 4.2, h = 24;
  for (let i = 0; i < bands; i++) {
    const ya = 2 - (i * h) / bands, yb = 2 - ((i + 1) * h) / bands;
    const wa = w0 + ((w1 - w0) * (i / bands)), wb = w0 + ((w1 - w0) * ((i + 1) / bands));
    ctx.beginPath();
    ctx.moveTo(-wa, ya); ctx.lineTo(wa, ya); ctx.lineTo(wb, yb); ctx.lineTo(-wb, yb); ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#f7efe0' : '#d14a30';
    ctx.fill();
    ctx.strokeStyle = '#4e3620'; ctx.lineWidth = 1.3; ctx.stroke();
  }
  // lamp + cap
  ctx.fillStyle = '#5c4226'; ctx.fillRect(-5.6, -24.5, 11.2, 3);
  ctx.fillStyle = '#ffd15c'; ctx.fillRect(-3.6, -29.5, 7.2, 5);
  ctx.strokeStyle = '#5c4226'; ctx.lineWidth = 1.2; ctx.strokeRect(-3.6, -29.5, 7.2, 5);
  ctx.beginPath(); ctx.moveTo(-5.5, -29.5); ctx.lineTo(0, -36); ctx.lineTo(5.5, -29.5); ctx.closePath();
  ctx.fillStyle = '#d14a30'; ctx.fill(); ctx.stroke();
  // light rays
  ctx.strokeStyle = 'rgba(255,170,60,0.95)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(5, -27); ctx.lineTo(15, -31); ctx.moveTo(5, -26); ctx.lineTo(14, -22); ctx.stroke();
  ctx.restore();
}

function iconBell(ctx, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = '#5c4226'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-12, 9); ctx.lineTo(-12, -9); ctx.moveTo(12, 9); ctx.lineTo(12, -9); ctx.stroke();
  ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(-16, -10); ctx.lineTo(16, -10); ctx.stroke();
  // bell
  ctx.fillStyle = '#e0a43a'; ctx.strokeStyle = '#4e3620'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-5.5, 4); ctx.quadraticCurveTo(-5.5, -6, 0, -6.5); ctx.quadraticCurveTo(5.5, -6, 5.5, 4); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 5.5, 2, 0, TAU); ctx.fillStyle = '#4e3620'; ctx.fill();
  ctx.strokeStyle = '#5c4226'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -6.5); ctx.stroke();
  ctx.restore();
}

function iconTower(ctx, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const h = 30, wb = 10, wt = 4.5;
  ctx.strokeStyle = '#5c4226'; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-wb, 8); ctx.lineTo(-wt, 8 - h); ctx.moveTo(wb, 8); ctx.lineTo(wt, 8 - h);
  ctx.stroke();
  ctx.lineWidth = 1.3;
  const lv = 4;
  for (let i = 0; i < lv; i++) {
    const ya = 8 - (i * h) / lv, yb = 8 - ((i + 1) * h) / lv;
    const wa = wb + ((wt - wb) * i) / lv, wb2 = wb + ((wt - wb) * (i + 1)) / lv;
    ctx.beginPath();
    ctx.moveTo(-wa, ya); ctx.lineTo(wa, ya);
    ctx.moveTo(-wa, ya); ctx.lineTo(wb2, yb);
    ctx.moveTo(wa, ya); ctx.lineTo(-wb2, yb);
    ctx.stroke();
  }
  ctx.fillStyle = '#5c4226'; ctx.fillRect(-7, -24, 14, 2.6); ctx.fillRect(-4.5, -28, 9, 4);
  ctx.strokeStyle = '#5c4226'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(0, -36); ctx.stroke();
  ctx.fillStyle = '#e2482c'; ctx.beginPath(); ctx.arc(0, -37.5, 2.6, 0, TAU); ctx.fill();
  ctx.restore();
}

function iconGate(ctx, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.fillStyle = '#f7efe0'; ctx.strokeStyle = '#4e3620'; ctx.lineWidth = 1.5;
  // lintel + columns
  ctx.fillRect(-14, -16, 28, 5); ctx.strokeRect(-14, -16, 28, 5);
  const cols = [[-11.5, 7, -11], [-4, 7, -11], [4, 10, -11], [11.5, 5, -11]];
  for (const [cx0, top] of cols) {
    ctx.fillStyle = '#f2e7d2';
    ctx.fillRect(cx0 - 2.6, top, 5.2, 22); ctx.strokeRect(cx0 - 2.6, top, 5.2, 22);
    ctx.fillStyle = '#5c4226'; ctx.fillRect(cx0 - 3.6, top - 1.6, 7.2, 2.4);
  }
  // waves
  ctx.strokeStyle = '#2f86a8'; ctx.lineWidth = 1.8;
  for (let r = 0; r < 2; r++) {
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const px = -16 + (i * 32) / 20, py = 11 + r * 4.4 + Math.sin(i * 1.15 + r) * 1.5;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function iconDock(ctx, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.fillStyle = '#e8d5a8'; ctx.strokeStyle = '#4e3620'; ctx.lineWidth = 1.6;
  // pier planks into the water (south)
  ctx.beginPath(); ctx.rect(-4.5, -6, 9, 28); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-4.5, -2 + i * 4.2); ctx.lineTo(4.5, -2 + i * 4.2); ctx.stroke(); }
  // lantern
  ctx.fillStyle = '#5c4226'; ctx.fillRect(-8, -13, 3, 15);
  ctx.fillStyle = '#ffb24a'; ctx.beginPath(); ctx.arc(-6.5, -15, 3.6, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#5c4226'; ctx.lineWidth = 1.3; ctx.stroke();
  // little roofed shed
  ctx.fillStyle = '#f7efe0'; ctx.strokeStyle = '#4e3620'; ctx.lineWidth = 1.5;
  ctx.fillRect(5, -12, 12, 9); ctx.strokeRect(5, -12, 12, 9);
  ctx.beginPath(); ctx.moveTo(3, -12); ctx.lineTo(11, -19); ctx.lineTo(19, -12); ctx.closePath(); ctx.fillStyle = '#d14a30'; ctx.fill(); ctx.stroke();
  // waves
  ctx.strokeStyle = '#2f86a8'; ctx.lineWidth = 1.7;
  for (let r = 0; r < 2; r++) {
    ctx.beginPath();
    for (let i = 0; i <= 18; i++) {
      const px = -16 + (i * 32) / 18, py = 17 + r * 4.6 + Math.sin(i * 1.2 + r * 1.3) * 1.4;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

const ICONS = { lighthouse: iconLighthouse, bell: iconBell, tower: iconTower, gate: iconGate, dock: iconDock };
const LABEL_POS = {
  lighthouse: [0, 24, 'center', 'Warden\'s Lighthouse'],
  bell: [-2, 26, 'center', 'Hollow Bell'],
  tower: [0, 26, 'center', 'Aether Relay Tower'],
  gate: [0, 32, 'center', 'Sunken Gate'],
  dock: [0, -66, 'center', 'Ember Dock'],
};

/* --------------------------- static layers ------------------------ */

function drawIslandBase(ctx, cx, cy, s, detail) {
  // gridded sea
  ctx.strokeStyle = 'rgba(180,225,245,0.055)';
  ctx.lineWidth = 1;
  const lim = 124;
  for (let v = -lim; v <= lim; v += 20) {
    ctx.beginPath(); ctx.moveTo(cx + v * s, cy - lim * s); ctx.lineTo(cx + v * s, cy + lim * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - lim * s, cy + v * s); ctx.lineTo(cx + lim * s, cy + v * s); ctx.stroke();
  }
  // depth rings in the sea
  if (detail) {
    const rings = [7, 15, 25, 38];
    rings.forEach((k, i) => {
      poly(ctx, cx, cy, s, (a) => coastRadius(a) + k, 150);
      ctx.strokeStyle = `rgba(150,220,240,${0.3 - i * 0.055})`;
      ctx.lineWidth = i === 0 ? 1.6 : 1.2;
      ctx.setLineDash(i === 0 ? [] : [6, 7]);
      ctx.stroke();
    });
    ctx.setLineDash([]);
  }
  // coast halo
  poly(ctx, cx, cy, s, (a) => landRadius(a) + 3.2, 150);
  ctx.fillStyle = 'rgba(120,200,214,0.28)';
  ctx.fill();

  // land (sand / beach)
  poly(ctx, cx, cy, s, (a) => landRadius(a), 160);
  ctx.fillStyle = detail ? '#dcc794' : '#cdb987';
  ctx.fill();
  if (detail) {
    ctx.strokeStyle = '#5e4529';
    ctx.lineWidth = 3.4;
    ctx.lineJoin = 'round';
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#f3e2b8';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // grass interior
  const interior = (a) => Math.max(8, landRadius(a) - 8.5);
  if (detail) {
    poly(ctx, cx, cy, s, interior, 150);
    ctx.fillStyle = '#a6be7c';
    ctx.fill();
    const layers = [
      [0.8, 'rgba(142,172,104,0.62)'],
      [0.62, 'rgba(124,154,88,0.6)'],
      [0.44, 'rgba(158,170,110,0.55)'],
    ];
    for (const [k, col] of layers) {
      poly(ctx, cx, cy, s, (a) => interior(a) * k, 130);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = 'rgba(74,58,32,0.28)';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([2, 5]);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // little tree tufts
    let seed = 987654321;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    let n = 0, guard = 0;
    while (n < 110 && guard++ < 2000) {
      const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.78;
      const wx = Math.cos(a) * r * 88, wz = Math.sin(a) * r * 88;
      const rr0 = Math.hypot(wx, wz);
      if (rr0 > landRadius(Math.atan2(wz, wx)) - 12) continue;
      if (LANDMARKS.some((l) => Math.hypot(l.x - wx, l.z - wz) < 11)) continue;
      if (BEACONS.some((b) => Math.hypot(b.x - wx, b.z - wz) < 7)) continue;
      const px = cx + wx * s, py = cy + wz * s;
      ctx.fillStyle = n % 3 === 0 ? 'rgba(72,112,62,0.7)' : 'rgba(88,128,70,0.62)';
      ctx.beginPath(); ctx.arc(px, py, 1.8 + rnd() * 1.5, 0, TAU); ctx.fill();
      n++;
    }
  }

  // roads
  for (const line of ROADS) {
    ctx.beginPath();
    line.forEach(([wx, wz], i) => {
      const px = cx + wx * s, py = cy + wz * s;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (detail) {
      ctx.strokeStyle = 'rgba(84,60,34,0.55)'; ctx.lineWidth = 8.5; ctx.stroke();
      ctx.strokeStyle = '#b48e5a'; ctx.lineWidth = 5.2; ctx.stroke();
      ctx.strokeStyle = '#e2c58c'; ctx.lineWidth = 1.4; ctx.setLineDash([4, 6]); ctx.stroke(); ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = '#6d4f31'; ctx.lineWidth = 3.2; ctx.stroke();
      ctx.strokeStyle = '#c09a64'; ctx.lineWidth = 1.3; ctx.stroke();
    }
  }
}

function buildBigStatic() {
  const c = document.createElement('canvas');
  c.width = 960; c.height = 640;
  const x = c.getContext('2d');
  const { cx, cy, s } = BIG;
  const P = (wx, wz) => [cx + wx * s, cy + wz * s];

  const g = x.createLinearGradient(0, 0, 0, 640);
  g.addColorStop(0, '#0d2a3e'); g.addColorStop(0.5, '#12405a'); g.addColorStop(1, '#0b2334');
  x.fillStyle = g; x.fillRect(0, 0, 960, 640);

  // soft sea glow behind the island
  const rg = x.createRadialGradient(cx, cy, 40, cx, cy, 320);
  rg.addColorStop(0, 'rgba(90,190,215,0.20)'); rg.addColorStop(1, 'rgba(90,190,215,0)');
  x.fillStyle = rg; x.fillRect(0, 0, 660, 640);

  drawIslandBase(x, cx, cy, s, true);

  // landmark icons + names
  for (const l of LANDMARKS) {
    const [px, py] = P(l.x, l.z);
    x.save();
    x.shadowColor = 'rgba(30,20,8,0.45)'; x.shadowBlur = 8; x.shadowOffsetY = 3;
    ICONS[l.id](x, px, py);
    x.restore();
    const [ox, oy, align, label] = LABEL_POS[l.id];
    text(x, label, px + ox, py + oy, {
      font: '700 13.5px Georgia, "Times New Roman", serif', align, fill: '#34230f',
      halo: 'rgba(246,233,206,0.95)', haloW: 4.5,
    });
  }

  // title
  text(x, 'EMBER ISLE', 70, 52, { font: '700 34px Georgia, "Palatino Linotype", serif', fill: '#ffe2b2' });
  text(x, 'CHART OF THE FIVE EMBER BEACONS', 72, 78, { font: '700 10.5px "Segoe UI", sans-serif', fill: '#d9b98a' });

  // compass rose (bottom-left of the map area)
  {
    const rx = 78, ry = 566;
    x.save();
    x.translate(rx, ry);
    x.strokeStyle = 'rgba(255,220,170,0.5)'; x.lineWidth = 1.5;
    x.beginPath(); x.arc(0, 0, 27, 0, TAU); x.stroke();
    x.strokeStyle = 'rgba(255,220,170,0.22)'; x.lineWidth = 1;
    x.beginPath(); x.arc(0, 0, 21, 0, TAU); x.stroke();
    // 4-point star
    for (let i = 0; i < 4; i++) {
      x.save(); x.rotate((i * Math.PI) / 2);
      x.beginPath(); x.moveTo(0, -34); x.lineTo(6, -6); x.lineTo(-6, -6); x.closePath();
      x.fillStyle = i === 0 ? '#ffb14a' : 'rgba(245,225,195,0.75)'; x.fill();
      x.restore();
    }
    x.beginPath(); x.arc(0, 0, 3, 0, TAU); x.fillStyle = '#0f2c40'; x.fill();
    text(x, 'N', 0, -44, { font: '700 13px Georgia, serif', align: 'center', fill: '#ffe2b2' });
    x.restore();
  }

  // frame
  rr(x, 12, 12, 936, 616, 18);
  x.strokeStyle = 'rgba(255,205,140,0.4)'; x.lineWidth = 2; x.stroke();
  rr(x, 19, 19, 922, 602, 13);
  x.strokeStyle = 'rgba(255,205,140,0.13)'; x.lineWidth = 1; x.stroke();
  return c;
}

function buildMiniStatic() {
  const c = document.createElement('canvas');
  c.width = 200; c.height = 200;
  const x = c.getContext('2d');
  const { cx, cy, s } = MINI;

  const g = x.createRadialGradient(cx, cy, 10, cx, cy, 140);
  g.addColorStop(0, '#1a5674'); g.addColorStop(1, '#0e3048');
  x.fillStyle = g; rr(x, 0, 0, 200, 200, 12); x.fill();

  drawIslandBase(x, cx, cy, s, false);

  // landmark pips
  for (const l of LANDMARKS) {
    const px = cx + l.x * s, py = cy + l.z * s;
    x.fillStyle = '#3b2a15';
    x.strokeStyle = 'rgba(250,238,212,0.9)'; x.lineWidth = 1.2;
    x.beginPath(); x.rect(px - 2.6, py - 2.6, 5.2, 5.2); x.fill(); x.stroke();
  }
  return c;
}

/* ------------------------------- HUD ------------------------------ */

export function createHud() {
  const $ = (id) => document.getElementById(id);
  const taskPanel = $('task-panel');
  const taskList = $('task-list');
  const progressEl = $('progress-count');
  const nextLine = $('next-line');
  const nextText = $('next-text');
  const promptEl = $('prompt');
  const promptText = $('prompt-text');
  const speedEl = $('speed');
  const speedVal = $('speed-val');
  const bigmap = $('bigmap');
  const compass = $('compass');
  const cctx = compass.getContext('2d');
  const minimap = $('minimap');
  const mctx = minimap.getContext('2d');
  const bigCanvas = $('bigmap-canvas');
  const bctx = bigCanvas.getContext('2d');
  const elShard = $('shard-count');
  const elQuest = $('quest-count');
  const dialogueEl = $('dialogue');
  const dlgName = $('dlg-name');
  const dlgRole = $('dlg-role');
  const dlgText = $('dlg-text');
  const toastEl = $('toast');
  let toastTimer = null;

  function showDialogue(v, line, total) {
    dlgName.textContent = v.name;
    dlgRole.textContent = v.role + ' · ' + (line + 1) + '/' + total;
    dlgText.textContent = v.lines[line];
    dialogueEl.classList.remove('hidden');
  }
  function hideDialogue() { dialogueEl.classList.add('hidden'); }
  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2600);
  }

  // task list rows
  const rows = [];
  BEACONS.forEach((b, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="tick"></span><span class="bname">${b.name}</span><span class="where">${WHERE[i]}</span>`;
    taskList.appendChild(li);
    rows.push(li);
  });
  const finalLi = document.createElement('li');
  finalLi.className = 'final';
  finalLi.innerHTML = '<span class="tick"></span><span class="bname">Awaken the island</span><span class="where">Isle</span>';
  taskList.appendChild(finalLi);

  const miniStatic = buildMiniStatic();
  const bigStatic = buildBigStatic();

  let mapOpen = false;
  let lastPrompt = null;
  let lastSpeed = -1;

  function setMapOpen(v) {
    mapOpen = v;
    bigmap.classList.toggle('hidden', !mapOpen);
  }
  function toggleMap() { setMapOpen(!mapOpen); return mapOpen; }

  /* --------------------------- compass --------------------------- */
  function drawCompass(heading, targetBearing, hasTarget) {
    const ctx = cctx, W = 440, H = 46, cx = 220, ppd = 3.05;
    ctx.clearRect(0, 0, W, H);

    // soft gradient edge shading
    for (let d = 0; d < 360; d += 10) {
      const diff = angDiff(d, heading);
      if (Math.abs(diff) > 68) continue;
      const x = cx + diff * ppd;
      const edge = 1 - Math.min(1, Math.abs(diff) / 68);
      const alpha = 0.35 + 0.65 * edge;
      const major = d % 90 === 0, mid = d % 45 === 0;
      ctx.strokeStyle = major ? `rgba(255,228,186,${0.95 * alpha})` : `rgba(232,216,190,${0.62 * alpha})`;
      ctx.lineWidth = major ? 2 : 1.2;
      ctx.beginPath(); ctx.moveTo(x, 4); ctx.lineTo(x, major ? 15 : mid ? 11 : 8); ctx.stroke();
      if (major) {
        text(ctx, ['N', 'E', 'S', 'W'][d / 90], x, 25, { font: '700 14px Georgia, serif', align: 'center', fill: `rgba(255,232,194,${alpha})` });
      } else if (mid) {
        text(ctx, ['NE', 'SE', 'SW', 'NW'][(d - 45) / 90], x, 23, { font: '700 9.5px "Segoe UI", sans-serif', align: 'center', fill: `rgba(240,224,198,${0.8 * alpha})` });
      } else {
        ctx.fillStyle = `rgba(232,216,190,${0.35 * alpha})`;
        ctx.beginPath(); ctx.arc(x, 22, 1.1, 0, TAU); ctx.fill();
      }
    }

    // centre caret
    ctx.fillStyle = '#ffb14a';
    ctx.beginPath(); ctx.moveTo(cx - 5, 46); ctx.lineTo(cx + 5, 46); ctx.lineTo(cx, 37); ctx.closePath(); ctx.fill();

    // target marker
    if (hasTarget) {
      const diff = angDiff(targetBearing, heading);
      const clamped = Math.max(-62, Math.min(62, diff));
      const x = cx + clamped * ppd;
      ctx.save();
      ctx.shadowColor = 'rgba(255,140,40,0.95)'; ctx.shadowBlur = 12;
      ctx.fillStyle = '#ff9a2e';
      ctx.beginPath(); ctx.moveTo(x, 2.5); ctx.lineTo(x + 6.5, 12); ctx.lineTo(x, 21.5); ctx.lineTo(x - 6.5, 12); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#ffe9c4'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.fillStyle = 'rgba(255,170,70,0.9)';
      ctx.fillRect(x - 1.3, 21.5, 2.6, 13);
      if (Math.abs(diff) > 62) {
        ctx.fillStyle = '#ffcf6a';
        const s = diff > 0 ? 1 : -1;
        ctx.beginPath(); ctx.moveTo(x + s * 8, 12); ctx.lineTo(x + s * 1, 8); ctx.lineTo(x + s * 1, 16); ctx.closePath(); ctx.fill();
      }
    }
  }

  /* --------------------------- minimap --------------------------- */
  function arrow(ctx, px, py, yaw, scale, fill, stroke) {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.PI - yaw);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(6, 6.5); ctx.lineTo(0, 3.4); ctx.lineTo(-6, 6.5); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore();
  }

  function drawMinimap(s) {
    const ctx = mctx, { cx, cy, s: sc } = MINI;
    const P = (wx, wz) => [cx + wx * sc, cy + wz * sc];
    ctx.clearRect(0, 0, 200, 200);
    ctx.drawImage(miniStatic, 0, 0);

    const ni = s.nextIndex;
    const [tx, ty] = ni >= 0 ? P(BEACONS[ni].x, BEACONS[ni].z) : [0, 0];
    const [px, py] = P(s.player.x, s.player.z);

    // route
    if (ni >= 0 && !s.awake) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,166,64,0.95)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = -s.t * 16;
      ctx.shadowColor = 'rgba(255,140,40,0.85)'; ctx.shadowBlur = 7;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.restore();
    }

    // beacons
    for (let i = 0; i < BEACONS.length; i++) {
      const b = BEACONS[i];
      const [bx, by] = P(b.x, b.z);
      if (i === ni && !s.awake) {
        const pul = 0.5 + 0.5 * Math.sin(s.t * 4.2);
        ctx.strokeStyle = `rgba(255,206,110,${0.55 + 0.4 * pul})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(bx, by, 7 + pul * 3, 0, TAU); ctx.stroke();
      }
      ctx.save();
      if (s.lit[i]) {
        ctx.shadowColor = 'rgba(255,150,40,0.95)'; ctx.shadowBlur = 9;
        ctx.fillStyle = '#ffb02e';
      } else {
        ctx.fillStyle = '#8b9698';
      }
      ctx.beginPath(); ctx.arc(bx, by, 4.1, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = s.lit[i] ? '#4f2707' : '#11222e';
      ctx.lineWidth = 1.3; ctx.stroke();
      if (s.lit[i]) {
        ctx.fillStyle = '#fff3cf';
        ctx.beginPath(); ctx.arc(bx, by, 1.5, 0, TAU); ctx.fill();
      }
    }

    // rover
    if (s.mode !== 'ride') {
      const [rx, ry] = P(s.rover.x, s.rover.z);
      ctx.fillStyle = '#ff8a3c';
      rr(ctx, rx - 3.2, ry - 3.2, 6.4, 6.4, 1.6); ctx.fill();
      ctx.strokeStyle = '#3a1a08'; ctx.lineWidth = 1.2; ctx.stroke();
    }

    // player arrow
    arrow(ctx, px, py, s.mode === 'ride' ? s.rover.heading : s.player.yaw, 1.05, '#ff7a2e', '#fff4e2');

    // 'N' pip
    text(ctx, 'N', 100, 12, { font: '700 10px Georgia, serif', align: 'center', fill: 'rgba(255,226,178,0.85)' });
  }

  /* --------------------------- full map -------------------------- */
  function drawBig(s) {
    const ctx = bctx, { cx, cy, s: sc } = BIG;
    const P = (wx, wz) => [cx + wx * sc, cy + wz * sc];
    ctx.clearRect(0, 0, 960, 640);
    ctx.drawImage(bigStatic, 0, 0);

    const ni = s.nextIndex;
    const [px, py] = P(s.player.x, s.player.z);

    // route to the next beacon
    if (ni >= 0) {
      const [tx, ty] = P(BEACONS[ni].x, BEACONS[ni].z);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,150,44,0.28)';
      ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.strokeStyle = '#ffa63c';
      ctx.lineWidth = 4.2;
      ctx.setLineDash([13, 10]);
      ctx.lineDashOffset = -s.t * 26;
      ctx.shadowColor = 'rgba(255,140,40,0.9)'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.restore();
    }

    // beacons
    for (let i = 0; i < BEACONS.length; i++) {
      const b = BEACONS[i];
      const [bx, by] = P(b.x, b.z);
      const isNext = i === ni;
      if (s.lit[i]) {
        ctx.save();
        ctx.shadowColor = 'rgba(255,150,40,0.95)'; ctx.shadowBlur = 18;
        ctx.fillStyle = '#ffb02e';
        ctx.beginPath(); ctx.arc(bx, by, 8.5, 0, TAU); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = '#5a2c08'; ctx.lineWidth = 2.2; ctx.stroke();
        ctx.fillStyle = '#fff3cf';
        ctx.beginPath(); ctx.arc(bx, by, 3, 0, TAU); ctx.fill();
      } else {
        ctx.fillStyle = '#8c9797';
        ctx.beginPath(); ctx.arc(bx, by, 7.5, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#16242e'; ctx.lineWidth = 2.2; ctx.stroke();
        ctx.fillStyle = '#b9c4c4';
        ctx.beginPath(); ctx.arc(bx - 2, by - 2, 2, 0, TAU); ctx.fill();
      }
      if (isNext) {
        const pul = 0.5 + 0.5 * Math.sin(s.t * 4.2);
        ctx.strokeStyle = `rgba(255,206,110,${0.55 + 0.45 * pul})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(bx, by, 14 + pul * 5, 0, TAU); ctx.stroke();
        ctx.fillStyle = '#ffb14a';
        for (const a of [-0.5, 0, 0.5]) {
          ctx.save(); ctx.translate(bx, by); ctx.rotate(a);
          ctx.beginPath(); ctx.moveTo(-2.2, -18); ctx.lineTo(2.2, -18); ctx.lineTo(0, -34); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      }
      // label
      const off = b.z > 40 ? [0, -24] : [0, -22];
      text(ctx, b.name, bx + off[0], by + off[1], {
        font: '700 11.5px "Segoe UI", sans-serif', align: 'center',
        fill: s.lit[i] ? '#3d2408' : '#243038',
        halo: 'rgba(248,236,210,0.94)', haloW: 4,
      });
    }

    // rover
    if (s.mode !== 'ride') {
      const [rx, ry] = P(s.rover.x, s.rover.z);
      ctx.save();
      ctx.translate(rx, ry); ctx.rotate(Math.PI - s.rover.heading);
      ctx.fillStyle = '#ff8a3c'; ctx.strokeStyle = '#3a1a08'; ctx.lineWidth = 2;
      rr(ctx, -6, -8.5, 12, 17, 3); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // player arrow
    arrow(ctx, px, py, s.mode === 'ride' ? s.rover.heading : s.player.yaw, 1.55, '#ff6a22', '#fff6e8');

    /* -------- legend panel -------- */
    const lx = 664, ly = 64, lw = 264, lh = 272;
    rr(ctx, lx, ly, lw, lh, 14);
    ctx.fillStyle = 'rgba(14,30,42,0.86)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,200,130,0.32)'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, 'LEGEND', lx + 20, ly + 26, { font: '700 11px "Segoe UI", sans-serif', fill: '#ffb14a' });
    ctx.strokeStyle = 'rgba(255,200,130,0.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(lx + 20, ly + 40); ctx.lineTo(lx + lw - 20, ly + 40); ctx.stroke();

    const ix = lx + 34;
    const rowsY = [ly + 62, ly + 92, ly + 122, ly + 152, ly + 182, ly + 212, ly + 242, ly + 270];
    const ltx = lx + 60;
    const lf = { font: '600 13.5px "Segoe UI", sans-serif', fill: '#efe3cf' };

    // lit beacon
    ctx.save(); ctx.shadowColor = 'rgba(255,150,40,0.95)'; ctx.shadowBlur = 12; ctx.fillStyle = '#ffb02e';
    ctx.beginPath(); ctx.arc(ix, rowsY[0], 7.5, 0, TAU); ctx.fill(); ctx.restore();
    ctx.strokeStyle = '#5a2c08'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, 'Lit Ember Beacon', ltx, rowsY[0], lf);
    // unlit
    ctx.fillStyle = '#8c9797'; ctx.beginPath(); ctx.arc(ix, rowsY[1], 7.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#16242e'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, 'Unlit Beacon', ltx, rowsY[1], lf);
    // next target
    ctx.fillStyle = '#ff9a2e';
    ctx.beginPath(); ctx.moveTo(ix, rowsY[2] - 10); ctx.lineTo(ix + 7, rowsY[2]); ctx.lineTo(ix, rowsY[2] + 10); ctx.lineTo(ix - 7, rowsY[2]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffe9c4'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,170,70,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ix - 4, rowsY[2] - 4); ctx.lineTo(ix - 4, rowsY[2] - 14); ctx.moveTo(ix + 4, rowsY[2] - 4); ctx.lineTo(ix + 4, rowsY[2] - 14); ctx.stroke();
    text(ctx, 'Next Beacon & light beam', ltx, rowsY[2], lf);
    // player
    arrow(ctx, ix, rowsY[3], 0, 1.0, '#ff6a22', '#fff6e8');
    text(ctx, 'You', ltx, rowsY[3], lf);
    // rover
    ctx.save(); ctx.translate(ix, rowsY[4]); ctx.fillStyle = '#ff8a3c'; ctx.strokeStyle = '#3a1a08'; ctx.lineWidth = 2;
    rr(ctx, -6, -8, 12, 16, 3); ctx.fill(); ctx.stroke(); ctx.restore();
    text(ctx, 'Rover', ltx, rowsY[4], lf);
    // landmark icon
    ctx.save(); ctx.translate(ix, rowsY[5] + 8); ctx.fillStyle = '#f2e7d2'; ctx.strokeStyle = '#4e3620'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(0, -9); ctx.lineTo(7, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillRect(-5, 0, 10, 7); ctx.strokeRect(-5, 0, 10, 7); ctx.restore();
    text(ctx, 'Landmark', ltx, rowsY[5], lf);
    // road
    ctx.strokeStyle = '#6b4d2f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ix - 13, rowsY[6]); ctx.lineTo(ix + 13, rowsY[6]); ctx.stroke();
    ctx.strokeStyle = '#d9b87c'; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(ix - 13, rowsY[6]); ctx.lineTo(ix + 13, rowsY[6]); ctx.stroke();
    text(ctx, 'Dirt road', ltx, rowsY[6], lf);
    // route (last row a bit tight: extend panel)
    ctx.strokeStyle = '#ffa63c'; ctx.lineWidth = 3.4; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(ix - 13, rowsY[7]); ctx.lineTo(ix + 13, rowsY[7]); ctx.stroke(); ctx.setLineDash([]);
    text(ctx, 'Guiding trail / route', ltx, rowsY[7], lf);

    /* -------- checklist panel -------- */
    const qx = 664, qy = 356, qw = 264, qh = 236;
    rr(ctx, qx, qy, qw, qh, 14);
    ctx.fillStyle = 'rgba(14,30,42,0.86)'; ctx.fill();
    ctx.strokeStyle = s.awake ? 'rgba(255,205,120,0.65)' : 'rgba(255,200,130,0.32)'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, 'EMBER BEACONS', qx + 20, qy + 26, { font: '700 11px "Segoe UI", sans-serif', fill: '#ffb14a' });
    text(ctx, `${s.litCount} / ${BEACONS.length}`, qx + qw - 20, qy + 26, { font: '700 20px Georgia, serif', align: 'right', fill: '#ffd27a' });
    ctx.strokeStyle = 'rgba(255,200,130,0.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(qx + 20, qy + 42); ctx.lineTo(qx + qw - 20, qy + 42); ctx.stroke();

    BEACONS.forEach((b, i) => {
      const y = qy + 66 + i * 29;
      const done = s.lit[i], next = i === ni && !s.awake;
      const tx = qx + 30;
      if (done) {
        ctx.save(); ctx.shadowColor = 'rgba(255,150,40,0.9)'; ctx.shadowBlur = 10;
        ctx.fillStyle = '#ffb02e';
        ctx.beginPath(); ctx.arc(tx, y, 8.5, 0, TAU); ctx.fill(); ctx.restore();
        ctx.strokeStyle = '#ffe3ae'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.strokeStyle = '#3a1c05'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(tx - 4, y + 0.2); ctx.lineTo(tx - 1, y + 3.2); ctx.lineTo(tx + 4.4, y - 3.2); ctx.stroke();
      } else {
        ctx.strokeStyle = next ? '#ffb14a' : 'rgba(190,190,180,0.5)';
        ctx.lineWidth = next ? 2.4 : 1.8;
        ctx.beginPath(); ctx.arc(tx, y, 8, 0, TAU); ctx.stroke();
        if (next) {
          const pul = 0.5 + 0.5 * Math.sin(s.t * 4.2);
          ctx.fillStyle = `rgba(255,170,70,${0.35 + 0.6 * pul})`;
          ctx.beginPath(); ctx.arc(tx, y, 3.6, 0, TAU); ctx.fill();
        }
      }
      text(ctx, b.name, qx + 50, y, {
        font: done ? '700 14px "Segoe UI", sans-serif' : next ? '700 14px "Segoe UI", sans-serif' : '500 14px "Segoe UI", sans-serif',
        fill: done ? '#ffe2b0' : next ? '#ffffff' : '#b8b0a1',
      });
      text(ctx, done ? 'lit' : next ? 'next' : '—', qx + qw - 22, y, {
        font: '700 10.5px "Segoe UI", sans-serif', align: 'right',
        fill: done ? '#ffb14a' : next ? '#ffcf6a' : 'rgba(170,165,155,0.6)',
      });
    });

    // final row
    const fy = qy + 214;
    ctx.strokeStyle = 'rgba(255,200,130,0.2)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(qx + 20, fy - 15); ctx.lineTo(qx + qw - 20, fy - 15); ctx.stroke();
    const fx = qx + 30;
    if (s.awake) {
      ctx.save(); ctx.shadowColor = 'rgba(255,160,50,0.95)'; ctx.shadowBlur = 12; ctx.fillStyle = '#ffcf6a';
      ctx.beginPath(); ctx.arc(fx, fy, 8.5, 0, TAU); ctx.fill(); ctx.restore();
      ctx.strokeStyle = '#3a1c05'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(fx - 4, fy + 0.2); ctx.lineTo(fx - 1, fy + 3.2); ctx.lineTo(fx + 4.4, fy - 3.2); ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(190,190,180,0.45)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(fx, fy, 8, 0, TAU); ctx.stroke();
    }
    text(ctx, 'Awaken the island', qx + 50, fy, {
      font: '700 14.5px Georgia, serif', fill: s.awake ? '#ffe9b8' : '#c9c0b0',
    });

    // footer
    text(ctx, 'M / Esc — close map', 795, 612, { font: '600 12px "Segoe UI", sans-serif', align: 'center', fill: 'rgba(240,224,198,0.72)' });
  }

  /* ----------------------------- update -------------------------- */
  function update(s) {
    // task panel
    for (let i = 0; i < rows.length; i++) {
      rows[i].classList.toggle('done', !!s.lit[i]);
      rows[i].classList.toggle('next', i === s.nextIndex && !s.awake);
    }
    finalLi.classList.toggle('done', s.awake);
    finalLi.classList.toggle('next', false);
    taskPanel.classList.toggle('awake', s.awake);
    progressEl.textContent = `${s.litCount} / ${BEACONS.length}`;

    if (s.awake) {
      nextLine.classList.add('complete');
      nextText.textContent = 'All five beacons burn — the island is awake';
    } else if (s.nextIndex >= 0) {
      nextLine.classList.remove('complete');
      nextText.textContent = `Next: ${BEACONS[s.nextIndex].name} · ${Math.round(s.distToNext)} m`;
    }

    // prompt + speed
    promptEl.classList.toggle('show', !!s.prompt);
    if (s.prompt !== lastPrompt) {
      promptText.textContent = s.prompt || '';
      lastPrompt = s.prompt;
    }
    speedEl.classList.toggle('show', s.mode === 'ride');
    const kmh = Math.round(Math.abs(s.speedKmh));
    if (kmh !== lastSpeed) {
      speedVal.textContent = String(kmh);
      lastSpeed = kmh;
    }

    // compass
    const heading = ((-s.camYaw * 180) / Math.PI % 360 + 360) % 360;
    let hasTarget = false, bearing = 0;
    if (s.nextIndex >= 0) {
      const b = BEACONS[s.nextIndex];
      bearing = ((Math.atan2(b.x - s.player.x, -(b.z - s.player.z)) * 180) / Math.PI + 360) % 360;
      hasTarget = true;
    }
    drawCompass(heading, bearing, hasTarget);

    // minimap
    drawMinimap(s);

    // full map
    if (mapOpen) drawBig(s);

    if (s.shards !== undefined) {
      elShard.textContent = s.shards + ' / ' + s.shardTotal;
      elQuest.textContent = s.sideDone + ' / ' + s.sideTotal;
    }
  }

  return { update, setMapOpen, toggleMap, isMapOpen: () => mapOpen, showDialogue, hideDialogue, toast };
}
