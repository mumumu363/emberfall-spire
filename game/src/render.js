// Emberfall Spire — the renderer. It reads game state and draws one
// 1280x720 frame: battle with a fanned hand of cards, energy orb, draw
// and discard piles and intent bubbles over every enemy; the branching
// room map; reward, rest, shop and event rooms. The layout helpers are
// exported so input hit-testing uses exactly the rectangles drawn here.

import { COLORS, VIEW, CARD_TYPE_COLORS, ROOM_KINDS, TUNING } from './config.js';
import { cardDef, cardName, cardText } from './cards.js';
import { intentLabel } from './enemies.js';
import { reachableNodes, nodeById } from './map.js';
import { RELICS } from './relics.js';
import { currentFloor } from './world.js';
import {
  drawBackground, drawKeeper, drawEnemyBody, drawCardArt,
  drawRoomIcon, drawRelicIcon, circle, ellipse, poly, roundRect,
} from './art.js';

// ------------------------------------------------------------ layout

export function handLayout(game) {
  const battle = game.battle;
  if (!battle) return [];
  const n = battle.hand.length;
  const w = 146;
  const h = 202;
  const spacing = n <= 1 ? 0 : Math.min(143, 830 / (n - 1));
  const startX = VIEW.width / 2 - (spacing * (n - 1)) / 2;
  return battle.hand.map((card, index) => {
    const cx = startX + spacing * index;
    const fan = n <= 1 ? 0 : (index / (n - 1) - 0.5) * 0.16;
    const lift = Math.abs(index - (n - 1) / 2) * 7;
    let y = 502 + lift;
    if (game.selectedCard === index) y -= 46;
    else if (game.hoverCard === index) y -= 30;
    return { card, index, x: cx - w / 2, y, w, h, cx, angle: fan };
  });
}

export function enemyLayout(game) {
  const battle = game.battle;
  if (!battle) return [];
  const enemies = battle.enemies;
  const centers = enemies.length === 1
    ? [860]
    : enemies.length === 2
      ? [700, 970]
      : [600, 820, 1040];
  return enemies.map((enemy, i) => {
    const cx = centers[i] || 880;
    const groundY = enemy.boss ? 466 : 440;
    const w = 150 * enemy.scale;
    const h = 200 * enemy.scale;
    return { enemy, cx, groundY, x: cx - w / 2, y: groundY - h, w, h };
  });
}

export function mapNodePos(node) {
  return { x: 250 + 780 * node.x, y: 642 - node.floor * 53 };
}

function rewardCardRects(game) {
  const cards = game.reward ? game.reward.cards : [];
  return cards.map((card, i) => ({ card, index: i, x: 300 + i * 240, y: 196, w: 210, h: 296 }));
}

function shopCardRects(game) {
  const offers = game.shop ? game.shop.cards : [];
  return offers.map((offer, i) => ({ offer, index: i, x: 150 + i * 218, y: 178, w: 186, h: 262 }));
}

function deckGridRects(game) {
  const deck = game.player ? game.player.deck : [];
  const perRow = 9;
  const w = 118;
  const h = 166;
  const gapX = 12;
  const startX = VIEW.width / 2 - (perRow * w + (perRow - 1) * gapX) / 2;
  return deck.map((card, i) => ({
    card,
    x: startX + (i % perRow) * (w + gapX),
    y: 128 + Math.floor(i / perRow) * (h + 14),
    w,
    h,
  }));
}

// Every clickable thing on the current screen, as {id, x, y, w, h}.
// Input dispatches on id; the renderer draws these same rectangles.
export function buttonsFor(game) {
  const buttons = [];
  if (game.showDeck) {
    buttons.push({ id: 'deck:close', x: 1090, y: 64, w: 150, h: 44, label: 'CLOSE' });
    return buttons;
  }
  if (game.player && game.screen !== 'title') {
    buttons.push({ id: 'deck:open', x: 1128, y: 8, w: 138, h: 38, label: `DECK ${game.player.deck.length}` });
  }
  if (game.screen === 'title') {
    buttons.push({ id: 'title:start', x: 490, y: 556, w: 300, h: 64, label: 'BEGIN THE CLIMB' });
  } else if (game.screen === 'map') {
    for (const node of reachableNodes(game.map, game.currentNodeId)) {
      const pos = mapNodePos(node);
      buttons.push({ id: `node:${node.id}`, x: pos.x - 34, y: pos.y - 34, w: 68, h: 68, node });
    }
  } else if (game.screen === 'battle') {
    buttons.push({ id: 'battle:endTurn', x: 1078, y: 252, w: 182, h: 56, label: 'END TURN' });
  } else if (game.screen === 'reward') {
    for (const rect of rewardCardRects(game)) {
      buttons.push({ id: `reward:${rect.index}`, ...rect });
    }
    if (game.reward && game.reward.relicId) {
      buttons.push({ id: 'reward:relic', x: 440, y: 516, w: 400, h: 46, label: 'TAKE THE RELIC' });
    }
    buttons.push({ id: 'reward:skip', x: 540, y: 580, w: 200, h: 48, label: 'SKIP CARD' });
  } else if (game.screen === 'rest') {
    buttons.push({ id: 'rest:heal', x: 250, y: 300, w: 340, h: 190 });
    buttons.push({ id: 'rest:upgrade', x: 690, y: 300, w: 340, h: 190 });
  } else if (game.screen === 'upgrade' || game.screen === 'remove') {
    for (const rect of deckGridRects(game)) {
      const usable = game.screen === 'remove' || !rect.card.upgraded;
      if (usable) buttons.push({ id: `${game.screen}:${rect.card.uid}`, ...rect });
    }
    buttons.push({ id: `${game.screen}:back`, x: 565, y: 656, w: 150, h: 44, label: 'BACK' });
  } else if (game.screen === 'shop') {
    for (const rect of shopCardRects(game)) {
      if (!rect.offer.sold) buttons.push({ id: `shop:${rect.index}`, ...rect });
    }
    buttons.push({ id: 'shop:heal', x: 190, y: 540, w: 270, h: 56 });
    buttons.push({ id: 'shop:remove', x: 505, y: 540, w: 270, h: 56 });
    buttons.push({ id: 'shop:leave', x: 820, y: 540, w: 270, h: 56, label: 'LEAVE SHOP' });
  } else if (game.screen === 'event') {
    game.event.choices.forEach((choice, i) => {
      buttons.push({ id: `event:${i}`, x: 340, y: 380 + i * 96, w: 600, h: 80, choice });
    });
  } else if (game.screen === 'treasure') {
    buttons.push({ id: 'treasure:take', x: 490, y: 500, w: 300, h: 60, label: 'TAKE IT ALL' });
  } else if (game.screen === 'victory' || game.screen === 'defeat') {
    buttons.push({ id: 'end:again', x: 490, y: 560, w: 300, h: 60, label: 'CLIMB AGAIN' });
  }
  return buttons;
}

// ------------------------------------------------------------ text kit

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold', font = 'Arial') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, x, y, maxWidth, lineHeight, size, color, align = 'center') {
  ctx.font = `600 ${size}px Arial`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineHeight, size, color, align, '600'));
  return lines.length;
}

function panel(ctx, x, y, w, h, fill = 'rgba(13,18,42,0.88)', stroke = 'rgba(255,179,71,0.45)') {
  roundRect(ctx, x, y, w, h, 14, fill);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.stroke();
}

function drawButton(ctx, button, opts = {}) {
  const fill = opts.fill || '#8a4a1e';
  const hover = opts.hover;
  roundRect(ctx, button.x, button.y, button.w, button.h, 12, hover ? '#b06228' : fill);
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(button.x, button.y, button.w, button.h, 12);
  ctx.stroke();
  if (button.label) {
    text(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2, opts.size || 21, '#fff6d8');
  }
}

function isHovered(game, rect) {
  return game.hover && game.hover.x >= rect.x && game.hover.x <= rect.x + rect.w
    && game.hover.y >= rect.y && game.hover.y <= rect.y + rect.h;
}

// ------------------------------------------------------------ card face

export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const def = cardDef(card);
  const frame = CARD_TYPE_COLORS[def.type];
  ctx.save();
  if (opts.angle) {
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(opts.angle);
    ctx.translate(-w / 2, -h / 2);
    x = 0;
    y = 0;
  }
  // Drop shadow and frame.
  roundRect(ctx, x + 4, y + 7, w, h, 14, 'rgba(0,0,0,0.5)');
  roundRect(ctx, x, y, w, h, 14, frame);
  if (opts.selected || opts.hover) {
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(x - 2, y - 2, w + 4, h + 4, 16);
    ctx.stroke();
  }
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 10, COLORS.parchment);
  // Name bar.
  roundRect(ctx, x + 7, y + 7, w - 14, h * 0.16, 9, COLORS.ink);
  let nameSize = Math.max(12, Math.min(19, w * 0.115));
  ctx.font = `bold ${nameSize}px Arial`;
  const nameRoom = w - w * 0.3 - 16;
  while (ctx.measureText(cardName(card)).width > nameRoom && nameSize > 10) {
    nameSize -= 1;
    ctx.font = `bold ${nameSize}px Arial`;
  }
  text(ctx, cardName(card), x + w * 0.3 + nameRoom / 2, y + 7 + h * 0.08, nameSize, '#fff6d8');
  // Cost orb.
  const orbR = w * 0.14;
  circle(ctx, x + orbR + 2, y + orbR + 2, orbR + 3, COLORS.ink);
  const orbGrad = ctx.createRadialGradient(x + orbR - 4, y + orbR - 5, 2, x + orbR, y + orbR, orbR);
  orbGrad.addColorStop(0, '#ffe9a8');
  orbGrad.addColorStop(1, COLORS.ember);
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(x + orbR + 2, y + orbR + 2, orbR, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, String(def.cost), x + orbR + 2, y + orbR + 3, orbR * 1.15, COLORS.ink);
  // Art window.
  const artY = y + h * 0.2;
  const artH = h * 0.36;
  const artGrad = ctx.createLinearGradient(0, artY, 0, artY + artH);
  artGrad.addColorStop(0, COLORS.indigo);
  artGrad.addColorStop(1, COLORS.abyss);
  roundRect(ctx, x + 13, artY, w - 26, artH, 8, COLORS.indigo);
  ctx.fillStyle = artGrad;
  ctx.beginPath();
  ctx.roundRect(x + 13, artY, w - 26, artH, 8);
  ctx.fill();
  drawCardArt(ctx, def.art, x + w / 2, artY + artH / 2, Math.min(w, h) * 0.52);
  // Type line and rules text.
  text(ctx, def.type.toUpperCase() + (def.target === 'all' ? ' - ALL' : def.target === 'enemy' ? ' - TARGET' : ''),
    x + w / 2, y + h * 0.615, Math.max(10, w * 0.072), frame);
  wrapText(ctx, cardText(card), x + w / 2, y + h * 0.69, w - 30, h * 0.085, Math.max(11, w * 0.088), COLORS.ink);
  // Rarity gem.
  const gemColor = def.rarity === 'rare' ? COLORS.amber : def.rarity === 'uncommon' ? COLORS.teal : '#b8a888';
  poly(ctx, [
    [x + w / 2, y + h - 18], [x + w / 2 + 8, y + h - 10],
    [x + w / 2, y + h - 3], [x + w / 2 - 8, y + h - 10],
  ], gemColor);
  if (opts.dim) {
    roundRect(ctx, x, y, w, h, 14, 'rgba(8,10,24,0.55)');
  }
  ctx.restore();
}

function drawCardBack(ctx, x, y, w, h, count, label) {
  roundRect(ctx, x + 5, y + 5, w, h, 10, 'rgba(0,0,0,0.5)');
  roundRect(ctx, x, y, w, h, 10, '#3a2a5e');
  roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 8, '#4a3791');
  drawCardArt(ctx, 'flame', x + w / 2, y + h / 2 - 8, w * 0.55);
  text(ctx, String(count), x + w / 2, y + h - 22, 24, '#fff6d8');
  text(ctx, label, x + w / 2, y + h + 16, 14, COLORS.parchmentDim);
}

// ------------------------------------------------------------ chrome

function drawTopBar(ctx, game) {
  if (!game.player) return;
  ctx.fillStyle = 'rgba(8,11,28,0.92)';
  ctx.fillRect(0, 0, VIEW.width, 54);
  ctx.fillStyle = 'rgba(255,179,71,0.5)';
  ctx.fillRect(0, 54, VIEW.width, 2);
  text(ctx, 'EMBERFALL SPIRE', 22, 28, 19, COLORS.amber, 'left', 'bold', 'Georgia');
  // HP heart and bar.
  drawCardArt(ctx, 'heart', 268, 27, 30);
  const hpFrac = Math.max(0, game.player.hp / game.player.maxHp);
  roundRect(ctx, 292, 16, 190, 22, 8, '#3a1420');
  roundRect(ctx, 292, 16, 190 * hpFrac, 22, 8, hpFrac > 0.3 ? COLORS.hpGreen : COLORS.hpRed);
  text(ctx, `${game.player.hp} / ${game.player.maxHp}`, 387, 28, 16, '#ffffff');
  // Gold.
  circle(ctx, 520, 27, 13, COLORS.amber);
  text(ctx, 'G', 520, 28, 15, COLORS.ink);
  text(ctx, `${game.player.gold}`, 544, 28, 19, '#ffd166', 'left');
  // Floor.
  const floor = currentFloor(game);
  text(ctx, floor > TUNING.floors ? 'BOSS FLOOR' : `FLOOR ${Math.max(1, floor)} / ${TUNING.floors + 1}`,
    628, 28, 16, COLORS.parchment, 'left');
  // Relic chips.
  game.player.relics.slice(0, 3).forEach((relicId, i) => {
    const x = 772 + i * 118;
    roundRect(ctx, x, 9, 110, 36, 9, 'rgba(70,83,154,0.55)');
    drawRelicIcon(ctx, RELICS[relicId].art, x + 18, 27, 26);
    text(ctx, RELICS[relicId].name, x + 66, 28, 11.5, COLORS.parchment);
  });
  const deckButton = buttonsFor(game).find((b) => b.id === 'deck:open');
  if (deckButton) drawButton(ctx, deckButton, { fill: '#2e3866', size: 17, hover: isHovered(game, deckButton) });
}

function drawMessage(ctx, game, y = 690) {
  if (!game.message) return;
  ctx.font = '600 17px Arial';
  const w = Math.min(1100, ctx.measureText(game.message).width + 44);
  panel(ctx, VIEW.width / 2 - w / 2, y - 19, w, 38, 'rgba(8,11,28,0.85)');
  text(ctx, game.message, VIEW.width / 2, y, 17, COLORS.parchment, 'center', '600');
}

function hpBar(ctx, x, y, w, hp, maxHp, label) {
  const frac = Math.max(0, hp / maxHp);
  roundRect(ctx, x, y, w, 20, 8, 'rgba(8,11,28,0.85)');
  if (frac > 0) roundRect(ctx, x + 2, y + 2, (w - 4) * frac, 16, 6, frac > 0.3 ? COLORS.hpGreen : COLORS.hpRed);
  text(ctx, label, x + w / 2, y + 11, 14, '#ffffff');
}

function statusChips(ctx, chips, cx, y) {
  if (!chips.length) return;
  ctx.font = 'bold 13px Arial';
  const widths = chips.map(([label]) => ctx.measureText(label).width + 20);
  const total = widths.reduce((a, b) => a + b, 0) + (chips.length - 1) * 6;
  let x = cx - total / 2;
  chips.forEach(([label, color], i) => {
    roundRect(ctx, x, y, widths[i], 24, 8, 'rgba(8,11,28,0.88)');
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x, y, widths[i], 24, 8);
    ctx.stroke();
    text(ctx, label, x + widths[i] / 2, y + 13, 13, color);
    x += widths[i] + 6;
  });
}

// ------------------------------------------------------------ battle

function drawBattle(ctx, game, t) {
  const battle = game.battle;
  drawBackground(ctx, t, battle.kind === 'boss' ? 'boss' : 'battle');

  // Battle log, top-left under the bar.
  panel(ctx, 18, 68, 356, 108, 'rgba(8,11,28,0.72)', 'rgba(70,83,154,0.6)');
  text(ctx, battle.kind === 'boss' ? 'BOSS BATTLE' : battle.kind === 'elite' ? 'ELITE BATTLE' : 'BATTLE',
    36, 90, 16, COLORS.amber, 'left');
  text(ctx, `TURN ${battle.turn}`, 356, 90, 16, COLORS.parchmentDim, 'right');
  battle.log.slice(-3).forEach((line, i) => {
    text(ctx, line, 36, 116 + i * 21, 14.5, COLORS.parchment, 'left', '600');
  });

  // The keeper, with HP, Block and Strength underfoot.
  const playerX = 252;
  const groundY = 446;
  if (battle.block > 0) {
    ctx.strokeStyle = 'rgba(159,216,255,0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(playerX + 8, groundY - 82, 86, 108, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawKeeper(ctx, playerX, groundY, 1.12, t);
  hpBar(ctx, playerX - 82, groundY + 16, 164, game.player.hp, game.player.maxHp,
    `${game.player.hp} / ${game.player.maxHp}`);
  const playerChips = [];
  if (battle.block > 0) playerChips.push([`BLOCK ${battle.block}`, '#9fd8ff']);
  if (battle.strength > 0) playerChips.push([`STR +${battle.strength}`, COLORS.amber]);
  if (battle.weak > 0) playerChips.push([`WEAK ${battle.weak}`, '#c39aff']);
  statusChips(ctx, playerChips, playerX, groundY + 42);

  // Enemies with intent bubbles — the heart of the genre, front and
  // centre: you always know what they will do next.
  for (const slot of enemyLayout(game)) {
    const enemy = slot.enemy;
    if (enemy.hp <= 0) continue;
    const targeted = game.selectedCard !== null;
    if (targeted) {
      ctx.strokeStyle = `rgba(255,224,102,${0.55 + Math.sin(t * 6) * 0.3})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(slot.cx, slot.groundY - 92 * enemy.scale, 82 * enemy.scale, 108 * enemy.scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawEnemyBody(ctx, enemy, slot.cx, slot.groundY, t);
    const barW = Math.max(190, 175 * enemy.scale);
    hpBar(ctx, slot.cx - barW / 2, slot.groundY + 16, barW, enemy.hp, enemy.maxHp,
      `${enemy.name}  ${enemy.hp}/${enemy.maxHp}`);
    const chips = [];
    if (enemy.block > 0) chips.push([`BLOCK ${enemy.block}`, '#9fd8ff']);
    if (enemy.burn > 0) chips.push([`BURN ${enemy.burn}`, '#ff9a3c']);
    if (enemy.vulnerable > 0) chips.push([`VULN ${enemy.vulnerable}`, '#c39aff']);
    if (enemy.weak > 0) chips.push([`WEAK ${enemy.weak}`, '#9fd8ff']);
    if (enemy.strength > 0) chips.push([`STR +${enemy.strength}`, COLORS.amber]);
    statusChips(ctx, chips, slot.cx, slot.groundY + 42);
    // Intent bubble.
    const label = intentLabel(enemy);
    const intent = enemy.intent;
    const bubbleColor = intent.kind === 'attack' ? '#e84a4a'
      : intent.kind === 'defend' ? '#4a7ae8'
        : intent.kind === 'buff' ? '#e88a3c' : '#9a6bff';
    ctx.font = 'bold 19px Arial';
    const bubbleW = ctx.measureText(label).width + 74;
    const bubbleX = slot.cx - bubbleW / 2;
    const bubbleY = Math.max(86, slot.groundY - 232 * enemy.scale - 34);
    panel(ctx, bubbleX, bubbleY, bubbleW, 40, 'rgba(8,11,28,0.92)', bubbleColor);
    poly(ctx, [
      [slot.cx - 9, bubbleY + 40], [slot.cx + 9, bubbleY + 40], [slot.cx, bubbleY + 54],
    ], 'rgba(8,11,28,0.92)');
    const iconKind = intent.kind === 'attack' ? 'battle' : intent.kind === 'defend' ? 'treasure' : 'elite';
    if (intent.kind === 'defend') drawCardArt(ctx, 'shield', bubbleX + 24, bubbleY + 20, 30);
    else if (intent.kind === 'debuff') text(ctx, 'HEX', bubbleX + 26, bubbleY + 21, 14, bubbleColor);
    else drawRoomIcon(ctx, iconKind, bubbleX + 24, bubbleY + 20, 30, bubbleColor);
    text(ctx, label, bubbleX + bubbleW / 2 + 16, bubbleY + 21, 19, '#ffffff');
    text(ctx, 'INTENT', slot.cx, bubbleY - 13, 11, bubbleColor);
  }

  // Energy orb: the resource every card spends.
  const orbX = 118;
  const orbY = 412;
  const halo = ctx.createRadialGradient(orbX, orbY, 6, orbX, orbY, 86);
  halo.addColorStop(0, 'rgba(255,190,90,0.55)');
  halo.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(orbX - 86, orbY - 86, 172, 172);
  circle(ctx, orbX, orbY, 47, COLORS.ink);
  const orbGrad = ctx.createRadialGradient(orbX - 14, orbY - 16, 6, orbX, orbY, 46);
  orbGrad.addColorStop(0, '#ffe9a8');
  orbGrad.addColorStop(0.6, COLORS.amber);
  orbGrad.addColorStop(1, COLORS.emberDeep);
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 43, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `${battle.energy}/${battle.maxEnergy + battle.energyEachTurn}`, orbX, orbY + 2, 31, COLORS.ink);
  text(ctx, 'ENERGY', orbX, orbY + 64, 15, COLORS.amber);

  // Draw and discard piles: the deck, made visible.
  drawCardBack(ctx, 34, 548, 92, 128, battle.drawPile.length, 'DRAW PILE');
  drawCardBack(ctx, VIEW.width - 126, 548, 92, 128, battle.discardPile.length, 'DISCARD');
  if (battle.exhaustPile.length) {
    text(ctx, `EXHAUSTED ${battle.exhaustPile.length}`, VIEW.width - 80, 530, 13, COLORS.parchmentDim);
  }

  // End turn button.
  const endButton = buttonsFor(game).find((b) => b.id === 'battle:endTurn');
  drawButton(ctx, endButton, { size: 23, hover: isHovered(game, endButton) });
  text(ctx, 'enemies act next', endButton.x + endButton.w / 2, endButton.y + endButton.h + 16, 13,
    COLORS.parchmentDim, 'center', '600');

  // Targeting prompt.
  if (game.selectedCard !== null && battle.hand[game.selectedCard]) {
    const card = battle.hand[game.selectedCard];
    panel(ctx, 440, 66, 400, 42, 'rgba(58,32,10,0.92)', COLORS.amber);
    text(ctx, `${cardName(card)}: choose a target`, 640, 88, 19, '#ffe9a8');
  }

  // The hand, fanned across the bottom. Unaffordable cards dim.
  for (const slot of handLayout(game)) {
    const def = cardDef(slot.card);
    drawCard(ctx, slot.card, slot.x, slot.y, slot.w, slot.h, {
      angle: slot.angle,
      selected: game.selectedCard === slot.index,
      hover: game.hoverCard === slot.index,
      dim: def.cost > battle.energy,
    });
    text(ctx, String(slot.index + 1), slot.cx, slot.y + slot.h + 2, 13, 'rgba(243,229,195,0.75)');
  }
}

// ------------------------------------------------------------ map

function drawMap(ctx, game, t) {
  drawBackground(ctx, t);
  // The spire silhouette behind the rooms.
  poly(ctx, [[430, 680], [520, 120], [640, 60], [760, 120], [850, 680]], 'rgba(21,28,63,0.78)');
  poly(ctx, [[520, 120], [640, 60], [760, 120], [720, 200], [560, 200]], 'rgba(46,56,102,0.8)');
  drawCardArt(ctx, 'flame', 640, 92, 44);

  text(ctx, 'THE SUNKEN SPIRE', 640, 86, 30, COLORS.parchment, 'center', 'bold', 'Georgia');
  text(ctx, 'Pick a reachable room. Every route ends at the boss.', 640, 116, 16, COLORS.parchmentDim, 'center', '600');

  const reachable = reachableNodes(game.map, game.currentNodeId);
  const reachableIds = new Set(reachable.map((n) => n.id));

  // Paths between rooms.
  for (const row of game.map.rows) {
    for (const node of row) {
      const from = mapNodePos(node);
      for (const nextId of node.next) {
        const target = nodeById(game.map, nextId);
        const to = mapNodePos(target);
        const isNextStep = node.id === game.currentNodeId && reachableIds.has(nextId);
        const travelled = node.visited && target.visited;
        ctx.strokeStyle = isNextStep ? 'rgba(63,217,192,0.95)'
          : travelled ? 'rgba(255,179,71,0.85)' : 'rgba(143,163,217,0.4)';
        ctx.lineWidth = isNextStep || travelled ? 4 : 2.5;
        ctx.setLineDash(isNextStep ? [9, 7] : []);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  // Room nodes.
  for (const row of game.map.rows) {
    for (const node of row) {
      const pos = mapNodePos(node);
      const kind = ROOM_KINDS[node.kind];
      const isReachable = reachableIds.has(node.id);
      const isCurrent = node.id === game.currentNodeId;
      const r = node.kind === 'boss' ? 34 : 27;
      if (isReachable) {
        const pulse = 1 + Math.sin(t * 4) * 0.1;
        circle(ctx, pos.x, pos.y, r * 1.45 * pulse, 'rgba(63,217,192,0.2)');
        ctx.strokeStyle = COLORS.teal;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r * 1.22 * pulse, 0, Math.PI * 2);
        ctx.stroke();
      }
      circle(ctx, pos.x, pos.y, r + 3, COLORS.ink);
      circle(ctx, pos.x, pos.y, r, node.visited ? '#3d4a86' : '#232c5c');
      ctx.strokeStyle = kind.color;
      ctx.lineWidth = isReachable || isCurrent ? 4 : 2.5;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.stroke();
      drawRoomIcon(ctx, node.kind, pos.x, pos.y, node.kind === 'boss' ? 42 : 34, kind.color);
      if (node.visited && !isCurrent) {
        text(ctx, 'DONE', pos.x, pos.y + r + 13, 11, COLORS.parchmentDim);
      } else if (isReachable || node.kind === 'boss') {
        text(ctx, kind.label.toUpperCase(), pos.x, pos.y + r + 14, 13,
          isReachable ? COLORS.teal : COLORS.hpRed);
      }
      if (isCurrent) {
        drawKeeper(ctx, pos.x - 58, pos.y + 34, 0.42, t);
        text(ctx, 'YOU', pos.x, pos.y - r - 14, 13, COLORS.amber);
      }
    }
  }
  if (!game.currentNodeId) {
    drawKeeper(ctx, 640, 706, 0.5, t);
    text(ctx, 'YOU', 640, 616, 13, COLORS.amber);
  }

  // Legend and run summary panels.
  panel(ctx, 992, 150, 264, 330);
  text(ctx, 'ROOMS', 1124, 180, 19, COLORS.amber);
  Object.entries(ROOM_KINDS).forEach(([kind, info], i) => {
    const y = 216 + i * 38;
    circle(ctx, 1032, y, 17, '#232c5c');
    drawRoomIcon(ctx, kind, 1032, y, 26, info.color);
    text(ctx, info.label, 1062, y, 17, COLORS.parchment, 'left', '600');
  });
  panel(ctx, 24, 150, 252, 252);
  text(ctx, 'YOUR RUN', 150, 180, 19, COLORS.amber);
  const lines = [
    `Deck: ${game.player.deck.length} cards`,
    `HP: ${game.player.hp} / ${game.player.maxHp}`,
    `Gold: ${game.player.gold}`,
    `Relics: ${game.player.relics.length}`,
    `Battles won: ${game.stats.battlesWon}`,
    '',
    'Elites drop relics.',
    'Rest before the boss',
    'to heal or upgrade.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 48, 214 + i * 24, 16, COLORS.parchment, 'left', '600');
  });
  drawMessage(ctx, game, 692);
}

// ------------------------------------------------------------ rooms

function screenTitle(ctx, title, subtitle) {
  text(ctx, title, 640, 104, 38, COLORS.parchment, 'center', 'bold', 'Georgia');
  if (subtitle) text(ctx, subtitle, 640, 140, 18, COLORS.parchmentDim, 'center', '600');
}

function drawReward(ctx, game, t) {
  drawBackground(ctx, t);
  screenTitle(ctx, game.reward.elite ? 'ELITE FELLED' : 'VICTORY',
    `You gain ${game.reward.gold} gold. Choose a card: your deck grows from ${game.player.deck.length} to ${game.player.deck.length + 1} cards.`);
  for (const rect of rewardCardRects(game)) {
    drawCard(ctx, rect.card, rect.x, rect.y, rect.w, rect.h, { hover: isHovered(game, rect) });
  }
  for (const button of buttonsFor(game)) {
    if (button.label) {
      drawButton(ctx, button, {
        hover: isHovered(game, button),
        fill: button.id === 'reward:relic' ? '#6e5426' : '#2e3866',
      });
    }
  }
  if (game.reward.relicId) {
    const relic = RELICS[game.reward.relicId];
    drawRelicIcon(ctx, relic.art, 478, 539, 30);
    text(ctx, `${relic.name}: ${relic.text}`, 640, 505, 16, '#ffe9a8', 'center', '600');
  }
  drawMessage(ctx, game, 692);
}

function drawRest(ctx, game, t) {
  drawBackground(ctx, t);
  drawKeeper(ctx, 640, 300, 0.95, t);
  // Campfire.
  for (let i = 0; i < 3; i++) {
    const fx = 640 + (i - 1) * 26;
    poly(ctx, [[fx - 16, 306], [fx, 306 - 52 - Math.sin(t * 8 + i * 2) * 8], [fx + 16, 306]], 'rgba(255,122,60,0.9)');
    poly(ctx, [[fx - 9, 306], [fx, 306 - 32], [fx + 9, 306]], COLORS.amber);
  }
  screenTitle(ctx, 'REST SITE', 'One quiet landing before the climb resumes. Choose one.');
  const healAmount = Math.floor(game.player.maxHp * TUNING.restHealFraction);
  const options = [
    { id: 'rest:heal', title: 'REST', lines: [`Heal ${healAmount} HP`, `(${game.player.hp} -> ${Math.min(game.player.maxHp, game.player.hp + healAmount)})`], art: 'heart' },
    { id: 'rest:upgrade', title: 'UPGRADE A CARD', lines: ['Reforge one card', 'into its + version'], art: 'sword' },
  ];
  for (const option of options) {
    const button = buttonsFor(game).find((b) => b.id === option.id);
    panel(ctx, button.x, button.y, button.w, button.h,
      isHovered(game, button) ? 'rgba(46,56,102,0.95)' : 'rgba(13,18,42,0.9)');
    drawCardArt(ctx, option.art, button.x + button.w / 2, button.y + 52, 62);
    text(ctx, option.title, button.x + button.w / 2, button.y + 104, 25, COLORS.parchment);
    option.lines.forEach((line, i) => {
      text(ctx, line, button.x + button.w / 2, button.y + 138 + i * 26, 18, COLORS.parchmentDim, 'center', '600');
    });
  }
  drawMessage(ctx, game, 692);
}

function drawDeckGrid(ctx, game, t, title, subtitle, usable) {
  drawBackground(ctx, t);
  screenTitle(ctx, title, subtitle);
  for (const rect of deckGridRects(game)) {
    drawCard(ctx, rect.card, rect.x, rect.y, rect.w, rect.h, {
      hover: usable(rect.card) && isHovered(game, rect),
      dim: !usable(rect.card),
    });
  }
  const back = buttonsFor(game).find((b) => b.label === 'BACK');
  if (back) drawButton(ctx, back, { fill: '#2e3866', hover: isHovered(game, back) });
}

function drawShop(ctx, game, t) {
  drawBackground(ctx, t);
  screenTitle(ctx, 'THE TIDE-WITCH SHOP',
    `Cards for gold. You carry ${game.player.gold} gold and a ${game.player.deck.length}-card deck.`);
  for (const rect of shopCardRects(game)) {
    drawCard(ctx, rect.offer.card, rect.x, rect.y, rect.w, rect.h, {
      hover: !rect.offer.sold && isHovered(game, rect),
      dim: rect.offer.sold || game.player.gold < rect.offer.price,
    });
    if (rect.offer.sold) {
      text(ctx, 'SOLD', rect.x + rect.w / 2, rect.y + rect.h / 2, 30, COLORS.rose);
    } else {
      circle(ctx, rect.x + rect.w / 2 - 34, rect.y + rect.h + 26, 14, COLORS.amber);
      text(ctx, 'G', rect.x + rect.w / 2 - 34, rect.y + rect.h + 27, 15, COLORS.ink);
      text(ctx, `${rect.offer.price} gold`, rect.x + rect.w / 2 + 16, rect.y + rect.h + 27, 20,
        game.player.gold >= rect.offer.price ? '#ffd166' : COLORS.hpRed);
    }
  }
  const services = [
    { id: 'shop:heal', label: game.shop.healed ? 'BROTH FINISHED' : `HEAL 24 HP - ${game.shop.healPrice}g` },
    { id: 'shop:remove', label: game.shop.removed ? 'CARD REMOVED' : `REMOVE A CARD - ${game.shop.removePrice}g` },
    { id: 'shop:leave', label: 'LEAVE SHOP' },
  ];
  for (const service of services) {
    const button = buttonsFor(game).find((b) => b.id === service.id);
    if (button) {
      drawButton(ctx, { ...button, label: service.label }, {
        size: 19,
        fill: service.id === 'shop:leave' ? '#14524a' : '#2e3866',
        hover: isHovered(game, button),
      });
    }
  }
  drawMessage(ctx, game, 660);
}

function drawEvent(ctx, game, t) {
  drawBackground(ctx, t);
  screenTitle(ctx, game.event.title.toUpperCase(), '');
  panel(ctx, 290, 180, 700, 150);
  wrapText(ctx, game.event.body, 640, 232, 620, 30, 21, COLORS.parchment);
  drawCardArt(ctx, 'eye', 640, 300, 52);
  for (const button of buttonsFor(game)) {
    if (!button.choice) continue;
    panel(ctx, button.x, button.y, button.w, button.h,
      isHovered(game, button) ? 'rgba(46,56,102,0.95)' : 'rgba(13,18,42,0.9)');
    text(ctx, button.choice.label, button.x + 34, button.y + 28, 23, COLORS.parchment, 'left');
    text(ctx, button.choice.detail, button.x + 34, button.y + 56, 17, COLORS.amber, 'left', '600');
  }
  drawMessage(ctx, game, 692);
}

function drawTreasure(ctx, game, t) {
  drawBackground(ctx, t);
  screenTitle(ctx, 'TREASURE', game.message);
  // The strongbox.
  const cx = 640;
  const cy = 360;
  const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, 240);
  halo.addColorStop(0, 'rgba(255,190,90,0.5)');
  halo.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - 240, cy - 240, 480, 480);
  roundRect(ctx, cx - 150, cy - 40, 300, 150, 16, '#5a3a1e');
  roundRect(ctx, cx - 150, cy - 110, 300, 84, 34, '#7a4a24');
  roundRect(ctx, cx - 150, cy - 40, 300, 22, 8, COLORS.amber);
  roundRect(ctx, cx - 26, cy - 58, 52, 70, 10, '#b08a44');
  circle(ctx, cx, cy - 22, 13, COLORS.ink);
  if (game.treasure.relicId) {
    const relic = RELICS[game.treasure.relicId];
    drawRelicIcon(ctx, relic.art, cx, cy - 168, 64);
    text(ctx, relic.name, cx, cy + 152, 28, '#ffe9a8');
    text(ctx, relic.text, cx, cy + 186, 18, COLORS.parchment, 'center', '600');
  }
  text(ctx, `+ ${game.treasure.gold} gold`, cx, cy + 222, 21, '#ffd166');
  const button = buttonsFor(game).find((b) => b.id === 'treasure:take');
  drawButton(ctx, button, { size: 23, hover: isHovered(game, button) });
}

function drawTitle(ctx, game, t) {
  drawBackground(ctx, t);
  // Spire silhouette and the keeper with a fanned starter hand.
  poly(ctx, [[470, 720], [560, 150], [640, 84], [720, 150], [810, 720]], 'rgba(21,28,63,0.72)');
  text(ctx, 'EMBERFALL SPIRE', 640, 128, 64, COLORS.parchment, 'center', 'bold', 'Georgia');
  text(ctx, 'A ROGUELIKE DECKBUILDER', 640, 176, 21, COLORS.amber);
  text(ctx, 'Build a deck. Read every enemy intent. Climb the flooded spire and dim the Leviathan.',
    640, 212, 18, COLORS.parchmentDim, 'center', '600');
  drawKeeper(ctx, 300, 560, 1.5, t);
  const preview = [
    { id: 'emberStrike', upgraded: false },
    { id: 'flareArc', upgraded: false },
    { id: 'lanternGuard', upgraded: true },
  ];
  preview.forEach((card, i) => {
    drawCard(ctx, card, 500 + i * 150, 300 + Math.abs(i - 1) * 18, 168, 236, { angle: (i - 1) * 0.09 });
  });
  // How to play.
  panel(ctx, 900, 286, 330, 236);
  text(ctx, 'HOW TO PLAY', 1065, 318, 20, COLORS.amber);
  const lines = [
    'Click a room on the map',
    'to climb one floor.',
    '',
    'In battle, click a card,',
    'then click its target.',
    'Energy refills each turn;',
    'enemy intents show what',
    'they will do next.',
    '',
    'Win cards, rest, shop,',
    'and grow your deck.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 928, 348 + i * 17, 15.5, COLORS.parchment, 'left', '600');
  });
  const button = buttonsFor(game).find((b) => b.id === 'title:start');
  drawButton(ctx, button, { size: 25, hover: isHovered(game, button) });
  text(ctx, 'Mouse or keys 1-9 to play cards - SPACE ends the turn - D views your deck',
    640, 664, 15, COLORS.parchmentDim, 'center', '600');
}

function drawEnd(ctx, game, t, victory) {
  drawBackground(ctx, t, victory ? 'battle' : 'boss');
  if (victory) {
    drawKeeper(ctx, 640, 470, 1.6, t);
    screenTitle(ctx, 'THE SPIRE IS LIT AGAIN', 'The Lantern Leviathan dims. Dawn reaches the crown.');
  } else {
    screenTitle(ctx, 'THE LANTERN GOES OUT', 'The flooded stair keeps another keeper.');
    drawCardArt(ctx, 'candle', 640, 330, 130);
  }
  panel(ctx, 440, 486, 400, 58);
  text(ctx,
    `Rooms ${game.stats.roomsVisited} - Battles won ${game.stats.battlesWon} - Deck ${game.player.deck.length} cards - Gold earned ${game.stats.goldEarned}`,
    640, 516, 16.5, COLORS.parchment, 'center', '600');
  const button = buttonsFor(game).find((b) => b.id === 'end:again');
  if (button) drawButton(ctx, { ...button, y: 566 }, { size: 23, hover: isHovered(game, button) });
}

function drawDeckOverlay(ctx, game) {
  ctx.fillStyle = 'rgba(4,6,16,0.86)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, `YOUR DECK - ${game.player.deck.length} CARDS`, 640, 92, 30, COLORS.parchment, 'center', 'bold', 'Georgia');
  for (const rect of deckGridRects(game)) {
    drawCard(ctx, rect.card, rect.x, rect.y, rect.w, rect.h, {});
  }
  const close = buttonsFor(game).find((b) => b.id === 'deck:close');
  if (close) drawButton(ctx, close, { fill: '#2e3866', hover: isHovered(game, close) });
}

function drawEffects(ctx, game) {
  for (const effect of game.effects) {
    let x = 640;
    let y = 220;
    if (effect.anchor === 'player') {
      x = 252;
      y = 330;
    } else if (effect.anchor !== 'center' && game.battle) {
      const slot = enemyLayout(game).find((s) => s.enemy.uid === effect.anchor);
      if (slot) {
        x = slot.cx;
        y = slot.groundY - 190 * slot.enemy.scale;
      }
    }
    const rise = effect.t * 46;
    ctx.globalAlpha = Math.max(0, 1 - effect.t / 1.25);
    text(ctx, effect.text, x, y - rise, effect.anchor === 'center' ? 30 : 24, effect.color);
    ctx.globalAlpha = 1;
  }
}

// ------------------------------------------------------------ entry

export function drawGame(ctx, game, t = game.time) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (game.screen === 'title') drawTitle(ctx, game, t);
  else if (game.screen === 'map') drawMap(ctx, game, t);
  else if (game.screen === 'battle') drawBattle(ctx, game, t);
  else if (game.screen === 'reward') drawReward(ctx, game, t);
  else if (game.screen === 'rest') drawRest(ctx, game, t);
  else if (game.screen === 'upgrade') {
    drawDeckGrid(ctx, game, t, 'UPGRADE A CARD', 'Choose one card to reforge into its + version.',
      (card) => !card.upgraded);
  } else if (game.screen === 'remove') {
    drawDeckGrid(ctx, game, t, 'REMOVE A CARD', 'The tide-witch will feed one card to the flood.',
      () => true);
  } else if (game.screen === 'shop') drawShop(ctx, game, t);
  else if (game.screen === 'event') drawEvent(ctx, game, t);
  else if (game.screen === 'treasure') drawTreasure(ctx, game, t);
  else if (game.screen === 'victory') drawEnd(ctx, game, t, true);
  else if (game.screen === 'defeat') drawEnd(ctx, game, t, false);
  else drawBackground(ctx, t);

  if (game.screen !== 'title') drawTopBar(ctx, game);
  drawEffects(ctx, game);
  if (game.showDeck && game.player) drawDeckOverlay(ctx, game);
}
