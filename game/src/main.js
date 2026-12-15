// Twin Lanterns — a spot-the-difference game in six hand-themed scenes.
// Click a difference on either picture (or steer the reticle with the arrow
// keys and press Enter). Find them all before the lanterns burn down.
import { LEVELS, PANEL_W, PANEL_H, buildScene } from './scenes.js';
import { drawScene } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const PANEL_Y = 150;
const LEFT_X = 42;
const RIGHT_X = W - 42 - PANEL_W;
const FRAME = 10;

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot'); // title | play | market | night | win
const seedParam = Number(params.get('seed')) || null;

const state = {
  screen: 'title', // title | play | paused | win | lose | complete
  levelIndex: 0,
  scene: null,
  score: 0,
  levelStartScore: 0,
  combo: 0,
  bestCombo: 0,
  mistakes: 0,
  hints: 3,
  timeLeft: 0,
  lastTickSecond: -1,
  reticle: { side: 'left', x: PANEL_W / 2, y: PANEL_H / 2, visible: false },
  particles: [],
  floaters: [],
  wrongMarks: [],
  hintMark: null,
  shake: 0,
  flash: 0,
  unlocked: Number(localStorage.getItem('twin-lanterns-unlocked') || 0),
  stars: JSON.parse(localStorage.getItem('twin-lanterns-stars') || '{}'),
  startedAt: 0,
  finalTimeLeft: 0,
};

function remaining() {
  return state.scene ? state.scene.diffs.filter((d) => !d.found).length : 0;
}
function foundCount() {
  return state.scene ? state.scene.diffs.filter((d) => d.found).length : 0;
}

function startLevel(index, keepScore = false) {
  state.levelIndex = index;
  state.scene = buildScene(index, seedParam ? seedParam + index * 977 : undefined);
  state.timeLeft = state.scene.level.time;
  state.combo = 0;
  state.mistakes = 0;
  state.hints = 3;
  state.particles = [];
  state.floaters = [];
  state.wrongMarks = [];
  state.hintMark = null;
  state.lastTickSecond = -1;
  if (!keepScore) state.score = 0;
  state.levelStartScore = state.score;
  state.screen = 'play';
  state.startedAt = performance.now();
}

function applyShotMode() {
  if (!shotMode) return;
  if (shotMode === 'title') { state.screen = 'title'; state.scene = buildScene(1); return; }
  const levelFor = { play: 0, market: 1, night: 5, win: 4 };
  startLevel(levelFor[shotMode] ?? 0);
  const diffs = state.scene.diffs;
  const preFound = shotMode === 'win' ? diffs.length : 3;
  for (let i = 0; i < preFound; i++) {
    diffs[i].found = true;
    diffs[i].foundAt = performance.now() - 900 - i * 250;
  }
  state.score = preFound * 175;
  state.combo = preFound;
  state.timeLeft = state.scene.level.time - 47;
  if (shotMode === 'market' || shotMode === 'night') {
    const target = diffs.find((d) => !d.found);
    if (target) state.hintMark = { ...target, until: performance.now() + 60_000 };
  }
  if (shotMode === 'win') {
    state.screen = 'win';
    state.earnedStars = 3;
    state.earnedBonus = Math.round(state.timeLeft) * 5;
    state.score += state.earnedBonus;
    state.finalTimeLeft = state.timeLeft;
    burst(W / 2, 300, 90);
  }
}

// ---------- gameplay ----------
function guess(side, px, py, now) {
  if (state.screen !== 'play') return;
  const hit = state.scene.diffs.find(
    (d) => !d.found && Math.hypot(d.x - px, d.y - py) <= d.r,
  );
  if (hit) {
    hit.found = true;
    hit.foundAt = now;
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const gained = 100 + (state.combo - 1) * 25;
    state.score += gained;
    sfx.found(state.combo);
    const originX = side === 'left' ? LEFT_X : RIGHT_X;
    burst(originX + hit.x, PANEL_Y + hit.y, 26);
    state.floaters.push({ x: originX + hit.x, y: PANEL_Y + hit.y - 34, text: `+${gained}`, born: now, color: '#ffe74c' });
    if (state.hintMark && state.hintMark.id === hit.id) state.hintMark = null;
    if (remaining() === 0) winLevel(now);
  } else {
    state.combo = 0;
    state.mistakes += 1;
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.shake = 7;
    sfx.wrong();
    const originX = side === 'left' ? LEFT_X : RIGHT_X;
    state.wrongMarks.push({ x: originX + px, y: PANEL_Y + py, born: now });
    state.floaters.push({ x: originX + px, y: PANEL_Y + py - 26, text: '-5s', born: now, color: '#ff8fab' });
    if (state.timeLeft <= 0) loseLevel();
  }
}

function useHint(now) {
  if (state.screen !== 'play' || state.hints <= 0) return;
  const target = state.scene.diffs.find((d) => !d.found);
  if (!target) return;
  state.hints -= 1;
  state.score = Math.max(state.levelStartScore, state.score - 50);
  state.hintMark = { ...target, until: now + 2600 };
  sfx.hint();
}

function winLevel(now) {
  const timeBonus = Math.round(state.timeLeft) * 5;
  state.score += timeBonus;
  state.finalTimeLeft = state.timeLeft;
  const level = state.scene.level;
  const stars = state.mistakes === 0 && state.timeLeft > level.time * 0.35 ? 3
    : state.mistakes <= 2 ? 2 : 1;
  state.earnedStars = stars;
  state.earnedBonus = timeBonus;
  const prev = state.stars[state.levelIndex] || 0;
  if (stars > prev) state.stars[state.levelIndex] = stars;
  state.unlocked = Math.max(state.unlocked, Math.min(LEVELS.length - 1, state.levelIndex + 1));
  try {
    localStorage.setItem('twin-lanterns-unlocked', String(state.unlocked));
    localStorage.setItem('twin-lanterns-stars', JSON.stringify(state.stars));
  } catch { /* private mode */ }
  state.screen = state.levelIndex === LEVELS.length - 1 ? 'complete' : 'win';
  sfx.win();
  burst(W / 2 - 260, 320, 60);
  burst(W / 2 + 260, 320, 60);
  burst(W / 2, 220, 70);
}

function loseLevel() {
  state.screen = 'lose';
  sfx.lose();
}

function burst(x, y, n) {
  const colors = ['#ffe74c', '#ff8fab', '#6bf178', '#35a7ff', '#ffb400', '#c77dff'];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 0.6 + Math.random() * 3.4;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.4,
      life: 1, decay: 0.008 + Math.random() * 0.014,
      r: 2 + Math.random() * 3.6, color: colors[i % colors.length],
    });
  }
}

// ---------- drawing helpers ----------
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(str, x, y, size, color, align = 'center', weight = 'bold', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function pill(x, y, w, h, fill, stroke) {
  rr(x, y, w, h, h / 2);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke(); }
}

const buttons = [];
function button(id, x, y, w, h, label, opts = {}) {
  const hover = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  buttons.push({ id, x, y, w, h, disabled: !!opts.disabled });
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.disabled) { grad.addColorStop(0, '#4a4560'); grad.addColorStop(1, '#37334a'); }
  else if (opts.primary) { grad.addColorStop(0, hover ? '#ffc65c' : '#ffb400'); grad.addColorStop(1, '#f08c00'); }
  else { grad.addColorStop(0, hover ? '#4d4370' : '#3d3461'); grad.addColorStop(1, '#2c2547'); }
  rr(x, y, w, h, 14);
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = opts.primary ? '#ffe1a8' : 'rgba(255,225,168,0.4)';
  ctx.lineWidth = 1.6; ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 21, opts.disabled ? '#8f8aa8' : opts.primary ? '#3a2403' : '#f7ead1');
  return hover;
}

function drawBackground(t) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#1d1533'); grad.addColorStop(0.6, '#241a42'); grad.addColorStop(1, '#17102b');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) {
    const x = (i * 149) % W, y = (i * 83) % H;
    const tw = 0.25 + 0.55 * Math.abs(Math.sin(t * 0.0012 + i * 1.7));
    ctx.fillStyle = `rgba(255,236,190,${(tw * 0.5).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, 1.4, 0, Math.PI * 2); ctx.fill();
  }
  // Hanging lantern string across the top.
  ctx.strokeStyle = 'rgba(255,214,140,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-10, 6);
  ctx.quadraticCurveTo(W / 2, 58, W + 10, 6); ctx.stroke();
  const cols = ['#ff5964', '#ffb400', '#35a7ff', '#6bf178', '#ff8fab', '#c77dff'];
  for (let i = 0; i < 13; i++) {
    const u = (i + 0.5) / 13;
    const x = u * W;
    const y = 6 + Math.sin(u * Math.PI) * 40 + Math.sin(t * 0.0016 + i) * 2;
    const glow = ctx.createRadialGradient(x, y + 14, 2, x, y + 14, 34);
    glow.addColorStop(0, 'rgba(255,205,110,0.4)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow; ctx.fillRect(x - 36, y - 22, 72, 72);
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath(); ctx.ellipse(x, y + 14, 10, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,229,0.85)';
    ctx.beginPath(); ctx.ellipse(x - 3, y + 9, 3, 5, -0.3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPanel(x, side, t, now) {
  // Frame
  rr(x - FRAME, PANEL_Y - FRAME, PANEL_W + FRAME * 2, PANEL_H + FRAME * 2, 18);
  const fg = ctx.createLinearGradient(x, PANEL_Y - FRAME, x, PANEL_Y + PANEL_H + FRAME);
  fg.addColorStop(0, '#5a4326'); fg.addColorStop(0.5, '#8a6a3b'); fg.addColorStop(1, '#4a351e');
  ctx.fillStyle = fg; ctx.fill();
  ctx.strokeStyle = '#d9b36c'; ctx.lineWidth = 2; ctx.stroke();

  ctx.save();
  ctx.translate(x, PANEL_Y);
  rr(0, 0, PANEL_W, PANEL_H, 10); ctx.clip();
  drawScene(ctx, state.scene, side, t);

  // Found markers: animated double rings on BOTH panels.
  for (const d of state.scene.diffs) {
    if (!d.found) continue;
    const age = Math.min(1, (now - d.foundAt) / 420);
    const pop = 1 + Math.sin(age * Math.PI) * 0.35;
    const r = d.r * 0.78 * pop;
    ctx.strokeStyle = '#ffe74c'; ctx.lineWidth = 4.5;
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ff5964'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(d.x, d.y, r + 5, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    // Tick badge
    ctx.fillStyle = '#2ec4b6';
    ctx.beginPath(); ctx.arc(d.x + r * 0.72, d.y - r * 0.72, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(d.x + r * 0.72 - 5, d.y - r * 0.72);
    ctx.lineTo(d.x + r * 0.72 - 1.5, d.y - r * 0.72 + 4);
    ctx.lineTo(d.x + r * 0.72 + 5.5, d.y - r * 0.72 - 4);
    ctx.stroke();
  }

  // Hint pulse (both panels, so the eye can compare).
  if (state.hintMark && now < state.hintMark.until) {
    const d = state.hintMark;
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.012);
    ctx.strokeStyle = `rgba(53,167,255,${0.55 + pulse * 0.45})`;
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -now * 0.03;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r + 8 + pulse * 7, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }

  // Keyboard reticle.
  if (state.reticle.visible && state.reticle.side === side && state.screen === 'play') {
    const { x: rx, y: ry } = state.reticle;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
    ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 5;
    ctx.beginPath(); ctx.arc(rx, ry, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rx - 30, ry); ctx.lineTo(rx - 12, ry);
    ctx.moveTo(rx + 12, ry); ctx.lineTo(rx + 30, ry);
    ctx.moveTo(rx, ry - 30); ctx.lineTo(rx, ry - 12);
    ctx.moveTo(rx, ry + 12); ctx.lineTo(rx, ry + 30);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffe74c';
    ctx.beginPath(); ctx.arc(rx, ry, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // Panel caption
  pill(x + PANEL_W / 2 - 74, PANEL_Y + PANEL_H + 18, 148, 32, 'rgba(29,21,51,0.85)', 'rgba(217,179,108,0.55)');
  text(side === 'left' ? 'ORIGINAL' : 'THE TWIN', x + PANEL_W / 2, PANEL_Y + PANEL_H + 35, 16, '#f7ead1');
}

function drawHUD(t, now) {
  const level = state.scene.level;
  text('TWIN LANTERNS', 46, 92, 34, '#ffe9a8', 'left');
  text(`Level ${state.levelIndex + 1} · ${level.name} — ${level.sub}`, 48, 122, 17, '#cfc4ea', 'left', 'normal');

  // Remaining counter — the heart of the HUD.
  const rem = remaining();
  pill(W / 2 - 168, 66, 336, 58, 'rgba(20,14,40,0.88)', '#d9b36c');
  text(`${rem}`, W / 2 - 104, 96, 44, rem <= 2 ? '#ff8fab' : '#ffe74c');
  text(rem === 1 ? 'difference left' : 'differences left', W / 2 + 44, 88, 21, '#f7ead1', 'left');
  text(`${foundCount()} of ${state.scene.diffs.length} found`, W / 2 + 44, 112, 15, '#b9aede', 'left', 'normal');
  // Progress pips
  const total = state.scene.diffs.length;
  for (let i = 0; i < total; i++) {
    const px = W / 2 - (total - 1) * 13 + i * 26;
    ctx.fillStyle = state.scene.diffs[i].found ? '#2ec4b6' : 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.arc(px, 140, 7, 0, Math.PI * 2); ctx.fill();
    if (state.scene.diffs[i].found) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px - 3.4, 140); ctx.lineTo(px - 1, 143); ctx.lineTo(px + 3.8, 136.6); ctx.stroke();
    }
  }

  // Timer + score, right side.
  const secs = Math.max(0, Math.ceil(state.timeLeft));
  const mm = String(Math.floor(secs / 60));
  const ss = String(secs % 60).padStart(2, '0');
  const urgent = secs <= 20 && state.screen === 'play';
  pill(W - 330, 66, 128, 58, urgent && Math.sin(now * 0.01) > 0 ? 'rgba(120,20,40,0.92)' : 'rgba(20,14,40,0.88)', urgent ? '#ff5964' : 'rgba(217,179,108,0.6)');
  text(`${mm}:${ss}`, W - 266, 96, 32, urgent ? '#ffd6dd' : '#f7ead1', 'center', 'bold', 'ui-monospace, Menlo, monospace');
  pill(W - 190, 66, 144, 58, 'rgba(20,14,40,0.88)', 'rgba(217,179,108,0.6)');
  text('SCORE', W - 118, 82, 13, '#b9aede');
  text(`${state.score}`, W - 118, 106, 27, '#ffe74c');
  if (state.combo >= 2) {
    pill(W - 452, 66, 112, 58, 'rgba(16,60,44,0.9)', 'rgba(107,241,120,0.65)');
    text('COMBO', W - 396, 82, 13, '#9fe8b1');
    text(`×${state.combo}`, W - 396, 106, 27, '#6bf178');
  }

  // Bottom bar: hints + controls.
  button('hint', 46, H - 56, 196, 42, `Hint (H) · ${'●'.repeat(state.hints)}${'○'.repeat(3 - state.hints)}`, { size: 18, disabled: state.hints <= 0 || state.screen !== 'play' });
  button('pause', 256, H - 56, 120, 42, state.screen === 'paused' ? 'Resume' : 'Pause', { size: 18 });
  button('restart', 390, H - 56, 128, 42, 'Restart', { size: 18 });
  button('menu', 532, H - 56, 110, 42, 'Levels', { size: 18 });
  button('mute', W - 166, H - 56, 120, 42, isMuted() ? 'Sound off' : 'Sound on', { size: 17 });
  text('Click either picture · Arrows + Enter · H hint · Wrong −5s',
    838, H - 35, 16, '#a99cc9', 'center', 'normal');
}

function drawTitle(t, now) {
  if (!state.scene) state.scene = buildScene(1);
  // Dimmed live scene behind the title card.
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.translate(LEFT_X, PANEL_Y); drawScene(ctx, state.scene, 'left', t); ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.translate(RIGHT_X, PANEL_Y); drawScene(ctx, state.scene, 'right', t); ctx.restore();
  ctx.fillStyle = 'rgba(16,10,34,0.55)'; ctx.fillRect(0, 0, W, H);

  text('TWIN LANTERNS', W / 2, 128, 76, '#ffe9a8');
  text('Two pictures. A handful of lies. Find every one.', W / 2, 178, 24, '#e6dcff', 'center', 'normal', 'Georgia, serif');
  text('Click a difference on either picture before the lanterns burn down. Wrong clicks cost 5 seconds.',
    W / 2, 214, 18, '#b9aede', 'center', 'normal');

  // Level cards
  const cardW = 184, gap = 16;
  const startX = W / 2 - (LEVELS.length * cardW + (LEVELS.length - 1) * gap) / 2;
  LEVELS.forEach((level, i) => {
    const x = startX + i * (cardW + gap);
    const y = 268;
    const locked = i > state.unlocked;
    const hover = mouse.x >= x && mouse.x <= x + cardW && mouse.y >= y && mouse.y <= y + 196;
    buttons.push({ id: `level-${i}`, x, y, w: cardW, h: 196, disabled: locked });
    rr(x, y, cardW, 196, 16);
    const grad = ctx.createLinearGradient(x, y, x, y + 196);
    grad.addColorStop(0, level.sky[1]); grad.addColorStop(1, level.sky[0]);
    ctx.fillStyle = locked ? '#332d4d' : grad; ctx.fill();
    ctx.strokeStyle = hover && !locked ? '#ffe74c' : 'rgba(217,179,108,0.65)';
    ctx.lineWidth = hover && !locked ? 3 : 1.6; ctx.stroke();
    // Mini skyline glyph
    ctx.fillStyle = locked ? 'rgba(255,255,255,0.14)' : level.ground;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 118);
    ctx.lineTo(x + 44, y + 66); ctx.lineTo(x + 78, y + 104);
    ctx.lineTo(x + 112, y + 58); ctx.lineTo(x + 146, y + 100);
    ctx.lineTo(x + cardW - 10, y + 80); ctx.lineTo(x + cardW - 10, y + 118);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = locked ? '#6d6690' : '#ffe9a8';
    ctx.beginPath(); ctx.arc(x + cardW - 42, y + 40, 15, 0, Math.PI * 2); ctx.fill();
    text(`${i + 1}`, x + 30, y + 36, 30, locked ? '#8f8aa8' : '#ffffff', 'center');
    text(level.name, x + cardW / 2, y + 140, 19, locked ? '#8f8aa8' : '#ffffff');
    text(locked ? 'Locked' : `${level.diffs} differences · ${level.time}s`, x + cardW / 2, y + 164, 15, locked ? '#6d6690' : '#e6dcff', 'center', 'normal');
    const stars = state.stars[i] || 0;
    text('★'.repeat(stars) + '☆'.repeat(3 - stars), x + cardW / 2, y + 186, 16, stars ? '#ffe74c' : 'rgba(255,255,255,0.4)');
  });

  button('play', W / 2 - 150, 512, 300, 62, `▶  Play level ${state.unlocked + 1}`, { primary: true, size: 25 });
  text('Keyboard: arrows move the reticle, Enter marks, Tab switches picture, H hint, P pause, M mute',
    W / 2, 622, 17, '#a99cc9', 'center', 'normal');
  text('Six scenes · 45 differences · combos, hints and star ratings', W / 2, 652, 17, '#8f83b8', 'center', 'normal');
}

function drawOverlay(t, now) {
  ctx.fillStyle = 'rgba(14,9,30,0.62)'; ctx.fillRect(0, 0, W, H);
  const cardW = 560, cardH = 380, x = W / 2 - cardW / 2, y = H / 2 - cardH / 2;
  rr(x, y, cardW, cardH, 24);
  const grad = ctx.createLinearGradient(x, y, x, y + cardH);
  grad.addColorStop(0, '#2e2352'); grad.addColorStop(1, '#1d1538');
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = '#d9b36c'; ctx.lineWidth = 2.4; ctx.stroke();

  if (state.screen === 'paused') {
    text('Paused', W / 2, y + 84, 52, '#ffe9a8');
    text('The lanterns wait for you.', W / 2, y + 132, 20, '#cfc4ea', 'center', 'normal');
    button('resume', W / 2 - 140, y + 178, 280, 58, 'Resume', { primary: true, size: 24 });
    button('restart2', W / 2 - 140, y + 252, 132, 50, 'Restart', { size: 19 });
    button('menu2', W / 2 + 8, y + 252, 132, 50, 'Levels', { size: 19 });
    return;
  }
  if (state.screen === 'lose') {
    text('The lanterns went out…', W / 2, y + 78, 44, '#ff8fab');
    text(`${remaining()} difference${remaining() === 1 ? '' : 's'} still hiding in ${state.scene.level.name}.`,
      W / 2, y + 128, 20, '#e6dcff', 'center', 'normal');
    text(`Score ${state.score} · Best combo ×${Math.max(state.bestCombo, 1)} · Mistakes ${state.mistakes}`,
      W / 2, y + 166, 18, '#b9aede', 'center', 'normal');
    button('retry', W / 2 - 150, y + 212, 300, 60, 'Try again', { primary: true, size: 24 });
    button('menu2', W / 2 - 90, y + 288, 180, 50, 'Levels', { size: 19 });
    return;
  }
  // win / complete
  const complete = state.screen === 'complete';
  text(complete ? 'Every twin unmasked!' : 'Scene solved!', W / 2, y + 70, 50, '#ffe9a8');
  const stars = state.earnedStars || 3;
  for (let i = 0; i < 3; i++) {
    const sx = W / 2 + (i - 1) * 74;
    const pop = 1 + Math.max(0, Math.sin(Math.min(1, (now % 4000) / 900) * Math.PI)) * 0.08;
    text(i < stars ? '★' : '☆', sx, y + 136, Math.round(58 * pop), i < stars ? '#ffe74c' : 'rgba(255,255,255,0.35)');
  }
  text(`${state.scene.level.name} · ${foundCount()}/${state.scene.diffs.length} found · ${Math.ceil(state.finalTimeLeft)}s to spare`,
    W / 2, y + 188, 20, '#e6dcff', 'center', 'normal');
  text(`Time bonus +${state.earnedBonus || 0} · Mistakes ${state.mistakes} · Score ${state.score}`,
    W / 2, y + 220, 18, '#b9aede', 'center', 'normal');
  if (complete) {
    const totalStars = Object.values(state.stars).reduce((a, b) => a + b, 0);
    text(`Campaign complete — ${totalStars} of 18 stars. Replay any scene for a cleaner sweep.`,
      W / 2, y + 254, 17, '#6bf178', 'center', 'normal');
    button('menu2', W / 2 - 150, y + 284, 300, 58, 'Back to levels', { primary: true, size: 23 });
  } else {
    button('next', W / 2 - 170, y + 268, 340, 60, `Next: ${LEVELS[state.levelIndex + 1].name} ▶`, { primary: true, size: 23 });
    button('replay', W / 2 - 170, y + 338 - 58, 164, 0, '', { size: 1, disabled: true });
    buttons.pop();
    button('menu2', W / 2 - 82, y + 338, 164, 40, 'Levels', { size: 17 });
  }
}

// ---------- input ----------
const mouse = { x: -99, y: -99 };
function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}
canvas.addEventListener('mousemove', (e) => { Object.assign(mouse, toGameCoords(e)); });
canvas.addEventListener('click', (e) => {
  sfx.unlock();
  const { x, y } = toGameCoords(e);
  const now = performance.now();
  for (const b of [...buttons].reverse()) {
    if (!b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      handleButton(b.id);
      return;
    }
  }
  if (state.screen !== 'play') return;
  for (const [side, ox] of [['left', LEFT_X], ['right', RIGHT_X]]) {
    if (x >= ox && x <= ox + PANEL_W && y >= PANEL_Y && y <= PANEL_Y + PANEL_H) {
      state.reticle.side = side;
      state.reticle.x = x - ox; state.reticle.y = y - PANEL_Y;
      guess(side, x - ox, y - PANEL_Y, now);
      return;
    }
  }
});

function handleButton(id) {
  sfx.click();
  if (id === 'play') startLevel(state.unlocked);
  else if (id.startsWith('level-')) startLevel(Number(id.slice(6)));
  else if (id === 'hint') useHint(performance.now());
  else if (id === 'pause') state.screen = state.screen === 'paused' ? 'play' : 'paused';
  else if (id === 'resume') state.screen = 'play';
  else if (id === 'restart' || id === 'restart2' || id === 'retry') startLevel(state.levelIndex, true);
  else if (id === 'menu' || id === 'menu2') { state.screen = 'title'; state.scene = buildScene(1); }
  else if (id === 'next') startLevel(state.levelIndex + 1, true);
  else if (id === 'mute') setMuted(!isMuted());
}

window.addEventListener('keydown', (e) => {
  const now = performance.now();
  const key = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
  sfx.unlock();
  if (key === 'm') { setMuted(!isMuted()); return; }
  if (state.screen === 'title') {
    if (key === 'enter' || key === ' ') startLevel(state.unlocked);
    return;
  }
  if (key === 'p' || key === 'escape') {
    if (state.screen === 'play') state.screen = 'paused';
    else if (state.screen === 'paused') state.screen = 'play';
    return;
  }
  if (state.screen === 'win' || state.screen === 'complete' || state.screen === 'lose') {
    if (key === 'enter' || key === ' ') {
      if (state.screen === 'win') startLevel(state.levelIndex + 1, true);
      else if (state.screen === 'lose') startLevel(state.levelIndex, true);
      else { state.screen = 'title'; state.scene = buildScene(1); }
    }
    return;
  }
  if (state.screen !== 'play') return;
  const step = e.shiftKey ? 42 : 16;
  state.reticle.visible = true;
  if (key === 'arrowleft') state.reticle.x = Math.max(8, state.reticle.x - step);
  else if (key === 'arrowright') state.reticle.x = Math.min(PANEL_W - 8, state.reticle.x + step);
  else if (key === 'arrowup') state.reticle.y = Math.max(8, state.reticle.y - step);
  else if (key === 'arrowdown') state.reticle.y = Math.min(PANEL_H - 8, state.reticle.y + step);
  else if (key === 'tab') { e.preventDefault(); state.reticle.side = state.reticle.side === 'left' ? 'right' : 'left'; }
  else if (key === 'h') useHint(now);
  else if (key === 'r') startLevel(state.levelIndex, true);
  else if (key === 'enter' || key === ' ') guess(state.reticle.side, state.reticle.x, state.reticle.y, now);
});

// ---------- main loop ----------
let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  buttons.length = 0;

  if (state.screen === 'play' && !shotMode) {
    state.timeLeft -= dt;
    const secs = Math.ceil(state.timeLeft);
    if (secs <= 10 && secs >= 1 && secs !== state.lastTickSecond) {
      state.lastTickSecond = secs;
      sfx.tick();
    }
    if (state.timeLeft <= 0) { state.timeLeft = 0; loseLevel(); }
  }
  if (state.hintMark && now > state.hintMark.until && !shotMode) state.hintMark = null;
  state.shake = Math.max(0, state.shake - dt * 26);

  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(now);

  if (state.screen === 'title') {
    drawTitle(now, now);
  } else {
    drawPanel(LEFT_X, 'left', now, now);
    drawPanel(RIGHT_X, 'right', now, now);
    // VS medallion between panels
    ctx.fillStyle = '#ffb400';
    ctx.beginPath(); ctx.arc(W / 2, PANEL_Y + PANEL_H / 2, 27, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffe1a8'; ctx.lineWidth = 3; ctx.stroke();
    text('VS', W / 2, PANEL_Y + PANEL_H / 2 + 1, 21, '#3a2403');
    drawHUD(now, now);
    if (['paused', 'win', 'lose', 'complete'].includes(state.screen)) drawOverlay(now, now);
  }

  // Wrong-click marks
  state.wrongMarks = state.wrongMarks.filter((m) => now - m.born < 650);
  for (const m of state.wrongMarks) {
    const a = 1 - (now - m.born) / 650;
    ctx.strokeStyle = `rgba(255,89,100,${a})`;
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(m.x - 13, m.y - 13); ctx.lineTo(m.x + 13, m.y + 13);
    ctx.moveTo(m.x + 13, m.y - 13); ctx.lineTo(m.x - 13, m.y + 13);
    ctx.stroke();
  }
  // Particles
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const p of state.particles) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.045; p.life -= p.decay;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Floating score text
  state.floaters = state.floaters.filter((f) => now - f.born < 1100);
  for (const f of state.floaters) {
    const age = (now - f.born) / 1100;
    ctx.globalAlpha = 1 - age;
    text(f.text, f.x, f.y - age * 46, 26, f.color);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  requestAnimationFrame(frame);
}

applyShotMode();
if (!state.scene) state.scene = buildScene(1);
requestAnimationFrame(frame);

// Exposed for automated play-testing (read-only snapshot + click helper).
window.__twinLanterns = {
  snapshot: () => ({
    screen: state.screen,
    level: state.levelIndex,
    remaining: remaining(),
    found: foundCount(),
    score: state.score,
    timeLeft: Math.round(state.timeLeft),
    diffs: state.scene ? state.scene.diffs.map((d) => ({ x: d.x, y: d.y, r: d.r, found: d.found, kind: d.kind })) : [],
  }),
  guess: (side, x, y) => guess(side, x, y, performance.now()),
  startLevel,
  useHint: () => useHint(performance.now()),
};
