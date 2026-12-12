// Emberfall Spire — the run itself. This module owns the game state
// and every rule: climbing the room map, fighting card battles against
// enemies whose intents are shown in advance, taking rewards so the
// deck grows, resting, shopping and finally facing the boss. The
// renderer only reads this state; input only calls these functions.

import { TUNING } from './config.js';
import { createRandom } from './random.js';
import {
  starterDeck, makeCard, cardDef, cardName, cardEffects,
  rollRewardCards, cardPrice,
} from './cards.js';
import { encounterFor, makeEnemy, rollIntent } from './enemies.js';
import { generateMap, nodeById, reachableNodes } from './map.js';
import { RELICS, rollRelic } from './relics.js';

export function createGame(seed = 20261213) {
  const game = {
    seed,
    rng: createRandom(seed),
    screen: 'title',
    time: 0,
    player: null,
    map: null,
    currentNodeId: null,
    battle: null,
    reward: null,
    shop: null,
    event: null,
    treasure: null,
    selectedCard: null, // hand index waiting for a target click
    showDeck: false,
    message: '',
    effects: [], // floating combat text, aged by the main loop
    stats: { battlesWon: 0, cardsPlayed: 0, turns: 0, goldEarned: 0, roomsVisited: 0 },
  };
  return game;
}

export function startRun(game) {
  game.rng = createRandom(game.seed);
  game.player = {
    hp: TUNING.playerMaxHp,
    maxHp: TUNING.playerMaxHp,
    gold: TUNING.startingGold,
    deck: starterDeck(),
    relics: [],
  };
  game.map = generateMap(game.rng);
  game.currentNodeId = null;
  game.battle = null;
  game.reward = null;
  game.selectedCard = null;
  game.showDeck = false;
  game.effects = [];
  game.stats = { battlesWon: 0, cardsPlayed: 0, turns: 0, goldEarned: 0, roomsVisited: 0 };
  game.screen = 'map';
  game.message = 'Choose your first room. The boss waits at the top of the spire.';
}

export function currentFloor(game) {
  if (!game.currentNodeId) return 0;
  const node = nodeById(game.map, game.currentNodeId);
  return node ? node.floor + 1 : 0;
}

export function enterNode(game, nodeId) {
  const reachable = reachableNodes(game.map, game.currentNodeId);
  const node = reachable.find((n) => n.id === nodeId);
  if (!node) return false;
  node.visited = true;
  game.currentNodeId = node.id;
  game.stats.roomsVisited++;
  game.selectedCard = null;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    startBattle(game, node);
  } else if (node.kind === 'rest') {
    game.screen = 'rest';
    game.message = 'A quiet landing. The lantern flame steadies.';
  } else if (node.kind === 'shop') {
    openShop(game);
  } else if (node.kind === 'event') {
    openEvent(game);
  } else if (node.kind === 'treasure') {
    const relicId = rollRelic(game.rng, game.player.relics);
    game.treasure = { relicId, gold: game.rng.range(30, 60) };
    game.screen = 'treasure';
    game.message = 'A drowned strongbox, still warm to the touch.';
  }
  return true;
}

function backToMap(game, message) {
  game.battle = null;
  game.reward = null;
  game.shop = null;
  game.event = null;
  game.treasure = null;
  game.selectedCard = null;
  game.screen = 'map';
  if (message) game.message = message;
}

// ---------------------------------------------------------------- battle

export function startBattle(game, node) {
  const rng = game.rng;
  const enemyIds = encounterFor(rng, node.floor, node.kind);
  const enemies = enemyIds.map((id) => makeEnemy(rng, id, node.floor));
  for (const enemy of enemies) rollIntent(rng, enemy);
  const battle = {
    kind: node.kind,
    floor: node.floor,
    enemies,
    drawPile: rng.shuffle(game.player.deck.slice()),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: TUNING.energyPerTurn,
    maxEnergy: TUNING.energyPerTurn,
    block: game.player.relics.includes('tidePearl') ? 8 : 0,
    strength: game.player.relics.includes('ironWick') ? 2 : 0,
    weak: 0,
    energyEachTurn: 0,
    turn: 1,
    log: [],
    over: false,
  };
  game.battle = battle;
  game.screen = 'battle';
  const openingDraw = TUNING.drawPerTurn + (game.player.relics.includes('firstFlame') ? 2 : 0);
  drawCards(game, openingDraw);
  log(game, node.kind === 'boss'
    ? 'The Lantern Leviathan uncoils around the spire crown!'
    : `${enemies.map((e) => e.name).join(' and ')} block${enemies.length === 1 ? 's' : ''} the stair.`);
  game.message = 'Click a card to play it. Enemy intents are shown above them.';
}

function log(game, line) {
  if (game.battle) {
    game.battle.log.push(line);
    if (game.battle.log.length > 4) game.battle.log.shift();
  }
}

function floatText(game, anchor, text, color) {
  game.effects.push({ anchor, text, color, t: 0 });
}

export function drawCards(game, count) {
  const battle = game.battle;
  for (let i = 0; i < count; i++) {
    if (battle.drawPile.length === 0) {
      if (battle.discardPile.length === 0) return;
      battle.drawPile = game.rng.shuffle(battle.discardPile);
      battle.discardPile = [];
      log(game, 'Discard pile shuffled back into the deck.');
    }
    if (battle.hand.length >= 10) return;
    battle.hand.push(battle.drawPile.pop());
  }
}

function damageEnemy(game, enemy, rawAmount, sourceLabel) {
  const battle = game.battle;
  let amount = rawAmount;
  if (enemy.vulnerable > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  enemy.flash = 0.25;
  floatText(game, enemy.uid, dealt > 0 ? `-${dealt}` : 'BLOCKED', dealt > 0 ? '#ffd166' : '#9fd8ff');
  if (enemy.hp <= 0) {
    log(game, `${enemy.name} is extinguished by ${sourceLabel}.`);
    floatText(game, enemy.uid, 'EXTINGUISHED', '#ff6b8a');
  }
  return dealt;
}

function damagePlayer(game, rawAmount, sourceLabel) {
  const battle = game.battle;
  const blocked = Math.min(battle.block, rawAmount);
  battle.block -= blocked;
  const dealt = rawAmount - blocked;
  game.player.hp -= dealt;
  floatText(game, 'player', dealt > 0 ? `-${dealt}` : 'BLOCKED', dealt > 0 ? '#ff8a8a' : '#9fd8ff');
  if (dealt > 0) log(game, `${sourceLabel} hits you for ${dealt}.`);
  else log(game, `Your Block absorbs ${sourceLabel}.`);
  if (game.player.hp <= 0) {
    game.player.hp = 0;
    battle.over = true;
    game.screen = 'defeat';
    game.message = 'The lantern goes out on the stair.';
  }
  return dealt;
}

function livingEnemies(game) {
  return game.battle.enemies.filter((e) => e.hp > 0);
}

// Play the hand card at `handIndex`. Targeted cards need a living
// enemy uid; returns false (and changes nothing) when the play is
// illegal, so input can simply ignore bad clicks.
export function playCard(game, handIndex, targetUid = null) {
  const battle = game.battle;
  if (!battle || battle.over || game.screen !== 'battle') return false;
  const card = battle.hand[handIndex];
  if (!card) return false;
  const def = cardDef(card);
  if (def.cost > battle.energy) {
    game.message = `Not enough Energy for ${cardName(card)} (costs ${def.cost}).`;
    return false;
  }
  let targets = [];
  if (def.target === 'enemy') {
    const target = livingEnemies(game).find((e) => e.uid === targetUid);
    if (!target) return false;
    targets = [target];
  } else if (def.target === 'all') {
    targets = livingEnemies(game);
  }
  const fx = cardEffects(card);
  battle.energy -= def.cost;
  battle.hand.splice(handIndex, 1);
  game.selectedCard = null;
  game.stats.cardsPlayed++;

  if (fx.damage) {
    const hits = fx.hits || 1;
    for (const target of targets) {
      for (let h = 0; h < hits && target.hp > 0; h++) {
        let amount = fx.damage + battle.strength;
        if (battle.weak > 0) amount = Math.floor(amount * 0.75);
        damageEnemy(game, target, amount, cardName(card));
      }
    }
    log(game, `You play ${cardName(card)}.`);
  }
  if (fx.burn) {
    for (const target of targets) {
      target.burn += fx.burn;
      floatText(game, target.uid, `BURN ${target.burn}`, '#ff9a3c');
    }
  }
  if (fx.vulnerable) {
    for (const target of targets) {
      target.vulnerable += fx.vulnerable;
      floatText(game, target.uid, 'VULNERABLE', '#c39aff');
    }
  }
  if (fx.weak) {
    for (const target of targets) {
      target.weak += fx.weak;
      floatText(game, target.uid, 'WEAK', '#9fd8ff');
    }
  }
  if (fx.block) {
    battle.block += fx.block;
    floatText(game, 'player', `+${fx.block} BLOCK`, '#9fd8ff');
  }
  if (fx.strength) {
    battle.strength += fx.strength;
    floatText(game, 'player', `+${fx.strength} STRENGTH`, '#ffb347');
  }
  if (fx.energy) {
    battle.energy += fx.energy;
    floatText(game, 'player', `+${fx.energy} ENERGY`, '#ffe066');
  }
  if (fx.energyEachTurn) battle.energyEachTurn += fx.energyEachTurn;
  if (fx.heal) {
    const healed = Math.min(fx.heal, game.player.maxHp - game.player.hp);
    game.player.hp += healed;
    floatText(game, 'player', `+${healed} HP`, '#7ee06b');
  }
  if (fx.draw) drawCards(game, fx.draw);

  if (def.type === 'power' || fx.exhaust) battle.exhaustPile.push(card);
  else battle.discardPile.push(card);

  if (livingEnemies(game).length === 0) winBattle(game);
  return true;
}

export function endTurn(game) {
  const battle = game.battle;
  if (!battle || battle.over || game.screen !== 'battle') return false;
  game.selectedCard = null;
  // Unplayed cards are discarded; Block fades at the start of your
  // next turn, so it still guards you through the enemy phase.
  battle.discardPile.push(...battle.hand);
  battle.hand = [];
  game.stats.turns++;

  for (const enemy of livingEnemies(game)) {
    if (battle.over) break;
    if (enemy.burn > 0) {
      enemy.hp -= enemy.burn;
      enemy.flash = 0.25;
      floatText(game, enemy.uid, `BURN -${enemy.burn}`, '#ff9a3c');
      log(game, `${enemy.name} burns for ${enemy.burn}.`);
      enemy.burn = Math.max(0, enemy.burn - 1);
      if (enemy.hp <= 0) {
        log(game, `${enemy.name} crumbles to ash.`);
        continue;
      }
    }
    const intent = enemy.intent;
    enemy.lunge = 0.35;
    if (intent.kind === 'attack') {
      const hits = intent.hits || 1;
      for (let h = 0; h < hits && !battle.over; h++) {
        let amount = intent.amount + enemy.strength;
        if (enemy.weak > 0) amount = Math.floor(amount * 0.75);
        damagePlayer(game, amount, enemy.name);
      }
    } else if (intent.kind === 'defend') {
      enemy.block += intent.amount;
      floatText(game, enemy.uid, `+${intent.amount} BLOCK`, '#9fd8ff');
      log(game, `${enemy.name} braces behind ${intent.amount} Block.`);
    } else if (intent.kind === 'buff') {
      enemy.strength += intent.amount;
      floatText(game, enemy.uid, `+${intent.amount} STRENGTH`, '#ffb347');
      log(game, `${enemy.name} grows stronger.`);
    } else if (intent.kind === 'debuff') {
      battle.weak += intent.amount;
      floatText(game, 'player', 'WEAK', '#9fd8ff');
      log(game, `${enemy.name} hexes you: Weak ${intent.amount}.`);
    }
    if (enemy.vulnerable > 0) enemy.vulnerable--;
    if (enemy.weak > 0) enemy.weak--;
  }
  if (battle.over) return true;
  if (livingEnemies(game).length === 0) {
    winBattle(game);
    return true;
  }
  if (battle.weak > 0) battle.weak--;

  battle.turn++;
  battle.block = 0;
  battle.energy = battle.maxEnergy + battle.energyEachTurn;
  for (const enemy of livingEnemies(game)) rollIntent(game.rng, enemy);
  drawCards(game, TUNING.drawPerTurn);
  game.message = `Turn ${battle.turn}. New intents are showing — plan around them.`;
  return true;
}

function winBattle(game) {
  const battle = game.battle;
  battle.over = true;
  game.stats.battlesWon++;
  if (game.player.relics.includes('warmCloak')) {
    game.player.hp = Math.min(game.player.maxHp, game.player.hp + 6);
  }
  if (battle.kind === 'boss') {
    game.screen = 'victory';
    game.message = 'The Leviathan dims, and dawn reaches the spire crown.';
    return;
  }
  let gold = battle.kind === 'elite' ? game.rng.range(45, 70) : game.rng.range(18, 34);
  if (game.player.relics.includes('deepPockets')) gold = Math.floor(gold * 1.5);
  game.player.gold += gold;
  game.stats.goldEarned += gold;
  const relicId = battle.kind === 'elite'
    ? rollRelic(game.rng, game.player.relics)
    : null;
  game.reward = {
    cards: rollRewardCards(game.rng, TUNING.cardRewardChoices),
    gold,
    relicId,
    elite: battle.kind === 'elite',
  };
  game.screen = 'reward';
  game.message = 'Victory. Choose a card — your deck grows with every room.';
}

export function chooseReward(game, index) {
  if (!game.reward) return false;
  if (index !== null && game.reward.cards[index]) {
    const card = game.reward.cards[index];
    game.player.deck.push(card);
    backToMap(game, `${cardName(card)} joins your deck (${game.player.deck.length} cards). Choose the next room.`);
  } else {
    backToMap(game, 'You leave the cards and climb on. Choose the next room.');
  }
  return true;
}

export function claimRewardRelic(game) {
  if (!game.reward || !game.reward.relicId) return false;
  gainRelic(game, game.reward.relicId);
  game.reward.relicId = null;
  return true;
}

export function gainRelic(game, relicId) {
  if (!relicId || game.player.relics.includes(relicId)) return;
  game.player.relics.push(relicId);
  if (relicId === 'brassKey') {
    game.player.maxHp += 12;
    game.player.hp += 12;
  }
  floatText(game, 'center', `RELIC: ${RELICS[relicId].name}`, '#ffe066');
}

// ------------------------------------------------------------- rest/shop

export function restHeal(game) {
  const amount = Math.floor(game.player.maxHp * TUNING.restHealFraction);
  const healed = Math.min(amount, game.player.maxHp - game.player.hp);
  game.player.hp += healed;
  backToMap(game, `You rest and recover ${healed} HP. Choose the next room.`);
}

export function restUpgrade(game, cardUid) {
  const card = game.player.deck.find((c) => c.uid === cardUid && !c.upgraded);
  if (!card) return false;
  card.upgraded = true;
  backToMap(game, `${cardName(card)} is reforged at the rest fire. Choose the next room.`);
  return true;
}

function openShop(game) {
  const cards = rollRewardCards(game.rng, 4).map((card) => ({
    card,
    price: cardPrice(card) + game.rng.range(-8, 12),
    sold: false,
  }));
  game.shop = { cards, removePrice: 75, removed: false, healPrice: 40, healed: false };
  game.screen = 'shop';
  game.message = 'A tide-witch sells cards from a waterproof ledger.';
}

export function shopBuy(game, index) {
  const offer = game.shop && game.shop.cards[index];
  if (!offer || offer.sold || game.player.gold < offer.price) return false;
  game.player.gold -= offer.price;
  offer.sold = true;
  game.player.deck.push(offer.card);
  game.message = `${cardName(offer.card)} joins your deck (${game.player.deck.length} cards).`;
  return true;
}

export function shopHeal(game) {
  if (!game.shop || game.shop.healed || game.player.gold < game.shop.healPrice) return false;
  game.player.gold -= game.shop.healPrice;
  game.shop.healed = true;
  const healed = Math.min(24, game.player.maxHp - game.player.hp);
  game.player.hp += healed;
  game.message = `Warm broth and dry socks: +${healed} HP.`;
  return true;
}

export function shopRemoveCard(game, cardUid) {
  if (!game.shop || game.shop.removed || game.player.gold < game.shop.removePrice) return false;
  const index = game.player.deck.findIndex((c) => c.uid === cardUid);
  if (index < 0 || game.player.deck.length <= 5) return false;
  const [removed] = game.player.deck.splice(index, 1);
  game.player.gold -= game.shop.removePrice;
  game.shop.removed = true;
  game.screen = 'shop';
  game.message = `${cardName(removed)} is fed to the tide. Deck: ${game.player.deck.length} cards.`;
  return true;
}

export function leaveShop(game) {
  backToMap(game, 'The tide-witch waves you up the stair. Choose the next room.');
}

// ---------------------------------------------------------------- events

const EVENTS = [
  {
    title: 'The Drowned Shrine',
    body: 'A shrine bell hangs under black water. Something glints inside it.',
    choices: [
      { label: 'Ring the bell', detail: 'Gain a relic, lose 8 HP', apply(game) {
        game.player.hp = Math.max(1, game.player.hp - 8);
        gainRelic(game, rollRelic(game.rng, game.player.relics));
        return 'The bell tolls once. Your ears ring; your pack is heavier.';
      } },
      { label: 'Leave it sleeping', detail: 'Heal 10 HP', apply(game) {
        game.player.hp = Math.min(game.player.maxHp, game.player.hp + 10);
        return 'You rest in the dry alcove and climb on, steadier.';
      } },
    ],
  },
  {
    title: 'A Merchant of Ashes',
    body: 'A figure of packed ash offers a card from a soot-black sleeve.',
    choices: [
      { label: 'Take the ash card', detail: 'Add a random rare card', apply(game) {
        const rare = ['pyreDance', 'sunkenBell', 'everburning', 'phoenixHeart', 'bastionOfAsh'];
        const card = makeCard(game.rng.pick(rare));
        game.player.deck.push(card);
        return `${cardName(card)} settles into your deck, still warm.`;
      } },
      { label: 'Ask for coin instead', detail: 'Gain 60 gold', apply(game) {
        game.player.gold += 60;
        game.stats.goldEarned += 60;
        return 'The figure shrugs, shedding sixty gold coins of ash.';
      } },
    ],
  },
  {
    title: 'The Cracked Cistern',
    body: 'Sweet water seeps from a cracked cistern, smelling of rain.',
    choices: [
      { label: 'Drink deep', detail: '+6 max HP', apply(game) {
        game.player.maxHp += 6;
        game.player.hp += 6;
        return 'The water is cold and kind. You feel rooted.';
      } },
      { label: 'Fill your flask', detail: 'Heal 18 HP', apply(game) {
        game.player.hp = Math.min(game.player.maxHp, game.player.hp + 18);
        return 'You drink on the next landing. Much better.';
      } },
    ],
  },
];

function openEvent(game) {
  game.event = game.rng.pick(EVENTS);
  game.screen = 'event';
  game.message = 'Something waits in the flooded dark.';
}

export function chooseEvent(game, index) {
  if (!game.event || !game.event.choices[index]) return false;
  const result = game.event.choices[index].apply(game);
  backToMap(game, `${result} Choose the next room.`);
  return true;
}

export function takeTreasure(game) {
  if (!game.treasure) return false;
  game.player.gold += game.treasure.gold;
  game.stats.goldEarned += game.treasure.gold;
  if (game.treasure.relicId) gainRelic(game, game.treasure.relicId);
  const relicName = game.treasure.relicId ? RELICS[game.treasure.relicId].name : 'old coins';
  backToMap(game, `You take the ${relicName} and ${game.treasure.gold} gold. Choose the next room.`);
  return true;
}
