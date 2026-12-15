// Twin Lanterns — seeded scene generation.
// Every level is a hand-themed, procedurally composed picture. The right-hand
// panel is the same scene with N deliberate mutations applied; each mutation
// records where it lives so clicks can be judged fairly on either panel.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const PANEL_W = 560;
export const PANEL_H = 448;

export const LEVELS = [
  {
    name: 'Harbor Dawn', sub: 'Fishing boats wake with the sun',
    diffs: 5, time: 150, seed: 1101,
    sky: ['#2b4a7a', '#7fb2d9', '#f6c177'], far: '#3d5a80', mid: '#52796f',
    ground: '#1d6f8e', ground2: '#155e7a', kind: 'water', night: false,
    mix: { house: 4, tree: 3, boat: 3, lantern: 2, bird: 3, cloud: 3, flower: 3, crate: 2, balloon: 1, sign: 1 },
    palette: ['#e4572e', '#f2a541', '#2a9d8f', '#e9c46a', '#c75146', '#457b9d'],
  },
  {
    name: 'Lantern Market', sub: 'Stalls, steam and a hundred lights',
    diffs: 6, time: 150, seed: 2202,
    sky: ['#1d1b4b', '#43307a', '#8e4585'], far: '#2c2358', mid: '#3b2d6b',
    ground: '#4a2c5a', ground2: '#3a2148', kind: 'street', night: true,
    mix: { stall: 4, lantern: 5, house: 3, crate: 3, flower: 2, balloon: 2, sign: 2, tree: 1, bird: 1, cloud: 1 },
    palette: ['#ff5964', '#ffb400', '#35a7ff', '#6bf178', '#ff8fab', '#ffd60a'],
  },
  {
    name: 'Alpine Village', sub: 'Snow roofs under a pale morning',
    diffs: 7, time: 145, seed: 3303,
    sky: ['#7fb6d9', '#cfe8f5', '#fdf3e3'], far: '#8fb8d8', mid: '#5f8f7b',
    ground: '#eef6fb', ground2: '#d9eaf4', kind: 'snow', night: false,
    mix: { house: 4, pine: 5, lantern: 2, bird: 2, cloud: 3, crate: 2, sign: 1, flower: 2, balloon: 1 },
    palette: ['#c75146', '#2a9d8f', '#e9c46a', '#457b9d', '#9b5de5', '#f15bb5'],
  },
  {
    name: 'Desert Oasis', sub: 'Palms, tents and one patient camel-coloured dune',
    diffs: 8, time: 140, seed: 4404,
    sky: ['#f7b267', '#f4845f', '#f2cc8f'], far: '#d98e5f', mid: '#c97b4a',
    ground: '#e9c46a', ground2: '#ddb15e', kind: 'sand', night: false,
    mix: { palm: 4, stall: 3, crate: 3, flower: 3, bird: 2, cloud: 2, lantern: 2, sign: 1, balloon: 2, house: 1 },
    palette: ['#bc4749', '#386641', '#f2cc8f', '#6a994e', '#9d4edd', '#277da1'],
  },
  {
    name: 'Sakura Garden', sub: 'Petals over the koi pond bridge',
    diffs: 9, time: 140, seed: 5505,
    sky: ['#a8dadc', '#f1faee', '#ffe5ec'], far: '#84a98c', mid: '#52796f',
    ground: '#74c69d', ground2: '#5da982', kind: 'grass', night: false,
    mix: { sakura: 4, lantern: 3, house: 2, flower: 5, bird: 3, cloud: 2, crate: 1, sign: 1, balloon: 1, boat: 1 },
    palette: ['#ff8fab', '#fb6f92', '#ffd60a', '#40916c', '#ff9770', '#7b2cbf'],
  },
  {
    name: 'Midnight Fair', sub: 'The great wheel turns over the midway',
    diffs: 10, time: 135, seed: 6606,
    sky: ['#0b1035', '#1d2a6b', '#3a3a8c'], far: '#1a2150', mid: '#252b63',
    ground: '#2d2a55', ground2: '#211e42', kind: 'street', night: true,
    mix: { stall: 3, balloon: 4, lantern: 4, house: 2, crate: 2, flower: 2, sign: 2, bird: 1, cloud: 1, tree: 1 },
    palette: ['#ff5964', '#ffe74c', '#35a7ff', '#6bf178', '#ff8fab', '#c77dff'],
  },
];

// Slot layout: items sit in loose rows so pictures read as composed scenes,
// not confetti. Each slot jitters by seed.
const SLOTS = [
  // sky row
  { x: 70, y: 62, s: 30 }, { x: 190, y: 44, s: 26 }, { x: 330, y: 58, s: 32 },
  { x: 460, y: 46, s: 27 }, { x: 505, y: 105, s: 24 }, { x: 120, y: 118, s: 24 },
  // back row (buildings / tall)
  { x: 62, y: 238, s: 52 }, { x: 158, y: 228, s: 58 }, { x: 262, y: 240, s: 50 },
  { x: 366, y: 226, s: 60 }, { x: 470, y: 238, s: 52 },
  // middle row
  { x: 96, y: 322, s: 40 }, { x: 205, y: 330, s: 38 }, { x: 315, y: 320, s: 42 },
  { x: 425, y: 332, s: 38 }, { x: 512, y: 318, s: 34 },
  // foreground row
  { x: 58, y: 402, s: 30 }, { x: 150, y: 412, s: 27 }, { x: 248, y: 404, s: 31 },
  { x: 348, y: 414, s: 27 }, { x: 448, y: 404, s: 30 }, { x: 525, y: 410, s: 25 },
];

const SKY_TYPES = new Set(['cloud', 'bird', 'balloon']);
const TALL_TYPES = new Set(['house', 'stall', 'tree', 'pine', 'palm', 'sakura', 'lantern']);

function pickWeighted(rng, mix, allowed) {
  const entries = Object.entries(mix).filter(([t]) => allowed(t));
  if (!entries.length) return null;
  let total = 0;
  for (const [, w] of entries) total += w;
  let roll = rng() * total;
  for (const [t, w] of entries) { roll -= w; if (roll <= 0) return t; }
  return entries[entries.length - 1][0];
}

export function buildScene(levelIndex, seedOverride) {
  const level = LEVELS[levelIndex];
  const rng = mulberry32(seedOverride ?? level.seed);
  const items = [];
  SLOTS.forEach((slot, i) => {
    const row = i < 6 ? 'sky' : i < 11 ? 'back' : i < 16 ? 'mid' : 'fore';
    const allowed = row === 'sky'
      ? (t) => SKY_TYPES.has(t)
      : row === 'back'
        ? (t) => TALL_TYPES.has(t)
        : (t) => !SKY_TYPES.has(t);
    const type = pickWeighted(rng, level.mix, allowed);
    if (!type) return;
    items.push({
      id: i,
      type,
      x: slot.x + (rng() - 0.5) * 26,
      y: slot.y + (rng() - 0.5) * 14,
      s: slot.s * (0.9 + rng() * 0.25),
      color: level.palette[Math.floor(rng() * level.palette.length)],
      color2: level.palette[Math.floor(rng() * level.palette.length)],
      variant: Math.floor(rng() * 3),
      flip: rng() < 0.5 ? 1 : -1,
      phase: rng() * Math.PI * 2,
    });
  });

  // Choose well-spread mutation targets: shuffle, then greedily keep items
  // that are not too close to an already-chosen difference.
  const order = [...items].sort(() => rng() - 0.5);
  const chosen = [];
  for (const item of order) {
    if (chosen.length >= level.diffs) break;
    if (chosen.every((c) => Math.hypot(c.x - item.x, c.y - item.y) > 105)) chosen.push(item);
  }
  for (const item of order) {
    if (chosen.length >= level.diffs) break;
    if (!chosen.includes(item)) chosen.push(item);
  }

  const kinds = ['recolor', 'hide', 'grow', 'swap', 'recolor', 'hide', 'shrink', 'swap'];
  const diffs = chosen.map((item, i) => ({
    id: item.id,
    x: item.x,
    y: item.y - item.s * 0.35,
    r: Math.max(34, item.s * 0.95),
    kind: kinds[i % kinds.length],
    found: false,
    foundAt: 0,
  }));

  const right = items.map((item) => ({ ...item }));
  for (const diff of diffs) {
    const target = right.find((it) => it.id === diff.id);
    const original = items.find((it) => it.id === diff.id);
    if (diff.kind === 'hide') target.hidden = true;
    else if (diff.kind === 'grow') target.s = original.s * 1.45;
    else if (diff.kind === 'shrink') target.s = original.s * 0.55;
    else if (diff.kind === 'swap') {
      target.variant = (original.variant + 1) % 3;
      target.flip = -original.flip;
      target.color = pickDifferent(rng, level.palette, original.color);
    } else {
      target.color = pickDifferent(rng, level.palette, original.color);
      target.color2 = pickDifferent(rng, level.palette, original.color2);
    }
  }

  // Decorative stars / petals / sparkles, identical on both panels.
  const decor = [];
  for (let i = 0; i < 70; i++) {
    decor.push({ x: rng() * PANEL_W, y: rng() * 250, r: 0.8 + rng() * 1.8, phase: rng() * Math.PI * 2 });
  }
  return { level, items, right, diffs, decor, seed: seedOverride ?? level.seed };
}

function pickDifferent(rng, palette, current) {
  const options = palette.filter((c) => c !== current);
  return options[Math.floor(rng() * options.length)];
}
