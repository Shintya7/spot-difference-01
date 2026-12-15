// Twin Lanterns — all artwork is drawn in code. Both panels share one
// renderer and one animation clock, so ambient motion (water, flickering
// lanterns, drifting clouds) can never masquerade as a difference.
import { PANEL_W, PANEL_H } from './scenes.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

export function drawScene(ctx, scene, side, t) {
  const { level, decor } = scene;
  const items = side === 'left' ? scene.items : scene.right;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, PANEL_W, PANEL_H); ctx.clip();

  const sky = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  sky.addColorStop(0, level.sky[0]); sky.addColorStop(0.55, level.sky[1]); sky.addColorStop(1, level.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  if (level.night) {
    for (const d of decor) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.0016 + d.phase));
      circle(ctx, d.x, d.y, d.r, `rgba(255,244,214,${(0.75 * tw).toFixed(3)})`);
    }
    circle(ctx, 492, 58, 26, '#f7ead1');
    circle(ctx, 480, 50, 22, level.sky[0]);
  } else {
    const sx = 478, sy = 64;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 90);
    glow.addColorStop(0, 'rgba(255,236,170,0.95)'); glow.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = glow; ctx.fillRect(sx - 95, sy - 95, 190, 190);
    circle(ctx, sx, sy, 27, '#ffe9a8');
    circle(ctx, sx, sy, 21, '#fff6d8');
  }

  // Distant hills / rooftops silhouette.
  ctx.fillStyle = level.far;
  ctx.beginPath(); ctx.moveTo(0, 268);
  const peaks = [[0, 268], [70, 196], [140, 244], [215, 178], [300, 238], [380, 188], [455, 242], [525, 200], [560, 236], [560, 300], [0, 300]];
  for (const [x, y] of peaks) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
  if (level.kind === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const [x, y] of [[70, 196], [215, 178], [380, 188], [525, 200]]) {
      poly(ctx, [[x - 20, y + 22], [x, y], [x + 20, y + 22], [x + 8, y + 16], [x, y + 24], [x - 9, y + 15]], 'rgba(255,255,255,0.92)');
    }
  }
  if (level.name === 'Midnight Fair') drawWheel(ctx, 108, 168, 78, t);

  // Ground band.
  const g = ctx.createLinearGradient(0, 292, 0, PANEL_H);
  g.addColorStop(0, level.ground); g.addColorStop(1, level.ground2);
  ctx.fillStyle = g; ctx.fillRect(0, 292, PANEL_W, PANEL_H - 292);
  ctx.fillStyle = level.mid; ctx.fillRect(0, 284, PANEL_W, 12);

  if (level.kind === 'water') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const y = 312 + (i % 6) * 22;
      const x = ((i * 83 + Math.sin(t * 0.001 + i) * 9) % 580) - 10;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26 + (i % 3) * 8, y); ctx.stroke();
    }
  } else if (level.kind === 'street') {
    ctx.fillStyle = 'rgba(255,214,140,0.16)';
    for (let i = 0; i < 9; i++) ctx.fillRect(18 + i * 62, 356 + (i % 2) * 34, 34, 5);
  } else if (level.kind === 'sand') {
    ctx.strokeStyle = 'rgba(146,96,40,0.35)'; ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(70 + i * 115, 470, 95, Math.PI * 1.15, Math.PI * 1.75);
      ctx.stroke();
    }
    // Oasis pool.
    ctx.fillStyle = '#2a9d8f';
    ctx.beginPath(); ctx.ellipse(452, 408, 74, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(430, 403, 34, 6, -0.08, 0, Math.PI * 2); ctx.fill();
  } else if (level.kind === 'grass') {
    ctx.strokeStyle = 'rgba(27,80,50,0.4)'; ctx.lineWidth = 2;
    for (let i = 0; i < 60; i++) {
      const x = (i * 47) % 560, y = 318 + ((i * 31) % 118);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 3, y - 8); ctx.stroke();
    }
    // Koi pond + bridge arc.
    ctx.fillStyle = '#48cae4';
    ctx.beginPath(); ctx.ellipse(118, 420, 92, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#bc4749'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(118, 428, 66, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  } else if (level.kind === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 40; i++) circle(ctx, (i * 61) % 560, 306 + ((i * 37) % 132), 2.2, 'rgba(255,255,255,0.8)');
  }

  // Items back-to-front (they were generated in row order already).
  for (const item of items) {
    if (item.hidden) continue;
    drawItem(ctx, item, t, level);
  }

  // Falling petals / snow / sparks, identical phase on both panels.
  if (level.name === 'Sakura Garden' || level.kind === 'snow') {
    for (let i = 0; i < 26; i++) {
      const x = ((i * 97 + t * 0.018 * (1 + (i % 3) * 0.3)) % 580) - 10;
      const y = ((i * 53 + t * 0.03) % 470) - 10;
      circle(ctx, x + Math.sin(t * 0.002 + i) * 7, y, level.kind === 'snow' ? 2.4 : 3.4,
        level.kind === 'snow' ? 'rgba(255,255,255,0.9)' : 'rgba(255,183,197,0.85)');
    }
  }
  ctx.restore();
}

function drawWheel(ctx, cx, cy, r, t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,214,140,0.75)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2); ctx.stroke();
  const rot = t * 0.00012;
  const cols = ['#ff5964', '#ffe74c', '#35a7ff', '#6bf178', '#ff8fab', '#c77dff'];
  for (let i = 0; i < 10; i++) {
    const a = rot + (i / 10) * Math.PI * 2;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    ctx.strokeStyle = 'rgba(255,214,140,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
    circle(ctx, x, y + 7, 8, cols[i % cols.length]);
    circle(ctx, x, y + 4, 3, 'rgba(255,255,255,0.75)');
  }
  ctx.strokeStyle = 'rgba(255,214,140,0.8)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx - 34, cy + r + 38); ctx.lineTo(cx, cy); ctx.lineTo(cx + 34, cy + r + 38); ctx.stroke();
  circle(ctx, cx, cy, 8, '#ffe74c');
  ctx.restore();
}

function shadow(ctx, item, w) {
  ctx.fillStyle = 'rgba(20,12,40,0.22)';
  ctx.beginPath(); ctx.ellipse(item.x, item.y + item.s * 0.62, w, w * 0.18, 0, 0, Math.PI * 2); ctx.fill();
}

function drawItem(ctx, item, t, level) {
  const { x, y, s, color, color2, variant, flip } = item;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  switch (item.type) {
    case 'cloud': {
      const drift = Math.sin(t * 0.0004 + item.phase) * 5;
      ctx.translate(drift, 0);
      const fill = level.night ? 'rgba(210,205,240,0.85)' : 'rgba(255,255,255,0.94)';
      circle(ctx, -s * 0.55, 4, s * 0.42, fill);
      circle(ctx, 0, -s * 0.18, s * 0.58, fill);
      circle(ctx, s * 0.55, 5, s * 0.44, fill);
      rr(ctx, -s * 0.85, 0, s * 1.7, s * 0.42, s * 0.2); ctx.fillStyle = fill; ctx.fill();
      if (variant === 1) circle(ctx, s * 0.1, -s * 0.05, 3, color);
      break;
    }
    case 'bird': {
      const flap = Math.sin(t * 0.012 + item.phase) * s * 0.28;
      const bob = Math.sin(t * 0.002 + item.phase) * 3;
      ctx.translate(0, bob);
      ctx.strokeStyle = level.night ? '#e8e4ff' : '#264653';
      ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-s * 0.62, flap * 0.4);
      ctx.quadraticCurveTo(-s * 0.25, -s * 0.34 - flap, 0, 0);
      ctx.quadraticCurveTo(s * 0.25, -s * 0.34 - flap, s * 0.62, flap * 0.4);
      ctx.stroke();
      circle(ctx, 0, 2, 4.5, color);
      break;
    }
    case 'balloon': {
      const sway = Math.sin(t * 0.0016 + item.phase) * 4;
      ctx.translate(sway, Math.sin(t * 0.0011 + item.phase) * 3);
      ctx.strokeStyle = 'rgba(40,30,60,0.6)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, s * 0.55);
      ctx.quadraticCurveTo(6, s * 1.0, -2, s * 1.45); ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.52, s * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color2;
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.2, s * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      circle(ctx, -s * 0.18, -s * 0.26, s * 0.11, 'rgba(255,255,255,0.65)');
      poly(ctx, [[-4, s * 0.58], [4, s * 0.58], [0, s * 0.72]], color);
      break;
    }
    case 'house': {
      shadow(ctx, { x: 0, y: 0, s }, s * 0.72);
      ctx.fillStyle = variant === 0 ? '#f4ead8' : variant === 1 ? '#e8dcc8' : '#dfe9f5';
      rr(ctx, -s * 0.55, -s * 0.28, s * 1.1, s * 0.88, 4); ctx.fill();
      poly(ctx, [[-s * 0.72, -s * 0.26], [0, -s * 0.92], [s * 0.72, -s * 0.26]], color);
      if (level.kind === 'snow') poly(ctx, [[-s * 0.4, -s * 0.58], [0, -s * 0.92], [s * 0.4, -s * 0.58], [s * 0.2, -s * 0.66], [0, -s * 0.55], [-s * 0.2, -s * 0.66]], '#ffffff');
      ctx.fillStyle = '#6b4a2f'; rr(ctx, -s * 0.13, s * 0.08, s * 0.26, s * 0.52, 3); ctx.fill();
      circle(ctx, s * 0.06, s * 0.34, 2.4, '#ffd60a');
      const lit = level.night ? '#ffd60a' : '#bde0fe';
      for (const wx of [-s * 0.42, s * 0.24]) {
        ctx.fillStyle = lit; rr(ctx, wx, -s * 0.08, s * 0.2, s * 0.24, 2); ctx.fill();
        ctx.strokeStyle = 'rgba(80,55,30,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
      }
      ctx.fillStyle = color2; rr(ctx, s * 0.3, -s * 0.78, s * 0.16, s * 0.34, 2); ctx.fill();
      break;
    }
    case 'stall': {
      shadow(ctx, { x: 0, y: 0, s }, s * 0.8);
      ctx.fillStyle = '#7a4a2b';
      ctx.fillRect(-s * 0.62, -s * 0.05, 5, s * 0.68);
      ctx.fillRect(s * 0.55, -s * 0.05, 5, s * 0.68);
      ctx.fillStyle = '#9c6644'; rr(ctx, -s * 0.68, s * 0.28, s * 1.36, s * 0.34, 3); ctx.fill();
      for (let i = 0; i < 5; i++) {
        circle(ctx, -s * 0.45 + i * s * 0.23, s * 0.24, s * 0.11, i % 2 ? color : color2);
      }
      // Striped trapezoid awning with a scalloped hem.
      for (let i = 0; i < 6; i++) {
        const top0 = -s * 0.55 + i * s * 0.183, bot0 = -s * 0.8 + i * s * 0.267;
        poly(ctx, [[top0, -s * 0.58], [top0 + s * 0.183, -s * 0.58],
                   [bot0 + s * 0.267, -s * 0.12], [bot0, -s * 0.12]],
             i % 2 ? '#fff6e5' : color);
        circle(ctx, bot0 + s * 0.133, -s * 0.1, s * 0.085, i % 2 ? '#fff6e5' : color);
      }
      ctx.strokeStyle = 'rgba(90,50,20,0.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-s * 0.55, -s * 0.58); ctx.lineTo(s * 0.55, -s * 0.58); ctx.stroke();
      break;
    }
    case 'tree': case 'sakura': {
      shadow(ctx, { x: 0, y: 0, s }, s * 0.55);
      ctx.fillStyle = '#6b4a2f';
      poly(ctx, [[-4, s * 0.62], [-2, -s * 0.1], [3, -s * 0.1], [5, s * 0.62]], '#6b4a2f');
      const leaf = item.type === 'sakura' ? '#ffb7c5' : '#2d6a4f';
      const leaf2 = item.type === 'sakura' ? '#ff8fab' : '#40916c';
      circle(ctx, -s * 0.34, -s * 0.34, s * 0.4, leaf);
      circle(ctx, s * 0.34, -s * 0.34, s * 0.4, leaf2);
      circle(ctx, 0, -s * 0.66, s * 0.46, leaf);
      for (let i = 0; i < 6; i++) {
        circle(ctx, Math.sin(i * 2.4 + variant) * s * 0.42, -s * 0.45 + Math.cos(i * 1.7) * s * 0.3, 4.2, color);
      }
      break;
    }
    case 'pine': {
      shadow(ctx, { x: 0, y: 0, s }, s * 0.45);
      ctx.fillStyle = '#5c3d24'; ctx.fillRect(-3, s * 0.3, 6, s * 0.34);
      const greens = ['#1b4332', '#2d6a4f', '#40916c'];
      for (let i = 0; i < 3; i++) {
        const w = s * (0.72 - i * 0.17), yBase = s * (0.42 - i * 0.34);
        poly(ctx, [[-w, yBase], [0, yBase - s * 0.62], [w, yBase]], greens[i]);
        poly(ctx, [[-w * 0.4, yBase - s * 0.34], [0, yBase - s * 0.62], [w * 0.4, yBase - s * 0.34]], 'rgba(255,255,255,0.85)');
      }
      circle(ctx, 0, -s * 0.78, 4.5, color);
      break;
    }
    case 'palm': {
      shadow(ctx, { x: 0, y: 0, s }, s * 0.5);
      ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, s * 0.64);
      ctx.quadraticCurveTo(s * 0.16, 0, s * 0.34, -s * 0.52); ctx.stroke();
      ctx.strokeStyle = '#2d6a4f'; ctx.lineWidth = 5;
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI * 0.95 + i * 0.42 + Math.sin(t * 0.001 + item.phase + i) * 0.03;
        ctx.beginPath(); ctx.moveTo(s * 0.34, -s * 0.52);
        ctx.quadraticCurveTo(
          s * 0.34 + Math.cos(a) * s * 0.5, -s * 0.52 + Math.sin(a) * s * 0.42 - 8,
          s * 0.34 + Math.cos(a) * s * 0.78, -s * 0.52 + Math.sin(a) * s * 0.62 + 12);
        ctx.stroke();
      }
      circle(ctx, s * 0.3, -s * 0.46, 5.5, color);
      circle(ctx, s * 0.42, -s * 0.42, 5, color2);
      break;
    }
    case 'lantern': {
      shadow(ctx, { x: 0, y: 0, s }, s * 0.3);
      ctx.strokeStyle = '#3a2c4a'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, s * 0.66); ctx.lineTo(0, -s * 0.55);
      ctx.quadraticCurveTo(0, -s * 0.78, s * 0.3, -s * 0.78); ctx.stroke();
      const flicker = 0.82 + 0.18 * Math.sin(t * 0.009 + item.phase) * Math.sin(t * 0.0037 + item.phase * 2);
      const lx = s * 0.3, ly = -s * 0.52;
      const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, s * 0.85);
      glow.addColorStop(0, `rgba(255,205,110,${(0.55 * flicker).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = glow; ctx.fillRect(lx - s, ly - s, s * 2, s * 2);
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.ellipse(lx, ly, s * 0.2, s * 0.27, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(90,40,20,0.55)'; ctx.lineWidth = 1.4;
      for (const k of [-0.1, 0, 0.1]) {
        ctx.beginPath(); ctx.ellipse(lx, ly, s * Math.abs(k) + 1.5, s * 0.27, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#ffd60a'; ctx.fillRect(lx - 5, ly - s * 0.32, 10, 4);
      ctx.strokeStyle = color2; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(lx, ly + s * 0.27); ctx.lineTo(lx, ly + s * 0.45); ctx.stroke();
      break;
    }
    case 'boat': {
      const bob = Math.sin(t * 0.0018 + item.phase) * 3;
      ctx.translate(0, bob);
      ctx.strokeStyle = '#5c3d24'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, s * 0.1); ctx.lineTo(0, -s * 0.95); ctx.stroke();
      poly(ctx, [[3, -s * 0.92], [3, -s * 0.05], [s * 0.58, -s * 0.05]], '#fff6e5');
      poly(ctx, [[-3, -s * 0.8], [-3, -s * 0.05], [-s * 0.44, -s * 0.05]], color2);
      poly(ctx, [[-s * 0.72, s * 0.08], [s * 0.72, s * 0.08], [s * 0.48, s * 0.48], [-s * 0.48, s * 0.48]], color);
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(-s * 0.72, s * 0.08, s * 1.44, 4);
      poly(ctx, [[0, -s * 0.95], [s * 0.3, -s * 0.85], [0, -s * 0.74]], color);
      break;
    }
    case 'flower': {
      shadow(ctx, { x: 0, y: 0, s }, s * 0.5);
      for (let i = 0; i < 5; i++) {
        const fx = (i - 2) * s * 0.3, fh = s * (0.34 + ((i + variant) % 3) * 0.13);
        ctx.strokeStyle = '#2d6a4f'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(fx, s * 0.5);
        ctx.quadraticCurveTo(fx + 3, s * 0.5 - fh * 0.6, fx, s * 0.5 - fh); ctx.stroke();
        const petal = i % 2 ? color : color2;
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          circle(ctx, fx + Math.cos(a) * 6, s * 0.5 - fh + Math.sin(a) * 6, 5.2, petal);
        }
        circle(ctx, fx, s * 0.5 - fh, 4, '#ffe74c');
      }
      break;
    }
    case 'crate': {
      shadow(ctx, { x: 0, y: 0, s }, s * 0.55);
      ctx.fillStyle = '#b07d4f'; rr(ctx, -s * 0.5, -s * 0.1, s, s * 0.72, 3); ctx.fill();
      ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, -s * 0.1); ctx.lineTo(s * 0.5, s * 0.62);
      ctx.moveTo(s * 0.5, -s * 0.1); ctx.lineTo(-s * 0.5, s * 0.62);
      ctx.stroke();
      for (let i = 0; i < 4; i++) circle(ctx, -s * 0.3 + i * s * 0.2, -s * 0.18, s * 0.13, i % 2 ? color : color2);
      break;
    }
    case 'sign': {
      shadow(ctx, { x: 0, y: 0, s }, s * 0.3);
      ctx.fillStyle = '#6b4a2f'; ctx.fillRect(-3, -s * 0.2, 6, s * 0.85);
      ctx.fillStyle = color; rr(ctx, -s * 0.52, -s * 0.72, s * 1.04, s * 0.52, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(255,246,229,0.9)'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = '#fff6e5';
      if (variant === 0) { // star
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
          const rad = i % 2 ? s * 0.1 : s * 0.2;
          const px = Math.cos(a) * rad, py = -s * 0.46 + Math.sin(a) * rad;
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.closePath(); ctx.fill();
      } else if (variant === 1) { // heart-ish moon
        circle(ctx, 0, -s * 0.46, s * 0.17, '#fff6e5');
        circle(ctx, s * 0.09, -s * 0.52, s * 0.14, color);
      } else { // arrow
        poly(ctx, [[-s * 0.26, -s * 0.54], [s * 0.08, -s * 0.54], [s * 0.08, -s * 0.64], [s * 0.3, -s * 0.46], [s * 0.08, -s * 0.28], [s * 0.08, -s * 0.38], [-s * 0.26, -s * 0.38]], '#fff6e5');
      }
      break;
    }
    default:
      circle(ctx, 0, 0, s * 0.4, color);
  }
  ctx.restore();
}
