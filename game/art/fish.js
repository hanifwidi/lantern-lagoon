// Drawing the eight species: each gets its own silhouette and markings
// so the journal and the fight read at a glance — slim silver rasbora,
// translucent perch, patched archerfish, whiskered catfish, golden
// gourami, mottled snakehead, ribbon eel, vermilion koi.

const PALETTES = {
  rasbora: { body: '#d7e6f0', fin: '#7fa8c4', belly: '#f6fcff', shape: 'slim' },
  perch: { body: '#c4e9d9', fin: '#5fb08e', belly: '#eefcf4', shape: 'deep' },
  archer: { body: '#e9e2c6', fin: '#8a7f4d', belly: '#fbf7e6', shape: 'deep' },
  catfish: { body: '#7a6742', fin: '#4c3e24', belly: '#c9b183', shape: 'broad' },
  gourami: { body: '#f2c14e', fin: '#c98a1e', belly: '#ffe9a8', shape: 'round' },
  snakehead: { body: '#5d7a52', fin: '#38502f', belly: '#c9d6ae', shape: 'long' },
  eel: { body: '#3d4a6b', fin: '#232c44', belly: '#7d8db0', shape: 'eel' },
  koi: { body: '#f6f0e2', fin: '#e8b07a', belly: '#fffaf0', shape: 'round' },
};

function bodyPath(ctx, len, hgt, shape) {
  ctx.beginPath();
  if (shape === 'eel') {
    ctx.moveTo(-len / 2, 0);
    ctx.quadraticCurveTo(-len * 0.08, -hgt * 0.55, len * 0.3, -hgt * 0.3);
    ctx.quadraticCurveTo(len / 2, -hgt * 0.12, len / 2, 0);
    ctx.quadraticCurveTo(len * 0.3, hgt * 0.3, -len * 0.08, hgt * 0.55);
    ctx.quadraticCurveTo(-len * 0.42, hgt * 0.3, -len / 2, 0);
  } else if (shape === 'round') {
    ctx.moveTo(-len / 2, 0);
    ctx.quadraticCurveTo(-len * 0.2, -hgt * 0.62, len * 0.22, -hgt * 0.5);
    ctx.quadraticCurveTo(len / 2, -hgt * 0.2, len / 2, 0);
    ctx.quadraticCurveTo(len / 2, hgt * 0.25, len * 0.2, hgt * 0.55);
    ctx.quadraticCurveTo(-len * 0.2, hgt * 0.62, -len / 2, 0);
  } else if (shape === 'broad') {
    ctx.moveTo(-len / 2, -hgt * 0.17);
    ctx.quadraticCurveTo(-len * 0.05, -hgt * 0.44, len * 0.34, -hgt * 0.46);
    ctx.quadraticCurveTo(len / 2, -hgt * 0.3, len / 2, 0);
    ctx.quadraticCurveTo(len / 2, hgt * 0.3, len * 0.34, hgt * 0.46);
    ctx.quadraticCurveTo(-len * 0.05, hgt * 0.44, -len / 2, hgt * 0.17);
    ctx.closePath();
  } else if (shape === 'deep') {
    ctx.moveTo(-len / 2, 0);
    ctx.quadraticCurveTo(-len * 0.15, -hgt * 0.6, len * 0.25, -hgt * 0.42);
    ctx.quadraticCurveTo(len / 2, -hgt * 0.15, len / 2, 0);
    ctx.quadraticCurveTo(len * 0.25, hgt * 0.42, -len * 0.15, hgt * 0.55);
    ctx.quadraticCurveTo(-len * 0.42, hgt * 0.3, -len / 2, 0);
  } else { // slim / long
    ctx.moveTo(-len / 2, 0);
    ctx.quadraticCurveTo(-len * 0.1, -hgt * 0.45, len * 0.3, -hgt * 0.3);
    ctx.quadraticCurveTo(len / 2, -hgt * 0.1, len / 2, 0);
    ctx.quadraticCurveTo(len * 0.3, hgt * 0.3, -len * 0.1, hgt * 0.45);
    ctx.quadraticCurveTo(-len * 0.4, hgt * 0.22, -len / 2, 0);
  }
  ctx.closePath();
}

function drawTail(ctx, len, hgt, color, wag, forked) {
  ctx.fillStyle = color;
  const tx = -len / 2;
  const spread = hgt * (0.36 + wag * 0.05);
  // Fan rooted inside the body so tail and body read as one fish.
  ctx.beginPath();
  ctx.moveTo(tx + len * 0.14, -hgt * 0.13);
  ctx.quadraticCurveTo(tx - len * 0.08, -spread * 0.7, tx - len * 0.2, -spread);
  if (forked) ctx.quadraticCurveTo(tx - len * 0.1, 0, tx - len * 0.2, spread);
  else ctx.quadraticCurveTo(tx - len * 0.15, 0, tx - len * 0.19, spread * 0.85);
  ctx.quadraticCurveTo(tx - len * 0.06, spread * 0.6, tx + len * 0.14, hgt * 0.13);
  ctx.closePath();
  ctx.fill();
}

function drawMarkings(ctx, speciesId, len, hgt, shape) {
  ctx.save();
  bodyPath(ctx, len, hgt, shape);
  ctx.clip();
  if (speciesId === 'rasbora') {
    ctx.fillStyle = 'rgba(46,74,96,0.7)';
    ctx.fillRect(-len / 2, -hgt * 0.07, len, hgt * 0.15);
  } else if (speciesId === 'perch') {
    ctx.strokeStyle = 'rgba(46,110,85,0.55)';
    ctx.lineWidth = Math.max(1.4, hgt * 0.05);
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, 0);
    ctx.lineTo(len * 0.4, 0);
    ctx.stroke();
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * len * 0.11, -hgt * 0.16);
      ctx.lineTo(i * len * 0.11 - 3, hgt * 0.16);
      ctx.stroke();
    }
  } else if (speciesId === 'archer') {
    ctx.fillStyle = 'rgba(30,28,20,0.78)';
    for (const sx of [-0.32, -0.1, 0.12, 0.32]) {
      ctx.beginPath();
      ctx.ellipse(sx * len, 0, len * 0.055, hgt * 0.34, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (speciesId === 'snakehead') {
    ctx.fillStyle = 'rgba(28,46,22,0.5)';
    const blobs = [[-0.36, 0.05], [-0.16, -0.18], [0.02, 0.15], [0.18, -0.1], [0.34, 0.08]];
    for (const [sx, sy] of blobs) {
      ctx.beginPath();
      ctx.ellipse(sx * len, sy * hgt, len * 0.09, hgt * 0.17, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (speciesId === 'koi') {
    ctx.fillStyle = '#d9542e';
    const patches = [[-0.28, -0.1, 0.14], [0.02, 0.14, 0.17], [0.3, -0.14, 0.12]];
    for (const [sx, sy, r] of patches) {
      ctx.beginPath();
      ctx.ellipse(sx * len, sy * hgt, len * r, hgt * r * 1.5, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(190,150,60,0.5)';
    ctx.lineWidth = 1.2;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(i * len * 0.12, 0, hgt * 0.3, -0.9, 0.9);
      ctx.stroke();
    }
  } else if (speciesId === 'gourami') {
    const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
    grad.addColorStop(0, 'rgba(255,255,255,0.55)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0)');
    grad.addColorStop(1, 'rgba(160,90,0,0.35)');
    ctx.fillStyle = grad;
    ctx.fillRect(-len / 2, -hgt / 2, len, hgt);
  } else if (speciesId === 'eel') {
    ctx.strokeStyle = 'rgba(140,220,255,0.85)';
    ctx.lineWidth = Math.max(1.6, hgt * 0.09);
    ctx.beginPath();
    ctx.moveTo(-len * 0.45, hgt * 0.05);
    ctx.quadraticCurveTo(0, -hgt * 0.14, len * 0.45, hgt * 0.02);
    ctx.stroke();
  } else if (speciesId === 'catfish') {
    ctx.fillStyle = 'rgba(60,44,20,0.26)';
    const blobs = [[-0.3, -0.08], [-0.05, 0.12], [0.2, -0.06], [0.34, 0.1]];
    for (const [sx, sy] of blobs) {
      ctx.beginPath();
      ctx.ellipse(sx * len, sy * hgt, len * 0.07, hgt * 0.13, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSpeciesFins(ctx, speciesId, len, hgt, color) {
  ctx.fillStyle = color;
  if (speciesId === 'snakehead') {
    // continuous dorsal running most of the back
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, -hgt * 0.2);
    ctx.quadraticCurveTo(0, -hgt * 0.52, len * 0.3, -hgt * 0.3);
    ctx.quadraticCurveTo(0, -hgt * 0.24, -len * 0.42, -hgt * 0.2);
    ctx.fill();
  } else if (speciesId === 'perch') {
    // raised spiny dorsal
    ctx.beginPath();
    ctx.moveTo(-len * 0.1, -hgt * 0.36);
    ctx.lineTo(len * 0.02, -hgt * 0.78);
    ctx.lineTo(len * 0.1, -hgt * 0.4);
    ctx.lineTo(len * 0.2, -hgt * 0.68);
    ctx.lineTo(len * 0.28, -hgt * 0.36);
    ctx.closePath();
    ctx.fill();
  } else if (speciesId === 'eel') {
    ctx.beginPath();
    ctx.moveTo(-len * 0.4, -hgt * 0.2);
    ctx.quadraticCurveTo(0, -hgt * 0.42, len * 0.35, -hgt * 0.18);
    ctx.quadraticCurveTo(0, -hgt * 0.1, -len * 0.4, -hgt * 0.2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-len * 0.12, -hgt * 0.34);
    ctx.quadraticCurveTo(len * 0.08, -hgt * 0.72, len * 0.26, -hgt * 0.36);
    ctx.quadraticCurveTo(len * 0.06, -hgt * 0.26, -len * 0.12, -hgt * 0.34);
    ctx.fill();
  }
  // pectoral fin
  ctx.beginPath();
  ctx.moveTo(len * 0.12, hgt * 0.08);
  ctx.quadraticCurveTo(len * 0.02, hgt * 0.42, -len * 0.08, hgt * 0.34);
  ctx.quadraticCurveTo(len * 0.04, hgt * 0.1, len * 0.12, hgt * 0.08);
  ctx.fill();
  if (speciesId === 'gourami') {
    // threadlike pelvic fins
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.4, hgt * 0.045);
    ctx.beginPath();
    ctx.moveTo(len * 0.08, hgt * 0.3);
    ctx.quadraticCurveTo(len * 0.02, hgt * 0.7, -len * 0.06, hgt * 0.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(len * 0.14, hgt * 0.28);
    ctx.quadraticCurveTo(len * 0.1, hgt * 0.62, len * 0.04, hgt * 0.85);
    ctx.stroke();
  }
  if (speciesId === 'koi') {
    // flowing pale fins
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.moveTo(-len * 0.05, hgt * 0.3);
    ctx.quadraticCurveTo(-len * 0.2, hgt * 0.75, -len * 0.34, hgt * 0.6);
    ctx.quadraticCurveTo(-len * 0.14, hgt * 0.28, -len * 0.05, hgt * 0.3);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawCatfishBarbels(ctx, len, hgt) {
  ctx.strokeStyle = '#2c2110';
  ctx.lineWidth = Math.max(1.6, hgt * 0.05);
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(len * 0.47, side * hgt * 0.06);
    ctx.quadraticCurveTo(len * 0.66, side * hgt * 0.3, len * 0.78, side * hgt * 0.52);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(len * 0.45, side * hgt * 0.15);
    ctx.quadraticCurveTo(len * 0.58, side * hgt * 0.44, len * 0.66, side * hgt * 0.66);
    ctx.stroke();
  }
}

// Paint a fish facing right, centred on (x, y). size = body length px.
// opts: flip, angle, wag, silhouette, rimLight (warm edge for breaches).
export function drawFishBySpecies(ctx, speciesId, x, y, size, opts = {}) {
  const palette = PALETTES[speciesId] || PALETTES.rasbora;
  const hgt = size * (palette.shape === 'round' ? 0.52 : palette.shape === 'eel' ? 0.2 : palette.shape === 'broad' ? 0.33 : 0.36);
  const flip = opts.flip ? -1 : 1;
  const silhouette = !!opts.silhouette;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  if (opts.angle) ctx.rotate(opts.angle);
  const body = silhouette ? 'rgba(7,19,32,0.78)' : palette.body;
  const fin = silhouette ? 'rgba(7,19,32,0.78)' : palette.fin;
  drawTail(ctx, size, hgt, fin, opts.wag || 0, speciesId === 'rasbora');
  bodyPath(ctx, size, hgt, palette.shape);
  ctx.fillStyle = body;
  ctx.fill();
  if (!silhouette) {
    ctx.save();
    bodyPath(ctx, size, hgt, palette.shape);
    ctx.clip();
    ctx.fillStyle = palette.belly;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.ellipse(0, hgt * 0.36, size * 0.48, hgt * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (speciesId === 'perch') {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-size / 2, -hgt / 2, size, hgt * 0.4);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    drawMarkings(ctx, speciesId, size, hgt, palette.shape);
  }
  drawSpeciesFins(ctx, speciesId, size, hgt, fin);
  if (!silhouette) {
    ctx.fillStyle = '#16222e';
    ctx.beginPath();
    ctx.arc(size * 0.35, -hgt * 0.1, Math.max(1.8, hgt * 0.09), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.arc(size * 0.36, -hgt * 0.12, Math.max(0.6, hgt * 0.022), 0, Math.PI * 2);
    ctx.fill();
    // mouth: snakehead gets a big jaw, archerfish an upturned one
    ctx.strokeStyle = 'rgba(20,35,50,0.5)';
    ctx.lineWidth = Math.max(1.4, hgt * 0.04);
    ctx.beginPath();
    if (speciesId === 'snakehead') {
      ctx.moveTo(size * 0.5, hgt * 0.02);
      ctx.quadraticCurveTo(size * 0.36, hgt * 0.16, size * 0.28, hgt * 0.05);
    } else if (speciesId === 'archer') {
      ctx.moveTo(size * 0.5, -hgt * 0.08);
      ctx.quadraticCurveTo(size * 0.42, hgt * 0.02, size * 0.38, -hgt * 0.04);
    } else {
      ctx.moveTo(size * 0.5, -hgt * 0.02);
      ctx.quadraticCurveTo(size * 0.42, hgt * 0.05, size * 0.38, -hgt * 0.01);
    }
    ctx.stroke();
    if (speciesId === 'catfish') drawCatfishBarbels(ctx, size, hgt);
  }
  if (opts.rimLight) {
    // warm lantern light catching the back: a 3px rim along the upper
    // body only, clipped so the belly stays in shadow
    ctx.save();
    ctx.beginPath();
    ctx.rect(-size * 0.75, -hgt * 0.85, size * 1.5, hgt * 0.8);
    ctx.clip();
    ctx.strokeStyle = '#FFD887';
    ctx.lineWidth = 3;
    bodyPath(ctx, size, hgt, palette.shape);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

// The mouth point the line anchors to, in world coordinates: the
// upper lip, so the line leaves the head above the eye instead of
// crossing the face to reach the mouth's centre.
export function fishMouthPoint(x, y, size, flip, angle) {
  const local = { x: size * 0.476, y: -size * 0.048 };
  const cos = Math.cos(angle || 0);
  const sin = Math.sin(angle || 0);
  const rx = local.x * cos - local.y * sin;
  const ry = local.x * sin + local.y * cos;
  return { x: x + (flip ? -rx : rx), y: y + ry };
}

export function fishLengthForCatch(kgH) {
  return Math.min(290, Math.max(130, 120 + (kgH / 100) * 48));
}
