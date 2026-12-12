// Emberfall Spire — all of the drawing that is not layout: the flooded
// spire backdrop, the lantern keeper, the enemy bodies, card artwork
// and the little icons for rooms and relics. Everything is plain canvas
// shapes, so the game needs no image files and works fully offline.

import { COLORS, VIEW } from './config.js';

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export { circle, ellipse, poly, roundRect };

// The flooded spire interior: indigo stone arches, hanging lanterns
// with amber halos, drifting ember motes and black water at the base.
export function drawBackground(ctx, t, variant = 'battle') {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, variant === 'boss' ? '#1d1033' : COLORS.deepIndigo);
  grad.addColorStop(0.55, COLORS.abyss);
  grad.addColorStop(1, '#060a1c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Distant arched windows with moonlit glass.
  for (let i = 0; i < 5; i++) {
    const x = 90 + i * 275;
    ctx.fillStyle = 'rgba(70,83,154,0.35)';
    ctx.beginPath();
    ctx.moveTo(x, 430);
    ctx.lineTo(x, 190);
    ctx.quadraticCurveTo(x + 62, 105, x + 124, 190);
    ctx.lineTo(x + 124, 430);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(159,216,255,0.13)';
    ctx.beginPath();
    ctx.moveTo(x + 14, 430);
    ctx.lineTo(x + 14, 198);
    ctx.quadraticCurveTo(x + 62, 128, x + 110, 198);
    ctx.lineTo(x + 110, 430);
    ctx.closePath();
    ctx.fill();
  }

  // Stone columns between the windows.
  for (let i = 0; i < 6; i++) {
    const x = 30 + i * 250;
    ctx.fillStyle = 'rgba(21,28,63,0.9)';
    ctx.fillRect(x, 90, 42, 470);
    ctx.fillStyle = 'rgba(70,83,154,0.5)';
    ctx.fillRect(x, 90, 6, 470);
    ctx.fillRect(x - 6, 84, 54, 18);
    ctx.fillRect(x - 6, 540, 54, 18);
  }

  // Hanging lanterns, swaying gently, each with a warm halo.
  for (let i = 0; i < 4; i++) {
    const baseX = 210 + i * 290;
    const sway = Math.sin(t * 0.7 + i * 1.7) * 7;
    const x = baseX + sway;
    const y = 118 + (i % 2) * 34;
    ctx.strokeStyle = 'rgba(203,185,141,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(baseX, 0);
    ctx.lineTo(x, y - 20);
    ctx.stroke();
    const halo = ctx.createRadialGradient(x, y, 4, x, y, 95);
    halo.addColorStop(0, 'rgba(255,179,71,0.5)');
    halo.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - 95, y - 95, 190, 190);
    roundRect(ctx, x - 13, y - 20, 26, 40, 7, '#3a2c18');
    roundRect(ctx, x - 8, y - 14, 16, 28, 5, COLORS.amber);
    circle(ctx, x, y, 5, '#fff3c4');
  }

  // Ember motes drifting up through the dark.
  for (let i = 0; i < 46; i++) {
    const x = (i * 173 + Math.sin(t * 0.4 + i) * 22) % VIEW.width;
    const y = VIEW.height - ((i * 97 + t * (12 + (i % 5) * 4)) % VIEW.height);
    ctx.fillStyle = i % 4 === 0 ? 'rgba(63,217,192,0.5)' : 'rgba(255,170,80,0.55)';
    ctx.fillRect(x, y, 3, 3);
  }

  // Floodwater along the floor, catching the lantern light.
  ctx.fillStyle = 'rgba(10,24,48,0.92)';
  ctx.fillRect(0, 552, VIEW.width, VIEW.height - 552);
  ctx.fillStyle = 'rgba(63,217,192,0.16)';
  for (let i = 0; i < 26; i++) {
    const y = 566 + (i % 6) * 24;
    const x = (i * 211 + Math.sin(t * 1.3 + i * 2.1) * 16) % VIEW.width;
    ctx.fillRect(x, y, 46 + (i % 3) * 22, 3);
  }
  ctx.fillStyle = 'rgba(255,179,71,0.2)';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(196 + i * 290 + Math.sin(t * 2 + i) * 5, 560, 26, 90);
  }
}

// The keeper: a small hooded figure in a teal cloak, holding the last
// lit lantern of the spire. `bob` is the idle breathing offset.
export function drawKeeper(ctx, x, groundY, scale, t) {
  const bob = Math.sin(t * 2.1) * 3 * scale;
  const y = groundY + bob;
  ellipse(ctx, x, groundY + 8 * scale, 52 * scale, 11 * scale, 'rgba(0,0,0,0.45)');
  // Lantern halo first, so the figure stands inside its own light.
  const lx = x + 58 * scale;
  const ly = y - 78 * scale;
  const halo = ctx.createRadialGradient(lx, ly, 4, lx, ly, 120 * scale);
  halo.addColorStop(0, 'rgba(255,190,90,0.55)');
  halo.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(lx - 120 * scale, ly - 120 * scale, 240 * scale, 240 * scale);
  // Cloak.
  poly(ctx, [
    [x - 40 * scale, y], [x - 26 * scale, y - 96 * scale],
    [x, y - 128 * scale], [x + 28 * scale, y - 96 * scale],
    [x + 42 * scale, y],
  ], '#14524a');
  poly(ctx, [
    [x - 26 * scale, y], [x - 14 * scale, y - 92 * scale],
    [x + 4 * scale, y - 118 * scale], [x + 18 * scale, y - 90 * scale],
    [x + 26 * scale, y],
  ], '#1d8f7d');
  // Hood and face in shadow, two calm eyes.
  circle(ctx, x, y - 116 * scale, 27 * scale, '#0e3d36');
  circle(ctx, x, y - 112 * scale, 19 * scale, '#f0c8a0');
  poly(ctx, [
    [x - 27 * scale, y - 116 * scale], [x, y - 152 * scale], [x + 27 * scale, y - 116 * scale],
    [x + 14 * scale, y - 124 * scale], [x - 14 * scale, y - 124 * scale],
  ], '#14524a');
  circle(ctx, x - 7 * scale, y - 112 * scale, 2.6 * scale, COLORS.ink);
  circle(ctx, x + 7 * scale, y - 112 * scale, 2.6 * scale, COLORS.ink);
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2 * scale;
  ctx.beginPath();
  ctx.arc(x, y - 104 * scale, 6 * scale, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Scarf, belt and satchel.
  roundRect(ctx, x - 20 * scale, y - 94 * scale, 42 * scale, 12 * scale, 6 * scale, COLORS.ember);
  roundRect(ctx, x - 24 * scale, y - 52 * scale, 50 * scale, 9 * scale, 4 * scale, '#5a3a1e');
  roundRect(ctx, x - 44 * scale, y - 66 * scale, 24 * scale, 30 * scale, 5 * scale, '#7a4a24');
  // Arm reaching to the lantern, and the lantern itself.
  ctx.strokeStyle = '#14524a';
  ctx.lineWidth = 13 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 20 * scale, y - 84 * scale);
  ctx.lineTo(lx - 4 * scale, ly - 16 * scale);
  ctx.stroke();
  roundRect(ctx, lx - 15 * scale, ly - 22 * scale, 30 * scale, 44 * scale, 8 * scale, '#3a2c18');
  roundRect(ctx, lx - 10 * scale, ly - 16 * scale, 20 * scale, 32 * scale, 6 * scale, COLORS.amber);
  circle(ctx, lx, ly, 6.5 * scale, '#fff6d8');
  // A deck of cards peeking from the other hand.
  ctx.save();
  ctx.translate(x - 44 * scale, y - 74 * scale);
  ctx.rotate(-0.35);
  roundRect(ctx, -13 * scale, -19 * scale, 26 * scale, 38 * scale, 4 * scale, COLORS.parchment);
  roundRect(ctx, -9 * scale, -15 * scale, 18 * scale, 30 * scale, 3 * scale, COLORS.emberDeep);
  ctx.restore();
}

// Enemy bodies, one silhouette per shape. (x, groundY) is the feet.
export function drawEnemyBody(ctx, enemy, x, groundY, t) {
  const s = enemy.scale;
  const bob = Math.sin(t * 1.8 + enemy.uid * 1.3) * 4;
  const lunge = enemy.lunge > 0 ? -Math.sin((0.35 - enemy.lunge) / 0.35 * Math.PI) * 26 : 0;
  const cx = x + lunge;
  const y = groundY + bob;
  ellipse(ctx, x, groundY + 8, 62 * s, 12, 'rgba(0,0,0,0.45)');
  ctx.save();
  if (enemy.flash > 0) ctx.globalAlpha = 0.75;

  if (enemy.shape === 'imp') {
    poly(ctx, [[cx - 34 * s, y], [cx - 22 * s, y - 74 * s], [cx + 22 * s, y - 74 * s], [cx + 34 * s, y]], '#4a2a72');
    circle(ctx, cx, y - 88 * s, 27 * s, '#5d3791');
    poly(ctx, [[cx - 24 * s, y - 104 * s], [cx - 46 * s, y - 142 * s], [cx - 8 * s, y - 112 * s]], '#3a2060');
    poly(ctx, [[cx + 24 * s, y - 104 * s], [cx + 46 * s, y - 142 * s], [cx + 8 * s, y - 112 * s]], '#3a2060');
    circle(ctx, cx - 10 * s, y - 90 * s, 5 * s, '#ffe066');
    circle(ctx, cx + 10 * s, y - 90 * s, 5 * s, '#ffe066');
    poly(ctx, [[cx - 12 * s, y - 72 * s], [cx - 4 * s, y - 60 * s], [cx + 2 * s, y - 72 * s]], '#ffffff');
    poly(ctx, [[cx + 4 * s, y - 72 * s], [cx + 10 * s, y - 60 * s], [cx + 14 * s, y - 72 * s]], '#ffffff');
    ctx.strokeStyle = '#4a2a72';
    ctx.lineWidth = 10 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 26 * s, y - 58 * s);
    ctx.lineTo(cx - 52 * s, y - 26 * s + Math.sin(t * 3) * 5);
    ctx.moveTo(cx + 26 * s, y - 58 * s);
    ctx.lineTo(cx + 52 * s, y - 26 * s - Math.sin(t * 3) * 5);
    ctx.stroke();
  } else if (enemy.shape === 'wraith') {
    ctx.beginPath();
    ctx.moveTo(cx - 38 * s, y);
    for (let i = 0; i <= 4; i++) {
      ctx.quadraticCurveTo(cx - 38 * s + i * 19 * s, y - (i % 2 ? 16 : -4) * s, cx - 19 * s + i * 19 * s, y - 8 * s);
    }
    ctx.lineTo(cx + 34 * s, y - 92 * s);
    ctx.quadraticCurveTo(cx, y - 150 * s, cx - 34 * s, y - 92 * s);
    ctx.closePath();
    ctx.fillStyle = 'rgba(63,217,192,0.78)';
    ctx.fill();
    circle(ctx, cx - 13 * s, y - 104 * s, 6 * s, '#06231f');
    circle(ctx, cx + 13 * s, y - 104 * s, 6 * s, '#06231f');
    ellipse(ctx, cx, y - 82 * s, 8 * s, 13 * s, '#06231f');
    ctx.strokeStyle = 'rgba(63,217,192,0.85)';
    ctx.lineWidth = 11 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 32 * s, y - 70 * s);
    ctx.quadraticCurveTo(cx - 66 * s, y - 50 * s, cx - 58 * s, y - 16 * s);
    ctx.moveTo(cx + 32 * s, y - 70 * s);
    ctx.quadraticCurveTo(cx + 66 * s, y - 50 * s, cx + 58 * s, y - 16 * s);
    ctx.stroke();
  } else if (enemy.shape === 'beetle') {
    ctx.strokeStyle = '#2c1a12';
    ctx.lineWidth = 8 * s;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + side * 34 * s, y - (18 + i * 16) * s);
        ctx.lineTo(cx + side * 66 * s, y - (2 + i * 8) * s);
        ctx.stroke();
      }
    }
    ellipse(ctx, cx, y - 52 * s, 56 * s, 46 * s, '#6e2f1c');
    ellipse(ctx, cx, y - 62 * s, 44 * s, 34 * s, '#93401f');
    ctx.strokeStyle = '#4a1f10';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(cx, y - 96 * s);
    ctx.lineTo(cx, y - 16 * s);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      circle(ctx, cx + Math.sin(i * 2.4) * 30 * s, y - (40 + (i % 3) * 20) * s, 5 * s, COLORS.amber);
    }
    circle(ctx, cx - 40 * s, y - 78 * s, 13 * s, '#4a1f10');
    circle(ctx, cx - 44 * s, y - 80 * s, 4 * s, '#ffe066');
    poly(ctx, [[cx - 50 * s, y - 88 * s], [cx - 82 * s, y - 112 * s], [cx - 44 * s, y - 70 * s]], '#2c1a12');
  } else if (enemy.shape === 'knight') {
    poly(ctx, [[cx - 36 * s, y], [cx - 28 * s, y - 104 * s], [cx + 28 * s, y - 104 * s], [cx + 36 * s, y]], '#3c4a78');
    roundRect(ctx, cx - 30 * s, y - 108 * s, 60 * s, 66 * s, 12 * s, '#5a6cae');
    roundRect(ctx, cx - 22 * s, y - 100 * s, 44 * s, 50 * s, 9 * s, '#8fa3d9');
    circle(ctx, cx, y - 128 * s, 24 * s, '#8fa3d9');
    roundRect(ctx, cx - 18 * s, y - 134 * s, 36 * s, 9 * s, 4 * s, '#1a1430');
    circle(ctx, cx - 8 * s, y - 129 * s, 3 * s, '#3fd9c0');
    circle(ctx, cx + 8 * s, y - 129 * s, 3 * s, '#3fd9c0');
    poly(ctx, [[cx, y - 150 * s], [cx + 34 * s, y - 128 * s], [cx + 6 * s, y - 118 * s]], COLORS.rose);
    // Mirror shield and a slim sword.
    poly(ctx, [[cx - 58 * s, y - 104 * s], [cx - 22 * s, y - 104 * s], [cx - 26 * s, y - 34 * s], [cx - 40 * s, y - 18 * s], [cx - 54 * s, y - 34 * s]], '#cfe0ff');
    poly(ctx, [[cx - 52 * s, y - 98 * s], [cx - 28 * s, y - 98 * s], [cx - 31 * s, y - 42 * s], [cx - 40 * s, y - 30 * s], [cx - 49 * s, y - 42 * s]], '#7f9cc9');
    ctx.strokeStyle = '#dfe9ff';
    ctx.lineWidth = 6 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 34 * s, y - 78 * s);
    ctx.lineTo(cx + 74 * s, y - 122 * s);
    ctx.stroke();
  } else if (enemy.shape === 'golem') {
    poly(ctx, [[cx - 52 * s, y], [cx - 44 * s, y - 96 * s], [cx + 44 * s, y - 96 * s], [cx + 52 * s, y]], '#4a3b2a');
    ctx.beginPath();
    ctx.moveTo(cx - 46 * s, y - 84 * s);
    ctx.quadraticCurveTo(cx - 40 * s, y - 168 * s, cx, y - 172 * s);
    ctx.quadraticCurveTo(cx + 40 * s, y - 168 * s, cx + 46 * s, y - 84 * s);
    ctx.closePath();
    ctx.fillStyle = '#8a6a34';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 34 * s, y - 88 * s);
    ctx.quadraticCurveTo(cx - 28 * s, y - 150 * s, cx, y - 154 * s);
    ctx.quadraticCurveTo(cx + 28 * s, y - 150 * s, cx + 34 * s, y - 88 * s);
    ctx.closePath();
    ctx.fillStyle = '#b08a44';
    ctx.fill();
    roundRect(ctx, cx - 52 * s, y - 92 * s, 104 * s, 14 * s, 6 * s, '#6e5426');
    circle(ctx, cx - 15 * s, y - 118 * s, 6 * s, '#ffe066');
    circle(ctx, cx + 15 * s, y - 118 * s, 6 * s, '#ffe066');
    ellipse(ctx, cx, y - 96 * s, 16 * s, 8 * s, '#3a2c18');
    ctx.strokeStyle = '#4a3b2a';
    ctx.lineWidth = 20 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 48 * s, y - 80 * s);
    ctx.lineTo(cx - 76 * s, y - 22 * s);
    ctx.moveTo(cx + 48 * s, y - 80 * s);
    ctx.lineTo(cx + 76 * s, y - 22 * s);
    ctx.stroke();
    circle(ctx, cx - 78 * s, y - 16 * s, 16 * s, '#5d4a30');
    circle(ctx, cx + 78 * s, y - 16 * s, 16 * s, '#5d4a30');
  } else if (enemy.shape === 'abbess') {
    poly(ctx, [[cx - 46 * s, y], [cx - 24 * s, y - 118 * s], [cx + 24 * s, y - 118 * s], [cx + 46 * s, y]], '#26355e');
    poly(ctx, [[cx - 30 * s, y], [cx - 14 * s, y - 110 * s], [cx + 14 * s, y - 110 * s], [cx + 30 * s, y]], '#35497e');
    circle(ctx, cx, y - 132 * s, 24 * s, '#d9e6f2');
    poly(ctx, [[cx - 30 * s, y - 118 * s], [cx, y - 172 * s], [cx + 30 * s, y - 118 * s], [cx + 16 * s, y - 126 * s], [cx - 16 * s, y - 126 * s]], '#1b2748');
    circle(ctx, cx - 8 * s, y - 134 * s, 3.4 * s, '#1a1430');
    circle(ctx, cx + 8 * s, y - 134 * s, 3.4 * s, '#1a1430');
    ellipse(ctx, cx, y - 118 * s, 5 * s, 8 * s, '#5a6cae');
    // A drowned rosary of pale beads and a raised hand.
    for (let i = 0; i < 7; i++) {
      circle(ctx, cx + Math.sin(i * 0.9) * 18 * s, y - (96 - i * 9) * s, 4 * s, '#cfe0ff');
    }
    ctx.strokeStyle = '#26355e';
    ctx.lineWidth = 12 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 26 * s, y - 96 * s);
    ctx.lineTo(cx + 58 * s, y - 140 * s + Math.sin(t * 2.4) * 5);
    ctx.stroke();
    circle(ctx, cx + 60 * s, y - 144 * s + Math.sin(t * 2.4) * 5, 9 * s, '#d9e6f2');
  } else if (enemy.shape === 'leviathan') {
    // A great serpent coiled around a crown of stolen lanterns.
    ctx.strokeStyle = '#173a4d';
    ctx.lineWidth = 44 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 120 * s, y - 6 * s);
    ctx.quadraticCurveTo(cx - 60 * s, y - 30 * s, cx - 40 * s, y - 96 * s);
    ctx.quadraticCurveTo(cx - 20 * s, y - 160 * s, cx + 60 * s, y - 168 * s);
    ctx.stroke();
    ctx.strokeStyle = '#1f5570';
    ctx.lineWidth = 30 * s;
    ctx.beginPath();
    ctx.moveTo(cx + 116 * s, y - 12 * s);
    ctx.quadraticCurveTo(cx - 52 * s, y - 36 * s, cx - 34 * s, y - 94 * s);
    ctx.quadraticCurveTo(cx - 14 * s, y - 150 * s, cx + 56 * s, y - 158 * s);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const lx = cx - 30 * s + i * 26 * s;
      const ly = y - (104 + Math.sin(i * 1.4) * 26) * s;
      const halo = ctx.createRadialGradient(lx, ly, 2, lx, ly, 44 * s);
      halo.addColorStop(0, 'rgba(255,190,90,0.65)');
      halo.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(lx - 44 * s, ly - 44 * s, 88 * s, 88 * s);
      roundRect(ctx, lx - 8 * s, ly - 12 * s, 16 * s, 24 * s, 5 * s, '#3a2c18');
      roundRect(ctx, lx - 5 * s, ly - 8 * s, 10 * s, 16 * s, 4 * s, COLORS.amber);
    }
    // Head: a long jaw, one amber eye, lantern lure.
    ellipse(ctx, cx + 84 * s, y - 164 * s, 52 * s, 30 * s, '#1f5570');
    poly(ctx, [[cx + 60 * s, y - 140 * s], [cx + 138 * s, y - 140 * s], [cx + 96 * s, y - 118 * s]], '#173a4d');
    for (let i = 0; i < 5; i++) {
      poly(ctx, [
        [cx + (76 + i * 14) * s, y - 140 * s],
        [cx + (82 + i * 14) * s, y - 124 * s],
        [cx + (88 + i * 14) * s, y - 140 * s],
      ], '#ffffff');
    }
    circle(ctx, cx + 78 * s, y - 176 * s, 8 * s, COLORS.amber);
    circle(ctx, cx + 78 * s, y - 176 * s, 3.4 * s, COLORS.ink);
    poly(ctx, [[cx + 34 * s, y - 188 * s], [cx + 8 * s, y - 226 * s], [cx + 58 * s, y - 196 * s]], '#2b7a99');
    poly(ctx, [[cx + 66 * s, y - 196 * s], [cx + 52 * s, y - 234 * s], [cx + 88 * s, y - 200 * s]], '#2b7a99');
  }
  ctx.restore();
  if (enemy.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.35, enemy.flash)})`;
    ctx.beginPath();
    ctx.ellipse(cx, y - 80 * s, 62 * s, 88 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Burn flames licking at the enemy.
  if (enemy.burn > 0) {
    for (let i = 0; i < 3; i++) {
      const fx = cx + (i - 1) * 30 * s;
      const fy = y - 6;
      const fh = (26 + Math.sin(t * 9 + i * 2) * 7) * s;
      poly(ctx, [[fx - 11 * s, fy], [fx, fy - fh], [fx + 11 * s, fy]], 'rgba(255,122,60,0.85)');
      poly(ctx, [[fx - 6 * s, fy], [fx, fy - fh * 0.62], [fx + 6 * s, fy]], 'rgba(255,209,102,0.9)');
    }
  }
}

// Small artwork glyphs printed in the window of each card face.
export function drawCardArt(ctx, art, cx, cy, size) {
  const s = size / 40;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  if (art === 'flame' || art === 'stoke' || art === 'eternal') {
    poly(ctx, [[-13, 16], [0, -20], [13, 16]], COLORS.ember);
    poly(ctx, [[-7, 16], [0, -8], [7, 16]], COLORS.amber);
    circle(ctx, 0, 10, 4, '#fff3c4');
  } else if (art === 'shield' || art === 'ward' || art === 'bastion') {
    poly(ctx, [[-14, -16], [14, -16], [14, 2], [0, 19], [-14, 2]], COLORS.teal);
    poly(ctx, [[-9, -11], [9, -11], [9, 0], [0, 12], [-9, 0]], '#b8fff2');
  } else if (art === 'spark' || art === 'sparks') {
    for (const [dx, dy] of [[-10, 6], [0, -10], [11, 8]]) {
      poly(ctx, [[dx, dy - 11], [dx + 4, dy], [dx, dy + 11], [dx - 4, dy]], COLORS.amber);
    }
  } else if (art === 'whip' || art === 'dance') {
    ctx.strokeStyle = COLORS.ember;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, 14);
    ctx.quadraticCurveTo(14, 16, 8, -4);
    ctx.quadraticCurveTo(4, -18, 16, -16);
    ctx.stroke();
    circle(ctx, 16, -16, 5, COLORS.amber);
  } else if (art === 'drop') {
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.quadraticCurveTo(14, 2, 11, 9);
    ctx.quadraticCurveTo(7, 19, 0, 19);
    ctx.quadraticCurveTo(-7, 19, -11, 9);
    ctx.quadraticCurveTo(-14, 2, 0, -19);
    ctx.fillStyle = COLORS.violet;
    ctx.fill();
  } else if (art === 'veil') {
    ctx.beginPath();
    ctx.moveTo(-16, 16);
    ctx.quadraticCurveTo(-16, -14, 0, -17);
    ctx.quadraticCurveTo(16, -14, 16, 16);
    ctx.quadraticCurveTo(8, 8, 0, 16);
    ctx.quadraticCurveTo(-8, 8, -16, 16);
    ctx.fillStyle = '#8fa3d9';
    ctx.fill();
  } else if (art === 'arc' || art === 'rain') {
    ctx.strokeStyle = COLORS.ember;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 12 - 6, -16);
      ctx.lineTo(i * 12 + 4, 12);
      ctx.stroke();
      circle(ctx, i * 12 + 5, 15, 4, COLORS.amber);
    }
  } else if (art === 'stone') {
    poly(ctx, [[-16, 14], [-10, -10], [6, -17], [16, -2], [12, 14]], '#8a6a34');
    poly(ctx, [[-10, -10], [6, -17], [2, 2], [-8, 6]], '#b08a44');
  } else if (art === 'eye') {
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.quadraticCurveTo(0, -17, 18, 0);
    ctx.quadraticCurveTo(0, 17, -18, 0);
    ctx.fillStyle = '#f3e5c3';
    ctx.fill();
    circle(ctx, 0, 0, 7, COLORS.tealDeep);
    circle(ctx, 0, 0, 3, COLORS.ink);
  } else if (art === 'sword') {
    poly(ctx, [[-4, 14], [10, -18], [15, -13], [2, 16]], '#dfe9ff');
    ctx.strokeStyle = '#7a4a24';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 8);
    ctx.lineTo(2, 16);
    ctx.stroke();
  } else if (art === 'candle') {
    roundRect(ctx, -7, -2, 14, 19, 3, COLORS.parchment);
    poly(ctx, [[-5, -4], [0, -19], [5, -4]], COLORS.amber);
  } else if (art === 'bell') {
    ctx.beginPath();
    ctx.moveTo(-14, 12);
    ctx.quadraticCurveTo(-12, -14, 0, -16);
    ctx.quadraticCurveTo(12, -14, 14, 12);
    ctx.closePath();
    ctx.fillStyle = '#b08a44';
    ctx.fill();
    roundRect(ctx, -16, 11, 32, 6, 3, '#8a6a34');
    circle(ctx, 0, 20, 4, '#6e5426');
  } else if (art === 'heart') {
    ctx.beginPath();
    ctx.moveTo(0, 17);
    ctx.quadraticCurveTo(-19, 2, -13, -9);
    ctx.quadraticCurveTo(-7, -18, 0, -8);
    ctx.quadraticCurveTo(7, -18, 13, -9);
    ctx.quadraticCurveTo(19, 2, 0, 17);
    ctx.fillStyle = COLORS.rose;
    ctx.fill();
    poly(ctx, [[-5, 6], [0, -8], [5, 6]], COLORS.amber);
  } else {
    circle(ctx, 0, 0, 13, COLORS.amber);
    circle(ctx, 0, 0, 6, '#fff3c4');
  }
  ctx.restore();
}

// Icons for map rooms and relic chips, drawn centred at (cx, cy).
export function drawRoomIcon(ctx, kind, cx, cy, size, color) {
  const s = size / 30;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (kind === 'battle') {
    ctx.beginPath();
    ctx.moveTo(-10, 10); ctx.lineTo(9, -11);
    ctx.moveTo(10, 10); ctx.lineTo(-9, -11);
    ctx.stroke();
  } else if (kind === 'elite') {
    poly(ctx, [[-12, 8], [-12, -8], [-4, 0], [0, -13], [4, 0], [12, -8], [12, 8]], color);
  } else if (kind === 'rest') {
    poly(ctx, [[-6, 11], [0, -13], [6, 11]], COLORS.ember);
    poly(ctx, [[-3, 11], [0, -4], [3, 11]], COLORS.amber);
    ctx.strokeStyle = '#7a4a24';
    ctx.beginPath();
    ctx.moveTo(-11, 13); ctx.lineTo(11, 9);
    ctx.moveTo(-11, 9); ctx.lineTo(11, 13);
    ctx.stroke();
  } else if (kind === 'shop') {
    circle(ctx, 0, 0, 12, color);
    ctx.fillStyle = COLORS.ink;
    ctx.font = 'bold 15px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('G', 0, 1);
  } else if (kind === 'event') {
    ctx.font = 'bold 24px Georgia';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 1);
  } else if (kind === 'treasure') {
    roundRect(ctx, -13, -6, 26, 17, 3, color);
    roundRect(ctx, -13, -13, 26, 9, 4, color);
    ctx.fillStyle = COLORS.ink;
    ctx.fillRect(-2, -8, 4, 9);
  } else if (kind === 'boss') {
    circle(ctx, 0, -2, 11, color);
    poly(ctx, [[-9, -9], [-15, -19], [-3, -13]], color);
    poly(ctx, [[9, -9], [15, -19], [3, -13]], color);
    ctx.fillStyle = COLORS.ink;
    circle(ctx, -4, -4, 2.2, COLORS.ink);
    circle(ctx, 4, -4, 2.2, COLORS.ink);
    ctx.fillRect(-5, 4, 10, 3);
  }
  ctx.restore();
}

export function drawRelicIcon(ctx, art, cx, cy, size) {
  const s = size / 30;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  if (art === 'key') {
    ctx.strokeStyle = COLORS.amber;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-6, 0, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(14, 0);
    ctx.moveTo(9, 0); ctx.lineTo(9, 7);
    ctx.moveTo(14, 0); ctx.lineTo(14, 8);
    ctx.stroke();
  } else if (art === 'coin') {
    circle(ctx, 0, 0, 12, COLORS.amber);
    circle(ctx, 0, 0, 8, '#ffd166');
  } else if (art === 'pearl') {
    circle(ctx, 0, 0, 11, '#cfefff');
    circle(ctx, -4, -4, 4, '#ffffff');
  } else if (art === 'cloak') {
    poly(ctx, [[-11, 13], [-6, -11], [6, -11], [11, 13], [0, 7]], COLORS.tealDeep);
  } else if (art === 'wick') {
    roundRect(ctx, -4, -3, 8, 15, 3, COLORS.parchment);
    poly(ctx, [[-4, -5], [0, -16], [4, -5]], COLORS.ember);
  } else {
    drawCardArt(ctx, 'flame', 0, 0, 30);
  }
  ctx.restore();
}
